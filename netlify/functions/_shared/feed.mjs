export function publicFeed(load, seconds, timeout = 8000) {
  let loading;
  let resume = 0;
  return async (request) => {
    if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
    try {
      if (Date.now() < resume) throw Error("Retry later");
      loading ??= load(fetch, AbortSignal.timeout(timeout)).finally(() => { loading = null; });
      const data = await loading;
      return Response.json(data, {
        headers: {
          "Cache-Control": "public, max-age=60",
          "Netlify-CDN-Cache-Control": "public, durable, s-maxage=" + seconds,
        }
      });
    } catch (error) {
      if (error.retryAt) resume = error.retryAt;
      const headers = new Headers({ "Cache-Control": "no-store" });
      if (resume > Date.now()) headers.set("Retry-After", String(Math.ceil((resume - Date.now()) / 1000)));
      return Response.json({ error: "公开资料暂时无法更新" }, {
        status: 503, headers
      });
    }
  };
}
