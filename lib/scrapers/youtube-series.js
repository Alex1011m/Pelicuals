// lib/scrapers/youtube-series.js
// Proveedor oficial de Series en YouTube HD (sin bloqueos regionales ni tokens temporales)
var https = require('https');

var SERIES_CATALOG = {
  'tres-espias-sin-limite': {
    id: 'yt-tres-espias-sin-limite',
    slug: 'tres-espias-sin-limite',
    title: 'Tres Espías Sin Límite (Totally Spies!)',
    kind: 'serie',
    provider: 'youtube',
    year: '2001–2024',
    rating: 'HD',
    poster: 'https://i.ytimg.com/vi/QnTqvTnlqvI/hqdefault.jpg',
    overview: 'Canal oficial en español de Totally Spies! Episodios completos en HD desde la Temporada 1 hasta la Temporada 7 y maratones, reproducidos directamente desde YouTube.',
    playlists: [
      { season: 1, label: 'Temporada 1', id: 'PLz_IrUBx1RH86Rb-InoTsuAMYxJwJIOqP' },
      { season: 2, label: 'Temporada 2', id: 'PLz_IrUBx1RH9gvkfqqXbwi4KfRjoI4RVx' },
      { season: 3, label: 'Temporada 3', id: 'PLz_IrUBx1RH8R2bcaVQCohe8Q8kX23vXa' },
      { season: 4, label: 'Temporada 4', id: 'PLz_IrUBx1RH8IKk9ZNeUdxg4l9h5yazx_' },
      { season: 5, label: 'Temporada 5', id: 'PLz_IrUBx1RH9nC3lNwgoLRHPh_oPfT_IN' },
      { season: 6, label: 'Temporada 6', id: 'PLz_IrUBx1RH9DTxQ6PecYPwlq-euLXEaL' },
      { season: 7, label: 'Temporada 7', id: 'PLz_IrUBx1RH9yHM4jL-4VZ-_Ux0Y4vTKW' },
      { season: 8, label: 'Maratones', id: 'PLz_IrUBx1RH8FBJH-NmrVXr07CngwCV_J' }
    ]
  }
};

var detailCache = {};
var DETAIL_TTL_MS = 15 * 60 * 1000;

function decodeXmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function fetchPlaylistRss(playlistId, callback) {
  var feedUrl = 'https://www.youtube.com/feeds/videos.xml?playlist_id=' + encodeURIComponent(playlistId);
  var called = false;
  function done(err, list) {
    if (called) return;
    called = true;
    callback(err, list || []);
  }

  var req = https.get(feedUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; SmartTVHub/1.0)',
      'Accept': 'application/xml,text/xml'
    }
  }, function (res) {
    var xml = '';
    res.on('data', function (c) { xml += c; });
    res.on('end', function () {
      var entries = [];
      var entryRe = /<entry>([\s\S]*?)<\/entry>/g;
      var m;
      while ((m = entryRe.exec(xml)) !== null) {
        var block = m[1];
        var vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
        var titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
        var thumbMatch = block.match(/<media:thumbnail[^>]*url="([^"]+)"/);
        if (vidMatch && vidMatch[1]) {
          var vid = vidMatch[1].trim();
          var rawTitle = titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : ('Episodio ' + (entries.length + 1));
          // Limpiar sufijos repetitivos del canal para mostrar títulos limpios en la TV
          var cleanTitle = rawTitle
            .replace(/\s*\|\s*EPISODIO COMPLETO.*$/i, '')
            .replace(/\s*\|\s*Tres Espías Sin Límite.*$/i, '')
            .trim();
          entries.push({
            episode: entries.length + 1,
            title: cleanTitle || rawTitle,
            player_url: 'yt:' + vid,
            thumb: (thumbMatch && thumbMatch[1]) ? thumbMatch[1] : ('https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg')
          });
        }
      }
      done(null, entries);
    });
  });

  req.on('error', function (err) { done(err, []); });
  req.setTimeout(5000, function () {
    try { req.destroy(); } catch (e) {}
    done(new Error('Timeout RSS YouTube'), []);
  });
}

