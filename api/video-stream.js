// api/video-stream.js
// Vercel Serverless Function & Local HTTP Range Streaming Proxy
// Resuelve bloqueos de CORS, IP-binding y cabeceras Referer en servidores de Anime (MP4Upload, YourUpload, Streamtape)
var https = require('https');
var http = require('http');
var url = require('url');

var MAX_REDIRECTS = 5;

function buildProxyUrl(targetUrl, xvsToken, referer) {
  var u = '/api/video-stream?url=' + encodeURIComponent(targetUrl);
  if (xvsToken) u += '&xvs=' + encodeURIComponent(xvsToken);
  if (referer) u += '&ref=' + encodeURIComponent(referer);
  return u;
}

function rewriteM3u8(body, baseUrl, xvsToken, referer) {
  var lines = body.split('\n');
  return lines.map(function (line) {
    var trimmed = line.trim();
    if (!trimmed) return line;

    // Reescribir URIs en etiquetas como #EXT-X-MEDIA o #EXT-X-KEY
    if (trimmed.indexOf('#') === 0) {
      if (trimmed.indexOf('URI="') !== -1) {
        return trimmed.replace(/URI="([^"]+)"/g, function (_, uri) {
          var fullUri = new URL(uri, baseUrl).href;
          return 'URI="' + buildProxyUrl(fullUri, xvsToken, referer) + '"';
        });
      }
      return line;
    }

    // Sub-playlists .m3u8 o segmentos (.ts, .m4s, .aac, .vtt, .key)
    var fullTarget = new URL(trimmed, baseUrl).href;
    return buildProxyUrl(fullTarget, xvsToken, referer);
  }).join('\n');
}

function pipeStream(targetUrl, referer, xvsToken, req, res, redirectCount) {
  if (redirectCount > MAX_REDIRECTS) {
    res.statusCode = 502;
    return res.end('Demasiadas redirecciones upstream');
  }

  var parsed;
  try {
    parsed = new URL(targetUrl);
  } catch (e) {
    res.statusCode = 400;
    return res.end('URL de video invalida');
  }

  var isHttps = parsed.protocol === 'https:';
  var client = isHttps ? https : http;

  var upstreamHeaders = {
    'User-Agent': xvsToken
      ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      : (req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'),
    'Accept': '*/*'
  };

  if (referer) {
    upstreamHeaders['Referer'] = referer;
    try {
      upstreamHeaders['Origin'] = new URL(referer).origin;
    } catch (eRef) {}
  } else {
    upstreamHeaders['Referer'] = parsed.origin + '/';
  }

  if (xvsToken) {
    upstreamHeaders['X-XVS-Playback'] = xvsToken;
  }

  // Transmitir solicitud de rango (para reproducción fluida y adelantar/retroceder en Smart TV)
  if (req.headers.range) {
    upstreamHeaders['Range'] = req.headers.range;
  }

  var opts = {
    hostname: parsed.hostname,
    port: parsed.port || (isHttps ? 443 : 80),
    path: parsed.pathname + parsed.search,
    method: req.method === 'HEAD' ? 'HEAD' : 'GET',
    headers: upstreamHeaders,
    timeout: 15000
  };

  var upstreamReq = client.request(opts, function (upstreamRes) {
    // Seguir redirecciones 301, 302, 303, 307, 308 (común en YourUpload / CDN)
    if (upstreamRes.statusCode >= 300 && upstreamRes.statusCode < 400 && upstreamRes.headers.location) {
      var nextLoc = upstreamRes.headers.location;
      var nextUrl = nextLoc.indexOf('http') === 0 ? nextLoc : new URL(nextLoc, targetUrl).href;
      return pipeStream(nextUrl, referer, xvsToken, req, res, (redirectCount || 0) + 1);
    }

    var statusCode = upstreamRes.statusCode;
    var upstreamCt = (upstreamRes.headers['content-type'] || '').toLowerCase();
    var isM3u8 = (upstreamCt.indexOf('mpegurl') !== -1 || parsed.pathname.toLowerCase().indexOf('.m3u8') !== -1);

    // Si es una lista .m3u8 protegida por xvsToken, reescribir sus URLs para pasar por el proxy con X-XVS-Playback
    if (isM3u8 && xvsToken && statusCode === 200 && req.method !== 'HEAD') {
      var chunks = [];
      upstreamRes.on('data', function (c) { chunks.push(c); });
      upstreamRes.on('end', function () {
        var body = Buffer.concat(chunks).toString('utf8');
        var rewritten = rewriteM3u8(body, targetUrl, xvsToken, referer);
        res.writeHead(200, {
          'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Range, Accept, Origin, User-Agent',
          'Cache-Control': 'no-cache, no-store, must-revalidate'
        });
        res.end(rewritten);
      });
      return;
    }

    var defaultCt = 'video/mp4';
    if (parsed.pathname.toLowerCase().indexOf('.ts') !== -1) defaultCt = 'video/mp2t';
    else if (isM3u8) defaultCt = 'application/vnd.apple.mpegurl; charset=utf-8';
    else if (parsed.pathname.toLowerCase().indexOf('.vtt') !== -1) defaultCt = 'text/vtt; charset=utf-8';

    // Si upstream responde 200 o 206
    var responseHeaders = {
      'Content-Type': upstreamRes.headers['content-type'] || defaultCt,
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Accept, Origin, User-Agent',
      'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges'
    };

    if (upstreamRes.headers['content-range']) {
      responseHeaders['Content-Range'] = upstreamRes.headers['content-range'];
    }
    if (upstreamRes.headers['content-length']) {
      responseHeaders['Content-Length'] = upstreamRes.headers['content-length'];
    }
    if (upstreamRes.headers['last-modified']) {
      responseHeaders['Last-Modified'] = upstreamRes.headers['last-modified'];
    }
    if (upstreamRes.headers['etag']) {
      responseHeaders['ETag'] = upstreamRes.headers['etag'];
    }

    res.writeHead(statusCode, responseHeaders);

    if (req.method === 'HEAD') {
      return res.end();
    }

    upstreamRes.pipe(res);

    // Cancelar la conexión upstream si el usuario cierra el reproductor o cambia de video
    res.on('close', function () {
      try {
        upstreamRes.destroy();
        upstreamReq.destroy();
      } catch (eClose) { }
    });
  });

  upstreamReq.on('timeout', function () {
    try { upstreamReq.destroy(); } catch (eT) { }
    if (!res.headersSent) {
      res.statusCode = 504;
      res.end('Timeout conectando al servidor de video');
    }
  });

  upstreamReq.on('error', function (err) {
    if (!res.headersSent) {
      res.statusCode = 502;
      res.end('Error de conexion upstream: ' + (err ? err.message : 'desconocido'));
    }
  });

  upstreamReq.end();
}

module.exports = function (req, res) {
  // Manejo de CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Max-Age': '86400'
    });
    return res.end();
  }

  var targetUrl = req.query && req.query.url ? req.query.url : null;
  var referer = req.query && req.query.ref ? req.query.ref : null;
  var xvsToken = req.query && req.query.xvs ? req.query.xvs : null;

  if (!targetUrl) {
    res.statusCode = 400;
    return res.end('Parametro "url" requerido');
  }

  pipeStream(targetUrl, referer, xvsToken, req, res, 0);
};

