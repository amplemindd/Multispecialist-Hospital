const { randomUUID } = require("node:crypto");
const { prisma } = require("../../config/database");
const { hashPassword } = require("../../utils/password");
const { logAudit } = require("../../services/audit.service");
const AppError = require("../../utils/AppError");

const generateEmployeeCode = () =>
  `HMS-EMP-${randomUUID().replace(/-/g, "").toUpperCase()}`;

const ADMIN_ROLES = ["SUPER_ADMIN", "HOSPITAL_ADMIN"];

// Resolves department_id from req.user or falls back to querying staff table
const resolveUserDepartmentId = async (currentUser) => {
  if (currentUser?.department_id) return currentUser.department_id;
  if (!currentUser?.id) return null;

  const staffRecord = await prisma.staff.findUnique({
    where: { user_id: currentUser.id },
    select: { department_id: true },
  });
  return staffRecord?.department_id || null;
};

// Preserve the original POST response shape.
const createUserSelect = {
  id: true,
  username: true,
  email: true,
  role: true,
  status: true,
};

const createStaffSelect = {
  id: true,
  user_id: true,
  employee_code: true,
  first_name: true,
  last_name: true,
  department_id: true,
  designation: true,
  is_doctor: true,
  status: true,
};

const listStaffSelect = {
  ...createStaffSelect,
  qualification: true,
  joining_date: true,
  shift_time: true,
  users: { select: { role: true, status: true } },
  departments: {
    select: { id: true, department_code: true, department_name: true },
  },
};

// Accessible only to SUPER_ADMIN / HOSPITAL_ADMIN. Do not return password hashes,
// Aadhaar/PAN, full account numbers, or other credentials in API responses.
const detailStaffSelect = {
  ...listStaffSelect,
  users: { select: createUserSelect },
  date_of_birth: true,
  gender: true,
  phone: true,
  emergency_contact: true,
  address: true,
  medical_reg_no: true,
  specialization: true,
  consultation_fee: true,
  opd_room: true,
  salary_type: true,
  base_salary: true,
  consultation_share: true,
};

const assertDepartmentExists = async (db, id) => {
  const department = await db.departments.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!department) throw new AppError("Department not found", 404);
};

// Register account and staff as one database transaction.
const createStaff = async (data, actorUserId, ipAddress) => {
  const passwordHash = await hashPassword(data.password);
  const employeeCode = generateEmployeeCode();
  const isDoctor = data.role === "DOCTOR";

  const result = await prisma.$transaction(async (tx) => {
    await assertDepartmentExists(tx, data.department_id);

    const user = await tx.users.create({
      data: {
        username: data.username,
        email: data.email,
        password_hash: passwordHash,
        role: data.role,
        status: "ACTIVE",
        allowed_floor_ids: [],
      },
      select: createUserSelect,
    });

    const staff = await tx.staff.create({
      data: {
        user_id: user.id,
        department_id: data.department_id,
        employee_code: employeeCode,
        first_name: data.first_name,
        last_name: data.last_name,
        date_of_birth: new Date(data.date_of_birth),
        gender: data.gender,
        phone: data.phone,
        emergency_contact: data.emergency_contact,
        address: data.address,
        aadhaar_pan_no: data.aadhaar_pan_no,
        qualification: data.qualification,
        designation: data.designation,
        joining_date: new Date(data.joining_date),
        shift_time: data.shift_time,
        is_doctor: isDoctor,
        medical_reg_no: isDoctor ? data.medical_reg_no : null,
        specialization: isDoctor ? data.specialization : null,
        consultation_fee: isDoctor ? data.consultation_fee : null,
        opd_room: isDoctor ? data.opd_room : null,
        salary_type: data.salary_type,
        base_salary: data.base_salary,
        consultation_share: isDoctor ? data.consultation_share : 0,
        bank_account_no: data.bank_account_no,
        bank_ifsc: data.bank_ifsc,
        status: "ACTIVE",
      },
      select: createStaffSelect,
    });
    return { user, staff };
  });

  await logAudit({
    actorUserId,
    action: "CREATE_STAFF",
    entityType: "staff",
    entityId: result.staff.id,
    newValues: {
      staff_id: result.staff.id,
      user_id: result.user.id,
      employee_code: result.staff.employee_code,
      role: result.user.role,
    },
    ipAddress,
  });
  return result;
};

