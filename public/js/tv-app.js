// public/js/tv-app.js
// Lógica de la aplicación TV en ES5 Puro (Cero librerías externas)
// Soporta Canales de TV en Vivo, Películas y Series (PelisPedia/Multi-Proveedor) y Buscador

(function (window) {
  'use strict';

  var TVApp = {
    currentCategory: 'channels',
    sectionsWrapper: null,
    searchContainer: null,
    detailModal: null,
    onboardingModal: null,
    sidebar: null,
    sidebarExpanded: false,
    currentMovieFilter: 'all',
    cachedMovieRows: null,
    lastFocusedGridItem: null,
    currentSerieDetail: null,
    currentPreviewItem: null,
    searchEventsBound: false,
    sidebarEventsBound: false,
    trailerTimer: null,
    currentTrailerKey: null,
    trailerMuted: true,
    trailerKeyCache: {},
    remotePin: null,
    remoteModal: null,
    remoteMqttClient: null,

    curatedOnboardingList: [
      {
        title: 'Spider-Man: Un nuevo día',
        slug: 'spider-man-un-nuevo-dia',
        genres: ['accion', 'marvel', 'scifi', 'aventura'],
        kind: 'movie',
        rating: '8.8',
        year: '2026',
        tag: 'Acción / Marvel',
        poster: 'https://image.tmdb.org/t/p/w342/fBFjaDWfNslvrs6bJjknmG27wOS.jpg'
      },
      {
        title: 'Street Fighter',
        slug: 'street-fighter',
        genres: ['accion', 'aventura', 'videojuegos'],
        kind: 'movie',
        rating: '7.6',
        year: '2026',
        tag: 'Acción / Peleas',
        poster: 'https://image.tmdb.org/t/p/w342/j9Ukn1hRqSyv5qhHgDHd1s1Dhsg.jpg'
      },
      {
        title: 'Cyberpunk Edgerunners 2',
        slug: '6435/cyberpunk-edgerunners-2',
        genres: ['anime', 'scifi', 'accion'],
        kind: 'serie',
        provider: 'tyanime',
        rating: '8.9',
        year: 'Anime',
        tag: 'Anime HD',
        poster: 'https://tyanime.net/covers/6435.jpg'
      },
      {
        title: 'Los Simpson',
        slug: 'los-simpson',
        genres: ['comedia', 'animacion', 'humor'],
        kind: 'serie',
        rating: '8.7',
        year: 'Series',
        tag: 'Comedia / Animación',
        poster: 'https://image.tmdb.org/t/p/w342/mpizUstxJmMbgMwc8MDEXQ6kXTP.jpg'
      },
      {
        title: 'Los Expedientes Secretos X',
        slug: 'los-expedientes-secretos-x',
        genres: ['scifi', 'misterio', 'terror', 'series'],
        kind: 'serie',
        rating: '8.6',
        year: 'Series',
        tag: 'Misterio / Ciencia Ficción',
        poster: 'https://image.tmdb.org/t/p/w342/73FcOklRmfmf76WflkeVTO1MAwJ.jpg'
      },
      {
        title: 'Obsesión',
        slug: 'obsesion',
        genres: ['terror', 'suspenso', 'misterio'],
        kind: 'movie',
        rating: '7.8',
        year: '2026',
        tag: 'Terror / Suspenso',
        poster: 'https://image.tmdb.org/t/p/w342/rmCkNtzYR2xTOO3ZXmIqB5zgYdE.jpg'
      },
      {
        title: 'Padre de Familia',
        slug: 'padre-de-familia',
        genres: ['comedia', 'humor', 'animacion'],
        kind: 'serie',
        rating: '8.2',
        year: 'Series',
        tag: 'Humor / Adultos',
        poster: 'https://image.tmdb.org/t/p/w342/oalgdH3vglKvg1SB4OaMyoJ29sx.jpg'
      },
      {
        title: 'Anatomía según Grey',
        slug: 'anatomia-segun-grey',
        genres: ['drama', 'romance', 'series'],
        kind: 'serie',
        rating: '8.1',
        year: 'Series',
        tag: 'Drama / Romance',
        poster: 'https://image.tmdb.org/t/p/w342/zOHJKejyjmfu32PdMlXGZKyy3fq.jpg'
      },
      {
        title: 'Scorpion',
        slug: 'scorpion',
        genres: ['crimen', 'accion', 'suspenso'],
        kind: 'serie',
        rating: '7.9',
        year: 'Series',
        tag: 'Crimen / Suspenso',
        poster: 'https://image.tmdb.org/t/p/w342/k1Edm68SE8JeOzyTafZnTOOuLTx.jpg'
      },
      {
        title: 'Jackass: La última y nos vamos',
        slug: 'jackass-la-ultima-y-nos-vamos',
        genres: ['comedia', 'humor', 'documental'],
        kind: 'movie',
        rating: '7.4',
        year: '2022',
        tag: 'Comedia / Locuras',
        poster: 'https://image.tmdb.org/t/p/w342/15Hs6RG2V4zOEJKi8zRazYqQ5PQ.jpg'
      },
      {
        title: 'La Noche de los Muertos Vivientes',
        slug: 'la-noche-de-los-muertos-vivientes',
        genres: ['terror', 'clasicos', 'cine clasico'],
        kind: 'movie',
        rating: '8.0',
        year: '1968',
        tag: 'Cine Clásico / Culto',
        poster: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?w=400&q=80'
      },
      {
        title: 'La 8ª Noche (WWE & Combate)',
        slug: 'la-8-noche',
        genres: ['wwe', 'deportes', 'accion'],
        kind: 'movie',
        rating: '7.5',
        year: '2026',
        tag: 'Deportes / Combate',
        poster: 'https://image.tmdb.org/t/p/w342/dPR5pAL8LjoO8q4rQ7knhzu0TjO.jpg'
      }
    ],

    init: function () {
      this.sectionsWrapper = document.getElementById('tv-sections-wrapper');
      this.searchContainer = document.getElementById('tv-search-container');
      this.detailModal = document.getElementById('tv-detail-modal');
      this.onboardingModal = document.getElementById('tv-onboarding-modal');
      this.remoteModal = document.getElementById('tv-remote-modal');
      this.sidebar = document.getElementById('tv-sidebar');

      // Inicializar submódulos
      window.SpatialNav.init();
      window.TVPlayer.init();
      this.setupRemoteModal();
      this.setupRemoteReceiver();

      var self = this;
      window.SpatialNav.onFocusChange = function (elem) {
        self.handleFocusSidebar(elem);
      };

      window.onBackKey = function () {
        if (self.remoteModal && self.remoteModal.style.display !== 'none') {
          self.closeRemoteModal();
        } else if (self.onboardingModal && self.onboardingModal.style.display !== 'none') {
          self.closeOnboardingModal();
        } else if (self.detailModal && self.detailModal.style.display === 'block') {
          self.closeDetailModal();
        } else if (self.sidebarExpanded) {
          self.collapseSidebar();
        }
      };

      // Controles de navegación y desplazamiento para mouse y control remoto de Smart TV
      this.setupPageScrollControls();
      this.setupEdgeAndDragScroll();

      this.setupTabs();
      this.setupSidebar();
      this.updateFavoritesBadge();
      this.loadCategory('channels');

      // Si es la primera vez que entra, desplegar el onboarding estilo Netflix para elegir 3 títulos
      var onboardingDone = false;
      try {
        onboardingDone = localStorage.getItem('tv_onboarding_done') === 'true';
      } catch (e) {}

      if (!onboardingDone) {
        setTimeout(function () {
          self.showOnboardingModal();
        }, 350);
      }
    },

    setupPageScrollControls: function () {
      var self = this;
      var btnUp = document.getElementById('btn-page-scroll-up');
      var btnDown = document.getElementById('btn-page-scroll-down');
      var viewport = document.querySelector('.tv-content-viewport');

      function getActiveScrollable() {
        if (self.searchContainer && self.searchContainer.style.display !== 'none') {
          return self.searchContainer;
        }
        return viewport;
      }

      function updateScrollButtonsVisibility() {
        var el = getActiveScrollable();
        if (!el || !btnUp) return;
        if (el.scrollTop <= 10) {
          btnUp.style.opacity = '0.35';
        } else {
          btnUp.style.opacity = '1';
        }
      }

      if (btnDown) {
        btnDown.addEventListener('click', function (e) {
          e.stopPropagation();
          var el = getActiveScrollable();
          if (el) {
            if (typeof el.scrollBy === 'function') {
              el.scrollBy({ top: 480, behavior: 'smooth' });
            } else {
              el.scrollTop += 480;
            }
            setTimeout(updateScrollButtonsVisibility, 350);
          }
        }, false);
      }

      if (btnUp) {
        btnUp.addEventListener('click', function (e) {
          e.stopPropagation();
          var el = getActiveScrollable();
          if (el) {
            if (typeof el.scrollBy === 'function') {
              el.scrollBy({ top: -480, behavior: 'smooth' });
            } else {
              el.scrollTop -= 480;
            }
            setTimeout(updateScrollButtonsVisibility, 350);
          }
        }, false);
      }

      if (viewport) {
        viewport.addEventListener('scroll', updateScrollButtonsVisibility, false);
      }
      if (this.searchContainer) {
        this.searchContainer.addEventListener('scroll', updateScrollButtonsVisibility, false);
      }
      updateScrollButtonsVisibility();
    },

    setupEdgeAndDragScroll: function () {
      var self = this;
      var viewport = document.querySelector('.tv-content-viewport');
      if (!viewport) return;

      function getActiveScrollable() {
        if (self.searchContainer && self.searchContainer.style.display !== 'none') {
          return self.searchContainer;
        }
        return viewport;
      }

      // 1. Soporte universal para rueda del mouse (wheel)
      viewport.addEventListener('wheel', function (e) {
        var target = getActiveScrollable();
        if (target) {
          target.scrollTop += (e.deltaY > 0 ? 180 : -180);
        }
      }, false);

      // 2. Auto-desplazamiento al acercar el puntero/mouse a los bordes de la pantalla (Edge Scrolling)
      var edgeScrollTimer = null;
      var edgeDirection = 0; // 1 = abajo, -1 = arriba

      function startEdgeScroll(dir) {
        if (edgeDirection === dir && edgeScrollTimer) return;
        edgeDirection = dir;
        clearInterval(edgeScrollTimer);
        edgeScrollTimer = setInterval(function () {
          var target = getActiveScrollable();
          if (target) {
            target.scrollTop += (edgeDirection * 16);
          }
        }, 22);
      }

      function stopEdgeScroll() {
        if (edgeDirection !== 0 || edgeScrollTimer) {
          edgeDirection = 0;
          clearInterval(edgeScrollTimer);
          edgeScrollTimer = null;
        }
      }

      window.addEventListener('mousemove', function (e) {
        var playerModal = document.getElementById('tv-player-modal');
        var detailModal = document.getElementById('tv-detail-modal');
        if ((playerModal && playerModal.style.display !== 'none') || (detailModal && detailModal.style.display !== 'none')) {
          stopEdgeScroll();
          return;
        }

        var h = window.innerHeight;
        var y = e.clientY;

        // Borde inferior (último 12% de la pantalla) -> Desplazar hacia abajo
        if (y > h * 0.88) {
          startEdgeScroll(1);
        }
        // Borde superior (entre 10% y 22% de la pantalla, justo debajo del banner) -> Desplazar hacia arriba
        else if (y < h * 0.22 && y > 75) {
          startEdgeScroll(-1);
        }
        else {
          stopEdgeScroll();
        }
      }, false);

      window.addEventListener('mouseleave', stopEdgeScroll, false);

      // 3. Arrastre vertical con clic sostenido (Swipe vertical para mouse de TV)
      var isMouseDown = false;
      var startY = 0;
      var startScrollTop = 0;

      viewport.addEventListener('mousedown', function (e) {
        if (e.target && e.target.closest && e.target.closest('.tv-card, .btn-page-scroll, .sidebar-item, .nav-tab, button, input')) {
          return;
        }
        isMouseDown = true;
        startY = e.clientY;
        var target = getActiveScrollable();
        startScrollTop = target ? target.scrollTop : 0;
      }, false);

      window.addEventListener('mousemove', function (e) {
        if (!isMouseDown) return;
        var target = getActiveScrollable();
        if (target) {
          var delta = e.clientY - startY;
          if (Math.abs(delta) > 4) {
            target.scrollTop = startScrollTop - delta;
          }
        }
      }, false);

      window.addEventListener('mouseup', function () {
        isMouseDown = false;
      }, false);
    },

    handleFocusSidebar: function (elem) {
      if (!this.sidebar) return;
      if (elem && window.SpatialNav.hasClass(elem, 'sidebar-item')) {
        this.expandSidebar();
      } else if (this.sidebarExpanded) {
        this.collapseSidebar();
      }
    },

    expandSidebar: function () {
      if (!this.sidebar) return;
      window.SpatialNav.addClass(this.sidebar, 'tv-sidebar-expanded');
      this.sidebarExpanded = true;
      var backdrop = document.getElementById('sidebar-backdrop');
      if (backdrop && window.innerWidth <= 768) {
        window.SpatialNav.addClass(backdrop, 'active');
      }
    },

    collapseSidebar: function () {
      if (!this.sidebar) return;
      window.SpatialNav.removeClass(this.sidebar, 'tv-sidebar-expanded');
      this.sidebarExpanded = false;
      var backdrop = document.getElementById('sidebar-backdrop');
      if (backdrop) {
        window.SpatialNav.removeClass(backdrop, 'active');
      }
    },

    setupSidebar: function () {
      if (this.sidebarEventsBound || !this.sidebar) return;
      this.sidebarEventsBound = true;

      var self = this;
      var toggleBtn = document.getElementById('btn-sidebar-toggle');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
          if (self.sidebarExpanded) {
            self.collapseSidebar();
          } else {
            self.expandSidebar();
          }
        }, false);
      }

      var mobileFilterBtn = document.getElementById('btn-mobile-filters');
      if (mobileFilterBtn) {
        mobileFilterBtn.addEventListener('click', function () {
          if (self.sidebarExpanded) {
            self.collapseSidebar();
          } else {
            self.expandSidebar();
          }
        }, false);
      }

      var backdrop = document.getElementById('sidebar-backdrop');
      if (backdrop) {
        backdrop.addEventListener('click', function () {
          self.collapseSidebar();
        }, false);
      }

      var items = this.sidebar.querySelectorAll('.sidebar-item[data-filter]');
      for (var i = 0; i < items.length; i++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            var filter = btn.getAttribute('data-filter');
            self.applyMovieFilter(filter, btn);
          }, false);
        })(items[i]);
      }

      this.sidebar.addEventListener('mouseenter', function () {
        if (window.innerWidth > 768) {
          self.expandSidebar();
        }
      }, false);

      this.sidebar.addEventListener('mouseleave', function () {
        if (window.innerWidth > 768) {
          var cur = window.SpatialNav.currentFocused;
          if (!cur || !self.sidebar.contains(cur)) {
            self.collapseSidebar();
          }
        }
      }, false);
    },

    applyMovieFilter: function (filter, activeBtn) {
      this.currentMovieFilter = filter || 'all';
      if (window.innerWidth <= 768) {
        this.collapseSidebar();
      }

      // Actualizar botón activo en el sidebar
      var items = this.sidebar.querySelectorAll('.sidebar-item[data-filter]');
      for (var i = 0; i < items.length; i++) {
        window.SpatialNav.removeClass(items[i], 'active-filter');
      }
      if (activeBtn) {
        window.SpatialNav.addClass(activeBtn, 'active-filter');
      }

      // Si no estamos en la categoría películas, cambiar a ella
      if (this.currentCategory !== 'movies') {
        var tabs = document.querySelectorAll('.nav-tab');
        for (var j = 0; j < tabs.length; j++) {
          if (tabs[j].getAttribute('data-category') === 'movies') {
            window.SpatialNav.addClass(tabs[j], 'active-tab');
          } else {
            window.SpatialNav.removeClass(tabs[j], 'active-tab');
          }
        }
        this.loadCategory('movies');
        return;
      }

      if (this.cachedMovieRows) {
        this.renderMovieRows(this.cachedMovieRows, this.currentMovieFilter);
      }

      this.collapseSidebar();

      // Enfocar primer elemento de la sección filtrada
      var firstCard = this.sectionsWrapper.querySelector('.tv-card.focusable');
      if (firstCard) {
        window.SpatialNav.focusElement(firstCard);
      }
    },

    startDetailTrailer: function (title, slug, directKey) {
      if (!title && !slug && !directKey) return;
      var self = this;
      var cacheKey = (slug || title || '').toLowerCase();

      this.stopDetailTrailer();

      if (directKey) {
        if (cacheKey) self.trailerKeyCache[cacheKey] = directKey;
        return this.playDetailTrailerIframe(directKey);
      }

      if (cacheKey && this.trailerKeyCache[cacheKey]) {
        return this.playDetailTrailerIframe(this.trailerKeyCache[cacheKey]);
      }

      var trailerQuery = title || slug;
      var trailerApi = '/api/movies?action=trailer&q=' + encodeURIComponent(trailerQuery);
      this.fetchJson(trailerApi, function (err, res) {
        if (err || !res || !res.key) return;
        if (cacheKey) self.trailerKeyCache[cacheKey] = res.key;
        if (self.detailModal && self.detailModal.style.display !== 'none') {
          self.playDetailTrailerIframe(res.key);
        }
      });
    },

    playDetailTrailerIframe: function (key) {
      if (!key) return;
      if (!this.detailModal || this.detailModal.style.display === 'none') return;
      if (window.TVPlayer && window.TVPlayer.modal && window.TVPlayer.modal.style.display === 'block') return;

      var container = document.getElementById('detail-trailer-container');
      var iframe = document.getElementById('detail-trailer-iframe');
      var muteBtn = document.getElementById('btn-detail-trailer-mute');
      if (!container || !iframe) return;

      this.currentTrailerKey = key;
      var muteVal = this.trailerMuted ? 1 : 0;
      if (muteBtn) {
        muteBtn.innerHTML = this.trailerMuted ? '&#128263;' : '&#128266;';
        muteBtn.title = this.trailerMuted ? 'Activar sonido' : 'Silenciar sonido';
      }

      var embedUrl = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(key) +
                     '?autoplay=1&mute=' + muteVal +
                     '&controls=1&modestbranding=1&rel=0&loop=1&playlist=' + encodeURIComponent(key) +
                     '&enablejsapi=1';

      iframe.src = embedUrl;
      container.style.display = 'block';
    },

    stopDetailTrailer: function () {
      this.currentTrailerKey = null;
      var container = document.getElementById('detail-trailer-container');
      var iframe = document.getElementById('detail-trailer-iframe');
      if (container) {
        container.style.display = 'none';
      }
      if (iframe) {
        try {
          iframe.src = 'about:blank';
          iframe.removeAttribute('src');
        } catch (eIf) { }
      }
      var trailerBtn = document.getElementById('btn-toggle-trailer');
      if (trailerBtn) {
        trailerBtn.innerHTML = '🎬 VER TRÁILER';
      }
    },

    stopTrailerPreview: function () {
      this.stopDetailTrailer();
    },

    toggleDetailTrailerMute: function () {
      this.trailerMuted = !this.trailerMuted;
      var muteBtn = document.getElementById('btn-detail-trailer-mute');
      if (muteBtn) {
        muteBtn.innerHTML = this.trailerMuted ? '&#128263;' : '&#128266;';
      }
      if (this.currentTrailerKey) {
        this.playDetailTrailerIframe(this.currentTrailerKey);
      }
    },

    unmuteDetailTrailer: function () {
      this.trailerMuted = false;
      var muteBtn = document.getElementById('btn-detail-trailer-mute');
      if (muteBtn) {
        muteBtn.innerHTML = '&#128266;';
      }
      if (this.currentTrailerKey) {
        this.playDetailTrailerIframe(this.currentTrailerKey);
      }
    },

    getFavorites: function () {
      try {
        var raw = localStorage.getItem('tv_favorites');
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    },

    isFavorite: function (slug) {
      if (!slug) return false;
      var favs = this.getFavorites();
      for (var i = 0; i < favs.length; i++) {
        if (favs[i].slug === slug) return true;
      }
      return false;
    },

    toggleFavorite: function (item) {
      if (!item || !item.slug) return false;
      var favs = this.getFavorites();
      var foundIdx = -1;
      for (var i = 0; i < favs.length; i++) {
        if (favs[i].slug === item.slug) {
          foundIdx = i;
          break;
        }
      }
      var isFavNow = false;
      if (foundIdx !== -1) {
        favs.splice(foundIdx, 1);
        isFavNow = false;
      } else {
        favs.unshift(item);
        isFavNow = true;
      }
      try {
        localStorage.setItem('tv_favorites', JSON.stringify(favs));
      } catch (e) {}
      this.updateFavoritesBadge();
      return isFavNow;
    },

    updateFavoritesBadge: function () {
      var badge = document.getElementById('favorites-badge');
      if (badge) {
        var count = this.getFavorites().length;
        badge.innerText = count;
      }
    },

    getWatchProgressMap: function () {
      try {
        var raw = localStorage.getItem('tv_watch_progress');
        if (!raw) return {};
        var map = JSON.parse(raw);
        var cleaned = {};
        var changed = false;
        var keys = Object.keys(map);

        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var item = map[k];
          if (!item) continue;

          // Descartar canales de televisión en vivo (Pluto TV, IPTV, transmisiones continuas)
          var isLiveChannel = (item.kind === 'canal') ||
                              (item.provider === 'pluto') ||
                              (item.provider === 'channels') ||
                              (item.provider === 'iptv') ||
                              (item.isLive === true) ||
                              (!item.duration || item.duration < 300) || // Ventanas deslizantes cortas de HLS en vivo (< 5 min)
                              (!item.slug && item.type === 'hls');

          if (isLiveChannel) {
            changed = true;
          } else {
            cleaned[k] = item;
          }
        }

        // Si se encontraron canales de TV antiguos en localStorage, limpiarlos permanentemente
        if (changed) {
          try {
            localStorage.setItem('tv_watch_progress', JSON.stringify(cleaned));
          } catch (eClean) { }
        }

        return cleaned;
      } catch (e) {
        return {};
      }
    },

    formatTime: function (seconds) {
      if (isNaN(seconds) || seconds < 0) return '00:00';
      var mins = Math.floor(seconds / 60);
      var secs = Math.floor(seconds % 60);
      var m = mins < 10 ? '0' + mins : mins;
      var s = secs < 10 ? '0' + secs : secs;
      return m + ':' + s;
    },

    setupTabs: function () {
      var self = this;
      var refreshBtn = document.getElementById('btn-refresh-catalog');
      if (refreshBtn) {
        refreshBtn.addEventListener('click', function () {
          self.refreshLiveCatalog();
        }, false);
      }

      var tabs = document.querySelectorAll('.nav-tab');
      for (var i = 0; i < tabs.length; i++) {
        (function (tab) {
          tab.addEventListener('click', function () {
            if (tab.id === 'btn-open-personalize') {
              self.showOnboardingModal();
              return;
            }
            if (tab.id === 'btn-refresh-catalog' || tab.id === 'btn-mobile-filters' || tab.id === 'btn-open-remote-modal') {
              return;
            }
            for (var j = 0; j < tabs.length; j++) {
              if (tabs[j].id !== 'btn-refresh-catalog' && tabs[j].id !== 'btn-mobile-filters' && tabs[j].id !== 'btn-open-personalize' && tabs[j].id !== 'btn-open-remote-modal') {
                window.SpatialNav.removeClass(tabs[j], 'active-tab');
              }
            }
            window.SpatialNav.addClass(tab, 'active-tab');
            var cat = tab.getAttribute('data-category');
            if (cat) self.loadCategory(cat);
          }, false);
        })(tabs[i]);
      }
    },

    refreshLiveCatalog: function () {
      var self = this;
      var refreshBtn = document.getElementById('btn-refresh-catalog');
      if (refreshBtn) {
        refreshBtn.innerHTML = '⏳ Actualizando...';
      }
      if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
        window.TVPlayer.showToast('Actualizando estrenos y cartelera en vivo...');
      }

      this.cachedMovieRows = null;
      var refreshApi = '/api/movies?action=catalog&refresh=1&_t=' + Date.now();
      this.fetchJson(refreshApi, function (err, data) {
        if (refreshBtn) {
          refreshBtn.innerHTML = 'Actualizar';
        }
        if (err || !data || !data.rows) {
          if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
            window.TVPlayer.showToast('Error al conectar con los servidores.');
          }
          return;
        }

        self.cachedMovieRows = data.rows;
        if (self.currentCategory === 'movies') {
          self.renderMovieRows(data.rows, self.currentMovieFilter);
        }
        if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
          window.TVPlayer.showToast('¡Catálogo actualizado con los últimos estrenos!');
        }
      });
    },

    loadCategory: function (category) {
      this.currentCategory = category;
      var viewport = document.querySelector('.tv-content-viewport');

      // Mostrar el menú lateral solo en la sección de Películas y Series
      if (category === 'movies') {
        if (this.sidebar) this.sidebar.style.display = 'flex';
        if (viewport) {
          if (window.innerWidth <= 768) {
            viewport.style.marginLeft = '0';
            viewport.style.width = '100%';
          } else {
            viewport.style.marginLeft = '88px';
            viewport.style.width = 'calc(100% - 88px)';
          }
        }
      } else {
        if (this.sidebar) {
          this.collapseSidebar();
          this.sidebar.style.display = 'none';
        }
        if (viewport) {
          viewport.style.marginLeft = '0px';
          viewport.style.width = '100%';
        }
      }

      // Alternar visibilidad entre el contenedor de filas y el buscador
      if (category === 'search') {
        this.sectionsWrapper.style.display = 'none';
        this.searchContainer.style.display = 'block';
        this.setupSearchEvents();

        var searchInput = document.getElementById('search-input');
        if (searchInput) {
          window.SpatialNav.focusElement(searchInput);
        }
        return;
      }

      this.searchContainer.style.display = 'none';
      this.sectionsWrapper.style.display = 'block';
      if (viewport) viewport.scrollTop = 0;
      this.sectionsWrapper.innerHTML = '<div style="padding: 40px; font-size: 26px; color: #8890a0;">Cargando catálogo para la TV...</div>';

      var self = this;
      if (category === 'channels') {
        if (this.cachedChannelCategories) {
          this.renderChannelRows(this.cachedChannelCategories);
          return;
        }
        this.fetchJson('/api/channels', function (err, data) {
          if (err || !data || !data.categories) {
            self.renderError('No se pudieron cargar los canales de TV.');
            return;
          }
          self.cachedChannelCategories = data.categories;
          self.renderChannelRows(data.categories);
        });
      } else if (category === 'movies') {
        if (this.cachedMovieRows) {
          this.renderMovieRows(this.cachedMovieRows, this.currentMovieFilter);
          return;
        }
        this.fetchJson('/api/movies?action=catalog', function (err, data) {
          if (err || !data || !data.rows) {
            self.renderError('No se pudo conectar con el catálogo de Películas y Series.');
            return;
          }
          self.cachedMovieRows = data.rows;
          self.renderMovieRows(data.rows, self.currentMovieFilter);
        });
      }
    },

    setupSearchEvents: function () {
      if (this.searchEventsBound) return;
      this.searchEventsBound = true;

      var self = this;
      var input = document.getElementById('search-input');
      var submitBtn = document.getElementById('btn-search-submit');
      var chips = document.querySelectorAll('.search-chip');

      function doSearch() {
        var query = input.value;
        if (query && query.trim().length > 0) {
          self.performSearch(query.trim());
        }
      }

      submitBtn.addEventListener('click', doSearch, false);

      input.addEventListener('keydown', function (e) {
        if (e.keyCode === 13) {
          doSearch();
          e.preventDefault();
        }
      }, false);

      for (var i = 0; i < chips.length; i++) {
        (function (chip) {
          chip.addEventListener('click', function () {
            var q = chip.getAttribute('data-query');
            input.value = q;
            self.performSearch(q);
          }, false);
        })(chips[i]);
      }

      // Conectar teclado virtual en pantalla para Smart TV
      var keys = document.querySelectorAll('.tv-key');
      for (var k = 0; k < keys.length; k++) {
        (function (keyBtn) {
          keyBtn.addEventListener('click', function () {
            var letter = keyBtn.getAttribute('data-key');
            var action = keyBtn.getAttribute('data-action');
            if (letter) {
              input.value = (input.value || '') + letter;
            } else if (action === 'space') {
              input.value = (input.value || '') + ' ';
            } else if (action === 'backspace') {
              if (input.value && input.value.length > 0) {
                input.value = input.value.slice(0, -1);
              }
            } else if (action === 'clear') {
              input.value = '';
            }
          }, false);
        })(keys[k]);
      }
    },

    performSearch: function (query) {
      var self = this;
      var resultsWrapper = document.getElementById('search-results-wrapper');
      resultsWrapper.innerHTML = '<div style="padding: 30px; font-size: 24px; color: #009d71;">Buscando "' + this.escapeHtml(query) + '" en Películas, Series y Canales en Vivo...</div>';

      function searchChannels(q) {
        var matches = [];
        if (!self.cachedChannelCategories) return matches;
        var qLower = q.toLowerCase();
        for (var c = 0; c < self.cachedChannelCategories.length; c++) {
          var cat = self.cachedChannelCategories[c];
          for (var k = 0; k < cat.items.length; k++) {
            var ch = cat.items[k];
            var chName = (ch.title || '').toLowerCase();
            var chOver = (ch.overview || ch.subtitle || '').toLowerCase();
            if (chName.indexOf(qLower) !== -1 || chOver.indexOf(qLower) !== -1) {
              matches.push(ch);
            }
          }
        }
        return matches;
      }

      this.fetchJson('/api/movies?action=search&q=' + encodeURIComponent(query), function (err, res) {
        var movieItems = (!err && res && res.items) ? res.items : [];
        var channelItems = searchChannels(query);

        if (movieItems.length === 0 && channelItems.length === 0) {
          resultsWrapper.innerHTML = '<div style="padding: 30px; font-size: 22px; color: #ff5555;">No se encontraron resultados para "' + self.escapeHtml(query) + '". Prueba con otra palabra clave.</div>';
          return;
        }

        var totalFound = movieItems.length + channelItems.length;
        var html = '<div class="row-title" style="margin-bottom: 20px;">' + totalFound + ' Resultados encontrados:</div>';
        html += '<div class="search-results-grid">';

        // 1. Canales de TV en Vivo encontrados
        for (var c = 0; c < channelItems.length; c++) {
          var ch = channelItems[c];
          var chMeta = ch.provider === 'pluto' ? 'PLUTO TV • EN VIVO HD' : 'CANAL EN VIVO • SEÑAL IPTV';
          var chBadge = ch.provider === 'pluto' ? 'PLUTO TV' : 'EN VIVO';
          var chBadgeClass = ch.provider === 'pluto' ? 'card-badge badge-pluto' : 'card-badge';

          html += '    <div class="tv-card tv-card-landscape tv-card-channel focusable" tabindex="0" ';
          html += '         data-title="' + self.escapeHtml(ch.title) + '" ';
          html += '         data-meta="' + self.escapeHtml(chMeta) + '" ';
          html += '         data-overview="' + self.escapeHtml(ch.overview || ch.subtitle || '') + '" ';
          html += '         data-url="' + self.escapeHtml(ch.streamUrl) + '" ';
          html += '         data-provider="' + self.escapeHtml(ch.provider || 'pluto') + '" ';
          html += '         data-kind="canal" ';
          html += '         data-is-live="true" ';
          html += '         data-type="hls">';
          html += '      <div class="card-thumb" style="background-image: url(\'' + self.escapeHtml(ch.thumb) + '\');">';
          html += '        <span class="' + chBadgeClass + '">' + chBadge + '</span>';
          html += '      </div>';
          html += '      <div class="card-info">';
          html += '        <div class="card-title">' + self.escapeHtml(ch.title) + '</div>';
          html += '        <div class="card-subtitle">' + self.escapeHtml(ch.subtitle || '') + '</div>';
          html += '      </div>';
          html += '    </div>';
        }

        // 2. Películas y Series encontradas
        for (var i = 0; i < movieItems.length; i++) {
          var item = movieItems[i];
          var qInfo = item.qualityInfo || { isCam: false, badge: 'HD 1080p' };
          var badgeClass = qInfo.isCam ? 'badge-cam' : 'badge-hd';
          var badgeText = qInfo.badge;
          var metaText = badgeText + ' • ★ ' + (item.rating || '7.0') + ' • ' + (item.year || '');

          html += '    <div class="tv-card tv-card-poster focusable" tabindex="0" ';
          html += '         data-title="' + self.escapeHtml(item.title) + '" ';
          html += '         data-meta="' + self.escapeHtml(metaText) + '" ';
          html += '         data-overview="' + self.escapeHtml((qInfo.notice ? qInfo.notice + ' | ' : '') + (item.overview || '')) + '" ';
          html += '         data-slug="' + self.escapeHtml(item.slug) + '" ';
          html += '         data-kind="' + self.escapeHtml(item.kind) + '" ';
          html += '         data-provider="' + self.escapeHtml(item.provider || 'pelispedia') + '" ';
          html += '         data-backdrop="' + self.escapeHtml(item.backdrop || '') + '" ';
          html += '         data-trailer="' + self.escapeHtml(item.trailer || '') + '" ';
          html += '         data-type="pelispedia">';
          html += '      <div class="card-thumb" style="background-image: url(\'' + self.escapeHtml(item.poster) + '\');">';
          html += '        <span class="card-badge ' + badgeClass + '">' + badgeText + '</span>';
          html += '      </div>';
          html += '      <div class="card-info">';
          html += '        <div class="card-title">' + self.escapeHtml(item.title) + '</div>';
          html += '        <div class="card-subtitle">★ ' + self.escapeHtml(item.rating) + ' • ' + self.escapeHtml(item.year) + '</div>';
          html += '      </div>';
          html += '    </div>';
        }

        html += '</div>';
        resultsWrapper.innerHTML = html;
        self.attachCardEvents();

        // Enfocar primer resultado de la búsqueda
        var firstResult = resultsWrapper.querySelector('.tv-card.focusable');
        if (firstResult) {
          window.SpatialNav.focusElement(firstResult);
        }
      });
    },

    fetchJson: function (url, callback) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          if (xhr.status === 200) {
            try {
              var json = JSON.parse(xhr.responseText);
              callback(null, json);
            } catch (e) {
              callback(e);
            }
          } else {
            callback(new Error('HTTP Error ' + xhr.status));
          }
        }
      };
      xhr.send(null);
    },

    renderChannelRows: function (categories) {
      var html = '';
      for (var c = 0; c < categories.length; c++) {
        var cat = categories[c];
        html += '<div class="content-row">';
        html += '  <div class="row-header">';
        html += '    <div class="row-title">' + this.escapeHtml(cat.category) + '</div>';
        html += '    <div class="carousel-nav-arrows">';
        html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0" title="Desplazar a la izquierda">&#9668;</button>';
        html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0" title="Desplazar a la derecha">&#9658;</button>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="row-carousel">';

        for (var i = 0; i < cat.items.length; i++) {
          var item = cat.items[i];
          var metaText = item.provider === 'pluto' ? 'PLUTO TV OFICIAL • EN VIVO HD' : 'CANAL EN VIVO • SEÑAL IPTV';
          var badgeText = item.provider === 'pluto' ? 'PLUTO TV' : (item.type === 'hls' ? 'EN VIVO' : 'VIDEO');
          var badgeClass = item.provider === 'pluto' ? 'card-badge badge-pluto' : 'card-badge';
          var overviewText = item.overview || item.subtitle || '';

          html += '    <div class="tv-card tv-card-landscape tv-card-channel focusable" tabindex="0" ';
          html += '         data-title="' + this.escapeHtml(item.title) + '" ';
          html += '         data-meta="' + this.escapeHtml(metaText) + '" ';
          html += '         data-overview="' + this.escapeHtml(overviewText) + '" ';
          html += '         data-url="' + this.escapeHtml(item.streamUrl) + '" ';
          html += '         data-provider="' + this.escapeHtml(item.provider || 'iptv') + '" ';
          html += '         data-kind="canal" ';
          html += '         data-is-live="true" ';
          html += '         data-type="' + this.escapeHtml(item.type) + '">';
          html += '      <div class="card-thumb" style="background-image: url(\'' + this.escapeHtml(item.thumb) + '\');">';
          html += '        <span class="' + badgeClass + '">' + badgeText + '</span>';
          html += '      </div>';
          html += '      <div class="card-info">';
          html += '        <div class="card-title">' + this.escapeHtml(item.title) + '</div>';
          html += '        <div class="card-subtitle">' + this.escapeHtml(item.subtitle || '') + '</div>';
          html += '      </div>';
          html += '    </div>';
        }

        html += '  </div>';
        html += '</div>';
      }

      this.sectionsWrapper.innerHTML = html;
      this.attachCardEvents();
    },

    isRowMatchingFilter: function (rowTitle, filter) {
      if (!filter || filter === 'all') return true;
      var t = (rowTitle || '').toLowerCase();

      if (filter === 'anime') {
        return t.indexOf('anime') !== -1 || t.indexOf('tyanime') !== -1;
      }
      if (filter === 'series') {
        return t.indexOf('serie') !== -1 || t.indexOf('telenovela') !== -1 || t.indexOf('wwe') !== -1 || t.indexOf('dorama') !== -1;
      }
      if (filter === 'movies') {
        // Películas: todo lo que no es anime ni serie/telenovela
        return t.indexOf('anime') === -1 && t.indexOf('tyanime') === -1 && t.indexOf('serie') === -1 && t.indexOf('telenovela') === -1 && t.indexOf('wwe') === -1;
      }
      if (filter === 'genre-accion') return t.indexOf('acci') !== -1 || t.indexOf('aventura') !== -1;
      if (filter === 'genre-terror') return t.indexOf('terror') !== -1 || t.indexOf('misterio') !== -1 || t.indexOf('suspenso') !== -1;
      if (filter === 'genre-comedia') return t.indexOf('comedia') !== -1 || t.indexOf('humor') !== -1;
      if (filter === 'genre-scifi') return t.indexOf('ciencia') !== -1 || t.indexOf('fantas') !== -1;
      if (filter === 'genre-clasicos') return t.indexOf('clás') !== -1 || t.indexOf('clas') !== -1 || t.indexOf('dominio') !== -1;

      return true;
    },

    getUserPreferences: function () {
      try {
        var raw = localStorage.getItem('tv_user_preferences');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    getPersonalizedRecommendations: function (rows, userPrefs) {
      if (!rows || !userPrefs || !userPrefs.genres) return [];
      var targetGenres = userPrefs.genres;
      var scored = [];
      var seenSlugs = {};

      if (userPrefs.selectedSlugs) {
        for (var s = 0; s < userPrefs.selectedSlugs.length; s++) {
          seenSlugs[userPrefs.selectedSlugs[s]] = true;
        }
      }

      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        var rowTitleLow = (row.title || '').toLowerCase();
        var items = row.items || [];

        for (var i = 0; i < items.length; i++) {
          var item = items[i];
          if (!item.slug || seenSlugs[item.slug]) continue;

          var itemTitleLow = (item.title || '').toLowerCase();
          var itemDescLow = (item.overview || '').toLowerCase();
          var score = 0;

          for (var g = 0; g < targetGenres.length; g++) {
            var gen = targetGenres[g].toLowerCase();
            if (rowTitleLow.indexOf(gen) !== -1) score += 3;
            if (itemTitleLow.indexOf(gen) !== -1) score += 2;
            if (itemDescLow.indexOf(gen) !== -1) score += 1;
          }

          if (score > 0) {
            seenSlugs[item.slug] = true;
            var numRating = parseFloat(item.rating) || 7.0;
            scored.push({
              score: score * 10 + numRating,
              item: item
            });
          }
        }
      }

      scored.sort(function (a, b) {
        return b.score - a.score;
      });

      var result = [];
      for (var k = 0; k < Math.min(scored.length, 20); k++) {
        result.push(scored[k].item);
      }
      return result;
    },

    showOnboardingModal: function () {
      var self = this;
      if (!this.onboardingModal) {
        this.onboardingModal = document.getElementById('tv-onboarding-modal');
      }
      if (!this.onboardingModal) return;

      var grid = document.getElementById('onboarding-grid');
      var counterEl = document.getElementById('onboarding-counter');
      var btnContinue = document.getElementById('btn-onboarding-continue');
      var btnSkip = document.getElementById('btn-onboarding-skip');

      var existingPrefs = this.getUserPreferences();
      var selectedMap = {};
      if (existingPrefs && existingPrefs.selectedSlugs) {
        for (var s = 0; s < existingPrefs.selectedSlugs.length; s++) {
          selectedMap[existingPrefs.selectedSlugs[s]] = true;
        }
      }

      function getSelectedCount() {
        return Object.keys(selectedMap).length;
      }

      function updateUI() {
        var count = getSelectedCount();
        if (counterEl) {
          counterEl.innerText = count + ' de 3 seleccionados' + (count >= 3 ? ' ✓' : '');
          if (count >= 3) {
            window.SpatialNav.addClass(counterEl, 'ready');
          } else {
            window.SpatialNav.removeClass(counterEl, 'ready');
          }
        }
        if (btnContinue) {
          btnContinue.innerText = count >= 3 ? 'CONTINUAR AHORA (' + count + ')' : 'CONTINUAR (' + count + '/3)';
          if (count >= 3) {
            window.SpatialNav.removeClass(btnContinue, 'disabled');
          } else {
            window.SpatialNav.addClass(btnContinue, 'disabled');
          }
        }
      }

      var html = '';
      for (var i = 0; i < this.curatedOnboardingList.length; i++) {
        var item = this.curatedOnboardingList[i];
        var isSelected = !!selectedMap[item.slug];
        html += '<div class="onboarding-card focusable' + (isSelected ? ' is-selected' : '') + '" ';
        html += '     tabindex="0" ';
        html += '     data-slug="' + self.escapeHtml(item.slug) + '" ';
        html += '     style="background-image: url(\'' + self.escapeHtml(item.poster) + '\');">';
        html += '  <div class="onboarding-card-info">';
        html += '    <div class="onboarding-card-title">' + self.escapeHtml(item.title) + '</div>';
        html += '    <div class="onboarding-card-tag">' + self.escapeHtml(item.tag || 'Popular') + '</div>';
        html += '  </div>';
        html += '</div>';
      }
      grid.innerHTML = html;
      updateUI();

      var cards = grid.querySelectorAll('.onboarding-card');
      for (var c = 0; c < cards.length; c++) {
        (function (card) {
          card.addEventListener('mouseenter', function () {
            window.SpatialNav.focusElement(card);
          }, false);

          card.addEventListener('click', function () {
            var slug = card.getAttribute('data-slug');
            if (selectedMap[slug]) {
              delete selectedMap[slug];
              window.SpatialNav.removeClass(card, 'is-selected');
            } else {
              selectedMap[slug] = true;
              window.SpatialNav.addClass(card, 'is-selected');
            }
            updateUI();
          }, false);
        })(cards[c]);
      }

      btnContinue.onclick = function () {
        var count = getSelectedCount();
        if (count < 3) return;

        var selectedSlugs = Object.keys(selectedMap);
        var chosenGenres = {};
        for (var j = 0; j < self.curatedOnboardingList.length; j++) {
          var candidate = self.curatedOnboardingList[j];
          if (selectedMap[candidate.slug]) {
            for (var g = 0; g < candidate.genres.length; g++) {
              chosenGenres[candidate.genres[g]] = true;
            }
          }
        }

        var prefs = {
          completed: true,
          selectedSlugs: selectedSlugs,
          genres: Object.keys(chosenGenres),
          savedAt: Date.now()
        };

        try {
          localStorage.setItem('tv_user_preferences', JSON.stringify(prefs));
          localStorage.setItem('tv_onboarding_done', 'true');
        } catch (e) {}

        self.onboardingModal.style.display = 'none';
        var scrollCtrls = document.getElementById('tv-page-scroll-controls');
        if (scrollCtrls) scrollCtrls.style.display = 'flex';

        if (self.currentCategory === 'movies' && self.cachedMovieRows) {
          self.renderMovieRows(self.cachedMovieRows, self.currentMovieFilter);
        } else {
          var tabs = document.querySelectorAll('.nav-tab');
          for (var t = 0; t < tabs.length; t++) {
            if (tabs[t].getAttribute('data-category') === 'movies') {
              window.SpatialNav.addClass(tabs[t], 'active-tab');
            } else {
              window.SpatialNav.removeClass(tabs[t], 'active-tab');
            }
          }
          self.loadCategory('movies');
        }
      };

      btnSkip.onclick = function () {
        try {
          localStorage.setItem('tv_onboarding_done', 'true');
        } catch (e) {}
        self.onboardingModal.style.display = 'none';
        var scrollCtrls = document.getElementById('tv-page-scroll-controls');
        if (scrollCtrls) scrollCtrls.style.display = 'flex';
        var firstTab = document.querySelector('.nav-tab.active-tab') || document.querySelector('.nav-tab');
        if (firstTab) window.SpatialNav.focusElement(firstTab);
      };

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'none';
      this.onboardingModal.style.display = 'flex';

      var firstCard = grid.querySelector('.onboarding-card');
      if (firstCard) {
        window.SpatialNav.focusElement(firstCard);
      }
    },

    closeOnboardingModal: function () {
      if (this.onboardingModal) {
        this.onboardingModal.style.display = 'none';
      }
      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'flex';
      var firstTab = document.querySelector('.nav-tab.active-tab') || document.querySelector('.nav-tab');
      if (firstTab) {
        window.SpatialNav.focusElement(firstTab);
      }
    },

    buildVarietyRow: function (rows, limit) {
      var pool = [];
      var seen = {};
      for (var r = 0; r < rows.length; r++) {
        var items = rows[r].items || [];
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var key = (it.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          if (key && !seen[key]) {
            seen[key] = true;
            pool.push(it);
          }
        }
      }
      // Mezcla Fisher-Yates (ES5 puro)
      for (var j = pool.length - 1; j > 0; j--) {
        var k = Math.floor(Math.random() * (j + 1));
        var tmp = pool[j];
        pool[j] = pool[k];
        pool[k] = tmp;
      }
      return pool.slice(0, limit || 30);
    },

    renderMovieRows: function (rows, filter) {
      filter = filter || this.currentMovieFilter || 'all';
      var html = '';
      var matchingCount = 0;

      // 1. Vista exclusiva de Mis Favoritos
      if (filter === 'favorites') {
        var favItems = this.getFavorites();
        if (favItems.length === 0) {
          html = '<div style="padding: 40px; font-size: 24px; color: #7b8290;">Aún no has agregado títulos a Favoritos.<br><span style="font-size: 18px; color: #009d71;">Entra a cualquier película o serie y pulsa "☆ AGREGAR A FAVORITOS".</span></div>';
        } else {
          html += '<div class="content-row">';
          html += '  <div class="row-header">';
          html += '    <div class="row-title">★ Mis Títulos Favoritos (' + favItems.length + ')</div>';
          html += '    <div class="carousel-nav-arrows">';
          html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0">&#9668;</button>';
          html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0">&#9658;</button>';
          html += '    </div>';
          html += '  </div>';
          html += '  <div class="row-carousel">';
          for (var f = 0; f < favItems.length; f++) {
            var fItem = favItems[f];
            html += '    <div class="tv-card tv-card-poster focusable" tabindex="0" ';
            html += '         data-title="' + this.escapeHtml(fItem.title) + '" ';
            html += '         data-meta="FAVORITO • ★ ' + (fItem.rating || '7.0') + ' • ' + (fItem.year || '') + '" ';
            html += '         data-overview="' + this.escapeHtml(fItem.overview || '') + '" ';
            html += '         data-slug="' + this.escapeHtml(fItem.slug) + '" ';
            html += '         data-kind="' + this.escapeHtml(fItem.kind || 'movie') + '" ';
            html += '         data-provider="' + this.escapeHtml(fItem.provider || 'pelispedia') + '" ';
            html += '         data-backdrop="' + this.escapeHtml(fItem.backdrop || '') + '" ';
            html += '         data-trailer="' + this.escapeHtml(fItem.trailer || '') + '" ';
            html += '         data-type="pelispedia">';
            html += '      <div class="card-thumb" style="background-image: url(\'' + this.escapeHtml(fItem.poster) + '\');">';
            html += '        <span class="card-badge badge-hd">★ FAVORITO</span>';
            html += '      </div>';
            html += '      <div class="card-info">';
            html += '        <div class="card-title">' + this.escapeHtml(fItem.title) + '</div>';
            html += '        <div class="card-subtitle">★ ' + this.escapeHtml(fItem.rating || '7.0') + ' • ' + this.escapeHtml(fItem.year || '') + '</div>';
            html += '      </div>';
            html += '    </div>';
          }
          html += '  </div>';
          html += '</div>';
        }
        var vpReset = document.querySelector('.tv-content-viewport');
        if (vpReset) vpReset.scrollTop = 0;
        this.sectionsWrapper.innerHTML = html;
        this.attachCardEvents();
        return;
      }

      // 1. Fila "★ Recomendado para ti (Según tus gustos)" (ESTILO NETFLIX)
      if (filter === 'all') {
        var userPrefs = this.getUserPreferences();
        if (userPrefs && userPrefs.genres && userPrefs.genres.length > 0) {
          var recItems = this.getPersonalizedRecommendations(rows, userPrefs);
          if (recItems.length > 0) {
            html += '<div class="content-row recommended-for-you-row">';
            html += '  <div class="row-header">';
            html += '    <div class="row-title" style="color: #009d71;">★ Recomendado para ti (según tus gustos)</div>';
            html += '    <div class="carousel-nav-arrows">';
            html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0" title="Desplazar a la izquierda">&#9668;</button>';
            html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0" title="Desplazar a la derecha">&#9658;</button>';
            html += '    </div>';
            html += '  </div>';
            html += '  <div class="row-carousel">';
            for (var rec = 0; rec < recItems.length; rec++) {
              var rItem = recItems[rec];
              var qInfoR = rItem.qualityInfo || { isCam: false, badge: 'HD 1080p' };
              var bClassR = qInfoR.isCam ? 'badge-cam' : 'badge-hd';
              var bTextR = qInfoR.badge;
              var mTextR = 'PARA TI • ★ ' + (rItem.rating || '8.0') + ' • ' + (rItem.year || '2026');

              html += '    <div class="tv-card tv-card-poster focusable" tabindex="0" ';
              html += '         data-title="' + this.escapeHtml(rItem.title) + '" ';
              html += '         data-meta="' + this.escapeHtml(mTextR) + '" ';
              html += '         data-overview="' + this.escapeHtml((qInfoR.notice ? qInfoR.notice + ' | ' : '') + (rItem.overview || '')) + '" ';
              html += '         data-slug="' + this.escapeHtml(rItem.slug) + '" ';
              html += '         data-kind="' + this.escapeHtml(rItem.kind || 'movie') + '" ';
              html += '         data-provider="' + this.escapeHtml(rItem.provider || 'pelispedia') + '" ';
              html += '         data-backdrop="' + this.escapeHtml(rItem.backdrop || '') + '" ';
              html += '         data-trailer="' + this.escapeHtml(rItem.trailer || '') + '" ';
              html += '         data-type="pelispedia">';
              html += '      <div class="card-thumb" style="background-image: url(\'' + this.escapeHtml(rItem.poster) + '\');">';
              html += '        <span class="card-badge ' + bClassR + '">★ PARA TI</span>';
              html += '      </div>';
              html += '      <div class="card-info">';
              html += '        <div class="card-title">' + this.escapeHtml(rItem.title) + '</div>';
              html += '        <div class="card-subtitle">★ ' + this.escapeHtml(rItem.rating || '8.0') + ' • ' + this.escapeHtml(rItem.year || '') + '</div>';
              html += '      </div>';
              html += '    </div>';
            }
            html += '  </div>';
            html += '</div>';
          }
        }
      }

      // 2. Fila "Continuar Viendo" en la vista general (filter === 'all')
      if (filter === 'all') {
        var progressMap = this.getWatchProgressMap();
        var continueKeys = Object.keys(progressMap);
        if (continueKeys.length > 0) {
          html += '<div class="content-row continue-watching-row">';
          html += '  <div class="row-header">';
          html += '    <div class="row-title">Continuar Viendo (' + continueKeys.length + ')</div>';
          html += '    <div class="carousel-nav-arrows">';
          html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0">&#9668;</button>';
          html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0">&#9658;</button>';
          html += '    </div>';
          html += '  </div>';
          html += '  <div class="row-carousel">';
          for (var cIdx = 0; cIdx < continueKeys.length; cIdx++) {
            var cItem = progressMap[continueKeys[cIdx]];
            var pct = cItem.percent || 0;
            var posterImg = cItem.poster || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&q=80';
            html += '    <div class="tv-card tv-card-poster focusable tv-card-continue" tabindex="0" ';
            html += '         data-title="' + this.escapeHtml(cItem.title) + '" ';
            html += '         data-meta="VISTO ' + pct + '% • Reanudar en ' + this.formatTime(cItem.time) + '" ';
            html += '         data-overview="Pulsa OK para reanudar la reproducción desde el minuto ' + this.formatTime(cItem.time) + '." ';
            html += '         data-slug="' + this.escapeHtml(cItem.slug || '') + '" ';
            html += '         data-kind="' + this.escapeHtml(cItem.kind || 'movie') + '" ';
            html += '         data-provider="' + this.escapeHtml(cItem.provider || 'pelispedia') + '" ';
            html += '         data-url="' + this.escapeHtml(cItem.url || '') + '" ';
            html += '         data-player-url="' + this.escapeHtml(cItem.playerUrl || '') + '" ';
            html += '         data-resume-time="' + (cItem.time || 0) + '" ';
            html += '         data-is-continue="true" ';
            html += '         data-type="pelispedia">';
            html += '      <div class="card-thumb" style="background-image: url(\'' + this.escapeHtml(posterImg) + '\');">';
            html += '        <span class="card-badge badge-hd">' + pct + '% VISTO</span>';
            html += '        <div class="card-resume-progress"><div class="card-resume-bar" style="width: ' + pct + '%;"></div></div>';
            html += '      </div>';
            html += '      <div class="card-info">';
            html += '        <div class="card-title">' + this.escapeHtml(cItem.title) + '</div>';
            html += '        <div class="card-subtitle">En ' + this.formatTime(cItem.time) + ' / ' + this.formatTime(cItem.duration) + '</div>';
            html += '      </div>';
            html += '    </div>';
          }
          html += '  </div>';
          html += '</div>';
        }
      }

      // 2.5. Fila "Descubrir Algo Nuevo (Variedad Aleatoria)" para mostrar títulos distintos en cada visita
      if (filter === 'all') {
        var varietyItems = this.buildVarietyRow(rows, 30);
        if (varietyItems.length > 0) {
          matchingCount++;
          html += '<div class="content-row variety-discovery-row">';
          html += '  <div class="row-header">';
          html += '    <div class="row-title">Descubrir Algo Nuevo (Variedad)</div>';
          html += '    <div class="carousel-nav-arrows">';
          html += '      <button id="btn-shuffle-variety" class="carousel-nav-btn focusable" tabindex="0" title="Mezclar otros títulos" style="width: auto; padding: 0 14px; font-size: 13px; font-weight: 700;">Mezclar</button>';
          html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0" title="Desplazar a la izquierda">&#9668;</button>';
          html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0" title="Desplazar a la derecha">&#9658;</button>';
          html += '    </div>';
          html += '  </div>';
          html += '  <div class="row-carousel">';
          for (var vIdx = 0; vIdx < varietyItems.length; vIdx++) {
            var vItem = varietyItems[vIdx];
            var qInfoV = vItem.qualityInfo || { isCam: false, badge: 'HD 1080p' };
            var bClassV = qInfoV.isCam ? 'badge-cam' : 'badge-hd';
            var bTextV = qInfoV.badge;
            var mTextV = bTextV + ' • ★ ' + (vItem.rating || '7.0') + ' • ' + (vItem.year || '2026');

            html += '    <div class="tv-card tv-card-poster focusable" tabindex="0" ';
            html += '         data-title="' + this.escapeHtml(vItem.title) + '" ';
            html += '         data-meta="' + this.escapeHtml(mTextV) + '" ';
            html += '         data-overview="' + this.escapeHtml((qInfoV.notice ? qInfoV.notice + ' | ' : '') + (vItem.overview || '')) + '" ';
            html += '         data-slug="' + this.escapeHtml(vItem.slug) + '" ';
            html += '         data-kind="' + this.escapeHtml(vItem.kind || 'movie') + '" ';
            html += '         data-provider="' + this.escapeHtml(vItem.provider || 'pelispedia') + '" ';
            html += '         data-backdrop="' + this.escapeHtml(vItem.backdrop || '') + '" ';
            html += '         data-trailer="' + this.escapeHtml(vItem.trailer || '') + '" ';
            html += '         data-type="pelispedia">';
            html += '      <div class="card-thumb" style="background-image: url(\'' + this.escapeHtml(vItem.poster) + '\');">';
            html += '        <span class="card-badge ' + bClassV + '">' + bTextV + '</span>';
            html += '      </div>';
            html += '      <div class="card-info">';
            html += '        <div class="card-title">' + this.escapeHtml(vItem.title) + '</div>';
            html += '        <div class="card-subtitle">★ ' + this.escapeHtml(vItem.rating || '7.0') + ' • ' + this.escapeHtml(vItem.year || '') + '</div>';
            html += '      </div>';
            html += '    </div>';
          }
          html += '  </div>';
          html += '</div>';
        }
      }

      // Evitar que las primeras tarjetas visibles se repitan idénticas entre filas
      var seenTopCards = {};

      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        if (!row.items || row.items.length === 0) continue;
        if (!this.isRowMatchingFilter(row.title, filter)) continue;

        var orderedItems = row.items;
        if (r > 0) {
          var freshHead = [];
          var seenTail = [];
          for (var oi = 0; oi < row.items.length; oi++) {
            var oItem = row.items[oi];
            var oKey = (oItem.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (oKey && seenTopCards[oKey]) {
              seenTail.push(oItem);
            } else {
              freshHead.push(oItem);
            }
          }
          orderedItems = freshHead.concat(seenTail);
        }

        // Registrar las primeras 8 tarjetas de esta fila para que la siguiente fila priorice otros títulos
        for (var sk = 0; sk < Math.min(8, orderedItems.length); sk++) {
          var sKey = (orderedItems[sk].title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          if (sKey) seenTopCards[sKey] = true;
        }

        matchingCount++;
        html += '<div class="content-row">';
        html += '  <div class="row-header">';
        html += '    <div class="row-title">' + this.escapeHtml(row.title) + '</div>';
        html += '    <div class="carousel-nav-arrows">';
        html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0" title="Desplazar a la izquierda">&#9668;</button>';
        html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0" title="Desplazar a la derecha">&#9658;</button>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="row-carousel">';

        for (var i = 0; i < orderedItems.length; i++) {
          var item = orderedItems[i];
          var qInfo = item.qualityInfo || { isCam: false, badge: 'HD 1080p' };
          var badgeClass = qInfo.isCam ? 'badge-cam' : 'badge-hd';
          var badgeText = qInfo.badge;
          var metaText = badgeText + ' • ★ ' + (item.rating || '7.0') + ' • ' + (item.year || '2026');

          html += '    <div class="tv-card tv-card-poster focusable" tabindex="0" ';
          html += '         data-title="' + this.escapeHtml(item.title) + '" ';
          html += '         data-meta="' + this.escapeHtml(metaText) + '" ';
          html += '         data-overview="' + this.escapeHtml((qInfo.notice ? qInfo.notice + ' | ' : '') + (item.overview || '')) + '" ';
          html += '         data-slug="' + this.escapeHtml(item.slug) + '" ';
          html += '         data-kind="' + this.escapeHtml(item.kind) + '" ';
          html += '         data-provider="' + this.escapeHtml(item.provider || 'pelispedia') + '" ';
          html += '         data-backdrop="' + this.escapeHtml(item.backdrop || '') + '" ';
          html += '         data-trailer="' + this.escapeHtml(item.trailer || '') + '" ';
          html += '         data-type="pelispedia">';
          html += '      <div class="card-thumb" style="background-image: url(\'' + this.escapeHtml(item.poster) + '\');">';
          html += '        <span class="card-badge ' + badgeClass + '">' + badgeText + '</span>';
          html += '      </div>';
          html += '      <div class="card-info">';
          html += '        <div class="card-title">' + this.escapeHtml(item.title) + '</div>';
          html += '        <div class="card-subtitle">★ ' + this.escapeHtml(item.rating) + ' • ' + this.escapeHtml(item.year) + '</div>';
          html += '      </div>';
          html += '    </div>';
        }

        html += '  </div>';
        html += '</div>';
      }

      if (matchingCount === 0 && filter !== 'favorites') {
        html = '<div style="padding: 40px; font-size: 24px; color: #7b8290;">No hay contenidos disponibles para este filtro.</div>';
      }

      var vpResetMain = document.querySelector('.tv-content-viewport');
      if (vpResetMain) vpResetMain.scrollTop = 0;
      this.sectionsWrapper.innerHTML = html;

      var self = this;
      var shuffleBtn = document.getElementById('btn-shuffle-variety');
      if (shuffleBtn) {
        shuffleBtn.addEventListener('click', function () {
          self.renderMovieRows(rows, filter);
        }, false);
      }

      this.attachCardEvents();
    },

    attachCardEvents: function () {
      var self = this;
      var cards = document.querySelectorAll('.tv-card');
      for (var i = 0; i < cards.length; i++) {
        (function (card) {
          // Hover / Mouseenter del cursor virtual de la TV: sincronizar foco y banner de vista previa
          card.addEventListener('mouseenter', function () {
            window.SpatialNav.focusElement(card);
          }, false);

          card.addEventListener('click', function () {
            self.stopDetailTrailer();
            var title = card.getAttribute('data-title');
            var url = card.getAttribute('data-url');
            var type = card.getAttribute('data-type');
            var slug = card.getAttribute('data-slug');
            var kind = card.getAttribute('data-kind');
            var provider = card.getAttribute('data-provider') || 'pelispedia';
            var isLiveAttr = card.getAttribute('data-is-live') === 'true';
            var isContinue = card.getAttribute('data-is-continue') === 'true';
            var resumeTime = parseFloat(card.getAttribute('data-resume-time') || '0');
            var playerUrl = card.getAttribute('data-player-url');

            if (isContinue) {
              self.lastFocusedGridItem = card;

              function resumeWithPlayerUrl(pUrl) {
                var resolveApi = '/api/movies?action=resolve&player_url=' + encodeURIComponent(pUrl) + '&provider=' + encodeURIComponent(provider);
                self.fetchJson(resolveApi, function (errRes, resRes) {
                  if (!errRes && resRes && resRes.streamUrl) {
                    var continueInfo = {
                      title: title,
                      slug: slug,
                      kind: kind,
                      provider: provider,
                      playerUrl: pUrl,
                      backupUrl: resRes.backupUrl || null,
                      backups: resRes.backups || []
                    };
                    window.TVPlayer.play(title, resRes.streamUrl, resRes.type || 'hls', resumeTime, continueInfo);
                  } else {
                    self.openDetailModal(kind, slug, provider, title);
                  }
                });
              }

              if (playerUrl) {
                return resumeWithPlayerUrl(playerUrl);
              }

              if (kind === 'movie') {
                var detailApiM = '/api/movies?action=detail&kind=movie&slug=' + encodeURIComponent(slug) + '&provider=' + encodeURIComponent(provider) + (title ? '&title=' + encodeURIComponent(title) : '');
                self.fetchJson(detailApiM, function (errD, dRes) {
                  if (!errD && dRes && dRes.player_url) {
                    return resumeWithPlayerUrl(dRes.player_url);
                  }
                  self.openDetailModal(kind, slug, provider, title);
                });
                return;
              } else {
                var detailApiS = '/api/movies?action=detail&kind=serie&slug=' + encodeURIComponent(slug) + '&provider=' + encodeURIComponent(provider) + (title ? '&title=' + encodeURIComponent(title) : '');
                self.fetchJson(detailApiS, function (errD2, dRes2) {
                  if (!errD2 && dRes2 && dRes2.id) {
                    self.fetchJson('/api/movies?action=episodes&item_id=' + encodeURIComponent(dRes2.id) + '&season=1&provider=' + encodeURIComponent(provider), function (errEps, epsRes) {
                      if (!errEps && epsRes && epsRes.episodes && epsRes.episodes.length > 0) {
                        var targetEp = epsRes.episodes[0];
                        for (var epI = 0; epI < epsRes.episodes.length; epI++) {
                          if (title && epsRes.episodes[epI].title && title.indexOf(epsRes.episodes[epI].title) !== -1) {
                            targetEp = epsRes.episodes[epI];
                            break;
                          }
                        }
                        if (targetEp && targetEp.player_url) {
                          return resumeWithPlayerUrl(targetEp.player_url);
                        }
                      }
                      self.openDetailModal(kind, slug, provider, title);
                    });
                    return;
                  }
                  self.openDetailModal(kind, slug, provider, title);
                });
                return;
              }
            }

            if (type === 'pelispedia') {
              self.lastFocusedGridItem = card;
              self.openDetailModal(kind, slug, provider, title);
            } else {
              var isChannel = isLiveAttr || (kind === 'canal') || (provider === 'pluto') || (provider === 'iptv') || (provider === 'channels') || (self.currentCategory === 'channels');
              var playInfo = {
                title: title,
                url: url,
                type: type,
                kind: isChannel ? 'canal' : (kind || 'movie'),
                isLive: isChannel,
                provider: provider || (isChannel ? 'channels' : 'pelispedia')
              };
              window.TVPlayer.play(title, url, type, 0, playInfo);
            }
          }, false);
        })(cards[i]);
      }

      // Conectar botones de flechas (◄ / ►) para desplazamiento horizontal en cada carrusel
      var rows = document.querySelectorAll('.content-row');
      for (var r = 0; r < rows.length; r++) {
        (function (rowEl) {
          var prevBtn = rowEl.querySelector('.btn-arrow-prev');
          var nextBtn = rowEl.querySelector('.btn-arrow-next');
          var carousel = rowEl.querySelector('.row-carousel');
          if (carousel) {
            if (prevBtn) {
              prevBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (typeof carousel.scrollBy === 'function') {
                  carousel.scrollBy({ left: -600, behavior: 'smooth' });
                } else {
                  carousel.scrollLeft -= 600;
                }
              }, false);
            }
            if (nextBtn) {
              nextBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (typeof carousel.scrollBy === 'function') {
                  carousel.scrollBy({ left: 600, behavior: 'smooth' });
                } else {
                  carousel.scrollLeft += 600;
                }
              }, false);
            }
          }
        })(rows[r]);
      }

      // Habilitar arrastre fluido con mouse/puntero sobre los carruseles
      this.enableCarouselDrag();

      // Si no hay ningún foco activo en pantalla, enfocar el primer elemento disponible
      if (!window.SpatialNav.currentFocused) {
        var firstCard = document.querySelector('.tv-card.focusable');
        if (firstCard) {
          window.SpatialNav.focusElement(firstCard);
        }
      }
    },

    enableCarouselDrag: function () {
      var carousels = document.querySelectorAll('.row-carousel, .episodes-carousel');
      for (var i = 0; i < carousels.length; i++) {
        (function (carousel) {
          if (carousel.getAttribute('data-drag-bound') === 'true') return;
          carousel.setAttribute('data-drag-bound', 'true');

          var isDown = false;
          var startX = 0;
          var scrollLeft = 0;

          carousel.addEventListener('mousedown', function (e) {
            isDown = true;
            startX = e.pageX - carousel.offsetLeft;
            scrollLeft = carousel.scrollLeft;
          }, false);

          carousel.addEventListener('mouseleave', function () {
            isDown = false;
          }, false);

          carousel.addEventListener('mouseup', function () {
            isDown = false;
          }, false);

          carousel.addEventListener('mousemove', function (e) {
            if (!isDown) return;
            e.preventDefault();
            var x = e.pageX - carousel.offsetLeft;
            var walk = (x - startX) * 1.5;
            carousel.scrollLeft = scrollLeft - walk;
          }, false);
        })(carousels[i]);
      }
    },

    openDetailModal: function (kind, slug, provider, itemTitle) {
      var self = this;
      this.stopDetailTrailer();
      provider = provider || 'pelispedia';
      this.detailModal.style.display = 'block';

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'none';

      var cornerCloseBtn = document.getElementById('btn-detail-corner-close');
      if (cornerCloseBtn) {
        cornerCloseBtn.onclick = function () {
          self.closeDetailModal();
        };
      }

      document.getElementById('detail-title').innerText = itemTitle || 'Cargando detalles...';
      document.getElementById('detail-overview').innerText = '';
      document.getElementById('detail-actions').innerHTML = '';
      document.getElementById('detail-episodes-section').style.display = 'none';

      var detailApi = '/api/movies?action=detail&kind=' + encodeURIComponent(kind) + '&slug=' + encodeURIComponent(slug) + '&provider=' + encodeURIComponent(provider) + (itemTitle ? '&title=' + encodeURIComponent(itemTitle) : '');
      this.fetchJson(detailApi, function (err, data) {
        if (err || !data || data.status !== 'ok') {
          document.getElementById('detail-title').innerText = itemTitle || 'Detalles no disponibles';
          document.getElementById('detail-overview').innerText = 'No se pudo obtener la información de este título con el proveedor actual. Por favor intenta con otro título o vuelve más tarde.';
          document.getElementById('detail-actions').innerHTML = '<button id="btn-close-modal-err" class="btn-tv btn-tv-primary focusable" tabindex="0">VOLVER</button>';
          var errCloseBtn = document.getElementById('btn-close-modal-err');
          if (errCloseBtn) {
            errCloseBtn.addEventListener('click', function () {
              self.closeDetailModal();
            }, false);
            window.SpatialNav.focusElement(errCloseBtn);
          }
          return;
        }

        data.slug = data.slug || slug;
        self.currentSerieDetail = data;

        // Limpiar cualquier trailer previo pero NO auto-cargar iframe para proteger la memoria RAM del Smart TV
        self.stopDetailTrailer();
        self.currentDetailTrailerData = { title: data.title, slug: data.slug, directKey: data.trailer };

        document.getElementById('detail-title').innerText = data.title;
        document.getElementById('detail-overview').innerText = data.overview || 'Sin sinopsis disponible.';
        document.getElementById('detail-year').innerText = data.year || '2026';
        document.getElementById('detail-kind').innerText = data.kind.toUpperCase() + ' (' + (data.provider || 'PelisPedia').toUpperCase() + ')';

        var qualityAlert = document.getElementById('detail-quality-alert');
        if (qualityAlert) {
          if (data.qualityInfo) {
            qualityAlert.style.display = 'block';
            if (data.qualityInfo.isCam) {
              qualityAlert.className = 'detail-quality-banner detail-quality-cam';
              qualityAlert.innerHTML = '<strong>' + self.escapeHtml(data.qualityInfo.badge) + ':</strong> ' + self.escapeHtml(data.qualityInfo.notice);
            } else {
              qualityAlert.className = 'detail-quality-banner detail-quality-hd';
              qualityAlert.innerHTML = '<strong>' + self.escapeHtml(data.qualityInfo.badge) + ':</strong> ' + self.escapeHtml(data.qualityInfo.notice);
            }
          } else {
            qualityAlert.style.display = 'none';
          }
        }

        if (data.poster) {
          document.getElementById('detail-poster').style.backgroundImage = 'url(\'' + data.poster + '\')';
        }

        var progressMap = self.getWatchProgressMap();
        var savedProgress = null;
        var pKeys = Object.keys(progressMap);
        for (var pk = 0; pk < pKeys.length; pk++) {
          var pItem = progressMap[pKeys[pk]];
          if (!pItem) continue;
          var matchSlug = (data.slug && pItem.slug === data.slug) ||
                          (slug && pItem.slug === slug) ||
                          (data.id && String(pItem.slug) === String(data.id));
          var matchTitle = (data.title && pItem.title && pItem.title.toLowerCase().indexOf(data.title.toLowerCase()) !== -1) ||
                           (itemTitle && pItem.title && pItem.title.toLowerCase().indexOf(itemTitle.toLowerCase()) !== -1) ||
                           (pItem.title && data.title && data.title.toLowerCase().indexOf(pItem.title.toLowerCase()) !== -1);
          if (matchSlug || matchTitle) {
            savedProgress = pItem;
            break;
          }
        }

        var isFav = self.isFavorite(data.slug);
        var favBtnText = isFav ? '★ EN FAVORITOS' : '☆ AGREGAR A FAVORITOS';

        var actionsHtml = '';
        if (data.kind === 'movie') {
          if (savedProgress && savedProgress.time > 15) {
            actionsHtml += '<button id="btn-resume-movie" class="btn-tv btn-tv-primary focusable" tabindex="0">► REANUDAR (' + self.formatTime(savedProgress.time) + ')</button>';
            actionsHtml += '<button id="btn-play-movie" class="btn-tv focusable" tabindex="0">DESDE EL PRINCIPIO</button>';
          } else {
            actionsHtml += '<button id="btn-play-movie" class="btn-tv btn-tv-primary focusable" tabindex="0">► REPRODUCIR PELÍCULA</button>';
          }
          actionsHtml += '<button id="btn-toggle-trailer" class="btn-tv focusable" tabindex="0">🎬 VER TRÁILER</button>';
          actionsHtml += '<button id="btn-toggle-fav" class="btn-tv focusable" tabindex="0">' + favBtnText + '</button>';
          actionsHtml += '<button id="btn-close-modal" class="btn-tv focusable" tabindex="0">VOLVER</button>';
          document.getElementById('detail-actions').innerHTML = actionsHtml;

          var resumeBtn = document.getElementById('btn-resume-movie');
          var playBtn = document.getElementById('btn-play-movie');
          var favBtn = document.getElementById('btn-toggle-fav');
          var closeBtn = document.getElementById('btn-close-modal');

          function startMovie(startTime) {
            self.stopDetailTrailer();
            var targetBtn = resumeBtn || playBtn;
            if (targetBtn) targetBtn.innerText = 'Extrayendo stream...';
            var resolveApi = '/api/movies?action=resolve&player_url=' + encodeURIComponent(data.player_url) + '&provider=' + encodeURIComponent(data.provider || 'pelispedia');
            self.fetchJson(resolveApi, function (err2, res) {
              if (targetBtn) targetBtn.innerText = '► REPRODUCIR';
              if (!err2 && res && res.streamUrl) {
                self.closeDetailModal();
                var movieInfo = {
                  title: data.title,
                  slug: data.slug,
                  kind: data.kind,
                  provider: data.provider || 'pelispedia',
                  playerUrl: data.player_url || null,
                  poster: data.poster,
                  backupUrl: res.backupUrl || null,
                  backups: res.backups || []
                };
                window.TVPlayer.play(data.title, res.streamUrl, res.type, startTime, movieInfo);
              } else {
                alert('No se pudo extraer el stream de este servidor. Intenta con otro título.');
              }
            });
          }

          if (resumeBtn) {
            resumeBtn.addEventListener('click', function () {
              startMovie(savedProgress.time);
            }, false);
          }

          if (playBtn) {
            playBtn.addEventListener('click', function () {
              startMovie(0);
            }, false);
          }

          if (favBtn) {
            favBtn.addEventListener('click', function () {
              var isNowFav = self.toggleFavorite({
                title: data.title,
                slug: data.slug,
                kind: data.kind,
                provider: data.provider || 'pelispedia',
                poster: data.poster,
                rating: data.rating,
                year: data.year
              });
              favBtn.innerText = isNowFav ? '★ EN FAVORITOS' : '☆ AGREGAR A FAVORITOS';
            }, false);
          }

          closeBtn.addEventListener('click', function () {
            self.closeDetailModal();
          }, false);

          bindTrailerButtons();

          window.SpatialNav.focusElement(resumeBtn || playBtn);
        } else {
          // Es una Serie o Anime
          if (savedProgress && savedProgress.time > 15) {
            actionsHtml += '<button id="btn-resume-serie" class="btn-tv btn-tv-primary focusable" tabindex="0">► REANUDAR ' + self.escapeHtml(savedProgress.title) + ' (' + self.formatTime(savedProgress.time) + ')</button>';
          }
          actionsHtml += '<button id="btn-toggle-trailer" class="btn-tv focusable" tabindex="0">🎬 VER TRÁILER</button>';
          actionsHtml += '<button id="btn-toggle-fav" class="btn-tv focusable" tabindex="0">' + favBtnText + '</button>';
          actionsHtml += '<button id="btn-close-modal" class="btn-tv focusable" tabindex="0">VOLVER</button>';
          document.getElementById('detail-actions').innerHTML = actionsHtml;

          var resumeSerieBtn = document.getElementById('btn-resume-serie');
          if (resumeSerieBtn) {
            resumeSerieBtn.addEventListener('click', function () {
              self.stopDetailTrailer();
              if (savedProgress.playerUrl) {
                resumeSerieBtn.innerText = 'Extrayendo...';
                var resolveApi = '/api/movies?action=resolve&player_url=' + encodeURIComponent(savedProgress.playerUrl) + '&provider=' + encodeURIComponent(savedProgress.provider || data.provider || 'pelispedia');
                self.fetchJson(resolveApi, function (errR, resR) {
                  resumeSerieBtn.innerText = '► REANUDAR';
                  if (!errR && resR && resR.streamUrl) {
                    self.closeDetailModal();
                    var epInfo = {
                      title: savedProgress.title,
                      slug: data.slug,
                      kind: 'serie',
                      provider: data.provider || 'pelispedia',
                      playerUrl: savedProgress.playerUrl,
                      poster: data.poster,
                      backupUrl: resR.backupUrl || null,
                      backups: resR.backups || []
                    };
                    window.TVPlayer.play(savedProgress.title, resR.streamUrl, resR.type || 'hls', savedProgress.time, epInfo);
                  } else {
                    alert('No se pudo extraer el stream de este episodio.');
                  }
                });
              } else {
                var firstEp = document.querySelector('.episode-card');
                if (firstEp) firstEp.click();
              }
            }, false);
          }

          var favBtnSerie = document.getElementById('btn-toggle-fav');
          if (favBtnSerie) {
            favBtnSerie.addEventListener('click', function () {
              var isNowFav = self.toggleFavorite({
                title: data.title,
                slug: data.slug,
                kind: data.kind,
                provider: data.provider || 'pelispedia',
                poster: data.poster,
                rating: data.rating,
                year: data.year
              });
              favBtnSerie.innerText = isNowFav ? '★ EN FAVORITOS' : '☆ AGREGAR A FAVORITOS';
            }, false);
          }

          document.getElementById('btn-close-modal').addEventListener('click', function () {
            self.closeDetailModal();
          }, false);

          bindTrailerButtons();

          document.getElementById('detail-episodes-section').style.display = 'block';
          self.renderSeasonsAndEpisodes(data);
        }

        function bindTrailerButtons() {
          var trailerBtn = document.getElementById('btn-toggle-trailer');
          if (trailerBtn) {
            trailerBtn.addEventListener('click', function () {
              if (self.currentTrailerKey) {
                // Detener tráiler y liberar el iframe de YouTube
                self.stopDetailTrailer();
                trailerBtn.innerHTML = '🎬 VER TRÁILER';
              } else {
                // Cargar e iniciar tráiler bajo demanda solo cuando el usuario lo presiona
                trailerBtn.innerHTML = '⏹ DETENER TRÁILER';
                var trData = self.currentDetailTrailerData || { title: data.title, slug: data.slug, directKey: data.trailer };
                self.startDetailTrailer(trData.title, trData.slug, trData.directKey);
              }
            }, false);
          }

          var muteTrailerBtn = document.getElementById('btn-detail-trailer-mute');
          if (muteTrailerBtn) {
            muteTrailerBtn.onclick = function (e) {
              e.stopPropagation();
              self.toggleDetailTrailerMute();
            };
          }
        }
      });
    },

    renderSeasonsAndEpisodes: function (data) {
      var self = this;
      var seasonsCount = data.seasons_count || 1;
      var seasonsRow = document.getElementById('seasons-row');
      var html = '';

      for (var s = 1; s <= seasonsCount; s++) {
        html += '<button class="season-btn focusable' + (s === 1 ? ' active' : '') + '" data-season="' + s + '" tabindex="0">Temp ' + s + '</button>';
      }
      seasonsRow.innerHTML = html;

      var seasonBtns = seasonsRow.querySelectorAll('.season-btn');
      for (var i = 0; i < seasonBtns.length; i++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            for (var j = 0; j < seasonBtns.length; j++) {
              window.SpatialNav.removeClass(seasonBtns[j], 'active');
            }
            window.SpatialNav.addClass(btn, 'active');
            var seasonNum = btn.getAttribute('data-season');
            self.loadEpisodes(data.id, seasonNum, data.provider);
          }, false);
        })(seasonBtns[i]);
      }

      // Cargar temporada 1 por defecto
      self.loadEpisodes(data.id, 1, data.provider);
    },

    loadEpisodes: function (itemId, seasonNum, provider) {
      var self = this;
      provider = provider || 'pelispedia';
      var epCarousel = document.getElementById('episodes-carousel');
      epCarousel.innerHTML = '<div style="color: #9aa0a6; padding: 10px;">Cargando episodios de la temporada ' + seasonNum + '...</div>';

      var epApi = '/api/movies?action=episodes&item_id=' + encodeURIComponent(itemId) + '&season=' + encodeURIComponent(seasonNum) + '&provider=' + encodeURIComponent(provider);
      this.fetchJson(epApi, function (err, res) {
        if (err || !res || !res.episodes || res.episodes.length === 0) {
          epCarousel.innerHTML = '<div style="color: #ff5555; padding: 10px;">No se encontraron episodios disponibles.</div>';
          return;
        }

        var html = '';
        for (var i = 0; i < res.episodes.length; i++) {
          var ep = res.episodes[i];
          html += '<div class="episode-card focusable" tabindex="0" ';
          html += '     data-title="' + self.escapeHtml(ep.title) + '" ';
          html += '     data-provider="' + self.escapeHtml(provider) + '" ';
          html += '     data-player="' + self.escapeHtml(ep.player_url) + '">';
          html += '  <div class="episode-thumb" style="background-image: url(\'' + self.escapeHtml(ep.thumb) + '\');"></div>';
          html += '  <div class="episode-info">';
          html += '    <div class="episode-title">Ep. ' + ep.episode + ': ' + self.escapeHtml(ep.title) + '</div>';
          html += '  </div>';
          html += '</div>';
        }
        epCarousel.innerHTML = html;

        var epCards = epCarousel.querySelectorAll('.episode-card');
        for (var k = 0; k < epCards.length; k++) {
          (function (epCard, epIndex) {
            epCard.addEventListener('mouseenter', function () {
              window.SpatialNav.focusElement(epCard);
            }, false);

            epCard.addEventListener('click', function () {
              var epTitle = epCard.getAttribute('data-title');
              var playerUrl = epCard.getAttribute('data-player');
              var epProvider = epCard.getAttribute('data-provider') || 'pelispedia';

              epCard.querySelector('.episode-title').innerText = 'Extrayendo...';
              var resolveApi = '/api/movies?action=resolve&player_url=' + encodeURIComponent(playerUrl) + '&provider=' + encodeURIComponent(epProvider);
              self.fetchJson(resolveApi, function (err2, res2) {
                epCard.querySelector('.episode-title').innerText = epTitle;
                if (!err2 && res2 && res2.streamUrl) {
                  self.closeDetailModal();
                  var serieTitle = self.currentSerieDetail ? self.currentSerieDetail.title : '';
                  var fullTitle = (serieTitle ? serieTitle + ' - ' : '') + epTitle;
                  var baseSlug = (self.currentSerieDetail ? (self.currentSerieDetail.slug || self.currentSerieDetail.id) : '');
                  var epInfo = {
                    title: fullTitle,
                    slug: baseSlug,
                    episodeKey: baseSlug + '-s' + seasonNum + 'e' + epIndex,
                    season: seasonNum,
                    episode: epIndex + 1,
                    kind: 'serie',
                    provider: epProvider,
                    playerUrl: playerUrl,
                    poster: (self.currentSerieDetail ? self.currentSerieDetail.poster : ''),
                    backupUrl: res2.backupUrl || null,
                    backups: res2.backups || []
                  };

                  // Auto-reproducir siguiente episodio al terminar
                  var onNextEpisode = function () {
                    if (epIndex + 1 < epCards.length) {
                      window.TVPlayer.showToast('Episodio terminado. Siguiente en 4 segundos...');
                      setTimeout(function () {
                        if (epCards[epIndex + 1]) {
                          epCards[epIndex + 1].click();
                        }
                      }, 4000);
                    } else {
                      window.TVPlayer.close();
                    }
                  };

                  var epStartTime = 0;
                  var progressMap = self.getWatchProgressMap();
                  var pKeys = Object.keys(progressMap);
                  for (var pk = 0; pk < pKeys.length; pk++) {
                    var pItem = progressMap[pKeys[pk]];
                    if (pItem && pItem.title && (pItem.title.indexOf(epTitle) !== -1 || epTitle.indexOf(pItem.title) !== -1 || pItem.episodeKey === epInfo.episodeKey)) {
                      if (pItem.time > 15) {
                        epStartTime = pItem.time;
                        break;
                      }
                    }
                  }

                  window.TVPlayer.play(fullTitle, res2.streamUrl, res2.type, epStartTime, epInfo, onNextEpisode);
                } else {
                  alert('No se pudo extraer el stream de este episodio.');
                }
              });
            }, false);
          })(epCards[k], k);
        }

        self.enableCarouselDrag();

        // Enfocar primer episodio
        if (epCards.length > 0) {
          window.SpatialNav.focusElement(epCards[0]);
        }
      });
    },

    closeDetailModal: function () {
      this.stopDetailTrailer();
      if (this.detailModal) {
        this.detailModal.style.display = 'none';
      }
      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'flex';
      if (this.lastFocusedGridItem) {
        window.SpatialNav.focusElement(this.lastFocusedGridItem);
      }
    },

    setupRemoteModal: function () {
      var self = this;
      var btnOpenRemote = document.getElementById('btn-open-remote-modal');
      var btnCloseRemote = document.getElementById('btn-remote-close');
      var btnDoneRemote = document.getElementById('btn-remote-done');

      if (btnOpenRemote) {
        btnOpenRemote.addEventListener('click', function (e) {
          e.preventDefault();
          self.openRemoteModal();
        }, false);
      }

      if (btnCloseRemote) {
        btnCloseRemote.addEventListener('click', function (e) {
          e.preventDefault();
          self.closeRemoteModal();
        }, false);
      }

      if (btnDoneRemote) {
        btnDoneRemote.addEventListener('click', function (e) {
          e.preventDefault();
          self.closeRemoteModal();
        }, false);
      }
    },

    openRemoteModal: function () {
      if (!this.remoteModal) return;
      this.remoteModal.style.display = 'flex';

      var pin = this.remotePin || '1234';
      var pinBadge = document.getElementById('remote-pin-display');
      if (pinBadge) pinBadge.innerText = pin;

      var origin = window.location.origin || (window.location.protocol + '//' + window.location.host);
      var remoteUrl = origin + '/remote.html?pin=' + pin;
      var urlPill = document.getElementById('remote-url-text');
      if (urlPill) urlPill.innerText = remoteUrl;

      var qrImg = document.getElementById('remote-qr-img');
      if (qrImg) {
        var qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(remoteUrl);
        qrImg.src = qrSrc;
      }

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'none';

      var btnDone = document.getElementById('btn-remote-done');
      if (btnDone) {
        window.SpatialNav.focusElement(btnDone);
      }
    },

    closeRemoteModal: function () {
      if (!this.remoteModal) return;
      this.remoteModal.style.display = 'none';

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'flex';

      var btnOpen = document.getElementById('btn-open-remote-modal');
      if (btnOpen) {
        window.SpatialNav.focusElement(btnOpen);
      }
    },

    setupRemoteReceiver: function () {
      var self = this;
      if (!window.Paho || !window.Paho.MQTT) {
        console.warn('Librería Paho MQTT no detectada en la TV.');
        return;
      }

      // Generar o reutilizar PIN de 4 dígitos persistente durante la sesión
      var savedPin = null;
      try {
        savedPin = sessionStorage.getItem('tv_session_pin');
      } catch (ePin) { }

      if (!savedPin || savedPin.length !== 4) {
        savedPin = String(Math.floor(1000 + Math.random() * 9000));
        try {
          sessionStorage.setItem('tv_session_pin', savedPin);
        } catch (eSave) { }
      }
      this.remotePin = savedPin;

      if (this.remoteMqttClient) {
        try { this.remoteMqttClient.disconnect(); } catch (eDisc) { }
        this.remoteMqttClient = null;
      }

      var rxClientId = 'tv_rx_' + this.remotePin + '_' + Math.random().toString(16).substr(2, 6);
      var client = new window.Paho.MQTT.Client('broker.hivemq.com', 8884, '/mqtt', rxClientId);
      this.remoteMqttClient = client;

      client.onConnectionLost = function (responseObject) {
        console.warn('Conexión MQTT receptor de TV perdida:', responseObject);
        var statusEl = document.getElementById('remote-tv-status');
        if (statusEl) {
          statusEl.innerHTML = '<span class="pulse-dot" style="background:#ffaa00;"></span> Reconectando receptor...';
        }
        setTimeout(function () {
          self.setupRemoteReceiver();
        }, 5000);
      };

      client.onMessageArrived = function (message) {
        try {
          var payload = JSON.parse(message.payloadString);
          self.handleRemoteCommand(payload);
        } catch (eMsg) {
          console.warn('Error leyendo comando del control remoto:', eMsg);
        }
      };

      var topic = 'smart_tv_hub_' + this.remotePin;
      client.connect({
        useSSL: true,
        timeout: 10,
        keepAliveInterval: 30,
        cleanSession: true,
        onSuccess: function () {
          console.log('TV MQTT Receiver listo en canal:', topic);
          client.subscribe(topic, { qos: 0 });
          var statusEl = document.getElementById('remote-tv-status');
          if (statusEl) {
            statusEl.innerHTML = '<span class="pulse-dot"></span> Esperando conexión del celular...';
          }
        },
        onFailure: function (err) {
          console.warn('Error al iniciar receptor MQTT TV:', err);
          setTimeout(function () {
            self.setupRemoteReceiver();
          }, 6000);
        }
      });
    },

    handleRemoteCommand: function (data) {
      if (!data || !data.action) return;
      var action = data.action;
      var payload = data.payload || {};
      var self = this;

      var isPlayerOpen = false;
      var playerModal = document.getElementById('tv-player-modal');
      if (playerModal && playerModal.style.display !== 'none' && window.getComputedStyle(playerModal).display !== 'none') {
        isPlayerOpen = true;
      }

      switch (action) {
        case 'phone_connected':
          var statusEl = document.getElementById('remote-tv-status');
          if (statusEl) {
            statusEl.innerHTML = '<span style="color:#009d71; font-weight:800;">✓ ¡Control celular conectado con éxito!</span>';
          }
          if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
            window.TVPlayer.showToast('Control celular vinculado');
          }
          break;

        case 'up':
          if (isPlayerOpen && window.TVPlayer) {
            window.TVPlayer.showOSD();
            window.SpatialNav.move('up');
          } else {
            window.SpatialNav.move('up');
          }
          break;

        case 'down':
          if (isPlayerOpen && window.TVPlayer) {
            window.TVPlayer.showOSD();
            window.SpatialNav.move('down');
          } else {
            window.SpatialNav.move('down');
          }
          break;

        case 'left':
          if (isPlayerOpen && window.TVPlayer) {
            window.TVPlayer.showOSD();
            window.SpatialNav.move('left');
          } else {
            window.SpatialNav.move('left');
          }
          break;

        case 'right':
          if (isPlayerOpen && window.TVPlayer) {
            window.TVPlayer.showOSD();
            window.SpatialNav.move('right');
          } else {
            window.SpatialNav.move('right');
          }
          break;

        case 'ok':
          if (isPlayerOpen && window.TVPlayer) {
            var active = document.activeElement;
            var osd = document.getElementById('tv-player-osd');
            if (active && osd && osd.contains(active)) {
              active.click();
            } else {
              window.TVPlayer.togglePlayPause();
            }
          } else if (window.SpatialNav && window.SpatialNav.currentFocused) {
            window.SpatialNav.currentFocused.click();
          }
          break;

        case 'back':
          if (isPlayerOpen && window.TVPlayer) {
            window.TVPlayer.close();
          } else if (self.remoteModal && self.remoteModal.style.display !== 'none') {
            self.closeRemoteModal();
          } else if (self.onboardingModal && self.onboardingModal.style.display !== 'none') {
            self.closeOnboardingModal();
          } else if (self.detailModal && self.detailModal.style.display === 'block') {
            self.closeDetailModal();
          } else if (self.sidebarExpanded) {
            self.collapseSidebar();
          }
          break;

        case 'home':
          if (isPlayerOpen && window.TVPlayer) {
            window.TVPlayer.close();
          }
          if (self.remoteModal && self.remoteModal.style.display !== 'none') {
            self.closeRemoteModal();
          }
          if (self.detailModal && self.detailModal.style.display === 'block') {
            self.closeDetailModal();
          }
          self.loadCategory('movies');
          break;

        case 'menu':
          if (self.sidebarExpanded) {
            self.collapseSidebar();
          } else {
            self.expandSidebar();
          }
          break;

        case 'playpause':
          if (window.TVPlayer) {
            window.TVPlayer.togglePlayPause();
          }
          break;

        case 'forward':
          if (window.TVPlayer) {
            window.TVPlayer.forward(10);
          }
          break;

        case 'rewind':
          if (window.TVPlayer) {
            window.TVPlayer.rewind(10);
          }
          break;

        case 'audio':
          if (window.TVPlayer) {
            window.TVPlayer.cycleAudioTrack();
          }
          break;

        case 'subs':
          if (window.TVPlayer) {
            window.TVPlayer.cycleSubtitleTrack();
          }
          break;

        case 'volup':
          if (window.TVPlayer) {
            window.TVPlayer.setVolume(0.1);
          }
          break;

        case 'voldown':
          if (window.TVPlayer) {
            window.TVPlayer.setVolume(-0.1);
          }
          break;

        case 'mute':
          if (window.TVPlayer) {
            window.TVPlayer.toggleMute();
          }
          break;

        case 'fullscreen':
          if (window.TVPlayer) {
            window.TVPlayer.toggleFullscreen();
          }
          break;

        case 'search':
          var q = payload.query;
          if (q && q.length > 0) {
            if (isPlayerOpen && window.TVPlayer) {
              window.TVPlayer.close();
            }
            if (self.remoteModal && self.remoteModal.style.display !== 'none') {
              self.closeRemoteModal();
            }
            if (self.detailModal && self.detailModal.style.display === 'block') {
              self.closeDetailModal();
            }
            self.loadCategory('search');
            setTimeout(function () {
              var searchInput = document.getElementById('search-input');
              if (searchInput) {
                searchInput.value = q;
              }
              self.performSearch(q);
            }, 100);
          }
          break;
      }
    },

    renderError: function (msg) {
      this.sectionsWrapper.innerHTML = '<div style="padding: 40px; font-size: 24px; color: #ff5555;">' + this.escapeHtml(msg) + '</div>';
    },

    escapeHtml: function (text) {
      if (!text) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  window.addEventListener('load', function () {
    TVApp.init();
  }, false);

  window.TVApp = TVApp;
})(window);
