const { Prisma } = require('@prisma/client');
const env = require('../config/env');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || undefined;

  // Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        statusCode = 409;
        const fields = err.meta?.target ? err.meta.target.join(', ') : 'field';
        message = `Duplicate value already exists for: ${fields}`;
        break;
      }
      case 'P2025':
        statusCode = 404;
        message = 'Requested record not found';
        break;
      case 'P2003':
        statusCode = 400;
        message = 'Invalid reference: related record does not exist';
        break;
      case 'P2023':
        statusCode = 400;
        message = 'Invalid ID format (expected UUID)';
        break;
      default:
        statusCode = 400;
        message = 'Database request error';
        break;
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Invalid data sent to database query';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token has expired';
  }

  if (env.NODE_ENV === 'development') {
    console.error(`[ERROR] ${statusCode} - ${message}`, err.stack);
  } else if (statusCode >= 500) {
    console.error(`[ERROR] ${statusCode} - ${message}`);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(details && { details }),
    ...(env.NODE_ENV === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
};

module.exports = errorHandler;