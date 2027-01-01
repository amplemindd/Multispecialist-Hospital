const { prisma } = require('../../config/database');
const AppError = require('../../utils/AppError');
const { logAudit } = require('../../services/audit.service');

const VALID_WARD_TYPES = ['GENERAL', 'SEMI_PRIVATE', 'DELUXE', 'ICU', 'OT'];
const VALID_BED_STATUSES = ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'];

const getAllWardsBeds = async ({ floor_id, ward_type, status }) => {
  const where = {};
  if (floor_id) where.floor_id = floor_id;

  if (ward_type) {
    if (!VALID_WARD_TYPES.includes(ward_type)) {
      throw new AppError(`Invalid ward_type. Allowed: ${VALID_WARD_TYPES.join(', ')}`, 400);
    }
    where.ward_type = ward_type;
  }

  if (status) {
    if (!VALID_BED_STATUSES.includes(status)) {
      throw new AppError(`Invalid status. Allowed: ${VALID_BED_STATUSES.join(', ')}`, 400);
    }
    where.status = status;
  }

  return prisma.wards_beds.findMany({
    where,
    include: {
      floors: {
        select: { id: true, floor_number: true, floor_name: true },
      },
    },
    orderBy: [{ ward_code: 'asc' }, { bed_number: 'asc' }],
  });
};

const getWardBedById = async (id) => {
  const bed = await prisma.wards_beds.findUnique({
    where: { id },
    include: {
      floors: {
        select: { id: true, floor_number: true, floor_name: true },
      },
    },
  });

  if (!bed) throw new AppError('Ward/Bed not found', 404);
  return bed;
};

const createWardBed = async (payload, actorId) => {
  const {
    floor_id,
    ward_code,
    ward_name,
    ward_type,
    bed_number,
    charge_per_day,
    status = 'AVAILABLE',
  } = payload;

  if (!floor_id || !ward_code || !ward_name || !ward_type || !bed_number || charge_per_day === undefined) {
    throw new AppError(
      'floor_id, ward_code, ward_name, ward_type, bed_number, and charge_per_day are required',
      400
    );
  }

  if (!VALID_WARD_TYPES.includes(ward_type)) {
    throw new AppError(`Invalid ward_type. Allowed: ${VALID_WARD_TYPES.join(', ')}`, 400);
  }

  if (!VALID_BED_STATUSES.includes(status)) {
    throw new AppError(`Invalid status. Allowed: ${VALID_BED_STATUSES.join(', ')}`, 400);
  }

  const floor = await prisma.floors.findUnique({ where: { id: floor_id } });
  if (!floor) throw new AppError('Floor not found', 404);

  const existingBed = await prisma.wards_beds.findUnique({
    where: { bed_number: bed_number.trim() },
  });
  if (existingBed) {
    throw new AppError(`Bed number '${bed_number}' already exists`, 409);
  }

  const created = await prisma.wards_beds.create({
    data: {
      floor_id,
      ward_code: ward_code.trim().toUpperCase(),
      ward_name: ward_name.trim(),
      ward_type,
      bed_number: bed_number.trim().toUpperCase(),
      charge_per_day,
      status,
    },
    include: {
      floors: {
        select: { id: true, floor_number: true, floor_name: true },
      },
    },
  });

  await logAudit({
    actorUserId: actorId,
    action: 'CREATE_WARD_BED',
    entityType: 'wards_beds',
    entityId: created.id,
    newValues: created,
  });

  return created;
};

const updateWardBed = async (id, payload, actorId) => {
  const existing = await prisma.wards_beds.findUnique({ where: { id } });
  if (!existing) throw new AppError('Ward/Bed not found', 404);

  const data = {};

  if (payload.floor_id !== undefined) {
    const floor = await prisma.floors.findUnique({ where: { id: payload.floor_id } });
    if (!floor) throw new AppError('Floor not found', 404);
    data.floor_id = payload.floor_id;
  }

  if (payload.ward_code !== undefined) data.ward_code = payload.ward_code.trim().toUpperCase();
  if (payload.ward_name !== undefined) data.ward_name = payload.ward_name.trim();

  if (payload.ward_type !== undefined) {
    if (!VALID_WARD_TYPES.includes(payload.ward_type)) {
      throw new AppError(`Invalid ward_type. Allowed: ${VALID_WARD_TYPES.join(', ')}`, 400);
    }
    data.ward_type = payload.ward_type;
  }

  if (payload.bed_number !== undefined) {
    const normalizedBed = payload.bed_number.trim().toUpperCase();
    if (normalizedBed !== existing.bed_number) {
      const duplicate = await prisma.wards_beds.findUnique({
        where: { bed_number: normalizedBed },
      });
      if (duplicate) {
        throw new AppError(`Bed number '${normalizedBed}' already exists`, 409);
      }
    }
    data.bed_number = normalizedBed;
  }

  if (payload.charge_per_day !== undefined) data.charge_per_day = payload.charge_per_day;

  if (payload.status !== undefined) {
    if (!VALID_BED_STATUSES.includes(payload.status)) {
      throw new AppError(`Invalid status. Allowed: ${VALID_BED_STATUSES.join(', ')}`, 400);
    }
    data.status = payload.status;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError('Provide at least one field to update', 400);
  }

  const updated = await prisma.wards_beds.update({
    where: { id },
    data,
    include: {
      floors: {
        select: { id: true, floor_number: true, floor_name: true },
      },
    },
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UPDATE_WARD_BED',
    entityType: 'wards_beds',
    entityId: id,
    oldValues: existing,
    newValues: updated,
  });

  return updated;
};

const deleteWardBed = async (id, actorId) => {
  const existing = await prisma.wards_beds.findUnique({
    where: { id },
    include: {
      _count: {
        select: { visits_admissions: true },
      },
    },
  });

  if (!existing) throw new AppError('Ward/Bed not found', 404);

  if (existing._count.visits_admissions > 0) {
    throw new AppError('Cannot delete bed with existing visit/admission history.', 400);
  }

  await prisma.wards_beds.delete({ where: { id } });

  await logAudit({
    actorUserId: actorId,
    action: 'DELETE_WARD_BED',
    entityType: 'wards_beds',
    entityId: id,
    oldValues: existing,
  });

  return null;
};

module.exports = {
  getAllWardsBeds,
  getWardBedById,
  createWardBed,
  updateWardBed,
  deleteWardBed,
};