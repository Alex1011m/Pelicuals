// cloudflare-worker/worker.js
// Proxy de streaming HLS/MP4 en Cloudflare Workers para descargar el tráfico de Vercel

const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function corsHeaders(extra) {
  return Object.assign({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Accept, Origin, User-Agent',
    'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges'
  }, extra || {});
}

function buildProxyUrl(workerOrigin, targetUrl, xvsToken, referer) {
  let u = workerOrigin + '/?url=' + encodeURIComponent(targetUrl);
  if (xvsToken) u += '&xvs=' + encodeURIComponent(xvsToken);
  if (referer) u += '&ref=' + encodeURIComponent(referer);
  return u;
}

function rewriteM3u8(body, baseUrl, workerOrigin, xvsToken, referer) {
  const lines = body.split('\n');
  return lines.map(function (line) {
    const trimmed = line.trim();
    if (!trimmed) return line;

    if (trimmed.indexOf('#') === 0) {
      if (trimmed.indexOf('URI="') !== -1) {
        return trimmed.replace(/URI="([^"]+)"/g, function (_, uri) {
          const fullUri = new URL(uri, baseUrl).href;
          return 'URI="' + buildProxyUrl(workerOrigin, fullUri, xvsToken, referer) + '"';
        });
      }
      return line;
    }

    const fullTarget = new URL(trimmed, baseUrl).href;
    return buildProxyUrl(workerOrigin, fullTarget, xvsToken, referer);
  }).join('\n');
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders({ 'Access-Control-Max-Age': '86400' })
      });
    }

    const reqUrl = new URL(request.url);
    const targetUrl = reqUrl.searchParams.get('url');
    const referer = reqUrl.searchParams.get('ref');
    const xvsToken = reqUrl.searchParams.get('xvs');

    if (!targetUrl) {
      return new Response('Parametro "url" requerido', {
        status: 400,
        headers: corsHeaders()
      });
    }

    let parsedTarget;
    try {
      parsedTarget = new URL(targetUrl);
    } catch (e) {
      return new Response('URL de video invalida', {
        status: 400,
        headers: corsHeaders()
      });
    }

    const upstreamHeaders = new Headers();
    upstreamHeaders.set('User-Agent', xvsToken ? DEFAULT_UA : (request.headers.get('User-Agent') || DEFAULT_UA));
    upstreamHeaders.set('Accept', '*/*');

    if (referer) {
      upstreamHeaders.set('Referer', referer);
      try {
        upstreamHeaders.set('Origin', new URL(referer).origin);
      } catch (eRef) {}
    } else {
      upstreamHeaders.set('Referer', parsedTarget.origin + '/');
    }

    if (xvsToken) {
      upstreamHeaders.set('X-XVS-Playback', xvsToken);
    }

    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
      upstreamHeaders.set('Range', rangeHeader);
    }

    let upstreamRes;
    try {
      upstreamRes = await fetch(parsedTarget.href, {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: upstreamHeaders,
        redirect: 'follow'
      });
    } catch (err) {
      return new Response('Error de conexion upstream: ' + (err ? err.message : 'desconocido'), {
        status: 502,
        headers: corsHeaders()
      });
    }

    const upstreamCt = (upstreamRes.headers.get('content-type') || '').toLowerCase();
    const isM3u8 = upstreamCt.indexOf('mpegurl') !== -1 || parsedTarget.pathname.toLowerCase().indexOf('.m3u8') !== -1;

    if (isM3u8 && xvsToken && upstreamRes.status === 200 && request.method !== 'HEAD') {
      const body = await upstreamRes.text();
      const rewritten = rewriteM3u8(body, upstreamRes.url || parsedTarget.href, reqUrl.origin, xvsToken, referer);
      return new Response(rewritten, {
        status: 200,
        headers: corsHeaders({
          'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate'
        })
      });
    }

    let defaultCt = 'video/mp4';
    const lowerPath = parsedTarget.pathname.toLowerCase();
    if (lowerPath.indexOf('.ts') !== -1) defaultCt = 'video/mp2t';
    else if (isM3u8) defaultCt = 'application/vnd.apple.mpegurl; charset=utf-8';
    else if (lowerPath.indexOf('.vtt') !== -1) defaultCt = 'text/vtt; charset=utf-8';

    const outHeaders = corsHeaders({
      'Content-Type': upstreamRes.headers.get('content-type') || defaultCt,
      'Accept-Ranges': 'bytes'
    });

    ['content-range', 'content-length', 'last-modified', 'etag'].forEach(function (h) {
      const val = upstreamRes.headers.get(h);
      if (val) outHeaders[h] = val;
    });

    return new Response(request.method === 'HEAD' ? null : upstreamRes.body, {
      status: upstreamRes.status,
      headers: outHeaders
    });
  }
};
