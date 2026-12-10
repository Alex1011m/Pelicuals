// lib/scrapers/ponylatino.js
// Scraper para el catálogo oficial de PonyLatino (Series T1-T9, Pony Life, Tell Your Tale, Equestria Girls y Películas)
var https = require('https');
var http = require('http');
var cheerio = require('cheerio');

var BASE_URL = 'https://www.ponylatino.com';
var BIBLIOTECA_URL = BASE_URL + '/p/my-little-pony-biblioteca.html';
var MLP_POSTER = 'https://i.ibb.co/XJ7W2T3/AAAA.png';

var FIM_SEASONS = [
  { season: 1, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad.html' },
  { season: 2, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_28.html' },
  { season: 3, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_16.html' },
  { season: 4, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_39.html' },
  { season: 5, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_63.html' },
  { season: 6, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_75.html' },
  { season: 7, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_22.html' },
  { season: 8, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_96.html' },
  { season: 9, url: BASE_URL + '/p/my-little-pony-la-magia-de-la-amistad_0.html' }
];

var catalogCache = null;
var catalogCacheTime = 0;
var detailCache = {};
var CACHE_TTL_MS = 60 * 60 * 1000;

function fetchUrl(targetUrl, callback, redirects, retries) {
  var maxRedir = typeof redirects === 'number' ? redirects : 4;
  var maxRetry = typeof retries === 'number' ? retries : 1;
  var mod = targetUrl.indexOf('https://') === 0 ? https : http;
  var called = false;
  function done(err, body) {
    if (called) return;
    called = true;
    if (err && maxRetry > 0) {
      return fetchUrl(targetUrl, callback, maxRedir, maxRetry - 1);
    }
    callback(err, body);
  }

  var req = mod.get(targetUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'es-ES,es;q=0.9'
    }
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && maxRedir > 0) {
      var next = res.headers.location;
      if (next.indexOf('http') !== 0) {
        next = BASE_URL + (next.charAt(0) === '/' ? '' : '/') + next;
      }
      res.resume();
      return fetchUrl(next, done, maxRedir - 1, maxRetry);
    }
    var data = '';
    res.on('data', function (c) { data += c; });
    res.on('end', function () { done(null, data); });
  });

  req.on('error', function (err) { done(err, null); });
  req.setTimeout(10000, function () {
    try { req.destroy(); } catch (e) {}
    done(new Error('Timeout cargando ' + targetUrl), null);
  });
}

function encodeSlug(pageUrl) {
  return Buffer.from(pageUrl, 'utf8').toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function decodeSlug(slug) {
  if (!slug) return '';
  if (slug.indexOf('http') === 0) return slug;
  var b64 = slug.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  try {
    return Buffer.from(b64, 'base64').toString('utf8');
  } catch (e) {
    return '';
  }
}

function extractYoutubeId(urlStr) {
  if (!urlStr) return null;
  var m = String(urlStr).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function isVideoHostUrl(href) {
  if (!href) return false;
  return /youtu\.be\/|youtube\.com\/watch|pony\.tube\/w\/|sendvid\.com\//i.test(href);
}

function parseEpisodesFromPage(html) {
  var $ = cheerio.load(html);
  var episodes = [];
  var seenUrls = {};

  $('.post-body a').each(function () {
    var href = $(this).attr('href') || '';
    var text = $(this).text().trim();
    if (!isVideoHostUrl(href) || seenUrls[href]) return;

    // Priorizar "Ver En Latino" si hay múltiples idiomas en la misma fila
    if (text && /castellano|español de españa|subtitulado|ingles/i.test(text) && !/latino/i.test(text)) {
      return;
    }

    seenUrls[href] = true;
    var container = $(this).closest('tr, li, p, div');
    var headingText = container.find('h2, h3, h4, .card__title, strong, b').first().text().replace(/\s+/g, ' ').trim();
    var rawText = headingText || container.clone().find('select, option, a').remove().end().text().replace(/\s+/g, ' ').trim();
    var epNum = episodes.length + 1;
    var cleaned = rawText
      .replace(/Ver\s+En\s+(Latino|Castellano|Ingl[eé]s|Subtitulado)/gi, '')
      .replace(/Descargar(\s+Video)?/gi, '')
      .replace(/Lat-Cast-ING|Lat-Ing|Peso\s+(Original|Ligero)/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    var epTitle = (cleaned && cleaned.length > 2 && cleaned.length < 120) ? cleaned : ('Episodio ' + epNum);

    var ytId = extractYoutubeId(href);
    episodes.push({
      episode: epNum,
      title: epTitle,
      player_url: href,
      thumb: ytId ? ('https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg') : MLP_POSTER
    });
  });

  // Fallback si la página solo tenía enlaces en Castellano/Subtitulado
  if (episodes.length === 0) {
    $('.post-body a').each(function () {
      var href = $(this).attr('href') || '';
      if (!isVideoHostUrl(href) || seenUrls[href]) return;
      seenUrls[href] = true;
      var ytId = extractYoutubeId(href);
      var epNum = episodes.length + 1;
      episodes.push({
        episode: epNum,
        title: 'Episodio ' + epNum,
        player_url: href,
        thumb: ytId ? ('https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg') : MLP_POSTER
      });
    });
  }

  return episodes;
}

function resolveSingleHost(targetUrl, callback) {
  if (!targetUrl) return callback(new Error('URL vacía'));

  var ytId = extractYoutubeId(targetUrl);
  if (ytId) {
    return callback(null, { streamUrl: 'yt:' + ytId, type: 'youtube', videoId: ytId });
  }

  var ptMatch = targetUrl.match(/pony\.tube\/w\/([a-zA-Z0-9]+)/i);
  if (ptMatch && ptMatch[1]) {
    var apiUrl = 'https://pony.tube/api/v1/videos/' + ptMatch[1];
    return fetchUrl(apiUrl, function (err, body) {
      if (err || !body) return callback(err || new Error('Error PonyTube'));
      try {
        var j = JSON.parse(body);
        var hlsUrl = (j.streamingPlaylists && j.streamingPlaylists[0]) ? j.streamingPlaylists[0].playlistUrl : null;
        var mp4Url = (j.files && j.files[0]) ? j.files[0].fileUrl : null;
        if (hlsUrl) {
          return callback(null, { streamUrl: hlsUrl, backupUrl: mp4Url, type: 'hls' });
        }
        if (mp4Url) {
          return callback(null, { streamUrl: mp4Url, type: 'mp4' });
        }
        callback(new Error('Sin stream en PonyTube'));
      } catch (e) {
        callback(e);
      }
    });
  }

  if (/sendvid\.com\//i.test(targetUrl)) {
    return fetchUrl(targetUrl, function (err, html) {
      if (err || !html) return callback(err || new Error('Error Sendvid'));
      var m = html.match(/(https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)[^\s"'<>]*)/i);
      if (m && m[1]) {
        var isHls = m[1].indexOf('.m3u8') !== -1;
        return callback(null, { streamUrl: m[1], type: isHls ? 'hls' : 'mp4' });
      }
      callback(new Error('No se encontró video en Sendvid'));
    });
  }

  callback(new Error('Host no soportado: ' + targetUrl));
}

module.exports = {
  id: 'ponylatino',
  name: 'PonyLatino HD',

  getCatalog: function (callback) {
    if (catalogCache && (Date.now() - catalogCacheTime < CACHE_TTL_MS)) {
      return callback(null, catalogCache);
    }

    fetchUrl(BIBLIOTECA_URL, function (err, html) {
      if (err || !html) {
        return callback(err || new Error('Error cargando PonyLatino'), []);
      }

      var $ = cheerio.load(html);
      var items = [
        {
          id: 'ponylatino-fim-complete',
          slug: 'mlp-la-magia-de-la-amistad',
          title: 'My Little Pony: La Magia de la Amistad (T1-T9)',
          kind: 'serie',
          provider: 'ponylatino',
          year: '2010–2019',
          rating: 'HD',
          poster: MLP_POSTER
        }
      ];

      var seenPages = {};
      FIM_SEASONS.forEach(function (s) { seenPages[s.url] = true; });

      $('.post-body a').each(function () {
        var href = $(this).attr('href') || '';
        var text = $(this).text().trim().replace(/\s+/g, ' ');
        if (!href || href.indexOf('ponylatino.com/') === -1) return;
        if (href.indexOf('/search/') !== -1 || href.indexOf('/p/musica') !== -1 || href.indexOf('#') !== -1) return;
        if (seenPages[href]) return;

        // Ignorar botones genéricos de calidad/idioma sin título
        if (!text || /^(1080p|720p|480p|latino|ingles|españa|ver|descargar)/i.test(text)) return;

        seenPages[href] = true;
        var img = $(this).find('img').attr('src') || $(this).closest('div,td,li').find('img').first().attr('src') || MLP_POSTER;
        var isSeries = /temporada|life|tell your tale|tales of|serie|cortos/i.test(text);

        items.push({
          id: 'pl-' + encodeSlug(href).slice(0, 16),
          slug: encodeSlug(href),
          title: text,
          kind: isSeries ? 'serie' : 'movie',
          provider: 'ponylatino',
          year: 'HD',
          rating: 'Latino',
          poster: img
        });
      });

      var rows = [{ title: 'My Little Pony (PonyLatino HD)', items: items }];
      catalogCache = rows;
      catalogCacheTime = Date.now();
      callback(null, rows);
    });
  },

  search: function (query, callback) {
    var q = String(query || '').toLowerCase().trim();
    if (!q) return callback(null, []);
    this.getCatalog(function (err, rows) {
      if (err || !rows || !rows[0]) return callback(null, []);
      var matches = (rows[0].items || []).filter(function (item) {
        return (item.title || '').toLowerCase().indexOf(q) !== -1;
      });
      callback(null, matches);
    });
  },

  getDetail: function (kind, slug, callback) {
    if (detailCache[slug] && (Date.now() - detailCache[slug].time < CACHE_TTL_MS)) {
      return callback(null, detailCache[slug].data);
    }

    if (slug === 'mlp-la-magia-de-la-amistad') {
      var seasonsOut = new Array(FIM_SEASONS.length);
      var pending = FIM_SEASONS.length;

      FIM_SEASONS.forEach(function (sObj, idx) {
        fetchUrl(sObj.url, function (err, html) {
          var eps = (!err && html) ? parseEpisodesFromPage(html) : [];
          seasonsOut[idx] = {
            season: sObj.season,
            label: 'Temporada ' + sObj.season,
            episodes: eps
          };
          pending--;
          if (pending <= 0) {
            var filtered = seasonsOut.filter(function (s) {
              return s && s.episodes && s.episodes.length > 0;
            });
            var resObj = {
              id: 'ponylatino-fim-complete',
              slug: slug,
              title: 'My Little Pony: La Magia de la Amistad',
              kind: 'serie',
              provider: 'ponylatino',
              year: '2010–2019',
              rating: 'HD',
              poster: MLP_POSTER,
              overview: 'Las 9 temporadas completas de My Little Pony: La Magia de la Amistad en Español Latino desde PonyLatino.',
              seasons_count: filtered.length,
              seasons: filtered
            };
            detailCache[slug] = { time: Date.now(), data: resObj };
            callback(null, resObj);
          }
        });
      });
      return;
    }

    var pageUrl = decodeSlug(slug);
    if (!pageUrl || pageUrl.indexOf('http') !== 0) {
      return callback(new Error('Slug inválido de PonyLatino'));
    }

    fetchUrl(pageUrl, function (err, html) {
      if (err || !html) return callback(err || new Error('Error cargando detalle PonyLatino'));

      var $ = cheerio.load(html);
      var title = ($('h1, .post-title').first().text() || 'My Little Pony').trim();
      var poster = $('.post-body img').first().attr('src') || MLP_POSTER;
      var episodes = parseEpisodesFromPage(html);

      // Revisar si tiene opciones <option value="https://sendvid.com/..."> o <option value="https://pony.tube/...">
      var optionUrls = [];
      $('.post-body option').each(function () {
        var val = $(this).attr('value') || '';
        if (val.indexOf('http') === 0 && (val.indexOf('pony.tube') !== -1 || val.indexOf('sendvid.com') !== -1)) {
          optionUrls.push(val);
        }
      });

      if (episodes.length > 1) {
        var serObj = {
          id: 'pl-' + slug.slice(0, 16),
          slug: slug,
          title: title,
          kind: 'serie',
          provider: 'ponylatino',
          year: 'HD',
          rating: 'Latino',
          poster: poster,
          overview: 'Disponible en Español Latino vía PonyLatino.',
          seasons_count: 1,
          seasons: [{ season: 1, label: 'Episodios', episodes: episodes }]
        };
        detailCache[slug] = { time: Date.now(), data: serObj };
        return callback(null, serObj);
      }

      var playerUrl = (optionUrls[0]) || (episodes[0] && episodes[0].player_url) || pageUrl;
      var movObj = {
        id: 'pl-' + slug.slice(0, 16),
        slug: slug,
        title: title,
        kind: 'movie',
        provider: 'ponylatino',
        year: 'HD',
        rating: 'Latino',
        poster: poster,
        overview: 'Disponible en Español Latino vía PonyLatino.',
        player_url: playerUrl
      };
      detailCache[slug] = { time: Date.now(), data: movObj };
      callback(null, movObj);
    });
  },

  getEpisodes: function (itemId, season, callback) {
    var targetSlug = itemId;
    if (itemId === 'ponylatino-fim-complete') {
      targetSlug = 'mlp-la-magia-de-la-amistad';
    } else if (catalogCache && catalogCache[0] && catalogCache[0].items) {
      var found = catalogCache[0].items.filter(function (it) {
        return it.id === itemId || it.slug === itemId;
      })[0];
      if (found) targetSlug = found.slug;
    }

    this.getDetail('serie', targetSlug, function (err, detail) {
      if (err || !detail || !detail.seasons) return callback(err, []);
      for (var i = 0; i < detail.seasons.length; i++) {
        if (String(detail.seasons[i].season) === String(season)) {
          return callback(null, detail.seasons[i].episodes || []);
        }
      }
      callback(null, (detail.seasons[0] && detail.seasons[0].episodes) ? detail.seasons[0].episodes : []);
    });
  },

  resolve: function (playerUrl, callback) {
    if (!playerUrl) return callback(new Error('Falta player_url'));

    // Si es una página directa de PonyLatino, extraer <option> o enlaces
    if (playerUrl.indexOf('ponylatino.com') !== -1) {
      return fetchUrl(playerUrl, function (err, html) {
        if (err || !html) return callback(err || new Error('Error cargando página PonyLatino'));
        var $ = cheerio.load(html);
        var urls = [];
        $('.post-body option').each(function () {
          var v = $(this).attr('value') || '';
          if (v.indexOf('http') === 0) urls.push(v);
        });
        if (urls.length === 0) {
          var eps = parseEpisodesFromPage(html);
          if (eps.length > 0) urls.push(eps[0].player_url);
        }
        if (urls.length === 0) return callback(new Error('No se encontraron enlaces de video'));
        resolveSingleHost(urls[0], callback);
      });
    }

    resolveSingleHost(playerUrl, callback);
  }
};
