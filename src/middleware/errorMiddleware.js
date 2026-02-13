// Create a new file: src/middleware/errorMiddleware.js
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message: err.message || 'Internal Server Error'
  });
};

module.exports = errorHandler;