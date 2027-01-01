const { randomBytes } = require("node:crypto");
const { prisma } = require("../../config/database");
const { logAudit } = require("../../services/audit.service");
const AppError = require("../../utils/AppError");

const activeStatuses = ["WAITING", "IN_CONSULTATION", "ADMITTED"];
const visitBaseSelect = {
  id: true, patient_id: true, doctor_staff_id: true, department_id: true, bed_id: true,
  visit_type: true, token_or_adm_no: true, status: true, admitted_at: true, discharged_at: true,
  patients: { select: { id: true, uhid: true, full_name: true, age: true, gender: true } },
  staff: { select: { id: true, first_name: true, last_name: true, specialization: true, opd_room: true } },
  departments: { select: { id: true, department_code: true, department_name: true } },
  wards_beds: { select: { id: true, floor_id: true, ward_name: true, bed_number: true, status: true } },
};
const selectFor = (role, detail = false) => ({
  ...visitBaseSelect,
  ...(detail && ["RECEPTIONIST", "DOCTOR", "FLOOR_STAFF"].includes(role) ? { chief_complaint: true } : {}),
  ...(detail && role === "DOCTOR" ? { diagnosis: true, notes: true, vitals_json: true, prescription_json: true } : {}),
  ...(detail && role === "FLOOR_STAFF" ? { vitals_json: true } : {}),
});

const scope = (actor) => {
  if (!actor?.id) throw new AppError("Authentication required", 401);
  if (actor.role === "RECEPTIONIST") return {};
  if (actor.role === "DOCTOR") return {
    staff: { is: { user_id: actor.id, is_doctor: true, status: "ACTIVE" } },
  };
  if (actor.role === "FLOOR_STAFF") return {
    wards_beds: { is: { floor_id: { in: actor.allowed_floor_ids || [] } } },
    status: "ADMITTED",
  };
  throw new AppError("Visit access is not permitted for this role", 403);
};

const transaction = async (fn) => {
  try { return await prisma.$transaction(fn, { isolationLevel: "Serializable" }); }
  catch (err) {
    if (err?.code === "P2034") throw new AppError("Concurrent record change. Refresh and retry.", 409);
    throw err;
  }
};
const audit = (actor, ipAddress, action, id, oldValues, newValues) => logAudit({
  actorUserId: actor.id, ipAddress, action, entityType: "visits_admissions", entityId: id,
  oldValues, newValues,
});
const pagination = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });
const activeDoctor = { is_doctor: true, status: "ACTIVE", users: { is: { role: "DOCTOR", status: "ACTIVE" } } };
const getDoctors = async (filters) => {
  const { page = 1, limit = 20, department_id } = filters;
  const where = { ...activeDoctor, ...(department_id ? { department_id } : {}) };
  const [doctors, total] = await prisma.$transaction([
    prisma.staff.findMany({ where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ first_name: "asc" }, { last_name: "asc" }, { id: "asc" }],
      select: { id: true, department_id: true, first_name: true, last_name: true,
        specialization: true, opd_room: true, shift_time: true, designation: true } }),
    prisma.staff.count({ where }),
  ]);
  return { doctors, pagination: pagination(page, limit, total) };
};
const getAvailableBeds = async (filters) => {
  const { page = 1, limit = 20, floor_id } = filters;
  const where = { status: "AVAILABLE", floors: { is: { status: "ACTIVE" } },
    visits_admissions: { none: { status: { in: activeStatuses } } },
    ...(floor_id ? { floor_id } : {}) };
  const [beds, total] = await prisma.$transaction([
    prisma.wards_beds.findMany({ where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ bed_number: "asc" }, { id: "asc" }],
      select: { id: true, floor_id: true, ward_code: true, ward_name: true, ward_type: true,
        bed_number: true, status: true, floors: { select: { floor_name: true, floor_number: true } } } }),
    prisma.wards_beds.count({ where }),
  ]);
  return { beds, pagination: pagination(page, limit, total) };
};