// List, filter and search staff with a bounded page size.
const getAllStaff = async (
  { page = 1, limit = 20, search, department_id, role, status } = {},
  currentUser,
) => {
  const where = {};

  if (currentUser?.role === "DEPARTMENT_HEAD") {
    const hodDepartmentId = await resolveUserDepartmentId(currentUser);
    if (!hodDepartmentId) {
      throw new AppError("Forbidden: No department assigned to your account", 403);
    }
    if (department_id && department_id !== hodDepartmentId) {
      throw new AppError("Forbidden: You do not have access to this department", 403);
    }
    where.department_id = hodDepartmentId;
  } else if (department_id) {
    where.department_id = department_id;
  }

  if (status) where.status = status;
  if (role) where.users = { is: { role } };
  if (search) {
    const contains = (value) => ({ contains: value, mode: "insensitive" });
    const terms = search.split(/\s+/);
    // Match each word against name, designation or employee code.
    where.AND = terms.map((term) => ({
      OR: [
        { first_name: contains(term) },
        { last_name: contains(term) },
        { employee_code: contains(term) },
        { designation: contains(term) },
      ],
    }));
  }

  const [staff, total] = await prisma.$transaction([
    prisma.staff.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { employee_code: "asc" },
      select: listStaffSelect,
    }),
    prisma.staff.count({ where }),
  ]);

  return {
    staff,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getStaffById = async (id, currentUser) => {
  const isAdmin = currentUser && ADMIN_ROLES.includes(currentUser.role);
  const staff = await prisma.staff.findUnique({
    where: { id },
    select: isAdmin ? detailStaffSelect : listStaffSelect,
  });
  if (!staff) throw new AppError("Staff member not found", 404);

  if (currentUser?.role === "DEPARTMENT_HEAD") {
    const hodDepartmentId = await resolveUserDepartmentId(currentUser);
    if (!hodDepartmentId || staff.department_id !== hodDepartmentId) {
      throw new AppError("Forbidden: You do not have access to this staff member", 403);
    }
  }

  return staff;
};

const doctorFields = [
  "medical_reg_no",
  "specialization",
  "consultation_fee",
  "opd_room",
  "consultation_share",
];

// The controller passes a validated, strict whitelist of profile fields.
// Role changes and account lifecycle changes belong to the users module.
const updateStaff = async (id, data, actorUserId, ipAddress) => {
  const result = await prisma
    .$transaction(
      async (tx) => {
        const existing = await tx.staff.findUnique({
          where: { id },
          select: {
            id: true,
            user_id: true,
            is_doctor: true,
            status: true,
            department_id: true,
            designation: true,
            shift_time: true,
            medical_reg_no: true,
            specialization: true,
            users: { select: { role: true } },
          },
        });
        if (!existing) throw new AppError("Staff member not found", 404);
        if (existing.status === "TERMINATED") {
          throw new AppError("Terminated staff profiles cannot be edited", 409);
        }

        const isDoctor = existing.users.role === "DOCTOR";
        if (existing.is_doctor !== isDoctor) {
          throw new AppError(
            "Staff role and doctor profile are inconsistent. Contact Super Admin.",
            409,
          );
        }
        if (data.department_id !== undefined) {
          await assertDepartmentExists(tx, data.department_id);
        }

        if (
          !isDoctor &&
          doctorFields.some((field) => Object.hasOwn(data, field))
        ) {
          throw new AppError(
            "Doctor-specific fields are not allowed for this staff member",
            400,
          );
        }

        // Check the final merged doctor profile, not only fields present in PATCH.
        if (isDoctor) {
          for (const field of ["medical_reg_no", "specialization"]) {
            const value = Object.hasOwn(data, field)
              ? data[field]
              : existing[field];
            if (!value?.trim()) {
              throw new AppError(`${field} is required for doctors`, 400);
            }
          }
        }

        const updateData = { ...data };
        for (const field of ["date_of_birth", "joining_date"]) {
          if (updateData[field] !== undefined) {
            updateData[field] = new Date(updateData[field]);
          }
        }

        const staff = await tx.staff.update({
          where: { id },
          data: updateData,
          select: detailStaffSelect,
        });
        return { existing, staff };
      },
      { isolationLevel: "Serializable" },
    )
    .catch((error) => {
      // Serializable conflicts may be retried by the client.
      if (error?.code === "P2034") {
        throw new AppError(
          "Staff record changed concurrently. Please retry.",
          409,
        );
      }
      throw error;
    });

  // Audit field names; only non-sensitive operational values are retained.
  // Never write identity, bank, salary, contact details or passwords to logs.
  const safeFields = ["department_id", "designation", "shift_time"];
  const oldValues = {};
  const newValues = { updated_fields: Object.keys(data) };
  for (const field of safeFields) {
    if (Object.hasOwn(data, field)) {
      oldValues[field] = result.existing[field];
      newValues[field] = result.staff[field];
    }
  }
  await logAudit({
    actorUserId,
    action: "UPDATE_STAFF",
    entityType: "staff",
    entityId: id,
    oldValues,
    newValues,
    ipAddress,
  });
  return result.staff;
};

const deleteStaff = async (id, actorUserId, ipAddress) => {
  const result = await prisma
    .$transaction(
      async (tx) => {
        const existing = await tx.staff.findUnique({
          where: { id },
          select: {
            id: true,
            user_id: true,
            status: true,
            users: {
              select: {
                role: true,
                status: true,
              },
            },
          },
        });

        if (!existing) {
          throw new AppError("Staff member not found", 404);
        }

        if (
          existing.user_id === actorUserId ||
          existing.users.role === "SUPER_ADMIN"
        ) {
          throw new AppError("Cannot terminate a Super Admin account", 403);
        }

        if (existing.status === "TERMINATED") {
          throw new AppError("Staff is already terminated", 409);
        }

        const staff = await tx.staff.update({
          where: { id },
          data: {
            status: "TERMINATED",
          },
          select: createStaffSelect,
        });

        await tx.users.update({
          where: {
            id: existing.user_id,
          },
          data: {
            status: "INACTIVE",
          },
        });

        await tx.auth_sessions.updateMany({
          where: {
            user_id: existing.user_id,
            revoked_at: null,
          },
          data: {
            revoked_at: new Date(),
          },
        });

        return { existing, staff };
      },
      { isolationLevel: "Serializable" },
    )
    .catch((error) => {
      if (error.code === "P2034") {
        throw new AppError(
          "Staff record changed concurrently. Please retry.",
          409,
        );
      }

      throw error;
    });

  await logAudit({
    actorUserId,
    action: "TERMINATE_STAFF",
    entityType: "staff",
    entityId: id,
    oldValues: {
      staff_status: result.existing.status,
      user_status: result.existing.users.status,
    },
    newValues: {
      staff_status: "TERMINATED",
      user_status: "INACTIVE",
    },
    ipAddress,
  });

  return result.staff;
};

module.exports = {
  createStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deleteStaff,
};