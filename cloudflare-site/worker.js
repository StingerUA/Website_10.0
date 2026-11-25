export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let key;
    try {
      key = decodeURIComponent(url.pathname);
    } catch (_) {
      return new Response("Bad Request", { status: 400 });
    }
    while (key.startsWith("/")) key = key.slice(1);
    if (!key || key.endsWith("/")) key += "index.html";
    if (key.split("/").includes("..")) return new Response("Bad Request", { status: 400 });

    const isModelAsset = key.startsWith("assets/models/");
    const corsHeaders = isModelAsset ? {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Range, Content-Type",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, ETag"
    } : {};

    if (request.method === "OPTIONS" && isModelAsset) {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD, OPTIONS" } });
    }

    let object = null;
    // Serve model assets from the dedicated model bucket while preserving the
    // existing website URLs (/assets/models/...). Fall back to SITE_BUCKET
    // during migration if an object has not yet been copied to MODELS.
    if (isModelAsset && env.MODELS) {
      const modelKey = key.slice("assets/models/".length);
      object = await env.MODELS.get(modelKey);
    }
    if (!object) object = await env.SITE_BUCKET.get(key);
    // Support clean URLs for root-level HTML pages (for example /hyperclub -> hyperclub.html).
    if (!object && !key.includes(".")) object = await env.SITE_BUCKET.get(key + ".html");
    // Directory-style URLs continue to resolve to their index.html files.
    if (!object && !key.includes(".")) object = await env.SITE_BUCKET.get(key + "/index.html");
    if (!object) return new Response("Not Found", { status: 404, headers: corsHeaders });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
    headers.set("cache-control", key.toLowerCase().endsWith(".html") ? "public, max-age=60, stale-while-revalidate=300" : "public, max-age=3600");
    for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);

    // Serve BIMI SVG with its required media type.
    if (key === ".well-known/albaspace-bimi.svg") {
      headers.set("content-type", "image/svg+xml; charset=utf-8");
    }

    // Google Scene Viewer expects a GLB resource served with its glTF MIME type.
    // The browser viewer can render application/octet-stream, but native Android
    // AR handoff may reject it. Override upload-tool defaults for GLB assets.
    if (isModelAsset && key.toLowerCase().endsWith(".glb")) {
      headers.set("content-type", "model/gltf-binary");
    }
    return new Response(request.method === "HEAD" ? null : object.body, { headers });
  }
};