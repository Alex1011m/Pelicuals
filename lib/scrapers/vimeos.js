// lib/scrapers/vimeos.js
// Extractor compartido para videoapp.mov -> vimeos.net (soporta formulario pg_challenge y X-XVS-Playback)
var https = require('https');
var http = require('http');
var cheerio = require('cheerio');

var DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function requestUrl(targetUrl, opts, callback) {
  var called = false;
  function done(err, resData) {
    if (called) return;
    called = true;
    callback(err, resData);
  }

  var parsed;
  try {
    parsed = new URL(targetUrl);
  } catch (e) {
    return done(new Error('URL inválida: ' + targetUrl));
  }

  var isHttps = parsed.protocol === 'https:';
  var client = isHttps ? https : http;
  var reqOpts = {
    hostname: parsed.hostname,
    port: parsed.port || (isHttps ? 443 : 80),
    path: parsed.pathname + parsed.search,
    method: (opts && opts.method) || 'GET',
    headers: Object.assign({
      'User-Agent': DEFAULT_UA
    }, (opts && opts.headers) || {}),
    timeout: 12000
  };

  var req = client.request(reqOpts, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      var nextUrl = new URL(res.headers.location, targetUrl).href;
      var nextOpts = {
        method: 'GET',
        headers: { 'Referer': targetUrl }
      };
      return requestUrl(nextUrl, nextOpts, done);
    }

    var data = '';
    res.on('data', function (c) { data += c; });
    res.on('end', function () {
      done(null, {
        statusCode: res.statusCode,
        headers: res.headers,
        body: data,
        finalUrl: targetUrl
      });
    });
  });

  req.on('error', function (err) { done(err); });
  req.on('timeout', function () {
    try { req.destroy(); } catch (e) {}
    done(new Error('Timeout conectando a ' + parsed.hostname));
  });

  if (opts && opts.body) {
    req.write(opts.body);
  }
  req.end();
}

function unpack(code) {
  var match = code.match(/}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\)/);
  if (!match) return null;
  var p = match[1];
  var a = parseInt(match[2], 10);
  var c = parseInt(match[3], 10);
  var kArr = match[4].split('|');

  while (c--) {
    if (kArr[c]) {
      var reg = new RegExp('\\b' + c.toString(a) + '\\b', 'g');
      p = p.replace(reg, kArr[c]);
    }
  }
  return p;
}

