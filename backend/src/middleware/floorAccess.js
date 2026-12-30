const AppError = require('../utils/AppError');

const floorAccess = (paramName = 'floor_id') => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  // SUPER_ADMIN ko sab floors ka full access hai
  if (req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  const targetFloorId =
    req.params?.[paramName] || req.query?.[paramName] || req.body?.[paramName];

  if (!targetFloorId) {
    return next();
  }

  const allowedFloors = req.user.allowed_floor_ids || [];
  if (!allowedFloors.includes(targetFloorId)) {
    return next(
      new AppError('Forbidden: you do not have access to this floor', 403)
    );
  }

  next();
};

module.exports = floorAccess;