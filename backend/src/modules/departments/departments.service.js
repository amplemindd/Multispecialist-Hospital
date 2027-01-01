const { prisma } = require('../../config/database');
const AppError = require('../../utils/AppError');
const { logAudit } = require('../../services/audit.service');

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
      _count: {
        select: { staff: true, visits_admissions: true },
      },
    },
  });

  if (!department) throw new AppError('Department not found', 404);
  return department;
};

const createDepartment = async ({ department_code, department_name, description }, actorId) => {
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

  const created = await prisma.departments.create({
    data: {
      department_code: code,
      department_name: name,
      description: description ? description.trim() : null,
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

const updateDepartment = async (id, { department_code, department_name, description }, actorId) => {
  const existing = await prisma.departments.findUnique({ where: { id } });
  if (!existing) throw new AppError('Department not found', 404);

  const data = {};
  if (department_code !== undefined) data.department_code = department_code.trim().toUpperCase();
  if (department_name !== undefined) data.department_name = department_name.trim();
  if (description !== undefined) data.description = description ? description.trim() : null;

  const updated = await prisma.departments.update({
    where: { id },
    data,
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