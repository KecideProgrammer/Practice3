class ApiError extends Error {
  constructor(message) {
    super(message)
  }
}

export async function api(path, { method = 'GET', body, token, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(path, { method, headers, body: payload });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    throw new ApiError(data?.error?.message || res.statusText)
  }
  return data;
}
