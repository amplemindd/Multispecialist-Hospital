const { prisma } = require('../../config/database');
const AppError = require('../../utils/AppError');
const { logAudit } = require('../../services/audit.service');

const VALID_FLOOR_STATUSES = ['ACTIVE', 'INACTIVE'];

const getAllFloors = async ({ status }) => {
  const where = {};
  if (status) {
    if (!VALID_FLOOR_STATUSES.includes(status)) {
      throw new AppError(`Invalid status. Allowed: ${VALID_FLOOR_STATUSES.join(', ')}`, 400);
    }
    where.status = status;
  }

  return prisma.floors.findMany({
    where,
    include: {
      _count: {
        select: { wards_beds: true },
      },
    },
    orderBy: { floor_number: 'asc' },
  });
};

const getFloorById = async (id) => {
  const floor = await prisma.floors.findUnique({
    where: { id },
    include: {
      wards_beds: {
        orderBy: { bed_number: 'asc' },
      },
    },
  });

  if (!floor) throw new AppError('Floor not found', 404);
  return floor;
};

const createFloor = async (payload, actorId) => {
  const { floor_number, floor_name, status = 'ACTIVE' } = payload;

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

  const created = await prisma.floors.create({
    data: {
      floor_number: parsedFloorNumber,
      floor_name: floor_name.trim(),
      status,
    },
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

  if (Object.keys(data).length === 0) {
    throw new AppError('Provide at least one field to update (floor_number, floor_name, status)', 400);
  }

  const updated = await prisma.floors.update({
    where: { id },
    data,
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