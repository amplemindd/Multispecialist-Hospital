const { prisma } = require('../../config/database');
const AppError = require('../../utils/AppError');
const { hashPassword } = require('../../utils/password');
const { logAudit } = require('../../services/audit.service');

const VALID_ROLES = [
  'SUPER_ADMIN',
  'RECEPTIONIST',
  'DOCTOR',
  'FLOOR_STAFF',
  'LAB_TECH',
  'BILLING_STAFF',
];

const VALID_STATUSES = ['ACTIVE', 'INACTIVE', 'LOCKED'];

const userSelect = {
  id: true,
  username: true,
  email: true,
  role: true,
  status: true,
  allowed_floor_ids: true,
  failed_attempts: true,
  locked_until: true,
  last_login_at: true,
  created_at: true,
  updated_at: true,
  staff: {
    select: {
      id: true,
      employee_code: true,
      first_name: true,
      last_name: true,
      designation: true,
    },
  },
};

const getAllUsers = async ({ role, status, search }) => {
  const where = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { username: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  return prisma.users.findMany({
    where,
    select: userSelect,
    orderBy: { created_at: 'desc' },
  });
};

const getUserById = async (id) => {
  const user = await prisma.users.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user) throw new AppError('User not found', 404);
  return user;
};

const createUser = async (payload, actorId) => {
  const { username, email, password, role, allowed_floor_ids = [], staff_id = null } = payload;

  if (!username || !email || !password || !role) {
    throw new AppError('username, email, password, and role are required', 400);
  }

  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters', 400);
  }

  if (!VALID_ROLES.includes(role)) {
    throw new AppError(`Invalid role. Allowed: ${VALID_ROLES.join(', ')}`, 400);
  }

  if (!Array.isArray(allowed_floor_ids)) {
    throw new AppError('allowed_floor_ids must be an array of UUIDs', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim();

  const existing = await prisma.users.findFirst({
    where: {
      OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
    },
  });

  if (existing) {
    throw new AppError('User with this email or username already exists', 409);
  }

  const passwordHash = await hashPassword(password);

  const created = await prisma.users.create({
    data: {
      username: normalizedUsername,
      email: normalizedEmail,
      password_hash: passwordHash,
      role,
      status: 'ACTIVE',
      allowed_floor_ids,
      ...(staff_id ? { staff: { connect: { id: staff_id } } } : {}),
    },
    select: userSelect,
  });

  await logAudit({
    actorUserId: actorId,
    action: 'CREATE_USER',
    entityType: 'users',
    entityId: created.id,
    newValues: {
      username: created.username,
      email: created.email,
      role: created.role,
      allowed_floor_ids: created.allowed_floor_ids,
    },
  });

  return created;
};

const updateUserRole = async (id, role, actorId) => {
  if (!VALID_ROLES.includes(role)) {
    throw new AppError(`Invalid role. Allowed: ${VALID_ROLES.join(', ')}`, 400);
  }

  const existing = await prisma.users.findUnique({ where: { id } });
  if (!existing) throw new AppError('User not found', 404);

  const updated = await prisma.users.update({
    where: { id },
    data: { role, updated_at: new Date() },
    select: userSelect,
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UPDATE_USER_ROLE',
    entityType: 'users',
    entityId: id,
    oldValues: { role: existing.role },
    newValues: { role: updated.role },
  });

  return updated;
};

const updateUserStatus = async (id, status, actorId) => {
  if (!VALID_STATUSES.includes(status)) {
    throw new AppError(`Invalid status. Allowed: ${VALID_STATUSES.join(', ')}`, 400);
  }

  const existing = await prisma.users.findUnique({ where: { id } });
  if (!existing) throw new AppError('User not found', 404);

  if (id === actorId && status !== 'ACTIVE') {
    throw new AppError('You cannot deactivate or lock your own account', 400);
  }

  const updated = await prisma.users.update({
    where: { id },
    data: {
      status,
      ...(status === 'ACTIVE' ? { failed_attempts: 0, locked_until: null } : {}),
      updated_at: new Date(),
    },
    select: userSelect,
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UPDATE_USER_STATUS',
    entityType: 'users',
    entityId: id,
    oldValues: { status: existing.status },
    newValues: { status: updated.status },
  });

  return updated;
};

const updateUserFloors = async (id, allowedFloorIds, actorId) => {
  if (!Array.isArray(allowedFloorIds)) {
    throw new AppError('allowed_floor_ids must be an array of UUIDs', 400);
  }

  const existing = await prisma.users.findUnique({ where: { id } });
  if (!existing) throw new AppError('User not found', 404);

  const updated = await prisma.users.update({
    where: { id },
    data: {
      allowed_floor_ids: allowedFloorIds,
      updated_at: new Date(),
    },
    select: userSelect,
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UPDATE_USER_FLOORS',
    entityType: 'users',
    entityId: id,
    oldValues: { allowed_floor_ids: existing.allowed_floor_ids },
    newValues: { allowed_floor_ids: updated.allowed_floor_ids },
  });

  return updated;
};

const resetUserPassword = async (id, newPassword, actorId) => {
  if (!newPassword || newPassword.length < 6) {
    throw new AppError('newPassword is required and must be at least 6 characters', 400);
  }

  const existing = await prisma.users.findUnique({ where: { id } });
  if (!existing) throw new AppError('User not found', 404);

  const passwordHash = await hashPassword(newPassword);

  const [updated] = await prisma.$transaction([
    prisma.users.update({
      where: { id },
      data: {
        password_hash: passwordHash,
        failed_attempts: 0,
        locked_until: null,
        updated_at: new Date(),
      },
      select: userSelect,
    }),
    prisma.auth_sessions.updateMany({
      where: { user_id: id, revoked_at: null },
      data: { revoked_at: new Date() },
    }),
  ]);

  await logAudit({
    actorUserId: actorId,
    action: 'ADMIN_RESET_PASSWORD',
    entityType: 'users',
    entityId: id,
    newValues: { password_reset: true },
  });

  return updated;
};

const unlockUser = async (id, actorId) => {
  const existing = await prisma.users.findUnique({ where: { id } });
  if (!existing) throw new AppError('User not found', 404);

  const updated = await prisma.users.update({
    where: { id },
    data: {
      status: existing.status === 'LOCKED' ? 'ACTIVE' : existing.status,
      failed_attempts: 0,
      locked_until: null,
      updated_at: new Date(),
    },
    select: userSelect,
  });

  await logAudit({
    actorUserId: actorId,
    action: 'UNLOCK_USER',
    entityType: 'users',
    entityId: id,
    oldValues: { status: existing.status, failed_attempts: existing.failed_attempts },
    newValues: { status: updated.status, failed_attempts: 0, locked_until: null },
  });

  return updated;
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUserRole,
  updateUserStatus,
  updateUserFloors,
  resetUserPassword,
  unlockUser,
};