const { randomBytes } = require("node:crypto");
const { prisma } = require("../../config/database");
const { logAudit } = require("../../services/audit.service");
const AppError = require("../../utils/AppError");

// The blueprint uses HMS-PT- as its UHID prefix. 20 random hex digits
// keep identifiers within VARCHAR(30). Database uniqueness is authoritative.
const generateUHID = () => `HMS-PT-${randomBytes(10).toString("hex").toUpperCase()}`;

const todayInIndia = () => {
  const p = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => p.find((item) => item.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
};

const resolveAge = (data) => {
  if (!data.date_of_birth) return data.age;
  const today = todayInIndia();
  if (data.date_of_birth > today) {
    throw new AppError("Date of birth cannot be in the future", 400);
  }
  const [year, month, day] = data.date_of_birth.split("-").map(Number);
  const [currentYear, currentMonth, currentDay] = today.split("-").map(Number);
  const age = currentYear - year -
    Number(currentMonth < month || (currentMonth === month && currentDay < day));
  if (data.age !== undefined && data.age !== age) {
    throw new AppError("Age does not match date of birth", 400);
  }
  return age;
};

// List only demographics needed for search; avoid exposing identity proof,
// emergency contact and address across an entire result page.
const listPatientSelect = {
  id: true, uhid: true, full_name: true, age: true, gender: true,
  blood_group: true, phone: true, created_at: true,
};

const detailPatientSelect = {
  ...listPatientSelect, date_of_birth: true, emergency_contact: true,
  address: true, registered_by: true, updated_at: true,
};

// Doctors may read only patients with a visit assigned to their staff account.
// Receptionists have front-desk patient lookup permissions per the blueprint.
// This intentionally does not grant access to unrelated clinical or lab records.
const patientScope = (actor) => {
  if (actor?.role === "RECEPTIONIST") return {};
  if (actor?.role === "DOCTOR" && actor.id) {
    return {
      visits_admissions: { some: { staff: { is: { user_id: actor.id } } } },
    };
  }
  throw new AppError("Patient access is not permitted for this role", 403);
};

const createPatient = async (data, actor, ipAddress) => {
  if (actor?.role !== "RECEPTIONIST" || !actor.id) {
    throw new AppError("Patient registration requires RECEPTIONIST", 403);
  }

  const age = resolveAge(data);
  let patient;
  // A concurrent duplicate UHID triggers P2002. Retry only unique conflicts,
  // not network, validation, or foreign-key failures.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      patient = await prisma.patients.create({
        data: {
          uhid: generateUHID(),
          full_name: data.full_name,
          date_of_birth: data.date_of_birth ? new Date(data.date_of_birth) : null,
          age,
          gender: data.gender,
          blood_group: data.blood_group ?? null,
          phone: data.phone,
          emergency_contact: data.emergency_contact ?? null,
          address: data.address,
          id_proof_no: data.id_proof_no ?? null,
          registered_by: actor.id,
        },
        select: detailPatientSelect,
      });
      break;
    } catch (error) {
      if (error?.code !== "P2002") throw error;
      if (attempt === 2) {
        throw new AppError("Unable to allocate unique patient UHID. Please retry.", 409);
      }
    }
  }

  // Keep registration audit metadata minimal; no contact, identity proof or
  // other patient demographics in the shared log.
  await logAudit({
    actorUserId: actor.id, action: "CREATE_PATIENT",
    entityType: "patients", entityId: patient.id,
    newValues: { patient_id: patient.id, uhid: patient.uhid },
    ipAddress,
  });
  return patient;
};

const getAllPatients = async (filters, actor) => {
  const { page = 1, limit = 20, search, uhid } = filters;
  const where = patientScope(actor);
  if (uhid) where.uhid = { equals: uhid, mode: "insensitive" };
  if (search) {
    where.OR = [
      { uhid: { contains: search, mode: "insensitive" } },
      { full_name: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
    ];
  }

  const [patients, total] = await prisma.$transaction([
    prisma.patients.findMany({
      where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ created_at: "desc" }, { id: "asc" }],
      select: listPatientSelect,
    }),
    prisma.patients.count({ where }),
  ]);

  return {
    patients,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getPatientById = async (id, actor) => {
  const patient = await prisma.patients.findFirst({
    where: { id, ...patientScope(actor) },
    select: detailPatientSelect,
  });
  // Use the same 404 for missing or out-of-scope records.
  if (!patient) throw new AppError("Patient not found", 404);
  return patient;
};

// Only the receptionist can correct the registration/demographic fields.
// Clinical notes and diagnoses are handled in the visits module, not here.
const updatePatient = async (id, data, actor, ipAddress) => {
  if (actor?.role !== "RECEPTIONIST" || !actor.id) {
    throw new AppError("Patient updates require RECEPTIONIST", 403);
  }

  const patient = await prisma.$transaction(async (tx) => {
    const existing = await tx.patients.findUnique({
      where: { id },
      select: { id: true, date_of_birth: true },
    });
    if (!existing) throw new AppError("Patient not found", 404);

    const updateData = { ...data, updated_at: new Date() };
    const dobProvided = Object.hasOwn(data, "date_of_birth");
    const ageProvided = Object.hasOwn(data, "age");

    // Recalculate only when the request explicitly changes DOB or age.
    // Other corrections preserve the existing DOB/age snapshot.
    if (dobProvided || ageProvided) {
      const dob = dobProvided
        ? data.date_of_birth
        : existing.date_of_birth
          ? new Date(existing.date_of_birth).toISOString().slice(0, 10)
          : null;

      if (dob === null && !ageProvided) {
        throw new AppError("Provide age when clearing date of birth", 400);
      }

      updateData.age = resolveAge({
        date_of_birth: dob,
        ...(ageProvided ? { age: data.age } : {}),
      });

      if (dobProvided) {
        updateData.date_of_birth = dob ? new Date(dob) : null;
      }
    }

    return tx.patients.update({
      where: { id },
      data: updateData,
      select: detailPatientSelect,
    });
  }, { isolationLevel: "Serializable" }).catch((error) => {
    if (error?.code === "P2034") {
      throw new AppError("Patient record changed concurrently. Refresh and retry.", 409);
    }
    throw error;
  });

  // Audit which fields were changed, not their potentially sensitive values.
  await logAudit({
    actorUserId: actor.id, action: "UPDATE_PATIENT",
    entityType: "patients", entityId: id,
    newValues: { updated_fields: Object.keys(data) },
    ipAddress,
  });
  return patient;
};

module.exports = { createPatient, getAllPatients, getPatientById, updatePatient };
