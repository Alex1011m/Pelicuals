// lib/scrapers/r2-featured.js
// Películas destacadas alojadas directamente en Cloudflare R2 (MP4 con soporte Range HD)

var FEATURED_MOVIES = [
  {
    id: 'avengers-doomsday-2026',
    title: 'Avengers: Doomsday',
    kind: 'movie',
    slug: 'avengers-doomsday-2026',
    year: '2026',
    rating: '9.0',
    poster: 'https://image.tmdb.org/t/p/w342/yFSIUVTCvgYrpalUktulvk3Gi5Y.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w780/dWqNVcZ0NOK9MCNdI6qHTcuSzZ3.jpg',
    trailer: null,
    overview: 'Los héroes más queridos de tres universos distintos se ven abocados a una colisión mortal y se enfrentan a una amenaza existencial como nunca antes.',
    player_url: 'https://pub-be5795777b604a088555215aacc0ab16.r2.dev/Avengers%20Doomsday.mp4',
    provider: 'r2'
  }
];

module.exports = {
  id: 'r2',
  name: 'Zyttro Cloud',

  getItems: function () {
    return FEATURED_MOVIES.slice();
  },

  search: function (query, callback) {
    var q = String(query || '').toLowerCase().trim();
    if (!q) return callback(null, []);
    var matches = FEATURED_MOVIES.filter(function (m) {
      return m.title.toLowerCase().indexOf(q) !== -1 || m.slug.indexOf(q) !== -1;
    });
    callback(null, matches);
  },

  getDetail: function (kind, slug, callback) {
    var found = FEATURED_MOVIES.find(function (m) {
      return m.slug === slug || m.id === slug;
    }) || FEATURED_MOVIES[0];
    callback(null, Object.assign({}, found));
  },

  resolve: function (playerUrl, callback) {
    callback(null, {
      streamUrl: playerUrl,
      type: 'mp4'
    });
  }
};
