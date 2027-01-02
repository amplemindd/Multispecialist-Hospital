const { prisma } = require('../../config/database');
const AppError = require('../../utils/AppError');
const { logAudit } = require('../../services/audit.service');

const VALID_FLOOR_STATUSES = ['ACTIVE', 'INACTIVE'];
const FLOOR_SCOPED_ROLES = ['FLOOR_MANAGER', 'FLOOR_STAFF'];

const MANAGER_SELECT = {
  id: true,
  employee_code: true,
  first_name: true,
  last_name: true,
  designation: true,
  phone: true,
  status: true,
};

const validateManagerStaff = async (managerStaffId) => {
  if (managerStaffId === null) return null; // unassign allowed

  const staff = await prisma.staff.findUnique({
    where: { id: managerStaffId },
    select: { id: true, status: true, user_id: true },
  });

  if (!staff) {
    throw new AppError('Assigned manager staff not found', 404);
  }
  if (staff.status !== 'ACTIVE') {
    throw new AppError('Only ACTIVE staff can be assigned as Floor Manager', 400);
  }
  return staff;
};

const getAllFloors = async ({ status }, currentUser) => {
  const where = {};

  if (status) {
    if (!VALID_FLOOR_STATUSES.includes(status)) {
      throw new AppError(`Invalid status. Allowed: ${VALID_FLOOR_STATUSES.join(', ')}`, 400);
    }
    where.status = status;
  }

  // Strict scoping: Floor Manager / Floor Staff only see their assigned floors
  if (currentUser && FLOOR_SCOPED_ROLES.includes(currentUser.role)) {
    where.id = { in: currentUser.allowed_floor_ids || [] };
  }

  return prisma.floors.findMany({
    where,
    include: {
      manager_staff: { select: MANAGER_SELECT },
      _count: {
        select: { wards_beds: true },
      },
    },
    orderBy: { floor_number: 'asc' },
  });
};

const getFloorById = async (id, currentUser) => {
  // Strict scoping check before DB fetch
  if (
    currentUser &&
    FLOOR_SCOPED_ROLES.includes(currentUser.role) &&
    !(currentUser.allowed_floor_ids || []).includes(id)
  ) {
    throw new AppError('Forbidden: You do not have access to this floor', 403);
  }

  const floor = await prisma.floors.findUnique({
    where: { id },
    include: {
      manager_staff: { select: MANAGER_SELECT },
      wards_beds: {
        orderBy: { bed_number: 'asc' },
      },
    },
  });

  if (!floor) throw new AppError('Floor not found', 404);
  return floor;
};

const createFloor = async (payload, actorId) => {
  const { floor_number, floor_name, status = 'ACTIVE', manager_staff_id } = payload;

  if (floor_number === undefined || floor_number === null || !floor_name) {
    throw new AppError('floor_number and floor_name are required', 400);
  }

  const parsedFloorNumber = Number(floor_number);
  if (!Number.isInteger(parsedFloorNumber)) {
    throw new AppError('floor_number must be an integer', 400);
  }

  if (!VALID_FLOOR_STATUSES.includes(status)) {
    throw new AppError(`Invalid status. Allowed: ${VALID_FLOOR_STATUSES.join(', ')}`, 400);
  }

  const existing = await prisma.floors.findUnique({
    where: { floor_number: parsedFloorNumber },
  });

  if (existing) {
    throw new AppError(`Floor number ${parsedFloorNumber} already exists`, 409);
  }

  let managerStaff = null;
  if (manager_staff_id !== undefined && manager_staff_id !== null) {
    managerStaff = await validateManagerStaff(manager_staff_id);
  }

  const created = await prisma.$transaction(async (tx) => {
    const floor = await tx.floors.create({
      data: {
        floor_number: parsedFloorNumber,
        floor_name: floor_name.trim(),
        status,
        manager_staff_id: managerStaff ? managerStaff.id : null,
      },
      include: {
        manager_staff: { select: MANAGER_SELECT },
      },
    });

    // Automatically add this floor to the manager's allowed_floor_ids
    if (managerStaff) {
      const user = await tx.users.findUnique({
        where: { id: managerStaff.user_id },
        select: { allowed_floor_ids: true },
      });
      const updatedFloors = Array.from(
        new Set([...(user?.allowed_floor_ids || []), floor.id])
      );
      await tx.users.update({
        where: { id: managerStaff.user_id },
        data: { allowed_floor_ids: updatedFloors },
      });
    }

    return floor;
  });

  await logAudit({
    actorUserId: actorId,
    action: 'CREATE_FLOOR',
    entityType: 'floors',
    entityId: created.id,
    newValues: created,
  });

  return created;
};

