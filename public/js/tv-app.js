// public/js/tv-app.js (v2.2.9)
// Lógica de la aplicación TV en ES5 Puro (Montaje/Desmontaje dinámico de modales para bajo consumo de RAM)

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
    cachedChannelCategories: null,
    lastFocusedGridItem: null,
    currentSerieDetail: null,
    currentDetailTrailerData: null,
    searchEventsBound: false,
    sidebarEventsBound: false,
    currentTrailerKey: null,
    trailerMuted: true,
    trailerKeyCache: {},
    remotePin: null,
    remoteModal: null,
    remoteMqttClient: null,
    kidsMode: false,

    svgIcon: function (name) {
      var map = {
        film: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-3px;margin-right:6px;"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/></svg>',
        tv: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-3px;margin-right:6px;"><path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z"/></svg>',
        star: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-3px;margin-right:6px;"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
        starOutline: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-3px;margin-right:6px;"><path d="M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"/></svg>',
        mute: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-3px;"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
        check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-3px;margin-right:4px;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>'
      };
      return map[name] || '';
    },

    curatedOnboardingList: [
      {
        title: 'Spider-Man: Un nuevo día',
        slug: 'spider-man-un-nuevo-dia',
        genres: ['accion', 'marvel', 'scifi', 'aventura'],
        kind: 'movie',
        rating: '8.8',
        year: '2026',
        tag: 'Acción / Marvel',
        poster: 'https://image.tmdb.org/t/p/w185/fBFjaDWfNslvrs6bJjknmG27wOS.jpg'
      },
      {
        title: 'Street Fighter',
        slug: 'street-fighter',
        genres: ['accion', 'aventura', 'videojuegos'],
        kind: 'movie',
        rating: '7.6',
        year: '2026',
        tag: 'Acción / Peleas',
        poster: 'https://image.tmdb.org/t/p/w185/j9Ukn1hRqSyv5qhHgDHd1s1Dhsg.jpg'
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
        poster: 'https://image.tmdb.org/t/p/w185/mpizUstxJmMbgMwc8MDEXQ6kXTP.jpg'
      },
      {
        title: 'Los Expedientes Secretos X',
        slug: 'los-expedientes-secretos-x',
        genres: ['scifi', 'misterio', 'terror', 'series'],
        kind: 'serie',
        rating: '8.6',
        year: 'Series',
        tag: 'Misterio / Ciencia Ficción',
        poster: 'https://image.tmdb.org/t/p/w185/73FcOklRmfmf76WflkeVTO1MAwJ.jpg'
      },
      {
        title: 'Obsesión',
        slug: 'obsesion',
        genres: ['terror', 'suspenso', 'misterio'],
        kind: 'movie',
        rating: '7.8',
        year: '2026',
        tag: 'Terror / Suspenso',
        poster: 'https://image.tmdb.org/t/p/w185/rmCkNtzYR2xTOO3ZXmIqB5zgYdE.jpg'
      },
      {
        title: 'Padre de Familia',
        slug: 'padre-de-familia',
        genres: ['comedia', 'humor', 'animacion'],
        kind: 'serie',
        rating: '8.2',
        year: 'Series',
        tag: 'Humor / Adultos',
        poster: 'https://image.tmdb.org/t/p/w185/oalgdH3vglKvg1SB4OaMyoJ29sx.jpg'
      },
      {
        title: 'Anatomía según Grey',
        slug: 'anatomia-segun-grey',
        genres: ['drama', 'romance', 'series'],
        kind: 'serie',
        rating: '8.1',
        year: 'Series',
        tag: 'Drama / Romance',
        poster: 'https://image.tmdb.org/t/p/w185/zOHJKejyjmfu32PdMlXGZKyy3fq.jpg'
      },
      {
        title: 'Scorpion',
        slug: 'scorpion',
        genres: ['crimen', 'accion', 'suspenso'],
        kind: 'serie',
        rating: '7.9',
        year: 'Series',
        tag: 'Crimen / Suspenso',
        poster: 'https://image.tmdb.org/t/p/w185/k1Edm68SE8JeOzyTafZnTOOuLTx.jpg'
      },
      {
        title: 'Jackass: La última y nos vamos',
        slug: 'jackass-la-ultima-y-nos-vamos',
        genres: ['comedia', 'humor', 'documental'],
        kind: 'movie',
        rating: '7.4',
        year: '2022',
        tag: 'Comedia / Locuras',
        poster: 'https://image.tmdb.org/t/p/w185/15Hs6RG2V4zOEJKi8zRazYqQ5PQ.jpg'
      },
      {
        title: 'La Noche de los Muertos Vivientes',
        slug: 'la-noche-de-los-muertos-vivientes',
        genres: ['terror', 'clasicos', 'cine clasico'],
        kind: 'movie',
        rating: '8.0',
        year: '1968',
        tag: 'Cine Clásico / Culto',
        poster: 'https://images.unsplash.com/photo-1509281373149-e957c6296406?w=240&q=70'
      },
      {
        title: 'La 8ª Noche (WWE & Combate)',
        slug: 'la-8-noche',
        genres: ['wwe', 'deportes', 'accion'],
        kind: 'movie',
        rating: '7.5',
        year: '2026',
        tag: 'Deportes / Combate',
        poster: 'https://image.tmdb.org/t/p/w185/dPR5pAL8LjoO8q4rQ7knhzu0TjO.jpg'
      }
    ],

    init: function () {
      this.sectionsWrapper = document.getElementById('tv-sections-wrapper');
      this.searchContainer = document.getElementById('tv-search-container');
      this.detailModal = document.getElementById('tv-detail-modal');
      this.onboardingModal = document.getElementById('tv-onboarding-modal');
      this.remoteModal = document.getElementById('tv-remote-modal');
      this.sidebar = document.getElementById('tv-sidebar');

      if (window.SpatialNav) window.SpatialNav.init();
      if (window.TVPlayer) window.TVPlayer.init();
      this.setupRemoteModal();
      this.setupRemoteReceiver();

      var self = this;
      if (window.SpatialNav) {
        window.SpatialNav.onFocusChange = function (elem) {
          self.handleFocusSidebar(elem);
          self.lazyLoadVisibleThumbs();
        };
      }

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

      try {
        this.kidsMode = localStorage.getItem('tv_kids_mode') === '1';
      } catch (eKids) {
        this.kidsMode = false;
      }
      this.applyKidsModeUI();

      this.setupPageScrollControls();
      this.setupEdgeAndDragScroll();
      this.setupTabs();
      this.setupSidebar();
      this.updateFavoritesBadge();
      this.loadCategory('channels');

      var onboardingDone = false;
      try {
        onboardingDone = localStorage.getItem('tv_onboarding_done') === 'true';
      } catch (e) { }

      if (!onboardingDone) {
        setTimeout(function () {
          self.showOnboardingModal();
        }, 350);
      }
    },

    optimizePosterUrl: function (url) {
      if (!url) return '';
      if (url.indexOf('image.tmdb.org/t/p/') !== -1) {
        return url.replace(/\/t\/p\/(original|w780|w500|w342)\//, '/t/p/w185/');
      }
      return url;
    },

    lazyLoadVisibleThumbs: function () {
      var thumbs = document.querySelectorAll('.card-thumb[data-bg]');
      if (!thumbs.length) return;

      var viewH = window.innerHeight || 720;
      for (var i = 0; i < thumbs.length; i++) {
        var el = thumbs[i];
        var rect = el.getBoundingClientRect();
        if (rect.top < viewH + 350 && rect.bottom > -200) {
          var bg = el.getAttribute('data-bg');
          if (bg) {
            el.style.backgroundImage = "url('" + bg + "')";
            el.removeAttribute('data-bg');
          }
        }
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
        btnUp.style.opacity = (el.scrollTop <= 10) ? '0.35' : '1';
      }

      if (btnDown) {
        btnDown.addEventListener('click', function (e) {
          e.stopPropagation();
          var el = getActiveScrollable();
          if (el) {
            el.scrollTop += 480;
            updateScrollButtonsVisibility();
            self.lazyLoadVisibleThumbs();
          }
        }, false);
      }

      if (btnUp) {
        btnUp.addEventListener('click', function (e) {
          e.stopPropagation();
          var el = getActiveScrollable();
          if (el) {
            el.scrollTop -= 480;
            updateScrollButtonsVisibility();
            self.lazyLoadVisibleThumbs();
          }
        }, false);
      }

      if (viewport) viewport.addEventListener('scroll', updateScrollButtonsVisibility, false);
      if (this.searchContainer) this.searchContainer.addEventListener('scroll', updateScrollButtonsVisibility, false);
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

      var scrollLazyTimer = null;
      var onScrollLazy = function () {
        clearTimeout(scrollLazyTimer);
        scrollLazyTimer = setTimeout(function () {
          self.lazyLoadVisibleThumbs();
        }, 120);
      };

      viewport.addEventListener('scroll', onScrollLazy, false);
      if (this.searchContainer) this.searchContainer.addEventListener('scroll', onScrollLazy, false);

      viewport.addEventListener('wheel', function (e) {
        var target = getActiveScrollable();
        if (target) {
          target.scrollTop += (e.deltaY > 0 ? 180 : -180);
        }
      }, false);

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

      viewport.addEventListener('mousemove', function (e) {
        if (!isMouseDown) return;
        var target = getActiveScrollable();
        if (target) {
          var delta = e.clientY - startY;
          if (Math.abs(delta) > 6) {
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
      if (elem && window.SpatialNav && window.SpatialNav.hasClass(elem, 'sidebar-item')) {
        this.expandSidebar();
      } else if (this.sidebarExpanded) {
        this.collapseSidebar();
      }
    },

    expandSidebar: function () {
      if (!this.sidebar) return;
      if (window.SpatialNav) window.SpatialNav.addClass(this.sidebar, 'tv-sidebar-expanded');
      this.sidebarExpanded = true;
      var backdrop = document.getElementById('sidebar-backdrop');
      if (backdrop && window.innerWidth <= 768 && window.SpatialNav) {
        window.SpatialNav.addClass(backdrop, 'active');
      }
    },

    collapseSidebar: function () {
      if (!this.sidebar) return;
      if (window.SpatialNav) window.SpatialNav.removeClass(this.sidebar, 'tv-sidebar-expanded');
      this.sidebarExpanded = false;
      var backdrop = document.getElementById('sidebar-backdrop');
      if (backdrop && window.SpatialNav) {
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
          if (self.sidebarExpanded) self.collapseSidebar();
          else self.expandSidebar();
        }, false);
      }

      var mobileFilterBtn = document.getElementById('btn-mobile-filters');
      if (mobileFilterBtn) {
        mobileFilterBtn.addEventListener('click', function () {
          if (self.sidebarExpanded) self.collapseSidebar();
          else self.expandSidebar();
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
        if (window.innerWidth > 768) self.expandSidebar();
      }, false);

      this.sidebar.addEventListener('mouseleave', function () {
        if (window.innerWidth > 768 && window.SpatialNav) {
          var cur = window.SpatialNav.currentFocused;
          if (!cur || !self.sidebar.contains(cur)) {
            self.collapseSidebar();
          }
        }
      }, false);
    },

    applyMovieFilter: function (filter, activeBtn) {
      this.currentMovieFilter = filter || 'all';
      if (window.innerWidth <= 768) this.collapseSidebar();

      var items = this.sidebar.querySelectorAll('.sidebar-item[data-filter]');
      for (var i = 0; i < items.length; i++) {
        if (window.SpatialNav) window.SpatialNav.removeClass(items[i], 'active-filter');
      }
      if (activeBtn && window.SpatialNav) {
        window.SpatialNav.addClass(activeBtn, 'active-filter');
      }

      if (this.currentCategory !== 'movies') {
        var tabs = document.querySelectorAll('.nav-tab');
        for (var j = 0; j < tabs.length; j++) {
          if (tabs[j].getAttribute('data-category') === 'movies') {
            if (window.SpatialNav) window.SpatialNav.addClass(tabs[j], 'active-tab');
          } else {
            if (window.SpatialNav) window.SpatialNav.removeClass(tabs[j], 'active-tab');
          }
        }
        this.loadCategory('movies');
        return;
      }

      if (this.cachedMovieRows) {
        this.renderMovieRows(this.cachedMovieRows, this.currentMovieFilter);
      }

      this.collapseSidebar();

      var firstCard = this.sectionsWrapper.querySelector('.tv-card.focusable');
      if (firstCard && window.SpatialNav) {
        window.SpatialNav.focusElement(firstCard);
      }
    },

    // =========================================================================
    // TRÁILER EN DETALLE
    // =========================================================================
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
      var muteBtn = document.getElementById('btn-detail-trailer-mute');
      if (!container) return;

      var oldIframe = document.getElementById('detail-trailer-iframe');
      if (oldIframe && oldIframe.parentNode) {
        oldIframe.parentNode.removeChild(oldIframe);
      }

      this.currentTrailerKey = key;
      var muteVal = this.trailerMuted ? 1 : 0;
      if (muteBtn) {
        muteBtn.innerHTML = this.trailerMuted ? '&#128263;' : '&#128266;';
        muteBtn.title = this.trailerMuted ? 'Activar sonido' : 'Silenciar sonido';
      }

      var embedUrl = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(key) +
                     '?autoplay=1&mute=' + muteVal +
                     '&controls=1&modestbranding=1&rel=0';

      var iframe = document.createElement('iframe');
      iframe.id = 'detail-trailer-iframe';
      iframe.className = 'detail-trailer-iframe';
      iframe.setAttribute('frameborder', '0');
      iframe.setAttribute('allow', 'autoplay; encrypted-media');
      iframe.src = embedUrl;

      container.insertBefore(iframe, container.firstChild);
      container.style.display = 'block';
    },

    stopDetailTrailer: function () {
      this.currentTrailerKey = null;
      var container = document.getElementById('detail-trailer-container');
      if (container) {
        container.style.display = 'none';
      }
      var iframe = document.getElementById('detail-trailer-iframe');
      if (iframe) {
        try {
          iframe.src = 'about:blank';
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        } catch (eIf) { }
      }
      var trailerBtn = document.getElementById('btn-toggle-trailer');
      if (trailerBtn) {
        trailerBtn.innerHTML = '&#127916; VER TRÁILER';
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
      if (muteBtn) muteBtn.innerHTML = '&#128266;';
      if (this.currentTrailerKey) {
        this.playDetailTrailerIframe(this.currentTrailerKey);
      }
    },

    // =========================================================================
    // FAVORITOS Y PROGRESO
    // =========================================================================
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
      } catch (e) { }
      this.updateFavoritesBadge();
      return isFavNow;
    },

    updateFavoritesBadge: function () {
      var badge = document.getElementById('favorites-badge');
      if (badge) badge.innerText = this.getFavorites().length;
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

          var isLiveChannel = (item.kind === 'canal') ||
                              (item.provider === 'pluto') ||
                              (item.provider === 'channels') ||
                              (item.provider === 'iptv') ||
                              (item.isLive === true) ||
                              (!item.duration || item.duration < 300) ||
                              (!item.slug && item.type === 'hls');

          if (isLiveChannel) {
            changed = true;
          } else {
            cleaned[k] = item;
          }
        }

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
                if (window.SpatialNav) window.SpatialNav.removeClass(tabs[j], 'active-tab');
              }
            }
            if (window.SpatialNav) window.SpatialNav.addClass(tab, 'active-tab');
            var cat = tab.getAttribute('data-category');
            if (cat) self.loadCategory(cat);
          }, false);
        })(tabs[i]);
      }
    },

    refreshLiveCatalog: function () {
      var self = this;
      var refreshBtn = document.getElementById('btn-refresh-catalog');
      if (refreshBtn) refreshBtn.innerHTML = 'Actualizando...';
      if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
        window.TVPlayer.showToast('Actualizando estrenos y cartelera en vivo...');
      }

      this.cachedMovieRows = null;
      var refreshApi = '/api/movies?action=catalog&refresh=1&_t=' + Date.now();
      this.fetchJson(refreshApi, function (err, data) {
        if (refreshBtn) refreshBtn.innerHTML = 'Actualizar';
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

      if (category === 'search') {
        this.sectionsWrapper.style.display = 'none';
        this.searchContainer.style.display = 'block';
        this.mountVirtualKeyboard();
        this.setupSearchEvents();

        var searchInput = document.getElementById('search-input');
        if (searchInput && window.SpatialNav) {
          window.SpatialNav.focusElement(searchInput);
        }
        return;
      }

      this.searchContainer.style.display = 'none';
      this.unmountVirtualKeyboard();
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
        var fetchMoviesCatalog = function (attempt) {
          self.fetchJson('/api/movies?action=catalog', function (err, data) {
            if (err || !data || !data.rows) {
              if (attempt < 1) {
                setTimeout(function () { fetchMoviesCatalog(attempt + 1); }, 900);
                return;
              }
              self.renderError('No se pudo conectar con el catálogo de Películas y Series.');
              return;
            }
            self.cachedMovieRows = data.rows;
            if (self.currentCategory === 'movies') {
              self.renderMovieRows(data.rows, self.currentMovieFilter);
            }
          });
        };
        fetchMoviesCatalog(0);
      }
    },

    // =========================================================================
    // TECLADO VIRTUAL BAJO DEMANDA (#tv-virtual-keyboard vacío en index.html)
    // =========================================================================
    mountVirtualKeyboard: function () {
      var kb = document.getElementById('tv-virtual-keyboard');
      if (!kb || kb.innerHTML.trim() !== '') return;

      var rows = [
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
        ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
        ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
      ];

      var html = '';
      for (var r = 0; r < rows.length; r++) {
        html += '<div class="tv-kb-row" style="display:flex; gap:6px; justify-content:center; margin-bottom:6px; flex-wrap:wrap;">';
        for (var c = 0; c < rows[r].length; c++) {
          var ch = rows[r][c];
          html += '<button class="tv-key focusable" tabindex="0" data-key="' + ch + '">' + ch + '</button>';
        }
        html += '</div>';
      }
      html += '<div class="tv-kb-row" style="display:flex; gap:8px; justify-content:center; margin-top:6px;">';
      html += '  <button class="tv-key tv-key-wide focusable" tabindex="0" data-action="space" style="min-width:160px;">ESPACIO</button>';
      html += '  <button class="tv-key tv-key-wide focusable" tabindex="0" data-action="backspace" style="min-width:110px;">BORRAR</button>';
      html += '  <button class="tv-key tv-key-wide focusable" tabindex="0" data-action="clear" style="min-width:110px;">LIMPIAR</button>';
      html += '</div>';

      kb.innerHTML = html;
      this.bindVirtualKeyboardKeys();
    },

    unmountVirtualKeyboard: function () {
      var kb = document.getElementById('tv-virtual-keyboard');
      if (kb) kb.innerHTML = '';
    },

    bindVirtualKeyboardKeys: function () {
      var input = document.getElementById('search-input');
      var keys = document.querySelectorAll('#tv-virtual-keyboard .tv-key');
      for (var k = 0; k < keys.length; k++) {
        (function (keyBtn) {
          if (keyBtn.getAttribute('data-bound') === 'true') return;
          keyBtn.setAttribute('data-bound', 'true');
          keyBtn.addEventListener('click', function () {
            if (!input) return;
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

    setupSearchEvents: function () {
      if (this.searchEventsBound) return;
      this.searchEventsBound = true;

      var self = this;
      var input = document.getElementById('search-input');
      var submitBtn = document.getElementById('btn-search-submit');
      var chips = document.querySelectorAll('.search-chip');

      function doSearch() {
        var query = input ? input.value : '';
        if (query && query.trim().length > 0) {
          self.performSearch(query.trim());
        }
      }

      if (submitBtn) submitBtn.addEventListener('click', doSearch, false);

      if (input) {
        input.removeAttribute('readonly');
        input.addEventListener('keydown', function (e) {
          if (e.keyCode === 13) {
            doSearch();
            e.preventDefault();
          }
        }, false);
      }

      for (var i = 0; i < chips.length; i++) {
        (function (chip) {
          chip.addEventListener('click', function () {
            var q = chip.getAttribute('data-query');
            if (input) input.value = q;
            self.performSearch(q);
          }, false);
        })(chips[i]);
      }

      this.bindVirtualKeyboardKeys();
    },

    applyKidsModeUI: function () {
      var pill = document.getElementById('kids-mode-pill');
      if (pill) {
        pill.style.display = this.kidsMode ? 'inline-flex' : 'none';
      }
      var terrorBtn = document.querySelector('.sidebar-item[data-filter="genre-terror"]');
      if (terrorBtn) {
        terrorBtn.style.display = this.kidsMode ? 'none' : '';
      }
      var clasicosBtn = document.querySelector('.sidebar-item[data-filter="genre-clasicos"]');
      if (clasicosBtn) {
        clasicosBtn.style.display = this.kidsMode ? 'none' : '';
      }
      if (this.kidsMode && (this.currentMovieFilter === 'genre-terror' || this.currentMovieFilter === 'genre-clasicos')) {
        this.currentMovieFilter = 'all';
      }
    },

    isKidsSafeChannel: function (catTitle, chName) {
      var text = ((catTitle || '') + ' ' + (chName || '')).toLowerCase();
      if (/(terror|horror|crimen|noticias|noticiero|deporte|adult|xxx|\+18|novela|cine de terror)/i.test(text)) {
        return false;
      }
      return /(infantil|kids|niños|disney|nick|cartoon|anime|boing|clan|discovery kids|natgeo|animal|animaci|dibujos|junior|toons|familia|música|educa|pluto tv cine)/i.test(text);
    },

    isKidsSafeItem: function (item, rowTitle) {
      if (!item) return false;
      var prov = (item.provider || '').toLowerCase();
      var fullText = ((item.title || '') + ' ' + (item.overview || '') + ' ' + (item.slug || '') + ' ' + (rowTitle || '')).toLowerCase();

      if (/(terror|horror|gore|sangre|asesin|crimen|masacre|demonio|exorcista|poseíd|muerte|cadáver|erótic|sexo|xxx|\+18|adult|conjuro|annabelle|anabelle|chucky|scream|halloween|zombi|narco|sicario|droga|violación|thriller|suspenso|slasher|ecchi|hentai|1xbet|epicbet)/i.test(fullText)) {
        return false;
      }

      if (prov === 'ponylatino' || prov === 'youtube') return true;

      if (/(familia y para todos|my little pony|series oficiales|anime completo)/i.test((rowTitle || '').toLowerCase())) {
        return true;
      }

      if (item.kind === 'anime') return true;

      return /(pony|espías|espias|hora de aventura|pokemon|pokémon|gumball|bob esponja|disney|pixar|dreamworks|sonic|mario|minion|shrek|toy story|frozen|encanto|moana|coco|spider|batman|avengers|lego|naruto|dragon ball|one piece|doraemon|ben 10|scooby|tom y jerry|looney|garfield|miraculous|paw patrol|peppa|bluey|cartoon|caricatura|animad|infantil|juvenil|familia|magia|princesa|aventuras)/i.test(fullText);
    },

    performSearch: function (query) {
      var self = this;
      var qClean = String(query || '').trim();
      var qUpper = qClean.toUpperCase();

      if (qUpper === 'KIDS' || qUpper === '0000' || qUpper === 'NIÑOS' || qUpper === 'NINOS') {
        this.kidsMode = true;
        try { localStorage.setItem('tv_kids_mode', '1'); } catch (eK) { }
        this.applyKidsModeUI();
        var sInput1 = document.getElementById('search-input');
        if (sInput1) sInput1.value = '';
        if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
          window.TVPlayer.showToast('Modo Infantil y Juvenil activado');
        }
        var rw1 = document.getElementById('search-results-wrapper');
        if (rw1) {
          rw1.innerHTML = '<div style="padding: 30px; font-size: 22px; color: #009d71; font-weight: 700;">Modo Infantil y Juvenil activado. Solo se mostrarán caricaturas y contenido apto para niños y jóvenes. (Para salir, escribe <strong>SALIR</strong> en el buscador).</div>';
        }
        return;
      }

      if (qUpper === 'SALIR' || qUpper === 'ADULTOS' || qUpper === '1234') {
        this.kidsMode = false;
        try { localStorage.removeItem('tv_kids_mode'); } catch (eK2) { }
        this.applyKidsModeUI();
        var sInput2 = document.getElementById('search-input');
        if (sInput2) sInput2.value = '';
        if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
          window.TVPlayer.showToast('Modo Infantil desactivado. Catálogo completo activo.');
        }
        var rw2 = document.getElementById('search-results-wrapper');
        if (rw2) {
          rw2.innerHTML = '<div style="padding: 30px; font-size: 22px; color: #009d71; font-weight: 700;">Modo Infantil desactivado. Catálogo completo restaurado.</div>';
        }
        return;
      }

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
            if (self.kidsMode && !self.isKidsSafeChannel(cat.category, ch.name)) continue;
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
        if (self.kidsMode) {
          movieItems = movieItems.filter(function (it) {
            return self.isKidsSafeItem(it, '');
          });
        }
        var channelItems = searchChannels(query);

        if (movieItems.length === 0 && channelItems.length === 0) {
          resultsWrapper.innerHTML = '<div style="padding: 30px; font-size: 22px; color: #ff5555;">No se encontraron resultados para "' + self.escapeHtml(query) + '". Prueba con otra palabra clave.</div>';
          return;
        }

        var maxMovies = Math.min(movieItems.length, 24);
        var totalFound = maxMovies + channelItems.length;
        var html = '<div class="row-title" style="margin-bottom: 20px;">' + totalFound + ' Resultados encontrados:</div>';
        html += '<div class="search-results-grid">';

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
          html += '      <div class="card-thumb" data-bg="' + self.escapeHtml(self.optimizePosterUrl(ch.thumb)) + '">';
          html += '        <span class="' + chBadgeClass + '">' + chBadge + '</span>';
          html += '      </div>';
          html += '      <div class="card-info">';
          html += '        <div class="card-title">' + self.escapeHtml(ch.title) + '</div>';
          html += '        <div class="card-subtitle">' + self.escapeHtml(ch.subtitle || '') + '</div>';
          html += '      </div>';
          html += '    </div>';
        }

        for (var i = 0; i < maxMovies; i++) {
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
          html += '      <div class="card-thumb" data-bg="' + self.escapeHtml(self.optimizePosterUrl(item.poster)) + '">';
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

        var firstResult = resultsWrapper.querySelector('.tv-card.focusable');
        if (firstResult && window.SpatialNav) {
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
        var catItems = cat.items || [];
        if (this.kidsMode) {
          catItems = catItems.filter(function (chItem) {
            return this.isKidsSafeChannel(cat.category, chItem.name);
          }, this);
        }
        if (catItems.length === 0) continue;
        html += '<div class="content-row">';
        html += '  <div class="row-header">';
        html += '    <div class="row-title">' + this.escapeHtml(cat.category) + '</div>';
        html += '    <div class="carousel-nav-arrows">';
        html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0" title="Desplazar a la izquierda">&#9668;</button>';
        html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0" title="Desplazar a la derecha">&#9658;</button>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="row-carousel">';

        var maxChannels = Math.min(catItems.length, 20);
        for (var i = 0; i < maxChannels; i++) {
          var item = catItems[i];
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
          html += '      <div class="card-thumb" data-bg="' + this.escapeHtml(this.optimizePosterUrl(item.thumb)) + '">';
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

      if (filter === 'anime') return t.indexOf('anime') !== -1 || t.indexOf('tyanime') !== -1;
      if (filter === 'series') return t.indexOf('serie') !== -1 || t.indexOf('telenovela') !== -1 || t.indexOf('wwe') !== -1 || t.indexOf('dorama') !== -1;
      if (filter === 'movies') return t.indexOf('anime') === -1 && t.indexOf('tyanime') === -1 && t.indexOf('serie') === -1 && t.indexOf('telenovela') === -1 && t.indexOf('wwe') === -1;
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
            scored.push({ score: score * 10 + numRating, item: item });
          }
        }
      }

      scored.sort(function (a, b) { return b.score - a.score; });

      var result = [];
      for (var k = 0; k < Math.min(scored.length, 15); k++) {
        result.push(scored[k].item);
      }
      return result;
    },

    // =========================================================================
    // MODAL ONBOARDING (Se monta en #tv-onboarding-modal vacío y se desmonta)
    // =========================================================================
    showOnboardingModal: function () {
      var self = this;
      if (!this.onboardingModal) {
        this.onboardingModal = document.getElementById('tv-onboarding-modal');
      }
      if (!this.onboardingModal) return;

      this.onboardingModal.innerHTML =
        '<div class="onboarding-panel">' +
          '<div class="onboarding-header">' +
            '<div>' +
              '<h2 class="onboarding-title">Personaliza tu Smart TV Hub</h2>' +
              '<p class="onboarding-subtitle">Elige al menos <strong>3 títulos que te gusten</strong> para armar tus recomendaciones.</p>' +
            '</div>' +
            '<div id="onboarding-counter" class="onboarding-counter">0 de 3 seleccionados</div>' +
          '</div>' +
          '<div id="onboarding-grid" class="onboarding-grid"></div>' +
          '<div class="onboarding-footer">' +
            '<button id="btn-onboarding-skip" class="btn-tv focusable" tabindex="0">OMITIR POR AHORA</button>' +
            '<button id="btn-onboarding-continue" class="btn-tv btn-tv-primary focusable disabled" tabindex="0">CONTINUAR (0/3)</button>' +
          '</div>' +
        '</div>';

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
          if (window.SpatialNav) {
            if (count >= 3) window.SpatialNav.addClass(counterEl, 'ready');
            else window.SpatialNav.removeClass(counterEl, 'ready');
          }
        }
        if (btnContinue) {
          btnContinue.innerText = count >= 3 ? 'CONTINUAR AHORA (' + count + ')' : 'CONTINUAR (' + count + '/3)';
          if (window.SpatialNav) {
            if (count >= 3) window.SpatialNav.removeClass(btnContinue, 'disabled');
            else window.SpatialNav.addClass(btnContinue, 'disabled');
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
        html += '     style="background-image: url(\'' + self.escapeHtml(self.optimizePosterUrl(item.poster)) + '\');">';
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
            if (window.SpatialNav) window.SpatialNav.focusElement(card);
          }, false);

          card.addEventListener('click', function () {
            var slug = card.getAttribute('data-slug');
            if (selectedMap[slug]) {
              delete selectedMap[slug];
              if (window.SpatialNav) window.SpatialNav.removeClass(card, 'is-selected');
            } else {
              selectedMap[slug] = true;
              if (window.SpatialNav) window.SpatialNav.addClass(card, 'is-selected');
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
        } catch (e) { }

        self.closeOnboardingModal();

        if (self.currentCategory === 'movies' && self.cachedMovieRows) {
          self.renderMovieRows(self.cachedMovieRows, self.currentMovieFilter);
        } else {
          var tabs = document.querySelectorAll('.nav-tab');
          for (var t = 0; t < tabs.length; t++) {
            if (tabs[t].getAttribute('data-category') === 'movies') {
              if (window.SpatialNav) window.SpatialNav.addClass(tabs[t], 'active-tab');
            } else {
              if (window.SpatialNav) window.SpatialNav.removeClass(tabs[t], 'active-tab');
            }
          }
          self.loadCategory('movies');
        }
      };

      btnSkip.onclick = function () {
        try {
          localStorage.setItem('tv_onboarding_done', 'true');
        } catch (e) { }
        self.closeOnboardingModal();
      };

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'none';
      this.onboardingModal.style.display = 'flex';

      var firstCard = grid.querySelector('.onboarding-card');
      if (firstCard && window.SpatialNav) {
        window.SpatialNav.focusElement(firstCard);
      }
    },

    closeOnboardingModal: function () {
      if (this.onboardingModal) {
        this.onboardingModal.style.display = 'none';
        this.onboardingModal.innerHTML = ''; // Liberar RAM
      }
      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'flex';
      var firstTab = document.querySelector('.nav-tab.active-tab') || document.querySelector('.nav-tab');
      if (firstTab && window.SpatialNav) {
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
          if (this.kidsMode && !this.isKidsSafeItem(it, rows[r].title)) continue;
          var key = (it.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          if (key && !seen[key]) {
            seen[key] = true;
            pool.push(it);
          }
        }
      }
      for (var j = pool.length - 1; j > 0; j--) {
        var k = Math.floor(Math.random() * (j + 1));
        var tmp = pool[j];
        pool[j] = pool[k];
        pool[k] = tmp;
      }
      return pool.slice(0, limit || 16);
    },

    renderMovieRows: function (rows, filter) {
      filter = filter || this.currentMovieFilter || 'all';
      var html = '';
      var matchingCount = 0;

      if (filter === 'favorites') {
        var favItems = this.getFavorites();
        if (this.kidsMode) {
          favItems = favItems.filter(function (fi) { return this.isKidsSafeItem(fi, ''); }, this);
        }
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
            html += '      <div class="card-thumb" data-bg="' + this.escapeHtml(this.optimizePosterUrl(fItem.poster)) + '">';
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

      if (filter === 'all') {
        var userPrefs = this.getUserPreferences();
        if (userPrefs && userPrefs.genres && userPrefs.genres.length > 0) {
          var recItems = this.getPersonalizedRecommendations(rows, userPrefs);
          if (this.kidsMode) {
            recItems = recItems.filter(function (ri) { return this.isKidsSafeItem(ri, ''); }, this);
          }
          if (recItems.length > 0) {
            html += '<div class="content-row recommended-for-you-row">';
            html += '  <div class="row-header">';
            html += '    <div class="row-title" style="color: #009d71;">★ Recomendado para ti (según tus gustos)</div>';
            html += '    <div class="carousel-nav-arrows">';
            html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0">&#9668;</button>';
            html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0">&#9658;</button>';
            html += '    </div>';
            html += '  </div>';
            html += '  <div class="row-carousel">';
            for (var rec = 0; rec < recItems.length; rec++) {
              var rItem = recItems[rec];
              var qInfoR = rItem.qualityInfo || { isCam: false, badge: 'HD 1080p' };
              var bClassR = qInfoR.isCam ? 'badge-cam' : 'badge-hd';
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
              html += '      <div class="card-thumb" data-bg="' + this.escapeHtml(this.optimizePosterUrl(rItem.poster)) + '">';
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

      if (filter === 'all') {
        var progressMap = this.getWatchProgressMap();
        var continueKeys = Object.keys(progressMap);
        if (this.kidsMode) {
          continueKeys = continueKeys.filter(function (ck) {
            return this.isKidsSafeItem(progressMap[ck], '');
          }, this);
        }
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
            var posterImg = cItem.poster || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=240&q=70';
            html += '    <div class="tv-card tv-card-poster focusable tv-card-continue" tabindex="0" ';
            html += '         data-title="' + this.escapeHtml(cItem.title) + '" ';
            html += '         data-meta="VISTO ' + pct + '% • Reanudar en ' + this.formatTime(cItem.time) + '" ';
            html += '         data-overview="Pulsa OK para reanudar desde el minuto ' + this.formatTime(cItem.time) + '." ';
            html += '         data-slug="' + this.escapeHtml(cItem.slug || '') + '" ';
            html += '         data-kind="' + this.escapeHtml(cItem.kind || 'movie') + '" ';
            html += '         data-provider="' + this.escapeHtml(cItem.provider || 'pelispedia') + '" ';
            html += '         data-url="' + this.escapeHtml(cItem.url || '') + '" ';
            html += '         data-player-url="' + this.escapeHtml(cItem.playerUrl || '') + '" ';
            html += '         data-resume-time="' + (cItem.time || 0) + '" ';
            html += '         data-is-continue="true" ';
            html += '         data-type="pelispedia">';
            html += '      <div class="card-thumb" data-bg="' + this.escapeHtml(this.optimizePosterUrl(posterImg)) + '">';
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

      if (filter === 'all') {
        var varietyItems = this.buildVarietyRow(rows, 16);
        if (varietyItems.length > 0) {
          matchingCount++;
          html += '<div class="content-row variety-discovery-row">';
          html += '  <div class="row-header">';
          html += '    <div class="row-title">Descubrir Algo Nuevo (Variedad)</div>';
          html += '    <div class="carousel-nav-arrows">';
          html += '      <button id="btn-shuffle-variety" class="carousel-nav-btn focusable" tabindex="0" style="width: auto; padding: 0 14px; font-size: 13px; font-weight: 700;">Mezclar</button>';
          html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0">&#9668;</button>';
          html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0">&#9658;</button>';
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
            html += '      <div class="card-thumb" data-bg="' + this.escapeHtml(this.optimizePosterUrl(vItem.poster)) + '">';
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

      var seenTopCards = {};

      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        if (!row.items || row.items.length === 0) continue;
        if (!this.isRowMatchingFilter(row.title, filter)) continue;

        var rowItemsSource = row.items;
        if (this.kidsMode) {
          rowItemsSource = row.items.filter(function (it) {
            return this.isKidsSafeItem(it, row.title);
          }, this);
          if (rowItemsSource.length === 0) continue;
        }

        var orderedItems = rowItemsSource;
        if (r > 0) {
          var freshHead = [];
          var seenTail = [];
          for (var oi = 0; oi < rowItemsSource.length; oi++) {
            var oItem = rowItemsSource[oi];
            var oKey = (oItem.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (oKey && seenTopCards[oKey]) seenTail.push(oItem);
            else freshHead.push(oItem);
          }
          orderedItems = freshHead.concat(seenTail);
        }

        for (var sk = 0; sk < Math.min(8, orderedItems.length); sk++) {
          var sKey = (orderedItems[sk].title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          if (sKey) seenTopCards[sKey] = true;
        }

        matchingCount++;
        html += '<div class="content-row">';
        html += '  <div class="row-header">';
        html += '    <div class="row-title">' + this.escapeHtml(row.title) + '</div>';
        html += '    <div class="carousel-nav-arrows">';
        html += '      <button class="carousel-nav-btn btn-arrow-prev focusable" tabindex="0">&#9668;</button>';
        html += '      <button class="carousel-nav-btn btn-arrow-next focusable" tabindex="0">&#9658;</button>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="row-carousel">';

        var maxRowItems = Math.min(orderedItems.length, 16);
        for (var i = 0; i < maxRowItems; i++) {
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
          html += '      <div class="card-thumb" data-bg="' + this.escapeHtml(this.optimizePosterUrl(item.poster)) + '">';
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
          card.addEventListener('mouseenter', function () {
            if (window.SpatialNav) window.SpatialNav.focusElement(card);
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

              if (playerUrl) return resumeWithPlayerUrl(playerUrl);

              if (kind === 'movie') {
                var detailApiM = '/api/movies?action=detail&kind=movie&slug=' + encodeURIComponent(slug) + '&provider=' + encodeURIComponent(provider) + (title ? '&title=' + encodeURIComponent(title) : '');
                self.fetchJson(detailApiM, function (errD, dRes) {
                  if (!errD && dRes && dRes.player_url) return resumeWithPlayerUrl(dRes.player_url);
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
                        if (targetEp && targetEp.player_url) return resumeWithPlayerUrl(targetEp.player_url);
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
                carousel.scrollLeft -= 600;
              }, false);
            }
            if (nextBtn) {
              nextBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                carousel.scrollLeft += 600;
              }, false);
            }
          }
        })(rows[r]);
      }

      this.enableCarouselDrag();
      this.lazyLoadVisibleThumbs();

      if (window.SpatialNav && !window.SpatialNav.currentFocused) {
        var firstCard = document.querySelector('.tv-card.focusable');
        if (firstCard) window.SpatialNav.focusElement(firstCard);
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

          carousel.addEventListener('mouseleave', function () { isDown = false; }, false);
          carousel.addEventListener('mouseup', function () { isDown = false; }, false);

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

    // =========================================================================
    // MODAL DE DETALLE (Monta el DOM en #tv-detail-modal vacío y lo libera)
    // =========================================================================
    mountDetailModalDOM: function () {
      if (!this.detailModal) {
        this.detailModal = document.getElementById('tv-detail-modal');
      }
      if (!this.detailModal) return false;

      this.detailModal.innerHTML =
        '<div id="detail-modal-layout" class="detail-modal-layout">' +
          '<button id="btn-detail-corner-close" class="btn-tv focusable" tabindex="0" style="position:fixed; top:16px; right:20px; z-index:550; padding:10px 18px; font-weight:800;">&#10005; CERRAR</button>' +
          '<div id="detail-poster" class="detail-poster"></div>' +
          '<div id="detail-info" class="detail-info">' +
            '<div class="detail-meta-row" style="font-size:15px; color:#009d71; font-weight:700; margin-bottom:8px;">' +
              '<span id="detail-kind"></span> &bull; <span id="detail-year"></span>' +
            '</div>' +
            '<h2 id="detail-title" class="detail-title" style="margin:0 0 12px 0; font-size:32px; color:#ffffff;"></h2>' +
            '<div id="detail-quality-alert" style="display:none; margin-bottom:14px;"></div>' +
            '<p id="detail-overview" class="detail-overview" style="font-size:18px; line-height:1.5; color:#cfd6e4; margin:0 0 22px 0;"></p>' +
            '<div id="detail-actions" class="detail-actions" style="display:flex; gap:12px; flex-wrap:wrap;"></div>' +
            '<div id="detail-trailer-container" class="detail-trailer-container" style="display:none; margin-top:20px; position:relative;">' +
              '<button id="btn-detail-trailer-mute" class="btn-tv focusable" tabindex="0" style="position:absolute; top:10px; right:10px; z-index:10;">' + this.svgIcon('mute') + '</button>' +
            '</div>' +
            '<div id="detail-episodes-section" class="detail-episodes-section" style="display:none; margin-top:26px;">' +
              '<div id="seasons-row" class="seasons-row" style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px;"></div>' +
              '<div id="episodes-carousel" class="episodes-carousel" style="display:flex; gap:14px; overflow-x:auto; padding-bottom:10px;"></div>' +
            '</div>' +
          '</div>' +
        '</div>';

      return true;
    },

    openDetailModal: function (kind, slug, provider, itemTitle) {
      var self = this;
      this.stopDetailTrailer();
      provider = provider || 'pelispedia';

      if (!this.mountDetailModalDOM()) return;

      this.detailModal.style.display = 'block';
      this.detailModal.scrollTop = 0;

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'none';

      var cornerCloseBtn = document.getElementById('btn-detail-corner-close');
      if (cornerCloseBtn) {
        cornerCloseBtn.onclick = function () {
          self.closeDetailModal();
        };
      }

      document.getElementById('detail-kind').innerText = (kind || 'PELÍCULA').toUpperCase();
      document.getElementById('detail-year').innerText = provider.toUpperCase();
      document.getElementById('detail-title').innerText = itemTitle || 'Cargando detalles...';
      document.getElementById('detail-overview').innerText = 'Conectando con el servidor y obteniendo enlaces...';
      document.getElementById('detail-actions').innerHTML = '<button id="btn-loading-close" class="btn-tv focusable" tabindex="0">VOLVER</button>';
      document.getElementById('detail-episodes-section').style.display = 'none';

      var loadingClose = document.getElementById('btn-loading-close');
      if (loadingClose) {
        loadingClose.onclick = function () { self.closeDetailModal(); };
        if (window.SpatialNav) window.SpatialNav.focusElement(loadingClose);
      }

      var detailApi = '/api/movies?action=detail&kind=' + encodeURIComponent(kind || 'movie') +
                      '&slug=' + encodeURIComponent(slug || '') +
                      '&provider=' + encodeURIComponent(provider) +
                      (itemTitle ? '&title=' + encodeURIComponent(itemTitle) : '');

      this.fetchJson(detailApi, function (err, data) {
        if (!self.detailModal || self.detailModal.style.display === 'none') return;

        if (err || !data || data.status !== 'ok') {
          var tEl = document.getElementById('detail-title');
          var oEl = document.getElementById('detail-overview');
          var aEl = document.getElementById('detail-actions');
          if (tEl) tEl.innerText = itemTitle || 'Detalles no disponibles';
          if (oEl) oEl.innerText = 'No se pudo obtener la información de este título con el proveedor actual. Intenta con otro título o vuelve más tarde.';
          if (aEl) aEl.innerHTML = '<button id="btn-close-modal-err" class="btn-tv btn-tv-primary focusable" tabindex="0">VOLVER</button>';
          var errCloseBtn = document.getElementById('btn-close-modal-err');
          if (errCloseBtn) {
            errCloseBtn.addEventListener('click', function () { self.closeDetailModal(); }, false);
            if (window.SpatialNav) window.SpatialNav.focusElement(errCloseBtn);
          }
          return;
        }

        data.slug = data.slug || slug;
        self.currentSerieDetail = data;

        self.stopDetailTrailer();
        self.currentDetailTrailerData = { title: data.title, slug: data.slug, directKey: data.trailer };

        document.getElementById('detail-title').innerText = data.title || itemTitle || '';
        document.getElementById('detail-overview').innerText = data.overview || 'Sin sinopsis disponible.';
        document.getElementById('detail-year').innerText = data.year || '2026';
        document.getElementById('detail-kind').innerText = (data.kind || kind || 'MOVIE').toUpperCase() + ' (' + (data.provider || 'PelisPedia').toUpperCase() + ')';

        var qualityAlert = document.getElementById('detail-quality-alert');
        if (qualityAlert) {
          if (data.qualityInfo) {
            qualityAlert.style.display = 'block';
            qualityAlert.className = data.qualityInfo.isCam ? 'detail-quality-banner detail-quality-cam' : 'detail-quality-banner detail-quality-hd';
            qualityAlert.innerHTML = '<strong>' + self.escapeHtml(data.qualityInfo.badge) + ':</strong> ' + self.escapeHtml(data.qualityInfo.notice);
          } else {
            qualityAlert.style.display = 'none';
          }
        }

        var posterEl = document.getElementById('detail-poster');
        if (posterEl && data.poster) {
          posterEl.style.backgroundImage = 'url(\'' + self.optimizePosterUrl(data.poster) + '\')';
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
        var favBtnText = isFav ? (self.svgIcon('star') + 'EN FAVORITOS') : (self.svgIcon('starOutline') + 'AGREGAR A FAVORITOS');

        var actionsHtml = '';
        if (data.kind === 'movie') {
          if (savedProgress && savedProgress.time > 15) {
            actionsHtml += '<button id="btn-resume-movie" class="btn-tv btn-tv-primary focusable" tabindex="0">► REANUDAR (' + self.formatTime(savedProgress.time) + ')</button>';
            actionsHtml += '<button id="btn-play-movie" class="btn-tv focusable" tabindex="0">DESDE EL PRINCIPIO</button>';
          } else {
            actionsHtml += '<button id="btn-play-movie" class="btn-tv btn-tv-primary focusable" tabindex="0">► REPRODUCIR PELÍCULA</button>';
          }
          actionsHtml += '<button id="btn-toggle-trailer" class="btn-tv focusable" tabindex="0">' + self.svgIcon('film') + 'VER TRÁILER</button>';
          actionsHtml += '<button id="btn-toggle-fav" class="btn-tv focusable" tabindex="0">' + favBtnText + '</button>';
          actionsHtml += '<button id="btn-detail-cast" class="btn-tv focusable" tabindex="0">' + self.svgIcon('tv') + 'ENVIAR A TV</button>';
          actionsHtml += '<button id="btn-close-modal" class="btn-tv focusable" tabindex="0">VOLVER</button>';
          document.getElementById('detail-actions').innerHTML = actionsHtml;

          var resumeBtn = document.getElementById('btn-resume-movie');
          var playBtn = document.getElementById('btn-play-movie');
          var favBtn = document.getElementById('btn-toggle-fav');
          var castBtn = document.getElementById('btn-detail-cast');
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

          if (resumeBtn) resumeBtn.addEventListener('click', function () { startMovie(savedProgress.time); }, false);
          if (playBtn) playBtn.addEventListener('click', function () { startMovie(0); }, false);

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
              favBtn.innerHTML = isNowFav ? (self.svgIcon('star') + 'EN FAVORITOS') : (self.svgIcon('starOutline') + 'AGREGAR A FAVORITOS');
            }, false);
          }

          if (closeBtn) closeBtn.addEventListener('click', function () { self.closeDetailModal(); }, false);
          if (castBtn) {
            castBtn.addEventListener('click', function () {
              self.sendCastToTv({
                kind: data.kind || kind,
                slug: data.slug || slug,
                provider: data.provider || provider,
                title: data.title || itemTitle
              });
            }, false);
          }

          bindTrailerButtons();
          if ((resumeBtn || playBtn) && window.SpatialNav) {
            window.SpatialNav.focusElement(resumeBtn || playBtn);
          }
        } else {
          // Serie o Anime
          if (savedProgress && savedProgress.time > 15) {
            actionsHtml += '<button id="btn-resume-serie" class="btn-tv btn-tv-primary focusable" tabindex="0">► REANUDAR ' + self.escapeHtml(savedProgress.title) + ' (' + self.formatTime(savedProgress.time) + ')</button>';
          }
          actionsHtml += '<button id="btn-toggle-trailer" class="btn-tv focusable" tabindex="0">' + self.svgIcon('film') + 'VER TRÁILER</button>';
          actionsHtml += '<button id="btn-toggle-fav" class="btn-tv focusable" tabindex="0">' + favBtnText + '</button>';
          actionsHtml += '<button id="btn-detail-cast" class="btn-tv focusable" tabindex="0">' + self.svgIcon('tv') + 'ENVIAR A TV</button>';
          actionsHtml += '<button id="btn-close-modal" class="btn-tv focusable" tabindex="0">VOLVER</button>';
          document.getElementById('detail-actions').innerHTML = actionsHtml;

          var castSerieBtn = document.getElementById('btn-detail-cast');
          if (castSerieBtn) {
            castSerieBtn.addEventListener('click', function () {
              self.sendCastToTv({
                kind: data.kind || kind,
                slug: data.slug || slug,
                provider: data.provider || provider,
                title: data.title || itemTitle
              });
            }, false);
          }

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
              favBtnSerie.innerHTML = isNowFav ? (self.svgIcon('star') + 'EN FAVORITOS') : (self.svgIcon('starOutline') + 'AGREGAR A FAVORITOS');
            }, false);
          }

          var closeSerieBtn = document.getElementById('btn-close-modal');
          if (closeSerieBtn) closeSerieBtn.addEventListener('click', function () { self.closeDetailModal(); }, false);

          bindTrailerButtons();
          var epSec = document.getElementById('detail-episodes-section');
          if (epSec) epSec.style.display = 'block';
          self.renderSeasonsAndEpisodes(data);
        }

        function bindTrailerButtons() {
          var trailerBtn = document.getElementById('btn-toggle-trailer');
          if (trailerBtn) {
            trailerBtn.addEventListener('click', function () {
              if (self.currentTrailerKey) {
                self.stopDetailTrailer();
                trailerBtn.innerHTML = '&#127916; VER TRÁILER';
              } else {
                trailerBtn.innerHTML = '&#9209; DETENER TRÁILER';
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
      var seasonsRow = document.getElementById('seasons-row');
      if (!seasonsRow) return;

      var hasInlineSeasons = Array.isArray(data.seasons) && data.seasons.length > 0;
      var seasonsCount = hasInlineSeasons ? data.seasons.length : (data.seasons_count || 1);

      var html = '';
      if (hasInlineSeasons) {
        for (var i = 0; i < data.seasons.length; i++) {
          var sObj = data.seasons[i];
          var sNum = sObj.season !== undefined ? sObj.season : (i + 1);
          var sLabel = sObj.label || ('Temp ' + sNum);
          html += '<button class="season-btn focusable' + (i === 0 ? ' active' : '') + '" data-season="' + sNum + '" data-sidx="' + i + '" tabindex="0">' + self.escapeHtml(sLabel) + '</button>';
        }
      } else {
        for (var s = 1; s <= seasonsCount; s++) {
          html += '<button class="season-btn focusable' + (s === 1 ? ' active' : '') + '" data-season="' + s + '" tabindex="0">Temp ' + s + '</button>';
        }
      }
      seasonsRow.innerHTML = html;

      var seasonBtns = seasonsRow.querySelectorAll('.season-btn');
      for (var b = 0; b < seasonBtns.length; b++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            for (var j = 0; j < seasonBtns.length; j++) {
              if (window.SpatialNav) window.SpatialNav.removeClass(seasonBtns[j], 'active');
            }
            if (window.SpatialNav) window.SpatialNav.addClass(btn, 'active');
            var seasonNum = btn.getAttribute('data-season');
            var sIdx = btn.getAttribute('data-sidx');
            if (hasInlineSeasons && sIdx !== null && data.seasons[sIdx] && Array.isArray(data.seasons[sIdx].episodes)) {
              self.renderEpisodesList(data.seasons[sIdx].episodes, seasonNum, data.provider);
            } else {
              self.loadEpisodes(data.id, seasonNum, data.provider);
            }
          }, false);
        })(seasonBtns[b]);
      }

      if (hasInlineSeasons && Array.isArray(data.seasons[0].episodes)) {
        self.renderEpisodesList(data.seasons[0].episodes, data.seasons[0].season || 1, data.provider);
      } else {
        self.loadEpisodes(data.id, 1, data.provider);
      }
    },

    loadEpisodes: function (itemId, seasonNum, provider) {
      var self = this;
      provider = provider || 'pelispedia';
      var epCarousel = document.getElementById('episodes-carousel');
      if (!epCarousel) return;

      epCarousel.innerHTML = '<div style="color: #9aa0a6; padding: 10px;">Cargando episodios de la temporada ' + seasonNum + '...</div>';

      var epApi = '/api/movies?action=episodes&item_id=' + encodeURIComponent(itemId) + '&season=' + encodeURIComponent(seasonNum) + '&provider=' + encodeURIComponent(provider);
      this.fetchJson(epApi, function (err, res) {
        if (err || !res || !res.episodes || res.episodes.length === 0) {
          epCarousel.innerHTML = '<div style="color: #ff5555; padding: 10px;">No se encontraron episodios disponibles.</div>';
          return;
        }
        self.renderEpisodesList(res.episodes, seasonNum, provider);
      });
    },

    renderEpisodesList: function (episodes, seasonNum, provider) {
      var self = this;
      provider = provider || 'pelispedia';
      var epCarousel = document.getElementById('episodes-carousel');
      if (!epCarousel) return;

      if (!episodes || episodes.length === 0) {
        epCarousel.innerHTML = '<div style="color: #ff5555; padding: 10px;">No se encontraron episodios disponibles.</div>';
        return;
      }

      var html = '';
      for (var i = 0; i < episodes.length; i++) {
        var ep = episodes[i];
        html += '<div class="episode-card focusable" tabindex="0" ';
        html += '     data-title="' + self.escapeHtml(ep.title) + '" ';
        html += '     data-provider="' + self.escapeHtml(provider) + '" ';
        html += '     data-player="' + self.escapeHtml(ep.player_url) + '">';
        html += '  <div class="episode-thumb" style="background-image: url(\'' + self.escapeHtml(self.optimizePosterUrl(ep.thumb)) + '\');"></div>';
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
              if (window.SpatialNav) window.SpatialNav.focusElement(epCard);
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

                  var onNextEpisode = function () {
                    if (epIndex + 1 < epCards.length) {
                      window.TVPlayer.showToast('Episodio terminado. Siguiente en 4 segundos...');
                      setTimeout(function () {
                        if (epCards[epIndex + 1]) epCards[epIndex + 1].click();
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

        if (epCards.length > 0 && window.SpatialNav) {
          window.SpatialNav.focusElement(epCards[0]);
        }
    },

    closeDetailModal: function () {
      this.stopDetailTrailer();
      if (this.detailModal) {
        this.detailModal.style.display = 'none';
        this.detailModal.innerHTML = ''; // Liberar RAM
      }
      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'flex';
      if (this.lastFocusedGridItem && window.SpatialNav) {
        window.SpatialNav.focusElement(this.lastFocusedGridItem);
      }
    },

    // =========================================================================
    // CONTROL REMOTO CELULAR VÍA MQTT (Se monta en #tv-remote-modal vacío)
    // =========================================================================
    setupRemoteModal: function () {
      var self = this;
      var btnOpenRemote = document.getElementById('btn-open-remote-modal');
      if (btnOpenRemote) {
        btnOpenRemote.addEventListener('click', function (e) {
          e.preventDefault();
          self.openRemoteModal();
        }, false);
      }
    },

    openRemoteModal: function () {
      var self = this;
      if (!this.remoteModal) {
        this.remoteModal = document.getElementById('tv-remote-modal');
      }
      if (!this.remoteModal) return;

      var pin = this.remotePin || '1234';
      var origin = window.location.origin || (window.location.protocol + '//' + window.location.host);
      var remoteUrl = origin + '/remote.html?pin=' + pin;
      var qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(remoteUrl);

      this.remoteModal.innerHTML =
        '<div class="remote-modal-card">' +
          '<button id="btn-remote-close" class="btn-tv focusable" tabindex="0" style="position:absolute; top:14px; right:14px; padding:8px 14px;">&#10005;</button>' +
          '<h2 style="margin:0 0 8px 0; color:#fff;">Control Remoto desde tu Celular</h2>' +
          '<p style="color:#9aa0a6; font-size:15px; margin:0 0 16px 0;">Escanea el código QR o ingresa el PIN en <strong>/remote.html</strong></p>' +
          '<div style="background:#fff; padding:12px; border-radius:12px; display:inline-block; margin-bottom:14px;">' +
            '<img id="remote-qr-img" src="' + qrSrc + '" alt="QR Control" style="width:180px; height:180px; display:block;">' +
          '</div>' +
          '<div style="font-size:14px; color:#9aa0a6;">PIN DE SESIÓN</div>' +
          '<div id="remote-pin-display" style="font-size:38px; font-weight:900; letter-spacing:8px; color:#009d71; margin:4px 0 12px 0;">' + pin + '</div>' +
          '<div id="remote-url-text" style="font-size:13px; color:#cfd6e4; background:#151922; padding:8px 12px; border-radius:8px; margin-bottom:14px; word-break:break-all;">' + this.escapeHtml(remoteUrl) + '</div>' +
          '<div id="remote-tv-status" style="font-size:14px; color:#9aa0a6; margin-bottom:18px;">Esperando conexión del celular...</div>' +
          '<button id="btn-remote-done" class="btn-tv btn-tv-primary focusable" tabindex="0">LISTO</button>' +
        '</div>';

      this.remoteModal.style.display = 'flex';

      var btnCloseRemote = document.getElementById('btn-remote-close');
      var btnDoneRemote = document.getElementById('btn-remote-done');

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
        if (window.SpatialNav) window.SpatialNav.focusElement(btnDoneRemote);
      }

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'none';
    },

    closeRemoteModal: function () {
      if (!this.remoteModal) return;
      this.remoteModal.style.display = 'none';
      this.remoteModal.innerHTML = ''; // Liberar RAM

      var scrollCtrls = document.getElementById('tv-page-scroll-controls');
      if (scrollCtrls) scrollCtrls.style.display = 'flex';

      var btnOpen = document.getElementById('btn-open-remote-modal');
      if (btnOpen && window.SpatialNav) {
        window.SpatialNav.focusElement(btnOpen);
      }
    },

    setupRemoteReceiver: function () {
      var self = this;
      if (!window.Paho || !window.Paho.MQTT) return;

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

      client.onConnectionLost = function () {
        var statusEl = document.getElementById('remote-tv-status');
        if (statusEl) statusEl.innerHTML = 'Reconectando receptor...';
        setTimeout(function () { self.setupRemoteReceiver(); }, 5000);
      };

      client.onMessageArrived = function (message) {
        try {
          var payload = JSON.parse(message.payloadString);
          self.handleRemoteCommand(payload);
        } catch (eMsg) { }
      };

      var topic = 'smart_tv_hub_' + this.remotePin;
      client.connect({
        useSSL: true,
        timeout: 10,
        keepAliveInterval: 30,
        cleanSession: true,
        onSuccess: function () {
          client.subscribe(topic, { qos: 0 });
          var statusEl = document.getElementById('remote-tv-status');
          if (statusEl) statusEl.innerHTML = 'Esperando conexión del celular...';
        },
        onFailure: function () {
          setTimeout(function () { self.setupRemoteReceiver(); }, 6000);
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
            statusEl.innerHTML = '<span style="color:#009d71; font-weight:800;">' + self.svgIcon('check') + '¡Control celular conectado con éxito!</span>';
          }
          if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
            window.TVPlayer.showToast('Control celular vinculado');
          }
          break;

        case 'up':
          if (isPlayerOpen && window.TVPlayer) window.TVPlayer.showOSD();
          if (window.SpatialNav) window.SpatialNav.move('up');
          break;

        case 'down':
          if (isPlayerOpen && window.TVPlayer) window.TVPlayer.showOSD();
          if (window.SpatialNav) window.SpatialNav.move('down');
          break;

        case 'left':
          if (isPlayerOpen && window.TVPlayer) window.TVPlayer.showOSD();
          if (window.SpatialNav) window.SpatialNav.move('left');
          break;

        case 'right':
          if (isPlayerOpen && window.TVPlayer) window.TVPlayer.showOSD();
          if (window.SpatialNav) window.SpatialNav.move('right');
          break;

        case 'ok':
          if (isPlayerOpen && window.TVPlayer) {
            var active = document.activeElement;
            var osd = document.getElementById('player-osd');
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
          if (isPlayerOpen && window.TVPlayer) window.TVPlayer.close();
          if (self.remoteModal && self.remoteModal.style.display !== 'none') self.closeRemoteModal();
          if (self.detailModal && self.detailModal.style.display === 'block') self.closeDetailModal();
          self.loadCategory('movies');
          break;

        case 'menu':
          if (self.sidebarExpanded) self.collapseSidebar();
          else self.expandSidebar();
          break;

        case 'playpause':
          if (window.TVPlayer) window.TVPlayer.togglePlayPause();
          break;

        case 'forward':
          if (window.TVPlayer) window.TVPlayer.forward(10);
          break;

        case 'rewind':
          if (window.TVPlayer) window.TVPlayer.rewind(10);
          break;

        case 'audio':
          if (window.TVPlayer) window.TVPlayer.cycleAudioTrack();
          break;

        case 'subs':
          if (window.TVPlayer) window.TVPlayer.cycleSubtitleTrack();
          break;

        case 'volup':
          if (window.TVPlayer) window.TVPlayer.setVolume(0.1);
          break;

        case 'voldown':
          if (window.TVPlayer) window.TVPlayer.setVolume(-0.1);
          break;

        case 'mute':
          if (window.TVPlayer) window.TVPlayer.toggleMute();
          break;

        case 'fullscreen':
          if (window.TVPlayer) window.TVPlayer.toggleFullscreen();
          break;

        case 'skip_intro':
          if (window.TVPlayer && typeof window.TVPlayer.skipIntro === 'function') window.TVPlayer.skipIntro();
          break;

        case 'cycle_quality':
          if (window.TVPlayer && typeof window.TVPlayer.cycleQuality === 'function') window.TVPlayer.cycleQuality();
          break;

        case 'switch_server':
          if (window.TVPlayer && typeof window.TVPlayer.switchBackupServer === 'function') window.TVPlayer.switchBackupServer();
          break;

        case 'next_episode':
          if (window.TVPlayer && typeof window.TVPlayer.playNextEpisode === 'function') window.TVPlayer.playNextEpisode();
          break;

        case 'cast_item':
          if (payload && payload.slug) {
            if (isPlayerOpen && window.TVPlayer) window.TVPlayer.close();
            if (self.remoteModal && self.remoteModal.style.display !== 'none') self.closeRemoteModal();
            if (self.detailModal && self.detailModal.style.display === 'block') self.closeDetailModal();
            self.openDetailModal(payload.kind || 'movie', payload.slug, payload.provider || 'pelispedia', payload.title || '');
          }
          break;

        case 'search':
          var q = payload.query;
          if (q && q.length > 0) {
            if (isPlayerOpen && window.TVPlayer) window.TVPlayer.close();
            if (self.remoteModal && self.remoteModal.style.display !== 'none') self.closeRemoteModal();
            if (self.detailModal && self.detailModal.style.display === 'block') self.closeDetailModal();
            self.loadCategory('search');
            setTimeout(function () {
              var searchInput = document.getElementById('search-input');
              if (searchInput) searchInput.value = q;
              self.performSearch(q);
            }, 100);
          }
          break;
      }
    },

    sendCastToTv: function (item) {
      if (!window.Paho || !window.Paho.MQTT) {
        alert('Cliente MQTT no disponible para enviar a la TV.');
        return;
      }
      var pin = '';
      try { pin = localStorage.getItem('tv_remote_pin') || ''; } catch (e) { }
      if (!pin || pin.length < 4) {
        pin = window.prompt('Ingresa el PIN de 4 dígitos de tu TV (Control Remoto):', '');
        if (!pin) return;
        pin = pin.trim();
        if (pin.length < 4) {
          alert('El PIN debe tener al menos 4 dígitos.');
          return;
        }
        try { localStorage.setItem('tv_remote_pin', pin); } catch (e2) { }
      }

      var txClientId = 'cast_' + Math.random().toString(16).substr(2, 8);
      var txClient = new window.Paho.MQTT.Client('broker.hivemq.com', 8884, '/mqtt', txClientId);
      txClient.connect({
        useSSL: true,
        timeout: 8,
        cleanSession: true,
        onSuccess: function () {
          try {
            var data = { action: 'cast_item', payload: item, time: Date.now() };
            var msg = new window.Paho.MQTT.Message(JSON.stringify(data));
            msg.destinationName = 'smart_tv_hub_' + pin;
            msg.qos = 0;
            txClient.send(msg);
            if (window.TVPlayer && typeof window.TVPlayer.showToast === 'function') {
              window.TVPlayer.showToast('Enviado a la TV (PIN ' + pin + ')');
            }
          } catch (eSend) { }
          setTimeout(function () {
            try { txClient.disconnect(); } catch (eD) { }
          }, 800);
        },
        onFailure: function () {
          alert('No se pudo conectar con la TV. Verifica el PIN (' + pin + ').');
        }
      });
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
