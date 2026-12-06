const errorHandler = (err, req, res, next) => {
  let status = err.status || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message;
  if ([23505, '23505', '23503'].includes(err.code)) { status = 409; message = err.message; }
  res.status(status).json({ message: status >= 500 && status !== 503 ? 'Server error. Please try again.' : message });
};
module.exports = errorHandler;
