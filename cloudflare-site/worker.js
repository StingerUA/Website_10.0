export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    let key = decodeURIComponent(url.pathname);
    while (key.startsWith("/")) key = key.slice(1);
    if (!key || key.endsWith("/")) key += "index.html";
    if (key.split("/").includes("..")) return new Response("Bad Request", { status: 400 });

    let object = null;
    // Serve model assets from the dedicated model bucket while preserving the
    // existing website URLs (/assets/models/...). Fall back to SITE_BUCKET
    // during migration if an object has not yet been copied to MODELS.
    if (key.startsWith("assets/models/") && env.MODELS) {
      const modelKey = key.slice("assets/models/".length);
      object = await env.MODELS.get(modelKey);
    }
    if (!object) object = await env.SITE_BUCKET.get(key);
    if (!object && !key.includes(".")) object = await env.SITE_BUCKET.get(key + "/index.html");
    if (!object) return new Response("Not Found", { status: 404 });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
    headers.set("cache-control", key.toLowerCase().endsWith(".html") ? "public, max-age=60, stale-while-revalidate=300" : "public, max-age=3600");
    return new Response(request.method === "HEAD" ? null : object.body, { headers });
  }
};
