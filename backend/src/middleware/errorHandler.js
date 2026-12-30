const env = require('../config/env');
const { sendError } = require('../utils/apiResponse');

const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Something went wrong on the server';
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err.message);
  return sendError(res, { statusCode, message });
};

module.exports = { notFoundHandler, errorHandler };