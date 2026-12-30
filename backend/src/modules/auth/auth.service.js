const crypto = require('crypto');
const prisma = require('../../config/database');
const { comparePassword } = require('../../utils/password');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../../config/jwt');

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const loginUser = async ({ identifier, password, deviceInfo, ipAddress }) => {
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }],
    },
    include: {
      staffProfile: {
        select: { id: true, firstName: true, lastName: true, designation: true },
      },
    },
  });

  if (!user) {
    throw createHttpError(401, 'Invalid credentials');
  }

  if (user.status !== 'ACTIVE') {
    throw createHttpError(403, `Account is ${user.status.toLowerCase()}`);
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    throw createHttpError(423, 'Account temporarily locked. Try again later.');
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    const failedAttempts = user.failedAttempts + 1;
    const lockedUntil =
      failedAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

    await prisma.user.update({
      where: { id: user.id },
      data: { failedAttempts, lockedUntil },
    });

    throw createHttpError(401, 'Invalid credentials');
  }

  // Reset failed attempts & update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });

  const payload = {
    userId: user.id,
    role: user.role,
    allowedFloorIds: user.allowedFloorIds || [],
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({ userId: user.id });

  await prisma.authSession.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      deviceInfo: deviceInfo || null,
      ipAddress: ipAddress || null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      allowedFloorIds: user.allowedFloorIds,
      staffProfile: user.staffProfile,
    },
  };
};

const refreshAccessToken = async (refreshToken) => {
  if (!refreshToken) {
    throw createHttpError(401, 'Refresh token missing');
  }

  const decoded = verifyRefreshToken(refreshToken);
  const tokenHash = hashToken(refreshToken);

  const session = await prisma.authSession.findFirst({
    where: {
      userId: decoded.userId,
      refreshTokenHash: tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: true },
  });

  if (!session || session.user.status !== 'ACTIVE') {
    throw createHttpError(401, 'Invalid or expired session');
  }

  const payload = {
    userId: session.user.id,
    role: session.user.role,
    allowedFloorIds: session.user.allowedFloorIds || [],
  };

  return { accessToken: generateAccessToken(payload) };
};

const logoutUser = async (refreshToken) => {
  if (!refreshToken) return;

  await prisma.authSession.updateMany({
    where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

const getCurrentUser = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      allowedFloorIds: true,
      status: true,
      lastLoginAt: true,
      staffProfile: true,
    },
  });

  if (!user) {
    throw createHttpError(404, 'User not found');
  }

  return user;
};

module.exports = {
  loginUser,
  refreshAccessToken,
  logoutUser,
  getCurrentUser,
};