export function errorHandler(error, req, res, next) {
  console.error(error);
  if (error.name === 'MulterError') return res.status(400).json({ message: error.message });
  res.status(error.status || 500).json({ message: error.message || 'An unexpected error occurred.' });
}
