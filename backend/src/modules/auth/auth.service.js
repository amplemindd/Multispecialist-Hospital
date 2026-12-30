const { prisma } = require('../../config/database');
const {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../../config/jwt');
const { comparePassword } = require('../../utils/password');
const AppError = require('../../utils/AppError');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

const login = async ({ email, password, device_info, ip_address }) => {
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.users.findUnique({
    where: { email: normalizedEmail },
    include: { staff: true },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.status === 'INACTIVE') {
    throw new AppError('Account is inactive. Contact Super Admin.', 403);
  }

  if (user.locked_until && user.locked_until > new Date()) {
    throw new AppError('Account temporarily locked due to failed attempts. Try again later.', 423);
  }

  const isMatch = await comparePassword(password, user.password_hash);
  if (!isMatch) {
    const failed = user.failed_attempts + 1;
    await prisma.users.update({
      where: { id: user.id },
      data: {
        failed_attempts: failed,
        locked_until: failed >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_DURATION_MS) : null,
      },
    });
    throw new AppError('Invalid email or password', 401);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await prisma.$transaction([
    prisma.users.update({
      where: { id: user.id },
      data: { failed_attempts: 0, locked_until: null, last_login_at: new Date() },
    }),
    prisma.auth_sessions.create({
      data: {
        user_id: user.id,
        refresh_token_hash: hashToken(refreshToken),
        device_info: device_info || null,
        ip_address: ip_address || null,
        expires_at: new Date(Date.now() + REFRESH_EXPIRY_MS),
      },
    }),
  ]);

  const { password_hash, ...safeUser } = user;
  return { user: safeUser, accessToken, refreshToken };
};

const refresh = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError('Refresh token is required', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const tokenHash = hashToken(refreshToken);

  const session = await prisma.auth_sessions.findFirst({
    where: {
      user_id: decoded.sub,
      refresh_token_hash: tokenHash,
      revoked_at: null,
      expires_at: { gt: new Date() },
    },
    include: { users: true },
  });

  if (!session || session.users.status !== 'ACTIVE') {
    throw new AppError('Session invalid or expired. Please login again.', 401);
  }

  const accessToken = signAccessToken(session.users);
  return { accessToken };
};

const logout = async (refreshToken) => {
  if (!refreshToken) return;
  await prisma.auth_sessions.updateMany({
    where: {
      refresh_token_hash: hashToken(refreshToken),
      revoked_at: null,
    },
    data: { revoked_at: new Date() },
  });
};

const getMe = async (userId) => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      status: true,
      allowed_floor_ids: true,
      last_login_at: true,
      created_at: true,
      staff: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return user;
};

module.exports = { login, refresh, logout, getMe };