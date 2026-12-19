/* Allow the optional Capacitor native shells to call the existing Cloudflare Pages API.
   Keep the allow-list explicit; normal website traffic remains same-origin. */
const APP_ORIGINS = new Set([
  'capacitor://localhost',
  'https://localhost',
  'http://localhost'
]);

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

export async function onRequest(context) {
  const request = context.request;
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/')) return context.next();

  const origin = request.headers.get('Origin') || '';
  const isAppOrigin = APP_ORIGINS.has(origin);

  if (request.method === 'OPTIONS') {
    if (!isAppOrigin) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  const response = await context.next();
  if (!isAppOrigin) return response;
  const headers = new Headers(response.headers);
  const cors = corsHeaders(origin);
  Object.keys(cors).forEach((key) => headers.set(key, cors[key]));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
