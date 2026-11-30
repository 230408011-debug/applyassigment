const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export async function request(path, { body, ...options } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const details = Array.isArray(data?.details) ? data.details : [];
    const error = new Error([data?.error || `Request failed with status ${response.status}`, ...details].join('\n'));
    error.status = response.status;
    error.details = details;
    throw error;
  }
  const data = response.status === 204 ? null : await response.json();
  return { data, headers: response.headers };
}

export async function jsonRequest(path, options) {
  return (await request(path, options)).data;
}
