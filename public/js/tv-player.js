// public/js/tv-player.js
// Controlador de Reproductor HTML5 Nativo con HLS.js Ultra-Ligero (Anti-OOM / Anti-Apagado)
// Compatible con ES5 estricto para Smart TVs Legacy

(function (window) {
  'use strict';

  var TVPlayer = {
    initialized: false,
    modal: null,
    video: null,
    youtubeIframe: null,
    osd: null,
    titleEl: null,
    progressBar: null,
    progressContainer: null,
    timeDisplay: null,
    btnFloatingClose: null,
    btnPlayPause: null,
    btnRewind: null,
    btnForward: null,
    btnFullscreen: null,
    btnAudio: null,
    btnSubs: null,
    btnQuality: null,
    btnSkipIntro: null,
    btnServerSwitch: null,
    btnNextEpisode: null,
    toastEl: null,
    bufferingEl: null,
    bufferingTextEl: null,
    toastTimer: null,
    osdTimer: null,
    stallTimer: null,
    lastFocusedElement: null,
    hlsInstance: null,
    hasFatalError: false,
    networkRetryCount: 0,
    mediaErrorCount: 0,
    reExtractCount: 0,
    reExtracting: false,
    currentStreamUrl: null,
    currentItemInfo: null,
    backups: [],
    pendingStartTime: 0,
    onEndedCallback: null,
    lastSaveTime: 0,
    lastMouseMoveTime: 0,

    // Colecciones de pistas
    audioTracks: [],
    currentAudioTrack: 0,
    subtitleTracks: [],
    currentSubtitleTrack: -1,
    qualityLevels: [],
    currentQualityLevel: -1,

    init: function () {
      if (this.initialized) return;
      this.initialized = true;

      this.modal = document.getElementById('tv-player-modal');
      var self = this;

      // Throttle estricto en mousemove (máximo 1 vez cada 400ms para no ahogar la CPU del TV)
      if (this.modal) {
        var onUserActivity = function (e) {
          if (e && (e.type === 'mousemove' || e.type === 'pointermove')) {
            var now = Date.now();
            if (now - self.lastMouseMoveTime < 400) return;
            self.lastMouseMoveTime = now;
          }
          self.showOSD();
        };
        this.modal.addEventListener('mousemove', onUserActivity, false);
        this.modal.addEventListener('touchstart', onUserActivity, false);
        this.modal.addEventListener('click', onUserActivity, false);
      }
    },

    // Monta los controles OSD y UI del reproductor en #tv-player-modal bajo demanda
    mountPlayerModalDOM: function () {
      if (!this.modal) {
        this.modal = document.getElementById('tv-player-modal');
      }
      if (!this.modal) return false;

      this.modal.innerHTML =
        '<button id="btn-player-close" class="btn-player-floating-close focusable" tabindex="0" title="Cerrar reproductor">&#10005; VOLVER</button>' +
        '<div id="player-buffering-indicator" class="player-buffering" style="display: none;">' +
          '<div class="tv-spinner"></div>' +
          '<div id="buffering-text" class="buffering-text" style="display: none;"></div>' +
        '</div>' +
        '<div id="player-toast" class="player-toast" style="display: none;"></div>' +
        '<div id="player-osd" class="player-osd">' +
          '<div id="osd-title" class="osd-title">Reproduciendo video</div>' +
          '<div class="osd-progress-container" id="osd-progress-container" title="Haz clic para saltar a este minuto">' +
            '<div id="osd-progress-bar" class="osd-progress-bar"></div>' +
          '</div>' +
          '<div id="osd-time-display" class="osd-time-display">' +
            '<div id="time-labels">' +
              '<span>00:00</span>' +
              '<span>--:--</span>' +
            '</div>' +
            '<div class="osd-controls-row">' +
              '<button id="btn-player-rewind" class="btn-player-action focusable" tabindex="0" title="Retroceder 10s">&#9668;&#9668; -10s</button>' +
              '<button id="btn-player-playpause" class="btn-player-action btn-player-playpause focusable" tabindex="0" title="Reproducir / Pausar">&#10074;&#10074;</button>' +
              '<button id="btn-player-forward" class="btn-player-action focusable" tabindex="0" title="Avanzar 10s">+10s &#9658;&#9658;</button>' +
              '<button id="btn-player-skip-intro" class="btn-player-action focusable" tabindex="0" style="display: none;" title="Saltar intro (+85s)">Saltar Intro +85s</button>' +
              '<button id="btn-next-episode" class="btn-player-action focusable" tabindex="0" style="display: none;" title="Ir al siguiente episodio">Siguiente &#9658;&#10074;</button>' +
              '<button id="btn-quality-toggle" class="btn-player-action focusable" tabindex="0" style="display: none;">Calidad: Auto</button>' +
              '<button id="btn-server-switch" class="btn-player-action focusable" tabindex="0" style="display: none;">Cambiar Servidor</button>' +
              '<button id="btn-audio-toggle" class="btn-player-action focusable" tabindex="0" style="display: none;">Audio: Estándar</button>' +
              '<button id="btn-subs-toggle" class="btn-player-action focusable" tabindex="0" style="display: none;">Subs: Desactivados</button>' +
              '<button id="btn-fullscreen-toggle" class="btn-fullscreen focusable" tabindex="0">Pantalla Completa (F)</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      this.osd = document.getElementById('player-osd');
      this.titleEl = document.getElementById('osd-title');
      this.progressBar = document.getElementById('osd-progress-bar');
      this.progressContainer = document.getElementById('osd-progress-container');
      this.timeDisplay = document.getElementById('time-labels');
      this.btnFloatingClose = document.getElementById('btn-player-close');
      this.btnPlayPause = document.getElementById('btn-player-playpause');
      this.btnRewind = document.getElementById('btn-player-rewind');
      this.btnForward = document.getElementById('btn-player-forward');
      this.btnFullscreen = document.getElementById('btn-fullscreen-toggle');
      this.btnAudio = document.getElementById('btn-audio-toggle');
      this.btnSubs = document.getElementById('btn-subs-toggle');
      this.btnQuality = document.getElementById('btn-quality-toggle');
      this.btnSkipIntro = document.getElementById('btn-player-skip-intro');
      this.btnServerSwitch = document.getElementById('btn-server-switch');
      this.btnNextEpisode = document.getElementById('btn-next-episode');
      this.toastEl = document.getElementById('player-toast');
      this.bufferingEl = document.getElementById('player-buffering-indicator');
      this.bufferingTextEl = document.getElementById('buffering-text');

      var self = this;

      if (this.btnFloatingClose) {
        this.btnFloatingClose.addEventListener('click', function (e) {
          e.stopPropagation();
          self.close();
        }, false);
      }

      if (this.btnPlayPause) {
        this.btnPlayPause.addEventListener('click', function (e) {
          e.stopPropagation();
          self.togglePlayPause();
        }, false);
      }

      if (this.btnRewind) {
        this.btnRewind.addEventListener('click', function (e) {
          e.stopPropagation();
          self.rewind(10);
        }, false);
      }

      if (this.btnForward) {
        this.btnForward.addEventListener('click', function (e) {
          e.stopPropagation();
          self.forward(10);
        }, false);
      }

      if (this.progressContainer) {
        this.progressContainer.addEventListener('click', function (e) {
          e.stopPropagation();
          if (!self.video || !self.video.duration) return;
          var rect = self.progressContainer.getBoundingClientRect();
          var ratio = (e.clientX - rect.left) / rect.width;
          if (ratio < 0) ratio = 0;
          if (ratio > 1) ratio = 1;
          self.video.currentTime = ratio * self.video.duration;
          self.updateProgress();
          self.showOSD();
        }, false);
      }

      if (this.btnFullscreen) {
        this.btnFullscreen.addEventListener('click', function (e) {
          e.stopPropagation();
          self.toggleFullscreen();
        }, false);
      }

      if (this.btnAudio) {
        this.btnAudio.addEventListener('click', function (e) {
          e.stopPropagation();
          self.cycleAudioTrack();
        }, false);
      }

      if (this.btnSubs) {
        this.btnSubs.addEventListener('click', function (e) {
          e.stopPropagation();
          self.cycleSubtitleTrack();
        }, false);
      }

      if (this.btnQuality) {
        this.btnQuality.addEventListener('click', function (e) {
          e.stopPropagation();
          self.cycleQuality();
        }, false);
      }

      if (this.btnSkipIntro) {
        this.btnSkipIntro.addEventListener('click', function (e) {
          e.stopPropagation();
          self.skipIntro();
        }, false);
      }

      if (this.btnServerSwitch) {
        this.btnServerSwitch.addEventListener('click', function (e) {
          e.stopPropagation();
          self.switchBackupServer();
        }, false);
      }

      if (this.btnNextEpisode) {
        this.btnNextEpisode.addEventListener('click', function (e) {
          e.stopPropagation();
          self.playNextEpisode();
        }, false);
      }

      return true;
    },

    unmountPlayerModalDOM: function () {
      if (this.modal) {
        this.modal.innerHTML = '';
      }
      this.osd = null;
      this.titleEl = null;
      this.progressBar = null;
      this.progressContainer = null;
      this.timeDisplay = null;
      this.btnFloatingClose = null;
      this.btnPlayPause = null;
      this.btnRewind = null;
      this.btnForward = null;
      this.btnFullscreen = null;
      this.btnAudio = null;
      this.btnSubs = null;
      this.btnQuality = null;
      this.btnSkipIntro = null;
      this.btnServerSwitch = null;
      this.btnNextEpisode = null;
      this.toastEl = null;
      this.bufferingEl = null;
      this.bufferingTextEl = null;
    },

    // Crea un nodo <video> limpio desde cero (obliga al firmware del TV a asignar memoria limpia)
    createFreshVideoElement: function () {
      this.destroyVideoElement();

      var vid = document.createElement('video');
      vid.id = 'main-video';
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.setAttribute('preload', 'none');

      // Insertar como primer hijo del modal (debajo del OSD y botones)
      if (this.modal) {
        this.modal.insertBefore(vid, this.modal.firstChild);
      }

      this.video = vid;
      this.bindVideoEvents(vid);
      return vid;
    },

    // Destruye físicamente el <video> del DOM para liberar texturas de GPU y decodificador
    destroyVideoElement: function () {
      var oldVid = this.video || document.getElementById('main-video');
      if (oldVid) {
        try {
          oldVid.pause();
          oldVid.removeAttribute('src');
          oldVid.load(); // Fuerza liberación del hardware decoder sin cargar URL vacía
          if (oldVid.parentNode) {
            oldVid.parentNode.removeChild(oldVid);
          }
        } catch (e) { }
      }
      this.video = null;
    },

    createFreshYoutubeIframe: function (videoId) {
      this.destroyVideoElement();
      this.destroyYoutubeIframe();

      var ifr = document.createElement('iframe');
      ifr.id = 'main-youtube-iframe';
      ifr.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; border:0; background:#000;';
      ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
      ifr.setAttribute('allowfullscreen', 'true');
      ifr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';

      if (this.modal) {
        this.modal.insertBefore(ifr, this.modal.firstChild);
      }
      this.youtubeIframe = ifr;
      return ifr;
    },

    destroyYoutubeIframe: function () {
      var oldIfr = this.youtubeIframe || document.getElementById('main-youtube-iframe');
      if (oldIfr) {
        try {
          oldIfr.src = 'about:blank';
          if (oldIfr.parentNode) {
            oldIfr.parentNode.removeChild(oldIfr);
          }
        } catch (e) { }
      }
      this.youtubeIframe = null;
    },

    bindVideoEvents: function (vid) {
      var self = this;

      vid.addEventListener('timeupdate', function () {
        self.updateProgress();
        if (self.video && self.video.duration && self.currentItemInfo) {
          var now = Date.now();
          // Guardar cada 15s (evita congelamientos por escritura eMMC en TVs viejos)
          if (now - self.lastSaveTime > 15000) {
            self.lastSaveTime = now;
            self.saveProgress();
          }
        }
      }, false);

      vid.addEventListener('ended', function () {
        self.saveProgress();
        if (typeof self.onEndedCallback === 'function') {
          self.onEndedCallback();
        } else {
          self.close();
        }
      }, false);

      vid.addEventListener('loadedmetadata', function () {
        self.detectNativeTracks();
        self.applyPendingSeek();
      }, false);

      vid.addEventListener('play', function () {
        self.updatePlayPauseButton(false);
        self.showOSD();
      }, false);

      vid.addEventListener('pause', function () {
        self.updatePlayPauseButton(true);
        self.saveProgress();
        self.showOSD();
      }, false);

      vid.addEventListener('click', function (e) {
        e.stopPropagation();
        if (self.isOsdHidden()) {
          self.showOSD();
        } else {
          self.togglePlayPause();
        }
      }, false);

      vid.addEventListener('waiting', function () {
        if (self.hasFatalError) return;
        self.showBuffering(true, 'Cargando...');
        clearTimeout(self.stallTimer);
        self.stallTimer = setTimeout(function () {
          if (self.hasFatalError) return;
          if (self.video && !self.video.paused && self.video.currentTime > 0.5) {
            try {
              self.video.currentTime += 0.15;
              self.safePlay(self.video);
            } catch (e) { }
          }
        }, 12000);
      }, false);

      vid.addEventListener('stalled', function () {
        if (self.hasFatalError) return;
        self.showBuffering(true, 'Conexión lenta...');
      }, false);

      vid.addEventListener('playing', function () {
        self.showBuffering(false);
        clearTimeout(self.stallTimer);
        self.applyPendingSeek();
        self.showOSD();
      }, false);

      vid.addEventListener('canplay', function () {
        self.showBuffering(false);
        clearTimeout(self.stallTimer);
        self.applyPendingSeek();
      }, false);

      vid.addEventListener('error', function () {
        if (!self.modal || self.modal.style.display === 'none') return;
        if (!self.currentStreamUrl || self.hlsInstance) return;

        var err = vid.error;
        if (!err || err.code === 1) return;

        if (self.backups && self.backups.length > 0) {
          var nextBackup = self.backups.shift();
          self.showToast('Reconectando con servidor alternativo...');
          self.currentStreamUrl = nextBackup;
          vid.src = nextBackup;
          vid.load();
          self.safePlay(vid);
          return;
        }

        self.hasFatalError = true;
        self.showBuffering(false);
        clearTimeout(self.stallTimer);
        self.showToast('No se pudo reproducir este stream. Pulsa ATRÁS.');
      }, false);
    },

    togglePlayPause: function () {
      if (!this.video) return;
      if (this.video.paused) {
        this.safePlay(this.video);
      } else {
        this.video.pause();
      }
      this.showOSD();
    },

    updatePlayPauseButton: function (isPaused) {
      if (this.btnPlayPause) {
        this.btnPlayPause.innerHTML = isPaused ? '&#9658; PLAY' : '&#10074;&#10074; PAUSA';
      }
    },

    showBuffering: function (show, text) {
      if (!this.bufferingEl) return;
      if (show) {
        if (text && this.bufferingTextEl) {
          this.bufferingTextEl.innerText = text;
          this.bufferingTextEl.style.display = 'block';
        }
        this.bufferingEl.style.display = 'flex';
      } else {
        this.bufferingEl.style.display = 'none';
      }
    },

    toggleFullscreen: function () {
      var doc = window.document;
      var docEl = this.modal || doc.documentElement;
      var requestFS = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
      var exitFS = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
      var isFS = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;

      if (!isFS && requestFS) {
        requestFS.call(docEl);
      } else if (isFS && exitFS) {
        exitFS.call(doc);
      }
    },

    forward: function (sec) {
      if (!this.video) return;
      var s = (typeof sec === 'number' && sec > 0) ? sec : 10;
      if (this.video.duration) {
        this.video.currentTime = Math.min(this.video.duration, this.video.currentTime + s);
      } else {
        this.video.currentTime += s;
      }
      this.showOSD();
      this.showToast('+' + s + 's');
    },

    rewind: function (sec) {
      if (!this.video) return;
      var s = (typeof sec === 'number' && sec > 0) ? sec : 10;
      this.video.currentTime = Math.max(0, this.video.currentTime - s);
      this.showOSD();
      this.showToast('-' + s + 's');
    },

    setVolume: function (delta) {
      if (!this.video) return;
      var curVol = typeof this.video.volume === 'number' ? this.video.volume : 1;
      var newVol = Math.max(0, Math.min(1, curVol + delta));
      this.video.volume = newVol;
      this.video.muted = (newVol === 0);
      this.showOSD();
      this.showToast('Volumen: ' + Math.round(newVol * 100) + '%');
    },

    toggleMute: function () {
      if (!this.video) return;
      this.video.muted = !this.video.muted;
      this.showOSD();
      var pct = Math.round((typeof this.video.volume === 'number' ? this.video.volume : 1) * 100);
      this.showToast(this.video.muted ? 'Sonido silenciado' : 'Sonido activado (' + pct + '%)');
    },

    play: function (title, streamUrl, type, startTime, itemInfo, onEndedCallback) {
      if (!this.initialized) this.init();
      this.mountPlayerModalDOM();

      this.hasFatalError = false;
      this.networkRetryCount = 0;
      this.mediaErrorCount = 0;
      this.reExtractCount = 0;
      this.reExtracting = false;
      this.currentStreamUrl = streamUrl;
      clearTimeout(this.stallTimer);

      this.pendingStartTime = (typeof startTime === 'number' && startTime > 5) ? startTime : 0;
      this.currentItemInfo = itemInfo || { title: title, url: streamUrl, type: type };
      this.onEndedCallback = onEndedCallback || null;
      this.lastSaveTime = Date.now();

      this.backups = [];
      if (itemInfo && itemInfo.backups && itemInfo.backups.length > 0) {
        this.backups = itemInfo.backups.slice(0);
      } else if (itemInfo && itemInfo.backupUrl) {
        this.backups = [itemInfo.backupUrl];
      }

      this.lastFocusedElement = window.SpatialNav ? window.SpatialNav.currentFocused : null;
      if (this.titleEl) this.titleEl.innerText = title || 'Reproduciendo contenido...';
      if (this.modal) this.modal.style.display = 'block';

      var isVod = this.currentItemInfo && (this.currentItemInfo.kind === 'serie' || this.currentItemInfo.kind === 'movie' || this.currentItemInfo.kind === 'anime');
      var isLive = !isVod && this.currentItemInfo && (this.currentItemInfo.provider === 'pluto' || this.currentItemInfo.isLive === true || this.currentItemInfo.kind === 'canal');

      if (this.progressBar) {
        this.progressBar.style.width = isLive ? '100%' : '0%';
      }
      if (this.timeDisplay) {
        this.timeDisplay.innerHTML = isLive ? '<span>EN VIVO</span>' : '<span>00:00</span> / <span>--:--</span>';
      }

      this.showBuffering(true, 'Cargando stream...');

      this.audioTracks = [];
      this.currentAudioTrack = 0;
      this.subtitleTracks = [];
      this.currentSubtitleTrack = -1;
      this.qualityLevels = [];
      this.currentQualityLevel = -1;
      if (this.btnSkipIntro) {
        this.btnSkipIntro.style.display = isVod ? 'inline-block' : 'none';
      }
      if (this.btnNextEpisode) {
        this.btnNextEpisode.style.display = (typeof this.onEndedCallback === 'function') ? 'inline-block' : 'none';
      }
      this.renderTrackButtons();
      this.updatePlayPauseButton(false);

      // Limpiar instancia HLS previa
      this.destroyHlsInstance();
      this.destroyYoutubeIframe();

      var self = this;
      var isYoutube = (type === 'youtube') || (streamUrl && streamUrl.indexOf('yt:') === 0);

      if (isYoutube) {
        var ytId = String(streamUrl || '').replace(/^yt:/, '').trim();
        this.destroyVideoElement();
        this.showBuffering(false);
        if (this.progressContainer) this.progressContainer.style.display = 'none';
        if (this.timeDisplay) this.timeDisplay.innerHTML = '<span>YOUTUBE OFICIAL HD</span>';
        if (this.btnPlayPause) this.btnPlayPause.style.display = 'none';
        if (this.btnRewind) this.btnRewind.style.display = 'none';
        if (this.btnForward) this.btnForward.style.display = 'none';
        if (this.btnSkipIntro) this.btnSkipIntro.style.display = 'none';
        this.createFreshYoutubeIframe(ytId);
        this.showOSD();
        if (this.btnFloatingClose && window.SpatialNav) {
          window.SpatialNav.focusElement(this.btnFloatingClose);
        }
        if (window.SpatialNav) {
          window.SpatialNav.setKeyHandler(function (keyCode) {
            return self.handlePlayerKeys(keyCode);
          });
        }
        return;
      }

      // Crear elemento <video> completamente nuevo para evitar fugas del decodificador
      var video = this.createFreshVideoElement();
      var isHls = (type === 'hls') || (streamUrl && streamUrl.indexOf('.m3u8') !== -1);

      if (isHls) {
        if (window.Hls && window.Hls.isSupported()) {
          this.hlsInstance = new window.Hls({
            enableWorker: false,
            lowLatencyMode: false,

            // Buffer balanceado para evitar cortes continuos sin exceder RAM en Smart TVs
            backBufferLength: 10,
            maxBufferLength: 25,
            maxMaxBufferLength: 45,
            maxBufferSize: 30 * 1000 * 1000, // Techo de 30 MB en RAM
            maxBufferHole: 0.5,

            // Evitar que TVs de baja gama descarguen streams 1080p/4K pesados
            capLevelToPlayerSize: true,
            startLevel: 0, // Arranca en la calidad más ligera y sube si la red/CPU aguanta
            startPosition: (startTime > 0 ? startTime : -1),
            startFragPrefetch: true,
            abrEwmaDefaultEstimate: 1500000,

            fragLoadingTimeOut: 20000,
            fragLoadingMaxRetry: 4,
            fragLoadingRetryDelay: 1000,
            levelLoadingTimeOut: 20000,
            levelLoadingMaxRetry: 3,

            highBufferWatchdogPeriod: 2,
            nudgeOffset: 0.2,
            nudgeMaxRetry: 4,
            renderTextTracksNatively: true
          });

          this.hlsInstance.loadSource(streamUrl);
          this.hlsInstance.attachMedia(video);

          this.hlsInstance.on(window.Hls.Events.MANIFEST_PARSED, function () {
            self.detectHlsTracks();
            self.safePlay(video);
          });

          this.hlsInstance.on(window.Hls.Events.FRAG_LOADED, function () {
            self.networkRetryCount = 0;
            self.mediaErrorCount = 0;
            self.showBuffering(false);
          });

          this.hlsInstance.on(window.Hls.Events.AUDIO_TRACKS_UPDATED, function () {
            self.detectHlsTracks();
          });

          this.hlsInstance.on(window.Hls.Events.SUBTITLE_TRACKS_UPDATED, function () {
            self.detectHlsTracks();
          });

          this.hlsInstance.on(window.Hls.Events.ERROR, function (event, data) {
            if (!data.fatal) {
              if (data.details === window.Hls.ErrorDetails.BUFFER_STALLED_ERROR) {
                if (self.video && !self.video.paused && self.video.buffered && self.video.buffered.length > 0) {
                  var cur = self.video.currentTime;
                  for (var bi = 0; bi < self.video.buffered.length; bi++) {
                    var bStart = self.video.buffered.start(bi);
                    var bEnd = self.video.buffered.end(bi);
                    if (bStart > cur && (bStart - cur) < 2.0 && bEnd > bStart + 0.5) {
                      self.video.currentTime = bStart + 0.1;
                      break;
                    }
                  }
                }
              }
              return;
            }

            var httpCode = (data.response && data.response.code) ? data.response.code : 0;

            switch (data.type) {
              case window.Hls.ErrorTypes.NETWORK_ERROR:
                self.networkRetryCount++;
                var isManifestError = (data.details === 'manifestLoadError');
                var isFatalHttp = (httpCode === 403 || httpCode === 401 || httpCode === 404);

                if (self.backups && self.backups.length > 0 && (isManifestError || self.networkRetryCount >= 2)) {
                  var altHls = self.backups.shift();
                  self.showToast('Conectando con señal alternativa...');
                  self.networkRetryCount = 0;
                  self.hlsInstance.loadSource(altHls);
                  self.hlsInstance.startLoad();
                  break;
                }

                if (httpCode === 403 && self.currentItemInfo && self.currentItemInfo.playerUrl && !self.reExtracting && self.reExtractCount < 1) {
                  self.reExtracting = true;
                  self.reExtractCount++;
                  self.showToast('Renovando señal...');
                  var rProvider = self.currentItemInfo.provider || 'pelispedia';
                  var rApi = '/api/movies?action=resolve&player_url=' + encodeURIComponent(self.currentItemInfo.playerUrl) + '&provider=' + encodeURIComponent(rProvider);
                  var xhrR = new XMLHttpRequest();
                  xhrR.open('GET', rApi, true);
                  xhrR.onreadystatechange = function () {
                    if (xhrR.readyState === 4) {
                      self.reExtracting = false;
                      if (xhrR.status === 200) {
                        try {
                          var freshRes = JSON.parse(xhrR.responseText);
                          if (freshRes && freshRes.streamUrl && self.hlsInstance) {
                            self.hasFatalError = false;
                            self.networkRetryCount = 0;
                            self.currentStreamUrl = freshRes.streamUrl;
                            if (freshRes.backups && freshRes.backups.length > 0) {
                              self.backups = freshRes.backups;
                            }
                            self.pendingStartTime = (self.video && self.video.currentTime) ? self.video.currentTime : (self.pendingStartTime || 0);
                            self.hlsInstance.loadSource(freshRes.streamUrl);
                            self.hlsInstance.startLoad();
                            return;
                          }
                        } catch (eFresh) { }
                      }
                      self.showToast('No se pudo renovar la señal (Error 403). Pulsa ATRÁS.');
                    }
                  };
                  xhrR.send();
                  break;
                }

                if ((isManifestError && isFatalHttp) || self.networkRetryCount > 5) {
                  self.hasFatalError = true;
                  self.showBuffering(false);
                  clearTimeout(self.stallTimer);
                  var msg = 'Error de conexión con el video. Pulsa ATRÁS.';
                  if (httpCode === 403) msg = 'Contenido bloqueado (Error 403). Pulsa ATRÁS.';
                  else if (httpCode === 404) msg = 'Video no encontrado (Error 404). Pulsa ATRÁS.';
                  else if (httpCode >= 500) msg = 'Servidor no disponible (Error ' + httpCode + '). Pulsa ATRÁS.';
                  self.showToast(msg);
                  self.destroyHlsInstance();
                  break;
                }

                self.showBuffering(true, 'Reconectando video...');
                self.hlsInstance.startLoad();
                break;

              case window.Hls.ErrorTypes.MEDIA_ERROR:
                self.mediaErrorCount++;
                if (self.backups && self.backups.length > 0 && self.mediaErrorCount >= 2) {
                  var directHls = self.backups.shift();
                  self.showToast('Optimizando señal de video...');
                  self.mediaErrorCount = 0;
                  self.hlsInstance.loadSource(directHls);
                  self.hlsInstance.startLoad();
                  break;
                }
                if (self.mediaErrorCount === 1) {
                  self.hlsInstance.recoverMediaError();
                } else if (self.mediaErrorCount === 2) {
                  if (self.hlsInstance.swapAudioCodec) self.hlsInstance.swapAudioCodec();
                  self.hlsInstance.recoverMediaError();
                } else {
                  self.hasFatalError = true;
                  self.showToast('Error de códec en tu TV. Pulsa ATRÁS.');
                  self.destroyHlsInstance();
                }
                break;

              default:
                if (self.backups && self.backups.length > 0) {
                  var defAlt = self.backups.shift();
                  self.showToast('Cargando servidor alternativo...');
                  self.hlsInstance.loadSource(defAlt);
                  self.hlsInstance.startLoad();
                  break;
                }
                self.hasFatalError = true;
                self.showBuffering(false);
                clearTimeout(self.stallTimer);
                self.showToast('Error en el stream. Pulsa ATRÁS.');
                self.destroyHlsInstance();
                break;
            }
          });
        } else {
          // Reproducción HLS nativa (Safari / Smart TVs con soporte HLS nativo)
          video.src = streamUrl;
          video.load();
          self.safePlay(video);
        }
      } else {
        // Video MP4 directo
        video.src = streamUrl;
        video.load();
        self.safePlay(video);
      }

      this.showOSD();

      if (window.SpatialNav) {
        window.SpatialNav.setKeyHandler(function (keyCode) {
          return self.handlePlayerKeys(keyCode);
        });
      }
    },

    destroyHlsInstance: function () {
      if (this.hlsInstance) {
        try {
          this.hlsInstance.stopLoad();
          this.hlsInstance.detachMedia();
          this.hlsInstance.destroy();
        } catch (e) { }
        this.hlsInstance = null;
      }
    },

    applyPendingSeek: function () {
      if (this.pendingStartTime > 0 && this.video) {
        var targetTime = this.pendingStartTime;
        try {
          var isReady = (this.video.readyState >= 1) || (this.video.duration && !isNaN(this.video.duration) && this.video.duration > 0);
          if (isReady) {
            this.pendingStartTime = 0;
            this.video.currentTime = targetTime;
            this.showToast('Reanudando desde ' + this.formatTime(targetTime));
          }
        } catch (eSeek) { }
      }
    },

    saveProgress: function () {
      if (!this.video || !this.video.duration || !this.currentItemInfo) return;
      var cur = this.video.currentTime;
      var dur = this.video.duration;
      var key = this.currentItemInfo.episodeKey || this.currentItemInfo.slug || this.currentItemInfo.title;
      if (!key) return;

      var isLiveChannel = (this.currentItemInfo.kind === 'canal') ||
                          (this.currentItemInfo.provider === 'pluto') ||
                          (this.currentItemInfo.provider === 'channels') ||
                          (this.currentItemInfo.provider === 'iptv') ||
                          (this.currentItemInfo.isLive === true) ||
                          (dur < 300) ||
                          (dur === Infinity);

      if (isLiveChannel) {
        try {
          var rawOld = localStorage.getItem('tv_watch_progress');
          if (rawOld) {
            var mapOld = JSON.parse(rawOld);
            if (mapOld[key]) {
              delete mapOld[key];
              localStorage.setItem('tv_watch_progress', JSON.stringify(mapOld));
            }
          }
        } catch (eClean) { }
        return;
      }

      try {
        var raw = localStorage.getItem('tv_watch_progress') || '{}';
        var map = JSON.parse(raw);

        if (cur > 15 && (cur / dur) < 0.95) {
          map[key] = {
            title: this.currentItemInfo.title,
            slug: this.currentItemInfo.slug,
            kind: this.currentItemInfo.kind || 'movie',
            provider: this.currentItemInfo.provider,
            poster: this.currentItemInfo.poster,
            url: this.currentItemInfo.url || this.currentStreamUrl,
            playerUrl: this.currentItemInfo.playerUrl || this.currentItemInfo.player_url || null,
            type: this.currentItemInfo.type || 'hls',
            time: cur,
            duration: dur,
            percent: Math.round((cur / dur) * 100),
            updatedAt: Date.now()
          };
          localStorage.setItem('tv_watch_progress', JSON.stringify(map));
        } else if ((cur / dur) >= 0.95) {
          delete map[key];
          localStorage.setItem('tv_watch_progress', JSON.stringify(map));
        }
      } catch (e) { }
    },

    safePlay: function (video) {
      if (!video) return;
      var playPromise = video.play();
      if (playPromise !== undefined && typeof playPromise.catch === 'function') {
        playPromise.catch(function (error) {
          console.warn('Auto-play pausado:', error.message);
        });
      }
    },

    close: function () {
      this.saveProgress();
      this.pendingStartTime = 0;
      this.onEndedCallback = null;

      var doc = window.document;
      var isFS = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;
      if (isFS) {
        var exitFS = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
        if (exitFS) exitFS.call(doc);
      }

      this.currentStreamUrl = null;
      clearTimeout(this.stallTimer);
      clearTimeout(this.osdTimer);
      clearTimeout(this.toastTimer);
      this.hasFatalError = false;
      this.networkRetryCount = 0;
      this.showBuffering(false);

      // 1. Destruir HLS.js primero
      this.destroyHlsInstance();

      // 2. Destruir el nodo <video> del DOM para liberar hardware decoder y GPU
      this.destroyVideoElement();
      this.destroyYoutubeIframe();

      // 3. Desmontar los controles del reproductor para liberar RAM
      this.unmountPlayerModalDOM();

      // 4. Liberar referencias de metadatos
      this.currentItemInfo = null;
      this.backups = [];

      if (this.modal) {
        this.modal.style.display = 'none';
        if (window.SpatialNav) window.SpatialNav.removeClass(this.modal, 'cursor-hidden');
      }

      if (window.SpatialNav) {
        window.SpatialNav.setKeyHandler(null);
        if (this.lastFocusedElement) {
          window.SpatialNav.focusElement(this.lastFocusedElement);
        }
      }
    },

    detectHlsTracks: function () {
      if (!this.hlsInstance) return;

      var self = this;
      var rawAudio = this.hlsInstance.audioTracks || [];
      this.audioTracks = [];
      for (var i = 0; i < rawAudio.length; i++) {
        var a = rawAudio[i];
        var aName = a.name || a.lang || ('Audio ' + (i + 1));
        this.audioTracks.push({
          id: a.id !== undefined ? a.id : i,
          index: i,
          name: self.formatTrackName(aName, a.lang)
        });
      }
      this.currentAudioTrack = this.hlsInstance.audioTrack >= 0 ? this.hlsInstance.audioTrack : 0;

      var rawSubs = this.hlsInstance.subtitleTracks || [];
      this.subtitleTracks = [];
      for (var j = 0; j < rawSubs.length; j++) {
        var s = rawSubs[j];
        var sName = s.name || s.lang || ('Sub ' + (j + 1));
        this.subtitleTracks.push({
          id: s.id !== undefined ? s.id : j,
          index: j,
          name: self.formatTrackName(sName, s.lang)
        });
      }
      this.currentSubtitleTrack = this.hlsInstance.subtitleTrack;

      var rawLevels = this.hlsInstance.levels || [];
      this.qualityLevels = [];
      for (var k = 0; k < rawLevels.length; k++) {
        var lvl = rawLevels[k];
        var lbl = lvl.height ? (lvl.height + 'p') : ('Nivel ' + (k + 1));
        this.qualityLevels.push({ index: k, label: lbl });
      }
      this.currentQualityLevel = (typeof this.hlsInstance.currentLevel === 'number') ? this.hlsInstance.currentLevel : -1;

      this.renderTrackButtons();
    },

    detectNativeTracks: function () {
      var self = this;
      if (this.hlsInstance || !this.video) return;

      if (this.video.audioTracks && this.video.audioTracks.length > 1) {
        this.audioTracks = [];
        for (var i = 0; i < this.video.audioTracks.length; i++) {
          var natAudio = this.video.audioTracks[i];
          var aName = natAudio.label || natAudio.language || ('Audio ' + (i + 1));
          this.audioTracks.push({
            id: i,
            index: i,
            name: self.formatTrackName(aName, natAudio.language)
          });
          if (natAudio.enabled) this.currentAudioTrack = i;
        }
      }

      if (this.video.textTracks && this.video.textTracks.length > 0) {
        this.subtitleTracks = [];
        for (var j = 0; j < this.video.textTracks.length; j++) {
          var t = this.video.textTracks[j];
          if (t.kind === 'subtitles' || t.kind === 'captions') {
            var sName = t.label || t.language || ('Sub ' + (j + 1));
            this.subtitleTracks.push({
              id: j,
              index: j,
              name: self.formatTrackName(sName, t.language)
            });
            if (t.mode === 'showing') this.currentSubtitleTrack = j;
          }
        }
      }

      this.renderTrackButtons();
    },

    formatTrackName: function (name, lang) {
      if (!name) return 'Audio';
      var n = String(name).trim();
      var l = (lang || '').toLowerCase();

      if (l === 'es' || l === 'spa' || /español|spanish|castellano/i.test(n)) {
        if (/latino|lat/i.test(n)) return 'Español Latino';
        if (/castellano|spain/i.test(n)) return 'Castellano';
        return 'Español';
      }
      if (l === 'en' || l === 'eng' || /ingles|english/i.test(n)) return 'English';
      if (l === 'ja' || l === 'jpn' || /japones|japanese/i.test(n)) return 'Japonés (Original)';
      if (l === 'pt' || l === 'por' || /portugues|portuguese/i.test(n)) return 'Português';
      return n;
    },

    renderTrackButtons: function () {
      if (this.btnAudio) {
        if (this.audioTracks.length > 1) {
          this.btnAudio.style.display = 'inline-block';
          var curAudio = this.audioTracks[this.currentAudioTrack] || this.audioTracks[0];
          this.btnAudio.innerHTML = 'Audio: <strong>' + (curAudio ? curAudio.name : 'Pista 1') + '</strong>';
        } else {
          this.btnAudio.style.display = 'none';
        }
      }

      if (this.btnSubs) {
        if (this.subtitleTracks.length > 0) {
          this.btnSubs.style.display = 'inline-block';
          var subLabel = 'Desactivados';
          if (this.currentSubtitleTrack >= 0 && this.subtitleTracks[this.currentSubtitleTrack]) {
            subLabel = this.subtitleTracks[this.currentSubtitleTrack].name;
          }
          this.btnSubs.innerHTML = 'Subs: <strong>' + subLabel + '</strong>';
        } else {
          this.btnSubs.style.display = 'none';
        }
      }

      if (this.btnQuality) {
        if (this.qualityLevels.length > 1) {
          this.btnQuality.style.display = 'inline-block';
          var qLabel = 'Auto';
          if (this.currentQualityLevel >= 0 && this.qualityLevels[this.currentQualityLevel]) {
            qLabel = this.qualityLevels[this.currentQualityLevel].label;
          }
          this.btnQuality.innerHTML = 'Calidad: <strong>' + qLabel + '</strong>';
        } else {
          this.btnQuality.style.display = 'none';
        }
      }

      if (this.btnServerSwitch) {
        this.btnServerSwitch.style.display = (this.backups && this.backups.length > 0) ? 'inline-block' : 'none';
      }
    },

    skipIntro: function () {
      if (!this.video) return;
      this.forward(85);
      this.showToast('Intro saltada (+85s)');
    },

    playNextEpisode: function () {
      if (typeof this.onEndedCallback === 'function') {
        this.saveProgress();
        this.onEndedCallback();
      } else {
        this.showToast('No hay siguiente episodio disponible');
      }
    },

    cycleQuality: function () {
      if (!this.hlsInstance || this.qualityLevels.length <= 1) {
        this.showToast('Calidad: Única disponible');
        return;
      }
      var nextLevel = this.currentQualityLevel + 1;
      if (nextLevel >= this.qualityLevels.length) {
        nextLevel = -1;
      }
      this.currentQualityLevel = nextLevel;
      this.hlsInstance.currentLevel = nextLevel;
      this.renderTrackButtons();
      var label = (nextLevel === -1) ? 'Auto' : this.qualityLevels[nextLevel].label;
      this.showToast('Calidad: ' + label);
    },

    switchBackupServer: function () {
      if (!this.backups || this.backups.length === 0) {
        this.showToast('No hay otro servidor disponible');
        return;
      }
      var nextUrl = this.backups.shift();
      if (this.currentStreamUrl) {
        this.backups.push(this.currentStreamUrl);
      }
      var curTime = (this.video && !isNaN(this.video.currentTime) && this.video.currentTime > 5) ? this.video.currentTime : 0;
      this.pendingStartTime = curTime;
      this.currentStreamUrl = nextUrl;
      this.hasFatalError = false;
      this.networkRetryCount = 0;
      this.mediaErrorCount = 0;
      this.showBuffering(true, 'Cambiando de servidor...');
      this.showToast('Cambiando a servidor alternativo...');

      if (this.hlsInstance && nextUrl.indexOf('.m3u8') !== -1) {
        this.hlsInstance.loadSource(nextUrl);
        this.hlsInstance.startLoad(curTime > 0 ? curTime : -1);
      } else if (this.video) {
        this.destroyHlsInstance();
        this.video.src = nextUrl;
        this.video.load();
        this.safePlay(this.video);
      }
      this.renderTrackButtons();
      this.showOSD();
    },

    cycleAudioTrack: function () {
      if (this.audioTracks.length <= 1) {
        this.showToast('Audio: Única pista disponible');
        return;
      }
      var nextIndex = (this.currentAudioTrack + 1) % this.audioTracks.length;
      this.setAudioTrack(nextIndex);
    },

    setAudioTrack: function (index) {
      if (index < 0 || index >= this.audioTracks.length) return;
      this.currentAudioTrack = index;
      var track = this.audioTracks[index];

      if (this.hlsInstance) {
        this.hlsInstance.audioTrack = track.id !== undefined ? track.id : track.index;
      } else if (this.video && this.video.audioTracks) {
        for (var i = 0; i < this.video.audioTracks.length; i++) {
          this.video.audioTracks[i].enabled = (i === index);
        }
      }

      this.renderTrackButtons();
      this.showToast('Audio: ' + track.name + ' (' + (index + 1) + '/' + this.audioTracks.length + ')');
    },

    cycleSubtitleTrack: function () {
      if (this.subtitleTracks.length === 0) {
        this.showToast('Subtítulos: No disponibles');
        return;
      }
      var nextIndex = (this.currentSubtitleTrack === -1) ? 0 :
                      (this.currentSubtitleTrack + 1 < this.subtitleTracks.length ? this.currentSubtitleTrack + 1 : -1);
      this.setSubtitleTrack(nextIndex);
    },

    setSubtitleTrack: function (index) {
      this.currentSubtitleTrack = index;

      if (this.hlsInstance) {
        if (index === -1) {
          this.hlsInstance.subtitleTrack = -1;
        } else {
          var track = this.subtitleTracks[index];
          this.hlsInstance.subtitleTrack = track.id !== undefined ? track.id : track.index;
        }
      } else if (this.video && this.video.textTracks) {
        for (var i = 0; i < this.video.textTracks.length; i++) {
          this.video.textTracks[i].mode = (i === index) ? 'showing' : 'disabled';
        }
      }

      this.renderTrackButtons();
      if (index === -1) {
        this.showToast('Subtítulos: Desactivados');
      } else {
        var currentTrack = this.subtitleTracks[index];
        var name = currentTrack ? currentTrack.name : 'Activos';
        this.showToast('Subtítulos: ' + name + ' (' + (index + 1) + '/' + this.subtitleTracks.length + ')');
      }
    },

    showToast: function (msg) {
      var self = this;
      if (!this.toastEl) return;

      this.toastEl.innerText = msg;
      this.toastEl.style.display = 'block';

      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(function () {
        if (self.toastEl) self.toastEl.style.display = 'none';
      }, 2500);
    },

    handlePlayerKeys: function (keyCode) {
      var KEYS = window.SpatialNav.KEYS;
      this.showOSD();

      if (keyCode === 65 || keyCode === 404 || keyCode === 97) {
        this.cycleAudioTrack();
        return true;
      }
      if (keyCode === 83 || keyCode === 405 || keyCode === 115) {
        this.cycleSubtitleTrack();
        return true;
      }
      if (keyCode === 70 || keyCode === 406 || keyCode === 102) {
        this.toggleFullscreen();
        return true;
      }
      if (keyCode === 81 || keyCode === 113) {
        this.cycleQuality();
        return true;
      }

      var activeEl = document.activeElement;
      var curNav = window.SpatialNav ? window.SpatialNav.currentFocused : null;
      var currentFocus = curNav || activeEl;
      var isCloseFocused = currentFocus && (currentFocus === this.btnFloatingClose || currentFocus.id === 'btn-player-close');
      var isOsdFocused = currentFocus && this.osd && this.osd.contains(currentFocus);

      if (isCloseFocused) {
        switch (keyCode) {
          case KEYS.ENTER: this.close(); return true;
          case KEYS.DOWN: this.hideOSD(); return true;
          case KEYS.LEFT:
          case KEYS.RIGHT:
          case KEYS.UP: return true;
        }
      }

      if (isOsdFocused) {
        switch (keyCode) {
          case KEYS.ENTER:
            if (currentFocus && typeof currentFocus.click === 'function') currentFocus.click();
            return true;
          case KEYS.LEFT: window.SpatialNav.move('left'); return true;
          case KEYS.RIGHT: window.SpatialNav.move('right'); return true;
          case KEYS.DOWN: this.hideOSD(); return true;
          case KEYS.UP:
            if (this.btnFloatingClose) window.SpatialNav.focusElement(this.btnFloatingClose);
            return true;
        }
      }

      switch (keyCode) {
        case KEYS.ENTER:
        case KEYS.PLAY:
        case KEYS.PLAY_PAUSE:
        case KEYS.PAUSE:
          this.togglePlayPause();
          return true;

        case KEYS.LEFT:
        case KEYS.REWIND:
          this.rewind(10);
          return true;

        case KEYS.RIGHT:
        case KEYS.FAST_FWD:
          this.forward(10);
          return true;

        case KEYS.UP:
          this.showOSD();
          var targetBtn = this.btnPlayPause ||
                          (this.btnAudio && this.btnAudio.style.display !== 'none' ? this.btnAudio : null) ||
                          (this.btnSubs && this.btnSubs.style.display !== 'none' ? this.btnSubs : null) ||
                          this.btnFullscreen;
          if (targetBtn) window.SpatialNav.focusElement(targetBtn);
          return true;

        case KEYS.DOWN:
          this.hideOSD();
          return true;

        case KEYS.STOP:
        case KEYS.BACK_ESC:
        case KEYS.BACK_BS:
        case KEYS.BACK_LG:
        case KEYS.BACK_SAMSUNG:
          this.close();
          return true;
      }

      return false;
    },

    isOsdHidden: function () {
      if (!this.osd) return false;
      return window.SpatialNav.hasClass(this.osd, 'hidden');
    },

    showOSD: function () {
      var self = this;
      if (this.osd) window.SpatialNav.removeClass(this.osd, 'hidden');
      if (this.btnFloatingClose) window.SpatialNav.removeClass(this.btnFloatingClose, 'hidden');
      if (this.modal) window.SpatialNav.removeClass(this.modal, 'cursor-hidden');

      clearTimeout(this.osdTimer);
      this.osdTimer = setTimeout(function () {
        if (self.video && !self.video.paused) {
          self.hideOSD();
        }
      }, 3500);
    },

    hideOSD: function () {
      if (this.osd) window.SpatialNav.addClass(this.osd, 'hidden');
      if (this.btnFloatingClose) window.SpatialNav.addClass(this.btnFloatingClose, 'hidden');
      if (this.modal) window.SpatialNav.addClass(this.modal, 'cursor-hidden');

      var activeEl = document.activeElement;
      if (activeEl && ((this.osd && this.osd.contains(activeEl)) || this.btnFloatingClose === activeEl)) {
        if (typeof activeEl.blur === 'function') activeEl.blur();
      }
      if (window.SpatialNav && window.SpatialNav.currentFocused) {
        if ((this.osd && this.osd.contains(window.SpatialNav.currentFocused)) || this.btnFloatingClose === window.SpatialNav.currentFocused) {
          window.SpatialNav.removeClass(window.SpatialNav.currentFocused, 'focused');
          window.SpatialNav.currentFocused = null;
        }
      }
    },

    updateProgress: function () {
      if (!this.video || !this.video.duration || this.video.duration === Infinity) {
        var isVod = this.currentItemInfo && (this.currentItemInfo.kind === 'serie' || this.currentItemInfo.kind === 'movie' || this.currentItemInfo.kind === 'anime');
        var isLive = !isVod && this.currentItemInfo && (this.currentItemInfo.provider === 'pluto' || this.currentItemInfo.isLive === true || this.currentItemInfo.kind === 'canal');
        if (isLive) {
          if (this.progressBar) this.progressBar.style.width = '100%';
          if (this.timeDisplay) this.timeDisplay.innerHTML = '<span>EN VIVO</span>';
        } else {
          if (this.progressBar) this.progressBar.style.width = '0%';
          if (this.timeDisplay) this.timeDisplay.innerHTML = '<span>00:00</span> / <span>--:--</span>';
        }
        return;
      }

      var current = this.video.currentTime;
      var duration = this.video.duration;
      var percent = (current / duration) * 100;
      if (this.progressBar) this.progressBar.style.width = percent + '%';

      if (this.timeDisplay) {
        this.timeDisplay.innerHTML = '<span>' + this.formatTime(current) + '</span> / <span>' + this.formatTime(duration) + '</span>';
      }
    },

    formatTime: function (seconds) {
      if (isNaN(seconds) || seconds < 0) return '00:00';
      var mins = Math.floor(seconds / 60);
      var secs = Math.floor(seconds % 60);
      var m = mins < 10 ? '0' + mins : mins;
      var s = secs < 10 ? '0' + secs : secs;
      return m + ':' + s;
    }
  };

  window.TVPlayer = TVPlayer;
})(window);
