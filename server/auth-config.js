export function authConfig() {
  const secret = process.env.JWT_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters. Generate a private random secret.');
  const value = process.env.JWT_EXPIRES_IN || '1h';
  if (!/^[1-9]\d*(s|m|h|d)?$/.test(value)) throw new Error('JWT_EXPIRES_IN must be a positive number of seconds or a value such as 1h.');
  const expiresIn = /^\d+$/.test(value) ? Number(value) : value;
  return { secret, expiresIn };
}
