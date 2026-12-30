const { prisma } = require('../config/database');
const { verifyAccessToken } = require('../config/jwt');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Access token missing or malformed', 401);
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw new AppError('Invalid or expired access token', 401);
  }

  const user = await prisma.users.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      status: true,
      allowed_floor_ids: true,
    },
  });

  if (!user) {
    throw new AppError('User account no longer exists', 401);
  }

  if (user.status !== 'ACTIVE') {
    throw new AppError(`Account is ${user.status.toLowerCase()}. Contact Super Admin.`, 403);
  }

  req.user = user;
  next();
});

module.exports = authenticate;