function normalizeStreamUrl(u) {
  if (!u) return u;
  u = u.replace(/\\\//g, '/');
  var srvMatch = u.match(/[?&]srv=(s\d+)/i);
  if (srvMatch && srvMatch[1]) {
    return u.replace(/https?:\/\/[a-zA-Z0-9_.-]+\.vimeos\.(?:zip|net)/i, 'https://' + srvMatch[1].toLowerCase() + '.vimeos.net');
  }
  return u.replace(/https?:\/\/[a-zA-Z0-9_.-]+\.vimeos\.zip/i, 'https://vimeos.net');
}

function getVimeosVariants(masterUrl) {
  if (!masterUrl) return null;
  // Formato 1: urlset con múltiples calidades (_,n,h,.urlset), con o sin segmento /pg/
  var matchUrlset = masterUrl.match(/^(https?:\/\/[^\/]+\/hls2\/(?:pg\/)?[^\/]+\/[^\/]+\/)([a-zA-Z0-9_]+)_,([^.]+)\.urlset\/master\.m3u8(\?.*)?$/);
  if (matchUrlset) {
    var prefix = matchUrlset[1];
    var mediaId = matchUrlset[2];
    var query = matchUrlset[4] || '';
    return {
      hd: prefix + mediaId + '_h/index-v1-a1.m3u8' + query,
      sd: prefix + mediaId + '_n/index-v1-a1.m3u8' + query
    };
  }

  // Formato 2: carpeta directa (ej: /wrlrthm3m2zr_h/master.m3u8 o /something/master.m3u8)
  if (masterUrl.indexOf('master.m3u8') !== -1) {
    var hdUrl = masterUrl.replace(/master\.m3u8/i, 'index-v1-a1.m3u8');
    var sdUrl = hdUrl;
    if (hdUrl.indexOf('_h/index-v1-a1.m3u8') !== -1) {
      sdUrl = hdUrl.replace(/_h\/index-v1-a1\.m3u8/i, '_n/index-v1-a1.m3u8');
    }
    return {
      hd: hdUrl,
      sd: sdUrl
    };
  }

  return null;
}

function getVideoProxyBase() {
  var base = process.env.VIDEO_PROXY_URL ? String(process.env.VIDEO_PROXY_URL).trim().replace(/\/+$/, '') : '';
  return base || '/api/video-stream';
}

function wrapProxyUrl(streamUrl, credential, embedOrigin) {
  if (!credential) return streamUrl;
  var ref = (embedOrigin || 'https://vimeos.net') + '/';
  return getVideoProxyBase() + '?url=' + encodeURIComponent(streamUrl) +
         '&xvs=' + encodeURIComponent(credential) +
         '&ref=' + encodeURIComponent(ref);
}

function extractStreamFromHtml(html, embedOrigin) {
  var credential = null;
  var resolvedUrl = null;

  // 1. Buscar pgRuntimeGrant (nuevo formato de vimeos.net con X-XVS-Playback)
  var grantCredMatch = html.match(/"credential"\s*:\s*"([0-9a-f]{64})"/i);
  var grantUrlMatch = html.match(/"url"\s*:\s*"(https?:[^"]+\.m3u8[^"]*)"/i);
  if (grantCredMatch && grantUrlMatch) {
    credential = grantCredMatch[1];
    resolvedUrl = grantUrlMatch[1].replace(/\\\//g, '/');
  }

  // 2. Fallback: cualquier .m3u8 directo en el HTML
  if (!resolvedUrl) {
    var m3u8Direct = html.match(/https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\?]*(?:\?[^\s"'<>\\]*)?/);
    if (m3u8Direct) {
      resolvedUrl = m3u8Direct[0];
    }
  }

  // 3. Fallback: script empaquetado eval(function(p,a,c,k,e,d)...)
  if (!resolvedUrl) {
    var $iframe = cheerio.load(html);
    $iframe('script').each(function (_, el) {
      if (resolvedUrl) return;
      var t = $iframe(el).html() || '';
      if (t.indexOf('eval(function(p,a,c,k,e,d)') !== -1) {
        var unp = unpack(t);
        if (unp) {
          var fileMatch = unp.match(/file:\s*["']([^"']+\.m3u8[^"']*)["']/) ||
                          unp.match(/https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>?]*(?:\?[^\s"'<>]*)?/);
          if (fileMatch) {
            resolvedUrl = fileMatch[1] || fileMatch[0];
          }
        }
      }
    });
  }

  if (!resolvedUrl) return null;

  // Si viene de pgRuntimeGrant, respetar el host exacto firmado por vimeos.net
  var cleanUrl = credential ? resolvedUrl.replace(/\\\//g, '/') : normalizeStreamUrl(resolvedUrl);
  var variants = getVimeosVariants(cleanUrl);
  var primaryUrl = cleanUrl;
  var backups = [];

  if (variants && variants.hd) {
    // En Smart TVs Legacy, el stream unificado muxed (index-v1-a1.m3u8) evita fallos de códec y desincronización de audio
    primaryUrl = variants.hd;
    if (cleanUrl !== primaryUrl) backups.push(cleanUrl);
    if (variants.sd && variants.sd !== primaryUrl && variants.sd !== cleanUrl) {
      backups.push(variants.sd);
    }
  }

  return {
    streamUrl: wrapProxyUrl(primaryUrl, credential, embedOrigin),
    backups: backups.map(function (b) { return wrapProxyUrl(b, credential, embedOrigin); }),
    type: 'hls'
  };
}

function resolveVideoApp(playerUrl, refererBase, callback) {
  requestUrl(playerUrl, { headers: { 'Referer': refererBase || 'https://pelispedia.nl/' } }, function (err, r1) {
    if (err || !r1 || !r1.body) {
      return callback(err || new Error('No se pudo cargar el reproductor'));
    }

    var $ = cheerio.load(r1.body);
    var iframeSrc = $('iframe').attr('src');
    if (!iframeSrc) {
      return callback(new Error('No se encontró iframe en el reproductor'));
    }

    var videoAppOrigin = 'https://videoapp.mov/';
    try { videoAppOrigin = new URL(playerUrl).origin + '/'; } catch (eOrig) {}

    requestUrl(iframeSrc, { headers: { 'Referer': videoAppOrigin } }, function (err2, r2) {
      if (err2 || !r2 || !r2.body) {
        return callback(err2 || new Error('No se pudo cargar el iframe del servidor'));
      }

      var embedOrigin = 'https://vimeos.net';
      try { embedOrigin = new URL(iframeSrc).origin; } catch (eEmb) {}

      // Comprobar si vimeos.net devolvió el formulario intersticial #playback
      var $doc2 = cheerio.load(r2.body);
      var playbackForm = $doc2('#playback');
      if (playbackForm && playbackForm.length > 0) {
        var action = playbackForm.attr('action') || iframeSrc;
        var postUrl = new URL(action, iframeSrc).href;
        var params = new URLSearchParams();
        playbackForm.find('input').each(function (_, el) {
          var name = $doc2(el).attr('name');
          var val = $doc2(el).attr('value') || '';
          if (name) params.append(name, val);
        });
        var postBody = params.toString();
        var cookies = (r2.headers && r2.headers['set-cookie'])
          ? r2.headers['set-cookie'].map(function (c) { return c.split(';')[0]; }).join('; ')
          : '';

        var postHeaders = {
          'Referer': iframeSrc,
          'Origin': embedOrigin,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(postBody)
        };
        if (cookies) postHeaders['Cookie'] = cookies;

        return requestUrl(postUrl, { method: 'POST', headers: postHeaders, body: postBody }, function (err3, r3) {
          if (err3 || !r3 || !r3.body) {
            return callback(err3 || new Error('Error al enviar formulario de reproducción'));
          }
          var extracted = extractStreamFromHtml(r3.body, embedOrigin);
          if (!extracted) {
            return callback(new Error('No se pudo extraer el stream m3u8'));
          }
          callback(null, extracted);
        });
      }

      var extractedDirect = extractStreamFromHtml(r2.body, embedOrigin);
      if (!extractedDirect) {
        return callback(new Error('No se pudo extraer el stream m3u8'));
      }
      callback(null, extractedDirect);
    });
  });
}

module.exports = {
  resolveVideoApp: resolveVideoApp,
  normalizeStreamUrl: normalizeStreamUrl,
  getVimeosVariants: getVimeosVariants
};
