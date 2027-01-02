const { prisma } = require('../../config/database');
const AppError = require('../../utils/AppError');
const { logAudit } = require('../../services/audit.service');

const HEAD_STAFF_SELECT = {
  id: true,
  employee_code: true,
  first_name: true,
  last_name: true,
  designation: true,
  phone: true,
  status: true,
};

const validateHeadStaff = async (headStaffId) => {
  if (headStaffId === null) return null; // unassign allowed

  const staff = await prisma.staff.findUnique({
    where: { id: headStaffId },
    select: { id: true, status: true },
  });

  if (!staff) {
    throw new AppError('Assigned department head staff not found', 404);
  }
  if (staff.status !== 'ACTIVE') {
    throw new AppError('Only ACTIVE staff can be assigned as Department Head', 400);
  }
  return staff;
};

const getAllDepartments = async ({ search }) => {
  const where = {};
  if (search) {
    where.OR = [
      { department_name: { contains: search, mode: 'insensitive' } },
      { department_code: { contains: search, mode: 'insensitive' } },
    ];
  }

  return prisma.departments.findMany({
    where,
    include: {
      head_staff: { select: HEAD_STAFF_SELECT },
      _count: {
        select: { staff: true, visits_admissions: true },
      },
    },
    orderBy: { department_name: 'asc' },
  });
};

const getDepartmentById = async (id) => {
  const department = await prisma.departments.findUnique({
    where: { id },
    include: {
      head_staff: { select: HEAD_STAFF_SELECT },
      _count: {
        select: { staff: true, visits_admissions: true },
      },
    },
  });

  if (!department) throw new AppError('Department not found', 404);
  return department;
};

const createDepartment = async (
  { department_code, department_name, description, head_staff_id },
  actorId
) => {
  if (!department_code || !department_name) {
    throw new AppError('department_code and department_name are required', 400);
  }

  const code = department_code.trim().toUpperCase();
  const name = department_name.trim();

  const existing = await prisma.departments.findFirst({
    where: {
      OR: [{ department_code: code }, { department_name: name }],
    },
  });

  if (existing) {
    throw new AppError('Department with this code or name already exists', 409);
  }

  let headStaff = null;
  if (head_staff_id !== undefined && head_staff_id !== null) {
    headStaff = await validateHeadStaff(head_staff_id);
  }

  const created = await prisma.departments.create({
    data: {
      department_code: code,
      department_name: name,
      description: description ? description.trim() : null,
      head_staff_id: headStaff ? headStaff.id : null,
    },
    include: {
      head_staff: { select: HEAD_STAFF_SELECT },
    },
  });

  await logAudit({
    actorUserId: actorId,
    action: 'CREATE_DEPARTMENT',
    entityType: 'departments',
    entityId: created.id,
    newValues: created,
  });

  return created;
};

const updateDepartment = async (
  id,
  { department_code, department_name, description, head_staff_id },
  actorId
) => {
  const existing = await prisma.departments.findUnique({ where: { id } });
  if (!existing) throw new AppError('Department not found', 404);

  const data = {};
  if (department_code !== undefined) data.department_code = department_code.trim().toUpperCase();
  if (department_name !== undefined) data.department_name = department_name.trim();
  if (description !== undefined) data.description = description ? description.trim() : null;

  if (head_staff_id !== undefined) {
    const headStaff = await validateHeadStaff(head_staff_id);
    data.head_staff_id = headStaff ? headStaff.id : null;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(
      'Provide at least one field to update (department_code, department_name, description, head_staff_id)',
      400
    );
  }

  const updated = await prisma.departments.update({
    where: { id },
    data,
    include: {
      head_staff: { select: HEAD_STAFF_SELECT },
    },
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UPDATE_DEPARTMENT',
    entityType: 'departments',
    entityId: id,
    oldValues: existing,
    newValues: updated,
  });

  return updated;
};

const deleteDepartment = async (id, actorId) => {
  const existing = await prisma.departments.findUnique({
    where: { id },
    include: { _count: { select: { staff: true, visits_admissions: true } } },
  });

  if (!existing) throw new AppError('Department not found', 404);

  if (existing._count.staff > 0 || existing._count.visits_admissions > 0) {
    throw new AppError(
      'Cannot delete department with linked staff or patient visits',
      400
    );
  }

  await prisma.departments.delete({ where: { id } });

  await logAudit({
    actorUserId: actorId,
    action: 'DELETE_DEPARTMENT',
    entityType: 'departments',
    entityId: id,
    oldValues: existing,
  });

  return { id };
};

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};