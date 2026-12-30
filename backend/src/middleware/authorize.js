const AppError = require('../utils/AppError');

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Forbidden: requires role [${allowedRoles.join(', ')}]`,
        403
      )
    );
  }

  next();
};

module.exports = authorize;