const updateFloor = async (id, payload, actorId) => {
  const existing = await prisma.floors.findUnique({ where: { id } });
  if (!existing) throw new AppError('Floor not found', 404);

  const data = {};

  if (payload.floor_number !== undefined) {
    const parsedFloorNumber = Number(payload.floor_number);
    if (!Number.isInteger(parsedFloorNumber)) {
      throw new AppError('floor_number must be an integer', 400);
    }

    if (parsedFloorNumber !== existing.floor_number) {
      const duplicate = await prisma.floors.findUnique({
        where: { floor_number: parsedFloorNumber },
      });
      if (duplicate) {
        throw new AppError(`Floor number ${parsedFloorNumber} already exists`, 409);
      }
    }
    data.floor_number = parsedFloorNumber;
  }

  if (payload.floor_name !== undefined) {
    if (!payload.floor_name.trim()) {
      throw new AppError('floor_name cannot be empty', 400);
    }
    data.floor_name = payload.floor_name.trim();
  }

  if (payload.status !== undefined) {
    if (!VALID_FLOOR_STATUSES.includes(payload.status)) {
      throw new AppError(`Invalid status. Allowed: ${VALID_FLOOR_STATUSES.join(', ')}`, 400);
    }
    data.status = payload.status;
  }

  let newManagerStaff = null;
  if (payload.manager_staff_id !== undefined) {
    newManagerStaff = await validateManagerStaff(payload.manager_staff_id);
    data.manager_staff_id = newManagerStaff ? newManagerStaff.id : null;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(
      'Provide at least one field to update (floor_number, floor_name, status, manager_staff_id)',
      400
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const floor = await tx.floors.update({
      where: { id },
      data,
      include: {
        manager_staff: { select: MANAGER_SELECT },
      },
    });

    // Ensure newly assigned manager has access to this floor in allowed_floor_ids
    if (newManagerStaff) {
      const user = await tx.users.findUnique({
        where: { id: newManagerStaff.user_id },
        select: { allowed_floor_ids: true },
      });
      const updatedFloors = Array.from(
        new Set([...(user?.allowed_floor_ids || []), floor.id])
      );
      await tx.users.update({
        where: { id: newManagerStaff.user_id },
        data: { allowed_floor_ids: updatedFloors },
      });
    }

    return floor;
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UPDATE_FLOOR',
    entityType: 'floors',
    entityId: id,
    oldValues: existing,
    newValues: updated,
  });

  return updated;
};

const deleteFloor = async (id, actorId) => {
  const existing = await prisma.floors.findUnique({
    where: { id },
    include: {
      _count: {
        select: { wards_beds: true },
      },
    },
  });

  if (!existing) throw new AppError('Floor not found', 404);

  if (existing._count.wards_beds > 0) {
    throw new AppError(
      'Cannot delete floor with assigned wards/beds. Remove or reassign them first.',
      400
    );
  }

  await prisma.floors.delete({ where: { id } });

  await logAudit({
    actorUserId: actorId,
    action: 'DELETE_FLOOR',
    entityType: 'floors',
    entityId: id,
    oldValues: existing,
  });

  return null;
};

module.exports = {
  getAllFloors,
  getFloorById,
  createFloor,
  updateFloor,
  deleteFloor,
};