const createVisit = async (data, actor, ipAddress) => {
  if (actor.role !== "RECEPTIONIST") throw new AppError("Visit registration requires RECEPTIONIST", 403);
  const result = await transaction(async (tx) => {
    const patient = await tx.patients.findUnique({ where: { id: data.patient_id }, select: { id: true } });
    if (!patient) throw new AppError("Patient not found", 404);
    const doctor = await tx.staff.findFirst({ where: { id: data.doctor_staff_id, ...activeDoctor },
      select: { id: true, department_id: true } });
    if (!doctor) throw new AppError("Active doctor not found", 404);
    if (doctor.department_id !== data.department_id) throw new AppError("Doctor does not belong to the selected department", 400);
    const existing = await tx.visits_admissions.findFirst({ where: {
      patient_id: patient.id, status: { in: activeStatuses },
    }, select: { id: true } });
    if (existing) throw new AppError("Patient already has an active visit", 409);
    const prefix = data.visit_type === "EMERGENCY" ? "EMG" : "OPD";
    const token = prefix + "-" + randomBytes(10).toString("hex").toUpperCase();
    return tx.visits_admissions.create({
      data: { patient_id: patient.id, doctor_staff_id: doctor.id, department_id: doctor.department_id,
        visit_type: data.visit_type, token_or_adm_no: token, chief_complaint: data.chief_complaint,
        status: "WAITING" },
      select: selectFor(actor.role, true),
    });
  });
  await audit(actor, ipAddress, "CREATE_VISIT", result.id, null,
    { status: result.status, visit_type: result.visit_type, doctor_staff_id: result.doctor_staff_id });
  return result;
};

const getAllVisits = async (filters, actor) => {
  const { page = 1, limit = 20, patient_id, doctor_staff_id, department_id, floor_id,
    visit_type, status, search } = filters;
  const conditions = [scope(actor)];
  for (const [key, value] of Object.entries({ patient_id, doctor_staff_id, department_id, visit_type, status })) {
    if (value) conditions.push({ [key]: value });
  }
  if (floor_id) conditions.push({ wards_beds: { is: { floor_id } } });
  if (search) conditions.push({ OR: [
    { token_or_adm_no: { contains: search, mode: "insensitive" } },
    { patients: { is: { uhid: { contains: search, mode: "insensitive" } } } },
    { patients: { is: { full_name: { contains: search, mode: "insensitive" } } } },
  ] });
  const where = { AND: conditions };
  const [visits, total] = await prisma.$transaction([
    prisma.visits_admissions.findMany({ where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ admitted_at: "asc" }, { id: "asc" }], select: selectFor(actor.role) }),
    prisma.visits_admissions.count({ where }),
  ]);
  return { visits, pagination: pagination(page, limit, total) };
};
const getVisitById = async (id, actor) => {
  const result = await prisma.visits_admissions.findFirst({
    where: { AND: [{ id }, scope(actor)] }, select: selectFor(actor.role, true),
  });
  if (!result) throw new AppError("Visit not found", 404);
  return result;
};

