export function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function translateDatabaseError(error) {
  if (error.name === 'ValidationError') {
    return { status: 400, body: { error: 'Validation failed', details: Object.entries(error.errors).map(([path, problem]) => `${path}: ${problem.message}`) } };
  }
  if (error.name === 'CastError') return { status: 400, body: { error: `Invalid value for ${error.path}`, details: [`${error.path}: ${error.message}`] } };
  if (error.code === 11000) return { status: 409, body: { error: 'A record with the same unique fields already exists' } };
  if (error.status === 400) return { status: 400, body: { error: error.message } };
  return null;
}
