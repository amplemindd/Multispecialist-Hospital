const floorAccess = (paramName = 'floor_id') => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  // SUPER_ADMIN bypasses floor restrictions
  if (req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  const targetFloorId =
    req.params[paramName] || req.query[paramName] || req.body?.[paramName];

  if (!targetFloorId) {
    return next();
  }

  const allowed = req.user.allowed_floor_ids || [];
  if (!allowed.includes(targetFloorId)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you do not have access to this floor',
    });
  }

  next();
};

module.exports = floorAccess;