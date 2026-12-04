export function requestLogger(req, res, next) {
  const started = performance.now();
  res.once('finish', () => console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${(performance.now() - started).toFixed(1)}ms`));
  next();
}