module.exports = {
  id: 'youtube',
  name: 'YouTube Oficial HD',

  getCatalog: function (callback) {
    var items = Object.keys(SERIES_CATALOG).map(function (slug) {
      var s = SERIES_CATALOG[slug];
      return {
        id: s.id,
        slug: s.slug,
        title: s.title,
        kind: s.kind,
        provider: 'youtube',
        year: s.year,
        rating: s.rating,
        poster: s.poster
      };
    });
    callback(null, [{ title: 'Series Oficiales (YouTube HD)', items: items }]);
  },

  search: function (query, callback) {
    var q = String(query || '').toLowerCase().trim();
    if (!q) return callback(null, []);
    var results = [];
    Object.keys(SERIES_CATALOG).forEach(function (slug) {
      var s = SERIES_CATALOG[slug];
      var hay = (s.title + ' ' + s.slug + ' ' + s.overview + ' totally spies tres espias').toLowerCase();
      if (hay.indexOf(q) !== -1) {
        results.push({
          id: s.id,
          slug: s.slug,
          title: s.title,
          kind: s.kind,
          provider: 'youtube',
          year: s.year,
          rating: s.rating,
          poster: s.poster
        });
      }
    });
    callback(null, results);
  },

  getDetail: function (kind, slug, callback) {
    var entry = SERIES_CATALOG[slug];
    if (!entry) return callback(new Error('Serie YouTube no encontrada'));

    var cached = detailCache[slug];
    if (cached && (Date.now() - cached.time < DETAIL_TTL_MS)) {
      return callback(null, cached.data);
    }

    var playlists = entry.playlists || [];
    var seasonsOut = new Array(playlists.length);
    var pending = playlists.length;

    if (pending === 0) {
      return callback(null, Object.assign({}, entry, { seasons: [] }));
    }

    playlists.forEach(function (pl, idx) {
      fetchPlaylistRss(pl.id, function (err, episodes) {
        seasonsOut[idx] = {
          season: pl.season,
          label: pl.label,
          episodes: episodes || []
        };
        pending--;
        if (pending <= 0) {
          var filtered = seasonsOut.filter(function (s) {
            return s && s.episodes && s.episodes.length > 0;
          });
          var result = {
            id: entry.id,
            slug: entry.slug,
            title: entry.title,
            kind: entry.kind,
            provider: 'youtube',
            year: entry.year,
            rating: entry.rating,
            poster: entry.poster,
            overview: entry.overview,
            seasons_count: filtered.length,
            seasons: filtered
          };
          detailCache[slug] = { time: Date.now(), data: result };
          callback(null, result);
        }
      });
    });
  },

  getEpisodes: function (itemId, season, callback) {
    var targetSlug = SERIES_CATALOG[itemId] ? itemId : null;
    if (!targetSlug) {
      Object.keys(SERIES_CATALOG).forEach(function (k) {
        if (SERIES_CATALOG[k].id === itemId) targetSlug = k;
      });
    }
    if (!targetSlug) return callback(null, []);
    this.getDetail('serie', targetSlug, function (err, detail) {
      if (err || !detail || !detail.seasons) return callback(err, []);
      for (var i = 0; i < detail.seasons.length; i++) {
        if (String(detail.seasons[i].season) === String(season)) {
          return callback(null, detail.seasons[i].episodes || []);
        }
      }
      callback(null, []);
    });
  },

  resolve: function (playerUrl, callback) {
    if (!playerUrl) return callback(new Error('Falta player_url de YouTube'));
    var vid = String(playerUrl).replace(/^yt:/, '').trim();
    if (!vid) return callback(new Error('ID de video YouTube inválido'));
    callback(null, {
      streamUrl: 'yt:' + vid,
      type: 'youtube',
      videoId: vid
    });
  }
};
