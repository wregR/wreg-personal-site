export function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  new Headers(extraHeaders).forEach((value, key) => headers.set(key, value));

  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

export function methodNotAllowed(allowed: string[]) {
  return json(
    { error: "不支持这个请求方式。" },
    405,
    { allow: allowed.join(", ") },
  );
}