// Only the doctor assigned to the visit can transition its clinical state.
const doctorChanges = async (tx, current, data, actor) => {
  const changes = {};
  for (const k of ["chief_complaint", "diagnosis", "notes"]) {
    if (Object.hasOwn(data, k)) changes[k] = data[k];
  }
  if (!activeStatuses.includes(current.status)) throw new AppError("Visit is already closed", 409);
  if (Object.hasOwn(data, "prescription_json")) {
    if (!["IN_CONSULTATION", "ADMITTED"].includes(current.status)) {
      throw new AppError("Prescriptions require an active consultation or admission", 409);
    }
    // Server-owned metadata; strict validation rejects client-supplied metadata.
    // A submitted prescription replaces the previous snapshot, not its fields.
    changes.prescription_json = {
      ...data.prescription_json,
      updated_by: actor.id,
      updated_at: new Date().toISOString(),
    };
  }
  if (!data.status) return changes;
  if (data.status === "IN_CONSULTATION" && current.status === "WAITING") {
    changes.status = data.status;
  } else if (data.status === "ADMITTED" && current.status === "IN_CONSULTATION" && !current.bed_id) {
    const bed = await tx.wards_beds.findFirst({ where: { id: data.bed_id,
      status: "AVAILABLE", floors: { is: { status: "ACTIVE" } },
      visits_admissions: { none: { status: { in: activeStatuses } } },
    }, select: { id: true } });
    if (!bed) throw new AppError("Bed is unavailable or on an inactive floor", 409);
    const claim = await tx.wards_beds.updateMany({ where: { id: bed.id, status: "AVAILABLE" },
      data: { status: "OCCUPIED" } });
    if (claim.count !== 1) throw new AppError("Bed is no longer available", 409);
    Object.assign(changes, { status: "ADMITTED", visit_type: "IPD", bed_id: bed.id,
      admitted_at: new Date() });
  } else if (data.status === "COMPLETED" && current.status === "IN_CONSULTATION" && current.visit_type !== "IPD") {
    Object.assign(changes, { status: "COMPLETED", discharged_at: new Date() });
  } else if (data.status === "DISCHARGED" && current.status === "ADMITTED" && current.bed_id) {
    // No separate approval/clearance fields in the schema. Final discharge requires
    // non-cancelled invoice(s) recorded PAID with full payment; billing owns those records.
    const bills = await tx.invoices_payments.findMany({ where: { visit_id: current.id,
      status: { not: "CANCELLED" } }, select: { status: true, paid_amount: true, total: true } });
    if (!bills.length || bills.some(b => b.status !== "PAID" || b.paid_amount.lt(b.total))) {
      throw new AppError("Billing clearance pending", 409);
    }
    const otherVisit = await tx.visits_admissions.findFirst({ where: {
      id: { not: current.id }, bed_id: current.bed_id, status: { in: activeStatuses },
    }, select: { id: true } });
    if (otherVisit) throw new AppError("Bed has another active visit; contact administrator", 409);
    const bed = await tx.wards_beds.updateMany({ where: { id: current.bed_id, status: "OCCUPIED" },
      data: { status: "CLEANING" } });
    if (bed.count !== 1) throw new AppError("Bed status inconsistent; contact administrator", 409);
    Object.assign(changes, { status: "DISCHARGED", discharged_at: new Date() });
    // Keep historical bed_id for billing and admission history.
  } else {
    throw new AppError("Invalid visit status transition", 409);
  }
  return changes;
};

const updateVisit = async (id, data, actor, ipAddress) => {
  if (Object.hasOwn(data, "prescription_json") && actor?.role !== "DOCTOR") {
    throw new AppError("Prescription updates require DOCTOR", 403);
  }
  const { result, oldStatus, changedFields, oldBed } = await transaction(async (tx) => {
    const current = await tx.visits_admissions.findFirst({ where: { AND: [{ id }, scope(actor)] },
      select: { id: true, status: true, bed_id: true, visit_type: true, vitals_json: true } });
    if (!current) throw new AppError("Visit not found", 404);
    let changes;
    if (actor.role === "RECEPTIONIST") {
      if (current.status !== "WAITING") throw new AppError("Only waiting visits can be edited by reception", 409);
      changes = { chief_complaint: data.chief_complaint };
    } else if (actor.role === "DOCTOR") {
      changes = await doctorChanges(tx, current, data, actor);
    } else if (actor.role === "FLOOR_STAFF") {
      if (current.status !== "ADMITTED") throw new AppError("Patient is not admitted", 409);
      // The existing JSON field stores the most recent readings, with per-field
      // timestamps so partial readings are not mistaken for a new full set.
      const prior = current.vitals_json && typeof current.vitals_json === "object" && !Array.isArray(current.vitals_json)
        ? current.vitals_json : {};
      const now = new Date().toISOString();
      const readings_meta = { ...(prior.readings_meta || {}) };
      for (const field of Object.keys(data.vitals_json)) readings_meta[field] = { recorded_by: actor.id, at: now };
      changes = { vitals_json: { ...prior, ...data.vitals_json, recorded_by: actor.id, at: now, readings_meta } };
    } else throw new AppError("Visit updates forbidden", 403);
    const result = await tx.visits_admissions.update({ where: { id }, data: changes,
      select: selectFor(actor.role, true) });
    return { result, oldStatus: current.status, changedFields: Object.keys(changes), oldBed: current.bed_id };
  });
  await audit(actor, ipAddress, "UPDATE_VISIT", id, { status: oldStatus, bed_id: oldBed },
    { status: result.status, bed_id: result.bed_id, updated_fields: changedFields });
  return result;
};

module.exports = { createVisit, getAllVisits, getVisitById, updateVisit, getDoctors, getAvailableBeds };
