export async function request(path, { body, ...options } = {}) {
  let response;
  try {
    response = await fetch('/api' + path, { ...options, ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach StudyTrack. Check that the server is running, then retry.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status}).`);
    error.details = data?.details || {}; error.status = response.status; throw error;
  }
  if (data === null) throw new Error('The server sent an unexpected response. Please retry.');
  return data;
}
