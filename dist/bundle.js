var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/main.ts
import * as THREE6 from "three";
import RAPIER3 from "@dimforge/rapier3d-compat";

// src/audio.ts
var import_howler = __toESM(require_howler());
var SFX_FILES = {
  meow_1: { src: "assets/audio/meow_1.wav", vol: 0.55 },
  meow_2: { src: "assets/audio/meow_2.wav", vol: 0.52 },
  purr: { src: "assets/audio/purr.wav", vol: 0.45 },
  swat: { src: "assets/audio/swat.wav", vol: 0.48 },
  jump: { src: "assets/audio/jump.wav", vol: 0.4 },
  land: { src: "assets/audio/land.wav", vol: 0.35 },
  ceramic_shatter: { src: "assets/audio/ceramic_shatter.wav", vol: 0.62 },
  wood_clatter: { src: "assets/audio/wood_clatter.wav", vol: 0.45 },
  scratch: { src: "assets/audio/scratch.wav", vol: 0.52 },
  secret_found: { src: "assets/audio/secret_found.wav", vol: 0.65 },
  human_alert: { src: "assets/audio/human_alert.wav", vol: 0.58 },
  caught: { src: "assets/audio/caught.wav", vol: 0.55 },
  ui_click: { src: "assets/audio/ui_click.wav", vol: 0.45 }
};
var AudioManager = class {
  bgm = null;
  sfx = /* @__PURE__ */ new Map();
  unlocked = false;
  muted = false;
  lastPlayed = /* @__PURE__ */ new Map();
  constructor(initialMuted = false) {
    this.muted = initialMuted;
    import_howler.Howler.mute(this.muted);
  }
  init() {
    if (this.bgm) return;
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_cozy_mischief.mp3"],
      loop: true,
      volume: 0.28,
      preload: true
    });
    Object.keys(SFX_FILES).forEach((key) => {
      const cfg = SFX_FILES[key];
      this.sfx.set(
        key,
        new import_howler.Howl({
          src: [cfg.src],
          volume: cfg.vol,
          preload: true
        })
      );
    });
  }
  unlockAndStartBgm() {
    this.init();
    if (!this.unlocked) {
      this.unlocked = true;
      if (import_howler.Howler.ctx && import_howler.Howler.ctx.state === "suspended") {
        void import_howler.Howler.ctx.resume();
      }
    }
    if (this.bgm && !this.bgm.playing() && !this.muted) {
      this.bgm.play();
    }
  }
  isMuted() {
    return this.muted;
  }
  setMuted(mute) {
    this.muted = mute;
    import_howler.Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
  }
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
  play(name, rateJitter = 0.08, minCooldownMs = 45) {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(name) ?? 0;
    if (now - prev < minCooldownMs) return;
    this.lastPlayed.set(name, now);
    const sound = this.sfx.get(name);
    if (!sound) return;
    const id = sound.play();
    if (rateJitter > 0) {
      sound.rate(1 + (Math.random() * 2 - 1) * rateJitter, id);
    }
  }
  playMeow() {
    this.play(Math.random() < 0.5 ? "meow_1" : "meow_2", 0.1, 260);
  }
};

// src/house.ts
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
var HouseWorld = class {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.group.name = "HouseWorld";
    scene.add(this.group);
  }
  scene;
  world;
  group = new THREE.Group();
  props = [];
  scratchTargets = [];
  secretSpots = [];
  climbableBoxes = [];
  losMeshes = [];
  cameraObstacles = [];
  textures;
  modelTemplates = /* @__PURE__ */ new Map();
  sunbeamMeshes = [];
  initTextures() {
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url, repeatX = 1, repeatY = 1) => {
      const t = texLoader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX, repeatY);
      t.anisotropy = 4;
      return t;
    };
    const cozyRug = loadTex("assets/textures/cozy_rug.png", 1, 1);
    cozyRug.wrapS = THREE.ClampToEdgeWrapping;
    cozyRug.wrapT = THREE.ClampToEdgeWrapping;
    this.textures = {
      woodFloor: loadTex("assets/textures/wood_floor.png", 5, 6),
      kitchenTile: loadTex("assets/textures/kitchen_tile.png", 4, 4),
      plasterWall: loadTex("assets/textures/plaster_wall.png", 4, 2),
      cozyRug,
      fabricSofa: loadTex("assets/textures/fabric_sofa.png", 3, 3)
    };
  }
  async loadModels() {
    const gltfLoader = new GLTFLoader();
    const modelNames = ["sofa", "vase", "treat_jar", "plant_pot", "mug"];
    await Promise.all(
      modelNames.map(async (name) => {
        const gltf = await gltfLoader.loadAsync(`assets/models/${name}.glb`);
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        if (Number.isFinite(box.min.y)) {
          root.position.y -= box.min.y;
        }
        root.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        this.modelTemplates.set(name, root);
      })
    );
  }
  buildStatic() {
    this.buildArchitecture();
    this.buildLivingRoom();
    this.buildKitchenAndDining();
    this.buildHallwayAndStudy();
    this.buildSecretSpots();
  }
  attachSofaAndSpawnProps() {
    const sofaTpl = this.modelTemplates.get("sofa");
    if (sofaTpl) {
      const sofa = sofaTpl.clone();
      sofa.position.set(-6, 0, 5.2);
      sofa.rotation.y = Math.PI;
      this.group.add(sofa);
      const st = this.scratchTargets.find((s) => s.id === "scratch_sofa");
      if (st) st.mesh = sofa;
    }
    this.spawnProps();
  }
  addStaticBox(name, cx, cy, cz, sx, sy, sz, mat, opts) {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = opts?.castShadow ?? true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    const rb = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx, cy, cz));
    const col = RAPIER.ColliderDesc.cuboid(sx * 0.5, sy * 0.5, sz * 0.5).setCollisionGroups(131071);
    this.world.createCollider(col, rb);
    if (opts?.climbable) {
      this.climbableBoxes.push({
        minX: cx - sx * 0.5,
        maxX: cx + sx * 0.5,
        minY: cy - sy * 0.5,
        maxY: cy + sy * 0.5,
        minZ: cz - sz * 0.5,
        maxZ: cz + sz * 0.5,
        restricted: opts.restricted,
        hideClearanceY: opts.hideClearanceY
      });
    }
    if (opts?.losBlock) this.losMeshes.push(mesh);
    if (opts?.camBlock) this.cameraObstacles.push(mesh);
    return mesh;
  }
  addVisualBox(name, cx, cy, cz, sx, sy, sz, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.name = name;
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }
  buildArchitecture() {
    const woodMat = new THREE.MeshStandardMaterial({ map: this.textures.woodFloor, roughness: 0.72 });
    const tileMat = new THREE.MeshStandardMaterial({ map: this.textures.kitchenTile, roughness: 0.58 });
    const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.plasterWall, roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 16774370, roughness: 0.65 });
    const gardenMat = new THREE.MeshStandardMaterial({ color: 7782504, roughness: 0.9 });
    const skyMat = new THREE.MeshBasicMaterial({ color: 12051711 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 14677759,
      transparent: true,
      opacity: 0.35,
      roughness: 0.15
    });
    const livingFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 18.2), woodMat);
    livingFloor.position.set(-6, -0.1, 0);
    livingFloor.receiveShadow = true;
    this.group.add(livingFloor);
    const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 8.2), woodMat);
    hallFloor.position.set(6, -0.1, 5);
    hallFloor.receiveShadow = true;
    this.group.add(hallFloor);
    const kitchenFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 10.2), tileMat);
    kitchenFloor.position.set(6, -0.1, -4);
    kitchenFloor.receiveShadow = true;
    this.group.add(kitchenFloor);
    const floorRb = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.25, 0));
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(14, 0.25, 11).setCollisionGroups(131071),
      floorRb
    );
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(46, 36), gardenMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.y = -0.18;
    yard.receiveShadow = true;
    this.group.add(yard);
    const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), skyMat);
    skyBackdrop.position.set(0, 5, -14);
    this.group.add(skyBackdrop);
    const wallH = 4.4;
    this.addStaticBox("Wall_South", 0, wallH * 0.5, 9.15, 24.6, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Wall_West", -12.15, wallH * 0.5, 0, 0.3, wallH, 18.6, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Wall_East", 12.15, wallH * 0.5, 0, 0.3, wallH, 18.6, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Wall_North_W", -9.8, wallH * 0.5, -9.15, 4.8, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Wall_North_Mid", -1.8, wallH * 0.5, -9.15, 7.6, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Wall_North_E", 9.2, wallH * 0.5, -9.15, 6, wallH, 0.3, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Win_Living_Lower", -6.5, 0.65, -9.15, 2.2, 1.3, 0.3, wallMat, { losBlock: true });
    this.addStaticBox("Win_Living_Upper", -6.5, 3.85, -9.15, 2.2, 1.1, 0.3, wallMat);
    const livGlass = new THREE.Mesh(new THREE.BoxGeometry(2, 1.9, 0.06), glassMat);
    livGlass.position.set(-6.5, 2.3, -9.15);
    this.group.add(livGlass);
    this.addStaticBox("Win_Kit_Lower", 4.5, 0.68, -9.15, 3.6, 1.36, 0.3, wallMat, { losBlock: true });
    this.addStaticBox("Win_Kit_Upper", 4.5, 3.9, -9.15, 3.6, 1, 0.3, wallMat);
    const kitGlass = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2, 0.06), glassMat);
    kitGlass.position.set(4.5, 2.4, -9.15);
    this.group.add(kitGlass);
    this.addStaticBox("Div_North", 0, wallH * 0.5, -7.8, 0.28, wallH, 2.6, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Div_Center", 0, wallH * 0.5, 0, 0.28, wallH, 3.2, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Div_South", 0, wallH * 0.5, 7.8, 0.28, wallH, 2.6, wallMat, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Div_Arch_N", 0, 3.8, -4, 0.28, 1.2, 5, wallMat);
    this.addStaticBox("Div_Arch_S", 0, 3.8, 4, 0.28, 1.2, 5, wallMat);
    this.addVisualBox("Trim_S", 0, 0.08, 8.98, 24, 0.16, 0.06, trimMat);
    this.addVisualBox("Trim_W", -11.98, 0.08, 0, 0.06, 0.16, 18, trimMat);
    this.addVisualBox("Trim_E", 11.98, 0.08, 0, 0.06, 0.16, 18, trimMat);
    const leafMat = new THREE.MeshStandardMaterial({ color: 5089356, roughness: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 8146994, roughness: 0.85 });
    for (const bx of [-6.8, -5.9, 3.2, 5.8]) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), leafMat);
      bush.position.set(bx, 0.4, -10.8);
      this.group.add(bush);
    }
    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.1, 7), trunkMat);
    treeTrunk.position.set(4.6, 1, -12.4);
    this.group.add(treeTrunk);
    const treeCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), leafMat);
    treeCrown.position.set(4.6, 2.6, -12.4);
    this.group.add(treeCrown);
  }
  buildLivingRoom() {
    const woodDark = new THREE.MeshStandardMaterial({ color: 9262902, roughness: 0.65 });
    const woodLight = new THREE.MeshStandardMaterial({ color: 12155724, roughness: 0.62 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 14274497, roughness: 0.85 });
    const emberMat = new THREE.MeshStandardMaterial({
      color: 16743214,
      emissive: 16734744,
      emissiveIntensity: 0.9,
      roughness: 0.4
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      map: this.textures.fabricSofa,
      roughness: 0.85
    });
    const rugMat = new THREE.MeshStandardMaterial({ map: this.textures.cozyRug, roughness: 0.9 });
    const tvMat = new THREE.MeshStandardMaterial({ color: 2500914, roughness: 0.3 });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.02, 4.4), rugMat);
    rug.position.set(-6, 0.01, 1.8);
    rug.receiveShadow = true;
    this.group.add(rug);
    this.scratchTargets.push({
      id: "scratch_rug",
      label: "Living Room Rug",
      position: new THREE.Vector3(-6, 0.08, 1.8),
      radius: 1.5,
      points: 35,
      cooldown: 0,
      mesh: rug
    });
    const frameWood = new THREE.MeshStandardMaterial({ color: 8539950, roughness: 0.65 });
    const art1Mat = new THREE.MeshStandardMaterial({ color: 16032353, roughness: 0.85 });
    const art2Mat = new THREE.MeshStandardMaterial({ color: 6793627, roughness: 0.85 });
    this.addVisualBox("WallArt_Frame1", -6.7, 2.35, 8.96, 1.05, 0.82, 0.06, frameWood);
    this.addVisualBox("WallArt_Canvas1", -6.7, 2.35, 8.92, 0.88, 0.66, 0.03, art1Mat);
    this.addVisualBox("WallArt_Frame2", -5.2, 2.35, 8.96, 0.92, 0.82, 0.06, frameWood);
    this.addVisualBox("WallArt_Canvas2", -5.2, 2.35, 8.92, 0.76, 0.66, 0.03, art2Mat);
    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16),
      frameWood
    );
    clockRim.rotation.z = Math.PI / 2;
    clockRim.position.set(-11.96, 2.45, 0.8);
    this.group.add(clockRim);
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 16775402, roughness: 0.5 })
    );
    clockFace.rotation.z = Math.PI / 2;
    clockFace.position.set(-11.95, 2.45, 0.8);
    this.group.add(clockFace);
    const basketMat = new THREE.MeshStandardMaterial({ color: 13208139, roughness: 0.85 });
    const basketInner = new THREE.MeshStandardMaterial({ color: 16770232, roughness: 0.9 });
    this.addVisualBox("BasketBase", -3.2, 0.08, -1.2, 0.95, 0.16, 0.82, basketMat);
    this.addVisualBox("BasketCushion", -3.2, 0.17, -1.2, 0.78, 0.08, 0.66, basketInner);
    this.scratchTargets.push({
      id: "scratch_sofa",
      label: "Sofa Cushion",
      position: new THREE.Vector3(-6, 0.65, 5),
      radius: 1.6,
      points: 40,
      cooldown: 0
    });
    this.addStaticBox("Sofa_Seat_Col", -6, 0.42, 5.18, 2.9, 0.42, 0.95, cushionMat, {
      climbable: true,
      castShadow: false
    });
    this.group.children[this.group.children.length - 1].visible = false;
    this.addStaticBox("Sofa_Back_Col", -6, 0.86, 5.62, 2.95, 0.62, 0.28, cushionMat, {
      climbable: true,
      losBlock: true,
      castShadow: false
    });
    this.group.children[this.group.children.length - 1].visible = false;
    this.addStaticBox("CoffeeTable_Top", -6, 0.5, 2.1, 2.2, 0.1, 1.15, woodLight, {
      climbable: true,
      hideClearanceY: 0.44
    });
    for (const lx of [-6.95, -5.05]) {
      for (const lz of [1.62, 2.58]) {
        this.addStaticBox(`CoffeeLeg_${lx}_${lz}`, lx, 0.22, lz, 0.09, 0.44, 0.09, woodDark);
      }
    }
    this.addStaticBox("SideTable_Top", -8.4, 0.72, 5.1, 1.1, 0.1, 1, woodLight, {
      climbable: true,
      hideClearanceY: 0.65
    });
    for (const lx of [-8.85, -7.95]) {
      for (const lz of [4.68, 5.52]) {
        this.addStaticBox(`SideLeg_${lx}_${lz}`, lx, 0.34, lz, 0.08, 0.68, 0.08, woodDark);
      }
    }
    this.addStaticBox("Shelf_Back", -11.45, 1.48, 4.8, 0.14, 2.96, 3, woodDark, {
      losBlock: true,
      camBlock: true
    });
    this.addStaticBox("Shelf_SideN", -10.75, 1.48, 3.35, 1.3, 2.96, 0.12, woodDark, { losBlock: true });
    this.addStaticBox("Shelf_SideS", -10.75, 1.48, 6.25, 1.3, 2.96, 0.12, woodDark, { losBlock: true });
    this.addStaticBox("Shelf_Step1", -10.55, 1.12, 5.3, 1.45, 0.1, 1.6, woodLight, {
      climbable: true,
      restricted: true
    });
    this.addStaticBox("Shelf_Step2", -10.55, 1.92, 4.3, 1.45, 0.1, 1.6, woodLight, {
      climbable: true,
      restricted: true
    });
    this.addStaticBox("Shelf_Top", -10.75, 2.82, 4.8, 1.38, 0.12, 2.9, woodLight, {
      climbable: true,
      restricted: true
    });
    this.addVisualBox("PerchCushion", -10.75, 2.92, 4.8, 0.85, 0.08, 0.85, new THREE.MeshStandardMaterial({ color: 16032353, roughness: 0.85 }));
    this.addStaticBox("TV_Console", -11, 0.36, -2, 0.9, 0.72, 2.8, woodDark, { climbable: true });
    this.addStaticBox("TV_Screen", -11.2, 1.18, -2, 0.12, 0.82, 1.5, tvMat);
    this.addStaticBox("Fireplace_Hearth", -6, 0.18, -8, 2.8, 0.36, 1.1, stoneMat, { climbable: true });
    this.addStaticBox("Fireplace_Body", -6, 1.85, -8.5, 2.2, 3.7, 0.8, stoneMat, { losBlock: true });
    this.addVisualBox("Fireplace_Embers", -6, 0.56, -8.12, 0.9, 0.35, 0.25, emberMat);
    this.addStaticBox("Fireplace_Mantle", -6, 1.32, -8.02, 2.5, 0.12, 0.72, woodDark, {
      climbable: true,
      restricted: true
    });
    this.addStaticBox("Ottoman", -4.1, 0.27, -7.2, 0.85, 0.54, 0.85, cushionMat, { climbable: true });
  }
  buildKitchenAndDining() {
    const counterWood = new THREE.MeshStandardMaterial({ color: 14923912, roughness: 0.58 });
    const cabinetMat = new THREE.MeshStandardMaterial({ color: 6065016, roughness: 0.72 });
    const fridgeMat = new THREE.MeshStandardMaterial({ color: 15920612, roughness: 0.35 });
    const diningWood = new THREE.MeshStandardMaterial({ color: 10906433, roughness: 0.62 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 14253384, roughness: 0.7 });
    this.addStaticBox("DiningTable_Top", 4.5, 0.85, -3.5, 2.4, 0.1, 1.5, diningWood, {
      climbable: true,
      restricted: true,
      hideClearanceY: 0.78
    });
    for (const lx of [3.42, 5.58]) {
      for (const lz of [-4.15, -2.85]) {
        this.addStaticBox(`DiningLeg_${lx}_${lz}`, lx, 0.4, lz, 0.1, 0.8, 0.1, diningWood);
      }
    }
    const chairPos = [
      [3.1, -3.5],
      [4.5, -2.35],
      [4.5, -4.65]
    ];
    chairPos.forEach(([cx, cz], i) => {
      this.addStaticBox(`DiningChair_${i}`, cx, 0.46, cz, 0.62, 0.1, 0.62, chairMat, {
        climbable: true,
        hideClearanceY: 0.4
      });
      this.addStaticBox(`DiningChairLegs_${i}`, cx, 0.21, cz, 0.48, 0.42, 0.48, diningWood);
    });
    this.addStaticBox("BayWindow_Bench", 4.5, 0.62, -6.4, 1.4, 0.12, 0.8, chairMat, { climbable: true });
    this.addStaticBox("BayWindow_Sill", 4.5, 1.28, -8.45, 3.2, 0.12, 0.95, counterWood, {
      climbable: true,
      restricted: true
    });
    this.addStaticBox("Kitchen_Cabinet", 11.15, 0.48, -2.8, 1.5, 0.96, 6, cabinetMat, { losBlock: true });
    this.addStaticBox("Kitchen_CounterTop", 11.05, 1, -2.8, 1.7, 0.1, 6.1, counterWood, {
      climbable: true,
      restricted: true
    });
    this.addStaticBox("Kitchen_Stool", 9.65, 0.27, -2.2, 0.72, 0.54, 0.72, chairMat, { climbable: true });
    this.addStaticBox("Kitchen_SpiceShelf", 11.15, 1.62, -5.2, 1.35, 0.12, 1.15, counterWood, {
      climbable: true,
      restricted: true
    });
    this.addStaticBox("Fridge", 11.1, 1.16, -7.2, 1.45, 2.32, 1.45, fridgeMat, {
      climbable: true,
      restricted: true,
      losBlock: true,
      camBlock: true
    });
  }
  buildHallwayAndStudy() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 11630408, roughness: 0.66 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 9263159, roughness: 0.64 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 14264432, roughness: 0.88 });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 16047272, roughness: 0.6 });
    const benchMat = new THREE.MeshStandardMaterial({ color: 7575691, roughness: 0.78 });
    this.addStaticBox("ShoeBench_Top", 3.2, 0.48, 8.1, 2.1, 0.1, 0.75, benchMat, {
      climbable: true,
      hideClearanceY: 0.4
    });
    this.addStaticBox("ShoeBench_LegL", 2.25, 0.22, 8.1, 0.12, 0.44, 0.65, woodMat);
    this.addStaticBox("ShoeBench_LegR", 4.15, 0.22, 8.1, 0.12, 0.44, 0.65, woodMat);
    this.addStaticBox("StudyDesk_Top", 9.8, 0.84, 7.2, 2.2, 0.1, 1.2, deskMat, {
      climbable: true,
      restricted: true,
      hideClearanceY: 0.76
    });
    this.addStaticBox("StudyDesk_LegL", 8.82, 0.4, 7.2, 0.12, 0.8, 1.05, woodMat);
    this.addStaticBox("StudyDesk_LegR", 10.78, 0.4, 7.2, 0.12, 0.8, 1.05, woodMat);
    const studyChair = this.addStaticBox("StudyChair", 9.6, 0.48, 5.9, 0.72, 0.12, 0.72, benchMat, {
      climbable: true
    });
    this.addStaticBox("StudyChairBase", 9.6, 0.22, 5.9, 0.3, 0.44, 0.3, deskMat);
    this.scratchTargets.push({
      id: "scratch_study_chair",
      label: "Study Chair",
      position: new THREE.Vector3(9.6, 0.56, 5.9),
      radius: 1,
      points: 35,
      cooldown: 0,
      mesh: studyChair
    });
    this.addStaticBox("Box_Low", 9.5, 0.32, 3.6, 1.1, 0.64, 1.1, boxMat, {
      climbable: true,
      losBlock: true
    });
    this.addVisualBox("Box_Low_Tape", 9.5, 0.65, 3.6, 1.1, 0.01, 0.14, tapeMat);
    this.addStaticBox("Box_Mid", 10.6, 0.62, 3.5, 1.15, 1.24, 1.15, boxMat, {
      climbable: true,
      losBlock: true
    });
    const topFort = this.addStaticBox("Box_Fort_Top", 10.6, 0.92, 2.2, 1.35, 1.84, 1.35, boxMat, {
      climbable: true,
      losBlock: true
    });
    this.scratchTargets.push({
      id: "scratch_box_fort",
      label: "Cardboard Box",
      position: new THREE.Vector3(9.5, 0.66, 3.6),
      radius: 1.1,
      points: 35,
      cooldown: 0,
      mesh: topFort
    });
  }
  buildSecretSpots() {
    const defs = [
      {
        id: "secret_bookshelf",
        name: "Sunny Bookshelf Perch",
        room: "Living Room",
        hint: "Climb Sofa \u2192 Side Table \u2192 Bookshelf shelves",
        position: new THREE.Vector3(-10.75, 2.92, 4.8),
        radius: 0.95,
        points: 150
      },
      {
        id: "secret_fridge",
        name: "Top-of-Fridge Treat Stash",
        room: "Kitchen",
        hint: "Hop Stool \u2192 Counter \u2192 Spice Shelf \u2192 Fridge Top",
        position: new THREE.Vector3(11.1, 2.38, -7.2),
        radius: 0.95,
        points: 175
      },
      {
        id: "secret_window",
        name: "Garden Bay Window Sill",
        room: "Dining Area",
        hint: "Jump Dining Chair \u2192 Window Bench \u2192 Sunny Sill",
        position: new THREE.Vector3(4.5, 1.38, -8.45),
        radius: 1,
        points: 140
      },
      {
        id: "secret_boxfort",
        name: "Cardboard Box Fort",
        room: "Hallway Nook",
        hint: "Scale the stacked moving boxes near the Study",
        position: new THREE.Vector3(10.6, 1.88, 2.2),
        radius: 0.95,
        points: 150
      },
      {
        id: "secret_mantle",
        name: "Fireplace Mantle Trophy Ledge",
        room: "Living Room",
        hint: "Hop Ottoman \u2192 Fireplace Mantle",
        position: new THREE.Vector3(-6, 1.4, -8.02),
        radius: 0.95,
        points: 140
      }
    ];
    const starMat = new THREE.MeshStandardMaterial({
      color: 16766797,
      emissive: 16755229,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 16771744,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.secretSpots = defs.map((d) => {
      const markerGroup = new THREE.Group();
      markerGroup.position.copy(d.position);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMat);
      star.position.y = 0.42;
      markerGroup.add(star);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.2, 12, 1, true), beamMat);
      beam.position.y = 0.6;
      markerGroup.add(beam);
      this.sunbeamMeshes.push(beam);
      this.group.add(markerGroup);
      return {
        ...d,
        found: false,
        markerGroup
      };
    });
  }
  spawnProps() {
    const placements = [
      // Living room Coffee Table
      { kind: "vase", x: -5.95, y: 0.56, z: 2.08 },
      { kind: "mug", x: -6.75, y: 0.56, z: 1.82 },
      { kind: "mug", x: -5.32, y: 0.56, z: 2.28 },
      { kind: "book", x: -6.55, y: 0.56, z: 2.42, color: 14244172 },
      { kind: "yarn", x: -4.8, y: 0.14, z: 1.1, color: 15093101 },
      // Living room Side Table & Bookshelf
      { kind: "mug", x: -8.12, y: 0.78, z: 4.82 },
      { kind: "plant_pot", x: -8.62, y: 0.78, z: 5.32 },
      { kind: "vase", x: -10.45, y: 1.18, z: 5.5 },
      { kind: "book", x: -10.55, y: 1.18, z: 4.9, color: 3903141 },
      { kind: "book", x: -10.55, y: 1.98, z: 4.5, color: 16032353 },
      { kind: "treat_jar", x: -10.45, y: 1.98, z: 3.9 },
      // TV Console & Fireplace Mantle
      { kind: "plant_pot", x: -10.9, y: 0.73, z: -0.95 },
      { kind: "vase", x: -10.9, y: 0.73, z: -3.05 },
      { kind: "yarn", x: -8.8, y: 0.14, z: -1.8, color: 5420936 },
      { kind: "vase", x: -6.7, y: 1.39, z: -8 },
      { kind: "plant_pot", x: -5.3, y: 1.39, z: -8 },
      // Kitchen Dining Table & Window Sill
      { kind: "vase", x: 4.5, y: 0.91, z: -3.5 },
      { kind: "mug", x: 3.85, y: 0.91, z: -3.15 },
      { kind: "mug", x: 5.1, y: 0.91, z: -3.85 },
      { kind: "cereal", x: 4.95, y: 0.91, z: -3.1, color: 16169275 },
      { kind: "bowl", x: 3.95, y: 0.91, z: -3.85, color: 7389619 },
      { kind: "plant_pot", x: 3.5, y: 1.35, z: -8.45 },
      { kind: "plant_pot", x: 5.5, y: 1.35, z: -8.45 },
      // Kitchen Counter & Fridge Top
      { kind: "treat_jar", x: 10.9, y: 1.06, z: -1.2 },
      { kind: "mug", x: 10.85, y: 1.06, z: -2.1 },
      { kind: "bowl", x: 10.95, y: 1.06, z: -3, color: 15167313 },
      { kind: "cereal", x: 11, y: 1.06, z: -4.1, color: 5546239 },
      { kind: "treat_jar", x: 11, y: 1.69, z: -5.2 },
      { kind: "treat_jar", x: 11.1, y: 2.33, z: -7.2 },
      // Hallway & Study
      { kind: "slipper", x: 2.7, y: 0.08, z: 7.4, color: 7114413 },
      { kind: "slipper", x: 3.3, y: 0.08, z: 7.35, color: 7114413 },
      { kind: "mug", x: 9.2, y: 0.9, z: 7.1 },
      { kind: "book", x: 10.2, y: 0.9, z: 7.3, color: 10182117 },
      { kind: "plant_pot", x: 10.5, y: 0.9, z: 6.95 },
      { kind: "yarn", x: 10.6, y: 1.98, z: 2.2, color: 16758531 }
    ];
    placements.forEach((p, idx) => {
      this.createProp(idx, p.kind, p.x, p.y, p.z, p.color);
    });
  }
  createProp(index, kind, x, y, z, colorHex) {
    let mesh;
    let halfExtents = new THREE.Vector3(0.12, 0.14, 0.12);
    let fragile = false;
    let draggable = false;
    let points = 30;
    let shardColor = colorHex ?? 5022653;
    let isSphere = false;
    let sphereRadius = 0.14;
    if (kind === "vase" || kind === "treat_jar" || kind === "plant_pot" || kind === "mug") {
      const tpl = this.modelTemplates.get(kind);
      mesh = tpl ? tpl.clone() : new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 8));
      fragile = true;
      if (kind === "vase") {
        halfExtents.set(0.13, 0.21, 0.13);
        points = 75;
        shardColor = 4431544;
      } else if (kind === "treat_jar") {
        halfExtents.set(0.13, 0.18, 0.13);
        points = 85;
        shardColor = 11002859;
      } else if (kind === "plant_pot") {
        halfExtents.set(0.15, 0.22, 0.15);
        points = 65;
        shardColor = 13200197;
      } else {
        halfExtents.set(0.08, 0.08, 0.08);
        points = 50;
        shardColor = 16239683;
      }
    } else if (kind === "yarn") {
      isSphere = true;
      sphereRadius = 0.14;
      draggable = true;
      points = 25;
      const mat = new THREE.MeshStandardMaterial({ color: colorHex ?? 15093101, roughness: 0.9 });
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(sphereRadius, 1), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    } else if (kind === "book") {
      halfExtents.set(0.16, 0.04, 0.12);
      points = 30;
      const g = new THREE.Group();
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.08, 0.24),
        new THREE.MeshStandardMaterial({ color: colorHex ?? 14244172, roughness: 0.72 })
      );
      cover.castShadow = true;
      cover.receiveShadow = true;
      g.add(cover);
      mesh = g;
    } else if (kind === "cereal") {
      halfExtents.set(0.11, 0.16, 0.06);
      points = 35;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.32, 0.12),
        new THREE.MeshStandardMaterial({ color: colorHex ?? 16169275, roughness: 0.7 })
      );
      box.castShadow = true;
      box.receiveShadow = true;
      mesh = box;
    } else if (kind === "bowl") {
      halfExtents.set(0.14, 0.07, 0.14);
      fragile = true;
      points = 45;
      shardColor = colorHex ?? 7389619;
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.09, 0.13, 12),
        new THREE.MeshStandardMaterial({ color: shardColor, roughness: 0.35 })
      );
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      mesh = bowl;
    } else {
      halfExtents.set(0.14, 0.06, 0.09);
      draggable = true;
      points = 25;
      const slip = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.17),
        new THREE.MeshStandardMaterial({ color: colorHex ?? 7114413, roughness: 0.88 })
      );
      slip.castShadow = true;
      slip.receiveShadow = true;
      mesh = slip;
    }
    const spawnY = y + (isSphere ? sphereRadius : halfExtents.y) + 0.01;
    if (kind === "vase" || kind === "treat_jar" || kind === "plant_pot" || kind === "mug") {
      const wrapper = new THREE.Group();
      mesh.position.y = -halfExtents.y;
      wrapper.add(mesh);
      mesh = wrapper;
    }
    mesh.position.set(x, spawnY, z);
    this.group.add(mesh);
    const rbDesc = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, spawnY, z).setLinearDamping(0.35).setAngularDamping(0.45);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = isSphere ? RAPIER.ColliderDesc.ball(sphereRadius).setRestitution(0.55).setDensity(0.8) : RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z).setRestitution(0.25).setDensity(1.1);
    colDesc.setCollisionGroups(262149);
    const collider = this.world.createCollider(colDesc, body);
    this.props.push({
      id: `prop_${kind}_${index}`,
      kind,
      mesh,
      body,
      collider,
      fragile,
      draggable,
      points,
      broken: false,
      knocked: false,
      spawnPos: new THREE.Vector3(x, spawnY, z),
      spawnQuat: new THREE.Quaternion(),
      settleTimer: 0.8,
      lastHitTime: 0,
      shardColor
    });
  }
  resetAllProps() {
    for (const p of this.props) {
      p.broken = false;
      p.knocked = false;
      p.settleTimer = 0.8;
      p.mesh.visible = true;
      p.collider.setEnabled(true);
      p.body.setEnabled(true);
      p.body.setTranslation({ x: p.spawnPos.x, y: p.spawnPos.y, z: p.spawnPos.z }, true);
      p.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      p.mesh.position.copy(p.spawnPos);
      p.mesh.quaternion.copy(p.spawnQuat);
    }
    for (const s of this.scratchTargets) {
      s.cooldown = 0;
    }
  }
  updateVisuals(time) {
    for (const spot of this.secretSpots) {
      if (spot.markerGroup) {
        const star = spot.markerGroup.children[0];
        if (star) {
          star.rotation.y = time * 1.8;
          star.position.y = 0.42 + Math.sin(time * 2.5) * 0.08;
          star.visible = !spot.found;
        }
        const beam = spot.markerGroup.children[1];
        if (beam) {
          const mat = beam.material;
          mat.opacity = spot.found ? 0.05 : 0.15 + Math.sin(time * 2) * 0.04;
        }
      }
    }
  }
};

// src/humans.ts
import * as THREE2 from "three";
import { GLTFLoader as GLTFLoader2 } from "three/addons/loaders/GLTFLoader.js";
var HumanAgent = class {
  constructor(scene, cfg, audio) {
    this.cfg = cfg;
    this.audio = audio;
    this.position.copy(cfg.waypoints[0]);
    this.group.position.copy(this.position);
    this.group.name = `Human_${cfg.name}`;
    scene.add(this.group);
    const segs = 22;
    const halfFov = cfg.fovRad * 0.5;
    const coneGeo = new THREE2.CircleGeometry(cfg.viewDist, segs, Math.PI * 0.5 - halfFov, cfg.fovRad);
    coneGeo.rotateX(-Math.PI / 2);
    this.coneMat = new THREE2.MeshBasicMaterial({
      color: 16244628,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE2.DoubleSide
    });
    this.coneMesh = new THREE2.Mesh(coneGeo, this.coneMat);
    this.coneMesh.position.y = 0.028;
    this.group.add(this.coneMesh);
    const ringGeo = new THREE2.RingGeometry(0.45, 0.56, 20);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMesh = new THREE2.Mesh(ringGeo, this.coneMat);
    this.ringMesh.position.y = 0.03;
    this.group.add(this.ringMesh);
    this.badgeCanvas = document.createElement("canvas");
    this.badgeCanvas.width = 128;
    this.badgeCanvas.height = 128;
    this.badgeCtx = this.badgeCanvas.getContext("2d");
    this.badgeTex = new THREE2.CanvasTexture(this.badgeCanvas);
    this.badgeTex.colorSpace = THREE2.SRGBColorSpace;
    this.badgeSprite = new THREE2.Sprite(
      new THREE2.SpriteMaterial({ map: this.badgeTex, transparent: true, depthTest: false })
    );
    this.badgeSprite.position.set(0, 2.15, 0);
    this.badgeSprite.scale.set(0.55, 0.55, 0.55);
    this.badgeSprite.visible = false;
    this.group.add(this.badgeSprite);
  }
  cfg;
  audio;
  group = new THREE2.Group();
  state = "patrol";
  suspicion = 0;
  // 0..1
  position = new THREE2.Vector3();
  yaw = 0;
  model = null;
  hipPivot = null;
  headPivot = null;
  armL = null;
  armR = null;
  legL = null;
  legR = null;
  coneMesh;
  coneMat;
  ringMesh;
  badgeSprite;
  badgeCanvas;
  badgeCtx;
  badgeTex;
  wpIndex = 0;
  pauseTimer = 0;
  investigateTarget = null;
  investigateTimer = 0;
  alertLoseTimer = 0;
  walkPhase = 0;
  lastBadgeState = "";
  async load() {
    const loader = new GLTFLoader2();
    const gltf = await loader.loadAsync(this.cfg.modelUrl);
    const model = gltf.scene;
    const box = new THREE2.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) {
      model.position.y -= box.min.y;
    }
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.model = model;
    this.group.add(model);
    this.hipPivot = model.getObjectByName("HipPivot") ?? null;
    this.headPivot = model.getObjectByName("HeadPivot") ?? null;
    this.armL = model.getObjectByName("ArmL") ?? null;
    this.armR = model.getObjectByName("ArmR") ?? null;
    this.legL = model.getObjectByName("LegL") ?? null;
    this.legR = model.getObjectByName("LegR") ?? null;
  }
  hearNoise(pos) {
    const d = this.position.distanceTo(pos);
    if (d < 7.5 && this.state !== "alerted") {
      this.investigateTarget = pos.clone();
      this.investigateTimer = 4.2;
      this.state = "investigate";
      this.suspicion = Math.max(this.suspicion, 0.45);
    }
  }
  reset() {
    this.position.copy(this.cfg.waypoints[0]);
    this.group.position.copy(this.position);
    this.wpIndex = 0;
    this.state = "patrol";
    this.suspicion = 0;
    this.pauseTimer = 0.5;
    this.investigateTarget = null;
    this.alertLoseTimer = 0;
    this.updateVisuals();
  }
  update(dt, kittenPos, kittenHidden, kittenSneaking, kittenOnRestricted, kittenInSafeZone, hasLineOfSight) {
    let caught = false;
    let escaped = false;
    const toKitten = new THREE2.Vector3().subVectors(kittenPos, this.position);
    toKitten.y = 0;
    const dist = toKitten.length();
    const effectiveRange = kittenSneaking ? this.cfg.viewDist * 0.45 : this.cfg.viewDist;
    let canSee = false;
    if (!kittenHidden && !kittenInSafeZone && dist < effectiveRange) {
      const fwd = new THREE2.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const dir = dist > 1e-3 ? toKitten.clone().divideScalar(dist) : fwd;
      const angle = Math.acos(THREE2.MathUtils.clamp(fwd.dot(dir), -1, 1));
      const inCone = angle <= this.cfg.fovRad * 0.5 || dist < (kittenSneaking ? 0.85 : 1.35);
      if (inCone) {
        const eyeFrom = new THREE2.Vector3(this.position.x, 1.5, this.position.z);
        const targetTo = new THREE2.Vector3(kittenPos.x, kittenPos.y + 0.25, kittenPos.z);
        canSee = hasLineOfSight(eyeFrom, targetTo);
      }
    }
    if (canSee) {
      const rate = kittenOnRestricted ? 1.85 : kittenSneaking ? 0.42 : 0.72;
      this.suspicion = Math.min(1, this.suspicion + rate * dt);
      this.alertLoseTimer = 3.5;
      if (this.suspicion >= 1 && this.state !== "alerted") {
        this.state = "alerted";
        this.audio.play("human_alert", 0.08, 400);
      } else if (this.suspicion > 0.35 && this.state === "patrol") {
        this.state = "investigate";
        this.investigateTarget = kittenPos.clone();
        this.investigateTimer = 3;
      }
    } else {
      if (this.state === "alerted") {
        this.alertLoseTimer -= dt;
        if (this.alertLoseTimer <= 0) {
          this.state = "patrol";
          this.suspicion = 0.12;
          escaped = true;
        }
      } else {
        this.suspicion = Math.max(0, this.suspicion - 0.38 * dt);
        if (this.state === "investigate") {
          this.investigateTimer -= dt;
          if (this.investigateTimer <= 0) {
            this.state = "patrol";
            this.investigateTarget = null;
          }
        }
      }
    }
    let targetPos = null;
    let moveSpeed = this.cfg.speed;
    if (this.state === "alerted") {
      targetPos = kittenPos;
      moveSpeed = this.cfg.speed * 1.65;
      if (dist < 1.05 && Math.abs(kittenPos.y - this.position.y) < 1.35) {
        caught = true;
      }
    } else if (this.state === "investigate" && this.investigateTarget) {
      targetPos = this.investigateTarget;
      moveSpeed = this.cfg.speed * 1.15;
    } else {
      if (this.pauseTimer > 0) {
        this.pauseTimer -= dt;
      } else {
        targetPos = this.cfg.waypoints[this.wpIndex];
      }
    }
    let moving = false;
    if (targetPos) {
      const dx = targetPos.x - this.position.x;
      const dz = targetPos.z - this.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        moving = true;
        const step = Math.min(d, moveSpeed * dt);
        this.position.x += dx / d * step;
        this.position.z += dz / d * step;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, 7.5 * dt);
      } else if (this.state === "patrol") {
        this.wpIndex = (this.wpIndex + 1) % this.cfg.waypoints.length;
        this.pauseTimer = 1.4 + Math.random() * 1.2;
      }
    }
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    this.animateLimbs(dt, moving);
    this.updateVisuals();
    return { caught, escaped };
  }
  animateLimbs(dt, moving) {
    if (!this.model) return;
    if (moving) {
      this.walkPhase += dt * (this.state === "alerted" ? 11 : 6.5);
    }
    const swing = moving ? Math.sin(this.walkPhase) * (this.state === "alerted" ? 0.65 : 0.42) : 0;
    if (this.legL && this.legR) {
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
    }
    if (this.armL && this.armR) {
      if (this.state === "alerted") {
        this.armL.rotation.x = -1.6 + Math.sin(this.walkPhase * 1.4) * 0.45;
        this.armR.rotation.x = -1.6 - Math.sin(this.walkPhase * 1.4) * 0.45;
      } else {
        this.armL.rotation.x = -swing * 0.7;
        this.armR.rotation.x = swing * 0.7;
      }
    }
    if (this.hipPivot) {
      this.hipPivot.position.y = 0.84 + (moving ? Math.abs(Math.sin(this.walkPhase)) * 0.03 : 0);
    }
    if (this.headPivot) {
      this.headPivot.rotation.y = this.state === "investigate" ? Math.sin(performance.now() * 5e-3) * 0.35 : 0;
    }
  }
  updateVisuals() {
    if (this.state === "alerted") {
      this.coneMat.color.setHex(15680568);
      this.coneMat.opacity = 0.32;
    } else if (this.suspicion > 0.25) {
      this.coneMat.color.setHex(16230440);
      this.coneMat.opacity = 0.25;
    } else {
      this.coneMat.color.setHex(16245660);
      this.coneMat.opacity = 0.14;
    }
    const badgeKey = this.state === "alerted" ? "!" : this.suspicion > 0.28 ? "?" : "";
    this.badgeSprite.visible = badgeKey !== "";
    if (badgeKey && badgeKey !== this.lastBadgeState) {
      this.lastBadgeState = badgeKey;
      const ctx = this.badgeCtx;
      ctx.clearRect(0, 0, 128, 128);
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.fillStyle = badgeKey === "!" ? "#e53935" : "#f59e0b";
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#fff8eb";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 74px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeKey, 64, 68);
      this.badgeTex.needsUpdate = true;
    }
  }
};
var HumanManager = class {
  agents = [];
  constructor(scene, audio) {
    const maya = new HumanAgent(
      scene,
      {
        name: "Maya",
        modelUrl: "assets/models/human_maya.glb",
        waypoints: [
          new THREE2.Vector3(3.2, 0, 5.5),
          new THREE2.Vector3(-2.5, 0, 7.2),
          new THREE2.Vector3(-8.5, 0, 6.2),
          new THREE2.Vector3(-8.8, 0, -4.5)
        ],
        speed: 1.5,
        fovRad: 76 * Math.PI / 180,
        viewDist: 6
      },
      audio
    );
    const leo = new HumanAgent(
      scene,
      {
        name: "Leo",
        modelUrl: "assets/models/human_leo.glb",
        waypoints: [
          new THREE2.Vector3(6.2, 0, -5.2),
          new THREE2.Vector3(3.2, 0, -2.8),
          new THREE2.Vector3(9.2, 0, -1.8),
          new THREE2.Vector3(8.5, 0, -6.5)
        ],
        speed: 1.45,
        fovRad: 76 * Math.PI / 180,
        viewDist: 5.8
      },
      audio
    );
    this.agents.push(maya, leo);
  }
  async loadAll() {
    await Promise.all(this.agents.map((a) => a.load()));
  }
  notifyNoise(pos) {
    for (const a of this.agents) {
      a.hearNoise(pos);
    }
  }
  reset() {
    for (const a of this.agents) a.reset();
  }
  update(dt, kittenPos, kittenHidden, kittenSneaking, kittenOnRestricted, kittenInSafeZone, hasLineOfSight) {
    let caught = false;
    let escaped = false;
    for (const a of this.agents) {
      const res = a.update(
        dt,
        kittenPos,
        kittenHidden,
        kittenSneaking,
        kittenOnRestricted,
        kittenInSafeZone,
        hasLineOfSight
      );
      if (res.caught) caught = true;
      if (res.escaped) escaped = true;
    }
    return { caught, escaped };
  }
  getInfo() {
    return this.agents.map((a) => ({
      name: a.cfg.name,
      state: a.state,
      suspicion: Number(a.suspicion.toFixed(2)),
      x: Number(a.position.x.toFixed(2)),
      z: Number(a.position.z.toFixed(2))
    }));
  }
};

// src/kitten.ts
import * as THREE3 from "three";
import RAPIER2 from "@dimforge/rapier3d-compat";
import { GLTFLoader as GLTFLoader3 } from "three/addons/loaders/GLTFLoader.js";
var KittenController = class {
  constructor(scene, world, audio, particles) {
    this.world = world;
    this.audio = audio;
    this.particles = particles;
    this.group.name = "Kitten";
    this.group.position.copy(this.position);
    scene.add(this.group);
    this.mouthAnchor.position.set(0, 0.27, 0.36);
    this.group.add(this.mouthAnchor);
    const arcGeo = new THREE3.RingGeometry(0.28, 0.42, 14, 1, -0.9, 1.8);
    arcGeo.rotateX(-Math.PI / 2);
    const arcMat = new THREE3.MeshBasicMaterial({
      color: 16774876,
      transparent: true,
      opacity: 0.72,
      side: THREE3.DoubleSide,
      depthWrite: false
    });
    this.swatArc = new THREE3.Mesh(arcGeo, arcMat);
    this.swatArc.position.set(0, 0.28, 0.35);
    this.swatArc.visible = false;
    this.group.add(this.swatArc);
    const shadowGeo = new THREE3.CircleGeometry(0.28, 16);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE3.MeshBasicMaterial({
      color: 2758669,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    this.shadowBlob = new THREE3.Mesh(shadowGeo, shadowMat);
    this.shadowBlob.position.y = 0.015;
    scene.add(this.shadowBlob);
    this.controller = this.world.createCharacterController(0.02);
    this.controller.enableAutostep(0.26, 0.14, true);
    this.controller.enableSnapToGround(0.24);
    this.controller.setMaxSlopeClimbAngle(48 * Math.PI / 180);
    this.controller.setMinSlopeSlideAngle(55 * Math.PI / 180);
    const rbDesc = RAPIER2.RigidBodyDesc.kinematicPositionBased().setTranslation(
      this.position.x,
      this.position.y + this.radius + this.halfHeight,
      this.position.z
    );
    this.body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER2.ColliderDesc.capsule(this.halfHeight, this.radius).setCollisionGroups(131073);
    this.collider = this.world.createCollider(colDesc, this.body);
  }
  world;
  audio;
  particles;
  group = new THREE3.Group();
  position = new THREE3.Vector3(-4.5, 0.02, 2.2);
  velocity = new THREE3.Vector3();
  yaw = Math.PI * 0.15;
  grounded = true;
  sneaking = false;
  swatTimer = 0;
  mouthAnchor = new THREE3.Object3D();
  modelRoot = null;
  bodyPivot = null;
  headPivot = null;
  tailPivot = null;
  tailTipPivot = null;
  legFL = null;
  legFR = null;
  legBL = null;
  legBR = null;
  shadowBlob;
  swatArc;
  controller;
  body;
  collider;
  walkPhase = 0;
  idlePhase = 0;
  coyoteTimer = 0;
  jumpBufferTimer = 0;
  wasGrounded = true;
  stepDustTimer = 0;
  happyPurrTimer = 0;
  radius = 0.21;
  halfHeight = 0.12;
  async loadModel() {
    const loader = new GLTFLoader3();
    const gltf = await loader.loadAsync("assets/models/kitten.glb");
    const model = gltf.scene;
    const box = new THREE3.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) {
      model.position.y -= box.min.y;
    }
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.modelRoot = model;
    this.group.add(model);
    this.bodyPivot = model.getObjectByName("BodyPivot") ?? null;
    this.headPivot = model.getObjectByName("HeadPivot") ?? null;
    this.tailPivot = model.getObjectByName("TailPivot") ?? null;
    this.tailTipPivot = model.getObjectByName("TailTipPivot") ?? null;
    this.legFL = model.getObjectByName("LegFL") ?? null;
    this.legFR = model.getObjectByName("LegFR") ?? null;
    this.legBL = model.getObjectByName("LegBL") ?? null;
    this.legBR = model.getObjectByName("LegBR") ?? null;
  }
  teleport(pos, yaw) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    if (yaw !== void 0) this.yaw = yaw;
    this.body.setNextKinematicTranslation({
      x: this.position.x,
      y: this.position.y + this.radius + this.halfHeight,
      z: this.position.z
    });
    this.body.setTranslation(
      {
        x: this.position.x,
        y: this.position.y + this.radius + this.halfHeight,
        z: this.position.z
      },
      true
    );
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }
  triggerSwat() {
    if (this.swatTimer > 0.12) return;
    this.swatTimer = 0.28;
    this.audio.play("swat", 0.12, 90);
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    this.velocity.x += fwdX * 1.8;
    this.velocity.z += fwdZ * 1.8;
  }
  triggerHappyPurr() {
    this.happyPurrTimer = 1.2;
    this.audio.play("purr", 0.04, 500);
  }
  getSwatOrigin() {
    return new THREE3.Vector3(
      this.position.x + Math.sin(this.yaw) * 0.55,
      this.position.y + (this.sneaking ? 0.22 : 0.34),
      this.position.z + Math.cos(this.yaw) * 0.55
    );
  }
  isHiddenUnderFurniture(boxes) {
    if (!this.sneaking) return false;
    for (const b of boxes) {
      if (b.hideClearanceY !== void 0 && this.position.x >= b.minX - 0.15 && this.position.x <= b.maxX + 0.15 && this.position.z >= b.minZ - 0.15 && this.position.z <= b.maxZ + 0.15 && this.position.y < b.hideClearanceY) {
        return true;
      }
    }
    return false;
  }
  isOnRestrictedSurface(boxes) {
    if (this.position.y < 0.72) return false;
    for (const b of boxes) {
      if (b.restricted && this.position.x >= b.minX - 0.1 && this.position.x <= b.maxX + 0.1 && this.position.z >= b.minZ - 0.1 && this.position.z <= b.maxZ + 0.1 && Math.abs(this.position.y - b.maxY) < 0.35) {
        return true;
      }
    }
    return false;
  }
  update(dt, cameraYaw, input) {
    this.sneaking = input.sneakHeld;
    if (input.meowPressed) {
      this.audio.playMeow();
    }
    if (input.swatPressed) {
      this.triggerSwat();
    }
    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.14;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    if (this.grounded) {
      this.coyoteTimer = 0.14;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    const camFwdX = -Math.sin(cameraYaw);
    const camFwdZ = -Math.cos(cameraYaw);
    const camRightX = Math.cos(cameraYaw);
    const camRightZ = -Math.sin(cameraYaw);
    let dirX = camRightX * input.moveX + camFwdX * input.moveZ;
    let dirZ = camRightZ * input.moveX + camFwdZ * input.moveZ;
    const mag = Math.hypot(dirX, dirZ);
    if (mag > 1e-3) {
      dirX /= mag;
      dirZ /= mag;
    }
    const maxSpeed = this.sneaking ? 2.55 : 5.45;
    const targetVx = dirX * maxSpeed * Math.min(1, mag);
    const targetVz = dirZ * maxSpeed * Math.min(1, mag);
    const accel = this.grounded ? 18 : 9;
    this.velocity.x += (targetVx - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (targetVz - this.velocity.z) * Math.min(1, accel * dt);
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.velocity.y = this.sneaking ? 5.2 : 6.45;
      if (mag > 0.1 && !this.sneaking) {
        this.velocity.x += dirX * 1.45;
        this.velocity.z += dirZ * 1.45;
      }
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.audio.play("jump", 0.1);
      this.particles.spawnDust(this.position, 5);
    }
    this.velocity.y -= 16.5 * dt;
    if (this.velocity.y < -18) this.velocity.y = -18;
    const desiredMovement = {
      x: this.velocity.x * dt,
      y: this.velocity.y * dt,
      z: this.velocity.z * dt
    };
    this.controller.computeColliderMovement(this.collider, desiredMovement, RAPIER2.QueryFilterFlags.EXCLUDE_DYNAMIC);
    const corrected = this.controller.computedMovement();
    const curT = this.body.translation();
    const nextX = curT.x + corrected.x;
    const nextY = curT.y + corrected.y;
    const nextZ = curT.z + corrected.z;
    this.body.setNextKinematicTranslation({ x: nextX, y: nextY, z: nextZ });
    this.grounded = this.controller.computedGrounded();
    if (this.grounded && this.velocity.y < 0) {
      if (!this.wasGrounded && this.velocity.y < -3.5) {
        this.audio.play("land", 0.12);
        this.particles.spawnDust(this.position, 4);
      }
      this.velocity.y = -0.5;
    }
    this.wasGrounded = this.grounded;
    if (desiredMovement.y > 0 && corrected.y < desiredMovement.y * 0.25) {
      this.velocity.y = 0;
    }
    this.position.set(nextX, nextY - (this.radius + this.halfHeight), nextZ);
    this.group.position.copy(this.position);
    if (mag > 0.08) {
      const targetYaw = Math.atan2(dirX, dirZ);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, 14 * dt);
    }
    this.group.rotation.y = this.yaw;
    const shadowRay = new RAPIER2.Ray(
      { x: this.position.x, y: this.position.y + 0.15, z: this.position.z },
      { x: 0, y: -1, z: 0 }
    );
    const hit = this.world.castRay(
      shadowRay,
      6,
      true,
      RAPIER2.QueryFilterFlags.EXCLUDE_DYNAMIC,
      void 0,
      this.collider
    );
    const groundY = hit ? this.position.y + 0.15 - hit.timeOfImpact : 0;
    const heightAbove = Math.max(0, this.position.y - groundY);
    this.shadowBlob.position.set(this.position.x, groundY + 0.018, this.position.z);
    const shadowScale = Math.max(0.45, 1 - heightAbove * 0.28);
    this.shadowBlob.scale.setScalar(shadowScale);
    this.shadowBlob.material.opacity = Math.max(0.1, 0.28 - heightAbove * 0.08);
    if (this.swatTimer > 0) {
      this.swatTimer = Math.max(0, this.swatTimer - dt);
      this.swatArc.visible = true;
      const p = 1 - this.swatTimer / 0.28;
      this.swatArc.rotation.y = (p - 0.5) * 1.4;
      this.swatArc.scale.setScalar(0.85 + p * 0.35);
      this.swatArc.material.opacity = Math.sin(p * Math.PI) * 0.8;
    } else {
      this.swatArc.visible = false;
    }
    if (this.happyPurrTimer > 0) this.happyPurrTimer = Math.max(0, this.happyPurrTimer - dt);
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.grounded && horizSpeed > 2.2 && !this.sneaking) {
      this.stepDustTimer -= dt;
      if (this.stepDustTimer <= 0) {
        this.stepDustTimer = 0.22;
        this.particles.spawnDust(this.position, 2);
      }
    }
    this.animateRig(dt, horizSpeed);
  }
  animateRig(dt, horizSpeed) {
    if (!this.modelRoot) return;
    this.idlePhase += dt * 2.4;
    const crouchScaleY = this.sneaking ? 0.72 : 1;
    const crouchScaleXZ = this.sneaking ? 1.07 : 1;
    this.modelRoot.scale.lerp(new THREE3.Vector3(crouchScaleXZ, crouchScaleY, crouchScaleXZ), Math.min(1, dt * 14));
    if (horizSpeed > 0.25 && this.grounded) {
      this.walkPhase += dt * (this.sneaking ? 8 : 12.5);
    }
    const moving = horizSpeed > 0.25 && this.grounded;
    const stride = moving ? Math.sin(this.walkPhase) * (this.sneaking ? 0.42 : 0.68) : 0;
    const strideAlt = moving ? Math.sin(this.walkPhase + Math.PI * 0.85) * (this.sneaking ? 0.42 : 0.68) : 0;
    if (this.legFL && this.legFR && this.legBL && this.legBR) {
      if (!this.grounded) {
        this.legFL.rotation.x = -0.65;
        this.legFR.rotation.x = -0.55;
        this.legBL.rotation.x = 0.65;
        this.legBR.rotation.x = 0.55;
      } else {
        this.legFL.rotation.x = stride;
        this.legBR.rotation.x = -stride;
        this.legFR.rotation.x = strideAlt;
        this.legBL.rotation.x = -strideAlt;
      }
    }
    if (this.swatTimer > 0 && this.legFR) {
      const t = 1 - this.swatTimer / 0.28;
      const swing = Math.sin(t * Math.PI);
      this.legFR.rotation.x = -1.45 * swing;
      this.legFR.rotation.z = 0.45 * swing;
    } else if (this.legFR) {
      this.legFR.rotation.z = 0;
    }
    if (this.bodyPivot) {
      const bob = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.025 : Math.sin(this.idlePhase) * 8e-3;
      this.bodyPivot.position.y = 0.24 + bob;
      this.bodyPivot.rotation.x = !this.grounded ? THREE3.MathUtils.clamp(-this.velocity.y * 0.06, -0.35, 0.35) : 0;
      this.bodyPivot.rotation.z = this.swatTimer > 0 ? Math.sin(this.swatTimer / 0.28 * Math.PI) * -0.18 : 0;
    }
    if (this.headPivot) {
      this.headPivot.rotation.z = this.happyPurrTimer > 0 ? Math.sin(this.idlePhase * 2.5) * 0.14 : Math.sin(this.idlePhase * 0.5) * 0.05;
      this.headPivot.rotation.x = this.sneaking ? 0.18 : 0;
    }
    if (this.tailPivot) {
      const wagSpeed = this.happyPurrTimer > 0 ? 5.5 : 2.1;
      this.tailPivot.rotation.y = Math.sin(this.idlePhase * wagSpeed) * 0.28;
      this.tailPivot.rotation.x = this.sneaking ? -0.25 : 0.12 + Math.cos(this.idlePhase) * 0.08;
    }
    if (this.tailTipPivot) {
      this.tailTipPivot.rotation.y = Math.sin(this.idlePhase * 2.4 - 0.7) * 0.32;
    }
  }
};

// src/particles.ts
import * as THREE4 from "three";
var ParticleSystem = class {
  particles = [];
  group = new THREE4.Group();
  geoChip = new THREE4.OctahedronGeometry(0.055, 0);
  geoFluff = new THREE4.IcosahedronGeometry(0.06, 0);
  geoSparkle = new THREE4.OctahedronGeometry(0.05, 0);
  constructor(scene) {
    this.group.name = "Particles";
    scene.add(this.group);
  }
  spawnBurst(origin, count, colorHex, opts) {
    const speed = opts?.speed ?? 3.2;
    const upBoost = opts?.upBoost ?? 2.6;
    const gravity = opts?.gravity ?? 12;
    const scale = opts?.scale ?? 1;
    const maxLife = opts?.life ?? 0.65;
    const shape = opts?.shape ?? "chip";
    const geo = shape === "fluff" ? this.geoFluff : shape === "sparkle" ? this.geoSparkle : this.geoChip;
    const mat = new THREE4.MeshStandardMaterial({
      color: colorHex,
      roughness: opts?.emissive ? 0.3 : 0.65,
      emissive: opts?.emissive ? new THREE4.Color(colorHex) : new THREE4.Color(0),
      emissiveIntensity: opts?.emissive ? 0.8 : 0,
      transparent: true,
      opacity: 1
    });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE4.Mesh(geo, mat);
      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.16;
      mesh.position.y += Math.random() * 0.12;
      mesh.position.z += (Math.random() - 0.5) * 0.16;
      const s = scale * (0.65 + Math.random() * 0.7);
      mesh.scale.setScalar(s);
      mesh.castShadow = shape === "chip";
      this.group.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        mesh,
        vel: new THREE4.Vector3(
          Math.cos(angle) * horiz,
          upBoost * (0.6 + Math.random() * 0.7),
          Math.sin(angle) * horiz
        ),
        rotVel: new THREE4.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
        life: maxLife * (0.75 + Math.random() * 0.45),
        maxLife,
        gravity,
        startScale: s,
        fadeOut: true
      });
    }
  }
  spawnDust(origin, count = 5) {
    this.spawnBurst(origin, count, 16246735, {
      speed: 1.1,
      upBoost: 0.7,
      gravity: 1.5,
      scale: 0.85,
      life: 0.38,
      shape: "fluff"
    });
  }
  spawnShatter(origin, colorHex) {
    this.spawnBurst(origin, 16, colorHex, {
      speed: 3.8,
      upBoost: 3.2,
      gravity: 15,
      scale: 1.15,
      life: 0.78,
      shape: "chip"
    });
  }
  spawnScratch(origin) {
    this.spawnBurst(origin, 9, 16773332, {
      speed: 2.2,
      upBoost: 1.8,
      gravity: 6.5,
      scale: 0.9,
      life: 0.48,
      shape: "fluff"
    });
  }
  spawnSecretSparkles(origin) {
    this.spawnBurst(origin, 22, 16766287, {
      speed: 2.8,
      upBoost: 3.4,
      gravity: 3.2,
      scale: 1.25,
      life: 1.1,
      shape: "sparkle",
      emissive: true
    });
  }
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.03) {
        p.mesh.position.y = 0.03;
        p.vel.y = Math.abs(p.vel.y) * 0.35;
        p.vel.x *= 0.75;
        p.vel.z *= 0.75;
      }
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const t = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.startScale * (0.35 + 0.65 * t));
    }
  }
  clear() {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
    }
    this.particles.length = 0;
  }
};

// src/platform.ts
var DEFAULT_PROGRESS = {
  schemaVersion: 1,
  bestScore: 0,
  discoveredSecrets: [],
  muted: false
};
var STORAGE_KEY = "paws_and_clutter_progress_v1";
var memoryFallback = /* @__PURE__ */ new Map();
function safeLocalGet(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}
function safeLocalSet(key, val) {
  memoryFallback.set(key, val);
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
  }
}
async function loadProgress() {
  const storage = window.pillowfort?.storage;
  let raw = null;
  try {
    if (storage) {
      raw = await Promise.race([
        storage.get(STORAGE_KEY, null),
        new Promise((resolve) => setTimeout(() => resolve(null), 500))
      ]);
    } else {
      raw = safeLocalGet(STORAGE_KEY);
    }
  } catch {
    raw = null;
  }
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_PROGRESS);
  }
  const obj = raw;
  return {
    schemaVersion: 1,
    bestScore: Number.isFinite(obj.bestScore) && obj.bestScore >= 0 ? obj.bestScore : 0,
    discoveredSecrets: Array.isArray(obj.discoveredSecrets) ? obj.discoveredSecrets.filter((x) => typeof x === "string") : [],
    muted: Boolean(obj.muted)
  };
}
async function saveProgress(data) {
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      await storage.set(STORAGE_KEY, data);
      return;
    } catch {
    }
  }
  safeLocalSet(STORAGE_KEY, data);
}
function registerAutoSave(getter) {
  const storage = window.pillowfort?.storage;
  if (storage?.onAutoSave) {
    return storage.onAutoSave(
      () => ({ [STORAGE_KEY]: getter() }),
      { intervalMs: 1e4 }
    );
  }
  return () => {
  };
}
function setTouchGamepad(active, onLook) {
  if (!active) {
    window.pillowfort?.gamepad?.setControls(null);
    return;
  }
  window.pillowfort?.gamepad?.setControls({
    dpad: "wasd",
    a: { label: "Jump", key: "Space" },
    b: { label: "Swat", key: "KeyE" },
    x: { label: "Sneak", key: "ShiftLeft" },
    y: { label: "Meow", key: "KeyM" },
    look: onLook
  });
}

// src/ui.ts
import * as THREE5 from "three";
var GameUI = class {
  scoreEl = document.getElementById("hud-score");
  bestEl = document.getElementById("hud-best");
  comboEl = document.getElementById("hud-combo");
  comboLabelEl = document.getElementById("hud-combo-label");
  comboFillEl = document.getElementById("hud-combo-fill");
  secretsEl = document.getElementById("hud-secrets");
  toastEl = document.getElementById("hud-toast");
  statusEl = document.getElementById("hud-status");
  popupsContainer = document.getElementById("floating-popups");
  titleOverlay = document.getElementById("title-overlay");
  helpModal = document.getElementById("help-modal");
  helpSpotsList = document.getElementById("help-spots-list");
  muteBtn = document.getElementById("btn-mute");
  startBtn = document.getElementById("btn-start");
  helpBtn = document.getElementById("btn-help");
  helpCloseBtn = document.getElementById("btn-help-close");
  resetBtn = document.getElementById("btn-reset");
  toastTimer = 0;
  popups = [];
  projVec = new THREE5.Vector3();
  constructor(handlers) {
    this.setMuteLabel(handlers.initialMuted);
    this.startBtn.addEventListener("click", () => {
      handlers.onStart();
    });
    this.muteBtn.addEventListener("click", () => {
      const muted = handlers.onToggleMute();
      this.setMuteLabel(muted);
    });
    this.resetBtn.addEventListener("click", () => {
      handlers.onReset();
    });
    this.helpBtn.addEventListener("click", () => {
      this.helpModal.classList.remove("hidden");
      handlers.onHelpToggle(true);
    });
    this.helpCloseBtn.addEventListener("click", () => {
      this.helpModal.classList.add("hidden");
      handlers.onHelpToggle(false);
    });
  }
  setMuteLabel(muted) {
    this.muteBtn.textContent = muted ? "Muted" : "Sound On";
  }
  hideTitle() {
    this.titleOverlay.classList.add("hidden");
  }
  showTitle() {
    this.titleOverlay.classList.remove("hidden");
  }
  isHelpOpen() {
    return !this.helpModal.classList.contains("hidden");
  }
  showToast(message, duration = 2.6) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add("show");
    this.toastTimer = duration;
  }
  spawnWorldPopup(text, worldPos, color = "#ffdf66") {
    const el = document.createElement("div");
    el.className = "float-pop";
    el.textContent = text;
    el.style.color = color;
    this.popupsContainer.appendChild(el);
    this.popups.push({
      el,
      worldPos: worldPos.clone(),
      age: 0,
      duration: 1.05
    });
  }
  updateSecretChecklist(spots) {
    this.helpSpotsList.innerHTML = spots.map(
      (s) => `<div style="margin-bottom:4px;">${s.found ? "\u2605" : "\u2606"} <strong>${s.name}</strong> (${s.room}) \u2014 <span style="opacity:0.85">${s.found ? "Discovered!" : s.hint}</span></div>`
    ).join("");
  }
  update(dt, state, camera, viewportW, viewportH) {
    this.scoreEl.textContent = String(state.score);
    this.bestEl.textContent = `Best: ${state.bestScore}`;
    this.secretsEl.textContent = `${state.secretsFound}/${state.totalSecrets}`;
    if (state.combo > 1 && state.comboTimer > 0) {
      this.comboEl.classList.add("active");
      this.comboLabelEl.textContent = `x${state.combo} Mischief!`;
      this.comboFillEl.style.transform = `scaleX(${Math.min(1, state.comboTimer / 4)})`;
    } else {
      this.comboEl.classList.remove("active");
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.remove("show");
      }
    }
    const anyAlerted = state.humans.some((h) => h.state === "alerted");
    const anySus = state.humans.some((h) => h.suspicion > 0.35);
    if (state.screen === "playing") {
      if (anyAlerted) {
        this.statusEl.textContent = "Spotted! Run or Hide!";
        this.statusEl.className = "status-pill show alerted";
      } else if (state.hidden) {
        this.statusEl.textContent = "Hidden in Shadows";
        this.statusEl.className = "status-pill show";
      } else if (state.carrying) {
        this.statusEl.textContent = `Carrying ${state.carrying} (Q / R-Click to drop)`;
        this.statusEl.className = "status-pill show";
      } else if (state.sneaking) {
        this.statusEl.textContent = "Sneaking Quietly";
        this.statusEl.className = "status-pill show";
      } else if (anySus) {
        this.statusEl.textContent = "Human Looking Nearby...";
        this.statusEl.className = "status-pill show";
      } else {
        this.statusEl.className = "status-pill";
      }
    } else {
      this.statusEl.className = "status-pill";
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt;
      if (p.age >= p.duration) {
        p.el.remove();
        this.popups.splice(i, 1);
        continue;
      }
      const prog = p.age / p.duration;
      this.projVec.copy(p.worldPos);
      this.projVec.y += prog * 0.85;
      this.projVec.project(camera);
      if (this.projVec.z > 1) {
        p.el.style.opacity = "0";
        continue;
      }
      const sx = (this.projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-this.projVec.y * 0.5 + 0.5) * viewportH;
      p.el.style.left = `${sx}px`;
      p.el.style.top = `${sy}px`;
      p.el.style.opacity = String(prog > 0.65 ? Math.max(0, 1 - (prog - 0.65) / 0.35) : 1);
      const sc = 0.85 + Math.sin(Math.min(1, prog * 3) * Math.PI * 0.5) * 0.25;
      p.el.style.transform = `translate(-50%, -50%) scale(${sc})`;
    }
  }
};

// src/main.ts
async function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const rootEl = document.getElementById("game-root");
  const renderer = new THREE6.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE6.SRGBColorSpace;
  renderer.toneMapping = THREE6.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE6.PCFShadowMap;
  const scene = new THREE6.Scene();
  scene.background = new THREE6.Color(13100794);
  scene.fog = new THREE6.Fog(14675677, 22, 48);
  const camera = new THREE6.PerspectiveCamera(56, 16 / 9, 0.1, 80);
  camera.position.set(-1.3, 1.65, -3.6);
  camera.lookAt(-5.2, 0.58, 1.4);
  const hemiLight = new THREE6.HemisphereLight(16774628, 11042134, 1.35);
  scene.add(hemiLight);
  const sunLight = new THREE6.DirectionalLight(16773332, 2.35);
  sunLight.position.set(11, 16, -12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 42;
  sunLight.shadow.camera.left = -15;
  sunLight.shadow.camera.right = 15;
  sunLight.shadow.camera.top = 15;
  sunLight.shadow.camera.bottom = -15;
  sunLight.shadow.bias = -5e-4;
  scene.add(sunLight);
  const livingLamp = new THREE6.PointLight(16764807, 3.2, 14, 1.5);
  livingLamp.position.set(-7.5, 2.8, 3);
  scene.add(livingLamp);
  const kitchenLamp = new THREE6.PointLight(16771e3, 3, 14, 1.5);
  kitchenLamp.position.set(6.5, 3, -3.5);
  scene.add(kitchenLamp);
  function handleResize() {
    const w = Math.max(1, rootEl.clientWidth);
    const h = Math.max(1, rootEl.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
  });
  renderer.render(scene, camera);
  const audio = new AudioManager(false);
  let screen = "title";
  let paused = false;
  let ready = false;
  let startQueued = false;
  let camYaw = Math.PI - 0.55;
  let camPitch = 0.34;
  let onReadyStart = null;
  let onResetAction = null;
  let persistHook = null;
  const ui = new GameUI({
    initialMuted: false,
    onStart: () => {
      audio.unlockAndStartBgm();
      audio.play("ui_click", 0.04);
      if (!ready) {
        startQueued = true;
        ui.hideTitle();
        document.body.classList.remove("on-title");
        return;
      }
      onReadyStart?.();
    },
    onToggleMute: () => {
      const m = audio.toggleMute();
      void persistHook?.();
      return m;
    },
    onReset: () => {
      audio.play("ui_click", 0.04);
      onResetAction?.();
    },
    onHelpToggle: (open) => {
      paused = open;
    }
  });
  const [saved] = await Promise.all([loadProgress(), RAPIER3.init()]);
  if (saved.muted) {
    audio.setMuted(true);
    ui.setMuteLabel(true);
  }
  const world = new RAPIER3.World({ x: 0, y: -18, z: 0 });
  const particles = new ParticleSystem(scene);
  const house = new HouseWorld(scene, world);
  const kitten = new KittenController(scene, world, audio, particles);
  const humans = new HumanManager(scene, audio);
  house.initTextures();
  house.buildStatic();
  let score = 0;
  let bestScore = saved.bestScore;
  let combo = 1;
  let comboTimer = 0;
  let timesShooed = 0;
  let propsBroken = 0;
  let propsKnocked = 0;
  let carryingProp = null;
  let elapsedSimTime = 0;
  let spawnGraceTimer = 2.5;
  const spawnPos = new THREE6.Vector3(-3.2, 0.22, -1.2);
  kitten.teleport(spawnPos, -0.55);
  const enterPlaying = () => {
    screen = "playing";
    paused = false;
    spawnGraceTimer = 2.5;
    ui.hideTitle();
    document.body.classList.remove("on-title");
    ui.showToast("Time for some mischief! Knock things over & find 5 secrets!");
    setTouchGamepad(true, (dx, dy) => {
      camYaw -= dx * 6e-3;
      camPitch = THREE6.MathUtils.clamp(camPitch + dy * 4e-3, 0.14, 1.05);
    });
  };
  onReadyStart = enterPlaying;
  onResetAction = () => resetHouse();
  ready = true;
  if (startQueued) {
    enterPlaying();
  }
  ui.updateSecretChecklist(house.secretSpots);
  void Promise.all([house.loadModels(), kitten.loadModel(), humans.loadAll()]).then(() => {
    house.attachSofaAndSpawnProps();
    audio.init();
  });
  async function persistNow() {
    await saveProgress({
      schemaVersion: 1,
      bestScore,
      discoveredSecrets: house.secretSpots.filter((s) => s.found).map((s) => s.id),
      muted: audio.isMuted()
    });
  }
  persistHook = persistNow;
  registerAutoSave(() => ({
    schemaVersion: 1,
    bestScore,
    discoveredSecrets: house.secretSpots.filter((s) => s.found).map((s) => s.id),
    muted: audio.isMuted()
  }));
  let camDist = 3.55;
  const camTarget = new THREE6.Vector3();
  const camDesired = new THREE6.Vector3();
  const raycaster = new THREE6.Raycaster();
  const keys = /* @__PURE__ */ new Set();
  let jumpQueued = false;
  let swatQueued = false;
  let meowQueued = false;
  let dragQueued = false;
  let draggingMouse = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "Space") {
      jumpQueued = true;
      if (screen === "playing") e.preventDefault();
    }
    if (e.code === "KeyE" || e.code === "KeyF") swatQueued = true;
    if (e.code === "KeyM") meowQueued = true;
    if (e.code === "KeyQ") dragQueued = true;
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (screen !== "playing" || paused) return;
    audio.unlockAndStartBgm();
    if (e.button === 2) {
      dragQueued = true;
      return;
    }
    if (e.button === 0) {
      draggingMouse = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const startX = e.clientX;
      const startY = e.clientY;
      const onUp = (upEvt) => {
        window.removeEventListener("pointerup", onUp);
        if (Math.hypot(upEvt.clientX - startX, upEvt.clientY - startY) < 8) {
          swatQueued = true;
        }
      };
      window.addEventListener("pointerup", onUp);
    }
  });
  window.addEventListener("pointermove", (e) => {
    if (!draggingMouse || screen !== "playing" || paused) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    camYaw -= dx * 58e-4;
    camPitch = THREE6.MathUtils.clamp(camPitch + dy * 45e-4, 0.14, 1.05);
  });
  window.addEventListener("pointerup", () => {
    draggingMouse = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener(
    "wheel",
    (e) => {
      camDist = THREE6.MathUtils.clamp(camDist + e.deltaY * 25e-4, 2.2, 5.8);
    },
    { passive: true }
  );
  function awardChaos(basePoints, worldPos, label) {
    comboTimer = 4;
    const gained = basePoints * combo;
    score += gained;
    if (score > bestScore) {
      bestScore = score;
    }
    combo = Math.min(5, combo + 1);
    ui.spawnWorldPopup(`+${gained} ${label}`, worldPos, combo >= 4 ? "#ff8b5c" : "#ffdf66");
  }
  function handleSwat() {
    const swatOrigin = kitten.getSwatOrigin();
    let hitSomething = false;
    for (const p of house.props) {
      if (p.broken) continue;
      const t = p.body.translation();
      const dx = t.x - swatOrigin.x;
      const dy = t.y - swatOrigin.y;
      const dz = t.z - swatOrigin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1.1) {
        hitSomething = true;
        if (carryingProp === p) carryingProp = null;
        const dirX = Math.sin(kitten.yaw);
        const dirZ = Math.cos(kitten.yaw);
        const impulseScale = p.fragile ? 1.85 : 1.45;
        p.body.wakeUp();
        p.body.applyImpulse(
          {
            x: dirX * impulseScale + (Math.random() - 0.5) * 0.4,
            y: p.fragile ? 1.55 : 1.25,
            z: dirZ * impulseScale + (Math.random() - 0.5) * 0.4
          },
          true
        );
        p.body.applyTorqueImpulse(
          {
            x: (Math.random() - 0.5) * 0.35,
            y: (Math.random() - 0.5) * 0.35,
            z: (Math.random() - 0.5) * 0.35
          },
          true
        );
        if (!p.knocked && elapsedSimTime - p.lastHitTime > 0.4) {
          p.knocked = true;
          p.lastHitTime = elapsedSimTime;
          propsKnocked++;
          awardChaos(p.points, new THREE6.Vector3(t.x, t.y + 0.25, t.z), "SWAT!");
          audio.play("wood_clatter", 0.12, 60);
          humans.notifyNoise(new THREE6.Vector3(t.x, t.y, t.z));
        }
      }
    }
    if (!hitSomething) {
      for (const st of house.scratchTargets) {
        if (st.cooldown > 0) continue;
        if (kitten.position.distanceTo(st.position) <= st.radius + 0.55) {
          st.cooldown = 3.2;
          particles.spawnScratch(swatOrigin);
          audio.play("scratch", 0.1, 120);
          awardChaos(st.points, swatOrigin.clone().add(new THREE6.Vector3(0, 0.3, 0)), "SCRATCH!");
          break;
        }
      }
    }
  }
  function handleCarryToggle() {
    if (carryingProp) {
      carryingProp.body.setBodyType(RAPIER3.RigidBodyType.Dynamic, true);
      carryingProp.collider.setEnabled(true);
      const fwdX = Math.sin(kitten.yaw);
      const fwdZ = Math.cos(kitten.yaw);
      carryingProp.body.setTranslation(
        {
          x: kitten.position.x + fwdX * 0.52,
          y: kitten.position.y + 0.32,
          z: kitten.position.z + fwdZ * 0.52
        },
        true
      );
      carryingProp.body.setLinvel({ x: fwdX * 2.2, y: 1.5, z: fwdZ * 2.2 }, true);
      carryingProp = null;
      audio.play("swat", 0.1);
      return;
    }
    let best = null;
    let bestD = 1.25;
    for (const p of house.props) {
      if (p.broken || !p.draggable) continue;
      const t = p.body.translation();
      const d = Math.hypot(t.x - kitten.position.x, t.y - (kitten.position.y + 0.2), t.z - kitten.position.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      carryingProp = best;
      best.body.setBodyType(RAPIER3.RigidBodyType.KinematicPositionBased, true);
      best.collider.setEnabled(false);
      audio.playMeow();
      if (!best.knocked) {
        best.knocked = true;
        propsKnocked++;
        awardChaos(best.points, kitten.position.clone().add(new THREE6.Vector3(0, 0.4, 0)), "SNATCH!");
      }
    }
  }
  function hasLineOfSight(from, to) {
    const dir = new THREE6.Vector3().subVectors(to, from);
    const dist = dir.length();
    if (dist < 0.05) return true;
    dir.divideScalar(dist);
    raycaster.set(from, dir);
    raycaster.far = dist - 0.15;
    const hits = raycaster.intersectObjects(house.losMeshes, false);
    return hits.length === 0;
  }
  function gatherInput() {
    let moveX = 0;
    let moveZ = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) moveZ += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) moveZ -= 1;
    let sneakHeld = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gps) {
      if (!gp) continue;
      if (Math.abs(gp.axes[0] ?? 0) > 0.18) moveX += gp.axes[0];
      if (Math.abs(gp.axes[1] ?? 0) > 0.18) moveZ -= gp.axes[1];
      if (Math.abs(gp.axes[2] ?? 0) > 0.18) camYaw -= gp.axes[2] * 0.04;
      if (Math.abs(gp.axes[3] ?? 0) > 0.18) {
        camPitch = THREE6.MathUtils.clamp(camPitch + gp.axes[3] * 0.03, 0.14, 1.05);
      }
      if (gp.buttons[0]?.pressed) jumpQueued = true;
      if (gp.buttons[2]?.pressed || gp.buttons[7]?.pressed) swatQueued = true;
      if (gp.buttons[1]?.pressed) sneakHeld = true;
      if (gp.buttons[3]?.pressed) meowQueued = true;
    }
    const input = {
      moveX: THREE6.MathUtils.clamp(moveX, -1, 1),
      moveZ: THREE6.MathUtils.clamp(moveZ, -1, 1),
      jumpPressed: jumpQueued,
      sneakHeld,
      swatPressed: swatQueued,
      meowPressed: meowQueued
    };
    jumpQueued = false;
    swatQueued = false;
    meowQueued = false;
    return input;
  }
  function stepSimulation(dt) {
    elapsedSimTime += dt;
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }
    for (const st of house.scratchTargets) {
      if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - dt);
    }
    const input = screen === "playing" && !paused ? gatherInput() : { moveX: 0, moveZ: 0, jumpPressed: false, sneakHeld: false, swatPressed: false, meowPressed: false };
    if (dragQueued && screen === "playing" && !paused) {
      handleCarryToggle();
    }
    dragQueued = false;
    if (input.swatPressed) {
      handleSwat();
    }
    kitten.update(dt, camYaw, input);
    if (screen === "playing" && !draggingMouse && (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveZ) > 0.1)) {
      const targetCamYaw = kitten.yaw + Math.PI;
      let diff = targetCamYaw - camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      camYaw += diff * Math.min(1, 0.55 * dt);
    }
    world.step();
    for (const p of house.props) {
      if (p.broken) continue;
      if (carryingProp === p) {
        const worldMouth = new THREE6.Vector3();
        kitten.mouthAnchor.getWorldPosition(worldMouth);
        p.body.setNextKinematicTranslation({ x: worldMouth.x, y: worldMouth.y, z: worldMouth.z });
        p.mesh.position.copy(worldMouth);
        p.mesh.rotation.y = kitten.yaw;
        continue;
      }
      const t = p.body.translation();
      const q = p.body.rotation();
      p.mesh.position.set(t.x, t.y, t.z);
      p.mesh.quaternion.set(q.x, q.y, q.z, q.w);
      if (p.settleTimer > 0) {
        p.settleTimer -= dt;
        continue;
      }
      const lv = p.body.linvel();
      const speed = Math.hypot(lv.x, lv.y, lv.z);
      const fellOff = p.spawnPos.y - t.y > 0.38;
      if (p.fragile && (fellOff && t.y < 0.35 && speed < 3.5 || p.knocked && speed > 2.8 && t.y < 0.32)) {
        p.broken = true;
        p.mesh.visible = false;
        p.collider.setEnabled(false);
        p.body.setEnabled(false);
        propsBroken++;
        const pos = new THREE6.Vector3(t.x, t.y + 0.1, t.z);
        particles.spawnShatter(pos, p.shardColor);
        audio.play("ceramic_shatter", 0.1, 80);
        awardChaos(p.points, pos, "SHATTER!");
        humans.notifyNoise(pos);
      } else if (!p.knocked && (fellOff || p.spawnPos.distanceTo(p.mesh.position) > 0.45)) {
        p.knocked = true;
        propsKnocked++;
        audio.play("wood_clatter", 0.1, 80);
        awardChaos(p.points, p.mesh.position.clone().add(new THREE6.Vector3(0, 0.25, 0)), "TOPPLED!");
        humans.notifyNoise(p.mesh.position);
      }
    }
    for (const spot of house.secretSpots) {
      if (!spot.found && kitten.position.distanceTo(spot.position) <= spot.radius) {
        spot.found = true;
        kitten.triggerHappyPurr();
        particles.spawnSecretSparkles(spot.position);
        audio.play("secret_found", 0.02);
        awardChaos(spot.points, spot.position.clone().add(new THREE6.Vector3(0, 0.5, 0)), "SECRET!");
        ui.showToast(`Secret Spot Found: ${spot.name}! (+${spot.points})`, 3.4);
        ui.updateSecretChecklist(house.secretSpots);
        void persistNow();
      }
    }
    if (screen === "playing") {
      if (spawnGraceTimer > 0) spawnGraceTimer = Math.max(0, spawnGraceTimer - dt);
      const hidden = kitten.isHiddenUnderFurniture(house.climbableBoxes);
      const onRestricted = kitten.isOnRestrictedSurface(house.climbableBoxes);
      const inSafeZone = spawnGraceTimer > 0 || kitten.position.distanceTo(spawnPos) < 1.35;
      const { caught, escaped } = humans.update(
        dt,
        kitten.position,
        hidden,
        kitten.sneaking,
        onRestricted,
        inSafeZone,
        hasLineOfSight
      );
      if (escaped) {
        awardChaos(40, kitten.position.clone().add(new THREE6.Vector3(0, 0.5, 0)), "SNEAKY ESCAPE!");
        ui.showToast("Slipped away unseen! +40", 2);
      }
      if (caught) {
        timesShooed++;
        combo = 1;
        comboTimer = 0;
        spawnGraceTimer = 2.5;
        if (carryingProp) handleCarryToggle();
        kitten.teleport(spawnPos, -0.55);
        humans.reset();
        audio.play("caught", 0.06);
        ui.showToast("Shooed back to the cozy basket! Sneak with Shift!", 2.8);
      }
    }
    particles.update(dt);
    house.updateVisuals(elapsedSimTime);
  }
  function updateCamera(dt) {
    if (screen === "title") {
      const sway = Math.sin(performance.now() * 35e-5) * 0.35;
      camTarget.set(-5.2, 0.58, 1.4);
      camera.position.set(-1.3 + sway, 1.65, -3.6);
      camera.lookAt(camTarget);
      return;
    }
    camTarget.set(
      kitten.position.x,
      kitten.position.y + (kitten.sneaking ? 0.36 : 0.48),
      kitten.position.z
    );
    const horizDist = Math.cos(camPitch) * camDist;
    const vertDist = Math.sin(camPitch) * camDist;
    camDesired.set(
      camTarget.x + Math.sin(camYaw) * horizDist,
      Math.max(0.28, camTarget.y + vertDist),
      camTarget.z + Math.cos(camYaw) * horizDist
    );
    const camDir = new THREE6.Vector3().subVectors(camDesired, camTarget);
    const totalLen = camDir.length();
    if (totalLen > 0.1) {
      camDir.divideScalar(totalLen);
      raycaster.set(camTarget, camDir);
      raycaster.far = totalLen;
      const hits = raycaster.intersectObjects(house.cameraObstacles, false);
      if (hits.length > 0 && hits[0].distance < totalLen) {
        const clamped = Math.max(0.85, hits[0].distance - 0.25);
        camDesired.copy(camTarget).addScaledVector(camDir, clamped);
      }
    }
    camera.position.lerp(camDesired, Math.min(1, 14 * dt));
    camera.lookAt(camTarget);
  }
  function resetHouse() {
    if (carryingProp) handleCarryToggle();
    house.resetAllProps();
    humans.reset();
    particles.clear();
    kitten.teleport(spawnPos, -0.55);
    score = 0;
    combo = 1;
    comboTimer = 0;
    propsBroken = 0;
    propsKnocked = 0;
    timesShooed = 0;
    for (const s of house.secretSpots) s.found = false;
    ui.updateSecretChecklist(house.secretSpots);
    ui.showToast("House tidied up! Ready for fresh chaos!");
  }
  function getSnapshot() {
    return {
      screen,
      score,
      bestScore,
      combo,
      comboTimer: Number(comboTimer.toFixed(2)),
      lives: 9,
      timesShooed,
      secretsFound: house.secretSpots.filter((s) => s.found).length,
      totalSecrets: house.secretSpots.length,
      propsBroken,
      propsKnocked,
      sneaking: kitten.sneaking,
      hidden: kitten.isHiddenUnderFurniture(house.climbableBoxes),
      carrying: carryingProp ? carryingProp.kind : null,
      player: {
        x: Number(kitten.position.x.toFixed(2)),
        y: Number(kitten.position.y.toFixed(2)),
        z: Number(kitten.position.z.toFixed(2)),
        yaw: Number(kitten.yaw.toFixed(2)),
        grounded: kitten.grounded,
        onRestricted: kitten.isOnRestrictedSurface(house.climbableBoxes)
      },
      humans: humans.getInfo()
    };
  }
  const gameHandle = {
    get state() {
      return getSnapshot();
    },
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds / (1 / 60)));
      for (let i = 0; i < steps; i++) {
        stepSimulation(1 / 60);
      }
      updateCamera(1 / 60);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    resetHouse,
    teleportToSecret(index) {
      const spot = house.secretSpots[index];
      if (!spot) return;
      kitten.teleport(spot.position.clone().add(new THREE6.Vector3(0, 0.1, 0)));
      stepSimulation(1 / 60);
    },
    triggerSwat() {
      swatQueued = true;
    }
  };
  window.game = gameHandle;
  const timer = new THREE6.Timer();
  let accumulator = 0;
  const fixedDt = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame);
    timer.update(now);
    const dt = Math.min(0.05, timer.getDelta());
    if (!paused) {
      accumulator += dt;
      while (accumulator >= fixedDt) {
        stepSimulation(fixedDt);
        accumulator -= fixedDt;
      }
    }
    updateCamera(dt);
    ui.update(dt, getSnapshot(), camera, rootEl.clientWidth, rootEl.clientHeight);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
bootstrap().catch((err) => {
  console.error("Failed to initialize Paws and Clutter:", err);
});
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9ob3VzZS50cyIsICIuLi9zcmMvaHVtYW5zLnRzIiwgIi4uL3NyYy9raXR0ZW4udHMiLCAiLi4vc3JjL3BhcnRpY2xlcy50cyIsICIuLi9zcmMvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKiFcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIHRoZSBnbG9iYWwgY29udHJvbGxlci4gQWxsIGNvbnRhaW5lZCBtZXRob2RzIGFuZCBwcm9wZXJ0aWVzIGFwcGx5XG4gICAqIHRvIGFsbCBzb3VuZHMgdGhhdCBhcmUgY3VycmVudGx5IHBsYXlpbmcgb3Igd2lsbCBiZSBpbiB0aGUgZnV0dXJlLlxuICAgKi9cbiAgdmFyIEhvd2xlckdsb2JhbCA9IGZ1bmN0aW9uKCkge1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIENyZWF0ZSBhIGdsb2JhbCBJRCBjb3VudGVyLlxuICAgICAgc2VsZi5fY291bnRlciA9IDEwMDA7XG5cbiAgICAgIC8vIFBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cy5cbiAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sID0gW107XG4gICAgICBzZWxmLmh0bWw1UG9vbFNpemUgPSAxMDtcblxuICAgICAgLy8gSW50ZXJuYWwgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHt9O1xuICAgICAgc2VsZi5faG93bHMgPSBbXTtcbiAgICAgIHNlbGYuX211dGVkID0gZmFsc2U7XG4gICAgICBzZWxmLl92b2x1bWUgPSAxO1xuICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXl0aHJvdWdoJztcbiAgICAgIHNlbGYuX25hdmlnYXRvciA9ICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubmF2aWdhdG9yKSA/IHdpbmRvdy5uYXZpZ2F0b3IgOiBudWxsO1xuXG4gICAgICAvLyBQdWJsaWMgcHJvcGVydGllcy5cbiAgICAgIHNlbGYubWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBzZWxmLm5vQXVkaW8gPSBmYWxzZTtcbiAgICAgIHNlbGYudXNpbmdXZWJBdWRpbyA9IHRydWU7XG4gICAgICBzZWxmLmF1dG9TdXNwZW5kID0gdHJ1ZTtcbiAgICAgIHNlbGYuY3R4ID0gbnVsbDtcblxuICAgICAgLy8gU2V0IHRvIGZhbHNlIHRvIGRpc2FibGUgdGhlIGF1dG8gYXVkaW8gdW5sb2NrZXIuXG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSB0cnVlO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgIHNlbGYuX3NldHVwKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBnbG9iYWwgdm9sdW1lIGZvciBhbGwgc291bmRzLlxuICAgICAqIEBwYXJhbSAge0Zsb2F0fSB2b2wgVm9sdW1lIGZyb20gMC4wIHRvIDEuMC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXIvRmxvYXR9ICAgICBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbih2b2wpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2b2wgPSBwYXJzZUZsb2F0KHZvbCk7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgIC8vIERvbid0IHVwZGF0ZSBhbnkgb2YgdGhlIG5vZGVzIGlmIHdlIGFyZSBtdXRlZC5cbiAgICAgICAgaWYgKHNlbGYuX211dGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHVzaW5nIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIGFkanVzdCB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBjaGFuZ2Ugdm9sdW1lIGZvciBhbGwgSFRNTDUgYXVkaW8gbm9kZXMuXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hhbmdlIHRoZSB2b2x1bWVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIHZvbDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgbXV0aW5nIGFuZCB1bm11dGluZyBnbG9iYWxseS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBJcyBtdXRlZCBvciBub3QuXG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAvLyBXaXRoIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIG11dGUgdGhlIG1hc3RlciBnYWluLlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzZWxmLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYW5kIG11dGUgYWxsIEhUTUw1IEF1ZGlvIG5vZGVzLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgbWFyayB0aGUgYXVkaW8gbm9kZSBhcyBtdXRlZC5cbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IChtdXRlZCkgPyB0cnVlIDogc291bmQuX211dGVkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIHN0b3BwaW5nIGFsbCBzb3VuZHMgZ2xvYmFsbHkuXG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCBzdG9wIHRoZW0uXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0uc3RvcCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IGFsbCBjdXJyZW50bHkgbG9hZGVkIEhvd2wgb2JqZWN0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB0byBtYWtlIHN1cmUgaXQgaXMgZnVsbHkgcmVzZXQuXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvICYmIHNlbGYuY3R4ICYmIHR5cGVvZiBzZWxmLmN0eC5jbG9zZSAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHguY2xvc2UoKTtcbiAgICAgICAgc2VsZi5jdHggPSBudWxsO1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGNvZGVjIHN1cHBvcnQgb2Ygc3BlY2lmaWMgZXh0ZW5zaW9uLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXh0IEF1ZGlvIGZpbGUgZXh0ZW50aW9uLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59XG4gICAgICovXG4gICAgY29kZWNzOiBmdW5jdGlvbihleHQpIHtcbiAgICAgIHJldHVybiAodGhpcyB8fCBIb3dsZXIpLl9jb2RlY3NbZXh0LnJlcGxhY2UoL154LS8sICcnKV07XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldHVwIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBLZWVwcyB0cmFjayBvZiB0aGUgc3VzcGVuZC9yZXN1bWUgc3RhdGUgb2YgdGhlIEF1ZGlvQ29udGV4dC5cbiAgICAgIHNlbGYuc3RhdGUgPSBzZWxmLmN0eCA/IHNlbGYuY3R4LnN0YXRlIHx8ICdzdXNwZW5kZWQnIDogJ3N1c3BlbmRlZCc7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgYmVnaW4gdGhlIDMwLXNlY29uZCBzdXNwZW5kIHByb2Nlc3NcbiAgICAgIHNlbGYuX2F1dG9TdXNwZW5kKCk7XG5cbiAgICAgIC8vIENoZWNrIGlmIGF1ZGlvIGlzIGF2YWlsYWJsZS5cbiAgICAgIGlmICghc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIE5vIGF1ZGlvIGlzIGF2YWlsYWJsZSBvbiB0aGlzIHN5c3RlbSBpZiBub0F1ZGlvIGlzIHNldCB0byB0cnVlLlxuICAgICAgICBpZiAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGUgY2FucGxheXRocm91Z2ggZXZlbnQgaXMgYXZhaWxhYmxlLlxuICAgICAgICAgICAgaWYgKHR5cGVvZiB0ZXN0Lm9uY2FucGxheXRocm91Z2ggPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5JztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVGVzdCB0byBtYWtlIHN1cmUgYXVkaW8gaXNuJ3QgZGlzYWJsZWQgaW4gSW50ZXJuZXQgRXhwbG9yZXIuXG4gICAgICB0cnkge1xuICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuICAgICAgICBpZiAodGVzdC5tdXRlZCkge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2ggKGUpIHt9XG5cbiAgICAgIC8vIENoZWNrIGZvciBzdXBwb3J0ZWQgY29kZWNzLlxuICAgICAgaWYgKCFzZWxmLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fc2V0dXBDb2RlY3MoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBicm93c2VyIHN1cHBvcnQgZm9yIHZhcmlvdXMgY29kZWNzIGFuZCBjYWNoZSB0aGUgcmVzdWx0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwQ29kZWNzOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2YXIgYXVkaW9UZXN0ID0gbnVsbDtcblxuICAgICAgLy8gTXVzdCB3cmFwIGluIGEgdHJ5L2NhdGNoIGJlY2F1c2UgSUUxMSBpbiBzZXJ2ZXIgbW9kZSB0aHJvd3MgYW4gZXJyb3IuXG4gICAgICB0cnkge1xuICAgICAgICBhdWRpb1Rlc3QgPSAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykgPyBuZXcgQXVkaW8oKSA6IG51bGw7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmICghYXVkaW9UZXN0IHx8IHR5cGVvZiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHZhciBtcGVnVGVzdCA9IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXBlZzsnKS5yZXBsYWNlKC9ebm8kLywgJycpO1xuXG4gICAgICAvLyBPcGVyYSB2ZXJzaW9uIDwzMyBoYXMgbWl4ZWQgTVAzIHN1cHBvcnQsIHNvIHdlIG5lZWQgdG8gY2hlY2sgZm9yIGFuZCBibG9jayBpdC5cbiAgICAgIHZhciB1YSA9IHNlbGYuX25hdmlnYXRvciA/IHNlbGYuX25hdmlnYXRvci51c2VyQWdlbnQgOiAnJztcbiAgICAgIHZhciBjaGVja09wZXJhID0gdWEubWF0Y2goL09QUlxcLyhcXGQrKS9nKTtcbiAgICAgIHZhciBpc09sZE9wZXJhID0gKGNoZWNrT3BlcmEgJiYgcGFyc2VJbnQoY2hlY2tPcGVyYVswXS5zcGxpdCgnLycpWzFdLCAxMCkgPCAzMyk7XG4gICAgICB2YXIgY2hlY2tTYWZhcmkgPSB1YS5pbmRleE9mKCdTYWZhcmknKSAhPT0gLTEgJiYgdWEuaW5kZXhPZignQ2hyb21lJykgPT09IC0xO1xuICAgICAgdmFyIHNhZmFyaVZlcnNpb24gPSB1YS5tYXRjaCgvVmVyc2lvblxcLyguKj8pIC8pO1xuICAgICAgdmFyIGlzT2xkU2FmYXJpID0gKGNoZWNrU2FmYXJpICYmIHNhZmFyaVZlcnNpb24gJiYgcGFyc2VJbnQoc2FmYXJpVmVyc2lvblsxXSwgMTApIDwgMTUpO1xuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7XG4gICAgICAgIG1wMzogISEoIWlzT2xkT3BlcmEgJiYgKG1wZWdUZXN0IHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXAzOycpLnJlcGxhY2UoL15ubyQvLCAnJykpKSxcbiAgICAgICAgbXBlZzogISFtcGVnVGVzdCxcbiAgICAgICAgb3B1czogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwib3B1c1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dnOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nYTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3YXY6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2OyBjb2RlY3M9XCIxXCInKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdicpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBhYWM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgY2FmOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1jYWY7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRhOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGI6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG1wNDogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW1wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2ViYTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgd2VibTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgZG9sYnk6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7IGNvZGVjcz1cImVjLTNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGZsYWM6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1mbGFjOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vZmxhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKVxuICAgICAgfTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNvbWUgYnJvd3NlcnMvZGV2aWNlcyB3aWxsIG9ubHkgYWxsb3cgYXVkaW8gdG8gYmUgcGxheWVkIGFmdGVyIGEgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBBdHRlbXB0IHRvIGF1dG9tYXRpY2FsbHkgdW5sb2NrIGF1ZGlvIG9uIHRoZSBmaXJzdCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIENvbmNlcHQgZnJvbTogaHR0cDovL3BhdWxiYWthdXMuY29tL3R1dG9yaWFscy9odG1sNS93ZWItYXVkaW8tb24taW9zL1xuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfdW5sb2NrQXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gT25seSBydW4gdGhpcyBpZiBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkIGFuZCBpdCBoYXNuJ3QgYWxyZWFkeSBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKHNlbGYuX2F1ZGlvVW5sb2NrZWQgfHwgIXNlbGYuY3R4KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNvbWUgbW9iaWxlIGRldmljZXMvcGxhdGZvcm1zIGhhdmUgZGlzdG9ydGlvbiBpc3N1ZXMgd2hlbiBvcGVuaW5nL2Nsb3NpbmcgdGFicyBhbmQvb3Igd2ViIHZpZXdzLlxuICAgICAgLy8gQnVncyBpbiB0aGUgYnJvd3NlciAoZXNwZWNpYWxseSBNb2JpbGUgU2FmYXJpKSBjYW4gY2F1c2UgdGhlIHNhbXBsZVJhdGUgdG8gY2hhbmdlIGZyb20gNDQxMDAgdG8gNDgwMDAuXG4gICAgICAvLyBCeSBjYWxsaW5nIEhvd2xlci51bmxvYWQoKSwgd2UgY3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB3aXRoIHRoZSBjb3JyZWN0IHNhbXBsZVJhdGUuXG4gICAgICBpZiAoIXNlbGYuX21vYmlsZVVubG9hZGVkICYmIHNlbGYuY3R4LnNhbXBsZVJhdGUgIT09IDQ0MTAwKSB7XG4gICAgICAgIHNlbGYuX21vYmlsZVVubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2NyYXRjaCBidWZmZXIgZm9yIGVuYWJsaW5nIGlPUyB0byBkaXNwb3NlIG9mIHdlYiBhdWRpbyBidWZmZXJzIGNvcnJlY3RseSwgYXMgcGVyOlxuICAgICAgLy8gaHR0cDovL3N0YWNrb3ZlcmZsb3cuY29tL3F1ZXN0aW9ucy8yNDExOTY4NFxuICAgICAgc2VsZi5fc2NyYXRjaEJ1ZmZlciA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlcigxLCAxLCAyMjA1MCk7XG5cbiAgICAgIC8vIENhbGwgdGhpcyBtZXRob2Qgb24gdG91Y2ggc3RhcnQgdG8gY3JlYXRlIGFuZCBwbGF5IGEgYnVmZmVyLFxuICAgICAgLy8gdGhlbiBjaGVjayBpZiB0aGUgYXVkaW8gYWN0dWFsbHkgcGxheWVkIHRvIGRldGVybWluZSBpZlxuICAgICAgLy8gYXVkaW8gaGFzIG5vdyBiZWVuIHVubG9ja2VkIG9uIGlPUywgQW5kcm9pZCwgZXRjLlxuICAgICAgdmFyIHVubG9jayA9IGZ1bmN0aW9uKGUpIHtcbiAgICAgICAgLy8gQ3JlYXRlIGEgcG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzIHRoYXQgY2FuXG4gICAgICAgIC8vIGJlIHVzZWQgZm9yIHBsYXlpbmcgc291bmRzIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi4gSFRNTDVcbiAgICAgICAgLy8gQXVkaW8gb2JqZWN0cyBtdXN0IGJlIGluZGl2aWR1YWxseSB1bmxvY2tlZCwgYXMgb3Bwb3NlZFxuICAgICAgICAvLyB0byB0aGUgV2ViQXVkaW8gQVBJIHdoaWNoIG9ubHkgbmVlZHMgYSBzaW5nbGUgYWN0aXZhdGlvbi5cbiAgICAgICAgLy8gVGhpcyBtdXN0IG9jY3VyIGJlZm9yZSBXZWJBdWRpbyBzZXR1cCBvciB0aGUgc291cmNlLm9uZW5kZWRcbiAgICAgICAgLy8gZXZlbnQgd2lsbCBub3QgZmlyZS5cbiAgICAgICAgd2hpbGUgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCA8IHNlbGYuaHRtbDVQb29sU2l6ZSkge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgYXVkaW9Ob2RlID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIE1hcmsgdGhpcyBBdWRpbyBvYmplY3QgYXMgdW5sb2NrZWQgdG8gZW5zdXJlIGl0IGNhbiBnZXQgcmV0dXJuZWRcbiAgICAgICAgICAgIC8vIHRvIHRoZSB1bmxvY2tlZCBwb29sIHdoZW4gcmVsZWFzZWQuXG4gICAgICAgICAgICBhdWRpb05vZGUuX3VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgICAgLy8gQWRkIHRoZSBhdWRpbyBub2RlIHRvIHRoZSBwb29sLlxuICAgICAgICAgICAgc2VsZi5fcmVsZWFzZUh0bWw1QXVkaW8oYXVkaW9Ob2RlKTtcbiAgICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFueSBhc3NpZ25lZCBhdWRpbyBub2RlcyBhbmQgdW5sb2NrIHRoZW0uXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgdW5sb2NrIHRoZSBhdWRpbyBub2Rlcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUuX3VubG9ja2VkKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5sb2FkKCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXggQW5kcm9pZCBjYW4gbm90IHBsYXkgaW4gc3VzcGVuZCBzdGF0ZS5cbiAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhbiBlbXB0eSBidWZmZXIuXG4gICAgICAgIHZhciBzb3VyY2UgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IHNlbGYuX3NjcmF0Y2hCdWZmZXI7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KHNlbGYuY3R4LmRlc3RpbmF0aW9uKTtcblxuICAgICAgICAvLyBQbGF5IHRoZSBlbXB0eSBidWZmZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNvdXJjZS5ub3RlT24oMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291cmNlLnN0YXJ0KDApO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2FsbGluZyByZXN1bWUoKSBvbiBhIHN0YWNrIGluaXRpYXRlZCBieSB1c2VyIGdlc3R1cmUgaXMgd2hhdCBhY3R1YWxseSB1bmxvY2tzIHRoZSBhdWRpbyBvbiBBbmRyb2lkIENocm9tZSA+PSA1NS5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldHVwIGEgdGltZW91dCB0byBjaGVjayB0aGF0IHdlIGFyZSB1bmxvY2tlZCBvbiB0aGUgbmV4dCBldmVudCBsb29wLlxuICAgICAgICBzb3VyY2Uub25lbmRlZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNvdXJjZS5kaXNjb25uZWN0KDApO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSB1bmxvY2tlZCBzdGF0ZSBhbmQgcHJldmVudCB0aGlzIGNoZWNrIGZyb20gaGFwcGVuaW5nIGFnYWluLlxuICAgICAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIHRoZSB0b3VjaCBzdGFydCBsaXN0ZW5lci5cbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICAgICAgLy8gTGV0IGFsbCBzb3VuZHMga25vdyB0aGF0IGF1ZGlvIGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3VubG9jaycpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGEgdG91Y2ggc3RhcnQgbGlzdGVuZXIgdG8gYXR0ZW1wdCBhbiB1bmxvY2sgaW4uXG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFuIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLiBJZiBub25lIGFyZSBsZWZ0LFxuICAgICAqIHJldHVybiBhIG5ldyBBdWRpbyBvYmplY3QgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgKiBAcmV0dXJuIHtBdWRpb30gSFRNTDUgQXVkaW8gb2JqZWN0LlxuICAgICAqL1xuICAgIF9vYnRhaW5IdG1sNUF1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIFJldHVybiB0aGUgbmV4dCBvYmplY3QgZnJvbSB0aGUgcG9vbCBpZiBvbmUgZXhpc3RzLlxuICAgICAgaWYgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCkge1xuICAgICAgICByZXR1cm4gc2VsZi5faHRtbDVBdWRpb1Bvb2wucG9wKCk7XG4gICAgICB9XG5cbiAgICAgIC8vLkNoZWNrIGlmIHRoZSBhdWRpbyBpcyBsb2NrZWQgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgIHZhciB0ZXN0UGxheSA9IG5ldyBBdWRpbygpLnBsYXkoKTtcbiAgICAgIGlmICh0ZXN0UGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHRlc3RQbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgdGVzdFBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgdGVzdFBsYXkuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdIVE1MNSBBdWRpbyBwb29sIGV4aGF1c3RlZCwgcmV0dXJuaW5nIHBvdGVudGlhbGx5IGxvY2tlZCBhdWRpbyBvYmplY3QuJyk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gbmV3IEF1ZGlvKCk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBhY3RpdmF0ZWQgSFRNTDUgQXVkaW8gb2JqZWN0IHRvIHRoZSBwb29sLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfcmVsZWFzZUh0bWw1QXVkaW86IGZ1bmN0aW9uKGF1ZGlvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBEb24ndCBhZGQgYXVkaW8gdG8gdGhlIHBvb2wgaWYgd2UgZG9uJ3Qga25vdyBpZiBpdCBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChhdWRpby5fdW5sb2NrZWQpIHtcbiAgICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wucHVzaChhdWRpbyk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHN1c3BlbmQgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgYWZ0ZXIgbm8gc291bmQgaGFzIHBsYXllZCBmb3IgMzAgc2Vjb25kcy5cbiAgICAgKiBUaGlzIHNhdmVzIHByb2Nlc3NpbmcvZW5lcmd5IGFuZCBmaXhlcyB2YXJpb3VzIGJyb3dzZXItc3BlY2lmaWMgYnVncyB3aXRoIGF1ZGlvIGdldHRpbmcgc3R1Y2suXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvU3VzcGVuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCB8fCAhc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnN1c3BlbmQgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGFueSBzb3VuZHMgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxzZWxmLl9ob3dsc1tpXS5fc291bmRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl9zb3VuZHNbal0uX3BhdXNlZCkge1xuICAgICAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gc291bmQgaGFzIHBsYXllZCBhZnRlciAzMCBzZWNvbmRzLCBzdXNwZW5kIHRoZSBjb250ZXh0LlxuICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kaW5nJztcblxuICAgICAgICAvLyBIYW5kbGUgdXBkYXRpbmcgdGhlIHN0YXRlIG9mIHRoZSBhdWRpbyBjb250ZXh0IGFmdGVyIHN1c3BlbmRpbmcuXG4gICAgICAgIHZhciBoYW5kbGVTdXNwZW5zaW9uID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kZWQnO1xuXG4gICAgICAgICAgaWYgKHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCkge1xuICAgICAgICAgICAgZGVsZXRlIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZDtcbiAgICAgICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gRWl0aGVyIHRoZSBzdGF0ZSBnZXRzIHN1c3BlbmRlZCBvciBpdCBpcyBpbnRlcnJ1cHRlZC5cbiAgICAgICAgLy8gRWl0aGVyIHdheSwgd2UgbmVlZCB0byB1cGRhdGUgdGhlIHN0YXRlIHRvIHN1c3BlbmRlZC5cbiAgICAgICAgc2VsZi5jdHguc3VzcGVuZCgpLnRoZW4oaGFuZGxlU3VzcGVuc2lvbiwgaGFuZGxlU3VzcGVuc2lvbik7XG4gICAgICB9LCAzMDAwMCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHJlc3VtZSB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCB3aGVuIGEgbmV3IHNvdW5kIGlzIHBsYXllZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9SZXN1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcgJiYgc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCBzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgPT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgc2VsZi5jdHgucmVzdW1lKCkudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3J1bm5pbmcnO1xuXG4gICAgICAgICAgLy8gRW1pdCB0byBhbGwgSG93bHMgdGhhdCB0aGUgYXVkaW8gaGFzIHJlc3VtZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgncmVzdW1lJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGluZycpIHtcbiAgICAgICAgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuICB9O1xuXG4gIC8vIFNldHVwIHRoZSBnbG9iYWwgYXVkaW8gY29udHJvbGxlci5cbiAgdmFyIEhvd2xlciA9IG5ldyBIb3dsZXJHbG9iYWwoKTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGFuIGF1ZGlvIGdyb3VwIGNvbnRyb2xsZXIuXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgKi9cbiAgdmFyIEhvd2wgPSBmdW5jdGlvbihvKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gVGhyb3cgYW4gZXJyb3IgaWYgbm8gc291cmNlIGlzIHByb3ZpZGVkLlxuICAgIGlmICghby5zcmMgfHwgby5zcmMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdBbiBhcnJheSBvZiBzb3VyY2UgZmlsZXMgbXVzdCBiZSBwYXNzZWQgd2l0aCBhbnkgbmV3IEhvd2wuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgc2VsZi5pbml0KG8pO1xuICB9O1xuICBIb3dsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IEhvd2wgZ3JvdXAgb2JqZWN0LlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2F1dG9wbGF5ID0gby5hdXRvcGxheSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2Zvcm1hdCA9ICh0eXBlb2Ygby5mb3JtYXQgIT09ICdzdHJpbmcnKSA/IG8uZm9ybWF0IDogW28uZm9ybWF0XTtcbiAgICAgIHNlbGYuX2h0bWw1ID0gby5odG1sNSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX211dGVkID0gby5tdXRlIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbG9vcCA9IG8ubG9vcCB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX3Bvb2wgPSBvLnBvb2wgfHwgNTtcbiAgICAgIHNlbGYuX3ByZWxvYWQgPSAodHlwZW9mIG8ucHJlbG9hZCA9PT0gJ2Jvb2xlYW4nIHx8IG8ucHJlbG9hZCA9PT0gJ21ldGFkYXRhJykgPyBvLnByZWxvYWQgOiB0cnVlO1xuICAgICAgc2VsZi5fcmF0ZSA9IG8ucmF0ZSB8fCAxO1xuICAgICAgc2VsZi5fc3ByaXRlID0gby5zcHJpdGUgfHwge307XG4gICAgICBzZWxmLl9zcmMgPSAodHlwZW9mIG8uc3JjICE9PSAnc3RyaW5nJykgPyBvLnNyYyA6IFtvLnNyY107XG4gICAgICBzZWxmLl92b2x1bWUgPSBvLnZvbHVtZSAhPT0gdW5kZWZpbmVkID8gby52b2x1bWUgOiAxO1xuICAgICAgc2VsZi5feGhyID0ge1xuICAgICAgICBtZXRob2Q6IG8ueGhyICYmIG8ueGhyLm1ldGhvZCA/IG8ueGhyLm1ldGhvZCA6ICdHRVQnLFxuICAgICAgICBoZWFkZXJzOiBvLnhociAmJiBvLnhoci5oZWFkZXJzID8gby54aHIuaGVhZGVycyA6IG51bGwsXG4gICAgICAgIHdpdGhDcmVkZW50aWFsczogby54aHIgJiYgby54aHIud2l0aENyZWRlbnRpYWxzID8gby54aHIud2l0aENyZWRlbnRpYWxzIDogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhbGwgb3RoZXIgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSAwO1xuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmLl9lbmRUaW1lcnMgPSB7fTtcbiAgICAgIHNlbGYuX3F1ZXVlID0gW107XG4gICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbmVuZCA9IG8ub25lbmQgPyBbe2ZuOiBvLm9uZW5kfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uZmFkZSA9IG8ub25mYWRlID8gW3tmbjogby5vbmZhZGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkID0gby5vbmxvYWQgPyBbe2ZuOiBvLm9ubG9hZH1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWRlcnJvciA9IG8ub25sb2FkZXJyb3IgPyBbe2ZuOiBvLm9ubG9hZGVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheWVycm9yID0gby5vbnBsYXllcnJvciA/IFt7Zm46IG8ub25wbGF5ZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wYXVzZSA9IG8ub25wYXVzZSA/IFt7Zm46IG8ub25wYXVzZX1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXkgPSBvLm9ucGxheSA/IFt7Zm46IG8ub25wbGF5fV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc3RvcCA9IG8ub25zdG9wID8gW3tmbjogby5vbnN0b3B9XSA6IFtdO1xuICAgICAgc2VsZi5fb25tdXRlID0gby5vbm11dGUgPyBbe2ZuOiBvLm9ubXV0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnZvbHVtZSA9IG8ub252b2x1bWUgPyBbe2ZuOiBvLm9udm9sdW1lfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmF0ZSA9IG8ub25yYXRlID8gW3tmbjogby5vbnJhdGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zZWVrID0gby5vbnNlZWsgPyBbe2ZuOiBvLm9uc2Vla31dIDogW107XG4gICAgICBzZWxmLl9vbnVubG9jayA9IG8ub251bmxvY2sgPyBbe2ZuOiBvLm9udW5sb2NrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmVzdW1lID0gW107XG5cbiAgICAgIC8vIFdlYiBBdWRpbyBvciBIVE1MNSBBdWRpbz9cbiAgICAgIHNlbGYuX3dlYkF1ZGlvID0gSG93bGVyLnVzaW5nV2ViQXVkaW8gJiYgIXNlbGYuX2h0bWw1O1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IHRyeSB0byBlbmFibGUgYXVkaW8uXG4gICAgICBpZiAodHlwZW9mIEhvd2xlci5jdHggIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHggJiYgSG93bGVyLmF1dG9VbmxvY2spIHtcbiAgICAgICAgSG93bGVyLl91bmxvY2tBdWRpbygpO1xuICAgICAgfVxuXG4gICAgICAvLyBLZWVwIHRyYWNrIG9mIHRoaXMgSG93bCBncm91cCBpbiB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuXG4gICAgICBIb3dsZXIuX2hvd2xzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIElmIHRoZXkgc2VsZWN0ZWQgYXV0b3BsYXksIGFkZCBhIHBsYXkgZXZlbnQgdG8gdGhlIGxvYWQgcXVldWUuXG4gICAgICBpZiAoc2VsZi5fYXV0b3BsYXkpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9hZCB0aGUgc291cmNlIGZpbGUgdW5sZXNzIG90aGVyd2lzZSBzcGVjaWZpZWQuXG4gICAgICBpZiAoc2VsZi5fcHJlbG9hZCAmJiBzZWxmLl9wcmVsb2FkICE9PSAnbm9uZScpIHtcbiAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBhdWRpbyBmaWxlLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBsb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB1cmwgPSBudWxsO1xuXG4gICAgICAvLyBJZiBubyBhdWRpbyBpcyBhdmFpbGFibGUsIHF1aXQgaW1tZWRpYXRlbHkuXG4gICAgICBpZiAoSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGF1ZGlvIHN1cHBvcnQuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIG91ciBzb3VyY2UgaXMgaW4gYW4gYXJyYXkuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuX3NyYyA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgc2VsZi5fc3JjID0gW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCB0aGUgc291cmNlcyBhbmQgcGljayB0aGUgZmlyc3Qgb25lIHRoYXQgaXMgY29tcGF0aWJsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zcmMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdmFyIGV4dCwgc3RyO1xuXG4gICAgICAgIGlmIChzZWxmLl9mb3JtYXQgJiYgc2VsZi5fZm9ybWF0W2ldKSB7XG4gICAgICAgICAgLy8gSWYgYW4gZXh0ZW5zaW9uIHdhcyBzcGVjaWZpZWQsIHVzZSB0aGF0IGluc3RlYWQuXG4gICAgICAgICAgZXh0ID0gc2VsZi5fZm9ybWF0W2ldO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291cmNlIGlzIGEgc3RyaW5nLlxuICAgICAgICAgIHN0ciA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBpZiAodHlwZW9mIHN0ciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdOb24tc3RyaW5nIGZvdW5kIGluIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMgLSBpZ25vcmluZy4nKTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIEV4dHJhY3QgdGhlIGZpbGUgZXh0ZW5zaW9uIGZyb20gdGhlIFVSTCBvciBiYXNlNjQgZGF0YSBVUkkuXG4gICAgICAgICAgZXh0ID0gL15kYXRhOmF1ZGlvXFwvKFteOyxdKyk7L2kuZXhlYyhzdHIpO1xuICAgICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgICBleHQgPSAvXFwuKFteLl0rKSQvLmV4ZWMoc3RyLnNwbGl0KCc/JywgMSlbMF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IGV4dFsxXS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvZyBhIHdhcm5pbmcgaWYgbm8gZXh0ZW5zaW9uIHdhcyBmb3VuZC5cbiAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ05vIGZpbGUgZXh0ZW5zaW9uIHdhcyBmb3VuZC4gQ29uc2lkZXIgdXNpbmcgdGhlIFwiZm9ybWF0XCIgcHJvcGVydHkgb3Igc3BlY2lmeSBhbiBleHRlbnNpb24uJyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBpZiB0aGlzIGV4dGVuc2lvbiBpcyBhdmFpbGFibGUuXG4gICAgICAgIGlmIChleHQgJiYgSG93bGVyLmNvZGVjcyhleHQpKSB7XG4gICAgICAgICAgdXJsID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdXJsKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBjb2RlYyBzdXBwb3J0IGZvciBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX3NyYyA9IHVybDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAvLyBJZiB0aGUgaG9zdGluZyBwYWdlIGlzIEhUVFBTIGFuZCB0aGUgc291cmNlIGlzbid0LFxuICAgICAgLy8gZHJvcCBkb3duIHRvIEhUTUw1IEF1ZGlvIHRvIGF2b2lkIE1peGVkIENvbnRlbnQgZXJyb3JzLlxuICAgICAgaWYgKHdpbmRvdy5sb2NhdGlvbi5wcm90b2NvbCA9PT0gJ2h0dHBzOicgJiYgdXJsLnNsaWNlKDAsIDUpID09PSAnaHR0cDonKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IHNvdW5kIG9iamVjdCBhbmQgYWRkIGl0IHRvIHRoZSBwb29sLlxuICAgICAgbmV3IFNvdW5kKHNlbGYpO1xuXG4gICAgICAvLyBMb2FkIGFuZCBkZWNvZGUgdGhlIGF1ZGlvIGRhdGEgZm9yIHBsYXliYWNrLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIGxvYWRCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQbGF5IGEgc291bmQgb3IgcmVzdW1lIHByZXZpb3VzIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge1N0cmluZy9OdW1iZXJ9IHNwcml0ZSAgIFNwcml0ZSBuYW1lIGZvciBzcHJpdGUgcGxheWJhY2sgb3Igc291bmQgaWQgdG8gY29udGludWUgcHJldmlvdXMuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9ICAgICAgICAgIFNvdW5kIElELlxuICAgICAqL1xuICAgIHBsYXk6IGZ1bmN0aW9uKHNwcml0ZSwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpZCA9IG51bGw7XG5cbiAgICAgIC8vIERldGVybWluZSBpZiBhIHNwcml0ZSwgc291bmQgaWQgb3Igbm90aGluZyB3YXMgcGFzc2VkXG4gICAgICBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBzcHJpdGU7XG4gICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdzdHJpbmcnICYmIHNlbGYuX3N0YXRlID09PSAnbG9hZGVkJyAmJiAhc2VsZi5fc3ByaXRlW3Nwcml0ZV0pIHtcbiAgICAgICAgLy8gSWYgdGhlIHBhc3NlZCBzcHJpdGUgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIFVzZSB0aGUgZGVmYXVsdCBzb3VuZCBzcHJpdGUgKHBsYXlzIHRoZSBmdWxsIGF1ZGlvIGxlbmd0aCkuXG4gICAgICAgIHNwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgc2luZ2xlIHBhdXNlZCBzb3VuZCB0aGF0IGlzbid0IGVuZGVkLlxuICAgICAgICAvLyBJZiB0aGVyZSBpcywgcGxheSB0aGF0IHNvdW5kLiBJZiBub3QsIGNvbnRpbnVlIGFzIHVzdWFsLlxuICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgdmFyIG51bSA9IDA7XG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkICYmICFzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgICAgIG51bSsrO1xuICAgICAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1tpXS5faWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKG51bSA9PT0gMSkge1xuICAgICAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgaWQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNlbGVjdGVkIG5vZGUsIG9yIGdldCBvbmUgZnJvbSB0aGUgcG9vbC5cbiAgICAgIHZhciBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX2luYWN0aXZlU291bmQoKTtcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICBpZiAoIXNvdW5kKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3QgdGhlIHNwcml0ZSBkZWZpbml0aW9uLlxuICAgICAgaWYgKGlkICYmICFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gc291bmQuX3Nwcml0ZSB8fCAnX19kZWZhdWx0JztcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIHdlIG11c3Qgd2FpdCB0byBnZXQgdGhlIGF1ZGlvJ3MgZHVyYXRpb24uXG4gICAgICAvLyBXZSBhbHNvIG5lZWQgdG8gd2FpdCB0byBtYWtlIHN1cmUgd2UgZG9uJ3QgcnVuIGludG8gcmFjZSBjb25kaXRpb25zIHdpdGhcbiAgICAgIC8vIHRoZSBvcmRlciBvZiBmdW5jdGlvbiBjYWxscy5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgLy8gU2V0IHRoZSBzcHJpdGUgdmFsdWUgb24gdGhpcyBzb3VuZC5cbiAgICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgICAvLyBNYXJrIHRoaXMgc291bmQgYXMgbm90IGVuZGVkIGluIGNhc2UgYW5vdGhlciBzb3VuZCBpcyBwbGF5ZWQgYmVmb3JlIHRoaXMgb25lIGxvYWRzLlxuICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgICAvLyBBZGQgdGhlIHNvdW5kIHRvIHRoZSBxdWV1ZSB0byBiZSBwbGF5ZWQgb24gbG9hZC5cbiAgICAgICAgdmFyIHNvdW5kSWQgPSBzb3VuZC5faWQ7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheShzb3VuZElkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzb3VuZElkO1xuICAgICAgfVxuXG4gICAgICAvLyBEb24ndCBwbGF5IHRoZSBzb3VuZCBpZiBhbiBpZCB3YXMgcGFzc2VkIGFuZCBpdCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICBpZiAoaWQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgLy8gVHJpZ2dlciB0aGUgcGxheSBldmVudCwgaW4gb3JkZXIgdG8ga2VlcCBpdGVyYXRpbmcgdGhyb3VnaCBxdWV1ZS5cbiAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgncGxheScpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSBBdWRpb0NvbnRleHQgaXNuJ3Qgc3VzcGVuZGVkLCBhbmQgcmVzdW1lIGl0IGlmIGl0IGlzLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIEhvd2xlci5fYXV0b1Jlc3VtZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZXRlcm1pbmUgaG93IGxvbmcgdG8gcGxheSBmb3IgYW5kIHdoZXJlIHRvIHN0YXJ0IHBsYXlpbmcuXG4gICAgICB2YXIgc2VlayA9IE1hdGgubWF4KDAsIHNvdW5kLl9zZWVrID4gMCA/IHNvdW5kLl9zZWVrIDogc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwKTtcbiAgICAgIHZhciBkdXJhdGlvbiA9IE1hdGgubWF4KDAsICgoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWspO1xuICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgIHZhciBzdGFydCA9IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMDtcbiAgICAgIHZhciBzdG9wID0gKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMDtcbiAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgIC8vIE1hcmsgdGhlIHNvdW5kIGFzIGVuZGVkIGluc3RhbnRseSBzbyB0aGF0IHRoaXMgYXN5bmMgcGxheWJhY2tcbiAgICAgIC8vIGRvZXNuJ3QgZ2V0IGdyYWJiZWQgYnkgYW5vdGhlciBjYWxsIHRvIHBsYXkgd2hpbGUgdGhpcyBvbmUgd2FpdHMgdG8gc3RhcnQuXG4gICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgLy8gVXBkYXRlIHRoZSBwYXJhbWV0ZXJzIG9mIHRoZSBzb3VuZC5cbiAgICAgIHZhciBzZXRQYXJhbXMgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgIHNvdW5kLl9zdGFydCA9IHN0YXJ0O1xuICAgICAgICBzb3VuZC5fc3RvcCA9IHN0b3A7XG4gICAgICAgIHNvdW5kLl9sb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuICAgICAgfTtcblxuICAgICAgLy8gRW5kIHRoZSBzb3VuZCBpbnN0YW50bHkgaWYgc2VlayBpcyBhdCB0aGUgZW5kLlxuICAgICAgaWYgKHNlZWsgPj0gc3RvcCkge1xuICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQmVnaW4gdGhlIGFjdHVhbCBwbGF5YmFjay5cbiAgICAgIHZhciBub2RlID0gc291bmQuX25vZGU7XG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gV2ViIEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheVdlYkF1ZGlvID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICBzZWxmLl9yZWZyZXNoQnVmZmVyKHNvdW5kKTtcblxuICAgICAgICAgIC8vIFNldHVwIHRoZSBwbGF5YmFjayBwYXJhbXMuXG4gICAgICAgICAgdmFyIHZvbCA9IChzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQpID8gMCA6IHNvdW5kLl92b2x1bWU7XG4gICAgICAgICAgbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgICAvLyBQbGF5IHRoZSBzb3VuZCB1c2luZyB0aGUgc3VwcG9ydGVkIG1ldGhvZC5cbiAgICAgICAgICBpZiAodHlwZW9mIG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IHRpbWVyIGlmIG5vbmUgaXMgcHJlc2VudC5cbiAgICAgICAgICBpZiAodGltZW91dCAhPT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGlmIChIb3dsZXIuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBIb3dsZXIuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgICAgcGxheVdlYkF1ZGlvKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIGF1ZGlvIGNvbnRleHQgdG8gcmVzdW1lIGJlZm9yZSBwbGF5aW5nLlxuICAgICAgICAgIHNlbGYub25jZSgncmVzdW1lJywgcGxheVdlYkF1ZGlvKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gSFRNTDUgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5SHRtbDUgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICBub2RlLm11dGVkID0gc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IEhvd2xlci5fbXV0ZWQgfHwgbm9kZS5tdXRlZDtcbiAgICAgICAgICBub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgIC8vIFNvbWUgYnJvd3NlcnMgd2lsbCB0aHJvdyBhbiBlcnJvciBpZiB0aGlzIGlzIGNhbGxlZCB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBwbGF5ID0gbm9kZS5wbGF5KCk7XG5cbiAgICAgICAgICAgIC8vIFN1cHBvcnQgb2xkZXIgYnJvd3NlcnMgdGhhdCBkb24ndCBzdXBwb3J0IHByb21pc2VzLCBhbmQgdGh1cyBkb24ndCBoYXZlIHRoaXMgaXNzdWUuXG4gICAgICAgICAgICBpZiAocGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiBwbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgICAgICAgIC8vIEltcGxlbWVudHMgYSBsb2NrIHRvIHByZXZlbnQgRE9NRXhjZXB0aW9uOiBUaGUgcGxheSgpIHJlcXVlc3Qgd2FzIGludGVycnVwdGVkIGJ5IGEgY2FsbCB0byBwYXVzZSgpLlxuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAgICAgLy8gU2V0IHBhcmFtIHZhbHVlcyBpbW1lZGlhdGVseS5cbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG5cbiAgICAgICAgICAgICAgLy8gUmVsZWFzZXMgdGhlIGxvY2sgYW5kIGV4ZWN1dGVzIHF1ZXVlZCBhY3Rpb25zLlxuICAgICAgICAgICAgICBwbGF5XG4gICAgICAgICAgICAgICAgLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgLmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuXG4gICAgICAgICAgICAgICAgICAvLyBSZXNldCB0aGUgZW5kZWQgYW5kIHBhdXNlZCB2YWx1ZXMuXG4gICAgICAgICAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHRpbmcgcmF0ZSBiZWZvcmUgcGxheWluZyB3b24ndCB3b3JrIGluIElFLCBzbyB3ZSBzZXQgaXQgYWdhaW4gaGVyZS5cbiAgICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAgIC8vIElmIHRoZSBub2RlIGlzIHN0aWxsIHBhdXNlZCwgdGhlbiB3ZSBjYW4gYXNzdW1lIHRoZXJlIHdhcyBhIHBsYXliYWNrIGlzc3VlLlxuICAgICAgICAgICAgaWYgKG5vZGUucGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dXAgdGhlIGVuZCB0aW1lciBvbiBzcHJpdGVzIG9yIGxpc3RlbiBmb3IgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgICAgICAgaWYgKHNwcml0ZSAhPT0gJ19fZGVmYXVsdCcgfHwgc291bmQuX2xvb3ApIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgLy8gRmlyZSBlbmRlZCBvbiB0aGlzIGF1ZGlvIG5vZGUuXG4gICAgICAgICAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsIGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIElmIHRoaXMgaXMgc3RyZWFtaW5nIGF1ZGlvLCBtYWtlIHN1cmUgdGhlIHNyYyBpcyBzZXQgYW5kIGxvYWQgYWdhaW4uXG4gICAgICAgIGlmIChub2RlLnNyYyA9PT0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJykge1xuICAgICAgICAgIG5vZGUuc3JjID0gc2VsZi5fc3JjO1xuICAgICAgICAgIG5vZGUubG9hZCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUGxheSBpbW1lZGlhdGVseSBpZiByZWFkeSwgb3Igd2FpdCBmb3IgdGhlICdjYW5wbGF5dGhyb3VnaCdlIHZlbnQuXG4gICAgICAgIHZhciBsb2FkZWROb1JlYWR5U3RhdGUgPSAod2luZG93ICYmIHdpbmRvdy5lamVjdGEpIHx8ICghbm9kZS5yZWFkeVN0YXRlICYmIEhvd2xlci5fbmF2aWdhdG9yLmlzQ29jb29uSlMpO1xuICAgICAgICBpZiAobm9kZS5yZWFkeVN0YXRlID49IDMgfHwgbG9hZGVkTm9SZWFkeVN0YXRlKSB7XG4gICAgICAgICAgcGxheUh0bWw1KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAgICAgdmFyIGxpc3RlbmVyID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICAvLyBCZWdpbiBwbGF5YmFjay5cbiAgICAgICAgICAgIHBsYXlIdG1sNSgpO1xuXG4gICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuICAgICAgICAgIH07XG4gICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBhdXNlIHBsYXliYWNrIGFuZCBzYXZlIGN1cnJlbnQgcG9zaXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHBhdXNlIGFsbCBpbiBncm91cCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBwYXVzZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQgb3IgYSBwbGF5KCkgcHJvbWlzZSBpcyBwZW5kaW5nLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gcGF1c2Ugd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BhdXNlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgcGF1c2VkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWxmLnNlZWsoaWRzW2ldKTtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRmlyZSB0aGUgcGF1c2UgZXZlbnQsIHVubGVzcyBgdHJ1ZWAgaXMgcGFzc2VkIGFzIHRoZSAybmQgYXJndW1lbnQuXG4gICAgICAgIGlmICghYXJndW1lbnRzWzFdKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgncGF1c2UnLCBzb3VuZCA/IHNvdW5kLl9pZCA6IG51bGwpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdG9wIHBsYXliYWNrIGFuZCByZXNldCB0byBzdGFydC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gc3RvcCBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbihpZCwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzdG9wIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzdG9wJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zdG9wKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBzdG9wcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kJ3MgQXVkaW9CdWZmZXJTb3VyY2VOb2RlIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuXG4gICAgICAgICAgICAgIC8vIElmIHRoaXMgaXMgYSBsaXZlIHN0cmVhbSwgc3RvcCBkb3dubG9hZCBvbmNlIHRoZSBhdWRpbyBpcyBzdG9wcGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzdG9wJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIE11dGUvdW5tdXRlIGEgc2luZ2xlIHNvdW5kIG9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIFNldCB0byB0cnVlIHRvIG11dGUgYW5kIGZhbHNlIHRvIHVubXV0ZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFRoZSBzb3VuZCBJRCB0byB1cGRhdGUgKG9taXQgdG8gbXV0ZS91bm11dGUgYWxsKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIG11dGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnbXV0ZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYubXV0ZShtdXRlZCwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIGFwcGx5aW5nIG11dGUvdW5tdXRlIHRvIGFsbCBzb3VuZHMsIHVwZGF0ZSB0aGUgZ3JvdXAncyB2YWx1ZS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGlmICh0eXBlb2YgbXV0ZWQgPT09ICdib29sZWFuJykge1xuICAgICAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX211dGVkO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIG11dGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgICAgIC8vIENhbmNlbCBhY3RpdmUgZmFkZSBhbmQgc2V0IHRoZSB2b2x1bWUgdG8gdGhlIGVuZCB2YWx1ZS5cbiAgICAgICAgICBpZiAoc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShzb3VuZC5faWQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzb3VuZC5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IEhvd2xlci5fbXV0ZWQgPyB0cnVlIDogbXV0ZWQ7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnbXV0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHZvbHVtZSBvZiB0aGlzIHNvdW5kIG9yIG9mIHRoZSBIb3dsIGdyb3VwLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICB2b2x1bWUoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZvbHVtZSB2YWx1ZS5cbiAgICAgKiAgIHZvbHVtZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHZvbHVtZS5cbiAgICAgKiAgIHZvbHVtZSh2b2wpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHZvbHVtZSh2b2wsIGlkKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHZvbCwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIHZhbHVlIG9mIHRoZSBncm91cHMnIHZvbHVtZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEgfHwgYXJncy5sZW5ndGggPT09IDIgJiYgdHlwZW9mIGFyZ3NbMV0gPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyB2b2x1bWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIG9yIHJldHVybiB0aGUgY3VycmVudCB2b2x1bWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugdm9sdW1lIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3ZvbHVtZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnZvbHVtZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCB2b2x1bWUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgICAgaWYgKCFhcmdzWzJdKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkW2ldKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHZvbCAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgndm9sdW1lJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5fc291bmRzWzBdO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fdm9sdW1lIDogMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZhZGUgYSBjdXJyZW50bHkgcGxheWluZyBzb3VuZCBiZXR3ZWVuIHR3byB2b2x1bWVzIChpZiBubyBpZCBpcyBwYXNzZWQsIGFsbCBzb3VuZHMgd2lsbCBmYWRlKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCAob21pdCB0byBmYWRlIGFsbCBzb3VuZHMpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgZmFkZTogZnVuY3Rpb24oZnJvbSwgdG8sIGxlbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBmYWRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdmYWRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5mYWRlKGZyb20sIHRvLCBsZW4sIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIHRvL2Zyb20vbGVuIHZhbHVlcyBhcmUgbnVtYmVycy5cbiAgICAgIGZyb20gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KGZyb20pKSwgMSk7XG4gICAgICB0byA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQodG8pKSwgMSk7XG4gICAgICBsZW4gPSBwYXJzZUZsb2F0KGxlbik7XG5cbiAgICAgIC8vIFNldCB0aGUgdm9sdW1lIHRvIHRoZSBzdGFydCBwb3NpdGlvbi5cbiAgICAgIHNlbGYudm9sdW1lKGZyb20sIGlkKTtcblxuICAgICAgLy8gRmFkZSB0aGUgdm9sdW1lIG9mIG9uZSBvciBhbGwgc291bmRzLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbGluZWFyIGZhZGUgb3IgZmFsbCBiYWNrIHRvIHRpbWVvdXRzIHdpdGggSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFN0b3AgdGhlIHByZXZpb3VzIGZhZGUgaWYgbm8gc3ByaXRlIGlzIGJlaW5nIHVzZWQgKG90aGVyd2lzZSwgdm9sdW1lIGhhbmRsZXMgdGhpcykuXG4gICAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvLCBsZXQgdGhlIG5hdGl2ZSBtZXRob2RzIGRvIHRoZSBhY3R1YWwgZmFkZS5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgdmFyIGN1cnJlbnRUaW1lID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgICAgIHZhciBlbmQgPSBjdXJyZW50VGltZSArIChsZW4gLyAxMDAwKTtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSBmcm9tO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShmcm9tLCBjdXJyZW50VGltZSk7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRvLCBlbmQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3N0YXJ0RmFkZUludGVydmFsKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZHNbaV0sIHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdGFydHMgdGhlIGludGVybmFsIGludGVydmFsIHRvIGZhZGUgYSBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IHNvdW5kIFJlZmVyZW5jZSB0byBzb3VuZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaXNHcm91cCAgIElmIHRydWUsIHNldCB0aGUgdm9sdW1lIG9uIHRoZSBncm91cC5cbiAgICAgKi9cbiAgICBfc3RhcnRGYWRlSW50ZXJ2YWw6IGZ1bmN0aW9uKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZCwgaXNHcm91cCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHZvbCA9IGZyb207XG4gICAgICB2YXIgZGlmZiA9IHRvIC0gZnJvbTtcbiAgICAgIHZhciBzdGVwcyA9IE1hdGguYWJzKGRpZmYgLyAwLjAxKTtcbiAgICAgIHZhciBzdGVwTGVuID0gTWF0aC5tYXgoNCwgKHN0ZXBzID4gMCkgPyBsZW4gLyBzdGVwcyA6IGxlbik7XG4gICAgICB2YXIgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuXG4gICAgICAvLyBTdG9yZSB0aGUgdmFsdWUgYmVpbmcgZmFkZWQgdG8uXG4gICAgICBzb3VuZC5fZmFkZVRvID0gdG87XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIHZhbHVlIG9uIGVhY2ggaW50ZXJ2YWwgdGljay5cbiAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IHNldEludGVydmFsKGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBiYXNlZCBvbiB0aGUgdGltZSBzaW5jZSB0aGUgbGFzdCB0aWNrLlxuICAgICAgICB2YXIgdGljayA9IChEYXRlLm5vdygpIC0gbGFzdFRpY2spIC8gbGVuO1xuICAgICAgICBsYXN0VGljayA9IERhdGUubm93KCk7XG4gICAgICAgIHZvbCArPSBkaWZmICogdGljaztcblxuICAgICAgICAvLyBSb3VuZCB0byB3aXRoaW4gMiBkZWNpbWFsIHBvaW50cy5cbiAgICAgICAgdm9sID0gTWF0aC5yb3VuZCh2b2wgKiAxMDApIC8gMTAwO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdm9sdW1lIGlzIGluIHRoZSByaWdodCBib3VuZHMuXG4gICAgICAgIGlmIChkaWZmIDwgMCkge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWF4KHRvLCB2b2wpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWluKHRvLCB2b2wpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hhbmdlIHRoZSB2b2x1bWUuXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi52b2x1bWUodm9sLCBzb3VuZC5faWQsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCdzIHZvbHVtZS5cbiAgICAgICAgaWYgKGlzR3JvdXApIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHRoZSBmYWRlIGlzIGNvbXBsZXRlLCBzdG9wIGl0IGFuZCBmaXJlIGV2ZW50LlxuICAgICAgICBpZiAoKHRvIDwgZnJvbSAmJiB2b2wgPD0gdG8pIHx8ICh0byA+IGZyb20gJiYgdm9sID49IHRvKSkge1xuICAgICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICAgIHNlbGYudm9sdW1lKHRvLCBzb3VuZC5faWQpO1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9LCBzdGVwTGVuKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSW50ZXJuYWwgbWV0aG9kIHRoYXQgc3RvcHMgdGhlIGN1cnJlbnRseSBwbGF5aW5nIGZhZGUgd2hlblxuICAgICAqIGEgbmV3IGZhZGUgc3RhcnRzLCB2b2x1bWUgaXMgY2hhbmdlZCBvciB0aGUgc291bmQgaXMgc3RvcHBlZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9zdG9wRmFkZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMoSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgIHNlbGYudm9sdW1lKHNvdW5kLl9mYWRlVG8sIGlkKTtcbiAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBpZCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBsb29wIHBhcmFtZXRlciBvbiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBsb29wKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChsb29wKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIGZvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIGxvb3AobG9vcCwgaWQpIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvQm9vbGVhbn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgbG9vcCB2YWx1ZS5cbiAgICAgKi9cbiAgICBsb29wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIGxvb3AsIGlkLCBzb3VuZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgZm9yIGxvb3AgYW5kIGlkLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgZ3JvdSdzIGxvb3AgdmFsdWUuXG4gICAgICAgIHJldHVybiBzZWxmLl9sb29wO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdib29sZWFuJykge1xuICAgICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICAgIHNlbGYuX2xvb3AgPSBsb29wO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9sb29wIDogZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBsb29wZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9sb29wID0gbG9vcDtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IGxvb3A7XG4gICAgICAgICAgICBpZiAobG9vcCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3A7XG5cbiAgICAgICAgICAgICAgLy8gSWYgcGxheWluZywgcmVzdGFydCBwbGF5YmFjayB0byBlbnN1cmUgbG9vcGluZyB1cGRhdGVzLlxuICAgICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkc1tpXSkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLnBhdXNlKGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHBsYXliYWNrIHJhdGUgb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgcmF0ZSgpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUocmF0ZSkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHJhdGUocmF0ZSwgaWQpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKi9cbiAgICByYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHJhdGUsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHJhdGUgb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHJhdGUgdmFsdWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGxheWJhY2sgcmF0ZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdmFsdWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHJhdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBsYXliYWNrIHJhdGUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3JhdGUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5yYXRlLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHJhdGUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fcmF0ZSA9IHJhdGU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIC8vIEtlZXAgdHJhY2sgb2Ygb3VyIHBvc2l0aW9uIHdoZW4gdGhlIHJhdGUgY2hhbmdlZCBhbmQgdXBkYXRlIHRoZSBwbGF5YmFja1xuICAgICAgICAgICAgLy8gc3RhcnQgcG9zaXRpb24gc28gd2UgY2FuIHByb3Blcmx5IGFkanVzdCB0aGUgc2VlayBwb3NpdGlvbiBmb3IgdGltZSBlbGFwc2VkLlxuICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZFtpXSkpIHtcbiAgICAgICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IHNlbGYuX3dlYkF1ZGlvID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSA6IHNvdW5kLl9wbGF5U3RhcnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzb3VuZC5fcmF0ZSA9IHJhdGU7XG5cbiAgICAgICAgICAgIC8vIENoYW5nZSB0aGUgcGxheWJhY2sgcmF0ZS5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShyYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGxheWJhY2tSYXRlID0gcmF0ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIHRpbWVycy5cbiAgICAgICAgICAgIHZhciBzZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgIHZhciBkdXJhdGlvbiA9ICgoc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdKSAvIDEwMDApIC0gc2VlaztcbiAgICAgICAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG5cbiAgICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IGVuZCB0aW1lciBpZiBzb3VuZCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkW2ldXSB8fCAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkW2ldKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW2lkW2ldXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdyYXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3JhdGUgOiBzZWxmLl9yYXRlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgc2VlayBwb3NpdGlvbiBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBzZWVrKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhzZWVrKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBzb3VuZCBub2RlLlxuICAgICAqICAgc2VlayhzZWVrLCBpZCkgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqL1xuICAgIHNlZWs6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgc2VlaywgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcG9zaXRpb24gb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyBzZWVrIHBvc2l0aW9uLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZXJlIGlzIG5vIElELCBiYWlsIG91dC5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHJldHVybiAwO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHNlZWsgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3NlZWsnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnNlZWsuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIHNlZWsgPj0gMCkge1xuICAgICAgICAgIC8vIFBhdXNlIHRoZSBzb3VuZCBhbmQgdXBkYXRlIHBvc2l0aW9uIGZvciByZXN0YXJ0aW5nIHBsYXliYWNrLlxuICAgICAgICAgIHZhciBwbGF5aW5nID0gc2VsZi5wbGF5aW5nKGlkKTtcbiAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCwgdHJ1ZSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gTW92ZSB0aGUgcG9zaXRpb24gb2YgdGhlIHRyYWNrIGFuZCBjYW5jZWwgdGltZXIuXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWQpO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSBzZWVrIHBvc2l0aW9uIGZvciBIVE1MNSBBdWRpby5cbiAgICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTZWVrIGFuZCBlbWl0IHdoZW4gcmVhZHkuXG4gICAgICAgICAgdmFyIHNlZWtBbmRFbWl0ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBpZiB0aGUgc291bmQgd2FzIHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgICBzZWxmLnBsYXkoaWQsIHRydWUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzZWVrJywgaWQpO1xuICAgICAgICAgIH07XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgcGxheSBsb2NrIHRvIGJlIHVuc2V0IGJlZm9yZSBlbWl0dGluZyAoSFRNTDUgQXVkaW8pLlxuICAgICAgICAgIGlmIChwbGF5aW5nICYmICFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIGVtaXRTZWVrID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIHJlYWxUaW1lID0gc2VsZi5wbGF5aW5nKGlkKSA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgLSBzb3VuZC5fcGxheVN0YXJ0IDogMDtcbiAgICAgICAgICAgIHZhciByYXRlU2VlayA9IHNvdW5kLl9yYXRlU2VlayA/IHNvdW5kLl9yYXRlU2VlayAtIHNvdW5kLl9zZWVrIDogMDtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fc2VlayArIChyYXRlU2VlayArIHJlYWxUaW1lICogTWF0aC5hYnMoc291bmQuX3JhdGUpKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYSBzcGVjaWZpYyBzb3VuZCBpcyBjdXJyZW50bHkgcGxheWluZyBvciBub3QgKGlmIGlkIGlzIHByb3ZpZGVkKSwgb3IgY2hlY2sgaWYgYXQgbGVhc3Qgb25lIG9mIHRoZSBzb3VuZHMgaW4gdGhlIGdyb3VwIGlzIHBsYXlpbmcgb3Igbm90LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gIGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHRoZSB3aG9sZSBzb3VuZCBncm91cCBpcyBjaGVja2VkLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59IFRydWUgaWYgcGxheWluZyBhbmQgZmFsc2UgaWYgbm90LlxuICAgICAqL1xuICAgIHBsYXlpbmc6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIENoZWNrIHRoZSBwYXNzZWQgc291bmQgSUQgKGlmIGFueSkuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAnbnVtYmVyJykge1xuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyAhc291bmQuX3BhdXNlZCA6IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBPdGhlcndpc2UsIGxvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGVjayBpZiBhbnkgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5fc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCB0aGUgZHVyYXRpb24gb2YgdGhpcyBzb3VuZC4gUGFzc2luZyBhIHNvdW5kIGlkIHdpbGwgcmV0dXJuIHRoZSBzcHJpdGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCByZXR1cm4gZnVsbCBzb3VyY2UgZHVyYXRpb24uXG4gICAgICogQHJldHVybiB7TnVtYmVyfSBBdWRpbyBkdXJhdGlvbiBpbiBzZWNvbmRzLlxuICAgICAqL1xuICAgIGR1cmF0aW9uOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGR1cmF0aW9uID0gc2VsZi5fZHVyYXRpb247XG5cbiAgICAgIC8vIElmIHdlIHBhc3MgYW4gSUQsIGdldCB0aGUgc291bmQgYW5kIHJldHVybiB0aGUgc3ByaXRlIGxlbmd0aC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgZHVyYXRpb24gPSBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0gLyAxMDAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gZHVyYXRpb247XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybnMgdGhlIGN1cnJlbnQgbG9hZGVkIHN0YXRlIG9mIHRoaXMgSG93bC5cbiAgICAgKiBAcmV0dXJuIHtTdHJpbmd9ICd1bmxvYWRlZCcsICdsb2FkaW5nJywgJ2xvYWRlZCdcbiAgICAgKi9cbiAgICBzdGF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4gdGhpcy5fc3RhdGU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSB0aGUgY3VycmVudCBIb3dsIG9iamVjdC5cbiAgICAgKiBUaGlzIHdpbGwgaW1tZWRpYXRlbHkgc3RvcCBhbGwgc291bmQgaW5zdGFuY2VzIGF0dGFjaGVkIHRvIHRoaXMgZ3JvdXAuXG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU3RvcCBwbGF5aW5nIGFueSBhY3RpdmUgc291bmRzLlxuICAgICAgdmFyIHNvdW5kcyA9IHNlbGYuX3NvdW5kcztcbiAgICAgIGZvciAodmFyIGk9MDsgaTxzb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gU3RvcCB0aGUgc291bmQgaWYgaXQgaXMgY3VycmVudGx5IHBsYXlpbmcuXG4gICAgICAgIGlmICghc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICBzZWxmLnN0b3Aoc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSZW1vdmUgdGhlIHNvdXJjZSBvciBkaXNjb25uZWN0LlxuICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gU2V0IHRoZSBzb3VyY2UgdG8gMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kc1tpXS5fbm9kZSk7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgYW55IGV2ZW50IGxpc3RlbmVycy5cbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzb3VuZHNbaV0uX2Vycm9yRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc291bmRzW2ldLl9sb2FkRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzb3VuZHNbaV0uX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBSZWxlYXNlIHRoZSBBdWRpbyBvYmplY3QgYmFjayB0byB0aGUgcG9vbC5cbiAgICAgICAgICBIb3dsZXIuX3JlbGVhc2VIdG1sNUF1ZGlvKHNvdW5kc1tpXS5fbm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBFbXB0eSBvdXQgYWxsIG9mIHRoZSBub2Rlcy5cbiAgICAgICAgZGVsZXRlIHNvdW5kc1tpXS5fbm9kZTtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgYWxsIHRpbWVycyBhcmUgY2xlYXJlZCBvdXQuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmRzW2ldLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSB0aGUgcmVmZXJlbmNlcyBpbiB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICB2YXIgaW5kZXggPSBIb3dsZXIuX2hvd2xzLmluZGV4T2Yoc2VsZik7XG4gICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICBIb3dsZXIuX2hvd2xzLnNwbGljZShpbmRleCwgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIERlbGV0ZSB0aGlzIHNvdW5kIGZyb20gdGhlIGNhY2hlIChpZiBubyBvdGhlciBIb3dsIGlzIHVzaW5nIGl0KS5cbiAgICAgIHZhciByZW1DYWNoZSA9IHRydWU7XG4gICAgICBmb3IgKGk9MDsgaTxIb3dsZXIuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChIb3dsZXIuX2hvd2xzW2ldLl9zcmMgPT09IHNlbGYuX3NyYyB8fCBzZWxmLl9zcmMuaW5kZXhPZihIb3dsZXIuX2hvd2xzW2ldLl9zcmMpID49IDApIHtcbiAgICAgICAgICByZW1DYWNoZSA9IGZhbHNlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChjYWNoZSAmJiByZW1DYWNoZSkge1xuICAgICAgICBkZWxldGUgY2FjaGVbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgZ2xvYmFsIGVycm9ycy5cbiAgICAgIEhvd2xlci5ub0F1ZGlvID0gZmFsc2U7XG5cbiAgICAgIC8vIENsZWFyIG91dCBgc2VsZmAuXG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYgPSBudWxsO1xuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50LlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgb25jZSAgKElOVEVSTkFMKSBNYXJrcyBldmVudCB0byBmaXJlIG9ubHkgb25jZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uOiBmdW5jdGlvbihldmVudCwgZm4sIGlkLCBvbmNlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBldmVudHMucHVzaChvbmNlID8ge2lkOiBpZCwgZm46IGZuLCBvbmNlOiBvbmNlfSA6IHtpZDogaWQsIGZuOiBmbn0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVtb3ZlIGEgY3VzdG9tIGV2ZW50LiBDYWxsIHdpdGhvdXQgcGFyYW1ldGVycyB0byByZW1vdmUgYWxsIGV2ZW50cy5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gcmVtb3ZlLiBMZWF2ZSBlbXB0eSB0byByZW1vdmUgYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgcmVtb3ZlIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9mZjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIEFsbG93IHBhc3NpbmcganVzdCBhbiBldmVudCBhbmQgSUQuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IGZuO1xuICAgICAgICBmbiA9IG51bGw7XG4gICAgICB9XG5cbiAgICAgIGlmIChmbiB8fCBpZCkge1xuICAgICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIHJlbW92ZSB0aGUgcGFzc2VkIGZ1bmN0aW9uLlxuICAgICAgICBmb3IgKGk9MDsgaTxldmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICB2YXIgaXNJZCA9IChpZCA9PT0gZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICBpZiAoZm4gPT09IGV2ZW50c1tpXS5mbiAmJiBpc0lkIHx8ICFmbiAmJiBpc0lkKSB7XG4gICAgICAgICAgICBldmVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50KSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIHRoaXMgdHlwZS5cbiAgICAgICAgc2VsZlsnX29uJyArIGV2ZW50XSA9IFtdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgZXZlcnkgdHlwZS5cbiAgICAgICAgdmFyIGtleXMgPSBPYmplY3Qua2V5cyhzZWxmKTtcbiAgICAgICAgZm9yIChpPTA7IGk8a2V5cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICgoa2V5c1tpXS5pbmRleE9mKCdfb24nKSA9PT0gMCkgJiYgQXJyYXkuaXNBcnJheShzZWxmW2tleXNbaV1dKSkge1xuICAgICAgICAgICAgc2VsZltrZXlzW2ldXSA9IFtdO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50IGFuZCByZW1vdmUgaXQgb25jZSBmaXJlZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbmNlOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYub24oZXZlbnQsIGZuLCBpZCwgMSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBFbWl0IGFsbCBldmVudHMgb2YgYSBzcGVjaWZpYyB0eXBlIGFuZCBwYXNzIHRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBTb3VuZCBJRC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IG1zZyAgIE1lc3NhZ2UgdG8gZ28gd2l0aCBldmVudC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbWl0OiBmdW5jdGlvbihldmVudCwgaWQsIG1zZykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgZmlyZSBhbGwgZnVuY3Rpb25zLlxuICAgICAgZm9yICh2YXIgaT1ldmVudHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICAvLyBPbmx5IGZpcmUgdGhlIGxpc3RlbmVyIGlmIHRoZSBjb3JyZWN0IElEIGlzIHVzZWQuXG4gICAgICAgIGlmICghZXZlbnRzW2ldLmlkIHx8IGV2ZW50c1tpXS5pZCA9PT0gaWQgfHwgZXZlbnQgPT09ICdsb2FkJykge1xuICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oZm4pIHtcbiAgICAgICAgICAgIGZuLmNhbGwodGhpcywgaWQsIG1zZyk7XG4gICAgICAgICAgfS5iaW5kKHNlbGYsIGV2ZW50c1tpXS5mbiksIDApO1xuXG4gICAgICAgICAgLy8gSWYgdGhpcyBldmVudCB3YXMgc2V0dXAgd2l0aCBgb25jZWAsIHJlbW92ZSBpdC5cbiAgICAgICAgICBpZiAoZXZlbnRzW2ldLm9uY2UpIHtcbiAgICAgICAgICAgIHNlbGYub2ZmKGV2ZW50LCBldmVudHNbaV0uZm4sIGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFBhc3MgdGhlIGV2ZW50IHR5cGUgaW50byBsb2FkIHF1ZXVlIHNvIHRoYXQgaXQgY2FuIGNvbnRpbnVlIHN0ZXBwaW5nLlxuICAgICAgc2VsZi5fbG9hZFF1ZXVlKGV2ZW50KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFF1ZXVlIG9mIGFjdGlvbnMgaW5pdGlhdGVkIGJlZm9yZSB0aGUgc291bmQgaGFzIGxvYWRlZC5cbiAgICAgKiBUaGVzZSB3aWxsIGJlIGNhbGxlZCBpbiBzZXF1ZW5jZSwgd2l0aCB0aGUgbmV4dCBvbmx5IGZpcmluZ1xuICAgICAqIGFmdGVyIHRoZSBwcmV2aW91cyBoYXMgZmluaXNoZWQgZXhlY3V0aW5nIChldmVuIGlmIGFzeW5jIGxpa2UgcGxheSkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfbG9hZFF1ZXVlOiBmdW5jdGlvbihldmVudCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fcXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB2YXIgdGFzayA9IHNlbGYuX3F1ZXVlWzBdO1xuXG4gICAgICAgIC8vIFJlbW92ZSB0aGlzIHRhc2sgaWYgYSBtYXRjaGluZyBldmVudCB3YXMgcGFzc2VkLlxuICAgICAgICBpZiAodGFzay5ldmVudCA9PT0gZXZlbnQpIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5zaGlmdCgpO1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSB0YXNrIGlmIG5vIGV2ZW50IHR5cGUgaXMgcGFzc2VkLlxuICAgICAgICBpZiAoIWV2ZW50KSB7XG4gICAgICAgICAgdGFzay5hY3Rpb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmlyZWQgd2hlbiBwbGF5YmFjayBlbmRzIGF0IHRoZSBlbmQgb2YgdGhlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbmRlZDogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlO1xuXG4gICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgSUUgYW5kIHRoZXJlIHdhcyBuZXR3b3JrIGxhdGVuY3kgd2UgbWF5IGJlIGNsaXBwaW5nXG4gICAgICAvLyBhdWRpbyBiZWZvcmUgaXQgY29tcGxldGVzIHBsYXlpbmcuIExldHMgY2hlY2sgdGhlIG5vZGUgdG8gbWFrZSBzdXJlIGl0XG4gICAgICAvLyBiZWxpZXZlcyBpdCBoYXMgY29tcGxldGVkLCBiZWZvcmUgZW5kaW5nIHRoZSBwbGF5YmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLnBhdXNlZCAmJiAhc291bmQuX25vZGUuZW5kZWQgJiYgc291bmQuX25vZGUuY3VycmVudFRpbWUgPCBzb3VuZC5fc3RvcCkge1xuICAgICAgICBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCAxMDApO1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gU2hvdWxkIHRoaXMgc291bmQgbG9vcD9cbiAgICAgIHZhciBsb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuXG4gICAgICAvLyBGaXJlIHRoZSBlbmRlZCBldmVudC5cbiAgICAgIHNlbGYuX2VtaXQoJ2VuZCcsIHNvdW5kLl9pZCk7XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGZvciBIVE1MNSBBdWRpbyBsb29wLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVzdGFydCB0aGlzIHRpbWVyIGlmIG9uIGEgV2ViIEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgdmFyIHRpbWVvdXQgPSAoKHNvdW5kLl9zdG9wIC0gc291bmQuX3N0YXJ0KSAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgfVxuXG4gICAgICAvLyBNYXJrIHRoZSBub2RlIGFzIHBhdXNlZC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuXG4gICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG5cbiAgICAgICAgLy8gQXR0ZW1wdCB0byBhdXRvLXN1c3BlbmQgQXVkaW9Db250ZXh0IGlmIG5vIHNvdW5kcyBhcmUgc3RpbGwgcGxheWluZy5cbiAgICAgICAgSG93bGVyLl9hdXRvU3VzcGVuZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBXaGVuIHVzaW5nIGEgc3ByaXRlLCBlbmQgdGhlIHRyYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENsZWFyIHRoZSBlbmQgdGltZXIgZm9yIGEgc291bmQgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYXJUaW1lcjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZF0pIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIHRpbWVvdXQgb3IgcmVtb3ZlIHRoZSBlbmRlZCBsaXN0ZW5lci5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLl9lbmRUaW1lcnNbaWRdICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX2VuZFRpbWVyc1tpZF0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tpZF0sIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBkZWxldGUgc2VsZi5fZW5kVGltZXJzW2lkXTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiB0aGUgc291bmQgaWRlbnRpZmllZCBieSB0aGlzIElELCBvciByZXR1cm4gbnVsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFNvdW5kIElEXG4gICAgICogQHJldHVybiB7T2JqZWN0fSAgICBTb3VuZCBvYmplY3Qgb3IgbnVsbC5cbiAgICAgKi9cbiAgICBfc291bmRCeUlkOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgZmluZCB0aGUgb25lIHdpdGggdGhpcyBJRC5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKGlkID09PSBzZWxmLl9zb3VuZHNbaV0uX2lkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGluYWN0aXZlIHNvdW5kIGZyb20gdGhlIHBvb2wgb3IgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH0gU291bmQgcGxheWJhY2sgb2JqZWN0LlxuICAgICAqL1xuICAgIF9pbmFjdGl2ZVNvdW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgc2VsZi5fZHJhaW4oKTtcblxuICAgICAgLy8gRmluZCB0aGUgZmlyc3QgaW5hY3RpdmUgbm9kZSB0byByZWN5Y2xlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV0ucmVzZXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpbmFjdGl2ZSBub2RlIHdhcyBmb3VuZCwgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgIHJldHVybiBuZXcgU291bmQoc2VsZik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIERyYWluIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMgZnJvbSB0aGUgcG9vbC5cbiAgICAgKi9cbiAgICBfZHJhaW46IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGxpbWl0ID0gc2VsZi5fcG9vbDtcbiAgICAgIHZhciBjbnQgPSAwO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBJZiB0aGVyZSBhcmUgbGVzcyBzb3VuZHMgdGhhbiB0aGUgbWF4IHBvb2wgc2l6ZSwgd2UgYXJlIGRvbmUuXG4gICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCA8IGxpbWl0KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ291bnQgdGhlIG51bWJlciBvZiBpbmFjdGl2ZSBzb3VuZHMuXG4gICAgICBmb3IgKGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICBjbnQrKztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgZXhjZXNzIGluYWN0aXZlIHNvdW5kcywgZ29pbmcgaW4gcmV2ZXJzZSBvcmRlci5cbiAgICAgIGZvciAoaT1zZWxmLl9zb3VuZHMubGVuZ3RoIC0gMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIGlmIChjbnQgPD0gbGltaXQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIGF1ZGlvIHNvdXJjZSB3aGVuIHVzaW5nIFdlYiBBdWRpby5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc2VsZi5fc291bmRzW2ldLl9ub2RlKSB7XG4gICAgICAgICAgICBzZWxmLl9zb3VuZHNbaV0uX25vZGUuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBSZW1vdmUgc291bmRzIHVudGlsIHdlIGhhdmUgdGhlIHBvb2wgc2l6ZS5cbiAgICAgICAgICBzZWxmLl9zb3VuZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNudC0tO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbGwgSUQncyBmcm9tIHRoZSBzb3VuZHMgcG9vbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIE9ubHkgcmV0dXJuIG9uZSBJRCBpZiBvbmUgaXMgcGFzc2VkLlxuICAgICAqIEByZXR1cm4ge0FycmF5fSAgICBBcnJheSBvZiBJRHMuXG4gICAgICovXG4gICAgX2dldFNvdW5kSWRzOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICB2YXIgaWRzID0gW107XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZHMucHVzaChzZWxmLl9zb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBpZHM7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gW2lkXTtcbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgc291bmQgYmFjayBpbnRvIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9yZWZyZXNoQnVmZmVyOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgYnVmZmVyIHNvdXJjZSBmb3IgcGxheWJhY2suXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UgPSBIb3dsZXIuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IGNhY2hlW3NlbGYuX3NyY107XG5cbiAgICAgIC8vIENvbm5lY3QgdG8gdGhlIGNvcnJlY3Qgbm9kZS5cbiAgICAgIGlmIChzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9wYW5uZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCBsb29waW5nIGFuZCBwbGF5YmFjayByYXRlLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBzb3VuZC5fbG9vcDtcbiAgICAgIGlmIChzb3VuZC5fbG9vcCkge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3AgfHwgMDtcbiAgICAgIH1cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUoc291bmQuX3JhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUHJldmVudCBtZW1vcnkgbGVha3MgYnkgY2xlYW5pbmcgdXAgdGhlIGJ1ZmZlciBzb3VyY2UgYWZ0ZXIgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIFNvdW5kJ3MgYXVkaW8gbm9kZSBjb250YWluaW5nIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFuQnVmZmVyOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaXNJT1MgPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci52ZW5kb3IuaW5kZXhPZignQXBwbGUnKSA+PSAwO1xuXG4gICAgICBpZiAoIW5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoSG93bGVyLl9zY3JhdGNoQnVmZmVyICYmIG5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLm9uZW5kZWQgPSBudWxsO1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5kaXNjb25uZWN0KDApO1xuICAgICAgICBpZiAoaXNJT1MpIHtcbiAgICAgICAgICB0cnkgeyBub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBIb3dsZXIuX3NjcmF0Y2hCdWZmZXI7IH0gY2F0Y2goZSkge31cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgbm9kZS5idWZmZXJTb3VyY2UgPSBudWxsO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0IHRoZSBzb3VyY2UgdG8gYSAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBBdWRpbyBub2RlIHRvIGNsZWFyLlxuICAgICAqL1xuICAgIF9jbGVhclNvdW5kOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgY2hlY2tJRSA9IC9NU0lFIHxUcmlkZW50XFwvLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudCk7XG4gICAgICBpZiAoIWNoZWNrSUUpIHtcbiAgICAgICAgbm9kZS5zcmMgPSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBzb3VuZCBvYmplY3QsIHdoaWNoIGVhY2ggbm9kZSBhdHRhY2hlZCB0byBhIEhvd2wgZ3JvdXAgaXMgY29udGFpbmVkIGluLlxuICAgKiBAcGFyYW0ge09iamVjdH0gaG93bCBUaGUgSG93bCBwYXJlbnQgZ3JvdXAuXG4gICAqL1xuICB2YXIgU291bmQgPSBmdW5jdGlvbihob3dsKSB7XG4gICAgdGhpcy5fcGFyZW50ID0gaG93bDtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgU291bmQucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgU291bmQgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdGhlIGRlZmF1bHQgcGFyYW1ldGVycy5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSB1bmlxdWUgSUQgZm9yIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICAvLyBBZGQgaXRzZWxmIHRvIHRoZSBwYXJlbnQncyBwb29sLlxuICAgICAgcGFyZW50Ll9zb3VuZHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gQ3JlYXRlIHRoZSBuZXcgbm9kZS5cbiAgICAgIHNlbGYuY3JlYXRlKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDcmVhdGUgYW5kIHNldHVwIGEgbmV3IHNvdW5kIG9iamVjdCwgd2hldGhlciBIVE1MNSBBdWRpbyBvciBXZWIgQXVkaW8uXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgY3JlYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG4gICAgICB2YXIgdm9sdW1lID0gKEhvd2xlci5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgc2VsZi5fcGFyZW50Ll9tdXRlZCkgPyAwIDogc2VsZi5fdm9sdW1lO1xuXG4gICAgICBpZiAocGFyZW50Ll93ZWJBdWRpbykge1xuICAgICAgICAvLyBDcmVhdGUgdGhlIGdhaW4gbm9kZSBmb3IgY29udHJvbGxpbmcgdm9sdW1lICh0aGUgc291cmNlIHdpbGwgY29ubmVjdCB0byB0aGlzKS5cbiAgICAgICAgc2VsZi5fbm9kZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc2VsZi5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNlbGYuX25vZGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fbm9kZS5jb25uZWN0KEhvd2xlci5tYXN0ZXJHYWluKTtcbiAgICAgIH0gZWxzZSBpZiAoIUhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIC8vIEdldCBhbiB1bmxvY2tlZCBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC5cbiAgICAgICAgc2VsZi5fbm9kZSA9IEhvd2xlci5fb2J0YWluSHRtbDVBdWRpbygpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgZXJyb3JzIChodHRwOi8vZGV2LnczLm9yZy9odG1sNS9zcGVjLWF1dGhvci12aWV3L3NwZWMuaHRtbCNtZWRpYWVycm9yKS5cbiAgICAgICAgc2VsZi5fZXJyb3JGbiA9IHNlbGYuX2Vycm9yTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yICdjYW5wbGF5dGhyb3VnaCcgZXZlbnQgdG8gbGV0IHVzIGtub3cgdGhlIHNvdW5kIGlzIHJlYWR5LlxuICAgICAgICBzZWxmLl9sb2FkRm4gPSBzZWxmLl9sb2FkTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIHRoZSAnZW5kZWQnIGV2ZW50IG9uIHRoZSBzb3VuZCB0byBhY2NvdW50IGZvciBlZGdlLWNhc2Ugd2hlcmVcbiAgICAgICAgLy8gYSBmaW5pdGUgc291bmQgaGFzIGEgZHVyYXRpb24gb2YgSW5maW5pdHkuXG4gICAgICAgIHNlbGYuX2VuZEZuID0gc2VsZi5fZW5kTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gU2V0dXAgdGhlIG5ldyBhdWRpbyBub2RlLlxuICAgICAgICBzZWxmLl9ub2RlLnNyYyA9IHBhcmVudC5fc3JjO1xuICAgICAgICBzZWxmLl9ub2RlLnByZWxvYWQgPSBwYXJlbnQuX3ByZWxvYWQgPT09IHRydWUgPyAnYXV0bycgOiBwYXJlbnQuX3ByZWxvYWQ7XG4gICAgICAgIHNlbGYuX25vZGUudm9sdW1lID0gdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuXG4gICAgICAgIC8vIEJlZ2luIGxvYWRpbmcgdGhlIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fbm9kZS5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXNldCB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kIHRvIHRoZSBvcmlnaW5hbCBzdGF0ZSAoZm9yIHJlY3ljbGUpLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIHJlc2V0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBvZiB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcmF0ZVNlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIG5ldyBJRCBzbyB0aGF0IGl0IGlzbid0IGNvbmZ1c2VkIHdpdGggdGhlIHByZXZpb3VzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVycm9yIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lcnJvckxpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gRmlyZSBhbiBlcnJvciBldmVudCBhbmQgcGFzcyBiYWNrIHRoZSBjb2RlLlxuICAgICAgc2VsZi5fcGFyZW50Ll9lbWl0KCdsb2FkZXJyb3InLCBzZWxmLl9pZCwgc2VsZi5fbm9kZS5lcnJvciA/IHNlbGYuX25vZGUuZXJyb3IuY29kZSA6IDApO1xuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBjYW5wbGF5dGhyb3VnaCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfbG9hZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICAgIGlmIChPYmplY3Qua2V5cyhwYXJlbnQuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHBhcmVudC5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHBhcmVudC5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgICB9XG5cbiAgICAgIGlmIChwYXJlbnQuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICBwYXJlbnQuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgIHBhcmVudC5fZW1pdCgnbG9hZCcpO1xuICAgICAgICBwYXJlbnQuX2xvYWRRdWV1ZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlbmRlZCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZW5kTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gT25seSBoYW5kbGUgdGhlIGBlbmRlZGBgIGV2ZW50IGlmIHRoZSBkdXJhdGlvbiBpcyBJbmZpbml0eS5cbiAgICAgIGlmIChwYXJlbnQuX2R1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhcmVudCBkdXJhdGlvbiB0byBtYXRjaCB0aGUgcmVhbCBhdWRpbyBkdXJhdGlvbi5cbiAgICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgc3ByaXRlIHRoYXQgY29ycmVzcG9uZHMgdG8gdGhlIHJlYWwgZHVyYXRpb24uXG4gICAgICAgIGlmIChwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgcGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID0gcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDA7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHJlZ3VsYXIgZW5kZWQgbWV0aG9kLlxuICAgICAgICBwYXJlbnQuX2VuZGVkKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIgc2luY2UgdGhlIGR1cmF0aW9uIGlzIG5vdyBjb3JyZWN0LlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG4gICAgfVxuICB9O1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICB2YXIgY2FjaGUgPSB7fTtcblxuICAvKipcbiAgICogQnVmZmVyIGEgc291bmQgZnJvbSBVUkwsIERhdGEgVVJJIG9yIGNhY2hlIGFuZCBkZWNvZGUgdG8gYXVkaW8gc291cmNlIChXZWIgQXVkaW8gQVBJKS5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKi9cbiAgdmFyIGxvYWRCdWZmZXIgPSBmdW5jdGlvbihzZWxmKSB7XG4gICAgdmFyIHVybCA9IHNlbGYuX3NyYztcblxuICAgIC8vIENoZWNrIGlmIHRoZSBidWZmZXIgaGFzIGFscmVhZHkgYmVlbiBjYWNoZWQgYW5kIHVzZSBpdCBpbnN0ZWFkLlxuICAgIGlmIChjYWNoZVt1cmxdKSB7XG4gICAgICAvLyBTZXQgdGhlIGR1cmF0aW9uIGZyb20gdGhlIGNhY2hlLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSBjYWNoZVt1cmxdLmR1cmF0aW9uO1xuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VuZCBpbnRvIHRoaXMgSG93bC5cbiAgICAgIGxvYWRTb3VuZChzZWxmKTtcblxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICgvXmRhdGE6W147XSs7YmFzZTY0LC8udGVzdCh1cmwpKSB7XG4gICAgICAvLyBEZWNvZGUgdGhlIGJhc2U2NCBkYXRhIFVSSSB3aXRob3V0IFhIUiwgc2luY2Ugc29tZSBicm93c2VycyBkb24ndCBzdXBwb3J0IGl0LlxuICAgICAgdmFyIGRhdGEgPSBhdG9iKHVybC5zcGxpdCgnLCcpWzFdKTtcbiAgICAgIHZhciBkYXRhVmlldyA9IG5ldyBVaW50OEFycmF5KGRhdGEubGVuZ3RoKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxkYXRhLmxlbmd0aDsgKytpKSB7XG4gICAgICAgIGRhdGFWaWV3W2ldID0gZGF0YS5jaGFyQ29kZUF0KGkpO1xuICAgICAgfVxuXG4gICAgICBkZWNvZGVBdWRpb0RhdGEoZGF0YVZpZXcuYnVmZmVyLCBzZWxmKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTG9hZCB0aGUgYnVmZmVyIGZyb20gdGhlIFVSTC5cbiAgICAgIHZhciB4aHIgPSBuZXcgWE1MSHR0cFJlcXVlc3QoKTtcbiAgICAgIHhoci5vcGVuKHNlbGYuX3hoci5tZXRob2QsIHVybCwgdHJ1ZSk7XG4gICAgICB4aHIud2l0aENyZWRlbnRpYWxzID0gc2VsZi5feGhyLndpdGhDcmVkZW50aWFscztcbiAgICAgIHhoci5yZXNwb25zZVR5cGUgPSAnYXJyYXlidWZmZXInO1xuXG4gICAgICAvLyBBcHBseSBhbnkgY3VzdG9tIGhlYWRlcnMgdG8gdGhlIHJlcXVlc3QuXG4gICAgICBpZiAoc2VsZi5feGhyLmhlYWRlcnMpIHtcbiAgICAgICAgT2JqZWN0LmtleXMoc2VsZi5feGhyLmhlYWRlcnMpLmZvckVhY2goZnVuY3Rpb24oa2V5KSB7XG4gICAgICAgICAgeGhyLnNldFJlcXVlc3RIZWFkZXIoa2V5LCBzZWxmLl94aHIuaGVhZGVyc1trZXldKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHhoci5vbmxvYWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGdldCBhIHN1Y2Nlc3NmdWwgcmVzcG9uc2UgYmFjay5cbiAgICAgICAgdmFyIGNvZGUgPSAoeGhyLnN0YXR1cyArICcnKVswXTtcbiAgICAgICAgaWYgKGNvZGUgIT09ICcwJyAmJiBjb2RlICE9PSAnMicgJiYgY29kZSAhPT0gJzMnKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0ZhaWxlZCBsb2FkaW5nIGF1ZGlvIGZpbGUgd2l0aCBzdGF0dXM6ICcgKyB4aHIuc3RhdHVzICsgJy4nKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBkZWNvZGVBdWRpb0RhdGEoeGhyLnJlc3BvbnNlLCBzZWxmKTtcbiAgICAgIH07XG4gICAgICB4aHIub25lcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBJZiB0aGVyZSBpcyBhbiBlcnJvciwgc3dpdGNoIHRvIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgICAgICBkZWxldGUgY2FjaGVbdXJsXTtcbiAgICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNhZmVYaHJTZW5kKHhocik7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZW5kIHRoZSBYSFIgcmVxdWVzdCB3cmFwcGVkIGluIGEgdHJ5L2NhdGNoLlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IHhociBYSFIgdG8gc2VuZC5cbiAgICovXG4gIHZhciBzYWZlWGhyU2VuZCA9IGZ1bmN0aW9uKHhocikge1xuICAgIHRyeSB7XG4gICAgICB4aHIuc2VuZCgpO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIHhoci5vbmVycm9yKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBEZWNvZGUgYXVkaW8gZGF0YSBmcm9tIGFuIGFycmF5IGJ1ZmZlci5cbiAgICogQHBhcmFtICB7QXJyYXlCdWZmZXJ9IGFycmF5YnVmZmVyIFRoZSBhdWRpbyBkYXRhLlxuICAgKiBAcGFyYW0gIHtIb3dsfSAgICAgICAgc2VsZlxuICAgKi9cbiAgdmFyIGRlY29kZUF1ZGlvRGF0YSA9IGZ1bmN0aW9uKGFycmF5YnVmZmVyLCBzZWxmKSB7XG4gICAgLy8gRmlyZSBhIGxvYWQgZXJyb3IgaWYgc29tZXRoaW5nIGJyb2tlLlxuICAgIHZhciBlcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0RlY29kaW5nIGF1ZGlvIGRhdGEgZmFpbGVkLicpO1xuICAgIH07XG5cbiAgICAvLyBMb2FkIHRoZSBzb3VuZCBvbiBzdWNjZXNzLlxuICAgIHZhciBzdWNjZXNzID0gZnVuY3Rpb24oYnVmZmVyKSB7XG4gICAgICBpZiAoYnVmZmVyICYmIHNlbGYuX3NvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNhY2hlW3NlbGYuX3NyY10gPSBidWZmZXI7XG4gICAgICAgIGxvYWRTb3VuZChzZWxmLCBidWZmZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXJyb3IoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgLy8gRGVjb2RlIHRoZSBidWZmZXIgaW50byBhbiBhdWRpbyBzb3VyY2UuXG4gICAgaWYgKHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YS5sZW5ndGggPT09IDEpIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyKS50aGVuKHN1Y2Nlc3MpLmNhdGNoKGVycm9yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIsIHN1Y2Nlc3MsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogU291bmQgaXMgbm93IGxvYWRlZCwgc28gZmluaXNoIHNldHRpbmcgZXZlcnl0aGluZyB1cCBhbmQgZmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqIEBwYXJhbSAge09iamVjdH0gYnVmZmVyIFRoZSBkZWNvZGVkIGJ1ZmZlciBzb3VuZCBzb3VyY2UuXG4gICAqL1xuICB2YXIgbG9hZFNvdW5kID0gZnVuY3Rpb24oc2VsZiwgYnVmZmVyKSB7XG4gICAgLy8gU2V0IHRoZSBkdXJhdGlvbi5cbiAgICBpZiAoYnVmZmVyICYmICFzZWxmLl9kdXJhdGlvbikge1xuICAgICAgc2VsZi5fZHVyYXRpb24gPSBidWZmZXIuZHVyYXRpb247XG4gICAgfVxuXG4gICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgIGlmIChPYmplY3Qua2V5cyhzZWxmLl9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgc2VsZi5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHNlbGYuX2R1cmF0aW9uICogMTAwMF19O1xuICAgIH1cblxuICAgIC8vIEZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZCcpO1xuICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgYXVkaW8gY29udGV4dCB3aGVuIGF2YWlsYWJsZSwgb3Igc3dpdGNoIHRvIEhUTUw1IEF1ZGlvIG1vZGUuXG4gICAqL1xuICB2YXIgc2V0dXBBdWRpb0NvbnRleHQgPSBmdW5jdGlvbigpIHtcbiAgICAvLyBJZiB3ZSBoYXZlIGFscmVhZHkgZGV0ZWN0ZWQgdGhhdCBXZWIgQXVkaW8gaXNuJ3Qgc3VwcG9ydGVkLCBkb24ndCBydW4gdGhpcyBzdGVwIGFnYWluLlxuICAgIGlmICghSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvIGFuZCBzZXR1cCB0aGUgQXVkaW9Db250ZXh0IGlmIHdlIGFyZS5cbiAgICB0cnkge1xuICAgICAgaWYgKHR5cGVvZiBBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgQXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiB3ZWJraXRBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgd2Via2l0QXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gY2F0Y2goZSkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgYXVkaW8gY29udGV4dCBjcmVhdGlvbiBzdGlsbCBmYWlsZWQsIHNldCB1c2luZyB3ZWIgYXVkaW8gdG8gZmFsc2UuXG4gICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGEgd2VidmlldyBpcyBiZWluZyB1c2VkIG9uIGlPUzggb3IgZWFybGllciAocmF0aGVyIHRoYW4gdGhlIGJyb3dzZXIpLlxuICAgIC8vIElmIGl0IGlzLCBkaXNhYmxlIFdlYiBBdWRpbyBhcyBpdCBjYXVzZXMgY3Jhc2hpbmcuXG4gICAgdmFyIGlPUyA9ICgvaVAoaG9uZXxvZHxhZCkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IucGxhdGZvcm0pKTtcbiAgICB2YXIgYXBwVmVyc2lvbiA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLmFwcFZlcnNpb24ubWF0Y2goL09TIChcXGQrKV8oXFxkKylfPyhcXGQrKT8vKTtcbiAgICB2YXIgdmVyc2lvbiA9IGFwcFZlcnNpb24gPyBwYXJzZUludChhcHBWZXJzaW9uWzFdLCAxMCkgOiBudWxsO1xuICAgIGlmIChpT1MgJiYgdmVyc2lvbiAmJiB2ZXJzaW9uIDwgOSkge1xuICAgICAgdmFyIHNhZmFyaSA9IC9zYWZhcmkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50LnRvTG93ZXJDYXNlKCkpO1xuICAgICAgaWYgKEhvd2xlci5fbmF2aWdhdG9yICYmICFzYWZhcmkpIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYW5kIGV4cG9zZSB0aGUgbWFzdGVyIEdhaW5Ob2RlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvICh1c2VmdWwgZm9yIHBsdWdpbnMgb3IgYWR2YW5jZWQgdXNhZ2UpLlxuICAgIGlmIChIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4gPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKEhvd2xlci5fbXV0ZWQgPyAwIDogSG93bGVyLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uY29ubmVjdChIb3dsZXIuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICB9XG5cbiAgICAvLyBSZS1ydW4gdGhlIHNldHVwIG9uIEhvd2xlci5cbiAgICBIb3dsZXIuX3NldHVwKCk7XG4gIH07XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIEFNRCAoQXN5bmNocm9ub3VzIE1vZHVsZSBEZWZpbml0aW9uKSBsaWJyYXJpZXMgc3VjaCBhcyByZXF1aXJlLmpzLlxuICBpZiAodHlwZW9mIGRlZmluZSA9PT0gJ2Z1bmN0aW9uJyAmJiBkZWZpbmUuYW1kKSB7XG4gICAgZGVmaW5lKFtdLCBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIEhvd2xlcjogSG93bGVyLFxuICAgICAgICBIb3dsOiBIb3dsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIENvbW1vbkpTIGxpYnJhcmllcyBzdWNoIGFzIGJyb3dzZXJpZnkuXG4gIGlmICh0eXBlb2YgZXhwb3J0cyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBleHBvcnRzLkhvd2xlciA9IEhvd2xlcjtcbiAgICBleHBvcnRzLkhvd2wgPSBIb3dsO1xuICB9XG5cbiAgLy8gQWRkIHRvIGdsb2JhbCBpbiBOb2RlLmpzIChmb3IgdGVzdGluZywgZXRjKS5cbiAgaWYgKHR5cGVvZiBnbG9iYWwgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZ2xvYmFsLkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICBnbG9iYWwuSG93bGVyID0gSG93bGVyO1xuICAgIGdsb2JhbC5Ib3dsID0gSG93bDtcbiAgICBnbG9iYWwuU291bmQgPSBTb3VuZDtcbiAgfSBlbHNlIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJykgeyAgLy8gRGVmaW5lIGdsb2JhbGx5IGluIGNhc2UgQU1EIGlzIG5vdCBhdmFpbGFibGUgb3IgdW51c2VkLlxuICAgIHdpbmRvdy5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgd2luZG93Lkhvd2xlciA9IEhvd2xlcjtcbiAgICB3aW5kb3cuSG93bCA9IEhvd2w7XG4gICAgd2luZG93LlNvdW5kID0gU291bmQ7XG4gIH1cbn0pKCk7XG5cblxuLyohXG4gKiAgU3BhdGlhbCBQbHVnaW4gLSBBZGRzIHN1cHBvcnQgZm9yIHN0ZXJlbyBhbmQgM0QgYXVkaW8gd2hlcmUgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZC5cbiAqICBcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8vIFNldHVwIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fcG9zID0gWzAsIDAsIDBdO1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9vcmllbnRhdGlvbiA9IFswLCAwLCAtMSwgMCwgMSwgMF07XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBIZWxwZXIgbWV0aG9kIHRvIHVwZGF0ZSB0aGUgc3RlcmVvIHBhbm5pbmcgcG9zaXRpb24gb2YgYWxsIGN1cnJlbnQgSG93bHMuXG4gICAqIEZ1dHVyZSBIb3dscyB3aWxsIG5vdCB1c2UgdGhpcyB2YWx1ZSB1bmxlc3MgZXhwbGljaXRseSBzZXQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEByZXR1cm4ge0hvd2xlci9OdW1iZXJ9ICAgICBTZWxmIG9yIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCB1cGRhdGUgdGhlaXIgc3RlcmVvIHBhbm5pbmcuXG4gICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICBzZWxmLl9ob3dsc1tpXS5zdGVyZW8ocGFuKTtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyIGluIDNEIGNhcnRlc2lhbiBzcGFjZS4gU291bmRzIHVzaW5nXG4gICAqIDNEIHBvc2l0aW9uIHdpbGwgYmUgcmVsYXRpdmUgdG8gdGhlIGxpc3RlbmVyJ3MgcG9zaXRpb24uXG4gICAqIEBwYXJhbSAge051bWJlcn0geCBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiBUaGUgei1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICBTZWxmIG9yIGN1cnJlbnQgbGlzdGVuZXIgcG9zaXRpb24uXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHopIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1sxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzJdIDogejtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWC5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblkuc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25aLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRQb3NpdGlvbihzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIHNwYWNlLlxuICAgKiBBIGZyb250IGFuZCB1cCB2ZWN0b3IgbXVzdCBiZSBwcm92aWRlZC4gVGhlIGZyb250IGlzIHRoZSBkaXJlY3Rpb24gdGhlXG4gICAqIGZhY2Ugb2YgdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nLCBhbmQgdXAgaXMgdGhlIGRpcmVjdGlvbiB0aGUgdG9wIG9mIHRoZVxuICAgKiBsaXN0ZW5lciBpcyBwb2ludGluZy4gVGh1cywgdGhlc2UgdmFsdWVzIGFyZSBleHBlY3RlZCB0byBiZSBhdCByaWdodCBhbmdsZXNcbiAgICogZnJvbSBlYWNoIG90aGVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHhVcCBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5VXAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0gelVwIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgb3JpZW50YXRpb24gdmVjdG9ycy5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB2YXIgb3IgPSBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBvclsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gb3JbMl0gOiB6O1xuICAgIHhVcCA9ICh0eXBlb2YgeFVwICE9PSAnbnVtYmVyJykgPyBvclszXSA6IHhVcDtcbiAgICB5VXAgPSAodHlwZW9mIHlVcCAhPT0gJ251bWJlcicpID8gb3JbNF0gOiB5VXA7XG4gICAgelVwID0gKHR5cGVvZiB6VXAgIT09ICdudW1iZXInKSA/IG9yWzVdIDogelVwO1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgeiwgeFVwLCB5VXAsIHpVcF07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYLnNldFRhcmdldEF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWS5zZXRUYXJnZXRBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFouc2V0VGFyZ2V0QXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWC5zZXRUYXJnZXRBdFRpbWUoeFVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFkuc2V0VGFyZ2V0QXRUaW1lKHlVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBaLnNldFRhcmdldEF0VGltZSh6VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIG9yO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBvLm9yaWVudGF0aW9uIHx8IFsxLCAwLCAwXTtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IG8uc3RlcmVvIHx8IG51bGw7XG4gICAgICBzZWxmLl9wb3MgPSBvLnBvcyB8fCBudWxsO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IDAsXG4gICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogJ2ludmVyc2UnLFxuICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IDEwMDAwLFxuICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6ICdIUlRGJyxcbiAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiAxLFxuICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IDFcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uc3RlcmVvID0gby5vbnN0ZXJlbyA/IFt7Zm46IG8ub25zdGVyZW99XSA6IFtdO1xuICAgICAgc2VsZi5fb25wb3MgPSBvLm9ucG9zID8gW3tmbjogby5vbnBvc31dIDogW107XG4gICAgICBzZWxmLl9vbm9yaWVudGF0aW9uID0gby5vbm9yaWVudGF0aW9uID8gW3tmbjogby5vbm9yaWVudGF0aW9ufV0gOiBbXTtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzLCBvKTtcbiAgICB9O1xuICB9KShIb3dsLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgc3RlcmVvIHBhbm5pbmcgb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBhbGwgaW4gdGhlIGdyb3VwLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiAgQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4sIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugc3RlcmVvIHBhbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnc3RlcmVvJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0ZXJlbyhwYW4sIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGZvciBQYW5uZXJTdGVyZW9Ob2RlIHN1cHBvcnQgYW5kIGZhbGxiYWNrIHRvIFBhbm5lck5vZGUgaWYgaXQgZG9lc24ndCBleGlzdC5cbiAgICB2YXIgcGFubmVyVHlwZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIgPT09ICd1bmRlZmluZWQnKSA/ICdzcGF0aWFsJyA6ICdzdGVyZW8nO1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgc2VsZi5fcG9zID0gW3BhbiwgMCwgMF07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fc3RlcmVvO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3RyZW8gcGFubmluZyBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9zdGVyZW8gPSBwYW47XG4gICAgICAgICAgc291bmQuX3BvcyA9IFtwYW4sIDAsIDBdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBJZiB3ZSBhcmUgZmFsbGluZyBiYWNrLCBtYWtlIHN1cmUgdGhlIHBhbm5pbmdNb2RlbCBpcyBlcXVhbHBvd2VyLlxuICAgICAgICAgICAgc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsID0gJ2VxdWFscG93ZXInO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgIXNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCBwYW5uZXJUeXBlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHBhbm5lclR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihwYW4sIDAsIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0ZXJlbycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9zdGVyZW87XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgM0Qgc3BhdGlhbCBwb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGdyb3VwIHJlbGF0aXZlIHRvIHRoZSBnbG9iYWwgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBwb3NpdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwb3NpdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAncG9zJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnBvcyh4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gMCA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gLTAuNSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBwb3NpdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BvcycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9wb3M7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBhdWRpbyBzb3VyY2UgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBjb29yZGluYXRlXG4gICAqIHNwYWNlLiBEZXBlbmRpbmcgb24gaG93IGRpcmVjdGlvbiB0aGUgc291bmQgaXMsIGJhc2VkIG9uIHRoZSBgY29uZWAgYXR0cmlidXRlcyxcbiAgICogYSBzb3VuZCBwb2ludGluZyBhd2F5IGZyb20gdGhlIGxpc3RlbmVyIGNhbiBiZSBxdWlldCBvciBzaWxlbnQuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBvcmllbnRhdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIG9yaWVudGF0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdvcmllbnRhdGlvbicsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5vcmllbnRhdGlvbih4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzJdIDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX29yaWVudGF0aW9uO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBvcmllbnRhdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lcikge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ29yaWVudGF0aW9uJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX29yaWVudGF0aW9uO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBhbm5lciBub2RlJ3MgYXR0cmlidXRlcyBmb3IgYSBzb3VuZCBvciBncm91cCBvZiBzb3VuZHMuXG4gICAqIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGwgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgKiAgIHBhbm5lckF0dHIoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKG8pIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAqICAgcGFubmVyQXR0cihvLCBpZCkgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAqXG4gICAqICAgQXR0cmlidXRlczpcbiAgICogICAgIGNvbmVJbm5lckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgaW5zaWRlIG9mIHdoaWNoIHRoZXJlIHdpbGwgYmUgbm8gdm9sdW1lIHJlZHVjdGlvbi5cbiAgICogICAgIGNvbmVPdXRlckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgb3V0c2lkZSBvZiB3aGljaCB0aGUgdm9sdW1lIHdpbGwgYmUgcmVkdWNlZCB0byBhIGNvbnN0YW50IHZhbHVlIG9mIGBjb25lT3V0ZXJHYWluYC5cbiAgICogICAgIGNvbmVPdXRlckdhaW4gLSAoMCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyB0aGUgZ2FpbiBvdXRzaWRlIG9mIHRoZVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGBjb25lT3V0ZXJBbmdsZWAuIEl0IGlzIGEgbGluZWFyIHZhbHVlIGluIHRoZSByYW5nZSBgWzAsIDFdYC5cbiAgICogICAgIGRpc3RhbmNlTW9kZWwgLSAoJ2ludmVyc2UnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgYWxnb3JpdGhtIHVzZWQgdG8gcmVkdWNlIHZvbHVtZSBhcyBhdWRpbyBtb3ZlcyBhd2F5IGZyb21cbiAgICogICAgICAgICAgICAgICAgICAgICBsaXN0ZW5lci4gQ2FuIGJlIGBsaW5lYXJgLCBgaW52ZXJzZWAgb3IgYGV4cG9uZW50aWFsLlxuICAgKiAgICAgbWF4RGlzdGFuY2UgLSAoMTAwMDAgYnkgZGVmYXVsdCkgVGhlIG1heGltdW0gZGlzdGFuY2UgYmV0d2VlbiBzb3VyY2UgYW5kIGxpc3RlbmVyLCBhZnRlciB3aGljaCB0aGUgdm9sdW1lXG4gICAqICAgICAgICAgICAgICAgICAgIHdpbGwgbm90IGJlIHJlZHVjZWQgYW55IGZ1cnRoZXIuXG4gICAqICAgICByZWZEaXN0YW5jZSAtICgxIGJ5IGRlZmF1bHQpIEEgcmVmZXJlbmNlIGRpc3RhbmNlIGZvciByZWR1Y2luZyB2b2x1bWUgYXMgc291cmNlIG1vdmVzIGZ1cnRoZXIgZnJvbSB0aGUgbGlzdGVuZXIuXG4gICAqICAgICAgICAgICAgICAgICAgIFRoaXMgaXMgc2ltcGx5IGEgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBoYXMgYSBkaWZmZXJlbnQgZWZmZWN0IGRlcGVuZGluZyBvbiB3aGljaCBtb2RlbFxuICAgKiAgICAgICAgICAgICAgICAgICBpcyB1c2VkIGFuZCB0aGUgc2NhbGUgb2YgeW91ciBjb29yZGluYXRlcy4gR2VuZXJhbGx5LCB2b2x1bWUgd2lsbCBiZSBlcXVhbCB0byAxIGF0IHRoaXMgZGlzdGFuY2UuXG4gICAqICAgICByb2xsb2ZmRmFjdG9yIC0gKDEgYnkgZGVmYXVsdCkgSG93IHF1aWNrbHkgdGhlIHZvbHVtZSByZWR1Y2VzIGFzIHNvdXJjZSBtb3ZlcyBmcm9tIGxpc3RlbmVyLiBUaGlzIGlzIHNpbXBseSBhXG4gICAqICAgICAgICAgICAgICAgICAgICAgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBjYW4gYmUgaW4gdGhlIHJhbmdlIG9mIGBbMCwgMV1gIHdpdGggYGxpbmVhcmAgYW5kIGBbMCwgXHUyMjFFXWBcbiAgICogICAgICAgICAgICAgICAgICAgICB3aXRoIGBpbnZlcnNlYCBhbmQgYGV4cG9uZW50aWFsYC5cbiAgICogICAgIHBhbm5pbmdNb2RlbCAtICgnSFJURicgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyB3aGljaCBzcGF0aWFsaXphdGlvbiBhbGdvcml0aG0gaXMgdXNlZCB0byBwb3NpdGlvbiBhdWRpby5cbiAgICogICAgICAgICAgICAgICAgICAgICBDYW4gYmUgYEhSVEZgIG9yIGBlcXVhbHBvd2VyYC5cbiAgICpcbiAgICogQHJldHVybiB7SG93bC9PYmplY3R9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHBhbm5lciBhdHRyaWJ1dGVzLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucGFubmVyQXR0ciA9IGZ1bmN0aW9uKCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcbiAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICB2YXIgbywgaWQsIHNvdW5kO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgcmV0dXJuIHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnb2JqZWN0Jykge1xuICAgICAgICBvID0gYXJnc1swXTtcblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3UncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBpZiAoIW8ucGFubmVyQXR0cikge1xuICAgICAgICAgICAgby5wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogby5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IG8uY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IG8uY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogby5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgICBtYXhEaXN0YW5jZTogby5tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcmVmRGlzdGFuY2U6IG8ucmVmRGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IG8ucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgICAgcGFubmluZ01vZGVsOiBvLnBhbm5pbmdNb2RlbFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlIDogc2VsZi5fY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgOiBzZWxmLl9jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiA6IHNlbGYuX2NvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgOiBzZWxmLl9kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLm1heERpc3RhbmNlIDogc2VsZi5fbWF4RGlzdGFuY2UsXG4gICAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgOiBzZWxmLl9yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciA6IHNlbGYuX3JvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgOiBzZWxmLl9wYW5uaW5nTW9kZWxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcGFubmVyQXR0ciA6IHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgbyA9IGFyZ3NbMF07XG4gICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdGhlIHZhbHVlcyBvZiB0aGUgc3BlY2lmaWVkIHNvdW5kcy5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAvLyBNZXJnZSB0aGUgbmV3IHZhbHVlcyBpbnRvIHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHBhID0gc291bmQuX3Bhbm5lckF0dHI7XG4gICAgICAgIHBhID0ge1xuICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogcGEuY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiBwYS5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IHBhLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiBwYS5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogcGEubWF4RGlzdGFuY2UsXG4gICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiBwYS5yZWZEaXN0YW5jZSxcbiAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IHBhLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiBwYS5wYW5uaW5nTW9kZWxcbiAgICAgICAgfTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgaWYgb25lIGRvZXNuJ3QgYWxyZWFkeSBleGlzdC5cbiAgICAgICAgdmFyIHBhbm5lciA9IHNvdW5kLl9wYW5uZXI7XG4gICAgICAgIGlmICghcGFubmVyKSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlLlxuICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgIHBhbm5lciA9IHNvdW5kLl9wYW5uZXJcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFubmVyIHZhbHVlcyBvciBjcmVhdGUgYSBuZXcgcGFubmVyIGlmIG5vbmUgZXhpc3RzLlxuICAgICAgICBwYW5uZXIuY29uZUlubmVyQW5nbGUgPSBwYS5jb25lSW5uZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gcGEuY29uZU91dGVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJHYWluID0gcGEuY29uZU91dGVyR2FpbjtcbiAgICAgICAgcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBwYS5kaXN0YW5jZU1vZGVsO1xuICAgICAgICBwYW5uZXIubWF4RGlzdGFuY2UgPSBwYS5tYXhEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJlZkRpc3RhbmNlID0gcGEucmVmRGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yb2xsb2ZmRmFjdG9yID0gcGEucm9sbG9mZkZhY3RvcjtcbiAgICAgICAgcGFubmVyLnBhbm5pbmdNb2RlbCA9IHBhLnBhbm5pbmdNb2RlbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBTb3VuZCBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgU291bmQgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUgU291bmQncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgX3N1cGVyLmNhbGwodGhpcyk7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBPdmVycmlkZSB0aGUgU291bmQucmVzZXQgbWV0aG9kIHRvIGNsZWFuIHVwIHByb3BlcnRpZXMgZnJvbSB0aGUgc3BhdGlhbCBwbHVnaW4uXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgU291bmQgcmVzZXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5yZXNldCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgc3BhdGlhbCBwbHVnaW4gcHJvcGVydGllcyBvbiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bhbm5lcikge1xuICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBwYW5uZXIuXG4gICAgICAgIHNlbGYuX3Bhbm5lci5kaXNjb25uZWN0KDApO1xuICAgICAgICBzZWxmLl9wYW5uZXIgPSB1bmRlZmluZWQ7XG4gICAgICAgIHBhcmVudC5fcmVmcmVzaEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29tcGxldGUgcmVzZXR0aW5nIG9mIHRoZSBzb3VuZC5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzKTtcbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUucmVzZXQpO1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGFuZCBzYXZlIGl0IG9uIHRoZSBzb3VuZC5cbiAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFNwZWNpZmljIHNvdW5kIHRvIHNldHVwIHBhbm5pbmcgb24uXG4gICAqIEBwYXJhbSB7U3RyaW5nfSB0eXBlIFR5cGUgb2YgcGFubmVyIHRvIGNyZWF0ZTogJ3N0ZXJlbycgb3IgJ3NwYXRpYWwnLlxuICAgKi9cbiAgdmFyIHNldHVwUGFubmVyID0gZnVuY3Rpb24oc291bmQsIHR5cGUpIHtcbiAgICB0eXBlID0gdHlwZSB8fCAnc3BhdGlhbCc7XG5cbiAgICAvLyBDcmVhdGUgdGhlIG5ldyBwYW5uZXIgbm9kZS5cbiAgICBpZiAodHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVQYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZUlubmVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyR2FpbiA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW47XG4gICAgICBzb3VuZC5fcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsO1xuICAgICAgc291bmQuX3Bhbm5lci5tYXhEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLm1heERpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yZWZEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLnJlZkRpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yb2xsb2ZmRmFjdG9yID0gc291bmQuX3Bhbm5lckF0dHIucm9sbG9mZkZhY3RvcjtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFubmluZ01vZGVsID0gc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsO1xuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihzb3VuZC5fcG9zWzBdLCBzb3VuZC5fcG9zWzFdLCBzb3VuZC5fcG9zWzJdKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oc291bmQuX29yaWVudGF0aW9uWzBdLCBzb3VuZC5fb3JpZW50YXRpb25bMV0sIHNvdW5kLl9vcmllbnRhdGlvblsyXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUoc291bmQuX3N0ZXJlbywgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgfVxuXG4gICAgc291bmQuX3Bhbm5lci5jb25uZWN0KHNvdW5kLl9ub2RlKTtcblxuICAgIC8vIFVwZGF0ZSB0aGUgY29ubmVjdGlvbnMuXG4gICAgaWYgKCFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICBzb3VuZC5fcGFyZW50LnBhdXNlKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQsIHRydWUpO1xuICAgIH1cbiAgfTtcbn0pKCk7XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IFJBUElFUiBmcm9tICdAZGltZm9yZ2UvcmFwaWVyM2QtY29tcGF0JztcbmltcG9ydCB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSG91c2VXb3JsZCB9IGZyb20gJy4vaG91c2UnO1xuaW1wb3J0IHsgSHVtYW5NYW5hZ2VyIH0gZnJvbSAnLi9odW1hbnMnO1xuaW1wb3J0IHsgS2l0dGVuQ29udHJvbGxlciwgdHlwZSBLaXR0ZW5JbnB1dCB9IGZyb20gJy4va2l0dGVuJztcbmltcG9ydCB7IFBhcnRpY2xlU3lzdGVtIH0gZnJvbSAnLi9wYXJ0aWNsZXMnO1xuaW1wb3J0IHsgbG9hZFByb2dyZXNzLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlUHJvZ3Jlc3MsIHNldFRvdWNoR2FtZXBhZCB9IGZyb20gJy4vcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIEdhbWVTY3JlZW4sIEdhbWVTdGF0ZVNuYXBzaG90LCBJbnRlcmFjdGl2ZVByb3AgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCkge1xuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3Qgcm9vdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtcm9vdCcpITtcblxuICBjb25zdCByZW5kZXJlciA9IG5ldyBUSFJFRS5XZWJHTFJlbmRlcmVyKHsgY2FudmFzLCBhbnRpYWxpYXM6IHRydWUsIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnIH0pO1xuICByZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvLCAyKSk7XG4gIHJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgcmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gIHJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA4O1xuICByZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gIHJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gIHNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHhjN2U2ZmEpO1xuICBzY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nKDB4ZGZlZWRkLCAyMiwgNDgpO1xuXG4gIGNvbnN0IGNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSg1NiwgMTYgLyA5LCAwLjEsIDgwKTtcbiAgY2FtZXJhLnBvc2l0aW9uLnNldCgtMS4zLCAxLjY1LCAtMy42KTtcbiAgY2FtZXJhLmxvb2tBdCgtNS4yLCAwLjU4LCAxLjQpO1xuXG4gIGNvbnN0IGhlbWlMaWdodCA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhmZmY1ZTQsIDB4YTg3ZDU2LCAxLjM1KTtcbiAgc2NlbmUuYWRkKGhlbWlMaWdodCk7XG5cbiAgY29uc3Qgc3VuTGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZjBkNCwgMi4zNSk7XG4gIHN1bkxpZ2h0LnBvc2l0aW9uLnNldCgxMSwgMTYsIC0xMik7XG4gIHN1bkxpZ2h0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICBzdW5MaWdodC5zaGFkb3cubWFwU2l6ZS5zZXQoMjA0OCwgMjA0OCk7XG4gIHN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gIHN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEuZmFyID0gNDI7XG4gIHN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubGVmdCA9IC0xNTtcbiAgc3VuTGlnaHQuc2hhZG93LmNhbWVyYS5yaWdodCA9IDE1O1xuICBzdW5MaWdodC5zaGFkb3cuY2FtZXJhLnRvcCA9IDE1O1xuICBzdW5MaWdodC5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC0xNTtcbiAgc3VuTGlnaHQuc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICBzY2VuZS5hZGQoc3VuTGlnaHQpO1xuXG4gIGNvbnN0IGxpdmluZ0xhbXAgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmY2Y4NywgMy4yLCAxNCwgMS41KTtcbiAgbGl2aW5nTGFtcC5wb3NpdGlvbi5zZXQoLTcuNSwgMi44LCAzLjApO1xuICBzY2VuZS5hZGQobGl2aW5nTGFtcCk7XG5cbiAgY29uc3Qga2l0Y2hlbkxhbXAgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmZTdiOCwgMy4wLCAxNCwgMS41KTtcbiAga2l0Y2hlbkxhbXAucG9zaXRpb24uc2V0KDYuNSwgMy4wLCAtMy41KTtcbiAgc2NlbmUuYWRkKGtpdGNoZW5MYW1wKTtcblxuICBmdW5jdGlvbiBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDEsIHJvb3RFbC5jbGllbnRXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIHJvb3RFbC5jbGllbnRIZWlnaHQpO1xuICAgIGNhbWVyYS5hc3BlY3QgPSB3IC8gaDtcbiAgICBjYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICB9XG4gIGhhbmRsZVJlc2l6ZSgpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgaGFuZGxlUmVzaXplKTtcbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gUmVuZGVyIGltbWVkaWF0ZWx5IHNvIHRpdGxlIGJhY2tkcm9wIGlzIG5ldmVyIGJsYWNrL2JsYW5rIHdoaWxlIFdBU00gJiBHTEJzIGluaXRpYWxpemVcbiAgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvTWFuYWdlcihmYWxzZSk7XG5cbiAgbGV0IHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIGxldCBwYXVzZWQgPSBmYWxzZTtcbiAgbGV0IHJlYWR5ID0gZmFsc2U7XG4gIGxldCBzdGFydFF1ZXVlZCA9IGZhbHNlO1xuICBsZXQgY2FtWWF3ID0gTWF0aC5QSSAtIDAuNTU7XG4gIGxldCBjYW1QaXRjaCA9IDAuMzQ7XG5cbiAgbGV0IG9uUmVhZHlTdGFydDogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIGxldCBvblJlc2V0QWN0aW9uOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlcnNpc3RIb29rOiAoKCkgPT4gUHJvbWlzZTx2b2lkPikgfCBudWxsID0gbnVsbDtcblxuICBjb25zdCB1aSA9IG5ldyBHYW1lVUkoe1xuICAgIGluaXRpYWxNdXRlZDogZmFsc2UsXG4gICAgb25TdGFydDogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ3VpX2NsaWNrJywgMC4wNCk7XG4gICAgICBpZiAoIXJlYWR5KSB7XG4gICAgICAgIHN0YXJ0UXVldWVkID0gdHJ1ZTtcbiAgICAgICAgdWkuaGlkZVRpdGxlKCk7XG4gICAgICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgb25SZWFkeVN0YXJ0Py4oKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgY29uc3QgbSA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHZvaWQgcGVyc2lzdEhvb2s/LigpO1xuICAgICAgcmV0dXJuIG07XG4gICAgfSxcbiAgICBvblJlc2V0OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCd1aV9jbGljaycsIDAuMDQpO1xuICAgICAgb25SZXNldEFjdGlvbj8uKCk7XG4gICAgfSxcbiAgICBvbkhlbHBUb2dnbGU6IChvcGVuKSA9PiB7XG4gICAgICBwYXVzZWQgPSBvcGVuO1xuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IFtzYXZlZF0gPSBhd2FpdCBQcm9taXNlLmFsbChbbG9hZFByb2dyZXNzKCksIFJBUElFUi5pbml0KCldKTtcbiAgaWYgKHNhdmVkLm11dGVkKSB7XG4gICAgYXVkaW8uc2V0TXV0ZWQodHJ1ZSk7XG4gICAgdWkuc2V0TXV0ZUxhYmVsKHRydWUpO1xuICB9XG5cbiAgY29uc3Qgd29ybGQgPSBuZXcgUkFQSUVSLldvcmxkKHsgeDogMCwgeTogLTE4LjAsIHo6IDAgfSk7XG4gIGNvbnN0IHBhcnRpY2xlcyA9IG5ldyBQYXJ0aWNsZVN5c3RlbShzY2VuZSk7XG4gIGNvbnN0IGhvdXNlID0gbmV3IEhvdXNlV29ybGQoc2NlbmUsIHdvcmxkKTtcbiAgY29uc3Qga2l0dGVuID0gbmV3IEtpdHRlbkNvbnRyb2xsZXIoc2NlbmUsIHdvcmxkLCBhdWRpbywgcGFydGljbGVzKTtcbiAgY29uc3QgaHVtYW5zID0gbmV3IEh1bWFuTWFuYWdlcihzY2VuZSwgYXVkaW8pO1xuXG4gIGhvdXNlLmluaXRUZXh0dXJlcygpO1xuICBob3VzZS5idWlsZFN0YXRpYygpO1xuXG4gIGxldCBzY29yZSA9IDA7XG4gIGxldCBiZXN0U2NvcmUgPSBzYXZlZC5iZXN0U2NvcmU7XG4gIGxldCBjb21ibyA9IDE7XG4gIGxldCBjb21ib1RpbWVyID0gMDtcbiAgbGV0IHRpbWVzU2hvb2VkID0gMDtcbiAgbGV0IHByb3BzQnJva2VuID0gMDtcbiAgbGV0IHByb3BzS25vY2tlZCA9IDA7XG4gIGxldCBjYXJyeWluZ1Byb3A6IEludGVyYWN0aXZlUHJvcCB8IG51bGwgPSBudWxsO1xuICBsZXQgZWxhcHNlZFNpbVRpbWUgPSAwO1xuICBsZXQgc3Bhd25HcmFjZVRpbWVyID0gMi41O1xuXG4gIGNvbnN0IHNwYXduUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoLTMuMiwgMC4yMiwgLTEuMik7XG4gIGtpdHRlbi50ZWxlcG9ydChzcGF3blBvcywgLTAuNTUpO1xuXG4gIGNvbnN0IGVudGVyUGxheWluZyA9ICgpID0+IHtcbiAgICBzY3JlZW4gPSAncGxheWluZyc7XG4gICAgcGF1c2VkID0gZmFsc2U7XG4gICAgc3Bhd25HcmFjZVRpbWVyID0gMi41O1xuICAgIHVpLmhpZGVUaXRsZSgpO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICB1aS5zaG93VG9hc3QoJ1RpbWUgZm9yIHNvbWUgbWlzY2hpZWYhIEtub2NrIHRoaW5ncyBvdmVyICYgZmluZCA1IHNlY3JldHMhJyk7XG4gICAgc2V0VG91Y2hHYW1lcGFkKHRydWUsIChkeCwgZHkpID0+IHtcbiAgICAgIGNhbVlhdyAtPSBkeCAqIDAuMDA2O1xuICAgICAgY2FtUGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoY2FtUGl0Y2ggKyBkeSAqIDAuMDA0LCAwLjE0LCAxLjA1KTtcbiAgICB9KTtcbiAgfTtcbiAgb25SZWFkeVN0YXJ0ID0gZW50ZXJQbGF5aW5nO1xuICBvblJlc2V0QWN0aW9uID0gKCkgPT4gcmVzZXRIb3VzZSgpO1xuICByZWFkeSA9IHRydWU7XG5cbiAgaWYgKHN0YXJ0UXVldWVkKSB7XG4gICAgZW50ZXJQbGF5aW5nKCk7XG4gIH1cblxuICB1aS51cGRhdGVTZWNyZXRDaGVja2xpc3QoaG91c2Uuc2VjcmV0U3BvdHMpO1xuXG4gIC8vIFN0cmVhbSBHTEIgbW9kZWxzIGluIHBhcmFsbGVsIHdoaWxlIHRoZSBob3VzZSBhbmQga2l0dGVuIGNvbnRyb2xsZXIgYXJlIGFscmVhZHkgbGl2ZVxuICB2b2lkIFByb21pc2UuYWxsKFtob3VzZS5sb2FkTW9kZWxzKCksIGtpdHRlbi5sb2FkTW9kZWwoKSwgaHVtYW5zLmxvYWRBbGwoKV0pLnRoZW4oKCkgPT4ge1xuICAgIGhvdXNlLmF0dGFjaFNvZmFBbmRTcGF3blByb3BzKCk7XG4gICAgYXVkaW8uaW5pdCgpO1xuICB9KTtcblxuICBhc3luYyBmdW5jdGlvbiBwZXJzaXN0Tm93KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IHNhdmVQcm9ncmVzcyh7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlLFxuICAgICAgZGlzY292ZXJlZFNlY3JldHM6IGhvdXNlLnNlY3JldFNwb3RzLmZpbHRlcigocykgPT4gcy5mb3VuZCkubWFwKChzKSA9PiBzLmlkKSxcbiAgICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gICAgfSk7XG4gIH1cbiAgcGVyc2lzdEhvb2sgPSBwZXJzaXN0Tm93O1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGJlc3RTY29yZSxcbiAgICBkaXNjb3ZlcmVkU2VjcmV0czogaG91c2Uuc2VjcmV0U3BvdHMuZmlsdGVyKChzKSA9PiBzLmZvdW5kKS5tYXAoKHMpID0+IHMuaWQpLFxuICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gIH0pKTtcblxuICBsZXQgY2FtRGlzdCA9IDMuNTU7XG4gIGNvbnN0IGNhbVRhcmdldCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIGNvbnN0IGNhbURlc2lyZWQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBjb25zdCByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG5cbiAgLy8gSW5wdXQgdHJhY2tpbmdcbiAgY29uc3Qga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBsZXQganVtcFF1ZXVlZCA9IGZhbHNlO1xuICBsZXQgc3dhdFF1ZXVlZCA9IGZhbHNlO1xuICBsZXQgbWVvd1F1ZXVlZCA9IGZhbHNlO1xuICBsZXQgZHJhZ1F1ZXVlZCA9IGZhbHNlO1xuICBsZXQgZHJhZ2dpbmdNb3VzZSA9IGZhbHNlO1xuICBsZXQgbGFzdFBvaW50ZXJYID0gMDtcbiAgbGV0IGxhc3RQb2ludGVyWSA9IDA7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgIGtleXMuYWRkKGUuY29kZSk7XG4gICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAganVtcFF1ZXVlZCA9IHRydWU7XG4gICAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9XG4gICAgaWYgKGUuY29kZSA9PT0gJ0tleUUnIHx8IGUuY29kZSA9PT0gJ0tleUYnKSBzd2F0UXVldWVkID0gdHJ1ZTtcbiAgICBpZiAoZS5jb2RlID09PSAnS2V5TScpIG1lb3dRdWV1ZWQgPSB0cnVlO1xuICAgIGlmIChlLmNvZGUgPT09ICdLZXlRJykgZHJhZ1F1ZXVlZCA9IHRydWU7XG4gIH0pO1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAga2V5cy5kZWxldGUoZS5jb2RlKTtcbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgcGF1c2VkKSByZXR1cm47XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoZS5idXR0b24gPT09IDIpIHtcbiAgICAgIGRyYWdRdWV1ZWQgPSB0cnVlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZS5idXR0b24gPT09IDApIHtcbiAgICAgIGRyYWdnaW5nTW91c2UgPSB0cnVlO1xuICAgICAgbGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgbGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgICAgLy8gT25seSB0cmlnZ2VyIHBhdyBzd2F0IG9uIHF1aWNrIGNsaWNrIChpZiBub3QgZHJhZ2dlZCBzaWduaWZpY2FudGx5KVxuICAgICAgY29uc3Qgc3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgY29uc3Qgc3RhcnRZID0gZS5jbGllbnRZO1xuICAgICAgY29uc3Qgb25VcCA9ICh1cEV2dDogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBvblVwKTtcbiAgICAgICAgaWYgKE1hdGguaHlwb3QodXBFdnQuY2xpZW50WCAtIHN0YXJ0WCwgdXBFdnQuY2xpZW50WSAtIHN0YXJ0WSkgPCA4KSB7XG4gICAgICAgICAgc3dhdFF1ZXVlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgb25VcCk7XG4gICAgfVxuICB9KTtcblxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgIGlmICghZHJhZ2dpbmdNb3VzZSB8fCBzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBwYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIGxhc3RQb2ludGVyWDtcbiAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIGxhc3RQb2ludGVyWTtcbiAgICBsYXN0UG9pbnRlclggPSBlLmNsaWVudFg7XG4gICAgbGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgIGNhbVlhdyAtPSBkeCAqIDAuMDA1ODtcbiAgICBjYW1QaXRjaCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChjYW1QaXRjaCArIGR5ICogMC4wMDQ1LCAwLjE0LCAxLjA1KTtcbiAgfSk7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICBkcmFnZ2luZ01vdXNlID0gZmFsc2U7XG4gIH0pO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdjb250ZXh0bWVudScsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAnd2hlZWwnLFxuICAgIChlKSA9PiB7XG4gICAgICBjYW1EaXN0ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGNhbURpc3QgKyBlLmRlbHRhWSAqIDAuMDAyNSwgMi4yLCA1LjgpO1xuICAgIH0sXG4gICAgeyBwYXNzaXZlOiB0cnVlIH1cbiAgKTtcblxuICBmdW5jdGlvbiBhd2FyZENoYW9zKGJhc2VQb2ludHM6IG51bWJlciwgd29ybGRQb3M6IFRIUkVFLlZlY3RvcjMsIGxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb21ib1RpbWVyID0gNC4wO1xuICAgIGNvbnN0IGdhaW5lZCA9IGJhc2VQb2ludHMgKiBjb21ibztcbiAgICBzY29yZSArPSBnYWluZWQ7XG4gICAgaWYgKHNjb3JlID4gYmVzdFNjb3JlKSB7XG4gICAgICBiZXN0U2NvcmUgPSBzY29yZTtcbiAgICB9XG4gICAgY29tYm8gPSBNYXRoLm1pbig1LCBjb21ibyArIDEpO1xuICAgIHVpLnNwYXduV29ybGRQb3B1cChgKyR7Z2FpbmVkfSAke2xhYmVsfWAsIHdvcmxkUG9zLCBjb21ibyA+PSA0ID8gJyNmZjhiNWMnIDogJyNmZmRmNjYnKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGhhbmRsZVN3YXQoKTogdm9pZCB7XG4gICAgY29uc3Qgc3dhdE9yaWdpbiA9IGtpdHRlbi5nZXRTd2F0T3JpZ2luKCk7XG4gICAgbGV0IGhpdFNvbWV0aGluZyA9IGZhbHNlO1xuXG4gICAgLy8gMS4gQ2hlY2sgbmVhcmJ5IGtub2NrYWJsZSBwcm9wc1xuICAgIGZvciAoY29uc3QgcCBvZiBob3VzZS5wcm9wcykge1xuICAgICAgaWYgKHAuYnJva2VuKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSBwLmJvZHkudHJhbnNsYXRpb24oKTtcbiAgICAgIGNvbnN0IGR4ID0gdC54IC0gc3dhdE9yaWdpbi54O1xuICAgICAgY29uc3QgZHkgPSB0LnkgLSBzd2F0T3JpZ2luLnk7XG4gICAgICBjb25zdCBkeiA9IHQueiAtIHN3YXRPcmlnaW4uejtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSwgZHopO1xuICAgICAgaWYgKGRpc3QgPCAxLjEpIHtcbiAgICAgICAgaGl0U29tZXRoaW5nID0gdHJ1ZTtcbiAgICAgICAgaWYgKGNhcnJ5aW5nUHJvcCA9PT0gcCkgY2FycnlpbmdQcm9wID0gbnVsbDtcblxuICAgICAgICBjb25zdCBkaXJYID0gTWF0aC5zaW4oa2l0dGVuLnlhdyk7XG4gICAgICAgIGNvbnN0IGRpclogPSBNYXRoLmNvcyhraXR0ZW4ueWF3KTtcbiAgICAgICAgY29uc3QgaW1wdWxzZVNjYWxlID0gcC5mcmFnaWxlID8gMS44NSA6IDEuNDU7XG4gICAgICAgIHAuYm9keS53YWtlVXAoKTtcbiAgICAgICAgcC5ib2R5LmFwcGx5SW1wdWxzZShcbiAgICAgICAgICB7XG4gICAgICAgICAgICB4OiBkaXJYICogaW1wdWxzZVNjYWxlICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40LFxuICAgICAgICAgICAgeTogcC5mcmFnaWxlID8gMS41NSA6IDEuMjUsXG4gICAgICAgICAgICB6OiBkaXJaICogaW1wdWxzZVNjYWxlICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40LFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdHJ1ZVxuICAgICAgICApO1xuICAgICAgICBwLmJvZHkuYXBwbHlUb3JxdWVJbXB1bHNlKFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHg6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzUsXG4gICAgICAgICAgICB5OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1LFxuICAgICAgICAgICAgejogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHRydWVcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAoIXAua25vY2tlZCAmJiBlbGFwc2VkU2ltVGltZSAtIHAubGFzdEhpdFRpbWUgPiAwLjQpIHtcbiAgICAgICAgICBwLmtub2NrZWQgPSB0cnVlO1xuICAgICAgICAgIHAubGFzdEhpdFRpbWUgPSBlbGFwc2VkU2ltVGltZTtcbiAgICAgICAgICBwcm9wc0tub2NrZWQrKztcbiAgICAgICAgICBhd2FyZENoYW9zKHAucG9pbnRzLCBuZXcgVEhSRUUuVmVjdG9yMyh0LngsIHQueSArIDAuMjUsIHQueiksICdTV0FUIScpO1xuICAgICAgICAgIGF1ZGlvLnBsYXkoJ3dvb2RfY2xhdHRlcicsIDAuMTIsIDYwKTtcbiAgICAgICAgICBodW1hbnMubm90aWZ5Tm9pc2UobmV3IFRIUkVFLlZlY3RvcjModC54LCB0LnksIHQueikpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgc2NyYXRjaGFibGUgZnVybml0dXJlXG4gICAgaWYgKCFoaXRTb21ldGhpbmcpIHtcbiAgICAgIGZvciAoY29uc3Qgc3Qgb2YgaG91c2Uuc2NyYXRjaFRhcmdldHMpIHtcbiAgICAgICAgaWYgKHN0LmNvb2xkb3duID4gMCkgY29udGludWU7XG4gICAgICAgIGlmIChraXR0ZW4ucG9zaXRpb24uZGlzdGFuY2VUbyhzdC5wb3NpdGlvbikgPD0gc3QucmFkaXVzICsgMC41NSkge1xuICAgICAgICAgIHN0LmNvb2xkb3duID0gMy4yO1xuICAgICAgICAgIHBhcnRpY2xlcy5zcGF3blNjcmF0Y2goc3dhdE9yaWdpbik7XG4gICAgICAgICAgYXVkaW8ucGxheSgnc2NyYXRjaCcsIDAuMSwgMTIwKTtcbiAgICAgICAgICBhd2FyZENoYW9zKHN0LnBvaW50cywgc3dhdE9yaWdpbi5jbG9uZSgpLmFkZChuZXcgVEhSRUUuVmVjdG9yMygwLCAwLjMsIDApKSwgJ1NDUkFUQ0ghJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBoYW5kbGVDYXJyeVRvZ2dsZSgpOiB2b2lkIHtcbiAgICBpZiAoY2FycnlpbmdQcm9wKSB7XG4gICAgICAvLyBEcm9wIC8gdG9zcyBsaWdodGx5IGZvcndhcmRcbiAgICAgIGNhcnJ5aW5nUHJvcC5ib2R5LnNldEJvZHlUeXBlKFJBUElFUi5SaWdpZEJvZHlUeXBlLkR5bmFtaWMsIHRydWUpO1xuICAgICAgY2FycnlpbmdQcm9wLmNvbGxpZGVyLnNldEVuYWJsZWQodHJ1ZSk7XG4gICAgICBjb25zdCBmd2RYID0gTWF0aC5zaW4oa2l0dGVuLnlhdyk7XG4gICAgICBjb25zdCBmd2RaID0gTWF0aC5jb3Moa2l0dGVuLnlhdyk7XG4gICAgICBjYXJyeWluZ1Byb3AuYm9keS5zZXRUcmFuc2xhdGlvbihcbiAgICAgICAge1xuICAgICAgICAgIHg6IGtpdHRlbi5wb3NpdGlvbi54ICsgZndkWCAqIDAuNTIsXG4gICAgICAgICAgeToga2l0dGVuLnBvc2l0aW9uLnkgKyAwLjMyLFxuICAgICAgICAgIHo6IGtpdHRlbi5wb3NpdGlvbi56ICsgZndkWiAqIDAuNTIsXG4gICAgICAgIH0sXG4gICAgICAgIHRydWVcbiAgICAgICk7XG4gICAgICBjYXJyeWluZ1Byb3AuYm9keS5zZXRMaW52ZWwoeyB4OiBmd2RYICogMi4yLCB5OiAxLjUsIHo6IGZ3ZFogKiAyLjIgfSwgdHJ1ZSk7XG4gICAgICBjYXJyeWluZ1Byb3AgPSBudWxsO1xuICAgICAgYXVkaW8ucGxheSgnc3dhdCcsIDAuMSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgbGV0IGJlc3Q6IEludGVyYWN0aXZlUHJvcCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RCA9IDEuMjU7XG4gICAgZm9yIChjb25zdCBwIG9mIGhvdXNlLnByb3BzKSB7XG4gICAgICBpZiAocC5icm9rZW4gfHwgIXAuZHJhZ2dhYmxlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSBwLmJvZHkudHJhbnNsYXRpb24oKTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHQueCAtIGtpdHRlbi5wb3NpdGlvbi54LCB0LnkgLSAoa2l0dGVuLnBvc2l0aW9uLnkgKyAwLjIpLCB0LnogLSBraXR0ZW4ucG9zaXRpb24ueik7XG4gICAgICBpZiAoZCA8IGJlc3REKSB7XG4gICAgICAgIGJlc3REID0gZDtcbiAgICAgICAgYmVzdCA9IHA7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChiZXN0KSB7XG4gICAgICBjYXJyeWluZ1Byb3AgPSBiZXN0O1xuICAgICAgYmVzdC5ib2R5LnNldEJvZHlUeXBlKFJBUElFUi5SaWdpZEJvZHlUeXBlLktpbmVtYXRpY1Bvc2l0aW9uQmFzZWQsIHRydWUpO1xuICAgICAgYmVzdC5jb2xsaWRlci5zZXRFbmFibGVkKGZhbHNlKTtcbiAgICAgIGF1ZGlvLnBsYXlNZW93KCk7XG4gICAgICBpZiAoIWJlc3Qua25vY2tlZCkge1xuICAgICAgICBiZXN0Lmtub2NrZWQgPSB0cnVlO1xuICAgICAgICBwcm9wc0tub2NrZWQrKztcbiAgICAgICAgYXdhcmRDaGFvcyhiZXN0LnBvaW50cywga2l0dGVuLnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNCwgMCkpLCAnU05BVENIIScpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIGhhc0xpbmVPZlNpZ2h0KGZyb206IFRIUkVFLlZlY3RvcjMsIHRvOiBUSFJFRS5WZWN0b3IzKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKHRvLCBmcm9tKTtcbiAgICBjb25zdCBkaXN0ID0gZGlyLmxlbmd0aCgpO1xuICAgIGlmIChkaXN0IDwgMC4wNSkgcmV0dXJuIHRydWU7XG4gICAgZGlyLmRpdmlkZVNjYWxhcihkaXN0KTtcbiAgICByYXljYXN0ZXIuc2V0KGZyb20sIGRpcik7XG4gICAgcmF5Y2FzdGVyLmZhciA9IGRpc3QgLSAwLjE1O1xuICAgIGNvbnN0IGhpdHMgPSByYXljYXN0ZXIuaW50ZXJzZWN0T2JqZWN0cyhob3VzZS5sb3NNZXNoZXMsIGZhbHNlKTtcbiAgICByZXR1cm4gaGl0cy5sZW5ndGggPT09IDA7XG4gIH1cblxuICBmdW5jdGlvbiBnYXRoZXJJbnB1dCgpOiBLaXR0ZW5JbnB1dCB7XG4gICAgbGV0IG1vdmVYID0gMDtcbiAgICBsZXQgbW92ZVogPSAwO1xuICAgIGlmIChrZXlzLmhhcygnS2V5QScpIHx8IGtleXMuaGFzKCdBcnJvd0xlZnQnKSkgbW92ZVggLT0gMTtcbiAgICBpZiAoa2V5cy5oYXMoJ0tleUQnKSB8fCBrZXlzLmhhcygnQXJyb3dSaWdodCcpKSBtb3ZlWCArPSAxO1xuICAgIGlmIChrZXlzLmhhcygnS2V5VycpIHx8IGtleXMuaGFzKCdBcnJvd1VwJykpIG1vdmVaICs9IDE7XG4gICAgaWYgKGtleXMuaGFzKCdLZXlTJykgfHwga2V5cy5oYXMoJ0Fycm93RG93bicpKSBtb3ZlWiAtPSAxO1xuICAgIGxldCBzbmVha0hlbGQgPSBrZXlzLmhhcygnU2hpZnRMZWZ0JykgfHwga2V5cy5oYXMoJ1NoaWZ0UmlnaHQnKTtcblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydCAobGVmdCBzdGljayArIGZhY2UgYnV0dG9ucyArIHJpZ2h0IHN0aWNrIGNhbWVyYSlcbiAgICBjb25zdCBncHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGZvciAoY29uc3QgZ3Agb2YgZ3BzKSB7XG4gICAgICBpZiAoIWdwKSBjb250aW51ZTtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzBdID8/IDApID4gMC4xOCkgbW92ZVggKz0gZ3AuYXhlc1swXTtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzFdID8/IDApID4gMC4xOCkgbW92ZVogLT0gZ3AuYXhlc1sxXTtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzJdID8/IDApID4gMC4xOCkgY2FtWWF3IC09IGdwLmF4ZXNbMl0gKiAwLjA0O1xuICAgICAgaWYgKE1hdGguYWJzKGdwLmF4ZXNbM10gPz8gMCkgPiAwLjE4KSB7XG4gICAgICAgIGNhbVBpdGNoID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGNhbVBpdGNoICsgZ3AuYXhlc1szXSAqIDAuMDMsIDAuMTQsIDEuMDUpO1xuICAgICAgfVxuICAgICAgaWYgKGdwLmJ1dHRvbnNbMF0/LnByZXNzZWQpIGp1bXBRdWV1ZWQgPSB0cnVlO1xuICAgICAgaWYgKGdwLmJ1dHRvbnNbMl0/LnByZXNzZWQgfHwgZ3AuYnV0dG9uc1s3XT8ucHJlc3NlZCkgc3dhdFF1ZXVlZCA9IHRydWU7XG4gICAgICBpZiAoZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCkgc25lYWtIZWxkID0gdHJ1ZTtcbiAgICAgIGlmIChncC5idXR0b25zWzNdPy5wcmVzc2VkKSBtZW93UXVldWVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCBpbnB1dDogS2l0dGVuSW5wdXQgPSB7XG4gICAgICBtb3ZlWDogVEhSRUUuTWF0aFV0aWxzLmNsYW1wKG1vdmVYLCAtMSwgMSksXG4gICAgICBtb3ZlWjogVEhSRUUuTWF0aFV0aWxzLmNsYW1wKG1vdmVaLCAtMSwgMSksXG4gICAgICBqdW1wUHJlc3NlZDoganVtcFF1ZXVlZCxcbiAgICAgIHNuZWFrSGVsZCxcbiAgICAgIHN3YXRQcmVzc2VkOiBzd2F0UXVldWVkLFxuICAgICAgbWVvd1ByZXNzZWQ6IG1lb3dRdWV1ZWQsXG4gICAgfTtcblxuICAgIGp1bXBRdWV1ZWQgPSBmYWxzZTtcbiAgICBzd2F0UXVldWVkID0gZmFsc2U7XG4gICAgbWVvd1F1ZXVlZCA9IGZhbHNlO1xuICAgIHJldHVybiBpbnB1dDtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBlbGFwc2VkU2ltVGltZSArPSBkdDtcblxuICAgIGlmIChjb21ib1RpbWVyID4gMCkge1xuICAgICAgY29tYm9UaW1lciAtPSBkdDtcbiAgICAgIGlmIChjb21ib1RpbWVyIDw9IDApIGNvbWJvID0gMTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHN0IG9mIGhvdXNlLnNjcmF0Y2hUYXJnZXRzKSB7XG4gICAgICBpZiAoc3QuY29vbGRvd24gPiAwKSBzdC5jb29sZG93biA9IE1hdGgubWF4KDAsIHN0LmNvb2xkb3duIC0gZHQpO1xuICAgIH1cblxuICAgIGNvbnN0IGlucHV0ID0gc2NyZWVuID09PSAncGxheWluZycgJiYgIXBhdXNlZFxuICAgICAgPyBnYXRoZXJJbnB1dCgpXG4gICAgICA6IHsgbW92ZVg6IDAsIG1vdmVaOiAwLCBqdW1wUHJlc3NlZDogZmFsc2UsIHNuZWFrSGVsZDogZmFsc2UsIHN3YXRQcmVzc2VkOiBmYWxzZSwgbWVvd1ByZXNzZWQ6IGZhbHNlIH07XG5cbiAgICBpZiAoZHJhZ1F1ZXVlZCAmJiBzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhcGF1c2VkKSB7XG4gICAgICBoYW5kbGVDYXJyeVRvZ2dsZSgpO1xuICAgIH1cbiAgICBkcmFnUXVldWVkID0gZmFsc2U7XG5cbiAgICBpZiAoaW5wdXQuc3dhdFByZXNzZWQpIHtcbiAgICAgIGhhbmRsZVN3YXQoKTtcbiAgICB9XG5cbiAgICBraXR0ZW4udXBkYXRlKGR0LCBjYW1ZYXcsIGlucHV0KTtcblxuICAgIC8vIEdlbnRsZSBhdXRvLWZvbGxvdyBjYW1lcmEgd2hlbiBrZXlib2FyZC1tb3Zpbmcgd2l0aG91dCBtb3VzZSBkcmFnXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFkcmFnZ2luZ01vdXNlICYmIChNYXRoLmFicyhpbnB1dC5tb3ZlWCkgPiAwLjEgfHwgTWF0aC5hYnMoaW5wdXQubW92ZVopID4gMC4xKSkge1xuICAgICAgLy8gU2xpZ2h0bHkgc3RlZXIgY2FtZXJhIHRvd2FyZCBraXR0ZW4ncyBtb3ZlbWVudCBoZWFkaW5nIG9ubHkgd2hlbiBzdHJhZmluZy90dXJuaW5nXG4gICAgICBjb25zdCB0YXJnZXRDYW1ZYXcgPSBraXR0ZW4ueWF3ICsgTWF0aC5QSTtcbiAgICAgIGxldCBkaWZmID0gdGFyZ2V0Q2FtWWF3IC0gY2FtWWF3O1xuICAgICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgICAgd2hpbGUgKGRpZmYgPCAtTWF0aC5QSSkgZGlmZiArPSBNYXRoLlBJICogMjtcbiAgICAgIGNhbVlhdyArPSBkaWZmICogTWF0aC5taW4oMSwgMC41NSAqIGR0KTtcbiAgICB9XG5cbiAgICAvLyBTdGVwIFJhcGllciBkeW5hbWljIHBoeXNpY3NcbiAgICB3b3JsZC5zdGVwKCk7XG5cbiAgICAvLyBVcGRhdGUgY2FycmllZCBwcm9wIG9yIHN5bmMgZHluYW1pYyBwcm9wIG1lc2hlcyAmIGRldGVjdCBzaGF0dGVyIGltcGFjdHNcbiAgICBmb3IgKGNvbnN0IHAgb2YgaG91c2UucHJvcHMpIHtcbiAgICAgIGlmIChwLmJyb2tlbikgY29udGludWU7XG4gICAgICBpZiAoY2FycnlpbmdQcm9wID09PSBwKSB7XG4gICAgICAgIGNvbnN0IHdvcmxkTW91dGggPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICAgICAgICBraXR0ZW4ubW91dGhBbmNob3IuZ2V0V29ybGRQb3NpdGlvbih3b3JsZE1vdXRoKTtcbiAgICAgICAgcC5ib2R5LnNldE5leHRLaW5lbWF0aWNUcmFuc2xhdGlvbih7IHg6IHdvcmxkTW91dGgueCwgeTogd29ybGRNb3V0aC55LCB6OiB3b3JsZE1vdXRoLnogfSk7XG4gICAgICAgIHAubWVzaC5wb3NpdGlvbi5jb3B5KHdvcmxkTW91dGgpO1xuICAgICAgICBwLm1lc2gucm90YXRpb24ueSA9IGtpdHRlbi55YXc7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0ID0gcC5ib2R5LnRyYW5zbGF0aW9uKCk7XG4gICAgICBjb25zdCBxID0gcC5ib2R5LnJvdGF0aW9uKCk7XG4gICAgICBwLm1lc2gucG9zaXRpb24uc2V0KHQueCwgdC55LCB0LnopO1xuICAgICAgcC5tZXNoLnF1YXRlcm5pb24uc2V0KHEueCwgcS55LCBxLnosIHEudyk7XG5cbiAgICAgIGlmIChwLnNldHRsZVRpbWVyID4gMCkge1xuICAgICAgICBwLnNldHRsZVRpbWVyIC09IGR0O1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbHYgPSBwLmJvZHkubGludmVsKCk7XG4gICAgICBjb25zdCBzcGVlZCA9IE1hdGguaHlwb3QobHYueCwgbHYueSwgbHYueik7XG4gICAgICBjb25zdCBmZWxsT2ZmID0gcC5zcGF3blBvcy55IC0gdC55ID4gMC4zODtcblxuICAgICAgaWYgKHAuZnJhZ2lsZSAmJiAoZmVsbE9mZiAmJiB0LnkgPCAwLjM1ICYmIHNwZWVkIDwgMy41IHx8IChwLmtub2NrZWQgJiYgc3BlZWQgPiAyLjggJiYgdC55IDwgMC4zMikpKSB7XG4gICAgICAgIHAuYnJva2VuID0gdHJ1ZTtcbiAgICAgICAgcC5tZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgcC5jb2xsaWRlci5zZXRFbmFibGVkKGZhbHNlKTtcbiAgICAgICAgcC5ib2R5LnNldEVuYWJsZWQoZmFsc2UpO1xuICAgICAgICBwcm9wc0Jyb2tlbisrO1xuICAgICAgICBjb25zdCBwb3MgPSBuZXcgVEhSRUUuVmVjdG9yMyh0LngsIHQueSArIDAuMSwgdC56KTtcbiAgICAgICAgcGFydGljbGVzLnNwYXduU2hhdHRlcihwb3MsIHAuc2hhcmRDb2xvcik7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NlcmFtaWNfc2hhdHRlcicsIDAuMSwgODApO1xuICAgICAgICBhd2FyZENoYW9zKHAucG9pbnRzLCBwb3MsICdTSEFUVEVSIScpO1xuICAgICAgICBodW1hbnMubm90aWZ5Tm9pc2UocG9zKTtcbiAgICAgIH0gZWxzZSBpZiAoIXAua25vY2tlZCAmJiAoZmVsbE9mZiB8fCBwLnNwYXduUG9zLmRpc3RhbmNlVG8ocC5tZXNoLnBvc2l0aW9uKSA+IDAuNDUpKSB7XG4gICAgICAgIHAua25vY2tlZCA9IHRydWU7XG4gICAgICAgIHByb3BzS25vY2tlZCsrO1xuICAgICAgICBhdWRpby5wbGF5KCd3b29kX2NsYXR0ZXInLCAwLjEsIDgwKTtcbiAgICAgICAgYXdhcmRDaGFvcyhwLnBvaW50cywgcC5tZXNoLnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuMjUsIDApKSwgJ1RPUFBMRUQhJyk7XG4gICAgICAgIGh1bWFucy5ub3RpZnlOb2lzZShwLm1lc2gucG9zaXRpb24pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIFNlY3JldCBTcG90cyBkaXNjb3ZlcnlcbiAgICBmb3IgKGNvbnN0IHNwb3Qgb2YgaG91c2Uuc2VjcmV0U3BvdHMpIHtcbiAgICAgIGlmICghc3BvdC5mb3VuZCAmJiBraXR0ZW4ucG9zaXRpb24uZGlzdGFuY2VUbyhzcG90LnBvc2l0aW9uKSA8PSBzcG90LnJhZGl1cykge1xuICAgICAgICBzcG90LmZvdW5kID0gdHJ1ZTtcbiAgICAgICAga2l0dGVuLnRyaWdnZXJIYXBweVB1cnIoKTtcbiAgICAgICAgcGFydGljbGVzLnNwYXduU2VjcmV0U3BhcmtsZXMoc3BvdC5wb3NpdGlvbik7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3NlY3JldF9mb3VuZCcsIDAuMDIpO1xuICAgICAgICBhd2FyZENoYW9zKHNwb3QucG9pbnRzLCBzcG90LnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNSwgMCkpLCAnU0VDUkVUIScpO1xuICAgICAgICB1aS5zaG93VG9hc3QoYFNlY3JldCBTcG90IEZvdW5kOiAke3Nwb3QubmFtZX0hICgrJHtzcG90LnBvaW50c30pYCwgMy40KTtcbiAgICAgICAgdWkudXBkYXRlU2VjcmV0Q2hlY2tsaXN0KGhvdXNlLnNlY3JldFNwb3RzKTtcbiAgICAgICAgdm9pZCBwZXJzaXN0Tm93KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEh1bWFucyBBSVxuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHNwYXduR3JhY2VUaW1lciA+IDApIHNwYXduR3JhY2VUaW1lciA9IE1hdGgubWF4KDAsIHNwYXduR3JhY2VUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IGhpZGRlbiA9IGtpdHRlbi5pc0hpZGRlblVuZGVyRnVybml0dXJlKGhvdXNlLmNsaW1iYWJsZUJveGVzKTtcbiAgICAgIGNvbnN0IG9uUmVzdHJpY3RlZCA9IGtpdHRlbi5pc09uUmVzdHJpY3RlZFN1cmZhY2UoaG91c2UuY2xpbWJhYmxlQm94ZXMpO1xuICAgICAgY29uc3QgaW5TYWZlWm9uZSA9IHNwYXduR3JhY2VUaW1lciA+IDAgfHwga2l0dGVuLnBvc2l0aW9uLmRpc3RhbmNlVG8oc3Bhd25Qb3MpIDwgMS4zNTtcbiAgICAgIGNvbnN0IHsgY2F1Z2h0LCBlc2NhcGVkIH0gPSBodW1hbnMudXBkYXRlKFxuICAgICAgICBkdCxcbiAgICAgICAga2l0dGVuLnBvc2l0aW9uLFxuICAgICAgICBoaWRkZW4sXG4gICAgICAgIGtpdHRlbi5zbmVha2luZyxcbiAgICAgICAgb25SZXN0cmljdGVkLFxuICAgICAgICBpblNhZmVab25lLFxuICAgICAgICBoYXNMaW5lT2ZTaWdodFxuICAgICAgKTtcblxuICAgICAgaWYgKGVzY2FwZWQpIHtcbiAgICAgICAgYXdhcmRDaGFvcyg0MCwga2l0dGVuLnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNSwgMCkpLCAnU05FQUtZIEVTQ0FQRSEnKTtcbiAgICAgICAgdWkuc2hvd1RvYXN0KCdTbGlwcGVkIGF3YXkgdW5zZWVuISArNDAnLCAyLjApO1xuICAgICAgfVxuXG4gICAgICBpZiAoY2F1Z2h0KSB7XG4gICAgICAgIHRpbWVzU2hvb2VkKys7XG4gICAgICAgIGNvbWJvID0gMTtcbiAgICAgICAgY29tYm9UaW1lciA9IDA7XG4gICAgICAgIHNwYXduR3JhY2VUaW1lciA9IDIuNTtcbiAgICAgICAgaWYgKGNhcnJ5aW5nUHJvcCkgaGFuZGxlQ2FycnlUb2dnbGUoKTtcbiAgICAgICAga2l0dGVuLnRlbGVwb3J0KHNwYXduUG9zLCAtMC41NSk7XG4gICAgICAgIGh1bWFucy5yZXNldCgpO1xuICAgICAgICBhdWRpby5wbGF5KCdjYXVnaHQnLCAwLjA2KTtcbiAgICAgICAgdWkuc2hvd1RvYXN0KCdTaG9vZWQgYmFjayB0byB0aGUgY296eSBiYXNrZXQhIFNuZWFrIHdpdGggU2hpZnQhJywgMi44KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBwYXJ0aWNsZXMudXBkYXRlKGR0KTtcbiAgICBob3VzZS51cGRhdGVWaXN1YWxzKGVsYXBzZWRTaW1UaW1lKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHVwZGF0ZUNhbWVyYShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIGNpbmVtYXRpYyBzaG93Y2FzZSBmcmFtaW5nIHRoZSBraXR0ZW4gaW4gdGhlIGJhc2tldCBhbmQgY296eSBsaXZpbmcgcm9vbVxuICAgICAgY29uc3Qgc3dheSA9IE1hdGguc2luKHBlcmZvcm1hbmNlLm5vdygpICogMC4wMDAzNSkgKiAwLjM1O1xuICAgICAgY2FtVGFyZ2V0LnNldCgtNS4yLCAwLjU4LCAxLjQpO1xuICAgICAgY2FtZXJhLnBvc2l0aW9uLnNldCgtMS4zICsgc3dheSwgMS42NSwgLTMuNik7XG4gICAgICBjYW1lcmEubG9va0F0KGNhbVRhcmdldCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY2FtVGFyZ2V0LnNldChcbiAgICAgIGtpdHRlbi5wb3NpdGlvbi54LFxuICAgICAga2l0dGVuLnBvc2l0aW9uLnkgKyAoa2l0dGVuLnNuZWFraW5nID8gMC4zNiA6IDAuNDgpLFxuICAgICAga2l0dGVuLnBvc2l0aW9uLnpcbiAgICApO1xuXG4gICAgY29uc3QgaG9yaXpEaXN0ID0gTWF0aC5jb3MoY2FtUGl0Y2gpICogY2FtRGlzdDtcbiAgICBjb25zdCB2ZXJ0RGlzdCA9IE1hdGguc2luKGNhbVBpdGNoKSAqIGNhbURpc3Q7XG4gICAgY2FtRGVzaXJlZC5zZXQoXG4gICAgICBjYW1UYXJnZXQueCArIE1hdGguc2luKGNhbVlhdykgKiBob3JpekRpc3QsXG4gICAgICBNYXRoLm1heCgwLjI4LCBjYW1UYXJnZXQueSArIHZlcnREaXN0KSxcbiAgICAgIGNhbVRhcmdldC56ICsgTWF0aC5jb3MoY2FtWWF3KSAqIGhvcml6RGlzdFxuICAgICk7XG5cbiAgICAvLyBQdWxsIGNhbWVyYSBmb3J3YXJkIGlmIGEgd2FsbC90YWxsIGNhYmluZXQgbGllcyBiZXR3ZWVuIGtpdHRlbiBhbmQgY2FtZXJhXG4gICAgY29uc3QgY2FtRGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKGNhbURlc2lyZWQsIGNhbVRhcmdldCk7XG4gICAgY29uc3QgdG90YWxMZW4gPSBjYW1EaXIubGVuZ3RoKCk7XG4gICAgaWYgKHRvdGFsTGVuID4gMC4xKSB7XG4gICAgICBjYW1EaXIuZGl2aWRlU2NhbGFyKHRvdGFsTGVuKTtcbiAgICAgIHJheWNhc3Rlci5zZXQoY2FtVGFyZ2V0LCBjYW1EaXIpO1xuICAgICAgcmF5Y2FzdGVyLmZhciA9IHRvdGFsTGVuO1xuICAgICAgY29uc3QgaGl0cyA9IHJheWNhc3Rlci5pbnRlcnNlY3RPYmplY3RzKGhvdXNlLmNhbWVyYU9ic3RhY2xlcywgZmFsc2UpO1xuICAgICAgaWYgKGhpdHMubGVuZ3RoID4gMCAmJiBoaXRzWzBdLmRpc3RhbmNlIDwgdG90YWxMZW4pIHtcbiAgICAgICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAuODUsIGhpdHNbMF0uZGlzdGFuY2UgLSAwLjI1KTtcbiAgICAgICAgY2FtRGVzaXJlZC5jb3B5KGNhbVRhcmdldCkuYWRkU2NhbGVkVmVjdG9yKGNhbURpciwgY2xhbXBlZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY2FtZXJhLnBvc2l0aW9uLmxlcnAoY2FtRGVzaXJlZCwgTWF0aC5taW4oMSwgMTQgKiBkdCkpO1xuICAgIGNhbWVyYS5sb29rQXQoY2FtVGFyZ2V0KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHJlc2V0SG91c2UoKTogdm9pZCB7XG4gICAgaWYgKGNhcnJ5aW5nUHJvcCkgaGFuZGxlQ2FycnlUb2dnbGUoKTtcbiAgICBob3VzZS5yZXNldEFsbFByb3BzKCk7XG4gICAgaHVtYW5zLnJlc2V0KCk7XG4gICAgcGFydGljbGVzLmNsZWFyKCk7XG4gICAga2l0dGVuLnRlbGVwb3J0KHNwYXduUG9zLCAtMC41NSk7XG4gICAgc2NvcmUgPSAwO1xuICAgIGNvbWJvID0gMTtcbiAgICBjb21ib1RpbWVyID0gMDtcbiAgICBwcm9wc0Jyb2tlbiA9IDA7XG4gICAgcHJvcHNLbm9ja2VkID0gMDtcbiAgICB0aW1lc1Nob29lZCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIGhvdXNlLnNlY3JldFNwb3RzKSBzLmZvdW5kID0gZmFsc2U7XG4gICAgdWkudXBkYXRlU2VjcmV0Q2hlY2tsaXN0KGhvdXNlLnNlY3JldFNwb3RzKTtcbiAgICB1aS5zaG93VG9hc3QoJ0hvdXNlIHRpZGllZCB1cCEgUmVhZHkgZm9yIGZyZXNoIGNoYW9zIScpO1xuICB9XG5cbiAgZnVuY3Rpb24gZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBzY29yZSxcbiAgICAgIGJlc3RTY29yZSxcbiAgICAgIGNvbWJvLFxuICAgICAgY29tYm9UaW1lcjogTnVtYmVyKGNvbWJvVGltZXIudG9GaXhlZCgyKSksXG4gICAgICBsaXZlczogOSxcbiAgICAgIHRpbWVzU2hvb2VkLFxuICAgICAgc2VjcmV0c0ZvdW5kOiBob3VzZS5zZWNyZXRTcG90cy5maWx0ZXIoKHMpID0+IHMuZm91bmQpLmxlbmd0aCxcbiAgICAgIHRvdGFsU2VjcmV0czogaG91c2Uuc2VjcmV0U3BvdHMubGVuZ3RoLFxuICAgICAgcHJvcHNCcm9rZW4sXG4gICAgICBwcm9wc0tub2NrZWQsXG4gICAgICBzbmVha2luZzoga2l0dGVuLnNuZWFraW5nLFxuICAgICAgaGlkZGVuOiBraXR0ZW4uaXNIaWRkZW5VbmRlckZ1cm5pdHVyZShob3VzZS5jbGltYmFibGVCb3hlcyksXG4gICAgICBjYXJyeWluZzogY2FycnlpbmdQcm9wID8gY2FycnlpbmdQcm9wLmtpbmQgOiBudWxsLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE51bWJlcihraXR0ZW4ucG9zaXRpb24ueC50b0ZpeGVkKDIpKSxcbiAgICAgICAgeTogTnVtYmVyKGtpdHRlbi5wb3NpdGlvbi55LnRvRml4ZWQoMikpLFxuICAgICAgICB6OiBOdW1iZXIoa2l0dGVuLnBvc2l0aW9uLnoudG9GaXhlZCgyKSksXG4gICAgICAgIHlhdzogTnVtYmVyKGtpdHRlbi55YXcudG9GaXhlZCgyKSksXG4gICAgICAgIGdyb3VuZGVkOiBraXR0ZW4uZ3JvdW5kZWQsXG4gICAgICAgIG9uUmVzdHJpY3RlZDoga2l0dGVuLmlzT25SZXN0cmljdGVkU3VyZmFjZShob3VzZS5jbGltYmFibGVCb3hlcyksXG4gICAgICB9LFxuICAgICAgaHVtYW5zOiBodW1hbnMuZ2V0SW5mbygpLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBnYW1lSGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBnZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgICB9XG4gICAgICB1cGRhdGVDYW1lcmEoMSAvIDYwKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgcmVzZXRIb3VzZSxcbiAgICB0ZWxlcG9ydFRvU2VjcmV0KGluZGV4OiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHNwb3QgPSBob3VzZS5zZWNyZXRTcG90c1tpbmRleF07XG4gICAgICBpZiAoIXNwb3QpIHJldHVybjtcbiAgICAgIGtpdHRlbi50ZWxlcG9ydChzcG90LnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuMSwgMCkpKTtcbiAgICAgIHN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyU3dhdCgpIHtcbiAgICAgIHN3YXRRdWV1ZWQgPSB0cnVlO1xuICAgIH0sXG4gIH07XG4gIHdpbmRvdy5nYW1lID0gZ2FtZUhhbmRsZTtcblxuICAvLyBNYWluIHJlbmRlciAmIGZpeGVkLXRpbWVzdGVwIHNpbXVsYXRpb24gbG9vcCB1c2luZyBUSFJFRS5UaW1lclxuICBjb25zdCB0aW1lciA9IG5ldyBUSFJFRS5UaW1lcigpO1xuICBsZXQgYWNjdW11bGF0b3IgPSAwO1xuICBjb25zdCBmaXhlZER0ID0gMSAvIDYwO1xuXG4gIGZ1bmN0aW9uIGZyYW1lKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbiAgICB0aW1lci51cGRhdGUobm93KTtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIHRpbWVyLmdldERlbHRhKCkpO1xuXG4gICAgaWYgKCFwYXVzZWQpIHtcbiAgICAgIGFjY3VtdWxhdG9yICs9IGR0O1xuICAgICAgd2hpbGUgKGFjY3VtdWxhdG9yID49IGZpeGVkRHQpIHtcbiAgICAgICAgc3RlcFNpbXVsYXRpb24oZml4ZWREdCk7XG4gICAgICAgIGFjY3VtdWxhdG9yIC09IGZpeGVkRHQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdXBkYXRlQ2FtZXJhKGR0KTtcbiAgICB1aS51cGRhdGUoZHQsIGdldFNuYXBzaG90KCksIGNhbWVyYSwgcm9vdEVsLmNsaWVudFdpZHRoLCByb290RWwuY2xpZW50SGVpZ2h0KTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2NlbmUsIGNhbWVyYSk7XG4gIH1cblxuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoZnJhbWUpO1xufVxuXG5ib290c3RyYXAoKS5jYXRjaCgoZXJyKSA9PiB7XG4gIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBpbml0aWFsaXplIFBhd3MgYW5kIENsdXR0ZXI6JywgZXJyKTtcbn0pO1xuIiwgImltcG9ydCB7IEhvd2wsIEhvd2xlciB9IGZyb20gJ2hvd2xlcic7XG5cbmV4cG9ydCB0eXBlIFNmeE5hbWUgPVxuICB8ICdtZW93XzEnXG4gIHwgJ21lb3dfMidcbiAgfCAncHVycidcbiAgfCAnc3dhdCdcbiAgfCAnanVtcCdcbiAgfCAnbGFuZCdcbiAgfCAnY2VyYW1pY19zaGF0dGVyJ1xuICB8ICd3b29kX2NsYXR0ZXInXG4gIHwgJ3NjcmF0Y2gnXG4gIHwgJ3NlY3JldF9mb3VuZCdcbiAgfCAnaHVtYW5fYWxlcnQnXG4gIHwgJ2NhdWdodCdcbiAgfCAndWlfY2xpY2snO1xuXG5jb25zdCBTRlhfRklMRVM6IFJlY29yZDxTZnhOYW1lLCB7IHNyYzogc3RyaW5nOyB2b2w6IG51bWJlciB9PiA9IHtcbiAgbWVvd18xOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9tZW93XzEud2F2Jywgdm9sOiAwLjU1IH0sXG4gIG1lb3dfMjogeyBzcmM6ICdhc3NldHMvYXVkaW8vbWVvd18yLndhdicsIHZvbDogMC41MiB9LFxuICBwdXJyOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9wdXJyLndhdicsIHZvbDogMC40NSB9LFxuICBzd2F0OiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9zd2F0LndhdicsIHZvbDogMC40OCB9LFxuICBqdW1wOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9qdW1wLndhdicsIHZvbDogMC40MCB9LFxuICBsYW5kOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9sYW5kLndhdicsIHZvbDogMC4zNSB9LFxuICBjZXJhbWljX3NoYXR0ZXI6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL2NlcmFtaWNfc2hhdHRlci53YXYnLCB2b2w6IDAuNjIgfSxcbiAgd29vZF9jbGF0dGVyOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby93b29kX2NsYXR0ZXIud2F2Jywgdm9sOiAwLjQ1IH0sXG4gIHNjcmF0Y2g6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NjcmF0Y2gud2F2Jywgdm9sOiAwLjUyIH0sXG4gIHNlY3JldF9mb3VuZDogeyBzcmM6ICdhc3NldHMvYXVkaW8vc2VjcmV0X2ZvdW5kLndhdicsIHZvbDogMC42NSB9LFxuICBodW1hbl9hbGVydDogeyBzcmM6ICdhc3NldHMvYXVkaW8vaHVtYW5fYWxlcnQud2F2Jywgdm9sOiAwLjU4IH0sXG4gIGNhdWdodDogeyBzcmM6ICdhc3NldHMvYXVkaW8vY2F1Z2h0LndhdicsIHZvbDogMC41NSB9LFxuICB1aV9jbGljazogeyBzcmM6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2Jywgdm9sOiAwLjQ1IH0sXG59O1xuXG5leHBvcnQgY2xhc3MgQXVkaW9NYW5hZ2VyIHtcbiAgcHJpdmF0ZSBiZ206IEhvd2wgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZnggPSBuZXcgTWFwPFNmeE5hbWUsIEhvd2w+KCk7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtdXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RQbGF5ZWQgPSBuZXcgTWFwPFNmeE5hbWUsIG51bWJlcj4oKTtcblxuICBjb25zdHJ1Y3Rvcihpbml0aWFsTXV0ZWQgPSBmYWxzZSkge1xuICAgIHRoaXMubXV0ZWQgPSBpbml0aWFsTXV0ZWQ7XG4gICAgSG93bGVyLm11dGUodGhpcy5tdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgaW5pdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iZ20pIHJldHVybjtcbiAgICB0aGlzLmJnbSA9IG5ldyBIb3dsKHtcbiAgICAgIHNyYzogWydhc3NldHMvYXVkaW8vYmdtX2NvenlfbWlzY2hpZWYubXAzJ10sXG4gICAgICBsb29wOiB0cnVlLFxuICAgICAgdm9sdW1lOiAwLjI4LFxuICAgICAgcHJlbG9hZDogdHJ1ZSxcbiAgICB9KTtcblxuICAgIChPYmplY3Qua2V5cyhTRlhfRklMRVMpIGFzIFNmeE5hbWVbXSkuZm9yRWFjaCgoa2V5KSA9PiB7XG4gICAgICBjb25zdCBjZmcgPSBTRlhfRklMRVNba2V5XTtcbiAgICAgIHRoaXMuc2Z4LnNldChcbiAgICAgICAga2V5LFxuICAgICAgICBuZXcgSG93bCh7XG4gICAgICAgICAgc3JjOiBbY2ZnLnNyY10sXG4gICAgICAgICAgdm9sdW1lOiBjZmcudm9sLFxuICAgICAgICAgIHByZWxvYWQ6IHRydWUsXG4gICAgICAgIH0pXG4gICAgICApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuaW5pdCgpO1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICBpZiAoSG93bGVyLmN0eCAmJiBIb3dsZXIuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICB2b2lkIEhvd2xlci5jdHgucmVzdW1lKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLmJnbSAmJiAhdGhpcy5iZ20ucGxheWluZygpICYmICF0aGlzLm11dGVkKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZWQgPSBtdXRlO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIGlmICghdGhpcy5tdXRlZCAmJiB0aGlzLnVubG9ja2VkICYmIHRoaXMuYmdtICYmICF0aGlzLmJnbS5wbGF5aW5nKCkpIHtcbiAgICAgIHRoaXMuYmdtLnBsYXkoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnNldE11dGVkKCF0aGlzLm11dGVkKTtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5KG5hbWU6IFNmeE5hbWUsIHJhdGVKaXR0ZXIgPSAwLjA4LCBtaW5Db29sZG93bk1zID0gNDUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCB8fCAhdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLmxhc3RQbGF5ZWQuZ2V0KG5hbWUpID8/IDA7XG4gICAgaWYgKG5vdyAtIHByZXYgPCBtaW5Db29sZG93bk1zKSByZXR1cm47XG4gICAgdGhpcy5sYXN0UGxheWVkLnNldChuYW1lLCBub3cpO1xuXG4gICAgY29uc3Qgc291bmQgPSB0aGlzLnNmeC5nZXQobmFtZSk7XG4gICAgaWYgKCFzb3VuZCkgcmV0dXJuO1xuICAgIGNvbnN0IGlkID0gc291bmQucGxheSgpO1xuICAgIGlmIChyYXRlSml0dGVyID4gMCkge1xuICAgICAgc291bmQucmF0ZSgxICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiByYXRlSml0dGVyLCBpZCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlNZW93KCk6IHZvaWQge1xuICAgIHRoaXMucGxheShNYXRoLnJhbmRvbSgpIDwgMC41ID8gJ21lb3dfMScgOiAnbWVvd18yJywgMC4xLCAyNjApO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IFJBUElFUiBmcm9tICdAZGltZm9yZ2UvcmFwaWVyM2QtY29tcGF0JztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB0eXBlIHtcbiAgQ2xpbWJhYmxlQm94LFxuICBJbnRlcmFjdGl2ZVByb3AsXG4gIFByb3BLaW5kLFxuICBTY3JhdGNoVGFyZ2V0LFxuICBTZWNyZXRTcG90RGVmLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIExvYWRlZFRleHR1cmVzIHtcbiAgd29vZEZsb29yOiBUSFJFRS5UZXh0dXJlO1xuICBraXRjaGVuVGlsZTogVEhSRUUuVGV4dHVyZTtcbiAgcGxhc3RlcldhbGw6IFRIUkVFLlRleHR1cmU7XG4gIGNvenlSdWc6IFRIUkVFLlRleHR1cmU7XG4gIGZhYnJpY1NvZmE6IFRIUkVFLlRleHR1cmU7XG59XG5cbmV4cG9ydCBjbGFzcyBIb3VzZVdvcmxkIHtcbiAgcHVibGljIGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyBwcm9wczogSW50ZXJhY3RpdmVQcm9wW10gPSBbXTtcbiAgcHVibGljIHNjcmF0Y2hUYXJnZXRzOiBTY3JhdGNoVGFyZ2V0W10gPSBbXTtcbiAgcHVibGljIHNlY3JldFNwb3RzOiBTZWNyZXRTcG90RGVmW10gPSBbXTtcbiAgcHVibGljIGNsaW1iYWJsZUJveGVzOiBDbGltYmFibGVCb3hbXSA9IFtdO1xuICBwdWJsaWMgbG9zTWVzaGVzOiBUSFJFRS5PYmplY3QzRFtdID0gW107XG4gIHB1YmxpYyBjYW1lcmFPYnN0YWNsZXM6IFRIUkVFLk9iamVjdDNEW10gPSBbXTtcblxuICBwcml2YXRlIHRleHR1cmVzITogTG9hZGVkVGV4dHVyZXM7XG4gIHByaXZhdGUgbW9kZWxUZW1wbGF0ZXMgPSBuZXcgTWFwPHN0cmluZywgVEhSRUUuT2JqZWN0M0Q+KCk7XG4gIHByaXZhdGUgc3VuYmVhbU1lc2hlczogVEhSRUUuTWVzaFtdID0gW107XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBzY2VuZTogVEhSRUUuU2NlbmUsIHByaXZhdGUgd29ybGQ6IFJBUElFUi5Xb3JsZCkge1xuICAgIHRoaXMuZ3JvdXAubmFtZSA9ICdIb3VzZVdvcmxkJztcbiAgICBzY2VuZS5hZGQodGhpcy5ncm91cCk7XG4gIH1cblxuICBwdWJsaWMgaW5pdFRleHR1cmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgY29uc3QgbG9hZFRleCA9ICh1cmw6IHN0cmluZywgcmVwZWF0WCA9IDEsIHJlcGVhdFkgPSAxKTogVEhSRUUuVGV4dHVyZSA9PiB7XG4gICAgICBjb25zdCB0ID0gdGV4TG9hZGVyLmxvYWQodXJsKTtcbiAgICAgIHQuY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgICAgdC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgdC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgdC5yZXBlYXQuc2V0KHJlcGVhdFgsIHJlcGVhdFkpO1xuICAgICAgdC5hbmlzb3Ryb3B5ID0gNDtcbiAgICAgIHJldHVybiB0O1xuICAgIH07XG5cbiAgICBjb25zdCBjb3p5UnVnID0gbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2NvenlfcnVnLnBuZycsIDEsIDEpO1xuICAgIGNvenlSdWcud3JhcFMgPSBUSFJFRS5DbGFtcFRvRWRnZVdyYXBwaW5nO1xuICAgIGNvenlSdWcud3JhcFQgPSBUSFJFRS5DbGFtcFRvRWRnZVdyYXBwaW5nO1xuXG4gICAgdGhpcy50ZXh0dXJlcyA9IHtcbiAgICAgIHdvb2RGbG9vcjogbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3dvb2RfZmxvb3IucG5nJywgNSwgNiksXG4gICAgICBraXRjaGVuVGlsZTogbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2tpdGNoZW5fdGlsZS5wbmcnLCA0LCA0KSxcbiAgICAgIHBsYXN0ZXJXYWxsOiBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvcGxhc3Rlcl93YWxsLnBuZycsIDQsIDIpLFxuICAgICAgY296eVJ1ZyxcbiAgICAgIGZhYnJpY1NvZmE6IGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9mYWJyaWNfc29mYS5wbmcnLCAzLCAzKSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWRNb2RlbHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgZ2x0ZkxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gICAgY29uc3QgbW9kZWxOYW1lcyA9IFsnc29mYScsICd2YXNlJywgJ3RyZWF0X2phcicsICdwbGFudF9wb3QnLCAnbXVnJ10gYXMgY29uc3Q7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBtb2RlbE5hbWVzLm1hcChhc3luYyAobmFtZSkgPT4ge1xuICAgICAgICBjb25zdCBnbHRmID0gYXdhaXQgZ2x0ZkxvYWRlci5sb2FkQXN5bmMoYGFzc2V0cy9tb2RlbHMvJHtuYW1lfS5nbGJgKTtcbiAgICAgICAgY29uc3Qgcm9vdCA9IGdsdGYuc2NlbmU7XG4gICAgICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChyb290KTtcbiAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShib3gubWluLnkpKSB7XG4gICAgICAgICAgcm9vdC5wb3NpdGlvbi55IC09IGJveC5taW4ueTtcbiAgICAgICAgfVxuICAgICAgICByb290LnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgICAgIG9iai5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgIG9iai5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLm1vZGVsVGVtcGxhdGVzLnNldChuYW1lLCByb290KTtcbiAgICAgIH0pXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBidWlsZFN0YXRpYygpOiB2b2lkIHtcbiAgICB0aGlzLmJ1aWxkQXJjaGl0ZWN0dXJlKCk7XG4gICAgdGhpcy5idWlsZExpdmluZ1Jvb20oKTtcbiAgICB0aGlzLmJ1aWxkS2l0Y2hlbkFuZERpbmluZygpO1xuICAgIHRoaXMuYnVpbGRIYWxsd2F5QW5kU3R1ZHkoKTtcbiAgICB0aGlzLmJ1aWxkU2VjcmV0U3BvdHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBhdHRhY2hTb2ZhQW5kU3Bhd25Qcm9wcygpOiB2b2lkIHtcbiAgICBjb25zdCBzb2ZhVHBsID0gdGhpcy5tb2RlbFRlbXBsYXRlcy5nZXQoJ3NvZmEnKTtcbiAgICBpZiAoc29mYVRwbCkge1xuICAgICAgY29uc3Qgc29mYSA9IHNvZmFUcGwuY2xvbmUoKTtcbiAgICAgIHNvZmEucG9zaXRpb24uc2V0KC02LjAsIDAsIDUuMik7XG4gICAgICBzb2ZhLnJvdGF0aW9uLnkgPSBNYXRoLlBJO1xuICAgICAgdGhpcy5ncm91cC5hZGQoc29mYSk7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc2NyYXRjaFRhcmdldHMuZmluZCgocykgPT4gcy5pZCA9PT0gJ3NjcmF0Y2hfc29mYScpO1xuICAgICAgaWYgKHN0KSBzdC5tZXNoID0gc29mYTtcbiAgICB9XG4gICAgdGhpcy5zcGF3blByb3BzKCk7XG4gIH1cblxuICBwcml2YXRlIGFkZFN0YXRpY0JveChcbiAgICBuYW1lOiBzdHJpbmcsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIGN6OiBudW1iZXIsXG4gICAgc3g6IG51bWJlcixcbiAgICBzeTogbnVtYmVyLFxuICAgIHN6OiBudW1iZXIsXG4gICAgbWF0OiBUSFJFRS5NYXRlcmlhbCxcbiAgICBvcHRzPzoge1xuICAgICAgY2xpbWJhYmxlPzogYm9vbGVhbjtcbiAgICAgIHJlc3RyaWN0ZWQ/OiBib29sZWFuO1xuICAgICAgaGlkZUNsZWFyYW5jZVk/OiBudW1iZXI7XG4gICAgICBsb3NCbG9jaz86IGJvb2xlYW47XG4gICAgICBjYW1CbG9jaz86IGJvb2xlYW47XG4gICAgICBjYXN0U2hhZG93PzogYm9vbGVhbjtcbiAgICB9XG4gICk6IFRIUkVFLk1lc2gge1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeShzeCwgc3ksIHN6KTtcbiAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgIG1lc2gubmFtZSA9IG5hbWU7XG4gICAgbWVzaC5wb3NpdGlvbi5zZXQoY3gsIGN5LCBjeik7XG4gICAgbWVzaC5jYXN0U2hhZG93ID0gb3B0cz8uY2FzdFNoYWRvdyA/PyB0cnVlO1xuICAgIG1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQobWVzaCk7XG5cbiAgICBjb25zdCByYiA9IHRoaXMud29ybGQuY3JlYXRlUmlnaWRCb2R5KFJBUElFUi5SaWdpZEJvZHlEZXNjLmZpeGVkKCkuc2V0VHJhbnNsYXRpb24oY3gsIGN5LCBjeikpO1xuICAgIGNvbnN0IGNvbCA9IFJBUElFUi5Db2xsaWRlckRlc2MuY3Vib2lkKHN4ICogMC41LCBzeSAqIDAuNSwgc3ogKiAwLjUpLnNldENvbGxpc2lvbkdyb3VwcygweDAwMDFmZmZmKTtcbiAgICB0aGlzLndvcmxkLmNyZWF0ZUNvbGxpZGVyKGNvbCwgcmIpO1xuXG4gICAgaWYgKG9wdHM/LmNsaW1iYWJsZSkge1xuICAgICAgdGhpcy5jbGltYmFibGVCb3hlcy5wdXNoKHtcbiAgICAgICAgbWluWDogY3ggLSBzeCAqIDAuNSxcbiAgICAgICAgbWF4WDogY3ggKyBzeCAqIDAuNSxcbiAgICAgICAgbWluWTogY3kgLSBzeSAqIDAuNSxcbiAgICAgICAgbWF4WTogY3kgKyBzeSAqIDAuNSxcbiAgICAgICAgbWluWjogY3ogLSBzeiAqIDAuNSxcbiAgICAgICAgbWF4WjogY3ogKyBzeiAqIDAuNSxcbiAgICAgICAgcmVzdHJpY3RlZDogb3B0cy5yZXN0cmljdGVkLFxuICAgICAgICBoaWRlQ2xlYXJhbmNlWTogb3B0cy5oaWRlQ2xlYXJhbmNlWSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAob3B0cz8ubG9zQmxvY2spIHRoaXMubG9zTWVzaGVzLnB1c2gobWVzaCk7XG4gICAgaWYgKG9wdHM/LmNhbUJsb2NrKSB0aGlzLmNhbWVyYU9ic3RhY2xlcy5wdXNoKG1lc2gpO1xuICAgIHJldHVybiBtZXNoO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRWaXN1YWxCb3goXG4gICAgbmFtZTogc3RyaW5nLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBjejogbnVtYmVyLFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3k6IG51bWJlcixcbiAgICBzejogbnVtYmVyLFxuICAgIG1hdDogVEhSRUUuTWF0ZXJpYWxcbiAgKTogVEhSRUUuTWVzaCB7XG4gICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeShzeCwgc3ksIHN6KSwgbWF0KTtcbiAgICBtZXNoLm5hbWUgPSBuYW1lO1xuICAgIG1lc2gucG9zaXRpb24uc2V0KGN4LCBjeSwgY3opO1xuICAgIG1lc2guY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgbWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcbiAgICByZXR1cm4gbWVzaDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRBcmNoaXRlY3R1cmUoKTogdm9pZCB7XG4gICAgY29uc3Qgd29vZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IG1hcDogdGhpcy50ZXh0dXJlcy53b29kRmxvb3IsIHJvdWdobmVzczogMC43MiB9KTtcbiAgICBjb25zdCB0aWxlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgbWFwOiB0aGlzLnRleHR1cmVzLmtpdGNoZW5UaWxlLCByb3VnaG5lc3M6IDAuNTggfSk7XG4gICAgY29uc3Qgd2FsbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IG1hcDogdGhpcy50ZXh0dXJlcy5wbGFzdGVyV2FsbCwgcm91Z2huZXNzOiAwLjg4IH0pO1xuICAgIGNvbnN0IHRyaW1NYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmY0ZTIsIHJvdWdobmVzczogMC42NSB9KTtcbiAgICBjb25zdCBnYXJkZW5NYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHg3NmMwNjgsIHJvdWdobmVzczogMC45IH0pO1xuICAgIGNvbnN0IHNreU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweGI3ZTRmZiB9KTtcbiAgICBjb25zdCBnbGFzc01hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhkZmY2ZmYsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzUsXG4gICAgICByb3VnaG5lc3M6IDAuMTUsXG4gICAgfSk7XG5cbiAgICAvLyBMaXZpbmcgUm9vbSAmIEhhbGx3YXkgSGFyZHdvb2QgRmxvb3JzXG4gICAgY29uc3QgbGl2aW5nRmxvb3IgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMTIuMiwgMC4yLCAxOC4yKSwgd29vZE1hdCk7XG4gICAgbGl2aW5nRmxvb3IucG9zaXRpb24uc2V0KC02LjAsIC0wLjEsIDApO1xuICAgIGxpdmluZ0Zsb29yLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKGxpdmluZ0Zsb29yKTtcblxuICAgIGNvbnN0IGhhbGxGbG9vciA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxMi4yLCAwLjIsIDguMiksIHdvb2RNYXQpO1xuICAgIGhhbGxGbG9vci5wb3NpdGlvbi5zZXQoNi4wLCAtMC4xLCA1LjApO1xuICAgIGhhbGxGbG9vci5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZChoYWxsRmxvb3IpO1xuXG4gICAgLy8gS2l0Y2hlbiBDZXJhbWljIFRpbGUgRmxvb3JcbiAgICBjb25zdCBraXRjaGVuRmxvb3IgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMTIuMiwgMC4yLCAxMC4yKSwgdGlsZU1hdCk7XG4gICAga2l0Y2hlbkZsb29yLnBvc2l0aW9uLnNldCg2LjAsIC0wLjEsIC00LjApO1xuICAgIGtpdGNoZW5GbG9vci5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZChraXRjaGVuRmxvb3IpO1xuXG4gICAgLy8gU2luZ2xlIGJyb2FkIGdyb3VuZCBwaHlzaWNzIGZsb29yXG4gICAgY29uc3QgZmxvb3JSYiA9IHRoaXMud29ybGQuY3JlYXRlUmlnaWRCb2R5KFJBUElFUi5SaWdpZEJvZHlEZXNjLmZpeGVkKCkuc2V0VHJhbnNsYXRpb24oMCwgLTAuMjUsIDApKTtcbiAgICB0aGlzLndvcmxkLmNyZWF0ZUNvbGxpZGVyKFxuICAgICAgUkFQSUVSLkNvbGxpZGVyRGVzYy5jdWJvaWQoMTQsIDAuMjUsIDExKS5zZXRDb2xsaXNpb25Hcm91cHMoMHgwMDAxZmZmZiksXG4gICAgICBmbG9vclJiXG4gICAgKTtcblxuICAgIC8vIFN1bm55IG91dGRvb3IgZ2FyZGVuICYgc2t5IGJhY2tkcm9wIHZpc2libGUgdGhyb3VnaCB3aW5kb3dzXG4gICAgY29uc3QgeWFyZCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDQ2LCAzNiksIGdhcmRlbk1hdCk7XG4gICAgeWFyZC5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIHlhcmQucG9zaXRpb24ueSA9IC0wLjE4O1xuICAgIHlhcmQucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQoeWFyZCk7XG5cbiAgICBjb25zdCBza3lCYWNrZHJvcCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDQwLCAxNCksIHNreU1hdCk7XG4gICAgc2t5QmFja2Ryb3AucG9zaXRpb24uc2V0KDAsIDUsIC0xNCk7XG4gICAgdGhpcy5ncm91cC5hZGQoc2t5QmFja2Ryb3ApO1xuXG4gICAgLy8gRXh0ZXJpb3IgV2FsbHMgKGhlaWdodCA0LjRtLCBvcGVuIGFpcnkgdG9wLCB3aW5kb3cgY3V0b3V0cyBvbiBOb3J0aCB3YWxsKVxuICAgIGNvbnN0IHdhbGxIID0gNC40O1xuICAgIC8vIFNvdXRoIHdhbGxcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2FsbF9Tb3V0aCcsIDAsIHdhbGxIICogMC41LCA5LjE1LCAyNC42LCB3YWxsSCwgMC4zLCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIC8vIFdlc3Qgd2FsbFxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXYWxsX1dlc3QnLCAtMTIuMTUsIHdhbGxIICogMC41LCAwLCAwLjMsIHdhbGxILCAxOC42LCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIC8vIEVhc3Qgd2FsbFxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXYWxsX0Vhc3QnLCAxMi4xNSwgd2FsbEggKiAwLjUsIDAsIDAuMywgd2FsbEgsIDE4LjYsIHdhbGxNYXQsIHtcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgICAgY2FtQmxvY2s6IHRydWUsXG4gICAgfSk7XG5cbiAgICAvLyBOb3J0aCB3YWxsIHNwbGl0IGFyb3VuZCB0d28gc3Vubnkgd2luZG93cyAoTGl2aW5nIFJvb20gJiBLaXRjaGVuIEJheSBXaW5kb3cpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1dhbGxfTm9ydGhfVycsIC05LjgsIHdhbGxIICogMC41LCAtOS4xNSwgNC44LCB3YWxsSCwgMC4zLCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXYWxsX05vcnRoX01pZCcsIC0xLjgsIHdhbGxIICogMC41LCAtOS4xNSwgNy42LCB3YWxsSCwgMC4zLCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXYWxsX05vcnRoX0UnLCA5LjIsIHdhbGxIICogMC41LCAtOS4xNSwgNi4wLCB3YWxsSCwgMC4zLCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIC8vIFdpbmRvdyBzaWxscyAmIGhlYWRlcnMgKEtpdGNoZW4gd2luZG93IHg9NC41LCBMaXZpbmcgd2luZG93IHg9LTYuNClcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2luX0xpdmluZ19Mb3dlcicsIC02LjUsIDAuNjUsIC05LjE1LCAyLjIsIDEuMywgMC4zLCB3YWxsTWF0LCB7IGxvc0Jsb2NrOiB0cnVlIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXaW5fTGl2aW5nX1VwcGVyJywgLTYuNSwgMy44NSwgLTkuMTUsIDIuMiwgMS4xLCAwLjMsIHdhbGxNYXQpO1xuICAgIGNvbnN0IGxpdkdsYXNzID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDIuMCwgMS45LCAwLjA2KSwgZ2xhc3NNYXQpO1xuICAgIGxpdkdsYXNzLnBvc2l0aW9uLnNldCgtNi41LCAyLjMsIC05LjE1KTtcbiAgICB0aGlzLmdyb3VwLmFkZChsaXZHbGFzcyk7XG5cbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2luX0tpdF9Mb3dlcicsIDQuNSwgMC42OCwgLTkuMTUsIDMuNiwgMS4zNiwgMC4zLCB3YWxsTWF0LCB7IGxvc0Jsb2NrOiB0cnVlIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXaW5fS2l0X1VwcGVyJywgNC41LCAzLjksIC05LjE1LCAzLjYsIDEuMCwgMC4zLCB3YWxsTWF0KTtcbiAgICBjb25zdCBraXRHbGFzcyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgzLjQsIDIuMCwgMC4wNiksIGdsYXNzTWF0KTtcbiAgICBraXRHbGFzcy5wb3NpdGlvbi5zZXQoNC41LCAyLjQsIC05LjE1KTtcbiAgICB0aGlzLmdyb3VwLmFkZChraXRHbGFzcyk7XG5cbiAgICAvLyBJbnRlcmlvciBEaXZpZGVyIFdhbGwgYWxvbmcgeCA9IDAgd2l0aCB0d28gd2lkZSBhcmNod2F5c1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdEaXZfTm9ydGgnLCAwLCB3YWxsSCAqIDAuNSwgLTcuOCwgMC4yOCwgd2FsbEgsIDIuNiwgd2FsbE1hdCwge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRGl2X0NlbnRlcicsIDAsIHdhbGxIICogMC41LCAwLjAsIDAuMjgsIHdhbGxILCAzLjIsIHdhbGxNYXQsIHtcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgICAgY2FtQmxvY2s6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0Rpdl9Tb3V0aCcsIDAsIHdhbGxIICogMC41LCA3LjgsIDAuMjgsIHdhbGxILCAyLjYsIHdhbGxNYXQsIHtcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgICAgY2FtQmxvY2s6IHRydWUsXG4gICAgfSk7XG4gICAgLy8gQXJjaCBoZWFkZXJzXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0Rpdl9BcmNoX04nLCAwLCAzLjgsIC00LjAsIDAuMjgsIDEuMiwgNS4wLCB3YWxsTWF0KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRGl2X0FyY2hfUycsIDAsIDMuOCwgNC4wLCAwLjI4LCAxLjIsIDUuMCwgd2FsbE1hdCk7XG5cbiAgICAvLyBDb3p5IHdhbGwgYmFzZWJvYXJkc1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdUcmltX1MnLCAwLCAwLjA4LCA4Ljk4LCAyNCwgMC4xNiwgMC4wNiwgdHJpbU1hdCk7XG4gICAgdGhpcy5hZGRWaXN1YWxCb3goJ1RyaW1fVycsIC0xMS45OCwgMC4wOCwgMCwgMC4wNiwgMC4xNiwgMTgsIHRyaW1NYXQpO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdUcmltX0UnLCAxMS45OCwgMC4wOCwgMCwgMC4wNiwgMC4xNiwgMTgsIHRyaW1NYXQpO1xuXG4gICAgLy8gT3V0c2lkZSBjaGVlcmZ1bCBsb3ctcG9seSBnYXJkZW4gYnVzaGVzICYgdHJlZSB2aXNpYmxlIHRocm91Z2ggd2luZG93c1xuICAgIGNvbnN0IGxlYWZNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHg0ZGE4NGMsIHJvdWdobmVzczogMC44IH0pO1xuICAgIGNvbnN0IHRydW5rTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4N2M1MDMyLCByb3VnaG5lc3M6IDAuODUgfSk7XG4gICAgZm9yIChjb25zdCBieCBvZiBbLTYuOCwgLTUuOSwgMy4yLCA1LjhdKSB7XG4gICAgICBjb25zdCBidXNoID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkRvZGVjYWhlZHJvbkdlb21ldHJ5KDAuNjUsIDApLCBsZWFmTWF0KTtcbiAgICAgIGJ1c2gucG9zaXRpb24uc2V0KGJ4LCAwLjQsIC0xMC44KTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKGJ1c2gpO1xuICAgIH1cbiAgICBjb25zdCB0cmVlVHJ1bmsgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjIyLCAwLjI4LCAyLjEsIDcpLCB0cnVua01hdCk7XG4gICAgdHJlZVRydW5rLnBvc2l0aW9uLnNldCg0LjYsIDEuMCwgLTEyLjQpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRyZWVUcnVuayk7XG4gICAgY29uc3QgdHJlZUNyb3duID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkRvZGVjYWhlZHJvbkdlb21ldHJ5KDEuNDUsIDApLCBsZWFmTWF0KTtcbiAgICB0cmVlQ3Jvd24ucG9zaXRpb24uc2V0KDQuNiwgMi42LCAtMTIuNCk7XG4gICAgdGhpcy5ncm91cC5hZGQodHJlZUNyb3duKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRMaXZpbmdSb29tKCk6IHZvaWQge1xuICAgIGNvbnN0IHdvb2REYXJrID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4OGQ1NzM2LCByb3VnaG5lc3M6IDAuNjUgfSk7XG4gICAgY29uc3Qgd29vZExpZ2h0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4Yjk3YjRjLCByb3VnaG5lc3M6IDAuNjIgfSk7XG4gICAgY29uc3Qgc3RvbmVNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhkOWNmYzEsIHJvdWdobmVzczogMC44NSB9KTtcbiAgICBjb25zdCBlbWJlck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZjdiMmUsXG4gICAgICBlbWlzc2l2ZTogMHhmZjVhMTgsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC45LFxuICAgICAgcm91Z2huZXNzOiAwLjQsXG4gICAgfSk7XG4gICAgY29uc3QgY3VzaGlvbk1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMudGV4dHVyZXMuZmFicmljU29mYSxcbiAgICAgIHJvdWdobmVzczogMC44NSxcbiAgICB9KTtcbiAgICBjb25zdCBydWdNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBtYXA6IHRoaXMudGV4dHVyZXMuY296eVJ1Zywgcm91Z2huZXNzOiAwLjkgfSk7XG4gICAgY29uc3QgdHZNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHgyNjI5MzIsIHJvdWdobmVzczogMC4zIH0pO1xuXG4gICAgLy8gV292ZW4gQ2VudGVyIFJ1Z1xuICAgIGNvbnN0IHJ1ZyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSg1LjYsIDAuMDIsIDQuNCksIHJ1Z01hdCk7XG4gICAgcnVnLnBvc2l0aW9uLnNldCgtNi4wLCAwLjAxLCAxLjgpO1xuICAgIHJ1Zy5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZChydWcpO1xuICAgIHRoaXMuc2NyYXRjaFRhcmdldHMucHVzaCh7XG4gICAgICBpZDogJ3NjcmF0Y2hfcnVnJyxcbiAgICAgIGxhYmVsOiAnTGl2aW5nIFJvb20gUnVnJyxcbiAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygtNi4wLCAwLjA4LCAxLjgpLFxuICAgICAgcmFkaXVzOiAxLjUsXG4gICAgICBwb2ludHM6IDM1LFxuICAgICAgY29vbGRvd246IDAsXG4gICAgICBtZXNoOiBydWcsXG4gICAgfSk7XG5cbiAgICAvLyBDb3p5IHdhbGwgYXJ0IGFib3ZlIHRoZSBTb2ZhIChTb3V0aCB3YWxsKSAmIFdhbGwgY2xvY2sgKFdlc3Qgd2FsbClcbiAgICBjb25zdCBmcmFtZVdvb2QgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHg4MjRmMmUsIHJvdWdobmVzczogMC42NSB9KTtcbiAgICBjb25zdCBhcnQxTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZjRhMjYxLCByb3VnaG5lc3M6IDAuODUgfSk7XG4gICAgY29uc3QgYXJ0Mk1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDY3YTk5Yiwgcm91Z2huZXNzOiAwLjg1IH0pO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdXYWxsQXJ0X0ZyYW1lMScsIC02LjcsIDIuMzUsIDguOTYsIDEuMDUsIDAuODIsIDAuMDYsIGZyYW1lV29vZCk7XG4gICAgdGhpcy5hZGRWaXN1YWxCb3goJ1dhbGxBcnRfQ2FudmFzMScsIC02LjcsIDIuMzUsIDguOTIsIDAuODgsIDAuNjYsIDAuMDMsIGFydDFNYXQpO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdXYWxsQXJ0X0ZyYW1lMicsIC01LjIsIDIuMzUsIDguOTYsIDAuOTIsIDAuODIsIDAuMDYsIGZyYW1lV29vZCk7XG4gICAgdGhpcy5hZGRWaXN1YWxCb3goJ1dhbGxBcnRfQ2FudmFzMicsIC01LjIsIDIuMzUsIDguOTIsIDAuNzYsIDAuNjYsIDAuMDMsIGFydDJNYXQpO1xuXG4gICAgY29uc3QgY2xvY2tSaW0gPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMzYsIDAuMzYsIDAuMDgsIDE2KSxcbiAgICAgIGZyYW1lV29vZFxuICAgICk7XG4gICAgY2xvY2tSaW0ucm90YXRpb24ueiA9IE1hdGguUEkgLyAyO1xuICAgIGNsb2NrUmltLnBvc2l0aW9uLnNldCgtMTEuOTYsIDIuNDUsIDAuOCk7XG4gICAgdGhpcy5ncm91cC5hZGQoY2xvY2tSaW0pO1xuICAgIGNvbnN0IGNsb2NrRmFjZSA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4yOCwgMC4yOCwgMC4wOSwgMTYpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZmZmOGVhLCByb3VnaG5lc3M6IDAuNSB9KVxuICAgICk7XG4gICAgY2xvY2tGYWNlLnJvdGF0aW9uLnogPSBNYXRoLlBJIC8gMjtcbiAgICBjbG9ja0ZhY2UucG9zaXRpb24uc2V0KC0xMS45NSwgMi40NSwgMC44KTtcbiAgICB0aGlzLmdyb3VwLmFkZChjbG9ja0ZhY2UpO1xuXG4gICAgLy8gQ296eSBLaXR0ZW4gQmFza2V0IChzdGFydGluZyBhcmVhIGF0IC0zLjIsIDAsIC0xLjIpXG4gICAgY29uc3QgYmFza2V0TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4Yzk4YTRiLCByb3VnaG5lc3M6IDAuODUgfSk7XG4gICAgY29uc3QgYmFza2V0SW5uZXIgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmU0YjgsIHJvdWdobmVzczogMC45IH0pO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdCYXNrZXRCYXNlJywgLTMuMiwgMC4wOCwgLTEuMiwgMC45NSwgMC4xNiwgMC44MiwgYmFza2V0TWF0KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnQmFza2V0Q3VzaGlvbicsIC0zLjIsIDAuMTcsIC0xLjIsIDAuNzgsIDAuMDgsIDAuNjYsIGJhc2tldElubmVyKTtcblxuICAgIC8vIFBsdXNoIFNvZmEgc2NyYXRjaCB0YXJnZXQgKHNvZmEuZ2xiIGF0dGFjaGVkIG9uY2UgR0xCcyBmaW5pc2ggbG9hZGluZylcbiAgICB0aGlzLnNjcmF0Y2hUYXJnZXRzLnB1c2goe1xuICAgICAgaWQ6ICdzY3JhdGNoX3NvZmEnLFxuICAgICAgbGFiZWw6ICdTb2ZhIEN1c2hpb24nLFxuICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKC02LjAsIDAuNjUsIDUuMCksXG4gICAgICByYWRpdXM6IDEuNixcbiAgICAgIHBvaW50czogNDAsXG4gICAgICBjb29sZG93bjogMCxcbiAgICB9KTtcbiAgICAvLyBTb2ZhIGNvbGxpc2lvbiBib3hlcyAoc2VhdCArIGJhY2tyZXN0ICsgYXJtcylcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU29mYV9TZWF0X0NvbCcsIC02LjAsIDAuNDIsIDUuMTgsIDIuOSwgMC40MiwgMC45NSwgY3VzaGlvbk1hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgY2FzdFNoYWRvdzogZmFsc2UsXG4gICAgfSk7XG4gICAgLy8gTWFrZSB0aGUgcGh5c2ljcyBib3ggaW52aXNpYmxlICh0aGUgR0xCIHJlbmRlcnMgaXQhKVxuICAgIHRoaXMuZ3JvdXAuY2hpbGRyZW5bdGhpcy5ncm91cC5jaGlsZHJlbi5sZW5ndGggLSAxXS52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NvZmFfQmFja19Db2wnLCAtNi4wLCAwLjg2LCA1LjYyLCAyLjk1LCAwLjYyLCAwLjI4LCBjdXNoaW9uTWF0LCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhc3RTaGFkb3c6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuZ3JvdXAuY2hpbGRyZW5bdGhpcy5ncm91cC5jaGlsZHJlbi5sZW5ndGggLSAxXS52aXNpYmxlID0gZmFsc2U7XG5cbiAgICAvLyBDb2ZmZWUgVGFibGUgYXQgKC02LjAsIDAsIDIuMSkgd2l0aCAwLjQybSBjbGVhcmFuY2UgdW5kZXJuZWF0aCBzbyBraXR0ZW4gY2FuIEhJREUhXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0NvZmZlZVRhYmxlX1RvcCcsIC02LjAsIDAuNTAsIDIuMSwgMi4yLCAwLjEwLCAxLjE1LCB3b29kTGlnaHQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGhpZGVDbGVhcmFuY2VZOiAwLjQ0LFxuICAgIH0pO1xuICAgIGZvciAoY29uc3QgbHggb2YgWy02Ljk1LCAtNS4wNV0pIHtcbiAgICAgIGZvciAoY29uc3QgbHogb2YgWzEuNjIsIDIuNThdKSB7XG4gICAgICAgIHRoaXMuYWRkU3RhdGljQm94KGBDb2ZmZWVMZWdfJHtseH1fJHtsen1gLCBseCwgMC4yMiwgbHosIDAuMDksIDAuNDQsIDAuMDksIHdvb2REYXJrKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTaWRlIEVuZCBUYWJsZSBuZXh0IHRvIFNvZmEgYXQgKC04LjQsIDAsIDUuMSkgLT4gYnJpZGdlIHRvIEJvb2tzaGVsZiFcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU2lkZVRhYmxlX1RvcCcsIC04LjQsIDAuNzIsIDUuMSwgMS4xLCAwLjEwLCAxLjAsIHdvb2RMaWdodCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgaGlkZUNsZWFyYW5jZVk6IDAuNjUsXG4gICAgfSk7XG4gICAgZm9yIChjb25zdCBseCBvZiBbLTguODUsIC03Ljk1XSkge1xuICAgICAgZm9yIChjb25zdCBseiBvZiBbNC42OCwgNS41Ml0pIHtcbiAgICAgICAgdGhpcy5hZGRTdGF0aWNCb3goYFNpZGVMZWdfJHtseH1fJHtsen1gLCBseCwgMC4zNCwgbHosIDAuMDgsIDAuNjgsIDAuMDgsIHdvb2REYXJrKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGVwcGVkIEJvb2tzaGVsZiBhZ2FpbnN0IFdlc3Qgd2FsbCBhdCB4ID0gLTEwLjgsIHogPSA0LjggKHN0ZXAtY2xpbWJzIHVwIHRvIHk9Mi44NSEpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NoZWxmX0JhY2snLCAtMTEuNDUsIDEuNDgsIDQuOCwgMC4xNCwgMi45NiwgMy4wLCB3b29kRGFyaywge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU2hlbGZfU2lkZU4nLCAtMTAuNzUsIDEuNDgsIDMuMzUsIDEuMywgMi45NiwgMC4xMiwgd29vZERhcmssIHsgbG9zQmxvY2s6IHRydWUgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NoZWxmX1NpZGVTJywgLTEwLjc1LCAxLjQ4LCA2LjI1LCAxLjMsIDIuOTYsIDAuMTIsIHdvb2REYXJrLCB7IGxvc0Jsb2NrOiB0cnVlIH0pO1xuICAgIC8vIFN0ZXBwZWQgY2xpbWJhYmxlIGxlZGdlcyAoc3RhZ2dlcmVkIG91dCBzbGlnaHRseSBzbyBraXR0ZW4gY2FuIGp1bXAgY2xlYW5seSB1cCEpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NoZWxmX1N0ZXAxJywgLTEwLjU1LCAxLjEyLCA1LjMsIDEuNDUsIDAuMTAsIDEuNiwgd29vZExpZ2h0LCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICByZXN0cmljdGVkOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTaGVsZl9TdGVwMicsIC0xMC41NSwgMS45MiwgNC4zLCAxLjQ1LCAwLjEwLCAxLjYsIHdvb2RMaWdodCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU2hlbGZfVG9wJywgLTEwLjc1LCAyLjgyLCA0LjgsIDEuMzgsIDAuMTIsIDIuOSwgd29vZExpZ2h0LCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICByZXN0cmljdGVkOiB0cnVlLFxuICAgIH0pO1xuICAgIC8vIENvenkgY3VzaGlvbiBvbiB0b3Agb2YgQm9va3NoZWxmIGZvciBTZWNyZXQgU3BvdCAjMVxuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdQZXJjaEN1c2hpb24nLCAtMTAuNzUsIDIuOTIsIDQuOCwgMC44NSwgMC4wOCwgMC44NSwgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZjRhMjYxLCByb3VnaG5lc3M6IDAuODUgfSkpO1xuXG4gICAgLy8gVFYgQ29uc29sZSBhbG9uZyBXZXN0IHdhbGwgYXQgKC0xMS4wLCAwLCAtMi4wKVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdUVl9Db25zb2xlJywgLTExLjAsIDAuMzYsIC0yLjAsIDAuOSwgMC43MiwgMi44LCB3b29kRGFyaywgeyBjbGltYmFibGU6IHRydWUgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1RWX1NjcmVlbicsIC0xMS4yLCAxLjE4LCAtMi4wLCAwLjEyLCAwLjgyLCAxLjUsIHR2TWF0KTtcblxuICAgIC8vIEZpcmVwbGFjZSAmIE1hbnRsZSBvbiBOb3J0aCB3YWxsIGF0ICgtNi4wLCAwLCAtOC4zKVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdGaXJlcGxhY2VfSGVhcnRoJywgLTYuMCwgMC4xOCwgLTguMCwgMi44LCAwLjM2LCAxLjEsIHN0b25lTWF0LCB7IGNsaW1iYWJsZTogdHJ1ZSB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRmlyZXBsYWNlX0JvZHknLCAtNi4wLCAxLjg1LCAtOC41LCAyLjIsIDMuNywgMC44LCBzdG9uZU1hdCwgeyBsb3NCbG9jazogdHJ1ZSB9KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnRmlyZXBsYWNlX0VtYmVycycsIC02LjAsIDAuNTYsIC04LjEyLCAwLjksIDAuMzUsIDAuMjUsIGVtYmVyTWF0KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRmlyZXBsYWNlX01hbnRsZScsIC02LjAsIDEuMzIsIC04LjAyLCAyLjUsIDAuMTIsIDAuNzIsIHdvb2REYXJrLCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICByZXN0cmljdGVkOiB0cnVlLFxuICAgIH0pO1xuICAgIC8vIEZvb3RzdG9vbCBPdHRvbWFuIHN0ZXBwaW5nIHN0b25lIG5lYXIgZmlyZXBsYWNlXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ090dG9tYW4nLCAtNC4xLCAwLjI3LCAtNy4yLCAwLjg1LCAwLjU0LCAwLjg1LCBjdXNoaW9uTWF0LCB7IGNsaW1iYWJsZTogdHJ1ZSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRLaXRjaGVuQW5kRGluaW5nKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50ZXJXb29kID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZTNiODg4LCByb3VnaG5lc3M6IDAuNTggfSk7XG4gICAgY29uc3QgY2FiaW5ldE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDVjOGI3OCwgcm91Z2huZXNzOiAwLjcyIH0pO1xuICAgIGNvbnN0IGZyaWRnZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGYyZWRlNCwgcm91Z2huZXNzOiAwLjM1IH0pO1xuICAgIGNvbnN0IGRpbmluZ1dvb2QgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhhNjZiNDEsIHJvdWdobmVzczogMC42MiB9KTtcbiAgICBjb25zdCBjaGFpck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGQ5N2Q0OCwgcm91Z2huZXNzOiAwLjcgfSk7XG5cbiAgICAvLyBEaW5pbmcgVGFibGUgYXQgKDQuNSwgMCwgLTMuNSkgd2l0aCBnZW5lcm91cyBjbGVhcmFuY2UgdW5kZXJuZWF0aFxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdEaW5pbmdUYWJsZV9Ub3AnLCA0LjUsIDAuODUsIC0zLjUsIDIuNCwgMC4xMCwgMS41LCBkaW5pbmdXb29kLCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICByZXN0cmljdGVkOiB0cnVlLFxuICAgICAgaGlkZUNsZWFyYW5jZVk6IDAuNzgsXG4gICAgfSk7XG4gICAgZm9yIChjb25zdCBseCBvZiBbMy40MiwgNS41OF0pIHtcbiAgICAgIGZvciAoY29uc3QgbHogb2YgWy00LjE1LCAtMi44NV0pIHtcbiAgICAgICAgdGhpcy5hZGRTdGF0aWNCb3goYERpbmluZ0xlZ18ke2x4fV8ke2x6fWAsIGx4LCAwLjQwLCBseiwgMC4xMCwgMC44MCwgMC4xMCwgZGluaW5nV29vZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMyBEaW5pbmcgQ2hhaXJzIChzdGVwcGluZyBzdG9uZXMgdG8gRGluaW5nIFRhYmxlICYgV2luZG93IFNpbGwhKVxuICAgIGNvbnN0IGNoYWlyUG9zOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICAgIFszLjEsIC0zLjVdLFxuICAgICAgWzQuNSwgLTIuMzVdLFxuICAgICAgWzQuNSwgLTQuNjVdLFxuICAgIF07XG4gICAgY2hhaXJQb3MuZm9yRWFjaCgoW2N4LCBjel0sIGkpID0+IHtcbiAgICAgIHRoaXMuYWRkU3RhdGljQm94KGBEaW5pbmdDaGFpcl8ke2l9YCwgY3gsIDAuNDYsIGN6LCAwLjYyLCAwLjEwLCAwLjYyLCBjaGFpck1hdCwge1xuICAgICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICAgIGhpZGVDbGVhcmFuY2VZOiAwLjQwLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmFkZFN0YXRpY0JveChgRGluaW5nQ2hhaXJMZWdzXyR7aX1gLCBjeCwgMC4yMSwgY3osIDAuNDgsIDAuNDIsIDAuNDgsIGRpbmluZ1dvb2QpO1xuICAgIH0pO1xuXG4gICAgLy8gQmF5IFdpbmRvdyBTaWxsIFBsYXRmb3JtIChTZWNyZXQgU3BvdCAjMykgYXQgKDQuNSwgMS4zMiwgLTguMzUpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0JheVdpbmRvd19CZW5jaCcsIDQuNSwgMC42MiwgLTYuNCwgMS40LCAwLjEyLCAwLjgsIGNoYWlyTWF0LCB7IGNsaW1iYWJsZTogdHJ1ZSB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnQmF5V2luZG93X1NpbGwnLCA0LjUsIDEuMjgsIC04LjQ1LCAzLjIsIDAuMTIsIDAuOTUsIGNvdW50ZXJXb29kLCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICByZXN0cmljdGVkOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgLy8gS2l0Y2hlbiBDb3VudGVydG9wcyBhbG9uZyBFYXN0IHdhbGwgeCA9IDExLjAsIHogXHUyMjA4IFstNS44LCAwLjJdXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0tpdGNoZW5fQ2FiaW5ldCcsIDExLjE1LCAwLjQ4LCAtMi44LCAxLjUsIDAuOTYsIDYuMCwgY2FiaW5ldE1hdCwgeyBsb3NCbG9jazogdHJ1ZSB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnS2l0Y2hlbl9Db3VudGVyVG9wJywgMTEuMDUsIDEuMDAsIC0yLjgsIDEuNywgMC4xMCwgNi4xLCBjb3VudGVyV29vZCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICB9KTtcbiAgICAvLyBLaXRjaGVuIFN0ZXAgU3Rvb2xcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnS2l0Y2hlbl9TdG9vbCcsIDkuNjUsIDAuMjcsIC0yLjIsIDAuNzIsIDAuNTQsIDAuNzIsIGNoYWlyTWF0LCB7IGNsaW1iYWJsZTogdHJ1ZSB9KTtcblxuICAgIC8vIFNwaWNlL01pY3Jvd2F2ZSBTaGVsZiBicmlkZ2luZyBDb3VudGVyICgxLjA1KSAtPiBGcmlkZ2UgVG9wICgyLjM1KVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdLaXRjaGVuX1NwaWNlU2hlbGYnLCAxMS4xNSwgMS42MiwgLTUuMiwgMS4zNSwgMC4xMiwgMS4xNSwgY291bnRlcldvb2QsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIHJlc3RyaWN0ZWQ6IHRydWUsXG4gICAgfSk7XG5cbiAgICAvLyBSZWZyaWdlcmF0b3IgYXQgKDExLjEsIDAsIC03LjIpIGhlaWdodCAyLjMyXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0ZyaWRnZScsIDExLjEsIDEuMTYsIC03LjIsIDEuNDUsIDIuMzIsIDEuNDUsIGZyaWRnZU1hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgICAgY2FtQmxvY2s6IHRydWUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkSGFsbHdheUFuZFN0dWR5KCk6IHZvaWQge1xuICAgIGNvbnN0IHdvb2RNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhiMTc3NDgsIHJvdWdobmVzczogMC42NiB9KTtcbiAgICBjb25zdCBkZXNrTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4OGQ1ODM3LCByb3VnaG5lc3M6IDAuNjQgfSk7XG4gICAgY29uc3QgYm94TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZDlhODcwLCByb3VnaG5lc3M6IDAuODggfSk7XG4gICAgY29uc3QgdGFwZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGY0ZGNhOCwgcm91Z2huZXNzOiAwLjYgfSk7XG4gICAgY29uc3QgYmVuY2hNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHg3Mzk4OGIsIHJvdWdobmVzczogMC43OCB9KTtcblxuICAgIC8vIEhhbGx3YXkgU2hvZSBCZW5jaCBhdCAoMy4yLCAwLCA4LjEpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1Nob2VCZW5jaF9Ub3AnLCAzLjIsIDAuNDgsIDguMSwgMi4xLCAwLjEwLCAwLjc1LCBiZW5jaE1hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgaGlkZUNsZWFyYW5jZVk6IDAuNDAsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1Nob2VCZW5jaF9MZWdMJywgMi4yNSwgMC4yMiwgOC4xLCAwLjEyLCAwLjQ0LCAwLjY1LCB3b29kTWF0KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU2hvZUJlbmNoX0xlZ1InLCA0LjE1LCAwLjIyLCA4LjEsIDAuMTIsIDAuNDQsIDAuNjUsIHdvb2RNYXQpO1xuXG4gICAgLy8gU3R1ZHkgRGVzayBhdCAoOS44LCAwLCA3LjIpIHdpdGggaGlkaW5nIHNwYWNlIHVuZGVybmVhdGhcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU3R1ZHlEZXNrX1RvcCcsIDkuOCwgMC44NCwgNy4yLCAyLjIsIDAuMTAsIDEuMiwgZGVza01hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICAgIGhpZGVDbGVhcmFuY2VZOiAwLjc2LFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTdHVkeURlc2tfTGVnTCcsIDguODIsIDAuNDAsIDcuMiwgMC4xMiwgMC44MCwgMS4wNSwgd29vZE1hdCk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1N0dWR5RGVza19MZWdSJywgMTAuNzgsIDAuNDAsIDcuMiwgMC4xMiwgMC44MCwgMS4wNSwgd29vZE1hdCk7XG5cbiAgICAvLyBTdHVkeSBDaGFpciAoc2NyYXRjaGFibGUgJiBjbGltYmFibGUhKVxuICAgIGNvbnN0IHN0dWR5Q2hhaXIgPSB0aGlzLmFkZFN0YXRpY0JveCgnU3R1ZHlDaGFpcicsIDkuNiwgMC40OCwgNS45LCAwLjcyLCAwLjEyLCAwLjcyLCBiZW5jaE1hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTdHVkeUNoYWlyQmFzZScsIDkuNiwgMC4yMiwgNS45LCAwLjMsIDAuNDQsIDAuMywgZGVza01hdCk7XG4gICAgdGhpcy5zY3JhdGNoVGFyZ2V0cy5wdXNoKHtcbiAgICAgIGlkOiAnc2NyYXRjaF9zdHVkeV9jaGFpcicsXG4gICAgICBsYWJlbDogJ1N0dWR5IENoYWlyJyxcbiAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMyg5LjYsIDAuNTYsIDUuOSksXG4gICAgICByYWRpdXM6IDEuMCxcbiAgICAgIHBvaW50czogMzUsXG4gICAgICBjb29sZG93bjogMCxcbiAgICAgIG1lc2g6IHN0dWR5Q2hhaXIsXG4gICAgfSk7XG5cbiAgICAvLyBDYXJkYm9hcmQgQm94IEZvcnQgaW4gTm9vayAoeCB+IDEwLjQsIHogfiAyLjYpIC0+IFNlY3JldCBTcG90ICM0IVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdCb3hfTG93JywgOS41LCAwLjMyLCAzLjYsIDEuMSwgMC42NCwgMS4xLCBib3hNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdCb3hfTG93X1RhcGUnLCA5LjUsIDAuNjUsIDMuNiwgMS4xLCAwLjAxLCAwLjE0LCB0YXBlTWF0KTtcblxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdCb3hfTWlkJywgMTAuNiwgMC42MiwgMy41LCAxLjE1LCAxLjI0LCAxLjE1LCBib3hNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgY29uc3QgdG9wRm9ydCA9IHRoaXMuYWRkU3RhdGljQm94KCdCb3hfRm9ydF9Ub3AnLCAxMC42LCAwLjkyLCAyLjIsIDEuMzUsIDEuODQsIDEuMzUsIGJveE1hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5zY3JhdGNoVGFyZ2V0cy5wdXNoKHtcbiAgICAgIGlkOiAnc2NyYXRjaF9ib3hfZm9ydCcsXG4gICAgICBsYWJlbDogJ0NhcmRib2FyZCBCb3gnLFxuICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKDkuNSwgMC42NiwgMy42KSxcbiAgICAgIHJhZGl1czogMS4xLFxuICAgICAgcG9pbnRzOiAzNSxcbiAgICAgIGNvb2xkb3duOiAwLFxuICAgICAgbWVzaDogdG9wRm9ydCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTZWNyZXRTcG90cygpOiB2b2lkIHtcbiAgICBjb25zdCBkZWZzOiBBcnJheTxPbWl0PFNlY3JldFNwb3REZWYsICdmb3VuZCcgfCAnbWFya2VyR3JvdXAnPj4gPSBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VjcmV0X2Jvb2tzaGVsZicsXG4gICAgICAgIG5hbWU6ICdTdW5ueSBCb29rc2hlbGYgUGVyY2gnLFxuICAgICAgICByb29tOiAnTGl2aW5nIFJvb20nLFxuICAgICAgICBoaW50OiAnQ2xpbWIgU29mYSBcdTIxOTIgU2lkZSBUYWJsZSBcdTIxOTIgQm9va3NoZWxmIHNoZWx2ZXMnLFxuICAgICAgICBwb3NpdGlvbjogbmV3IFRIUkVFLlZlY3RvcjMoLTEwLjc1LCAyLjkyLCA0LjgpLFxuICAgICAgICByYWRpdXM6IDAuOTUsXG4gICAgICAgIHBvaW50czogMTUwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZWNyZXRfZnJpZGdlJyxcbiAgICAgICAgbmFtZTogJ1RvcC1vZi1GcmlkZ2UgVHJlYXQgU3Rhc2gnLFxuICAgICAgICByb29tOiAnS2l0Y2hlbicsXG4gICAgICAgIGhpbnQ6ICdIb3AgU3Rvb2wgXHUyMTkyIENvdW50ZXIgXHUyMTkyIFNwaWNlIFNoZWxmIFx1MjE5MiBGcmlkZ2UgVG9wJyxcbiAgICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKDExLjEsIDIuMzgsIC03LjIpLFxuICAgICAgICByYWRpdXM6IDAuOTUsXG4gICAgICAgIHBvaW50czogMTc1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZWNyZXRfd2luZG93JyxcbiAgICAgICAgbmFtZTogJ0dhcmRlbiBCYXkgV2luZG93IFNpbGwnLFxuICAgICAgICByb29tOiAnRGluaW5nIEFyZWEnLFxuICAgICAgICBoaW50OiAnSnVtcCBEaW5pbmcgQ2hhaXIgXHUyMTkyIFdpbmRvdyBCZW5jaCBcdTIxOTIgU3VubnkgU2lsbCcsXG4gICAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMyg0LjUsIDEuMzgsIC04LjQ1KSxcbiAgICAgICAgcmFkaXVzOiAxLjAsXG4gICAgICAgIHBvaW50czogMTQwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZWNyZXRfYm94Zm9ydCcsXG4gICAgICAgIG5hbWU6ICdDYXJkYm9hcmQgQm94IEZvcnQnLFxuICAgICAgICByb29tOiAnSGFsbHdheSBOb29rJyxcbiAgICAgICAgaGludDogJ1NjYWxlIHRoZSBzdGFja2VkIG1vdmluZyBib3hlcyBuZWFyIHRoZSBTdHVkeScsXG4gICAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygxMC42LCAxLjg4LCAyLjIpLFxuICAgICAgICByYWRpdXM6IDAuOTUsXG4gICAgICAgIHBvaW50czogMTUwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZWNyZXRfbWFudGxlJyxcbiAgICAgICAgbmFtZTogJ0ZpcmVwbGFjZSBNYW50bGUgVHJvcGh5IExlZGdlJyxcbiAgICAgICAgcm9vbTogJ0xpdmluZyBSb29tJyxcbiAgICAgICAgaGludDogJ0hvcCBPdHRvbWFuIFx1MjE5MiBGaXJlcGxhY2UgTWFudGxlJyxcbiAgICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKC02LjAsIDEuNDAsIC04LjAyKSxcbiAgICAgICAgcmFkaXVzOiAwLjk1LFxuICAgICAgICBwb2ludHM6IDE0MCxcbiAgICAgIH0sXG4gICAgXTtcblxuICAgIGNvbnN0IHN0YXJNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZkNzRkLFxuICAgICAgZW1pc3NpdmU6IDB4ZmZhYTFkLFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuNzUsXG4gICAgICByb3VnaG5lc3M6IDAuMjUsXG4gICAgfSk7XG4gICAgY29uc3QgYmVhbU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmVhYTAsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMTYsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgfSk7XG5cbiAgICB0aGlzLnNlY3JldFNwb3RzID0gZGVmcy5tYXAoKGQpID0+IHtcbiAgICAgIGNvbnN0IG1hcmtlckdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgICBtYXJrZXJHcm91cC5wb3NpdGlvbi5jb3B5KGQucG9zaXRpb24pO1xuXG4gICAgICBjb25zdCBzdGFyID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjE4LCAwKSwgc3Rhck1hdCk7XG4gICAgICBzdGFyLnBvc2l0aW9uLnkgPSAwLjQyO1xuICAgICAgbWFya2VyR3JvdXAuYWRkKHN0YXIpO1xuXG4gICAgICBjb25zdCBiZWFtID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4zMiwgMC41MiwgMS4yLCAxMiwgMSwgdHJ1ZSksIGJlYW1NYXQpO1xuICAgICAgYmVhbS5wb3NpdGlvbi55ID0gMC42O1xuICAgICAgbWFya2VyR3JvdXAuYWRkKGJlYW0pO1xuICAgICAgdGhpcy5zdW5iZWFtTWVzaGVzLnB1c2goYmVhbSk7XG5cbiAgICAgIHRoaXMuZ3JvdXAuYWRkKG1hcmtlckdyb3VwKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIC4uLmQsXG4gICAgICAgIGZvdW5kOiBmYWxzZSxcbiAgICAgICAgbWFya2VyR3JvdXAsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blByb3BzKCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYWNlbWVudHM6IEFycmF5PHsga2luZDogUHJvcEtpbmQ7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB6OiBudW1iZXI7IGNvbG9yPzogbnVtYmVyIH0+ID0gW1xuICAgICAgLy8gTGl2aW5nIHJvb20gQ29mZmVlIFRhYmxlXG4gICAgICB7IGtpbmQ6ICd2YXNlJywgeDogLTUuOTUsIHk6IDAuNTYsIHo6IDIuMDggfSxcbiAgICAgIHsga2luZDogJ211ZycsIHg6IC02Ljc1LCB5OiAwLjU2LCB6OiAxLjgyIH0sXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAtNS4zMiwgeTogMC41NiwgejogMi4yOCB9LFxuICAgICAgeyBraW5kOiAnYm9vaycsIHg6IC02LjU1LCB5OiAwLjU2LCB6OiAyLjQyLCBjb2xvcjogMHhkOTU5NGMgfSxcbiAgICAgIHsga2luZDogJ3lhcm4nLCB4OiAtNC44LCB5OiAwLjE0LCB6OiAxLjEsIGNvbG9yOiAweGU2NGQ2ZCB9LFxuXG4gICAgICAvLyBMaXZpbmcgcm9vbSBTaWRlIFRhYmxlICYgQm9va3NoZWxmXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAtOC4xMiwgeTogMC43OCwgejogNC44MiB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogLTguNjIsIHk6IDAuNzgsIHo6IDUuMzIgfSxcbiAgICAgIHsga2luZDogJ3Zhc2UnLCB4OiAtMTAuNDUsIHk6IDEuMTgsIHo6IDUuNSB9LFxuICAgICAgeyBraW5kOiAnYm9vaycsIHg6IC0xMC41NSwgeTogMS4xOCwgejogNC45LCBjb2xvcjogMHgzYjhlYTUgfSxcbiAgICAgIHsga2luZDogJ2Jvb2snLCB4OiAtMTAuNTUsIHk6IDEuOTgsIHo6IDQuNSwgY29sb3I6IDB4ZjRhMjYxIH0sXG4gICAgICB7IGtpbmQ6ICd0cmVhdF9qYXInLCB4OiAtMTAuNDUsIHk6IDEuOTgsIHo6IDMuOSB9LFxuXG4gICAgICAvLyBUViBDb25zb2xlICYgRmlyZXBsYWNlIE1hbnRsZVxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogLTEwLjksIHk6IDAuNzMsIHo6IC0wLjk1IH0sXG4gICAgICB7IGtpbmQ6ICd2YXNlJywgeDogLTEwLjksIHk6IDAuNzMsIHo6IC0zLjA1IH0sXG4gICAgICB7IGtpbmQ6ICd5YXJuJywgeDogLTguOCwgeTogMC4xNCwgejogLTEuOCwgY29sb3I6IDB4NTJiNzg4IH0sXG4gICAgICB7IGtpbmQ6ICd2YXNlJywgeDogLTYuNywgeTogMS4zOSwgejogLTguMCB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogLTUuMywgeTogMS4zOSwgejogLTguMCB9LFxuXG4gICAgICAvLyBLaXRjaGVuIERpbmluZyBUYWJsZSAmIFdpbmRvdyBTaWxsXG4gICAgICB7IGtpbmQ6ICd2YXNlJywgeDogNC41LCB5OiAwLjkxLCB6OiAtMy41IH0sXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAzLjg1LCB5OiAwLjkxLCB6OiAtMy4xNSB9LFxuICAgICAgeyBraW5kOiAnbXVnJywgeDogNS4xLCB5OiAwLjkxLCB6OiAtMy44NSB9LFxuICAgICAgeyBraW5kOiAnY2VyZWFsJywgeDogNC45NSwgeTogMC45MSwgejogLTMuMSwgY29sb3I6IDB4ZjZiOTNiIH0sXG4gICAgICB7IGtpbmQ6ICdib3dsJywgeDogMy45NSwgeTogMC45MSwgejogLTMuODUsIGNvbG9yOiAweDcwYzFiMyB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogMy41LCB5OiAxLjM1LCB6OiAtOC40NSB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogNS41LCB5OiAxLjM1LCB6OiAtOC40NSB9LFxuXG4gICAgICAvLyBLaXRjaGVuIENvdW50ZXIgJiBGcmlkZ2UgVG9wXG4gICAgICB7IGtpbmQ6ICd0cmVhdF9qYXInLCB4OiAxMC45LCB5OiAxLjA2LCB6OiAtMS4yIH0sXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAxMC44NSwgeTogMS4wNiwgejogLTIuMSB9LFxuICAgICAgeyBraW5kOiAnYm93bCcsIHg6IDEwLjk1LCB5OiAxLjA2LCB6OiAtMy4wLCBjb2xvcjogMHhlNzZmNTEgfSxcbiAgICAgIHsga2luZDogJ2NlcmVhbCcsIHg6IDExLjAsIHk6IDEuMDYsIHo6IC00LjEsIGNvbG9yOiAweDU0YTBmZiB9LFxuICAgICAgeyBraW5kOiAndHJlYXRfamFyJywgeDogMTEuMCwgeTogMS42OSwgejogLTUuMiB9LFxuICAgICAgeyBraW5kOiAndHJlYXRfamFyJywgeDogMTEuMSwgeTogMi4zMywgejogLTcuMiB9LFxuXG4gICAgICAvLyBIYWxsd2F5ICYgU3R1ZHlcbiAgICAgIHsga2luZDogJ3NsaXBwZXInLCB4OiAyLjcsIHk6IDAuMDgsIHo6IDcuNCwgY29sb3I6IDB4NmM4ZWFkIH0sXG4gICAgICB7IGtpbmQ6ICdzbGlwcGVyJywgeDogMy4zLCB5OiAwLjA4LCB6OiA3LjM1LCBjb2xvcjogMHg2YzhlYWQgfSxcbiAgICAgIHsga2luZDogJ211ZycsIHg6IDkuMiwgeTogMC45MCwgejogNy4xIH0sXG4gICAgICB7IGtpbmQ6ICdib29rJywgeDogMTAuMiwgeTogMC45MCwgejogNy4zLCBjb2xvcjogMHg5YjVkZTUgfSxcbiAgICAgIHsga2luZDogJ3BsYW50X3BvdCcsIHg6IDEwLjUsIHk6IDAuOTAsIHo6IDYuOTUgfSxcbiAgICAgIHsga2luZDogJ3lhcm4nLCB4OiAxMC42LCB5OiAxLjk4LCB6OiAyLjIsIGNvbG9yOiAweGZmYjcwMyB9LFxuICAgIF07XG5cbiAgICBwbGFjZW1lbnRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgdGhpcy5jcmVhdGVQcm9wKGlkeCwgcC5raW5kLCBwLngsIHAueSwgcC56LCBwLmNvbG9yKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUHJvcChcbiAgICBpbmRleDogbnVtYmVyLFxuICAgIGtpbmQ6IFByb3BLaW5kLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgejogbnVtYmVyLFxuICAgIGNvbG9ySGV4PzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGxldCBtZXNoOiBUSFJFRS5PYmplY3QzRDtcbiAgICBsZXQgaGFsZkV4dGVudHMgPSBuZXcgVEhSRUUuVmVjdG9yMygwLjEyLCAwLjE0LCAwLjEyKTtcbiAgICBsZXQgZnJhZ2lsZSA9IGZhbHNlO1xuICAgIGxldCBkcmFnZ2FibGUgPSBmYWxzZTtcbiAgICBsZXQgcG9pbnRzID0gMzA7XG4gICAgbGV0IHNoYXJkQ29sb3IgPSBjb2xvckhleCA/PyAweDRjYTNiZDtcbiAgICBsZXQgaXNTcGhlcmUgPSBmYWxzZTtcbiAgICBsZXQgc3BoZXJlUmFkaXVzID0gMC4xNDtcblxuICAgIGlmIChraW5kID09PSAndmFzZScgfHwga2luZCA9PT0gJ3RyZWF0X2phcicgfHwga2luZCA9PT0gJ3BsYW50X3BvdCcgfHwga2luZCA9PT0gJ211ZycpIHtcbiAgICAgIGNvbnN0IHRwbCA9IHRoaXMubW9kZWxUZW1wbGF0ZXMuZ2V0KGtpbmQpO1xuICAgICAgbWVzaCA9IHRwbCA/IHRwbC5jbG9uZSgpIDogbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4xLCAwLjEsIDAuMjUsIDgpKTtcbiAgICAgIGZyYWdpbGUgPSB0cnVlO1xuICAgICAgaWYgKGtpbmQgPT09ICd2YXNlJykge1xuICAgICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xMywgMC4yMSwgMC4xMyk7XG4gICAgICAgIHBvaW50cyA9IDc1O1xuICAgICAgICBzaGFyZENvbG9yID0gMHg0MzllYjg7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICd0cmVhdF9qYXInKSB7XG4gICAgICAgIGhhbGZFeHRlbnRzLnNldCgwLjEzLCAwLjE4LCAwLjEzKTtcbiAgICAgICAgcG9pbnRzID0gODU7XG4gICAgICAgIHNoYXJkQ29sb3IgPSAweGE3ZTNlYjtcbiAgICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3BsYW50X3BvdCcpIHtcbiAgICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMTUsIDAuMjIsIDAuMTUpO1xuICAgICAgICBwb2ludHMgPSA2NTtcbiAgICAgICAgc2hhcmRDb2xvciA9IDB4Yzk2YjQ1O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMDgsIDAuMDgsIDAuMDgpO1xuICAgICAgICBwb2ludHMgPSA1MDtcbiAgICAgICAgc2hhcmRDb2xvciA9IDB4ZjdjYzQzO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3lhcm4nKSB7XG4gICAgICBpc1NwaGVyZSA9IHRydWU7XG4gICAgICBzcGhlcmVSYWRpdXMgPSAwLjE0O1xuICAgICAgZHJhZ2dhYmxlID0gdHJ1ZTtcbiAgICAgIHBvaW50cyA9IDI1O1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IGNvbG9ySGV4ID8/IDB4ZTY0ZDZkLCByb3VnaG5lc3M6IDAuOSB9KTtcbiAgICAgIG1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeShzcGhlcmVSYWRpdXMsIDEpLCBtYXQpO1xuICAgICAgbWVzaC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIG1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnYm9vaycpIHtcbiAgICAgIGhhbGZFeHRlbnRzLnNldCgwLjE2LCAwLjA0LCAwLjEyKTtcbiAgICAgIHBvaW50cyA9IDMwO1xuICAgICAgY29uc3QgZyA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgY29uc3QgY292ZXIgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMzIsIDAuMDgsIDAuMjQpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogY29sb3JIZXggPz8gMHhkOTU5NGMsIHJvdWdobmVzczogMC43MiB9KVxuICAgICAgKTtcbiAgICAgIGNvdmVyLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgY292ZXIucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBnLmFkZChjb3Zlcik7XG4gICAgICBtZXNoID0gZztcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdjZXJlYWwnKSB7XG4gICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xMSwgMC4xNiwgMC4wNik7XG4gICAgICBwb2ludHMgPSAzNTtcbiAgICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC4yMiwgMC4zMiwgMC4xMiksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiBjb2xvckhleCA/PyAweGY2YjkzYiwgcm91Z2huZXNzOiAwLjcgfSlcbiAgICAgICk7XG4gICAgICBib3guY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBib3gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBtZXNoID0gYm94O1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ2Jvd2wnKSB7XG4gICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xNCwgMC4wNywgMC4xNCk7XG4gICAgICBmcmFnaWxlID0gdHJ1ZTtcbiAgICAgIHBvaW50cyA9IDQ1O1xuICAgICAgc2hhcmRDb2xvciA9IGNvbG9ySGV4ID8/IDB4NzBjMWIzO1xuICAgICAgY29uc3QgYm93bCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjE1LCAwLjA5LCAwLjEzLCAxMiksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiBzaGFyZENvbG9yLCByb3VnaG5lc3M6IDAuMzUgfSlcbiAgICAgICk7XG4gICAgICBib3dsLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgYm93bC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIG1lc2ggPSBib3dsO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTbGlwcGVyXG4gICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xNCwgMC4wNiwgMC4wOSk7XG4gICAgICBkcmFnZ2FibGUgPSB0cnVlO1xuICAgICAgcG9pbnRzID0gMjU7XG4gICAgICBjb25zdCBzbGlwID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjI4LCAwLjExLCAwLjE3KSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IGNvbG9ySGV4ID8/IDB4NmM4ZWFkLCByb3VnaG5lc3M6IDAuODggfSlcbiAgICAgICk7XG4gICAgICBzbGlwLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgc2xpcC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIG1lc2ggPSBzbGlwO1xuICAgIH1cblxuICAgIGNvbnN0IHNwYXduWSA9IHkgKyAoaXNTcGhlcmUgPyBzcGhlcmVSYWRpdXMgOiBoYWxmRXh0ZW50cy55KSArIDAuMDE7XG4gICAgLy8gT2Zmc2V0IGNoaWxkIEdMQiBkb3duIGJ5IGhhbGZFeHRlbnRzLnkgc28gbWVzaCBjZW50ZXIgYWxpZ25zIHdpdGggcmlnaWQgYm9keSBjZW50ZXJcbiAgICBpZiAoa2luZCA9PT0gJ3Zhc2UnIHx8IGtpbmQgPT09ICd0cmVhdF9qYXInIHx8IGtpbmQgPT09ICdwbGFudF9wb3QnIHx8IGtpbmQgPT09ICdtdWcnKSB7XG4gICAgICBjb25zdCB3cmFwcGVyID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnkgPSAtaGFsZkV4dGVudHMueTtcbiAgICAgIHdyYXBwZXIuYWRkKG1lc2gpO1xuICAgICAgbWVzaCA9IHdyYXBwZXI7XG4gICAgfVxuXG4gICAgbWVzaC5wb3NpdGlvbi5zZXQoeCwgc3Bhd25ZLCB6KTtcbiAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcblxuICAgIGNvbnN0IHJiRGVzYyA9IFJBUElFUi5SaWdpZEJvZHlEZXNjLmR5bmFtaWMoKVxuICAgICAgLnNldFRyYW5zbGF0aW9uKHgsIHNwYXduWSwgeilcbiAgICAgIC5zZXRMaW5lYXJEYW1waW5nKDAuMzUpXG4gICAgICAuc2V0QW5ndWxhckRhbXBpbmcoMC40NSk7XG4gICAgY29uc3QgYm9keSA9IHRoaXMud29ybGQuY3JlYXRlUmlnaWRCb2R5KHJiRGVzYyk7XG4gICAgY29uc3QgY29sRGVzYyA9IGlzU3BoZXJlXG4gICAgICA/IFJBUElFUi5Db2xsaWRlckRlc2MuYmFsbChzcGhlcmVSYWRpdXMpLnNldFJlc3RpdHV0aW9uKDAuNTUpLnNldERlbnNpdHkoMC44KVxuICAgICAgOiBSQVBJRVIuQ29sbGlkZXJEZXNjLmN1Ym9pZChoYWxmRXh0ZW50cy54LCBoYWxmRXh0ZW50cy55LCBoYWxmRXh0ZW50cy56KVxuICAgICAgICAgIC5zZXRSZXN0aXR1dGlvbigwLjI1KVxuICAgICAgICAgIC5zZXREZW5zaXR5KDEuMSk7XG4gICAgY29sRGVzYy5zZXRDb2xsaXNpb25Hcm91cHMoMHgwMDA0MDAwNSk7IC8vIGdyb3VwIDQsIGNvbGxpZGVzIHdpdGggd29ybGQgKDEpIGFuZCBwcm9wcyAoNCksIE5PVCBwbGF5ZXIgY2Fwc3VsZSAoMilcbiAgICBjb25zdCBjb2xsaWRlciA9IHRoaXMud29ybGQuY3JlYXRlQ29sbGlkZXIoY29sRGVzYywgYm9keSk7XG5cbiAgICB0aGlzLnByb3BzLnB1c2goe1xuICAgICAgaWQ6IGBwcm9wXyR7a2luZH1fJHtpbmRleH1gLFxuICAgICAga2luZCxcbiAgICAgIG1lc2gsXG4gICAgICBib2R5LFxuICAgICAgY29sbGlkZXIsXG4gICAgICBmcmFnaWxlLFxuICAgICAgZHJhZ2dhYmxlLFxuICAgICAgcG9pbnRzLFxuICAgICAgYnJva2VuOiBmYWxzZSxcbiAgICAgIGtub2NrZWQ6IGZhbHNlLFxuICAgICAgc3Bhd25Qb3M6IG5ldyBUSFJFRS5WZWN0b3IzKHgsIHNwYXduWSwgeiksXG4gICAgICBzcGF3blF1YXQ6IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCksXG4gICAgICBzZXR0bGVUaW1lcjogMC44LFxuICAgICAgbGFzdEhpdFRpbWU6IDAsXG4gICAgICBzaGFyZENvbG9yLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHJlc2V0QWxsUHJvcHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHJvcHMpIHtcbiAgICAgIHAuYnJva2VuID0gZmFsc2U7XG4gICAgICBwLmtub2NrZWQgPSBmYWxzZTtcbiAgICAgIHAuc2V0dGxlVGltZXIgPSAwLjg7XG4gICAgICBwLm1lc2gudmlzaWJsZSA9IHRydWU7XG4gICAgICBwLmNvbGxpZGVyLnNldEVuYWJsZWQodHJ1ZSk7XG4gICAgICBwLmJvZHkuc2V0RW5hYmxlZCh0cnVlKTtcbiAgICAgIHAuYm9keS5zZXRUcmFuc2xhdGlvbih7IHg6IHAuc3Bhd25Qb3MueCwgeTogcC5zcGF3blBvcy55LCB6OiBwLnNwYXduUG9zLnogfSwgdHJ1ZSk7XG4gICAgICBwLmJvZHkuc2V0Um90YXRpb24oeyB4OiAwLCB5OiAwLCB6OiAwLCB3OiAxIH0sIHRydWUpO1xuICAgICAgcC5ib2R5LnNldExpbnZlbCh7IHg6IDAsIHk6IDAsIHo6IDAgfSwgdHJ1ZSk7XG4gICAgICBwLmJvZHkuc2V0QW5ndmVsKHsgeDogMCwgeTogMCwgejogMCB9LCB0cnVlKTtcbiAgICAgIHAubWVzaC5wb3NpdGlvbi5jb3B5KHAuc3Bhd25Qb3MpO1xuICAgICAgcC5tZXNoLnF1YXRlcm5pb24uY29weShwLnNwYXduUXVhdCk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNjcmF0Y2hUYXJnZXRzKSB7XG4gICAgICBzLmNvb2xkb3duID0gMDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVmlzdWFscyh0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHNwb3Qgb2YgdGhpcy5zZWNyZXRTcG90cykge1xuICAgICAgaWYgKHNwb3QubWFya2VyR3JvdXApIHtcbiAgICAgICAgY29uc3Qgc3RhciA9IHNwb3QubWFya2VyR3JvdXAuY2hpbGRyZW5bMF07XG4gICAgICAgIGlmIChzdGFyKSB7XG4gICAgICAgICAgc3Rhci5yb3RhdGlvbi55ID0gdGltZSAqIDEuODtcbiAgICAgICAgICBzdGFyLnBvc2l0aW9uLnkgPSAwLjQyICsgTWF0aC5zaW4odGltZSAqIDIuNSkgKiAwLjA4O1xuICAgICAgICAgIHN0YXIudmlzaWJsZSA9ICFzcG90LmZvdW5kO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGJlYW0gPSBzcG90Lm1hcmtlckdyb3VwLmNoaWxkcmVuWzFdIGFzIFRIUkVFLk1lc2ggfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChiZWFtKSB7XG4gICAgICAgICAgY29uc3QgbWF0ID0gYmVhbS5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgICAgICAgICBtYXQub3BhY2l0eSA9IHNwb3QuZm91bmQgPyAwLjA1IDogMC4xNSArIE1hdGguc2luKHRpbWUgKiAyLjApICogMC4wNDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB0eXBlIHsgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEh1bWFuSW5mbywgSHVtYW5TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgSHVtYW5Db25maWcge1xuICBuYW1lOiBzdHJpbmc7XG4gIG1vZGVsVXJsOiBzdHJpbmc7XG4gIHdheXBvaW50czogVEhSRUUuVmVjdG9yM1tdO1xuICBzcGVlZDogbnVtYmVyO1xuICBmb3ZSYWQ6IG51bWJlcjtcbiAgdmlld0Rpc3Q6IG51bWJlcjtcbn1cblxuY2xhc3MgSHVtYW5BZ2VudCB7XG4gIHB1YmxpYyBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwdWJsaWMgc3RhdGU6IEh1bWFuU3RhdGUgPSAncGF0cm9sJztcbiAgcHVibGljIHN1c3BpY2lvbiA9IDA7IC8vIDAuLjFcbiAgcHVibGljIHBvc2l0aW9uID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHVibGljIHlhdyA9IDA7XG5cbiAgcHJpdmF0ZSBtb2RlbDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoaXBQaXZvdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoZWFkUGl2b3Q6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYXJtTDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhcm1SOiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxlZ0w6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVnUjogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGNvbmVNZXNoOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIGNvbmVNYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIHJpbmdNZXNoOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIGJhZGdlU3ByaXRlOiBUSFJFRS5TcHJpdGU7XG4gIHByaXZhdGUgYmFkZ2VDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGJhZGdlQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmFkZ2VUZXg6IFRIUkVFLkNhbnZhc1RleHR1cmU7XG5cbiAgcHJpdmF0ZSB3cEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBwYXVzZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBpbnZlc3RpZ2F0ZVRhcmdldDogVEhSRUUuVmVjdG9yMyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGludmVzdGlnYXRlVGltZXIgPSAwO1xuICBwcml2YXRlIGFsZXJ0TG9zZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSB3YWxrUGhhc2UgPSAwO1xuICBwcml2YXRlIGxhc3RCYWRnZVN0YXRlID0gJyc7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc2NlbmU6IFRIUkVFLlNjZW5lLFxuICAgIHB1YmxpYyBjZmc6IEh1bWFuQ29uZmlnLFxuICAgIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlclxuICApIHtcbiAgICB0aGlzLnBvc2l0aW9uLmNvcHkoY2ZnLndheXBvaW50c1swXSk7XG4gICAgdGhpcy5ncm91cC5wb3NpdGlvbi5jb3B5KHRoaXMucG9zaXRpb24pO1xuICAgIHRoaXMuZ3JvdXAubmFtZSA9IGBIdW1hbl8ke2NmZy5uYW1lfWA7XG4gICAgc2NlbmUuYWRkKHRoaXMuZ3JvdXApO1xuXG4gICAgLy8gR3JvdW5kIHZpc2lvbiBjb25lIHNlY3RvclxuICAgIGNvbnN0IHNlZ3MgPSAyMjtcbiAgICBjb25zdCBoYWxmRm92ID0gY2ZnLmZvdlJhZCAqIDAuNTtcbiAgICBjb25zdCBjb25lR2VvID0gbmV3IFRIUkVFLkNpcmNsZUdlb21ldHJ5KGNmZy52aWV3RGlzdCwgc2VncywgTWF0aC5QSSAqIDAuNSAtIGhhbGZGb3YsIGNmZy5mb3ZSYWQpO1xuICAgIGNvbmVHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHRoaXMuY29uZU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmN2RmOTQsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMTYsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgfSk7XG4gICAgdGhpcy5jb25lTWVzaCA9IG5ldyBUSFJFRS5NZXNoKGNvbmVHZW8sIHRoaXMuY29uZU1hdCk7XG4gICAgdGhpcy5jb25lTWVzaC5wb3NpdGlvbi55ID0gMC4wMjg7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5jb25lTWVzaCk7XG5cbiAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjQ1LCAwLjU2LCAyMCk7XG4gICAgcmluZ0dlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgdGhpcy5yaW5nTWVzaCA9IG5ldyBUSFJFRS5NZXNoKHJpbmdHZW8sIHRoaXMuY29uZU1hdCk7XG4gICAgdGhpcy5yaW5nTWVzaC5wb3NpdGlvbi55ID0gMC4wMztcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnJpbmdNZXNoKTtcblxuICAgIC8vIEZsb2F0aW5nIHN0YXR1cyBiYWRnZSAoPyAvICEpXG4gICAgdGhpcy5iYWRnZUNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIHRoaXMuYmFkZ2VDYW52YXMud2lkdGggPSAxMjg7XG4gICAgdGhpcy5iYWRnZUNhbnZhcy5oZWlnaHQgPSAxMjg7XG4gICAgdGhpcy5iYWRnZUN0eCA9IHRoaXMuYmFkZ2VDYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgdGhpcy5iYWRnZVRleCA9IG5ldyBUSFJFRS5DYW52YXNUZXh0dXJlKHRoaXMuYmFkZ2VDYW52YXMpO1xuICAgIHRoaXMuYmFkZ2VUZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMuYmFkZ2VTcHJpdGUgPSBuZXcgVEhSRUUuU3ByaXRlKFxuICAgICAgbmV3IFRIUkVFLlNwcml0ZU1hdGVyaWFsKHsgbWFwOiB0aGlzLmJhZGdlVGV4LCB0cmFuc3BhcmVudDogdHJ1ZSwgZGVwdGhUZXN0OiBmYWxzZSB9KVxuICAgICk7XG4gICAgdGhpcy5iYWRnZVNwcml0ZS5wb3NpdGlvbi5zZXQoMCwgMi4xNSwgMCk7XG4gICAgdGhpcy5iYWRnZVNwcml0ZS5zY2FsZS5zZXQoMC41NSwgMC41NSwgMC41NSk7XG4gICAgdGhpcy5iYWRnZVNwcml0ZS52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5iYWRnZVNwcml0ZSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBsb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICAgIGNvbnN0IGdsdGYgPSBhd2FpdCBsb2FkZXIubG9hZEFzeW5jKHRoaXMuY2ZnLm1vZGVsVXJsKTtcbiAgICBjb25zdCBtb2RlbCA9IGdsdGYuc2NlbmU7XG4gICAgY29uc3QgYm94ID0gbmV3IFRIUkVFLkJveDMoKS5zZXRGcm9tT2JqZWN0KG1vZGVsKTtcbiAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGJveC5taW4ueSkpIHtcbiAgICAgIG1vZGVsLnBvc2l0aW9uLnkgLT0gYm94Lm1pbi55O1xuICAgIH1cbiAgICBtb2RlbC50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5tb2RlbCA9IG1vZGVsO1xuICAgIHRoaXMuZ3JvdXAuYWRkKG1vZGVsKTtcblxuICAgIHRoaXMuaGlwUGl2b3QgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0hpcFBpdm90JykgPz8gbnVsbDtcbiAgICB0aGlzLmhlYWRQaXZvdCA9IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnSGVhZFBpdm90JykgPz8gbnVsbDtcbiAgICB0aGlzLmFybUwgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0FybUwnKSA/PyBudWxsO1xuICAgIHRoaXMuYXJtUiA9IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnQXJtUicpID8/IG51bGw7XG4gICAgdGhpcy5sZWdMID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdMZWdMJykgPz8gbnVsbDtcbiAgICB0aGlzLmxlZ1IgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0xlZ1InKSA/PyBudWxsO1xuICB9XG5cbiAgcHVibGljIGhlYXJOb2lzZShwb3M6IFRIUkVFLlZlY3RvcjMpOiB2b2lkIHtcbiAgICBjb25zdCBkID0gdGhpcy5wb3NpdGlvbi5kaXN0YW5jZVRvKHBvcyk7XG4gICAgaWYgKGQgPCA3LjUgJiYgdGhpcy5zdGF0ZSAhPT0gJ2FsZXJ0ZWQnKSB7XG4gICAgICB0aGlzLmludmVzdGlnYXRlVGFyZ2V0ID0gcG9zLmNsb25lKCk7XG4gICAgICB0aGlzLmludmVzdGlnYXRlVGltZXIgPSA0LjI7XG4gICAgICB0aGlzLnN0YXRlID0gJ2ludmVzdGlnYXRlJztcbiAgICAgIHRoaXMuc3VzcGljaW9uID0gTWF0aC5tYXgodGhpcy5zdXNwaWNpb24sIDAuNDUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNldCgpOiB2b2lkIHtcbiAgICB0aGlzLnBvc2l0aW9uLmNvcHkodGhpcy5jZmcud2F5cG9pbnRzWzBdKTtcbiAgICB0aGlzLmdyb3VwLnBvc2l0aW9uLmNvcHkodGhpcy5wb3NpdGlvbik7XG4gICAgdGhpcy53cEluZGV4ID0gMDtcbiAgICB0aGlzLnN0YXRlID0gJ3BhdHJvbCc7XG4gICAgdGhpcy5zdXNwaWNpb24gPSAwO1xuICAgIHRoaXMucGF1c2VUaW1lciA9IDAuNTtcbiAgICB0aGlzLmludmVzdGlnYXRlVGFyZ2V0ID0gbnVsbDtcbiAgICB0aGlzLmFsZXJ0TG9zZVRpbWVyID0gMDtcbiAgICB0aGlzLnVwZGF0ZVZpc3VhbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoXG4gICAgZHQ6IG51bWJlcixcbiAgICBraXR0ZW5Qb3M6IFRIUkVFLlZlY3RvcjMsXG4gICAga2l0dGVuSGlkZGVuOiBib29sZWFuLFxuICAgIGtpdHRlblNuZWFraW5nOiBib29sZWFuLFxuICAgIGtpdHRlbk9uUmVzdHJpY3RlZDogYm9vbGVhbixcbiAgICBraXR0ZW5JblNhZmVab25lOiBib29sZWFuLFxuICAgIGhhc0xpbmVPZlNpZ2h0OiAoZnJvbTogVEhSRUUuVmVjdG9yMywgdG86IFRIUkVFLlZlY3RvcjMpID0+IGJvb2xlYW5cbiAgKTogeyBjYXVnaHQ6IGJvb2xlYW47IGVzY2FwZWQ6IGJvb2xlYW4gfSB7XG4gICAgbGV0IGNhdWdodCA9IGZhbHNlO1xuICAgIGxldCBlc2NhcGVkID0gZmFsc2U7XG5cbiAgICBjb25zdCB0b0tpdHRlbiA9IG5ldyBUSFJFRS5WZWN0b3IzKCkuc3ViVmVjdG9ycyhraXR0ZW5Qb3MsIHRoaXMucG9zaXRpb24pO1xuICAgIHRvS2l0dGVuLnkgPSAwO1xuICAgIGNvbnN0IGRpc3QgPSB0b0tpdHRlbi5sZW5ndGgoKTtcblxuICAgIC8vIEVmZmVjdGl2ZSB2aXNpb24gZGlzdGFuY2Ugc2hyaW5rcyB3aGVuIHNuZWFraW5nXG4gICAgY29uc3QgZWZmZWN0aXZlUmFuZ2UgPSBraXR0ZW5TbmVha2luZyA/IHRoaXMuY2ZnLnZpZXdEaXN0ICogMC40NSA6IHRoaXMuY2ZnLnZpZXdEaXN0O1xuICAgIGxldCBjYW5TZWUgPSBmYWxzZTtcblxuICAgIGlmICgha2l0dGVuSGlkZGVuICYmICFraXR0ZW5JblNhZmVab25lICYmIGRpc3QgPCBlZmZlY3RpdmVSYW5nZSkge1xuICAgICAgY29uc3QgZndkID0gbmV3IFRIUkVFLlZlY3RvcjMoTWF0aC5zaW4odGhpcy55YXcpLCAwLCBNYXRoLmNvcyh0aGlzLnlhdykpO1xuICAgICAgY29uc3QgZGlyID0gZGlzdCA+IDAuMDAxID8gdG9LaXR0ZW4uY2xvbmUoKS5kaXZpZGVTY2FsYXIoZGlzdCkgOiBmd2Q7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGguYWNvcyhUSFJFRS5NYXRoVXRpbHMuY2xhbXAoZndkLmRvdChkaXIpLCAtMSwgMSkpO1xuICAgICAgY29uc3QgaW5Db25lID0gYW5nbGUgPD0gdGhpcy5jZmcuZm92UmFkICogMC41IHx8IGRpc3QgPCAoa2l0dGVuU25lYWtpbmcgPyAwLjg1IDogMS4zNSk7XG4gICAgICBpZiAoaW5Db25lKSB7XG4gICAgICAgIGNvbnN0IGV5ZUZyb20gPSBuZXcgVEhSRUUuVmVjdG9yMyh0aGlzLnBvc2l0aW9uLngsIDEuNSwgdGhpcy5wb3NpdGlvbi56KTtcbiAgICAgICAgY29uc3QgdGFyZ2V0VG8gPSBuZXcgVEhSRUUuVmVjdG9yMyhraXR0ZW5Qb3MueCwga2l0dGVuUG9zLnkgKyAwLjI1LCBraXR0ZW5Qb3Mueik7XG4gICAgICAgIGNhblNlZSA9IGhhc0xpbmVPZlNpZ2h0KGV5ZUZyb20sIHRhcmdldFRvKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2FuU2VlKSB7XG4gICAgICBjb25zdCByYXRlID0ga2l0dGVuT25SZXN0cmljdGVkID8gMS44NSA6IGtpdHRlblNuZWFraW5nID8gMC40MiA6IDAuNzI7XG4gICAgICB0aGlzLnN1c3BpY2lvbiA9IE1hdGgubWluKDEsIHRoaXMuc3VzcGljaW9uICsgcmF0ZSAqIGR0KTtcbiAgICAgIHRoaXMuYWxlcnRMb3NlVGltZXIgPSAzLjU7XG4gICAgICBpZiAodGhpcy5zdXNwaWNpb24gPj0gMSAmJiB0aGlzLnN0YXRlICE9PSAnYWxlcnRlZCcpIHtcbiAgICAgICAgdGhpcy5zdGF0ZSA9ICdhbGVydGVkJztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdodW1hbl9hbGVydCcsIDAuMDgsIDQwMCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3VzcGljaW9uID4gMC4zNSAmJiB0aGlzLnN0YXRlID09PSAncGF0cm9sJykge1xuICAgICAgICB0aGlzLnN0YXRlID0gJ2ludmVzdGlnYXRlJztcbiAgICAgICAgdGhpcy5pbnZlc3RpZ2F0ZVRhcmdldCA9IGtpdHRlblBvcy5jbG9uZSgpO1xuICAgICAgICB0aGlzLmludmVzdGlnYXRlVGltZXIgPSAzLjA7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlID09PSAnYWxlcnRlZCcpIHtcbiAgICAgICAgdGhpcy5hbGVydExvc2VUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuYWxlcnRMb3NlVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMuc3RhdGUgPSAncGF0cm9sJztcbiAgICAgICAgICB0aGlzLnN1c3BpY2lvbiA9IDAuMTI7XG4gICAgICAgICAgZXNjYXBlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3VzcGljaW9uID0gTWF0aC5tYXgoMCwgdGhpcy5zdXNwaWNpb24gLSAwLjM4ICogZHQpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZSA9PT0gJ2ludmVzdGlnYXRlJykge1xuICAgICAgICAgIHRoaXMuaW52ZXN0aWdhdGVUaW1lciAtPSBkdDtcbiAgICAgICAgICBpZiAodGhpcy5pbnZlc3RpZ2F0ZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuc3RhdGUgPSAncGF0cm9sJztcbiAgICAgICAgICAgIHRoaXMuaW52ZXN0aWdhdGVUYXJnZXQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERldGVybWluZSBzdGVlcmluZyB0YXJnZXRcbiAgICBsZXQgdGFyZ2V0UG9zOiBUSFJFRS5WZWN0b3IzIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IG1vdmVTcGVlZCA9IHRoaXMuY2ZnLnNwZWVkO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUgPT09ICdhbGVydGVkJykge1xuICAgICAgdGFyZ2V0UG9zID0ga2l0dGVuUG9zO1xuICAgICAgbW92ZVNwZWVkID0gdGhpcy5jZmcuc3BlZWQgKiAxLjY1O1xuICAgICAgaWYgKGRpc3QgPCAxLjA1ICYmIE1hdGguYWJzKGtpdHRlblBvcy55IC0gdGhpcy5wb3NpdGlvbi55KSA8IDEuMzUpIHtcbiAgICAgICAgY2F1Z2h0ID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUgPT09ICdpbnZlc3RpZ2F0ZScgJiYgdGhpcy5pbnZlc3RpZ2F0ZVRhcmdldCkge1xuICAgICAgdGFyZ2V0UG9zID0gdGhpcy5pbnZlc3RpZ2F0ZVRhcmdldDtcbiAgICAgIG1vdmVTcGVlZCA9IHRoaXMuY2ZnLnNwZWVkICogMS4xNTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHRoaXMucGF1c2VUaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy5wYXVzZVRpbWVyIC09IGR0O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGFyZ2V0UG9zID0gdGhpcy5jZmcud2F5cG9pbnRzW3RoaXMud3BJbmRleF07XG4gICAgICB9XG4gICAgfVxuXG4gICAgbGV0IG1vdmluZyA9IGZhbHNlO1xuICAgIGlmICh0YXJnZXRQb3MpIHtcbiAgICAgIGNvbnN0IGR4ID0gdGFyZ2V0UG9zLnggLSB0aGlzLnBvc2l0aW9uLng7XG4gICAgICBjb25zdCBkeiA9IHRhcmdldFBvcy56IC0gdGhpcy5wb3NpdGlvbi56O1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoZHgsIGR6KTtcbiAgICAgIGlmIChkID4gMC4yNSkge1xuICAgICAgICBtb3ZpbmcgPSB0cnVlO1xuICAgICAgICBjb25zdCBzdGVwID0gTWF0aC5taW4oZCwgbW92ZVNwZWVkICogZHQpO1xuICAgICAgICB0aGlzLnBvc2l0aW9uLnggKz0gKGR4IC8gZCkgKiBzdGVwO1xuICAgICAgICB0aGlzLnBvc2l0aW9uLnogKz0gKGR6IC8gZCkgKiBzdGVwO1xuICAgICAgICBjb25zdCBkZXNpcmVkWWF3ID0gTWF0aC5hdGFuMihkeCwgZHopO1xuICAgICAgICBsZXQgZGlmZiA9IGRlc2lyZWRZYXcgLSB0aGlzLnlhdztcbiAgICAgICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgICAgICB3aGlsZSAoZGlmZiA8IC1NYXRoLlBJKSBkaWZmICs9IE1hdGguUEkgKiAyO1xuICAgICAgICB0aGlzLnlhdyArPSBkaWZmICogTWF0aC5taW4oMSwgNy41ICogZHQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlID09PSAncGF0cm9sJykge1xuICAgICAgICB0aGlzLndwSW5kZXggPSAodGhpcy53cEluZGV4ICsgMSkgJSB0aGlzLmNmZy53YXlwb2ludHMubGVuZ3RoO1xuICAgICAgICB0aGlzLnBhdXNlVGltZXIgPSAxLjQgKyBNYXRoLnJhbmRvbSgpICogMS4yO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZ3JvdXAucG9zaXRpb24uY29weSh0aGlzLnBvc2l0aW9uKTtcbiAgICB0aGlzLmdyb3VwLnJvdGF0aW9uLnkgPSB0aGlzLnlhdztcblxuICAgIHRoaXMuYW5pbWF0ZUxpbWJzKGR0LCBtb3ZpbmcpO1xuICAgIHRoaXMudXBkYXRlVmlzdWFscygpO1xuXG4gICAgcmV0dXJuIHsgY2F1Z2h0LCBlc2NhcGVkIH07XG4gIH1cblxuICBwcml2YXRlIGFuaW1hdGVMaW1icyhkdDogbnVtYmVyLCBtb3Zpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubW9kZWwpIHJldHVybjtcbiAgICBpZiAobW92aW5nKSB7XG4gICAgICB0aGlzLndhbGtQaGFzZSArPSBkdCAqICh0aGlzLnN0YXRlID09PSAnYWxlcnRlZCcgPyAxMSA6IDYuNSk7XG4gICAgfVxuICAgIGNvbnN0IHN3aW5nID0gbW92aW5nID8gTWF0aC5zaW4odGhpcy53YWxrUGhhc2UpICogKHRoaXMuc3RhdGUgPT09ICdhbGVydGVkJyA/IDAuNjUgOiAwLjQyKSA6IDA7XG5cbiAgICBpZiAodGhpcy5sZWdMICYmIHRoaXMubGVnUikge1xuICAgICAgdGhpcy5sZWdMLnJvdGF0aW9uLnggPSBzd2luZztcbiAgICAgIHRoaXMubGVnUi5yb3RhdGlvbi54ID0gLXN3aW5nO1xuICAgIH1cbiAgICBpZiAodGhpcy5hcm1MICYmIHRoaXMuYXJtUikge1xuICAgICAgaWYgKHRoaXMuc3RhdGUgPT09ICdhbGVydGVkJykge1xuICAgICAgICAvLyBXYXZpbmcgYXJtcyBpbiBwbGF5ZnVsIFwic2hvbyFcIiBnZXN0dXJlXG4gICAgICAgIHRoaXMuYXJtTC5yb3RhdGlvbi54ID0gLTEuNiArIE1hdGguc2luKHRoaXMud2Fsa1BoYXNlICogMS40KSAqIDAuNDU7XG4gICAgICAgIHRoaXMuYXJtUi5yb3RhdGlvbi54ID0gLTEuNiAtIE1hdGguc2luKHRoaXMud2Fsa1BoYXNlICogMS40KSAqIDAuNDU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFybUwucm90YXRpb24ueCA9IC1zd2luZyAqIDAuNztcbiAgICAgICAgdGhpcy5hcm1SLnJvdGF0aW9uLnggPSBzd2luZyAqIDAuNztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuaGlwUGl2b3QpIHtcbiAgICAgIHRoaXMuaGlwUGl2b3QucG9zaXRpb24ueSA9IDAuODQgKyAobW92aW5nID8gTWF0aC5hYnMoTWF0aC5zaW4odGhpcy53YWxrUGhhc2UpKSAqIDAuMDMgOiAwKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuaGVhZFBpdm90KSB7XG4gICAgICB0aGlzLmhlYWRQaXZvdC5yb3RhdGlvbi55ID0gdGhpcy5zdGF0ZSA9PT0gJ2ludmVzdGlnYXRlJyA/IE1hdGguc2luKHBlcmZvcm1hbmNlLm5vdygpICogMC4wMDUpICogMC4zNSA6IDA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWaXN1YWxzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlID09PSAnYWxlcnRlZCcpIHtcbiAgICAgIHRoaXMuY29uZU1hdC5jb2xvci5zZXRIZXgoMHhlZjQ0MzgpO1xuICAgICAgdGhpcy5jb25lTWF0Lm9wYWNpdHkgPSAwLjMyO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdXNwaWNpb24gPiAwLjI1KSB7XG4gICAgICB0aGlzLmNvbmVNYXQuY29sb3Iuc2V0SGV4KDB4ZjdhODI4KTtcbiAgICAgIHRoaXMuY29uZU1hdC5vcGFjaXR5ID0gMC4yNTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb25lTWF0LmNvbG9yLnNldEhleCgweGY3ZTM5Yyk7XG4gICAgICB0aGlzLmNvbmVNYXQub3BhY2l0eSA9IDAuMTQ7XG4gICAgfVxuXG4gICAgY29uc3QgYmFkZ2VLZXkgPVxuICAgICAgdGhpcy5zdGF0ZSA9PT0gJ2FsZXJ0ZWQnXG4gICAgICAgID8gJyEnXG4gICAgICAgIDogdGhpcy5zdXNwaWNpb24gPiAwLjI4XG4gICAgICAgID8gJz8nXG4gICAgICAgIDogJyc7XG5cbiAgICB0aGlzLmJhZGdlU3ByaXRlLnZpc2libGUgPSBiYWRnZUtleSAhPT0gJyc7XG4gICAgaWYgKGJhZGdlS2V5ICYmIGJhZGdlS2V5ICE9PSB0aGlzLmxhc3RCYWRnZVN0YXRlKSB7XG4gICAgICB0aGlzLmxhc3RCYWRnZVN0YXRlID0gYmFkZ2VLZXk7XG4gICAgICBjb25zdCBjdHggPSB0aGlzLmJhZGdlQ3R4O1xuICAgICAgY3R4LmNsZWFyUmVjdCgwLCAwLCAxMjgsIDEyOCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDY0LCA2NCwgNTIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiYWRnZUtleSA9PT0gJyEnID8gJyNlNTM5MzUnIDogJyNmNTllMGInO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSA4O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmY4ZWInO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5mb250ID0gJ2JvbGQgNzRweCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChiYWRnZUtleSwgNjQsIDY4KTtcbiAgICAgIHRoaXMuYmFkZ2VUZXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgY2xhc3MgSHVtYW5NYW5hZ2VyIHtcbiAgcHJpdmF0ZSBhZ2VudHM6IEh1bWFuQWdlbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBUSFJFRS5TY2VuZSwgYXVkaW86IEF1ZGlvTWFuYWdlcikge1xuICAgIGNvbnN0IG1heWEgPSBuZXcgSHVtYW5BZ2VudChcbiAgICAgIHNjZW5lLFxuICAgICAge1xuICAgICAgICBuYW1lOiAnTWF5YScsXG4gICAgICAgIG1vZGVsVXJsOiAnYXNzZXRzL21vZGVscy9odW1hbl9tYXlhLmdsYicsXG4gICAgICAgIHdheXBvaW50czogW1xuICAgICAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKDMuMiwgMCwgNS41KSxcbiAgICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMygtMi41LCAwLCA3LjIpLFxuICAgICAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKC04LjUsIDAsIDYuMiksXG4gICAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoLTguOCwgMCwgLTQuNSksXG4gICAgICAgIF0sXG4gICAgICAgIHNwZWVkOiAxLjUsXG4gICAgICAgIGZvdlJhZDogKDc2ICogTWF0aC5QSSkgLyAxODAsXG4gICAgICAgIHZpZXdEaXN0OiA2LjAsXG4gICAgICB9LFxuICAgICAgYXVkaW9cbiAgICApO1xuXG4gICAgY29uc3QgbGVvID0gbmV3IEh1bWFuQWdlbnQoXG4gICAgICBzY2VuZSxcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJ0xlbycsXG4gICAgICAgIG1vZGVsVXJsOiAnYXNzZXRzL21vZGVscy9odW1hbl9sZW8uZ2xiJyxcbiAgICAgICAgd2F5cG9pbnRzOiBbXG4gICAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoNi4yLCAwLCAtNS4yKSxcbiAgICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMygzLjIsIDAsIC0yLjgpLFxuICAgICAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKDkuMiwgMCwgLTEuOCksXG4gICAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoOC41LCAwLCAtNi41KSxcbiAgICAgICAgXSxcbiAgICAgICAgc3BlZWQ6IDEuNDUsXG4gICAgICAgIGZvdlJhZDogKDc2ICogTWF0aC5QSSkgLyAxODAsXG4gICAgICAgIHZpZXdEaXN0OiA1LjgsXG4gICAgICB9LFxuICAgICAgYXVkaW9cbiAgICApO1xuXG4gICAgdGhpcy5hZ2VudHMucHVzaChtYXlhLCBsZW8pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWRBbGwoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwodGhpcy5hZ2VudHMubWFwKChhKSA9PiBhLmxvYWQoKSkpO1xuICB9XG5cbiAgcHVibGljIG5vdGlmeU5vaXNlKHBvczogVEhSRUUuVmVjdG9yMyk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLmFnZW50cykge1xuICAgICAgYS5oZWFyTm9pc2UocG9zKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBhIG9mIHRoaXMuYWdlbnRzKSBhLnJlc2V0KCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKFxuICAgIGR0OiBudW1iZXIsXG4gICAga2l0dGVuUG9zOiBUSFJFRS5WZWN0b3IzLFxuICAgIGtpdHRlbkhpZGRlbjogYm9vbGVhbixcbiAgICBraXR0ZW5TbmVha2luZzogYm9vbGVhbixcbiAgICBraXR0ZW5PblJlc3RyaWN0ZWQ6IGJvb2xlYW4sXG4gICAga2l0dGVuSW5TYWZlWm9uZTogYm9vbGVhbixcbiAgICBoYXNMaW5lT2ZTaWdodDogKGZyb206IFRIUkVFLlZlY3RvcjMsIHRvOiBUSFJFRS5WZWN0b3IzKSA9PiBib29sZWFuXG4gICk6IHsgY2F1Z2h0OiBib29sZWFuOyBlc2NhcGVkOiBib29sZWFuIH0ge1xuICAgIGxldCBjYXVnaHQgPSBmYWxzZTtcbiAgICBsZXQgZXNjYXBlZCA9IGZhbHNlO1xuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLmFnZW50cykge1xuICAgICAgY29uc3QgcmVzID0gYS51cGRhdGUoXG4gICAgICAgIGR0LFxuICAgICAgICBraXR0ZW5Qb3MsXG4gICAgICAgIGtpdHRlbkhpZGRlbixcbiAgICAgICAga2l0dGVuU25lYWtpbmcsXG4gICAgICAgIGtpdHRlbk9uUmVzdHJpY3RlZCxcbiAgICAgICAga2l0dGVuSW5TYWZlWm9uZSxcbiAgICAgICAgaGFzTGluZU9mU2lnaHRcbiAgICAgICk7XG4gICAgICBpZiAocmVzLmNhdWdodCkgY2F1Z2h0ID0gdHJ1ZTtcbiAgICAgIGlmIChyZXMuZXNjYXBlZCkgZXNjYXBlZCA9IHRydWU7XG4gICAgfVxuICAgIHJldHVybiB7IGNhdWdodCwgZXNjYXBlZCB9O1xuICB9XG5cbiAgcHVibGljIGdldEluZm8oKTogSHVtYW5JbmZvW10ge1xuICAgIHJldHVybiB0aGlzLmFnZW50cy5tYXAoKGEpID0+ICh7XG4gICAgICBuYW1lOiBhLmNmZy5uYW1lLFxuICAgICAgc3RhdGU6IGEuc3RhdGUsXG4gICAgICBzdXNwaWNpb246IE51bWJlcihhLnN1c3BpY2lvbi50b0ZpeGVkKDIpKSxcbiAgICAgIHg6IE51bWJlcihhLnBvc2l0aW9uLngudG9GaXhlZCgyKSksXG4gICAgICB6OiBOdW1iZXIoYS5wb3NpdGlvbi56LnRvRml4ZWQoMikpLFxuICAgIH0pKTtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCBSQVBJRVIgZnJvbSAnQGRpbWZvcmdlL3JhcGllcjNkLWNvbXBhdCc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgdHlwZSB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBQYXJ0aWNsZVN5c3RlbSB9IGZyb20gJy4vcGFydGljbGVzJztcbmltcG9ydCB0eXBlIHsgQ2xpbWJhYmxlQm94IH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgS2l0dGVuSW5wdXQge1xuICBtb3ZlWDogbnVtYmVyOyAvLyAtMS4uMSByaWdodFxuICBtb3ZlWjogbnVtYmVyOyAvLyAtMS4uMSBmb3J3YXJkXG4gIGp1bXBQcmVzc2VkOiBib29sZWFuO1xuICBzbmVha0hlbGQ6IGJvb2xlYW47XG4gIHN3YXRQcmVzc2VkOiBib29sZWFuO1xuICBtZW93UHJlc3NlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIEtpdHRlbkNvbnRyb2xsZXIge1xuICBwdWJsaWMgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHVibGljIHBvc2l0aW9uID0gbmV3IFRIUkVFLlZlY3RvcjMoLTQuNSwgMC4wMiwgMi4yKTtcbiAgcHVibGljIHZlbG9jaXR5ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHVibGljIHlhdyA9IE1hdGguUEkgKiAwLjE1O1xuICBwdWJsaWMgZ3JvdW5kZWQgPSB0cnVlO1xuICBwdWJsaWMgc25lYWtpbmcgPSBmYWxzZTtcbiAgcHVibGljIHN3YXRUaW1lciA9IDA7XG4gIHB1YmxpYyBtb3V0aEFuY2hvciA9IG5ldyBUSFJFRS5PYmplY3QzRCgpO1xuXG4gIHByaXZhdGUgbW9kZWxSb290OiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJvZHlQaXZvdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoZWFkUGl2b3Q6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGFpbFBpdm90OiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRhaWxUaXBQaXZvdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWdGTDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWdGUjogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWdCTDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWdCUjogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzaGFkb3dCbG9iOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHN3YXRBcmM6IFRIUkVFLk1lc2g7XG5cbiAgcHJpdmF0ZSBjb250cm9sbGVyOiBSQVBJRVIuS2luZW1hdGljQ2hhcmFjdGVyQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBib2R5OiBSQVBJRVIuUmlnaWRCb2R5O1xuICBwcml2YXRlIGNvbGxpZGVyOiBSQVBJRVIuQ29sbGlkZXI7XG5cbiAgcHJpdmF0ZSB3YWxrUGhhc2UgPSAwO1xuICBwcml2YXRlIGlkbGVQaGFzZSA9IDA7XG4gIHByaXZhdGUgY295b3RlVGltZXIgPSAwO1xuICBwcml2YXRlIGp1bXBCdWZmZXJUaW1lciA9IDA7XG4gIHByaXZhdGUgd2FzR3JvdW5kZWQgPSB0cnVlO1xuICBwcml2YXRlIHN0ZXBEdXN0VGltZXIgPSAwO1xuICBwcml2YXRlIGhhcHB5UHVyclRpbWVyID0gMDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHJhZGl1cyA9IDAuMjE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaGFsZkhlaWdodCA9IDAuMTI7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc2NlbmU6IFRIUkVFLlNjZW5lLFxuICAgIHByaXZhdGUgd29ybGQ6IFJBUElFUi5Xb3JsZCxcbiAgICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXIsXG4gICAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlU3lzdGVtXG4gICkge1xuICAgIHRoaXMuZ3JvdXAubmFtZSA9ICdLaXR0ZW4nO1xuICAgIHRoaXMuZ3JvdXAucG9zaXRpb24uY29weSh0aGlzLnBvc2l0aW9uKTtcbiAgICBzY2VuZS5hZGQodGhpcy5ncm91cCk7XG5cbiAgICB0aGlzLm1vdXRoQW5jaG9yLnBvc2l0aW9uLnNldCgwLCAwLjI3LCAwLjM2KTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLm1vdXRoQW5jaG9yKTtcblxuICAgIC8vIEN1dGUgY3VydmVkIHBhdy1zd2lwZSBhcmMgZm9yIHZpc3VhbCBmZWVkYmFja1xuICAgIGNvbnN0IGFyY0dlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMC4yOCwgMC40MiwgMTQsIDEsIC0wLjksIDEuOCk7XG4gICAgYXJjR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCBhcmNNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZmNmRjLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjcyLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuc3dhdEFyYyA9IG5ldyBUSFJFRS5NZXNoKGFyY0dlbywgYXJjTWF0KTtcbiAgICB0aGlzLnN3YXRBcmMucG9zaXRpb24uc2V0KDAsIDAuMjgsIDAuMzUpO1xuICAgIHRoaXMuc3dhdEFyYy52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5zd2F0QXJjKTtcblxuICAgIC8vIFNvZnQgZ3JvdW5kZWQgc2hhZG93IGRpc2MgcHJvamVjdGVkIG9udG8gdGhlIHN1cmZhY2UgZGlyZWN0bHkgYmVsb3cgdGhlIGtpdHRlblxuICAgIGNvbnN0IHNoYWRvd0dlbyA9IG5ldyBUSFJFRS5DaXJjbGVHZW9tZXRyeSgwLjI4LCAxNik7XG4gICAgc2hhZG93R2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCBzaGFkb3dNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4MmExODBkLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjI4LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5zaGFkb3dCbG9iID0gbmV3IFRIUkVFLk1lc2goc2hhZG93R2VvLCBzaGFkb3dNYXQpO1xuICAgIHRoaXMuc2hhZG93QmxvYi5wb3NpdGlvbi55ID0gMC4wMTU7XG4gICAgc2NlbmUuYWRkKHRoaXMuc2hhZG93QmxvYik7XG5cbiAgICB0aGlzLmNvbnRyb2xsZXIgPSB0aGlzLndvcmxkLmNyZWF0ZUNoYXJhY3RlckNvbnRyb2xsZXIoMC4wMik7XG4gICAgdGhpcy5jb250cm9sbGVyLmVuYWJsZUF1dG9zdGVwKDAuMjYsIDAuMTQsIHRydWUpO1xuICAgIHRoaXMuY29udHJvbGxlci5lbmFibGVTbmFwVG9Hcm91bmQoMC4yNCk7XG4gICAgdGhpcy5jb250cm9sbGVyLnNldE1heFNsb3BlQ2xpbWJBbmdsZSgoNDggKiBNYXRoLlBJKSAvIDE4MCk7XG4gICAgdGhpcy5jb250cm9sbGVyLnNldE1pblNsb3BlU2xpZGVBbmdsZSgoNTUgKiBNYXRoLlBJKSAvIDE4MCk7XG5cbiAgICBjb25zdCByYkRlc2MgPSBSQVBJRVIuUmlnaWRCb2R5RGVzYy5raW5lbWF0aWNQb3NpdGlvbkJhc2VkKCkuc2V0VHJhbnNsYXRpb24oXG4gICAgICB0aGlzLnBvc2l0aW9uLngsXG4gICAgICB0aGlzLnBvc2l0aW9uLnkgKyB0aGlzLnJhZGl1cyArIHRoaXMuaGFsZkhlaWdodCxcbiAgICAgIHRoaXMucG9zaXRpb24uelxuICAgICk7XG4gICAgdGhpcy5ib2R5ID0gdGhpcy53b3JsZC5jcmVhdGVSaWdpZEJvZHkocmJEZXNjKTtcbiAgICBjb25zdCBjb2xEZXNjID0gUkFQSUVSLkNvbGxpZGVyRGVzYy5jYXBzdWxlKHRoaXMuaGFsZkhlaWdodCwgdGhpcy5yYWRpdXMpXG4gICAgICAuc2V0Q29sbGlzaW9uR3JvdXBzKDB4MDAwMjAwMDEpOyAvLyBncm91cCAyIChwbGF5ZXIpLCBjb2xsaWRlcyB3aXRoIGdyb3VwIDEgKHdvcmxkL3N0YXRpYylcbiAgICB0aGlzLmNvbGxpZGVyID0gdGhpcy53b3JsZC5jcmVhdGVDb2xsaWRlcihjb2xEZXNjLCB0aGlzLmJvZHkpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWRNb2RlbCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBsb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICAgIGNvbnN0IGdsdGYgPSBhd2FpdCBsb2FkZXIubG9hZEFzeW5jKCdhc3NldHMvbW9kZWxzL2tpdHRlbi5nbGInKTtcbiAgICBjb25zdCBtb2RlbCA9IGdsdGYuc2NlbmU7XG5cbiAgICAvLyBHcm91bmQgdGhlIG1vZGVsIHNvIGZlZXQgcmVzdCBjbGVhbmx5IGF0IHkgPSAwXG4gICAgY29uc3QgYm94ID0gbmV3IFRIUkVFLkJveDMoKS5zZXRGcm9tT2JqZWN0KG1vZGVsKTtcbiAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGJveC5taW4ueSkpIHtcbiAgICAgIG1vZGVsLnBvc2l0aW9uLnkgLT0gYm94Lm1pbi55O1xuICAgIH1cblxuICAgIG1vZGVsLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGlmICgob2JqIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkge1xuICAgICAgICBvYmouY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgIG9iai5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubW9kZWxSb290ID0gbW9kZWw7XG4gICAgdGhpcy5ncm91cC5hZGQobW9kZWwpO1xuXG4gICAgdGhpcy5ib2R5UGl2b3QgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0JvZHlQaXZvdCcpID8/IG51bGw7XG4gICAgdGhpcy5oZWFkUGl2b3QgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0hlYWRQaXZvdCcpID8/IG51bGw7XG4gICAgdGhpcy50YWlsUGl2b3QgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ1RhaWxQaXZvdCcpID8/IG51bGw7XG4gICAgdGhpcy50YWlsVGlwUGl2b3QgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ1RhaWxUaXBQaXZvdCcpID8/IG51bGw7XG4gICAgdGhpcy5sZWdGTCA9IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnTGVnRkwnKSA/PyBudWxsO1xuICAgIHRoaXMubGVnRlIgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0xlZ0ZSJykgPz8gbnVsbDtcbiAgICB0aGlzLmxlZ0JMID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdMZWdCTCcpID8/IG51bGw7XG4gICAgdGhpcy5sZWdCUiA9IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnTGVnQlInKSA/PyBudWxsO1xuICB9XG5cbiAgcHVibGljIHRlbGVwb3J0KHBvczogVEhSRUUuVmVjdG9yMywgeWF3PzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wb3NpdGlvbi5jb3B5KHBvcyk7XG4gICAgdGhpcy52ZWxvY2l0eS5zZXQoMCwgMCwgMCk7XG4gICAgaWYgKHlhdyAhPT0gdW5kZWZpbmVkKSB0aGlzLnlhdyA9IHlhdztcbiAgICB0aGlzLmJvZHkuc2V0TmV4dEtpbmVtYXRpY1RyYW5zbGF0aW9uKHtcbiAgICAgIHg6IHRoaXMucG9zaXRpb24ueCxcbiAgICAgIHk6IHRoaXMucG9zaXRpb24ueSArIHRoaXMucmFkaXVzICsgdGhpcy5oYWxmSGVpZ2h0LFxuICAgICAgejogdGhpcy5wb3NpdGlvbi56LFxuICAgIH0pO1xuICAgIHRoaXMuYm9keS5zZXRUcmFuc2xhdGlvbihcbiAgICAgIHtcbiAgICAgICAgeDogdGhpcy5wb3NpdGlvbi54LFxuICAgICAgICB5OiB0aGlzLnBvc2l0aW9uLnkgKyB0aGlzLnJhZGl1cyArIHRoaXMuaGFsZkhlaWdodCxcbiAgICAgICAgejogdGhpcy5wb3NpdGlvbi56LFxuICAgICAgfSxcbiAgICAgIHRydWVcbiAgICApO1xuICAgIHRoaXMuZ3JvdXAucG9zaXRpb24uY29weSh0aGlzLnBvc2l0aW9uKTtcbiAgICB0aGlzLmdyb3VwLnJvdGF0aW9uLnkgPSB0aGlzLnlhdztcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3dhdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zd2F0VGltZXIgPiAwLjEyKSByZXR1cm47XG4gICAgdGhpcy5zd2F0VGltZXIgPSAwLjI4O1xuICAgIHRoaXMuYXVkaW8ucGxheSgnc3dhdCcsIDAuMTIsIDkwKTtcbiAgICAvLyBTbWFsbCBmb3J3YXJkIGx1bmdlIGlmIG1pZC1haXIgb3Igc3RhbmRpbmdcbiAgICBjb25zdCBmd2RYID0gTWF0aC5zaW4odGhpcy55YXcpO1xuICAgIGNvbnN0IGZ3ZFogPSBNYXRoLmNvcyh0aGlzLnlhdyk7XG4gICAgdGhpcy52ZWxvY2l0eS54ICs9IGZ3ZFggKiAxLjg7XG4gICAgdGhpcy52ZWxvY2l0eS56ICs9IGZ3ZFogKiAxLjg7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckhhcHB5UHVycigpOiB2b2lkIHtcbiAgICB0aGlzLmhhcHB5UHVyclRpbWVyID0gMS4yO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncHVycicsIDAuMDQsIDUwMCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3dhdE9yaWdpbigpOiBUSFJFRS5WZWN0b3IzIHtcbiAgICByZXR1cm4gbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICB0aGlzLnBvc2l0aW9uLnggKyBNYXRoLnNpbih0aGlzLnlhdykgKiAwLjU1LFxuICAgICAgdGhpcy5wb3NpdGlvbi55ICsgKHRoaXMuc25lYWtpbmcgPyAwLjIyIDogMC4zNCksXG4gICAgICB0aGlzLnBvc2l0aW9uLnogKyBNYXRoLmNvcyh0aGlzLnlhdykgKiAwLjU1XG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBpc0hpZGRlblVuZGVyRnVybml0dXJlKGJveGVzOiBDbGltYmFibGVCb3hbXSk6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5zbmVha2luZykgcmV0dXJuIGZhbHNlO1xuICAgIGZvciAoY29uc3QgYiBvZiBib3hlcykge1xuICAgICAgaWYgKFxuICAgICAgICBiLmhpZGVDbGVhcmFuY2VZICE9PSB1bmRlZmluZWQgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi54ID49IGIubWluWCAtIDAuMTUgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi54IDw9IGIubWF4WCArIDAuMTUgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi56ID49IGIubWluWiAtIDAuMTUgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi56IDw9IGIubWF4WiArIDAuMTUgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi55IDwgYi5oaWRlQ2xlYXJhbmNlWVxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgaXNPblJlc3RyaWN0ZWRTdXJmYWNlKGJveGVzOiBDbGltYmFibGVCb3hbXSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnBvc2l0aW9uLnkgPCAwLjcyKSByZXR1cm4gZmFsc2U7XG4gICAgZm9yIChjb25zdCBiIG9mIGJveGVzKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGIucmVzdHJpY3RlZCAmJlxuICAgICAgICB0aGlzLnBvc2l0aW9uLnggPj0gYi5taW5YIC0gMC4xICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueCA8PSBiLm1heFggKyAwLjEgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi56ID49IGIubWluWiAtIDAuMSAmJlxuICAgICAgICB0aGlzLnBvc2l0aW9uLnogPD0gYi5tYXhaICsgMC4xICYmXG4gICAgICAgIE1hdGguYWJzKHRoaXMucG9zaXRpb24ueSAtIGIubWF4WSkgPCAwLjM1XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlciwgY2FtZXJhWWF3OiBudW1iZXIsIGlucHV0OiBLaXR0ZW5JbnB1dCk6IHZvaWQge1xuICAgIHRoaXMuc25lYWtpbmcgPSBpbnB1dC5zbmVha0hlbGQ7XG5cbiAgICBpZiAoaW5wdXQubWVvd1ByZXNzZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU1lb3coKTtcbiAgICB9XG4gICAgaWYgKGlucHV0LnN3YXRQcmVzc2VkKSB7XG4gICAgICB0aGlzLnRyaWdnZXJTd2F0KCk7XG4gICAgfVxuXG4gICAgaWYgKGlucHV0Lmp1bXBQcmVzc2VkKSB7XG4gICAgICB0aGlzLmp1bXBCdWZmZXJUaW1lciA9IDAuMTQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuanVtcEJ1ZmZlclRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5qdW1wQnVmZmVyVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZ3JvdW5kZWQpIHtcbiAgICAgIHRoaXMuY295b3RlVGltZXIgPSAwLjE0O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNveW90ZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5jb3lvdGVUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBDYW1lcmEtcmVsYXRpdmUgbW92ZW1lbnQgZGlyZWN0aW9uXG4gICAgY29uc3QgY2FtRndkWCA9IC1NYXRoLnNpbihjYW1lcmFZYXcpO1xuICAgIGNvbnN0IGNhbUZ3ZFogPSAtTWF0aC5jb3MoY2FtZXJhWWF3KTtcbiAgICBjb25zdCBjYW1SaWdodFggPSBNYXRoLmNvcyhjYW1lcmFZYXcpO1xuICAgIGNvbnN0IGNhbVJpZ2h0WiA9IC1NYXRoLnNpbihjYW1lcmFZYXcpO1xuXG4gICAgbGV0IGRpclggPSBjYW1SaWdodFggKiBpbnB1dC5tb3ZlWCArIGNhbUZ3ZFggKiBpbnB1dC5tb3ZlWjtcbiAgICBsZXQgZGlyWiA9IGNhbVJpZ2h0WiAqIGlucHV0Lm1vdmVYICsgY2FtRndkWiAqIGlucHV0Lm1vdmVaO1xuICAgIGNvbnN0IG1hZyA9IE1hdGguaHlwb3QoZGlyWCwgZGlyWik7XG4gICAgaWYgKG1hZyA+IDAuMDAxKSB7XG4gICAgICBkaXJYIC89IG1hZztcbiAgICAgIGRpclogLz0gbWFnO1xuICAgIH1cblxuICAgIGNvbnN0IG1heFNwZWVkID0gdGhpcy5zbmVha2luZyA/IDIuNTUgOiA1LjQ1O1xuICAgIGNvbnN0IHRhcmdldFZ4ID0gZGlyWCAqIG1heFNwZWVkICogTWF0aC5taW4oMSwgbWFnKTtcbiAgICBjb25zdCB0YXJnZXRWeiA9IGRpclogKiBtYXhTcGVlZCAqIE1hdGgubWluKDEsIG1hZyk7XG4gICAgY29uc3QgYWNjZWwgPSB0aGlzLmdyb3VuZGVkID8gMTguMCA6IDkuMDtcbiAgICB0aGlzLnZlbG9jaXR5LnggKz0gKHRhcmdldFZ4IC0gdGhpcy52ZWxvY2l0eS54KSAqIE1hdGgubWluKDEsIGFjY2VsICogZHQpO1xuICAgIHRoaXMudmVsb2NpdHkueiArPSAodGFyZ2V0VnogLSB0aGlzLnZlbG9jaXR5LnopICogTWF0aC5taW4oMSwgYWNjZWwgKiBkdCk7XG5cbiAgICAvLyBKdW1wIC8gUG91bmNlXG4gICAgaWYgKHRoaXMuanVtcEJ1ZmZlclRpbWVyID4gMCAmJiB0aGlzLmNveW90ZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy52ZWxvY2l0eS55ID0gdGhpcy5zbmVha2luZyA/IDUuMiA6IDYuNDU7IC8vIFJlYWNoZXMgfjEuMzVtIGhlaWdodCBjbGVhbmx5IVxuICAgICAgaWYgKG1hZyA+IDAuMSAmJiAhdGhpcy5zbmVha2luZykge1xuICAgICAgICB0aGlzLnZlbG9jaXR5LnggKz0gZGlyWCAqIDEuNDU7XG4gICAgICAgIHRoaXMudmVsb2NpdHkueiArPSBkaXJaICogMS40NTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ3JvdW5kZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuY295b3RlVGltZXIgPSAwO1xuICAgICAgdGhpcy5qdW1wQnVmZmVyVGltZXIgPSAwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdqdW1wJywgMC4xKTtcbiAgICAgIHRoaXMucGFydGljbGVzLnNwYXduRHVzdCh0aGlzLnBvc2l0aW9uLCA1KTtcbiAgICB9XG5cbiAgICAvLyBHcmF2aXR5XG4gICAgdGhpcy52ZWxvY2l0eS55IC09IDE2LjUgKiBkdDtcbiAgICBpZiAodGhpcy52ZWxvY2l0eS55IDwgLTE4KSB0aGlzLnZlbG9jaXR5LnkgPSAtMTg7XG5cbiAgICAvLyBNb3ZlIGtpbmVtYXRpYyBjYXBzdWxlIHZpYSBSYXBpZXIgY2hhcmFjdGVyIGNvbnRyb2xsZXJcbiAgICBjb25zdCBkZXNpcmVkTW92ZW1lbnQgPSB7XG4gICAgICB4OiB0aGlzLnZlbG9jaXR5LnggKiBkdCxcbiAgICAgIHk6IHRoaXMudmVsb2NpdHkueSAqIGR0LFxuICAgICAgejogdGhpcy52ZWxvY2l0eS56ICogZHQsXG4gICAgfTtcbiAgICB0aGlzLmNvbnRyb2xsZXIuY29tcHV0ZUNvbGxpZGVyTW92ZW1lbnQodGhpcy5jb2xsaWRlciwgZGVzaXJlZE1vdmVtZW50LCBSQVBJRVIuUXVlcnlGaWx0ZXJGbGFncy5FWENMVURFX0RZTkFNSUMpO1xuICAgIGNvbnN0IGNvcnJlY3RlZCA9IHRoaXMuY29udHJvbGxlci5jb21wdXRlZE1vdmVtZW50KCk7XG4gICAgY29uc3QgY3VyVCA9IHRoaXMuYm9keS50cmFuc2xhdGlvbigpO1xuICAgIGNvbnN0IG5leHRYID0gY3VyVC54ICsgY29ycmVjdGVkLng7XG4gICAgY29uc3QgbmV4dFkgPSBjdXJULnkgKyBjb3JyZWN0ZWQueTtcbiAgICBjb25zdCBuZXh0WiA9IGN1clQueiArIGNvcnJlY3RlZC56O1xuICAgIHRoaXMuYm9keS5zZXROZXh0S2luZW1hdGljVHJhbnNsYXRpb24oeyB4OiBuZXh0WCwgeTogbmV4dFksIHo6IG5leHRaIH0pO1xuXG4gICAgdGhpcy5ncm91bmRlZCA9IHRoaXMuY29udHJvbGxlci5jb21wdXRlZEdyb3VuZGVkKCk7XG4gICAgaWYgKHRoaXMuZ3JvdW5kZWQgJiYgdGhpcy52ZWxvY2l0eS55IDwgMCkge1xuICAgICAgaWYgKCF0aGlzLndhc0dyb3VuZGVkICYmIHRoaXMudmVsb2NpdHkueSA8IC0zLjUpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdsYW5kJywgMC4xMik7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwYXduRHVzdCh0aGlzLnBvc2l0aW9uLCA0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMudmVsb2NpdHkueSA9IC0wLjU7XG4gICAgfVxuICAgIHRoaXMud2FzR3JvdW5kZWQgPSB0aGlzLmdyb3VuZGVkO1xuXG4gICAgLy8gUHJldmVudCB1cHdhcmQgdmVsb2NpdHkgc3RpY2tpbmcgb24gY2VpbGluZ1xuICAgIGlmIChkZXNpcmVkTW92ZW1lbnQueSA+IDAgJiYgY29ycmVjdGVkLnkgPCBkZXNpcmVkTW92ZW1lbnQueSAqIDAuMjUpIHtcbiAgICAgIHRoaXMudmVsb2NpdHkueSA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy5wb3NpdGlvbi5zZXQobmV4dFgsIG5leHRZIC0gKHRoaXMucmFkaXVzICsgdGhpcy5oYWxmSGVpZ2h0KSwgbmV4dFopO1xuICAgIHRoaXMuZ3JvdXAucG9zaXRpb24uY29weSh0aGlzLnBvc2l0aW9uKTtcblxuICAgIC8vIFNtb290aCB5YXcgdG93YXJkIG1vdmVtZW50XG4gICAgaWYgKG1hZyA+IDAuMDgpIHtcbiAgICAgIGNvbnN0IHRhcmdldFlhdyA9IE1hdGguYXRhbjIoZGlyWCwgZGlyWik7XG4gICAgICBsZXQgZGlmZiA9IHRhcmdldFlhdyAtIHRoaXMueWF3O1xuICAgICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgICAgd2hpbGUgKGRpZmYgPCAtTWF0aC5QSSkgZGlmZiArPSBNYXRoLlBJICogMjtcbiAgICAgIHRoaXMueWF3ICs9IGRpZmYgKiBNYXRoLm1pbigxLCAxNCAqIGR0KTtcbiAgICB9XG4gICAgdGhpcy5ncm91cC5yb3RhdGlvbi55ID0gdGhpcy55YXc7XG5cbiAgICAvLyBHcm91bmQtcHJvamVjdGVkIHNoYWRvdyBibG9iIG9udG8gc3VyZmFjZSBiZWxvdyBraXR0ZW4gZm9yIGFjY3VyYXRlIHBsYXRmb3JtaW5nIGRlcHRoXG4gICAgY29uc3Qgc2hhZG93UmF5ID0gbmV3IFJBUElFUi5SYXkoXG4gICAgICB7IHg6IHRoaXMucG9zaXRpb24ueCwgeTogdGhpcy5wb3NpdGlvbi55ICsgMC4xNSwgejogdGhpcy5wb3NpdGlvbi56IH0sXG4gICAgICB7IHg6IDAsIHk6IC0xLCB6OiAwIH1cbiAgICApO1xuICAgIGNvbnN0IGhpdCA9IHRoaXMud29ybGQuY2FzdFJheShcbiAgICAgIHNoYWRvd1JheSxcbiAgICAgIDYuMCxcbiAgICAgIHRydWUsXG4gICAgICBSQVBJRVIuUXVlcnlGaWx0ZXJGbGFncy5FWENMVURFX0RZTkFNSUMsXG4gICAgICB1bmRlZmluZWQsXG4gICAgICB0aGlzLmNvbGxpZGVyXG4gICAgKTtcbiAgICBjb25zdCBncm91bmRZID0gaGl0ID8gdGhpcy5wb3NpdGlvbi55ICsgMC4xNSAtIGhpdC50aW1lT2ZJbXBhY3QgOiAwO1xuICAgIGNvbnN0IGhlaWdodEFib3ZlID0gTWF0aC5tYXgoMCwgdGhpcy5wb3NpdGlvbi55IC0gZ3JvdW5kWSk7XG4gICAgdGhpcy5zaGFkb3dCbG9iLnBvc2l0aW9uLnNldCh0aGlzLnBvc2l0aW9uLngsIGdyb3VuZFkgKyAwLjAxOCwgdGhpcy5wb3NpdGlvbi56KTtcbiAgICBjb25zdCBzaGFkb3dTY2FsZSA9IE1hdGgubWF4KDAuNDUsIDEuMCAtIGhlaWdodEFib3ZlICogMC4yOCk7XG4gICAgdGhpcy5zaGFkb3dCbG9iLnNjYWxlLnNldFNjYWxhcihzaGFkb3dTY2FsZSk7XG4gICAgKHRoaXMuc2hhZG93QmxvYi5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCkub3BhY2l0eSA9IE1hdGgubWF4KDAuMSwgMC4yOCAtIGhlaWdodEFib3ZlICogMC4wOCk7XG5cbiAgICBpZiAodGhpcy5zd2F0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnN3YXRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc3dhdFRpbWVyIC0gZHQpO1xuICAgICAgdGhpcy5zd2F0QXJjLnZpc2libGUgPSB0cnVlO1xuICAgICAgY29uc3QgcCA9IDEgLSB0aGlzLnN3YXRUaW1lciAvIDAuMjg7XG4gICAgICB0aGlzLnN3YXRBcmMucm90YXRpb24ueSA9IChwIC0gMC41KSAqIDEuNDtcbiAgICAgIHRoaXMuc3dhdEFyYy5zY2FsZS5zZXRTY2FsYXIoMC44NSArIHAgKiAwLjM1KTtcbiAgICAgICh0aGlzLnN3YXRBcmMubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwpLm9wYWNpdHkgPSBNYXRoLnNpbihwICogTWF0aC5QSSkgKiAwLjg7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3dhdEFyYy52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICAgIGlmICh0aGlzLmhhcHB5UHVyclRpbWVyID4gMCkgdGhpcy5oYXBweVB1cnJUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuaGFwcHlQdXJyVGltZXIgLSBkdCk7XG5cbiAgICBjb25zdCBob3JpelNwZWVkID0gTWF0aC5oeXBvdCh0aGlzLnZlbG9jaXR5LngsIHRoaXMudmVsb2NpdHkueik7XG4gICAgaWYgKHRoaXMuZ3JvdW5kZWQgJiYgaG9yaXpTcGVlZCA+IDIuMiAmJiAhdGhpcy5zbmVha2luZykge1xuICAgICAgdGhpcy5zdGVwRHVzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3RlcER1c3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3RlcER1c3RUaW1lciA9IDAuMjI7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwYXduRHVzdCh0aGlzLnBvc2l0aW9uLCAyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmFuaW1hdGVSaWcoZHQsIGhvcml6U3BlZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlUmlnKGR0OiBudW1iZXIsIGhvcml6U3BlZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5tb2RlbFJvb3QpIHJldHVybjtcbiAgICB0aGlzLmlkbGVQaGFzZSArPSBkdCAqIDIuNDtcblxuICAgIGNvbnN0IGNyb3VjaFNjYWxlWSA9IHRoaXMuc25lYWtpbmcgPyAwLjcyIDogMS4wO1xuICAgIGNvbnN0IGNyb3VjaFNjYWxlWFogPSB0aGlzLnNuZWFraW5nID8gMS4wNyA6IDEuMDtcbiAgICB0aGlzLm1vZGVsUm9vdC5zY2FsZS5sZXJwKG5ldyBUSFJFRS5WZWN0b3IzKGNyb3VjaFNjYWxlWFosIGNyb3VjaFNjYWxlWSwgY3JvdWNoU2NhbGVYWiksIE1hdGgubWluKDEsIGR0ICogMTQpKTtcblxuICAgIGlmIChob3JpelNwZWVkID4gMC4yNSAmJiB0aGlzLmdyb3VuZGVkKSB7XG4gICAgICB0aGlzLndhbGtQaGFzZSArPSBkdCAqICh0aGlzLnNuZWFraW5nID8gOC4wIDogMTIuNSk7XG4gICAgfVxuXG4gICAgY29uc3QgbW92aW5nID0gaG9yaXpTcGVlZCA+IDAuMjUgJiYgdGhpcy5ncm91bmRlZDtcbiAgICBjb25zdCBzdHJpZGUgPSBtb3ZpbmcgPyBNYXRoLnNpbih0aGlzLndhbGtQaGFzZSkgKiAodGhpcy5zbmVha2luZyA/IDAuNDIgOiAwLjY4KSA6IDA7XG4gICAgY29uc3Qgc3RyaWRlQWx0ID0gbW92aW5nID8gTWF0aC5zaW4odGhpcy53YWxrUGhhc2UgKyBNYXRoLlBJICogMC44NSkgKiAodGhpcy5zbmVha2luZyA/IDAuNDIgOiAwLjY4KSA6IDA7XG5cbiAgICBpZiAodGhpcy5sZWdGTCAmJiB0aGlzLmxlZ0ZSICYmIHRoaXMubGVnQkwgJiYgdGhpcy5sZWdCUikge1xuICAgICAgaWYgKCF0aGlzLmdyb3VuZGVkKSB7XG4gICAgICAgIC8vIFBvdW5jZSAvIGp1bXAgcG9zZSFcbiAgICAgICAgdGhpcy5sZWdGTC5yb3RhdGlvbi54ID0gLTAuNjU7XG4gICAgICAgIHRoaXMubGVnRlIucm90YXRpb24ueCA9IC0wLjU1O1xuICAgICAgICB0aGlzLmxlZ0JMLnJvdGF0aW9uLnggPSAwLjY1O1xuICAgICAgICB0aGlzLmxlZ0JSLnJvdGF0aW9uLnggPSAwLjU1O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sZWdGTC5yb3RhdGlvbi54ID0gc3RyaWRlO1xuICAgICAgICB0aGlzLmxlZ0JSLnJvdGF0aW9uLnggPSAtc3RyaWRlO1xuICAgICAgICB0aGlzLmxlZ0ZSLnJvdGF0aW9uLnggPSBzdHJpZGVBbHQ7XG4gICAgICAgIHRoaXMubGVnQkwucm90YXRpb24ueCA9IC1zdHJpZGVBbHQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3dhdCByaWdodCBwYXcgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc3dhdFRpbWVyID4gMCAmJiB0aGlzLmxlZ0ZSKSB7XG4gICAgICBjb25zdCB0ID0gMSAtIHRoaXMuc3dhdFRpbWVyIC8gMC4yODtcbiAgICAgIGNvbnN0IHN3aW5nID0gTWF0aC5zaW4odCAqIE1hdGguUEkpO1xuICAgICAgdGhpcy5sZWdGUi5yb3RhdGlvbi54ID0gLTEuNDUgKiBzd2luZztcbiAgICAgIHRoaXMubGVnRlIucm90YXRpb24ueiA9IDAuNDUgKiBzd2luZztcbiAgICB9IGVsc2UgaWYgKHRoaXMubGVnRlIpIHtcbiAgICAgIHRoaXMubGVnRlIucm90YXRpb24ueiA9IDA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYm9keVBpdm90KSB7XG4gICAgICBjb25zdCBib2IgPSBtb3ZpbmcgPyBNYXRoLmFicyhNYXRoLnNpbih0aGlzLndhbGtQaGFzZSkpICogMC4wMjUgOiBNYXRoLnNpbih0aGlzLmlkbGVQaGFzZSkgKiAwLjAwODtcbiAgICAgIHRoaXMuYm9keVBpdm90LnBvc2l0aW9uLnkgPSAwLjI0ICsgYm9iO1xuICAgICAgdGhpcy5ib2R5UGl2b3Qucm90YXRpb24ueCA9ICF0aGlzLmdyb3VuZGVkID8gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKC10aGlzLnZlbG9jaXR5LnkgKiAwLjA2LCAtMC4zNSwgMC4zNSkgOiAwO1xuICAgICAgdGhpcy5ib2R5UGl2b3Qucm90YXRpb24ueiA9IHRoaXMuc3dhdFRpbWVyID4gMCA/IE1hdGguc2luKCh0aGlzLnN3YXRUaW1lciAvIDAuMjgpICogTWF0aC5QSSkgKiAtMC4xOCA6IDA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaGVhZFBpdm90KSB7XG4gICAgICB0aGlzLmhlYWRQaXZvdC5yb3RhdGlvbi56ID0gdGhpcy5oYXBweVB1cnJUaW1lciA+IDAgPyBNYXRoLnNpbih0aGlzLmlkbGVQaGFzZSAqIDIuNSkgKiAwLjE0IDogTWF0aC5zaW4odGhpcy5pZGxlUGhhc2UgKiAwLjUpICogMC4wNTtcbiAgICAgIHRoaXMuaGVhZFBpdm90LnJvdGF0aW9uLnggPSB0aGlzLnNuZWFraW5nID8gMC4xOCA6IDA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudGFpbFBpdm90KSB7XG4gICAgICBjb25zdCB3YWdTcGVlZCA9IHRoaXMuaGFwcHlQdXJyVGltZXIgPiAwID8gNS41IDogMi4xO1xuICAgICAgdGhpcy50YWlsUGl2b3Qucm90YXRpb24ueSA9IE1hdGguc2luKHRoaXMuaWRsZVBoYXNlICogd2FnU3BlZWQpICogMC4yODtcbiAgICAgIHRoaXMudGFpbFBpdm90LnJvdGF0aW9uLnggPSB0aGlzLnNuZWFraW5nID8gLTAuMjUgOiAwLjEyICsgTWF0aC5jb3ModGhpcy5pZGxlUGhhc2UpICogMC4wODtcbiAgICB9XG4gICAgaWYgKHRoaXMudGFpbFRpcFBpdm90KSB7XG4gICAgICB0aGlzLnRhaWxUaXBQaXZvdC5yb3RhdGlvbi55ID0gTWF0aC5zaW4odGhpcy5pZGxlUGhhc2UgKiAyLjQgLSAwLjcpICogMC4zMjtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIG1lc2g6IFRIUkVFLk1lc2g7XG4gIHZlbDogVEhSRUUuVmVjdG9yMztcbiAgcm90VmVsOiBUSFJFRS5WZWN0b3IzO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgZ3Jhdml0eTogbnVtYmVyO1xuICBzdGFydFNjYWxlOiBudW1iZXI7XG4gIGZhZGVPdXQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBQYXJ0aWNsZVN5c3RlbSB7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBnZW9DaGlwID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjA1NSwgMCk7XG4gIHByaXZhdGUgZ2VvRmx1ZmYgPSBuZXcgVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeSgwLjA2LCAwKTtcbiAgcHJpdmF0ZSBnZW9TcGFya2xlID0gbmV3IFRIUkVFLk9jdGFoZWRyb25HZW9tZXRyeSgwLjA1LCAwKTtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogVEhSRUUuU2NlbmUpIHtcbiAgICB0aGlzLmdyb3VwLm5hbWUgPSAnUGFydGljbGVzJztcbiAgICBzY2VuZS5hZGQodGhpcy5ncm91cCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25CdXJzdChcbiAgICBvcmlnaW46IFRIUkVFLlZlY3RvcjMsXG4gICAgY291bnQ6IG51bWJlcixcbiAgICBjb2xvckhleDogbnVtYmVyLFxuICAgIG9wdHM/OiB7XG4gICAgICBzcGVlZD86IG51bWJlcjtcbiAgICAgIHVwQm9vc3Q/OiBudW1iZXI7XG4gICAgICBncmF2aXR5PzogbnVtYmVyO1xuICAgICAgc2NhbGU/OiBudW1iZXI7XG4gICAgICBsaWZlPzogbnVtYmVyO1xuICAgICAgc2hhcGU/OiAnY2hpcCcgfCAnZmx1ZmYnIHwgJ3NwYXJrbGUnO1xuICAgICAgZW1pc3NpdmU/OiBib29sZWFuO1xuICAgIH1cbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWQgPSBvcHRzPy5zcGVlZCA/PyAzLjI7XG4gICAgY29uc3QgdXBCb29zdCA9IG9wdHM/LnVwQm9vc3QgPz8gMi42O1xuICAgIGNvbnN0IGdyYXZpdHkgPSBvcHRzPy5ncmF2aXR5ID8/IDEyLjA7XG4gICAgY29uc3Qgc2NhbGUgPSBvcHRzPy5zY2FsZSA/PyAxLjA7XG4gICAgY29uc3QgbWF4TGlmZSA9IG9wdHM/LmxpZmUgPz8gMC42NTtcbiAgICBjb25zdCBzaGFwZSA9IG9wdHM/LnNoYXBlID8/ICdjaGlwJztcbiAgICBjb25zdCBnZW8gPVxuICAgICAgc2hhcGUgPT09ICdmbHVmZicgPyB0aGlzLmdlb0ZsdWZmIDogc2hhcGUgPT09ICdzcGFya2xlJyA/IHRoaXMuZ2VvU3BhcmtsZSA6IHRoaXMuZ2VvQ2hpcDtcblxuICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogY29sb3JIZXgsXG4gICAgICByb3VnaG5lc3M6IG9wdHM/LmVtaXNzaXZlID8gMC4zIDogMC42NSxcbiAgICAgIGVtaXNzaXZlOiBvcHRzPy5lbWlzc2l2ZSA/IG5ldyBUSFJFRS5Db2xvcihjb2xvckhleCkgOiBuZXcgVEhSRUUuQ29sb3IoMHgwMDAwMDApLFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IG9wdHM/LmVtaXNzaXZlID8gMC44IDogMCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMSxcbiAgICB9KTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgbWF0KTtcbiAgICAgIG1lc2gucG9zaXRpb24uY29weShvcmlnaW4pO1xuICAgICAgbWVzaC5wb3NpdGlvbi54ICs9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMTY7XG4gICAgICBtZXNoLnBvc2l0aW9uLnkgKz0gTWF0aC5yYW5kb20oKSAqIDAuMTI7XG4gICAgICBtZXNoLnBvc2l0aW9uLnogKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4xNjtcbiAgICAgIGNvbnN0IHMgPSBzY2FsZSAqICgwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNyk7XG4gICAgICBtZXNoLnNjYWxlLnNldFNjYWxhcihzKTtcbiAgICAgIG1lc2guY2FzdFNoYWRvdyA9IHNoYXBlID09PSAnY2hpcCc7XG4gICAgICB0aGlzLmdyb3VwLmFkZChtZXNoKTtcblxuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBob3JpeiA9ICgwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuODUpICogc3BlZWQ7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgbWVzaCxcbiAgICAgICAgdmVsOiBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgICAgICBNYXRoLmNvcyhhbmdsZSkgKiBob3JpeixcbiAgICAgICAgICB1cEJvb3N0ICogKDAuNiArIE1hdGgucmFuZG9tKCkgKiAwLjcpLFxuICAgICAgICAgIE1hdGguc2luKGFuZ2xlKSAqIGhvcml6XG4gICAgICAgICksXG4gICAgICAgIHJvdFZlbDogbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTIsXG4gICAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTIsXG4gICAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTJcbiAgICAgICAgKSxcbiAgICAgICAgbGlmZTogbWF4TGlmZSAqICgwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUpLFxuICAgICAgICBtYXhMaWZlLFxuICAgICAgICBncmF2aXR5LFxuICAgICAgICBzdGFydFNjYWxlOiBzLFxuICAgICAgICBmYWRlT3V0OiB0cnVlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNwYXduRHVzdChvcmlnaW46IFRIUkVFLlZlY3RvcjMsIGNvdW50ID0gNSk6IHZvaWQge1xuICAgIHRoaXMuc3Bhd25CdXJzdChvcmlnaW4sIGNvdW50LCAweGY3ZTdjZiwge1xuICAgICAgc3BlZWQ6IDEuMSxcbiAgICAgIHVwQm9vc3Q6IDAuNyxcbiAgICAgIGdyYXZpdHk6IDEuNSxcbiAgICAgIHNjYWxlOiAwLjg1LFxuICAgICAgbGlmZTogMC4zOCxcbiAgICAgIHNoYXBlOiAnZmx1ZmYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNwYXduU2hhdHRlcihvcmlnaW46IFRIUkVFLlZlY3RvcjMsIGNvbG9ySGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXduQnVyc3Qob3JpZ2luLCAxNiwgY29sb3JIZXgsIHtcbiAgICAgIHNwZWVkOiAzLjgsXG4gICAgICB1cEJvb3N0OiAzLjIsXG4gICAgICBncmF2aXR5OiAxNS4wLFxuICAgICAgc2NhbGU6IDEuMTUsXG4gICAgICBsaWZlOiAwLjc4LFxuICAgICAgc2hhcGU6ICdjaGlwJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3blNjcmF0Y2gob3JpZ2luOiBUSFJFRS5WZWN0b3IzKTogdm9pZCB7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KG9yaWdpbiwgOSwgMHhmZmYwZDQsIHtcbiAgICAgIHNwZWVkOiAyLjIsXG4gICAgICB1cEJvb3N0OiAxLjgsXG4gICAgICBncmF2aXR5OiA2LjUsXG4gICAgICBzY2FsZTogMC45LFxuICAgICAgbGlmZTogMC40OCxcbiAgICAgIHNoYXBlOiAnZmx1ZmYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNwYXduU2VjcmV0U3BhcmtsZXMob3JpZ2luOiBUSFJFRS5WZWN0b3IzKTogdm9pZCB7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KG9yaWdpbiwgMjIsIDB4ZmZkNTRmLCB7XG4gICAgICBzcGVlZDogMi44LFxuICAgICAgdXBCb29zdDogMy40LFxuICAgICAgZ3Jhdml0eTogMy4yLFxuICAgICAgc2NhbGU6IDEuMjUsXG4gICAgICBsaWZlOiAxLjEsXG4gICAgICBzaGFwZTogJ3NwYXJrbGUnLFxuICAgICAgZW1pc3NpdmU6IHRydWUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmdyb3VwLnJlbW92ZShwLm1lc2gpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52ZWwueSAtPSBwLmdyYXZpdHkgKiBkdDtcbiAgICAgIHAubWVzaC5wb3NpdGlvbi5hZGRTY2FsZWRWZWN0b3IocC52ZWwsIGR0KTtcbiAgICAgIGlmIChwLm1lc2gucG9zaXRpb24ueSA8IDAuMDMpIHtcbiAgICAgICAgcC5tZXNoLnBvc2l0aW9uLnkgPSAwLjAzO1xuICAgICAgICBwLnZlbC55ID0gTWF0aC5hYnMocC52ZWwueSkgKiAwLjM1O1xuICAgICAgICBwLnZlbC54ICo9IDAuNzU7XG4gICAgICAgIHAudmVsLnogKj0gMC43NTtcbiAgICAgIH1cbiAgICAgIHAubWVzaC5yb3RhdGlvbi54ICs9IHAucm90VmVsLnggKiBkdDtcbiAgICAgIHAubWVzaC5yb3RhdGlvbi55ICs9IHAucm90VmVsLnkgKiBkdDtcbiAgICAgIHAubWVzaC5yb3RhdGlvbi56ICs9IHAucm90VmVsLnogKiBkdDtcblxuICAgICAgY29uc3QgdCA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBwLm1lc2guc2NhbGUuc2V0U2NhbGFyKHAuc3RhcnRTY2FsZSAqICgwLjM1ICsgMC42NSAqIHQpKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY2xlYXIoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICB0aGlzLmdyb3VwLnJlbW92ZShwLm1lc2gpO1xuICAgIH1cbiAgICB0aGlzLnBhcnRpY2xlcy5sZW5ndGggPSAwO1xuICB9XG59XG4iLCAiZXhwb3J0IGludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgc2NoZW1hVmVyc2lvbjogbnVtYmVyO1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgZGlzY292ZXJlZFNlY3JldHM6IHN0cmluZ1tdO1xuICBtdXRlZDogYm9vbGVhbjtcbn1cblxuY29uc3QgREVGQVVMVF9QUk9HUkVTUzogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBkaXNjb3ZlcmVkU2VjcmV0czogW10sXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ3Bhd3NfYW5kX2NsdXR0ZXJfcHJvZ3Jlc3NfdjEnO1xuY29uc3QgbWVtb3J5RmFsbGJhY2sgPSBuZXcgTWFwPHN0cmluZywgdW5rbm93bj4oKTtcblxuZnVuY3Rpb24gc2FmZUxvY2FsR2V0PFQ+KGtleTogc3RyaW5nKTogVCB8IG51bGwge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IHdpbmRvdy5sb2NhbFN0b3JhZ2UuZ2V0SXRlbShrZXkpO1xuICAgIHJldHVybiByYXcgPyAoSlNPTi5wYXJzZShyYXcpIGFzIFQpIDogbnVsbDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIChtZW1vcnlGYWxsYmFjay5nZXQoa2V5KSBhcyBUIHwgdW5kZWZpbmVkKSA/PyBudWxsO1xuICB9XG59XG5cbmZ1bmN0aW9uIHNhZmVMb2NhbFNldChrZXk6IHN0cmluZywgdmFsOiB1bmtub3duKTogdm9pZCB7XG4gIG1lbW9yeUZhbGxiYWNrLnNldChrZXksIHZhbCk7XG4gIHRyeSB7XG4gICAgd2luZG93LmxvY2FsU3RvcmFnZS5zZXRJdGVtKGtleSwgSlNPTi5zdHJpbmdpZnkodmFsKSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFNhbmRib3hlZCBpZnJhbWUgd2l0aG91dCBsb2NhbFN0b3JhZ2UgYWNjZXNzOyBtZW1vcnlGYWxsYmFjayByZXRhaW5zIHN0YXRlLlxuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUHJvZ3Jlc3MoKTogUHJvbWlzZTxTYXZlZFByb2dyZXNzPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgbGV0IHJhdzogdW5rbm93biA9IG51bGw7XG4gIHRyeSB7XG4gICAgaWYgKHN0b3JhZ2UpIHtcbiAgICAgIHJhdyA9IGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIHN0b3JhZ2UuZ2V0KFNUT1JBR0VfS0VZLCBudWxsKSxcbiAgICAgICAgbmV3IFByb21pc2U8bnVsbD4oKHJlc29sdmUpID0+IHNldFRpbWVvdXQoKCkgPT4gcmVzb2x2ZShudWxsKSwgNTAwKSksXG4gICAgICBdKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcmF3ID0gc2FmZUxvY2FsR2V0KFNUT1JBR0VfS0VZKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIHJhdyA9IG51bGw7XG4gIH1cblxuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9QUk9HUkVTUyk7XG4gIH1cbiAgY29uc3Qgb2JqID0gcmF3IGFzIFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz47XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShvYmouYmVzdFNjb3JlKSAmJiAob2JqLmJlc3RTY29yZSBhcyBudW1iZXIpID49IDAgPyAob2JqLmJlc3RTY29yZSBhcyBudW1iZXIpIDogMCxcbiAgICBkaXNjb3ZlcmVkU2VjcmV0czogQXJyYXkuaXNBcnJheShvYmouZGlzY292ZXJlZFNlY3JldHMpXG4gICAgICA/IG9iai5kaXNjb3ZlcmVkU2VjcmV0cy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIG11dGVkOiBCb29sZWFuKG9iai5tdXRlZCksXG4gIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlUHJvZ3Jlc3MoZGF0YTogU2F2ZWRQcm9ncmVzcyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHN0b3JhZ2Uuc2V0KFNUT1JBR0VfS0VZLCBkYXRhKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIGJlbG93XG4gICAgfVxuICB9XG4gIHNhZmVMb2NhbFNldChTVE9SQUdFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKGdldHRlcjogKCkgPT4gU2F2ZWRQcm9ncmVzcyk6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShcbiAgICAgICgpID0+ICh7IFtTVE9SQUdFX0tFWV06IGdldHRlcigpIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMDAwMCB9XG4gICAgKTtcbiAgfVxuICByZXR1cm4gKCkgPT4ge307XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaEdhbWVwYWQoXG4gIGFjdGl2ZTogYm9vbGVhbixcbiAgb25Mb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWRcbik6IHZvaWQge1xuICBpZiAoIWFjdGl2ZSkge1xuICAgIHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhudWxsKTtcbiAgICByZXR1cm47XG4gIH1cbiAgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKHtcbiAgICBkcGFkOiAnd2FzZCcsXG4gICAgYTogeyBsYWJlbDogJ0p1bXAnLCBrZXk6ICdTcGFjZScgfSxcbiAgICBiOiB7IGxhYmVsOiAnU3dhdCcsIGtleTogJ0tleUUnIH0sXG4gICAgeDogeyBsYWJlbDogJ1NuZWFrJywga2V5OiAnU2hpZnRMZWZ0JyB9LFxuICAgIHk6IHsgbGFiZWw6ICdNZW93Jywga2V5OiAnS2V5TScgfSxcbiAgICBsb29rOiBvbkxvb2ssXG4gIH0pO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIFNlY3JldFNwb3REZWYgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIEZsb2F0aW5nUG9wdXAge1xuICBlbDogSFRNTERpdkVsZW1lbnQ7XG4gIHdvcmxkUG9zOiBUSFJFRS5WZWN0b3IzO1xuICBhZ2U6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVVSSB7XG4gIHByaXZhdGUgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgYmVzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iZXN0JykhO1xuICBwcml2YXRlIGNvbWJvRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbWJvJykhO1xuICBwcml2YXRlIGNvbWJvTGFiZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29tYm8tbGFiZWwnKSE7XG4gIHByaXZhdGUgY29tYm9GaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbWJvLWZpbGwnKSE7XG4gIHByaXZhdGUgc2VjcmV0c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zZWNyZXRzJykhO1xuICBwcml2YXRlIHRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvYXN0JykhO1xuICBwcml2YXRlIHN0YXR1c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGF0dXMnKSE7XG4gIHByaXZhdGUgcG9wdXBzQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Zsb2F0aW5nLXBvcHVwcycpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBoZWxwTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBoZWxwU3BvdHNMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlbHAtc3BvdHMtbGlzdCcpITtcbiAgcHJpdmF0ZSBtdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaGVscEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGhlbHBDbG9zZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscC1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlc2V0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgcG9wdXBzOiBGbG9hdGluZ1BvcHVwW10gPSBbXTtcbiAgcHJpdmF0ZSBwcm9qVmVjID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcblxuICBjb25zdHJ1Y3RvcihoYW5kbGVyczoge1xuICAgIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICAgIG9uUmVzZXQ6ICgpID0+IHZvaWQ7XG4gICAgb25IZWxwVG9nZ2xlOiAob3BlbjogYm9vbGVhbikgPT4gdm9pZDtcbiAgICBpbml0aWFsTXV0ZWQ6IGJvb2xlYW47XG4gIH0pIHtcbiAgICB0aGlzLnNldE11dGVMYWJlbChoYW5kbGVycy5pbml0aWFsTXV0ZWQpO1xuXG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGhhbmRsZXJzLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gaGFuZGxlcnMub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlc2V0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaGFuZGxlcnMub25SZXNldCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5oZWxwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBoYW5kbGVycy5vbkhlbHBUb2dnbGUodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmhlbHBDbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgaGFuZGxlcnMub25IZWxwVG9nZ2xlKGZhbHNlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU291bmQgT24nO1xuICB9XG5cbiAgcHVibGljIGhpZGVUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaXNIZWxwT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywgZHVyYXRpb24gPSAyLjYpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gZHVyYXRpb247XG4gIH1cblxuICBwdWJsaWMgc3Bhd25Xb3JsZFBvcHVwKHRleHQ6IHN0cmluZywgd29ybGRQb3M6IFRIUkVFLlZlY3RvcjMsIGNvbG9yID0gJyNmZmRmNjYnKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBlbC5jbGFzc05hbWUgPSAnZmxvYXQtcG9wJztcbiAgICBlbC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgZWwuc3R5bGUuY29sb3IgPSBjb2xvcjtcbiAgICB0aGlzLnBvcHVwc0NvbnRhaW5lci5hcHBlbmRDaGlsZChlbCk7XG4gICAgdGhpcy5wb3B1cHMucHVzaCh7XG4gICAgICBlbCxcbiAgICAgIHdvcmxkUG9zOiB3b3JsZFBvcy5jbG9uZSgpLFxuICAgICAgYWdlOiAwLFxuICAgICAgZHVyYXRpb246IDEuMDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlU2VjcmV0Q2hlY2tsaXN0KHNwb3RzOiBTZWNyZXRTcG90RGVmW10pOiB2b2lkIHtcbiAgICB0aGlzLmhlbHBTcG90c0xpc3QuaW5uZXJIVE1MID0gc3BvdHNcbiAgICAgIC5tYXAoXG4gICAgICAgIChzKSA9PlxuICAgICAgICAgIGA8ZGl2IHN0eWxlPVwibWFyZ2luLWJvdHRvbTo0cHg7XCI+JHtzLmZvdW5kID8gJ1x1MjYwNScgOiAnXHUyNjA2J30gPHN0cm9uZz4ke3MubmFtZX08L3N0cm9uZz4gKCR7cy5yb29tfSkgXHUyMDE0IDxzcGFuIHN0eWxlPVwib3BhY2l0eTowLjg1XCI+JHtzLmZvdW5kID8gJ0Rpc2NvdmVyZWQhJyA6IHMuaGludH08L3NwYW4+PC9kaXY+YFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShcbiAgICBkdDogbnVtYmVyLFxuICAgIHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgICBjYW1lcmE6IFRIUkVFLkNhbWVyYSxcbiAgICB2aWV3cG9ydFc6IG51bWJlcixcbiAgICB2aWV3cG9ydEg6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc2NvcmUpO1xuICAgIHRoaXMuYmVzdEVsLnRleHRDb250ZW50ID0gYEJlc3Q6ICR7c3RhdGUuYmVzdFNjb3JlfWA7XG4gICAgdGhpcy5zZWNyZXRzRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zZWNyZXRzRm91bmR9LyR7c3RhdGUudG90YWxTZWNyZXRzfWA7XG5cbiAgICBpZiAoc3RhdGUuY29tYm8gPiAxICYmIHN0YXRlLmNvbWJvVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmNvbWJvRWwuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmNvbWJvTGFiZWxFbC50ZXh0Q29udGVudCA9IGB4JHtzdGF0ZS5jb21ib30gTWlzY2hpZWYhYDtcbiAgICAgIHRoaXMuY29tYm9GaWxsRWwuc3R5bGUudHJhbnNmb3JtID0gYHNjYWxlWCgke01hdGgubWluKDEsIHN0YXRlLmNvbWJvVGltZXIgLyA0LjApfSlgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbWJvRWwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudG9hc3RUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGFueUFsZXJ0ZWQgPSBzdGF0ZS5odW1hbnMuc29tZSgoaCkgPT4gaC5zdGF0ZSA9PT0gJ2FsZXJ0ZWQnKTtcbiAgICBjb25zdCBhbnlTdXMgPSBzdGF0ZS5odW1hbnMuc29tZSgoaCkgPT4gaC5zdXNwaWNpb24gPiAwLjM1KTtcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmIChhbnlBbGVydGVkKSB7XG4gICAgICAgIHRoaXMuc3RhdHVzRWwudGV4dENvbnRlbnQgPSAnU3BvdHRlZCEgUnVuIG9yIEhpZGUhJztcbiAgICAgICAgdGhpcy5zdGF0dXNFbC5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwgc2hvdyBhbGVydGVkJztcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuaGlkZGVuKSB7XG4gICAgICAgIHRoaXMuc3RhdHVzRWwudGV4dENvbnRlbnQgPSAnSGlkZGVuIGluIFNoYWRvd3MnO1xuICAgICAgICB0aGlzLnN0YXR1c0VsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBzaG93JztcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuY2FycnlpbmcpIHtcbiAgICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9IGBDYXJyeWluZyAke3N0YXRlLmNhcnJ5aW5nfSAoUSAvIFItQ2xpY2sgdG8gZHJvcClgO1xuICAgICAgICB0aGlzLnN0YXR1c0VsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBzaG93JztcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuc25lYWtpbmcpIHtcbiAgICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9ICdTbmVha2luZyBRdWlldGx5JztcbiAgICAgICAgdGhpcy5zdGF0dXNFbC5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwgc2hvdyc7XG4gICAgICB9IGVsc2UgaWYgKGFueVN1cykge1xuICAgICAgICB0aGlzLnN0YXR1c0VsLnRleHRDb250ZW50ID0gJ0h1bWFuIExvb2tpbmcgTmVhcmJ5Li4uJztcbiAgICAgICAgdGhpcy5zdGF0dXNFbC5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwgc2hvdyc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXR1c0VsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCc7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHVzRWwuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsJztcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wb3B1cHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBvcHVwc1tpXTtcbiAgICAgIHAuYWdlICs9IGR0O1xuICAgICAgaWYgKHAuYWdlID49IHAuZHVyYXRpb24pIHtcbiAgICAgICAgcC5lbC5yZW1vdmUoKTtcbiAgICAgICAgdGhpcy5wb3B1cHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHByb2cgPSBwLmFnZSAvIHAuZHVyYXRpb247XG4gICAgICB0aGlzLnByb2pWZWMuY29weShwLndvcmxkUG9zKTtcbiAgICAgIHRoaXMucHJvalZlYy55ICs9IHByb2cgKiAwLjg1O1xuICAgICAgdGhpcy5wcm9qVmVjLnByb2plY3QoY2FtZXJhKTtcblxuICAgICAgaWYgKHRoaXMucHJvalZlYy56ID4gMSkge1xuICAgICAgICBwLmVsLnN0eWxlLm9wYWNpdHkgPSAnMCc7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3Qgc3ggPSAodGhpcy5wcm9qVmVjLnggKiAwLjUgKyAwLjUpICogdmlld3BvcnRXO1xuICAgICAgY29uc3Qgc3kgPSAoLXRoaXMucHJvalZlYy55ICogMC41ICsgMC41KSAqIHZpZXdwb3J0SDtcbiAgICAgIHAuZWwuc3R5bGUubGVmdCA9IGAke3N4fXB4YDtcbiAgICAgIHAuZWwuc3R5bGUudG9wID0gYCR7c3l9cHhgO1xuICAgICAgcC5lbC5zdHlsZS5vcGFjaXR5ID0gU3RyaW5nKHByb2cgPiAwLjY1ID8gTWF0aC5tYXgoMCwgMSAtIChwcm9nIC0gMC42NSkgLyAwLjM1KSA6IDEpO1xuICAgICAgY29uc3Qgc2MgPSAwLjg1ICsgTWF0aC5zaW4oTWF0aC5taW4oMSwgcHJvZyAqIDMpICogTWF0aC5QSSAqIDAuNSkgKiAwLjI1O1xuICAgICAgcC5lbC5zdHlsZS50cmFuc2Zvcm0gPSBgdHJhbnNsYXRlKC01MCUsIC01MCUpIHNjYWxlKCR7c2N9KWA7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQVVBLEtBQUMsV0FBVztBQUVWO0FBU0EsVUFBSUEsZ0JBQWUsV0FBVztBQUM1QixhQUFLLEtBQUs7QUFBQSxNQUNaO0FBQ0EsTUFBQUEsY0FBYSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUt2QixNQUFNLFdBQVc7QUFDZixjQUFJLE9BQU8sUUFBUUM7QUFHbkIsZUFBSyxXQUFXO0FBR2hCLGVBQUssa0JBQWtCLENBQUM7QUFDeEIsZUFBSyxnQkFBZ0I7QUFHckIsZUFBSyxVQUFVLENBQUM7QUFDaEIsZUFBSyxTQUFTLENBQUM7QUFDZixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVU7QUFDZixlQUFLLGdCQUFnQjtBQUNyQixlQUFLLGFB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QUFBQSxNQUMzQyxFQUFFLE1BQU0sUUFBUSxHQUFHLFFBQVEsR0FBRyxNQUFNLEdBQUcsS0FBSyxPQUFPLFFBQVM7QUFBQSxNQUM1RCxFQUFFLE1BQU0sUUFBUSxHQUFHLFFBQVEsR0FBRyxNQUFNLEdBQUcsS0FBSyxPQUFPLFNBQVM7QUFBQSxNQUM1RCxFQUFFLE1BQU0sYUFBYSxHQUFHLFFBQVEsR0FBRyxNQUFNLEdBQUcsSUFBSTtBQUFBO0FBQUEsTUFHaEQsRUFBRSxNQUFNLGFBQWEsR0FBRyxPQUFPLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQSxNQUNqRCxFQUFFLE1BQU0sUUFBUSxHQUFHLE9BQU8sR0FBRyxNQUFNLEdBQUcsTUFBTTtBQUFBLE1BQzVDLEVBQUUsTUFBTSxRQUFRLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxNQUFNLE9BQU8sUUFBUztBQUFBLE1BQzNELEVBQUUsTUFBTSxRQUFRLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxHQUFLO0FBQUEsTUFDMUMsRUFBRSxNQUFNLGFBQWEsR0FBRyxNQUFNLEdBQUcsTUFBTSxHQUFHLEdBQUs7QUFBQTtBQUFBLE1BRy9DLEVBQUUsTUFBTSxRQUFRLEdBQUcsS0FBSyxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUEsTUFDekMsRUFBRSxNQUFNLE9BQU8sR0FBRyxNQUFNLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQSxNQUMxQyxFQUFFLE1BQU0sT0FBTyxHQUFHLEtBQUssR0FBRyxNQUFNLEdBQUcsTUFBTTtBQUFBLE1BQ3pDLEVBQUUsTUFBTSxVQUFVLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxNQUFNLE9BQU8sU0FBUztBQUFBLE1BQzdELEVBQUUsTUFBTSxRQUFRLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxPQUFPLE9BQU8sUUFBUztBQUFBLE1BQzVELEVBQUUsTUFBTSxhQUFhLEdBQUcsS0FBSyxHQUFHLE1BQU0sR0FBRyxNQUFNO0FBQUEsTUFDL0MsRUFBRSxNQUFNLGFBQWEsR0FBRyxLQUFLLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQTtBQUFBLE1BRy9DLEVBQUUsTUFBTSxhQUFhLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUEsTUFDL0MsRUFBRSxNQUFNLE9BQU8sR0FBRyxPQUFPLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxNQUMxQyxFQUFFLE1BQU0sUUFBUSxHQUFHLE9BQU8sR0FBRyxNQUFNLEdBQUcsSUFBTSxPQUFPLFNBQVM7QUFBQSxNQUM1RCxFQUFFLE1BQU0sVUFBVSxHQUFHLElBQU0sR0FBRyxNQUFNLEdBQUcsTUFBTSxPQUFPLFFBQVM7QUFBQSxNQUM3RCxFQUFFLE1BQU0sYUFBYSxHQUFHLElBQU0sR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLE1BQy9DLEVBQUUsTUFBTSxhQUFhLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUE7QUFBQSxNQUcvQyxFQUFFLE1BQU0sV0FBVyxHQUFHLEtBQUssR0FBRyxNQUFNLEdBQUcsS0FBSyxPQUFPLFFBQVM7QUFBQSxNQUM1RCxFQUFFLE1BQU0sV0FBVyxHQUFHLEtBQUssR0FBRyxNQUFNLEdBQUcsTUFBTSxPQUFPLFFBQVM7QUFBQSxNQUM3RCxFQUFFLE1BQU0sT0FBTyxHQUFHLEtBQUssR0FBRyxLQUFNLEdBQUcsSUFBSTtBQUFBLE1BQ3ZDLEVBQUUsTUFBTSxRQUFRLEdBQUcsTUFBTSxHQUFHLEtBQU0sR0FBRyxLQUFLLE9BQU8sU0FBUztBQUFBLE1BQzFELEVBQUUsTUFBTSxhQUFhLEdBQUcsTUFBTSxHQUFHLEtBQU0sR0FBRyxLQUFLO0FBQUEsTUFDL0MsRUFBRSxNQUFNLFFBQVEsR0FBRyxNQUFNLEdBQUcsTUFBTSxHQUFHLEtBQUssT0FBTyxTQUFTO0FBQUEsSUFDNUQ7QUFFQSxlQUFXLFFBQVEsQ0FBQyxHQUFHLFFBQVE7QUFDN0IsV0FBSyxXQUFXLEtBQUssRUFBRSxNQUFNLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsS0FBSztBQUFBLElBQ3JELENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFUSxXQUNOLE9BQ0EsTUFDQSxHQUNBLEdBQ0EsR0FDQSxVQUNNO0FBQ04sUUFBSTtBQUNKLFFBQUksY0FBYyxJQUFVLGNBQVEsTUFBTSxNQUFNLElBQUk7QUFDcEQsUUFBSSxVQUFVO0FBQ2QsUUFBSSxZQUFZO0FBQ2hCLFFBQUksU0FBUztBQUNiLFFBQUksYUFBYSxZQUFZO0FBQzdCLFFBQUksV0FBVztBQUNmLFFBQUksZUFBZTtBQUVuQixRQUFJLFNBQVMsVUFBVSxTQUFTLGVBQWUsU0FBUyxlQUFlLFNBQVMsT0FBTztBQUNyRixZQUFNLE1BQU0sS0FBSyxlQUFlLElBQUksSUFBSTtBQUN4QyxhQUFPLE1BQU0sSUFBSSxNQUFNLElBQUksSUFBVSxXQUFLLElBQVUsdUJBQWlCLEtBQUssS0FBSyxNQUFNLENBQUMsQ0FBQztBQUN2RixnQkFBVTtBQUNWLFVBQUksU0FBUyxRQUFRO0FBQ25CLG9CQUFZLElBQUksTUFBTSxNQUFNLElBQUk7QUFDaEMsaUJBQVM7QUFDVCxxQkFBYTtBQUFBLE1BQ2YsV0FBVyxTQUFTLGFBQWE7QUFDL0Isb0JBQVksSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUNoQyxpQkFBUztBQUNULHFCQUFhO0FBQUEsTUFDZixXQUFXLFNBQVMsYUFBYTtBQUMvQixvQkFBWSxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQ2hDLGlCQUFTO0FBQ1QscUJBQWE7QUFBQSxNQUNmLE9BQU87QUFDTCxvQkFBWSxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQ2hDLGlCQUFTO0FBQ1QscUJBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRixXQUFXLFNBQVMsUUFBUTtBQUMxQixpQkFBVztBQUNYLHFCQUFlO0FBQ2Ysa0JBQVk7QUFDWixlQUFTO0FBQ1QsWUFBTSxNQUFNLElBQVUsMkJBQXFCLEVBQUUsT0FBTyxZQUFZLFVBQVUsV0FBVyxJQUFJLENBQUM7QUFDMUYsYUFBTyxJQUFVLFdBQUssSUFBVSwwQkFBb0IsY0FBYyxDQUFDLEdBQUcsR0FBRztBQUN6RSxXQUFLLGFBQWE7QUFDbEIsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QixXQUFXLFNBQVMsUUFBUTtBQUMxQixrQkFBWSxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQ2hDLGVBQVM7QUFDVCxZQUFNLElBQUksSUFBVSxZQUFNO0FBQzFCLFlBQU0sUUFBUSxJQUFVO0FBQUEsUUFDdEIsSUFBVSxrQkFBWSxNQUFNLE1BQU0sSUFBSTtBQUFBLFFBQ3RDLElBQVUsMkJBQXFCLEVBQUUsT0FBTyxZQUFZLFVBQVUsV0FBVyxLQUFLLENBQUM7QUFBQSxNQUNqRjtBQUNBLFlBQU0sYUFBYTtBQUNuQixZQUFNLGdCQUFnQjtBQUN0QixRQUFFLElBQUksS0FBSztBQUNYLGFBQU87QUFBQSxJQUNULFdBQVcsU0FBUyxVQUFVO0FBQzVCLGtCQUFZLElBQUksTUFBTSxNQUFNLElBQUk7QUFDaEMsZUFBUztBQUNULFlBQU0sTUFBTSxJQUFVO0FBQUEsUUFDcEIsSUFBVSxrQkFBWSxNQUFNLE1BQU0sSUFBSTtBQUFBLFFBQ3RDLElBQVUsMkJBQXFCLEVBQUUsT0FBTyxZQUFZLFVBQVUsV0FBVyxJQUFJLENBQUM7QUFBQSxNQUNoRjtBQUNBLFVBQUksYUFBYTtBQUNqQixVQUFJLGdCQUFnQjtBQUNwQixhQUFPO0FBQUEsSUFDVCxXQUFXLFNBQVMsUUFBUTtBQUMxQixrQkFBWSxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQ2hDLGdCQUFVO0FBQ1YsZUFBUztBQUNULG1CQUFhLFlBQVk7QUFDekIsWUFBTSxPQUFPLElBQVU7QUFBQSxRQUNyQixJQUFVLHVCQUFpQixNQUFNLE1BQU0sTUFBTSxFQUFFO0FBQUEsUUFDL0MsSUFBVSwyQkFBcUIsRUFBRSxPQUFPLFlBQVksV0FBVyxLQUFLLENBQUM7QUFBQSxNQUN2RTtBQUNBLFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQjtBQUNyQixhQUFPO0FBQUEsSUFDVCxPQUFPO0FBRUwsa0JBQVksSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUNoQyxrQkFBWTtBQUNaLGVBQVM7QUFDVCxZQUFNLE9BQU8sSUFBVTtBQUFBLFFBQ3JCLElBQVUsa0JBQVksTUFBTSxNQUFNLElBQUk7QUFBQSxRQUN0QyxJQUFVLDJCQUFxQixFQUFFLE9BQU8sWUFBWSxTQUFVLFdBQVcsS0FBSyxDQUFDO0FBQUEsTUFDakY7QUFDQSxXQUFLLGFBQWE7QUFDbEIsV0FBSyxnQkFBZ0I7QUFDckIsYUFBTztBQUFBLElBQ1Q7QUFFQSxVQUFNLFNBQVMsS0FBSyxXQUFXLGVBQWUsWUFBWSxLQUFLO0FBRS9ELFFBQUksU0FBUyxVQUFVLFNBQVMsZUFBZSxTQUFTLGVBQWUsU0FBUyxPQUFPO0FBQ3JGLFlBQU0sVUFBVSxJQUFVLFlBQU07QUFDaEMsV0FBSyxTQUFTLElBQUksQ0FBQyxZQUFZO0FBQy9CLGNBQVEsSUFBSSxJQUFJO0FBQ2hCLGFBQU87QUFBQSxJQUNUO0FBRUEsU0FBSyxTQUFTLElBQUksR0FBRyxRQUFRLENBQUM7QUFDOUIsU0FBSyxNQUFNLElBQUksSUFBSTtBQUVuQixVQUFNLFNBQVMsT0FBTyxjQUFjLFFBQVEsRUFDekMsZUFBZSxHQUFHLFFBQVEsQ0FBQyxFQUMzQixpQkFBaUIsSUFBSSxFQUNyQixrQkFBa0IsSUFBSTtBQUN6QixVQUFNLE9BQU8sS0FBSyxNQUFNLGdCQUFnQixNQUFNO0FBQzlDLFVBQU0sVUFBVSxXQUNaLE9BQU8sYUFBYSxLQUFLLFlBQVksRUFBRSxlQUFlLElBQUksRUFBRSxXQUFXLEdBQUcsSUFDMUUsT0FBTyxhQUFhLE9BQU8sWUFBWSxHQUFHLFlBQVksR0FBRyxZQUFZLENBQUMsRUFDbkUsZUFBZSxJQUFJLEVBQ25CLFdBQVcsR0FBRztBQUNyQixZQUFRLG1CQUFtQixNQUFVO0FBQ3JDLFVBQU0sV0FBVyxLQUFLLE1BQU0sZUFBZSxTQUFTLElBQUk7QUFFeEQsU0FBSyxNQUFNLEtBQUs7QUFBQSxNQUNkLElBQUksUUFBUSxJQUFJLElBQUksS0FBSztBQUFBLE1BQ3pCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRO0FBQUEsTUFDUixTQUFTO0FBQUEsTUFDVCxVQUFVLElBQVUsY0FBUSxHQUFHLFFBQVEsQ0FBQztBQUFBLE1BQ3hDLFdBQVcsSUFBVSxpQkFBVztBQUFBLE1BQ2hDLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRU8sZ0JBQXNCO0FBQzNCLGVBQVcsS0FBSyxLQUFLLE9BQU87QUFDMUIsUUFBRSxTQUFTO0FBQ1gsUUFBRSxVQUFVO0FBQ1osUUFBRSxjQUFjO0FBQ2hCLFFBQUUsS0FBSyxVQUFVO0FBQ2pCLFFBQUUsU0FBUyxXQUFXLElBQUk7QUFDMUIsUUFBRSxLQUFLLFdBQVcsSUFBSTtBQUN0QixRQUFFLEtBQUssZUFBZSxFQUFFLEdBQUcsRUFBRSxTQUFTLEdBQUcsR0FBRyxFQUFFLFNBQVMsR0FBRyxHQUFHLEVBQUUsU0FBUyxFQUFFLEdBQUcsSUFBSTtBQUNqRixRQUFFLEtBQUssWUFBWSxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsRUFBRSxHQUFHLElBQUk7QUFDbkQsUUFBRSxLQUFLLFVBQVUsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsRUFBRSxHQUFHLElBQUk7QUFDM0MsUUFBRSxLQUFLLFVBQVUsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsRUFBRSxHQUFHLElBQUk7QUFDM0MsUUFBRSxLQUFLLFNBQVMsS0FBSyxFQUFFLFFBQVE7QUFDL0IsUUFBRSxLQUFLLFdBQVcsS0FBSyxFQUFFLFNBQVM7QUFBQSxJQUNwQztBQUNBLGVBQVcsS0FBSyxLQUFLLGdCQUFnQjtBQUNuQyxRQUFFLFdBQVc7QUFBQSxJQUNmO0FBQUEsRUFDRjtBQUFBLEVBRU8sY0FBYyxNQUFvQjtBQUN2QyxlQUFXLFFBQVEsS0FBSyxhQUFhO0FBQ25DLFVBQUksS0FBSyxhQUFhO0FBQ3BCLGNBQU0sT0FBTyxLQUFLLFlBQVksU0FBUyxDQUFDO0FBQ3hDLFlBQUksTUFBTTtBQUNSLGVBQUssU0FBUyxJQUFJLE9BQU87QUFDekIsZUFBSyxTQUFTLElBQUksT0FBTyxLQUFLLElBQUksT0FBTyxHQUFHLElBQUk7QUFDaEQsZUFBSyxVQUFVLENBQUMsS0FBSztBQUFBLFFBQ3ZCO0FBQ0EsY0FBTSxPQUFPLEtBQUssWUFBWSxTQUFTLENBQUM7QUFDeEMsWUFBSSxNQUFNO0FBQ1IsZ0JBQU0sTUFBTSxLQUFLO0FBQ2pCLGNBQUksVUFBVSxLQUFLLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxPQUFPLENBQUcsSUFBSTtBQUFBLFFBQ2xFO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQ0Y7OztBQzkzQkEsWUFBWUMsWUFBVztBQUN2QixTQUFTLGNBQUFDLG1CQUFrQjtBQWEzQixJQUFNLGFBQU4sTUFBaUI7QUFBQSxFQStCZixZQUNFLE9BQ08sS0FDQyxPQUNSO0FBRk87QUFDQztBQUVSLFNBQUssU0FBUyxLQUFLLElBQUksVUFBVSxDQUFDLENBQUM7QUFDbkMsU0FBSyxNQUFNLFNBQVMsS0FBSyxLQUFLLFFBQVE7QUFDdEMsU0FBSyxNQUFNLE9BQU8sU0FBUyxJQUFJLElBQUk7QUFDbkMsVUFBTSxJQUFJLEtBQUssS0FBSztBQUdwQixVQUFNLE9BQU87QUFDYixVQUFNLFVBQVUsSUFBSSxTQUFTO0FBQzdCLFVBQU0sVUFBVSxJQUFVLHNCQUFlLElBQUksVUFBVSxNQUFNLEtBQUssS0FBSyxNQUFNLFNBQVMsSUFBSSxNQUFNO0FBQ2hHLFlBQVEsUUFBUSxDQUFDLEtBQUssS0FBSyxDQUFDO0FBQzVCLFNBQUssVUFBVSxJQUFVLHlCQUFrQjtBQUFBLE1BQ3pDLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLE1BQVk7QUFBQSxJQUNkLENBQUM7QUFDRCxTQUFLLFdBQVcsSUFBVSxZQUFLLFNBQVMsS0FBSyxPQUFPO0FBQ3BELFNBQUssU0FBUyxTQUFTLElBQUk7QUFDM0IsU0FBSyxNQUFNLElBQUksS0FBSyxRQUFRO0FBRTVCLFVBQU0sVUFBVSxJQUFVLG9CQUFhLE1BQU0sTUFBTSxFQUFFO0FBQ3JELFlBQVEsUUFBUSxDQUFDLEtBQUssS0FBSyxDQUFDO0FBQzVCLFNBQUssV0FBVyxJQUFVLFlBQUssU0FBUyxLQUFLLE9BQU87QUFDcEQsU0FBSyxTQUFTLFNBQVMsSUFBSTtBQUMzQixTQUFLLE1BQU0sSUFBSSxLQUFLLFFBQVE7QUFHNUIsU0FBSyxjQUFjLFNBQVMsY0FBYyxRQUFRO0FBQ2xELFNBQUssWUFBWSxRQUFRO0FBQ3pCLFNBQUssWUFBWSxTQUFTO0FBQzFCLFNBQUssV0FBVyxLQUFLLFlBQVksV0FBVyxJQUFJO0FBQ2hELFNBQUssV0FBVyxJQUFVLHFCQUFjLEtBQUssV0FBVztBQUN4RCxTQUFLLFNBQVMsYUFBbUI7QUFDakMsU0FBSyxjQUFjLElBQVU7QUFBQSxNQUMzQixJQUFVLHNCQUFlLEVBQUUsS0FBSyxLQUFLLFVBQVUsYUFBYSxNQUFNLFdBQVcsTUFBTSxDQUFDO0FBQUEsSUFDdEY7QUFDQSxTQUFLLFlBQVksU0FBUyxJQUFJLEdBQUcsTUFBTSxDQUFDO0FBQ3hDLFNBQUssWUFBWSxNQUFNLElBQUksTUFBTSxNQUFNLElBQUk7QUFDM0MsU0FBSyxZQUFZLFVBQVU7QUFDM0IsU0FBSyxNQUFNLElBQUksS0FBSyxXQUFXO0FBQUEsRUFDakM7QUFBQSxFQTVDUztBQUFBLEVBQ0M7QUFBQSxFQWpDSCxRQUFRLElBQVUsYUFBTTtBQUFBLEVBQ3hCLFFBQW9CO0FBQUEsRUFDcEIsWUFBWTtBQUFBO0FBQUEsRUFDWixXQUFXLElBQVUsZUFBUTtBQUFBLEVBQzdCLE1BQU07QUFBQSxFQUVMLFFBQStCO0FBQUEsRUFDL0IsV0FBa0M7QUFBQSxFQUNsQyxZQUFtQztBQUFBLEVBQ25DLE9BQThCO0FBQUEsRUFDOUIsT0FBOEI7QUFBQSxFQUM5QixPQUE4QjtBQUFBLEVBQzlCLE9BQThCO0FBQUEsRUFFOUI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUVBLFVBQVU7QUFBQSxFQUNWLGFBQWE7QUFBQSxFQUNiLG9CQUEwQztBQUFBLEVBQzFDLG1CQUFtQjtBQUFBLEVBQ25CLGlCQUFpQjtBQUFBLEVBQ2pCLFlBQVk7QUFBQSxFQUNaLGlCQUFpQjtBQUFBLEVBa0R6QixNQUFhLE9BQXNCO0FBQ2pDLFVBQU0sU0FBUyxJQUFJQSxZQUFXO0FBQzlCLFVBQU0sT0FBTyxNQUFNLE9BQU8sVUFBVSxLQUFLLElBQUksUUFBUTtBQUNyRCxVQUFNLFFBQVEsS0FBSztBQUNuQixVQUFNLE1BQU0sSUFBVSxZQUFLLEVBQUUsY0FBYyxLQUFLO0FBQ2hELFFBQUksT0FBTyxTQUFTLElBQUksSUFBSSxDQUFDLEdBQUc7QUFDOUIsWUFBTSxTQUFTLEtBQUssSUFBSSxJQUFJO0FBQUEsSUFDOUI7QUFDQSxVQUFNLFNBQVMsQ0FBQyxRQUFRO0FBQ3RCLFVBQUssSUFBbUIsUUFBUTtBQUM5QixZQUFJLGFBQWE7QUFDakIsWUFBSSxnQkFBZ0I7QUFBQSxNQUN0QjtBQUFBLElBQ0YsQ0FBQztBQUNELFNBQUssUUFBUTtBQUNiLFNBQUssTUFBTSxJQUFJLEtBQUs7QUFFcEIsU0FBSyxXQUFXLE1BQU0sZ0JBQWdCLFVBQVUsS0FBSztBQUNyRCxTQUFLLFlBQVksTUFBTSxnQkFBZ0IsV0FBVyxLQUFLO0FBQ3ZELFNBQUssT0FBTyxNQUFNLGdCQUFnQixNQUFNLEtBQUs7QUFDN0MsU0FBSyxPQUFPLE1BQU0sZ0JBQWdCLE1BQU0sS0FBSztBQUM3QyxTQUFLLE9BQU8sTUFBTSxnQkFBZ0IsTUFBTSxLQUFLO0FBQzdDLFNBQUssT0FBTyxNQUFNLGdCQUFnQixNQUFNLEtBQUs7QUFBQSxFQUMvQztBQUFBLEVBRU8sVUFBVSxLQUEwQjtBQUN6QyxVQUFNLElBQUksS0FBSyxTQUFTLFdBQVcsR0FBRztBQUN0QyxRQUFJLElBQUksT0FBTyxLQUFLLFVBQVUsV0FBVztBQUN2QyxXQUFLLG9CQUFvQixJQUFJLE1BQU07QUFDbkMsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxRQUFRO0FBQ2IsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLFdBQVcsSUFBSTtBQUFBLElBQ2hEO0FBQUEsRUFDRjtBQUFBLEVBRU8sUUFBYztBQUNuQixTQUFLLFNBQVMsS0FBSyxLQUFLLElBQUksVUFBVSxDQUFDLENBQUM7QUFDeEMsU0FBSyxNQUFNLFNBQVMsS0FBSyxLQUFLLFFBQVE7QUFDdEMsU0FBSyxVQUFVO0FBQ2YsU0FBSyxRQUFRO0FBQ2IsU0FBSyxZQUFZO0FBQ2pCLFNBQUssYUFBYTtBQUNsQixTQUFLLG9CQUFvQjtBQUN6QixTQUFLLGlCQUFpQjtBQUN0QixTQUFLLGNBQWM7QUFBQSxFQUNyQjtBQUFBLEVBRU8sT0FDTCxJQUNBLFdBQ0EsY0FDQSxnQkFDQSxvQkFDQSxrQkFDQSxnQkFDdUM7QUFDdkMsUUFBSSxTQUFTO0FBQ2IsUUFBSSxVQUFVO0FBRWQsVUFBTSxXQUFXLElBQVUsZUFBUSxFQUFFLFdBQVcsV0FBVyxLQUFLLFFBQVE7QUFDeEUsYUFBUyxJQUFJO0FBQ2IsVUFBTSxPQUFPLFNBQVMsT0FBTztBQUc3QixVQUFNLGlCQUFpQixpQkFBaUIsS0FBSyxJQUFJLFdBQVcsT0FBTyxLQUFLLElBQUk7QUFDNUUsUUFBSSxTQUFTO0FBRWIsUUFBSSxDQUFDLGdCQUFnQixDQUFDLG9CQUFvQixPQUFPLGdCQUFnQjtBQUMvRCxZQUFNLE1BQU0sSUFBVSxlQUFRLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxHQUFHLEtBQUssSUFBSSxLQUFLLEdBQUcsQ0FBQztBQUN2RSxZQUFNLE1BQU0sT0FBTyxPQUFRLFNBQVMsTUFBTSxFQUFFLGFBQWEsSUFBSSxJQUFJO0FBQ2pFLFlBQU0sUUFBUSxLQUFLLEtBQVcsaUJBQVUsTUFBTSxJQUFJLElBQUksR0FBRyxHQUFHLElBQUksQ0FBQyxDQUFDO0FBQ2xFLFlBQU0sU0FBUyxTQUFTLEtBQUssSUFBSSxTQUFTLE9BQU8sUUFBUSxpQkFBaUIsT0FBTztBQUNqRixVQUFJLFFBQVE7QUFDVixjQUFNLFVBQVUsSUFBVSxlQUFRLEtBQUssU0FBUyxHQUFHLEtBQUssS0FBSyxTQUFTLENBQUM7QUFDdkUsY0FBTSxXQUFXLElBQVUsZUFBUSxVQUFVLEdBQUcsVUFBVSxJQUFJLE1BQU0sVUFBVSxDQUFDO0FBQy9FLGlCQUFTLGVBQWUsU0FBUyxRQUFRO0FBQUEsTUFDM0M7QUFBQSxJQUNGO0FBRUEsUUFBSSxRQUFRO0FBQ1YsWUFBTSxPQUFPLHFCQUFxQixPQUFPLGlCQUFpQixPQUFPO0FBQ2pFLFdBQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksT0FBTyxFQUFFO0FBQ3ZELFdBQUssaUJBQWlCO0FBQ3RCLFVBQUksS0FBSyxhQUFhLEtBQUssS0FBSyxVQUFVLFdBQVc7QUFDbkQsYUFBSyxRQUFRO0FBQ2IsYUFBSyxNQUFNLEtBQUssZUFBZSxNQUFNLEdBQUc7QUFBQSxNQUMxQyxXQUFXLEtBQUssWUFBWSxRQUFRLEtBQUssVUFBVSxVQUFVO0FBQzNELGFBQUssUUFBUTtBQUNiLGFBQUssb0JBQW9CLFVBQVUsTUFBTTtBQUN6QyxhQUFLLG1CQUFtQjtBQUFBLE1BQzFCO0FBQUEsSUFDRixPQUFPO0FBQ0wsVUFBSSxLQUFLLFVBQVUsV0FBVztBQUM1QixhQUFLLGtCQUFrQjtBQUN2QixZQUFJLEtBQUssa0JBQWtCLEdBQUc7QUFDNUIsZUFBSyxRQUFRO0FBQ2IsZUFBSyxZQUFZO0FBQ2pCLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksT0FBTyxFQUFFO0FBQ3ZELFlBQUksS0FBSyxVQUFVLGVBQWU7QUFDaEMsZUFBSyxvQkFBb0I7QUFDekIsY0FBSSxLQUFLLG9CQUFvQixHQUFHO0FBQzlCLGlCQUFLLFFBQVE7QUFDYixpQkFBSyxvQkFBb0I7QUFBQSxVQUMzQjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUdBLFFBQUksWUFBa0M7QUFDdEMsUUFBSSxZQUFZLEtBQUssSUFBSTtBQUV6QixRQUFJLEtBQUssVUFBVSxXQUFXO0FBQzVCLGtCQUFZO0FBQ1osa0JBQVksS0FBSyxJQUFJLFFBQVE7QUFDN0IsVUFBSSxPQUFPLFFBQVEsS0FBSyxJQUFJLFVBQVUsSUFBSSxLQUFLLFNBQVMsQ0FBQyxJQUFJLE1BQU07QUFDakUsaUJBQVM7QUFBQSxNQUNYO0FBQUEsSUFDRixXQUFXLEtBQUssVUFBVSxpQkFBaUIsS0FBSyxtQkFBbUI7QUFDakUsa0JBQVksS0FBSztBQUNqQixrQkFBWSxLQUFLLElBQUksUUFBUTtBQUFBLElBQy9CLE9BQU87QUFDTCxVQUFJLEtBQUssYUFBYSxHQUFHO0FBQ3ZCLGFBQUssY0FBYztBQUFBLE1BQ3JCLE9BQU87QUFDTCxvQkFBWSxLQUFLLElBQUksVUFBVSxLQUFLLE9BQU87QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFFQSxRQUFJLFNBQVM7QUFDYixRQUFJLFdBQVc7QUFDYixZQUFNLEtBQUssVUFBVSxJQUFJLEtBQUssU0FBUztBQUN2QyxZQUFNLEtBQUssVUFBVSxJQUFJLEtBQUssU0FBUztBQUN2QyxZQUFNLElBQUksS0FBSyxNQUFNLElBQUksRUFBRTtBQUMzQixVQUFJLElBQUksTUFBTTtBQUNaLGlCQUFTO0FBQ1QsY0FBTSxPQUFPLEtBQUssSUFBSSxHQUFHLFlBQVksRUFBRTtBQUN2QyxhQUFLLFNBQVMsS0FBTSxLQUFLLElBQUs7QUFDOUIsYUFBSyxTQUFTLEtBQU0sS0FBSyxJQUFLO0FBQzlCLGNBQU0sYUFBYSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQ3BDLFlBQUksT0FBTyxhQUFhLEtBQUs7QUFDN0IsZUFBTyxPQUFPLEtBQUssR0FBSSxTQUFRLEtBQUssS0FBSztBQUN6QyxlQUFPLE9BQU8sQ0FBQyxLQUFLLEdBQUksU0FBUSxLQUFLLEtBQUs7QUFDMUMsYUFBSyxPQUFPLE9BQU8sS0FBSyxJQUFJLEdBQUcsTUFBTSxFQUFFO0FBQUEsTUFDekMsV0FBVyxLQUFLLFVBQVUsVUFBVTtBQUNsQyxhQUFLLFdBQVcsS0FBSyxVQUFVLEtBQUssS0FBSyxJQUFJLFVBQVU7QUFDdkQsYUFBSyxhQUFhLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxNQUMxQztBQUFBLElBQ0Y7QUFFQSxTQUFLLE1BQU0sU0FBUyxLQUFLLEtBQUssUUFBUTtBQUN0QyxTQUFLLE1BQU0sU0FBUyxJQUFJLEtBQUs7QUFFN0IsU0FBSyxhQUFhLElBQUksTUFBTTtBQUM1QixTQUFLLGNBQWM7QUFFbkIsV0FBTyxFQUFFLFFBQVEsUUFBUTtBQUFBLEVBQzNCO0FBQUEsRUFFUSxhQUFhLElBQVksUUFBdUI7QUFDdEQsUUFBSSxDQUFDLEtBQUssTUFBTztBQUNqQixRQUFJLFFBQVE7QUFDVixXQUFLLGFBQWEsTUFBTSxLQUFLLFVBQVUsWUFBWSxLQUFLO0FBQUEsSUFDMUQ7QUFDQSxVQUFNLFFBQVEsU0FBUyxLQUFLLElBQUksS0FBSyxTQUFTLEtBQUssS0FBSyxVQUFVLFlBQVksT0FBTyxRQUFRO0FBRTdGLFFBQUksS0FBSyxRQUFRLEtBQUssTUFBTTtBQUMxQixXQUFLLEtBQUssU0FBUyxJQUFJO0FBQ3ZCLFdBQUssS0FBSyxTQUFTLElBQUksQ0FBQztBQUFBLElBQzFCO0FBQ0EsUUFBSSxLQUFLLFFBQVEsS0FBSyxNQUFNO0FBQzFCLFVBQUksS0FBSyxVQUFVLFdBQVc7QUFFNUIsYUFBSyxLQUFLLFNBQVMsSUFBSSxPQUFPLEtBQUssSUFBSSxLQUFLLFlBQVksR0FBRyxJQUFJO0FBQy9ELGFBQUssS0FBSyxTQUFTLElBQUksT0FBTyxLQUFLLElBQUksS0FBSyxZQUFZLEdBQUcsSUFBSTtBQUFBLE1BQ2pFLE9BQU87QUFDTCxhQUFLLEtBQUssU0FBUyxJQUFJLENBQUMsUUFBUTtBQUNoQyxhQUFLLEtBQUssU0FBUyxJQUFJLFFBQVE7QUFBQSxNQUNqQztBQUFBLElBQ0Y7QUFDQSxRQUFJLEtBQUssVUFBVTtBQUNqQixXQUFLLFNBQVMsU0FBUyxJQUFJLFFBQVEsU0FBUyxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssU0FBUyxDQUFDLElBQUksT0FBTztBQUFBLElBQzFGO0FBQ0EsUUFBSSxLQUFLLFdBQVc7QUFDbEIsV0FBSyxVQUFVLFNBQVMsSUFBSSxLQUFLLFVBQVUsZ0JBQWdCLEtBQUssSUFBSSxZQUFZLElBQUksSUFBSSxJQUFLLElBQUksT0FBTztBQUFBLElBQzFHO0FBQUEsRUFDRjtBQUFBLEVBRVEsZ0JBQXNCO0FBQzVCLFFBQUksS0FBSyxVQUFVLFdBQVc7QUFDNUIsV0FBSyxRQUFRLE1BQU0sT0FBTyxRQUFRO0FBQ2xDLFdBQUssUUFBUSxVQUFVO0FBQUEsSUFDekIsV0FBVyxLQUFLLFlBQVksTUFBTTtBQUNoQyxXQUFLLFFBQVEsTUFBTSxPQUFPLFFBQVE7QUFDbEMsV0FBSyxRQUFRLFVBQVU7QUFBQSxJQUN6QixPQUFPO0FBQ0wsV0FBSyxRQUFRLE1BQU0sT0FBTyxRQUFRO0FBQ2xDLFdBQUssUUFBUSxVQUFVO0FBQUEsSUFDekI7QUFFQSxVQUFNLFdBQ0osS0FBSyxVQUFVLFlBQ1gsTUFDQSxLQUFLLFlBQVksT0FDakIsTUFDQTtBQUVOLFNBQUssWUFBWSxVQUFVLGFBQWE7QUFDeEMsUUFBSSxZQUFZLGFBQWEsS0FBSyxnQkFBZ0I7QUFDaEQsV0FBSyxpQkFBaUI7QUFDdEIsWUFBTSxNQUFNLEtBQUs7QUFDakIsVUFBSSxVQUFVLEdBQUcsR0FBRyxLQUFLLEdBQUc7QUFDNUIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbEMsVUFBSSxZQUFZLGFBQWEsTUFBTSxZQUFZO0FBQy9DLFVBQUksS0FBSztBQUNULFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUNYLFVBQUksWUFBWTtBQUNoQixVQUFJLGVBQWU7QUFDbkIsVUFBSSxTQUFTLFVBQVUsSUFBSSxFQUFFO0FBQzdCLFdBQUssU0FBUyxjQUFjO0FBQUEsSUFDOUI7QUFBQSxFQUNGO0FBQ0Y7QUFFTyxJQUFNLGVBQU4sTUFBbUI7QUFBQSxFQUNoQixTQUF1QixDQUFDO0FBQUEsRUFFaEMsWUFBWSxPQUFvQixPQUFxQjtBQUNuRCxVQUFNLE9BQU8sSUFBSTtBQUFBLE1BQ2Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxNQUFNO0FBQUEsUUFDTixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsVUFDVCxJQUFVLGVBQVEsS0FBSyxHQUFHLEdBQUc7QUFBQSxVQUM3QixJQUFVLGVBQVEsTUFBTSxHQUFHLEdBQUc7QUFBQSxVQUM5QixJQUFVLGVBQVEsTUFBTSxHQUFHLEdBQUc7QUFBQSxVQUM5QixJQUFVLGVBQVEsTUFBTSxHQUFHLElBQUk7QUFBQSxRQUNqQztBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1AsUUFBUyxLQUFLLEtBQUssS0FBTTtBQUFBLFFBQ3pCLFVBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFFQSxVQUFNLE1BQU0sSUFBSTtBQUFBLE1BQ2Q7QUFBQSxNQUNBO0FBQUEsUUFDRSxNQUFNO0FBQUEsUUFDTixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsVUFDVCxJQUFVLGVBQVEsS0FBSyxHQUFHLElBQUk7QUFBQSxVQUM5QixJQUFVLGVBQVEsS0FBSyxHQUFHLElBQUk7QUFBQSxVQUM5QixJQUFVLGVBQVEsS0FBSyxHQUFHLElBQUk7QUFBQSxVQUM5QixJQUFVLGVBQVEsS0FBSyxHQUFHLElBQUk7QUFBQSxRQUNoQztBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1AsUUFBUyxLQUFLLEtBQUssS0FBTTtBQUFBLFFBQ3pCLFVBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFFQSxTQUFLLE9BQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxFQUM1QjtBQUFBLEVBRUEsTUFBYSxVQUF5QjtBQUNwQyxVQUFNLFFBQVEsSUFBSSxLQUFLLE9BQU8sSUFBSSxDQUFDLE1BQU0sRUFBRSxLQUFLLENBQUMsQ0FBQztBQUFBLEVBQ3BEO0FBQUEsRUFFTyxZQUFZLEtBQTBCO0FBQzNDLGVBQVcsS0FBSyxLQUFLLFFBQVE7QUFDM0IsUUFBRSxVQUFVLEdBQUc7QUFBQSxJQUNqQjtBQUFBLEVBQ0Y7QUFBQSxFQUVPLFFBQWM7QUFDbkIsZUFBVyxLQUFLLEtBQUssT0FBUSxHQUFFLE1BQU07QUFBQSxFQUN2QztBQUFBLEVBRU8sT0FDTCxJQUNBLFdBQ0EsY0FDQSxnQkFDQSxvQkFDQSxrQkFDQSxnQkFDdUM7QUFDdkMsUUFBSSxTQUFTO0FBQ2IsUUFBSSxVQUFVO0FBQ2QsZUFBVyxLQUFLLEtBQUssUUFBUTtBQUMzQixZQUFNLE1BQU0sRUFBRTtBQUFBLFFBQ1o7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQ0EsVUFBSSxJQUFJLE9BQVEsVUFBUztBQUN6QixVQUFJLElBQUksUUFBUyxXQUFVO0FBQUEsSUFDN0I7QUFDQSxXQUFPLEVBQUUsUUFBUSxRQUFRO0FBQUEsRUFDM0I7QUFBQSxFQUVPLFVBQXVCO0FBQzVCLFdBQU8sS0FBSyxPQUFPLElBQUksQ0FBQyxPQUFPO0FBQUEsTUFDN0IsTUFBTSxFQUFFLElBQUk7QUFBQSxNQUNaLE9BQU8sRUFBRTtBQUFBLE1BQ1QsV0FBVyxPQUFPLEVBQUUsVUFBVSxRQUFRLENBQUMsQ0FBQztBQUFBLE1BQ3hDLEdBQUcsT0FBTyxFQUFFLFNBQVMsRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBLE1BQ2pDLEdBQUcsT0FBTyxFQUFFLFNBQVMsRUFBRSxRQUFRLENBQUMsQ0FBQztBQUFBLElBQ25DLEVBQUU7QUFBQSxFQUNKO0FBQ0Y7OztBQ2xhQSxZQUFZQyxZQUFXO0FBQ3ZCLE9BQU9DLGFBQVk7QUFDbkIsU0FBUyxjQUFBQyxtQkFBa0I7QUFjcEIsSUFBTSxtQkFBTixNQUF1QjtBQUFBLEVBcUM1QixZQUNFLE9BQ1EsT0FDQSxPQUNBLFdBQ1I7QUFIUTtBQUNBO0FBQ0E7QUFFUixTQUFLLE1BQU0sT0FBTztBQUNsQixTQUFLLE1BQU0sU0FBUyxLQUFLLEtBQUssUUFBUTtBQUN0QyxVQUFNLElBQUksS0FBSyxLQUFLO0FBRXBCLFNBQUssWUFBWSxTQUFTLElBQUksR0FBRyxNQUFNLElBQUk7QUFDM0MsU0FBSyxNQUFNLElBQUksS0FBSyxXQUFXO0FBRy9CLFVBQU0sU0FBUyxJQUFVLG9CQUFhLE1BQU0sTUFBTSxJQUFJLEdBQUcsTUFBTSxHQUFHO0FBQ2xFLFdBQU8sUUFBUSxDQUFDLEtBQUssS0FBSyxDQUFDO0FBQzNCLFVBQU0sU0FBUyxJQUFVLHlCQUFrQjtBQUFBLE1BQ3pDLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLFNBQVM7QUFBQSxNQUNULE1BQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxJQUNkLENBQUM7QUFDRCxTQUFLLFVBQVUsSUFBVSxZQUFLLFFBQVEsTUFBTTtBQUM1QyxTQUFLLFFBQVEsU0FBUyxJQUFJLEdBQUcsTUFBTSxJQUFJO0FBQ3ZDLFNBQUssUUFBUSxVQUFVO0FBQ3ZCLFNBQUssTUFBTSxJQUFJLEtBQUssT0FBTztBQUczQixVQUFNLFlBQVksSUFBVSxzQkFBZSxNQUFNLEVBQUU7QUFDbkQsY0FBVSxRQUFRLENBQUMsS0FBSyxLQUFLLENBQUM7QUFDOUIsVUFBTSxZQUFZLElBQVUseUJBQWtCO0FBQUEsTUFDNUMsT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLElBQ2QsQ0FBQztBQUNELFNBQUssYUFBYSxJQUFVLFlBQUssV0FBVyxTQUFTO0FBQ3JELFNBQUssV0FBVyxTQUFTLElBQUk7QUFDN0IsVUFBTSxJQUFJLEtBQUssVUFBVTtBQUV6QixTQUFLLGFBQWEsS0FBSyxNQUFNLDBCQUEwQixJQUFJO0FBQzNELFNBQUssV0FBVyxlQUFlLE1BQU0sTUFBTSxJQUFJO0FBQy9DLFNBQUssV0FBVyxtQkFBbUIsSUFBSTtBQUN2QyxTQUFLLFdBQVcsc0JBQXVCLEtBQUssS0FBSyxLQUFNLEdBQUc7QUFDMUQsU0FBSyxXQUFXLHNCQUF1QixLQUFLLEtBQUssS0FBTSxHQUFHO0FBRTFELFVBQU0sU0FBU0QsUUFBTyxjQUFjLHVCQUF1QixFQUFFO0FBQUEsTUFDM0QsS0FBSyxTQUFTO0FBQUEsTUFDZCxLQUFLLFNBQVMsSUFBSSxLQUFLLFNBQVMsS0FBSztBQUFBLE1BQ3JDLEtBQUssU0FBUztBQUFBLElBQ2hCO0FBQ0EsU0FBSyxPQUFPLEtBQUssTUFBTSxnQkFBZ0IsTUFBTTtBQUM3QyxVQUFNLFVBQVVBLFFBQU8sYUFBYSxRQUFRLEtBQUssWUFBWSxLQUFLLE1BQU0sRUFDckUsbUJBQW1CLE1BQVU7QUFDaEMsU0FBSyxXQUFXLEtBQUssTUFBTSxlQUFlLFNBQVMsS0FBSyxJQUFJO0FBQUEsRUFDOUQ7QUFBQSxFQXREVTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUF4Q0gsUUFBUSxJQUFVLGFBQU07QUFBQSxFQUN4QixXQUFXLElBQVUsZUFBUSxNQUFNLE1BQU0sR0FBRztBQUFBLEVBQzVDLFdBQVcsSUFBVSxlQUFRO0FBQUEsRUFDN0IsTUFBTSxLQUFLLEtBQUs7QUFBQSxFQUNoQixXQUFXO0FBQUEsRUFDWCxXQUFXO0FBQUEsRUFDWCxZQUFZO0FBQUEsRUFDWixjQUFjLElBQVUsZ0JBQVM7QUFBQSxFQUVoQyxZQUFtQztBQUFBLEVBQ25DLFlBQW1DO0FBQUEsRUFDbkMsWUFBbUM7QUFBQSxFQUNuQyxZQUFtQztBQUFBLEVBQ25DLGVBQXNDO0FBQUEsRUFDdEMsUUFBK0I7QUFBQSxFQUMvQixRQUErQjtBQUFBLEVBQy9CLFFBQStCO0FBQUEsRUFDL0IsUUFBK0I7QUFBQSxFQUMvQjtBQUFBLEVBQ0E7QUFBQSxFQUVBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUVBLFlBQVk7QUFBQSxFQUNaLFlBQVk7QUFBQSxFQUNaLGNBQWM7QUFBQSxFQUNkLGtCQUFrQjtBQUFBLEVBQ2xCLGNBQWM7QUFBQSxFQUNkLGdCQUFnQjtBQUFBLEVBQ2hCLGlCQUFpQjtBQUFBLEVBRVIsU0FBUztBQUFBLEVBQ1QsYUFBYTtBQUFBLEVBNEQ5QixNQUFhLFlBQTJCO0FBQ3RDLFVBQU0sU0FBUyxJQUFJQyxZQUFXO0FBQzlCLFVBQU0sT0FBTyxNQUFNLE9BQU8sVUFBVSwwQkFBMEI7QUFDOUQsVUFBTSxRQUFRLEtBQUs7QUFHbkIsVUFBTSxNQUFNLElBQVUsWUFBSyxFQUFFLGNBQWMsS0FBSztBQUNoRCxRQUFJLE9BQU8sU0FBUyxJQUFJLElBQUksQ0FBQyxHQUFHO0FBQzlCLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSTtBQUFBLElBQzlCO0FBRUEsVUFBTSxTQUFTLENBQUMsUUFBUTtBQUN0QixVQUFLLElBQW1CLFFBQVE7QUFDOUIsWUFBSSxhQUFhO0FBQ2pCLFlBQUksZ0JBQWdCO0FBQUEsTUFDdEI7QUFBQSxJQUNGLENBQUM7QUFFRCxTQUFLLFlBQVk7QUFDakIsU0FBSyxNQUFNLElBQUksS0FBSztBQUVwQixTQUFLLFlBQVksTUFBTSxnQkFBZ0IsV0FBVyxLQUFLO0FBQ3ZELFNBQUssWUFBWSxNQUFNLGdCQUFnQixXQUFXLEtBQUs7QUFDdkQsU0FBSyxZQUFZLE1BQU0sZ0JBQWdCLFdBQVcsS0FBSztBQUN2RCxTQUFLLGVBQWUsTUFBTSxnQkFBZ0IsY0FBYyxLQUFLO0FBQzdELFNBQUssUUFBUSxNQUFNLGdCQUFnQixPQUFPLEtBQUs7QUFDL0MsU0FBSyxRQUFRLE1BQU0sZ0JBQWdCLE9BQU8sS0FBSztBQUMvQyxTQUFLLFFBQVEsTUFBTSxnQkFBZ0IsT0FBTyxLQUFLO0FBQy9DLFNBQUssUUFBUSxNQUFNLGdCQUFnQixPQUFPLEtBQUs7QUFBQSxFQUNqRDtBQUFBLEVBRU8sU0FBUyxLQUFvQixLQUFvQjtBQUN0RCxTQUFLLFNBQVMsS0FBSyxHQUFHO0FBQ3RCLFNBQUssU0FBUyxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQ3pCLFFBQUksUUFBUSxPQUFXLE1BQUssTUFBTTtBQUNsQyxTQUFLLEtBQUssNEJBQTRCO0FBQUEsTUFDcEMsR0FBRyxLQUFLLFNBQVM7QUFBQSxNQUNqQixHQUFHLEtBQUssU0FBUyxJQUFJLEtBQUssU0FBUyxLQUFLO0FBQUEsTUFDeEMsR0FBRyxLQUFLLFNBQVM7QUFBQSxJQUNuQixDQUFDO0FBQ0QsU0FBSyxLQUFLO0FBQUEsTUFDUjtBQUFBLFFBQ0UsR0FBRyxLQUFLLFNBQVM7QUFBQSxRQUNqQixHQUFHLEtBQUssU0FBUyxJQUFJLEtBQUssU0FBUyxLQUFLO0FBQUEsUUFDeEMsR0FBRyxLQUFLLFNBQVM7QUFBQSxNQUNuQjtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQ0EsU0FBSyxNQUFNLFNBQVMsS0FBSyxLQUFLLFFBQVE7QUFDdEMsU0FBSyxNQUFNLFNBQVMsSUFBSSxLQUFLO0FBQUEsRUFDL0I7QUFBQSxFQUVPLGNBQW9CO0FBQ3pCLFFBQUksS0FBSyxZQUFZLEtBQU07QUFDM0IsU0FBSyxZQUFZO0FBQ2pCLFNBQUssTUFBTSxLQUFLLFFBQVEsTUFBTSxFQUFFO0FBRWhDLFVBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQzlCLFVBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxHQUFHO0FBQzlCLFNBQUssU0FBUyxLQUFLLE9BQU87QUFDMUIsU0FBSyxTQUFTLEtBQUssT0FBTztBQUFBLEVBQzVCO0FBQUEsRUFFTyxtQkFBeUI7QUFDOUIsU0FBSyxpQkFBaUI7QUFDdEIsU0FBSyxNQUFNLEtBQUssUUFBUSxNQUFNLEdBQUc7QUFBQSxFQUNuQztBQUFBLEVBRU8sZ0JBQStCO0FBQ3BDLFdBQU8sSUFBVTtBQUFBLE1BQ2YsS0FBSyxTQUFTLElBQUksS0FBSyxJQUFJLEtBQUssR0FBRyxJQUFJO0FBQUEsTUFDdkMsS0FBSyxTQUFTLEtBQUssS0FBSyxXQUFXLE9BQU87QUFBQSxNQUMxQyxLQUFLLFNBQVMsSUFBSSxLQUFLLElBQUksS0FBSyxHQUFHLElBQUk7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7QUFBQSxFQUVPLHVCQUF1QixPQUFnQztBQUM1RCxRQUFJLENBQUMsS0FBSyxTQUFVLFFBQU87QUFDM0IsZUFBVyxLQUFLLE9BQU87QUFDckIsVUFDRSxFQUFFLG1CQUFtQixVQUNyQixLQUFLLFNBQVMsS0FBSyxFQUFFLE9BQU8sUUFDNUIsS0FBSyxTQUFTLEtBQUssRUFBRSxPQUFPLFFBQzVCLEtBQUssU0FBUyxLQUFLLEVBQUUsT0FBTyxRQUM1QixLQUFLLFNBQVMsS0FBSyxFQUFFLE9BQU8sUUFDNUIsS0FBSyxTQUFTLElBQUksRUFBRSxnQkFDcEI7QUFDQSxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRU8sc0JBQXNCLE9BQWdDO0FBQzNELFFBQUksS0FBSyxTQUFTLElBQUksS0FBTSxRQUFPO0FBQ25DLGVBQVcsS0FBSyxPQUFPO0FBQ3JCLFVBQ0UsRUFBRSxjQUNGLEtBQUssU0FBUyxLQUFLLEVBQUUsT0FBTyxPQUM1QixLQUFLLFNBQVMsS0FBSyxFQUFFLE9BQU8sT0FDNUIsS0FBSyxTQUFTLEtBQUssRUFBRSxPQUFPLE9BQzVCLEtBQUssU0FBUyxLQUFLLEVBQUUsT0FBTyxPQUM1QixLQUFLLElBQUksS0FBSyxTQUFTLElBQUksRUFBRSxJQUFJLElBQUksTUFDckM7QUFDQSxlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRU8sT0FBTyxJQUFZLFdBQW1CLE9BQTBCO0FBQ3JFLFNBQUssV0FBVyxNQUFNO0FBRXRCLFFBQUksTUFBTSxhQUFhO0FBQ3JCLFdBQUssTUFBTSxTQUFTO0FBQUEsSUFDdEI7QUFDQSxRQUFJLE1BQU0sYUFBYTtBQUNyQixXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUVBLFFBQUksTUFBTSxhQUFhO0FBQ3JCLFdBQUssa0JBQWtCO0FBQUEsSUFDekIsT0FBTztBQUNMLFdBQUssa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssa0JBQWtCLEVBQUU7QUFBQSxJQUM5RDtBQUVBLFFBQUksS0FBSyxVQUFVO0FBQ2pCLFdBQUssY0FBYztBQUFBLElBQ3JCLE9BQU87QUFDTCxXQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxjQUFjLEVBQUU7QUFBQSxJQUN0RDtBQUdBLFVBQU0sVUFBVSxDQUFDLEtBQUssSUFBSSxTQUFTO0FBQ25DLFVBQU0sVUFBVSxDQUFDLEtBQUssSUFBSSxTQUFTO0FBQ25DLFVBQU0sWUFBWSxLQUFLLElBQUksU0FBUztBQUNwQyxVQUFNLFlBQVksQ0FBQyxLQUFLLElBQUksU0FBUztBQUVyQyxRQUFJLE9BQU8sWUFBWSxNQUFNLFFBQVEsVUFBVSxNQUFNO0FBQ3JELFFBQUksT0FBTyxZQUFZLE1BQU0sUUFBUSxVQUFVLE1BQU07QUFDckQsVUFBTSxNQUFNLEtBQUssTUFBTSxNQUFNLElBQUk7QUFDakMsUUFBSSxNQUFNLE1BQU87QUFDZixjQUFRO0FBQ1IsY0FBUTtBQUFBLElBQ1Y7QUFFQSxVQUFNLFdBQVcsS0FBSyxXQUFXLE9BQU87QUFDeEMsVUFBTSxXQUFXLE9BQU8sV0FBVyxLQUFLLElBQUksR0FBRyxHQUFHO0FBQ2xELFVBQU0sV0FBVyxPQUFPLFdBQVcsS0FBSyxJQUFJLEdBQUcsR0FBRztBQUNsRCxVQUFNLFFBQVEsS0FBSyxXQUFXLEtBQU87QUFDckMsU0FBSyxTQUFTLE1BQU0sV0FBVyxLQUFLLFNBQVMsS0FBSyxLQUFLLElBQUksR0FBRyxRQUFRLEVBQUU7QUFDeEUsU0FBSyxTQUFTLE1BQU0sV0FBVyxLQUFLLFNBQVMsS0FBSyxLQUFLLElBQUksR0FBRyxRQUFRLEVBQUU7QUFHeEUsUUFBSSxLQUFLLGtCQUFrQixLQUFLLEtBQUssY0FBYyxHQUFHO0FBQ3BELFdBQUssU0FBUyxJQUFJLEtBQUssV0FBVyxNQUFNO0FBQ3hDLFVBQUksTUFBTSxPQUFPLENBQUMsS0FBSyxVQUFVO0FBQy9CLGFBQUssU0FBUyxLQUFLLE9BQU87QUFDMUIsYUFBSyxTQUFTLEtBQUssT0FBTztBQUFBLE1BQzVCO0FBQ0EsV0FBSyxXQUFXO0FBQ2hCLFdBQUssY0FBYztBQUNuQixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUc7QUFDM0IsV0FBSyxVQUFVLFVBQVUsS0FBSyxVQUFVLENBQUM7QUFBQSxJQUMzQztBQUdBLFNBQUssU0FBUyxLQUFLLE9BQU87QUFDMUIsUUFBSSxLQUFLLFNBQVMsSUFBSSxJQUFLLE1BQUssU0FBUyxJQUFJO0FBRzdDLFVBQU0sa0JBQWtCO0FBQUEsTUFDdEIsR0FBRyxLQUFLLFNBQVMsSUFBSTtBQUFBLE1BQ3JCLEdBQUcsS0FBSyxTQUFTLElBQUk7QUFBQSxNQUNyQixHQUFHLEtBQUssU0FBUyxJQUFJO0FBQUEsSUFDdkI7QUFDQSxTQUFLLFdBQVcsd0JBQXdCLEtBQUssVUFBVSxpQkFBaUJELFFBQU8saUJBQWlCLGVBQWU7QUFDL0csVUFBTSxZQUFZLEtBQUssV0FBVyxpQkFBaUI7QUFDbkQsVUFBTSxPQUFPLEtBQUssS0FBSyxZQUFZO0FBQ25DLFVBQU0sUUFBUSxLQUFLLElBQUksVUFBVTtBQUNqQyxVQUFNLFFBQVEsS0FBSyxJQUFJLFVBQVU7QUFDakMsVUFBTSxRQUFRLEtBQUssSUFBSSxVQUFVO0FBQ2pDLFNBQUssS0FBSyw0QkFBNEIsRUFBRSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsTUFBTSxDQUFDO0FBRXRFLFNBQUssV0FBVyxLQUFLLFdBQVcsaUJBQWlCO0FBQ2pELFFBQUksS0FBSyxZQUFZLEtBQUssU0FBUyxJQUFJLEdBQUc7QUFDeEMsVUFBSSxDQUFDLEtBQUssZUFBZSxLQUFLLFNBQVMsSUFBSSxNQUFNO0FBQy9DLGFBQUssTUFBTSxLQUFLLFFBQVEsSUFBSTtBQUM1QixhQUFLLFVBQVUsVUFBVSxLQUFLLFVBQVUsQ0FBQztBQUFBLE1BQzNDO0FBQ0EsV0FBSyxTQUFTLElBQUk7QUFBQSxJQUNwQjtBQUNBLFNBQUssY0FBYyxLQUFLO0FBR3hCLFFBQUksZ0JBQWdCLElBQUksS0FBSyxVQUFVLElBQUksZ0JBQWdCLElBQUksTUFBTTtBQUNuRSxXQUFLLFNBQVMsSUFBSTtBQUFBLElBQ3BCO0FBRUEsU0FBSyxTQUFTLElBQUksT0FBTyxTQUFTLEtBQUssU0FBUyxLQUFLLGFBQWEsS0FBSztBQUN2RSxTQUFLLE1BQU0sU0FBUyxLQUFLLEtBQUssUUFBUTtBQUd0QyxRQUFJLE1BQU0sTUFBTTtBQUNkLFlBQU0sWUFBWSxLQUFLLE1BQU0sTUFBTSxJQUFJO0FBQ3ZDLFVBQUksT0FBTyxZQUFZLEtBQUs7QUFDNUIsYUFBTyxPQUFPLEtBQUssR0FBSSxTQUFRLEtBQUssS0FBSztBQUN6QyxhQUFPLE9BQU8sQ0FBQyxLQUFLLEdBQUksU0FBUSxLQUFLLEtBQUs7QUFDMUMsV0FBSyxPQUFPLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxFQUFFO0FBQUEsSUFDeEM7QUFDQSxTQUFLLE1BQU0sU0FBUyxJQUFJLEtBQUs7QUFHN0IsVUFBTSxZQUFZLElBQUlBLFFBQU87QUFBQSxNQUMzQixFQUFFLEdBQUcsS0FBSyxTQUFTLEdBQUcsR0FBRyxLQUFLLFNBQVMsSUFBSSxNQUFNLEdBQUcsS0FBSyxTQUFTLEVBQUU7QUFBQSxNQUNwRSxFQUFFLEdBQUcsR0FBRyxHQUFHLElBQUksR0FBRyxFQUFFO0FBQUEsSUFDdEI7QUFDQSxVQUFNLE1BQU0sS0FBSyxNQUFNO0FBQUEsTUFDckI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0FBLFFBQU8saUJBQWlCO0FBQUEsTUFDeEI7QUFBQSxNQUNBLEtBQUs7QUFBQSxJQUNQO0FBQ0EsVUFBTSxVQUFVLE1BQU0sS0FBSyxTQUFTLElBQUksT0FBTyxJQUFJLGVBQWU7QUFDbEUsVUFBTSxjQUFjLEtBQUssSUFBSSxHQUFHLEtBQUssU0FBUyxJQUFJLE9BQU87QUFDekQsU0FBSyxXQUFXLFNBQVMsSUFBSSxLQUFLLFNBQVMsR0FBRyxVQUFVLE9BQU8sS0FBSyxTQUFTLENBQUM7QUFDOUUsVUFBTSxjQUFjLEtBQUssSUFBSSxNQUFNLElBQU0sY0FBYyxJQUFJO0FBQzNELFNBQUssV0FBVyxNQUFNLFVBQVUsV0FBVztBQUMzQyxJQUFDLEtBQUssV0FBVyxTQUFxQyxVQUFVLEtBQUssSUFBSSxLQUFLLE9BQU8sY0FBYyxJQUFJO0FBRXZHLFFBQUksS0FBSyxZQUFZLEdBQUc7QUFDdEIsV0FBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssWUFBWSxFQUFFO0FBQ2hELFdBQUssUUFBUSxVQUFVO0FBQ3ZCLFlBQU0sSUFBSSxJQUFJLEtBQUssWUFBWTtBQUMvQixXQUFLLFFBQVEsU0FBUyxLQUFLLElBQUksT0FBTztBQUN0QyxXQUFLLFFBQVEsTUFBTSxVQUFVLE9BQU8sSUFBSSxJQUFJO0FBQzVDLE1BQUMsS0FBSyxRQUFRLFNBQXFDLFVBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxFQUFFLElBQUk7QUFBQSxJQUN2RixPQUFPO0FBQ0wsV0FBSyxRQUFRLFVBQVU7QUFBQSxJQUN6QjtBQUNBLFFBQUksS0FBSyxpQkFBaUIsRUFBRyxNQUFLLGlCQUFpQixLQUFLLElBQUksR0FBRyxLQUFLLGlCQUFpQixFQUFFO0FBRXZGLFVBQU0sYUFBYSxLQUFLLE1BQU0sS0FBSyxTQUFTLEdBQUcsS0FBSyxTQUFTLENBQUM7QUFDOUQsUUFBSSxLQUFLLFlBQVksYUFBYSxPQUFPLENBQUMsS0FBSyxVQUFVO0FBQ3ZELFdBQUssaUJBQWlCO0FBQ3RCLFVBQUksS0FBSyxpQkFBaUIsR0FBRztBQUMzQixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLFVBQVUsVUFBVSxLQUFLLFVBQVUsQ0FBQztBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUVBLFNBQUssV0FBVyxJQUFJLFVBQVU7QUFBQSxFQUNoQztBQUFBLEVBRVEsV0FBVyxJQUFZLFlBQTBCO0FBQ3ZELFFBQUksQ0FBQyxLQUFLLFVBQVc7QUFDckIsU0FBSyxhQUFhLEtBQUs7QUFFdkIsVUFBTSxlQUFlLEtBQUssV0FBVyxPQUFPO0FBQzVDLFVBQU0sZ0JBQWdCLEtBQUssV0FBVyxPQUFPO0FBQzdDLFNBQUssVUFBVSxNQUFNLEtBQUssSUFBVSxlQUFRLGVBQWUsY0FBYyxhQUFhLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxFQUFFLENBQUM7QUFFN0csUUFBSSxhQUFhLFFBQVEsS0FBSyxVQUFVO0FBQ3RDLFdBQUssYUFBYSxNQUFNLEtBQUssV0FBVyxJQUFNO0FBQUEsSUFDaEQ7QUFFQSxVQUFNLFNBQVMsYUFBYSxRQUFRLEtBQUs7QUFDekMsVUFBTSxTQUFTLFNBQVMsS0FBSyxJQUFJLEtBQUssU0FBUyxLQUFLLEtBQUssV0FBVyxPQUFPLFFBQVE7QUFDbkYsVUFBTSxZQUFZLFNBQVMsS0FBSyxJQUFJLEtBQUssWUFBWSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUssV0FBVyxPQUFPLFFBQVE7QUFFdkcsUUFBSSxLQUFLLFNBQVMsS0FBSyxTQUFTLEtBQUssU0FBUyxLQUFLLE9BQU87QUFDeEQsVUFBSSxDQUFDLEtBQUssVUFBVTtBQUVsQixhQUFLLE1BQU0sU0FBUyxJQUFJO0FBQ3hCLGFBQUssTUFBTSxTQUFTLElBQUk7QUFDeEIsYUFBSyxNQUFNLFNBQVMsSUFBSTtBQUN4QixhQUFLLE1BQU0sU0FBUyxJQUFJO0FBQUEsTUFDMUIsT0FBTztBQUNMLGFBQUssTUFBTSxTQUFTLElBQUk7QUFDeEIsYUFBSyxNQUFNLFNBQVMsSUFBSSxDQUFDO0FBQ3pCLGFBQUssTUFBTSxTQUFTLElBQUk7QUFDeEIsYUFBSyxNQUFNLFNBQVMsSUFBSSxDQUFDO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBR0EsUUFBSSxLQUFLLFlBQVksS0FBSyxLQUFLLE9BQU87QUFDcEMsWUFBTSxJQUFJLElBQUksS0FBSyxZQUFZO0FBQy9CLFlBQU0sUUFBUSxLQUFLLElBQUksSUFBSSxLQUFLLEVBQUU7QUFDbEMsV0FBSyxNQUFNLFNBQVMsSUFBSSxRQUFRO0FBQ2hDLFdBQUssTUFBTSxTQUFTLElBQUksT0FBTztBQUFBLElBQ2pDLFdBQVcsS0FBSyxPQUFPO0FBQ3JCLFdBQUssTUFBTSxTQUFTLElBQUk7QUFBQSxJQUMxQjtBQUVBLFFBQUksS0FBSyxXQUFXO0FBQ2xCLFlBQU0sTUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxTQUFTLENBQUMsSUFBSSxRQUFRLEtBQUssSUFBSSxLQUFLLFNBQVMsSUFBSTtBQUM3RixXQUFLLFVBQVUsU0FBUyxJQUFJLE9BQU87QUFDbkMsV0FBSyxVQUFVLFNBQVMsSUFBSSxDQUFDLEtBQUssV0FBaUIsaUJBQVUsTUFBTSxDQUFDLEtBQUssU0FBUyxJQUFJLE1BQU0sT0FBTyxJQUFJLElBQUk7QUFDM0csV0FBSyxVQUFVLFNBQVMsSUFBSSxLQUFLLFlBQVksSUFBSSxLQUFLLElBQUssS0FBSyxZQUFZLE9BQVEsS0FBSyxFQUFFLElBQUksUUFBUTtBQUFBLElBQ3pHO0FBRUEsUUFBSSxLQUFLLFdBQVc7QUFDbEIsV0FBSyxVQUFVLFNBQVMsSUFBSSxLQUFLLGlCQUFpQixJQUFJLEtBQUssSUFBSSxLQUFLLFlBQVksR0FBRyxJQUFJLE9BQU8sS0FBSyxJQUFJLEtBQUssWUFBWSxHQUFHLElBQUk7QUFDL0gsV0FBSyxVQUFVLFNBQVMsSUFBSSxLQUFLLFdBQVcsT0FBTztBQUFBLElBQ3JEO0FBRUEsUUFBSSxLQUFLLFdBQVc7QUFDbEIsWUFBTSxXQUFXLEtBQUssaUJBQWlCLElBQUksTUFBTTtBQUNqRCxXQUFLLFVBQVUsU0FBUyxJQUFJLEtBQUssSUFBSSxLQUFLLFlBQVksUUFBUSxJQUFJO0FBQ2xFLFdBQUssVUFBVSxTQUFTLElBQUksS0FBSyxXQUFXLFFBQVEsT0FBTyxLQUFLLElBQUksS0FBSyxTQUFTLElBQUk7QUFBQSxJQUN4RjtBQUNBLFFBQUksS0FBSyxjQUFjO0FBQ3JCLFdBQUssYUFBYSxTQUFTLElBQUksS0FBSyxJQUFJLEtBQUssWUFBWSxNQUFNLEdBQUcsSUFBSTtBQUFBLElBQ3hFO0FBQUEsRUFDRjtBQUNGOzs7QUM5YUEsWUFBWUUsWUFBVztBQWFoQixJQUFNLGlCQUFOLE1BQXFCO0FBQUEsRUFDbEIsWUFBd0IsQ0FBQztBQUFBLEVBQ3pCLFFBQVEsSUFBVSxhQUFNO0FBQUEsRUFDeEIsVUFBVSxJQUFVLDBCQUFtQixPQUFPLENBQUM7QUFBQSxFQUMvQyxXQUFXLElBQVUsMkJBQW9CLE1BQU0sQ0FBQztBQUFBLEVBQ2hELGFBQWEsSUFBVSwwQkFBbUIsTUFBTSxDQUFDO0FBQUEsRUFFekQsWUFBWSxPQUFvQjtBQUM5QixTQUFLLE1BQU0sT0FBTztBQUNsQixVQUFNLElBQUksS0FBSyxLQUFLO0FBQUEsRUFDdEI7QUFBQSxFQUVPLFdBQ0wsUUFDQSxPQUNBLFVBQ0EsTUFTTTtBQUNOLFVBQU0sUUFBUSxNQUFNLFNBQVM7QUFDN0IsVUFBTSxVQUFVLE1BQU0sV0FBVztBQUNqQyxVQUFNLFVBQVUsTUFBTSxXQUFXO0FBQ2pDLFVBQU0sUUFBUSxNQUFNLFNBQVM7QUFDN0IsVUFBTSxVQUFVLE1BQU0sUUFBUTtBQUM5QixVQUFNLFFBQVEsTUFBTSxTQUFTO0FBQzdCLFVBQU0sTUFDSixVQUFVLFVBQVUsS0FBSyxXQUFXLFVBQVUsWUFBWSxLQUFLLGFBQWEsS0FBSztBQUVuRixVQUFNLE1BQU0sSUFBVSw0QkFBcUI7QUFBQSxNQUN6QyxPQUFPO0FBQUEsTUFDUCxXQUFXLE1BQU0sV0FBVyxNQUFNO0FBQUEsTUFDbEMsVUFBVSxNQUFNLFdBQVcsSUFBVSxhQUFNLFFBQVEsSUFBSSxJQUFVLGFBQU0sQ0FBUTtBQUFBLE1BQy9FLG1CQUFtQixNQUFNLFdBQVcsTUFBTTtBQUFBLE1BQzFDLGFBQWE7QUFBQSxNQUNiLFNBQVM7QUFBQSxJQUNYLENBQUM7QUFFRCxhQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixZQUFNLE9BQU8sSUFBVSxZQUFLLEtBQUssR0FBRztBQUNwQyxXQUFLLFNBQVMsS0FBSyxNQUFNO0FBQ3pCLFdBQUssU0FBUyxNQUFNLEtBQUssT0FBTyxJQUFJLE9BQU87QUFDM0MsV0FBSyxTQUFTLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDbkMsV0FBSyxTQUFTLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUMzQyxZQUFNLElBQUksU0FBUyxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQzFDLFdBQUssTUFBTSxVQUFVLENBQUM7QUFDdEIsV0FBSyxhQUFhLFVBQVU7QUFDNUIsV0FBSyxNQUFNLElBQUksSUFBSTtBQUVuQixZQUFNLFFBQVEsS0FBSyxPQUFPLElBQUksS0FBSyxLQUFLO0FBQ3hDLFlBQU0sU0FBUyxPQUFPLEtBQUssT0FBTyxJQUFJLFFBQVE7QUFDOUMsV0FBSyxVQUFVLEtBQUs7QUFBQSxRQUNsQjtBQUFBLFFBQ0EsS0FBSyxJQUFVO0FBQUEsVUFDYixLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDbEIsV0FBVyxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDakMsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFFBQ3BCO0FBQUEsUUFDQSxRQUFRLElBQVU7QUFBQSxXQUNmLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxXQUN2QixLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsV0FDdkIsS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFFBQzFCO0FBQUEsUUFDQSxNQUFNLFdBQVcsT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ3hDO0FBQUEsUUFDQTtBQUFBLFFBQ0EsWUFBWTtBQUFBLFFBQ1osU0FBUztBQUFBLE1BQ1gsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQUEsRUFFTyxVQUFVLFFBQXVCLFFBQVEsR0FBUztBQUN2RCxTQUFLLFdBQVcsUUFBUSxPQUFPLFVBQVU7QUFBQSxNQUN2QyxPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsTUFDVCxTQUFTO0FBQUEsTUFDVCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsSUFDVCxDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRU8sYUFBYSxRQUF1QixVQUF3QjtBQUNqRSxTQUFLLFdBQVcsUUFBUSxJQUFJLFVBQVU7QUFBQSxNQUNwQyxPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsTUFDVCxTQUFTO0FBQUEsTUFDVCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsSUFDVCxDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRU8sYUFBYSxRQUE2QjtBQUMvQyxTQUFLLFdBQVcsUUFBUSxHQUFHLFVBQVU7QUFBQSxNQUNuQyxPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsTUFDVCxTQUFTO0FBQUEsTUFDVCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsSUFDVCxDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRU8sb0JBQW9CLFFBQTZCO0FBQ3RELFNBQUssV0FBVyxRQUFRLElBQUksVUFBVTtBQUFBLE1BQ3BDLE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxNQUNULFNBQVM7QUFBQSxNQUNULE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxJQUNaLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFTyxPQUFPLElBQWtCO0FBQzlCLGFBQVMsSUFBSSxLQUFLLFVBQVUsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ25ELFlBQU0sSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUMxQixRQUFFLFFBQVE7QUFDVixVQUFJLEVBQUUsUUFBUSxHQUFHO0FBQ2YsYUFBSyxNQUFNLE9BQU8sRUFBRSxJQUFJO0FBQ3hCLGFBQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUMxQjtBQUFBLE1BQ0Y7QUFDQSxRQUFFLElBQUksS0FBSyxFQUFFLFVBQVU7QUFDdkIsUUFBRSxLQUFLLFNBQVMsZ0JBQWdCLEVBQUUsS0FBSyxFQUFFO0FBQ3pDLFVBQUksRUFBRSxLQUFLLFNBQVMsSUFBSSxNQUFNO0FBQzVCLFVBQUUsS0FBSyxTQUFTLElBQUk7QUFDcEIsVUFBRSxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUUsSUFBSSxDQUFDLElBQUk7QUFDOUIsVUFBRSxJQUFJLEtBQUs7QUFDWCxVQUFFLElBQUksS0FBSztBQUFBLE1BQ2I7QUFDQSxRQUFFLEtBQUssU0FBUyxLQUFLLEVBQUUsT0FBTyxJQUFJO0FBQ2xDLFFBQUUsS0FBSyxTQUFTLEtBQUssRUFBRSxPQUFPLElBQUk7QUFDbEMsUUFBRSxLQUFLLFNBQVMsS0FBSyxFQUFFLE9BQU8sSUFBSTtBQUVsQyxZQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLEVBQUUsT0FBTztBQUN4QyxRQUFFLEtBQUssTUFBTSxVQUFVLEVBQUUsY0FBYyxPQUFPLE9BQU8sRUFBRTtBQUFBLElBQ3pEO0FBQUEsRUFDRjtBQUFBLEVBRU8sUUFBYztBQUNuQixlQUFXLEtBQUssS0FBSyxXQUFXO0FBQzlCLFdBQUssTUFBTSxPQUFPLEVBQUUsSUFBSTtBQUFBLElBQzFCO0FBQ0EsU0FBSyxVQUFVLFNBQVM7QUFBQSxFQUMxQjtBQUNGOzs7QUNqS0EsSUFBTSxtQkFBa0M7QUFBQSxFQUN0QyxlQUFlO0FBQUEsRUFDZixXQUFXO0FBQUEsRUFDWCxtQkFBbUIsQ0FBQztBQUFBLEVBQ3BCLE9BQU87QUFDVDtBQUVBLElBQU0sY0FBYztBQUNwQixJQUFNLGlCQUFpQixvQkFBSSxJQUFxQjtBQUVoRCxTQUFTLGFBQWdCLEtBQXVCO0FBQzlDLE1BQUk7QUFDRixVQUFNLE1BQU0sT0FBTyxhQUFhLFFBQVEsR0FBRztBQUMzQyxXQUFPLE1BQU8sS0FBSyxNQUFNLEdBQUcsSUFBVTtBQUFBLEVBQ3hDLFFBQVE7QUFDTixXQUFRLGVBQWUsSUFBSSxHQUFHLEtBQXVCO0FBQUEsRUFDdkQ7QUFDRjtBQUVBLFNBQVMsYUFBYSxLQUFhLEtBQW9CO0FBQ3JELGlCQUFlLElBQUksS0FBSyxHQUFHO0FBQzNCLE1BQUk7QUFDRixXQUFPLGFBQWEsUUFBUSxLQUFLLEtBQUssVUFBVSxHQUFHLENBQUM7QUFBQSxFQUN0RCxRQUFRO0FBQUEsRUFFUjtBQUNGO0FBRUEsZUFBc0IsZUFBdUM7QUFDM0QsUUFBTSxVQUFVLE9BQU8sWUFBWTtBQUNuQyxNQUFJLE1BQWU7QUFDbkIsTUFBSTtBQUNGLFFBQUksU0FBUztBQUNYLFlBQU0sTUFBTSxRQUFRLEtBQUs7QUFBQSxRQUN2QixRQUFRLElBQUksYUFBYSxJQUFJO0FBQUEsUUFDN0IsSUFBSSxRQUFjLENBQUMsWUFBWSxXQUFXLE1BQU0sUUFBUSxJQUFJLEdBQUcsR0FBRyxDQUFDO0FBQUEsTUFDckUsQ0FBQztBQUFBLElBQ0gsT0FBTztBQUNMLFlBQU0sYUFBYSxXQUFXO0FBQUEsSUFDaEM7QUFBQSxFQUNGLFFBQVE7QUFDTixVQUFNO0FBQUEsRUFDUjtBQUVBLE1BQUksQ0FBQyxPQUFPLE9BQU8sUUFBUSxVQUFVO0FBQ25DLFdBQU8sZ0JBQWdCLGdCQUFnQjtBQUFBLEVBQ3pDO0FBQ0EsUUFBTSxNQUFNO0FBQ1osU0FBTztBQUFBLElBQ0wsZUFBZTtBQUFBLElBQ2YsV0FBVyxPQUFPLFNBQVMsSUFBSSxTQUFTLEtBQU0sSUFBSSxhQUF3QixJQUFLLElBQUksWUFBdUI7QUFBQSxJQUMxRyxtQkFBbUIsTUFBTSxRQUFRLElBQUksaUJBQWlCLElBQ2xELElBQUksa0JBQWtCLE9BQU8sQ0FBQyxNQUFtQixPQUFPLE1BQU0sUUFBUSxJQUN0RSxDQUFDO0FBQUEsSUFDTCxPQUFPLFFBQVEsSUFBSSxLQUFLO0FBQUEsRUFDMUI7QUFDRjtBQUVBLGVBQXNCLGFBQWEsTUFBb0M7QUFDckUsUUFBTSxVQUFVLE9BQU8sWUFBWTtBQUNuQyxNQUFJLFNBQVM7QUFDWCxRQUFJO0FBQ0YsWUFBTSxRQUFRLElBQUksYUFBYSxJQUFJO0FBQ25DO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFDQSxlQUFhLGFBQWEsSUFBSTtBQUNoQztBQUVPLFNBQVMsaUJBQWlCLFFBQXlDO0FBQ3hFLFFBQU0sVUFBVSxPQUFPLFlBQVk7QUFDbkMsTUFBSSxTQUFTLFlBQVk7QUFDdkIsV0FBTyxRQUFRO0FBQUEsTUFDYixPQUFPLEVBQUUsQ0FBQyxXQUFXLEdBQUcsT0FBTyxFQUFFO0FBQUEsTUFDakMsRUFBRSxZQUFZLElBQU07QUFBQSxJQUN0QjtBQUFBLEVBQ0Y7QUFDQSxTQUFPLE1BQU07QUFBQSxFQUFDO0FBQ2hCO0FBRU8sU0FBUyxnQkFDZCxRQUNBLFFBQ007QUFDTixNQUFJLENBQUMsUUFBUTtBQUNYLFdBQU8sWUFBWSxTQUFTLFlBQVksSUFBSTtBQUM1QztBQUFBLEVBQ0Y7QUFDQSxTQUFPLFlBQVksU0FBUyxZQUFZO0FBQUEsSUFDdEMsTUFBTTtBQUFBLElBQ04sR0FBRyxFQUFFLE9BQU8sUUFBUSxLQUFLLFFBQVE7QUFBQSxJQUNqQyxHQUFHLEVBQUUsT0FBTyxRQUFRLEtBQUssT0FBTztBQUFBLElBQ2hDLEdBQUcsRUFBRSxPQUFPLFNBQVMsS0FBSyxZQUFZO0FBQUEsSUFDdEMsR0FBRyxFQUFFLE9BQU8sUUFBUSxLQUFLLE9BQU87QUFBQSxJQUNoQyxNQUFNO0FBQUEsRUFDUixDQUFDO0FBQ0g7OztBQ3pHQSxZQUFZQyxZQUFXO0FBVWhCLElBQU0sU0FBTixNQUFhO0FBQUEsRUFDVixVQUFVLFNBQVMsZUFBZSxXQUFXO0FBQUEsRUFDN0MsU0FBUyxTQUFTLGVBQWUsVUFBVTtBQUFBLEVBQzNDLFVBQVUsU0FBUyxlQUFlLFdBQVc7QUFBQSxFQUM3QyxlQUFlLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxFQUN4RCxjQUFjLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxFQUN0RCxZQUFZLFNBQVMsZUFBZSxhQUFhO0FBQUEsRUFDakQsVUFBVSxTQUFTLGVBQWUsV0FBVztBQUFBLEVBQzdDLFdBQVcsU0FBUyxlQUFlLFlBQVk7QUFBQSxFQUMvQyxrQkFBa0IsU0FBUyxlQUFlLGlCQUFpQjtBQUFBLEVBQzNELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxFQUN0RCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsRUFDaEQsZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxFQUN6RCxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQUEsRUFDNUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLEVBQzlDLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxFQUM1QyxlQUFlLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxFQUN2RCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsRUFFOUMsYUFBYTtBQUFBLEVBQ2IsU0FBMEIsQ0FBQztBQUFBLEVBQzNCLFVBQVUsSUFBVSxlQUFRO0FBQUEsRUFFcEMsWUFBWSxVQU1UO0FBQ0QsU0FBSyxhQUFhLFNBQVMsWUFBWTtBQUV2QyxTQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxlQUFTLFFBQVE7QUFBQSxJQUNuQixDQUFDO0FBRUQsU0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsWUFBTSxRQUFRLFNBQVMsYUFBYTtBQUNwQyxXQUFLLGFBQWEsS0FBSztBQUFBLElBQ3pCLENBQUM7QUFFRCxTQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxlQUFTLFFBQVE7QUFBQSxJQUNuQixDQUFDO0FBRUQsU0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsV0FBSyxVQUFVLFVBQVUsT0FBTyxRQUFRO0FBQ3hDLGVBQVMsYUFBYSxJQUFJO0FBQUEsSUFDNUIsQ0FBQztBQUVELFNBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELFdBQUssVUFBVSxVQUFVLElBQUksUUFBUTtBQUNyQyxlQUFTLGFBQWEsS0FBSztBQUFBLElBQzdCLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFTyxhQUFhLE9BQXNCO0FBQ3hDLFNBQUssUUFBUSxjQUFjLFFBQVEsVUFBVTtBQUFBLEVBQy9DO0FBQUEsRUFFTyxZQUFrQjtBQUN2QixTQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFBQSxFQUMxQztBQUFBLEVBRU8sWUFBa0I7QUFDdkIsU0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQUEsRUFDN0M7QUFBQSxFQUVPLGFBQXNCO0FBQzNCLFdBQU8sQ0FBQyxLQUFLLFVBQVUsVUFBVSxTQUFTLFFBQVE7QUFBQSxFQUNwRDtBQUFBLEVBRU8sVUFBVSxTQUFpQixXQUFXLEtBQVc7QUFDdEQsU0FBSyxRQUFRLGNBQWM7QUFDM0IsU0FBSyxRQUFRLFVBQVUsSUFBSSxNQUFNO0FBQ2pDLFNBQUssYUFBYTtBQUFBLEVBQ3BCO0FBQUEsRUFFTyxnQkFBZ0IsTUFBYyxVQUF5QixRQUFRLFdBQWlCO0FBQ3JGLFVBQU0sS0FBSyxTQUFTLGNBQWMsS0FBSztBQUN2QyxPQUFHLFlBQVk7QUFDZixPQUFHLGNBQWM7QUFDakIsT0FBRyxNQUFNLFFBQVE7QUFDakIsU0FBSyxnQkFBZ0IsWUFBWSxFQUFFO0FBQ25DLFNBQUssT0FBTyxLQUFLO0FBQUEsTUFDZjtBQUFBLE1BQ0EsVUFBVSxTQUFTLE1BQU07QUFBQSxNQUN6QixLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsSUFDWixDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRU8sc0JBQXNCLE9BQThCO0FBQ3pELFNBQUssY0FBYyxZQUFZLE1BQzVCO0FBQUEsTUFDQyxDQUFDLE1BQ0MsbUNBQW1DLEVBQUUsUUFBUSxXQUFNLFFBQUcsWUFBWSxFQUFFLElBQUksY0FBYyxFQUFFLElBQUksdUNBQWtDLEVBQUUsUUFBUSxnQkFBZ0IsRUFBRSxJQUFJO0FBQUEsSUFDbEssRUFDQyxLQUFLLEVBQUU7QUFBQSxFQUNaO0FBQUEsRUFFTyxPQUNMLElBQ0EsT0FDQSxRQUNBLFdBQ0EsV0FDTTtBQUNOLFNBQUssUUFBUSxjQUFjLE9BQU8sTUFBTSxLQUFLO0FBQzdDLFNBQUssT0FBTyxjQUFjLFNBQVMsTUFBTSxTQUFTO0FBQ2xELFNBQUssVUFBVSxjQUFjLEdBQUcsTUFBTSxZQUFZLElBQUksTUFBTSxZQUFZO0FBRXhFLFFBQUksTUFBTSxRQUFRLEtBQUssTUFBTSxhQUFhLEdBQUc7QUFDM0MsV0FBSyxRQUFRLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFdBQUssYUFBYSxjQUFjLElBQUksTUFBTSxLQUFLO0FBQy9DLFdBQUssWUFBWSxNQUFNLFlBQVksVUFBVSxLQUFLLElBQUksR0FBRyxNQUFNLGFBQWEsQ0FBRyxDQUFDO0FBQUEsSUFDbEYsT0FBTztBQUNMLFdBQUssUUFBUSxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQ3hDO0FBRUEsUUFBSSxLQUFLLGFBQWEsR0FBRztBQUN2QixXQUFLLGNBQWM7QUFDbkIsVUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixhQUFLLFFBQVEsVUFBVSxPQUFPLE1BQU07QUFBQSxNQUN0QztBQUFBLElBQ0Y7QUFFQSxVQUFNLGFBQWEsTUFBTSxPQUFPLEtBQUssQ0FBQyxNQUFNLEVBQUUsVUFBVSxTQUFTO0FBQ2pFLFVBQU0sU0FBUyxNQUFNLE9BQU8sS0FBSyxDQUFDLE1BQU0sRUFBRSxZQUFZLElBQUk7QUFDMUQsUUFBSSxNQUFNLFdBQVcsV0FBVztBQUM5QixVQUFJLFlBQVk7QUFDZCxhQUFLLFNBQVMsY0FBYztBQUM1QixhQUFLLFNBQVMsWUFBWTtBQUFBLE1BQzVCLFdBQVcsTUFBTSxRQUFRO0FBQ3ZCLGFBQUssU0FBUyxjQUFjO0FBQzVCLGFBQUssU0FBUyxZQUFZO0FBQUEsTUFDNUIsV0FBVyxNQUFNLFVBQVU7QUFDekIsYUFBSyxTQUFTLGNBQWMsWUFBWSxNQUFNLFFBQVE7QUFDdEQsYUFBSyxTQUFTLFlBQVk7QUFBQSxNQUM1QixXQUFXLE1BQU0sVUFBVTtBQUN6QixhQUFLLFNBQVMsY0FBYztBQUM1QixhQUFLLFNBQVMsWUFBWTtBQUFBLE1BQzVCLFdBQVcsUUFBUTtBQUNqQixhQUFLLFNBQVMsY0FBYztBQUM1QixhQUFLLFNBQVMsWUFBWTtBQUFBLE1BQzVCLE9BQU87QUFDTCxhQUFLLFNBQVMsWUFBWTtBQUFBLE1BQzVCO0FBQUEsSUFDRixPQUFPO0FBQ0wsV0FBSyxTQUFTLFlBQVk7QUFBQSxJQUM1QjtBQUVBLGFBQVMsSUFBSSxLQUFLLE9BQU8sU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2hELFlBQU0sSUFBSSxLQUFLLE9BQU8sQ0FBQztBQUN2QixRQUFFLE9BQU87QUFDVCxVQUFJLEVBQUUsT0FBTyxFQUFFLFVBQVU7QUFDdkIsVUFBRSxHQUFHLE9BQU87QUFDWixhQUFLLE9BQU8sT0FBTyxHQUFHLENBQUM7QUFDdkI7QUFBQSxNQUNGO0FBQ0EsWUFBTSxPQUFPLEVBQUUsTUFBTSxFQUFFO0FBQ3ZCLFdBQUssUUFBUSxLQUFLLEVBQUUsUUFBUTtBQUM1QixXQUFLLFFBQVEsS0FBSyxPQUFPO0FBQ3pCLFdBQUssUUFBUSxRQUFRLE1BQU07QUFFM0IsVUFBSSxLQUFLLFFBQVEsSUFBSSxHQUFHO0FBQ3RCLFVBQUUsR0FBRyxNQUFNLFVBQVU7QUFDckI7QUFBQSxNQUNGO0FBQ0EsWUFBTSxNQUFNLEtBQUssUUFBUSxJQUFJLE1BQU0sT0FBTztBQUMxQyxZQUFNLE1BQU0sQ0FBQyxLQUFLLFFBQVEsSUFBSSxNQUFNLE9BQU87QUFDM0MsUUFBRSxHQUFHLE1BQU0sT0FBTyxHQUFHLEVBQUU7QUFDdkIsUUFBRSxHQUFHLE1BQU0sTUFBTSxHQUFHLEVBQUU7QUFDdEIsUUFBRSxHQUFHLE1BQU0sVUFBVSxPQUFPLE9BQU8sT0FBTyxLQUFLLElBQUksR0FBRyxLQUFLLE9BQU8sUUFBUSxJQUFJLElBQUksQ0FBQztBQUNuRixZQUFNLEtBQUssT0FBTyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsT0FBTyxDQUFDLElBQUksS0FBSyxLQUFLLEdBQUcsSUFBSTtBQUNwRSxRQUFFLEdBQUcsTUFBTSxZQUFZLCtCQUErQixFQUFFO0FBQUEsSUFDMUQ7QUFBQSxFQUNGO0FBQ0Y7OztBUGpMQSxlQUFlLFlBQVk7QUFDekIsUUFBTSxTQUFTLFNBQVMsZUFBZSxhQUFhO0FBQ3BELFFBQU0sU0FBUyxTQUFTLGVBQWUsV0FBVztBQUVsRCxRQUFNLFdBQVcsSUFBVSxxQkFBYyxFQUFFLFFBQVEsV0FBVyxNQUFNLGlCQUFpQixtQkFBbUIsQ0FBQztBQUN6RyxXQUFTLGNBQWMsS0FBSyxJQUFJLE9BQU8sa0JBQWtCLENBQUMsQ0FBQztBQUMzRCxXQUFTLG1CQUF5QjtBQUNsQyxXQUFTLGNBQW9CO0FBQzdCLFdBQVMsc0JBQXNCO0FBQy9CLFdBQVMsVUFBVSxVQUFVO0FBQzdCLFdBQVMsVUFBVSxPQUFhO0FBRWhDLFFBQU0sUUFBUSxJQUFVLGFBQU07QUFDOUIsUUFBTSxhQUFhLElBQVUsYUFBTSxRQUFRO0FBQzNDLFFBQU0sTUFBTSxJQUFVLFdBQUksVUFBVSxJQUFJLEVBQUU7QUFFMUMsUUFBTSxTQUFTLElBQVUseUJBQWtCLElBQUksS0FBSyxHQUFHLEtBQUssRUFBRTtBQUM5RCxTQUFPLFNBQVMsSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUNwQyxTQUFPLE9BQU8sTUFBTSxNQUFNLEdBQUc7QUFFN0IsUUFBTSxZQUFZLElBQVUsdUJBQWdCLFVBQVUsVUFBVSxJQUFJO0FBQ3BFLFFBQU0sSUFBSSxTQUFTO0FBRW5CLFFBQU0sV0FBVyxJQUFVLHdCQUFpQixVQUFVLElBQUk7QUFDMUQsV0FBUyxTQUFTLElBQUksSUFBSSxJQUFJLEdBQUc7QUFDakMsV0FBUyxhQUFhO0FBQ3RCLFdBQVMsT0FBTyxRQUFRLElBQUksTUFBTSxJQUFJO0FBQ3RDLFdBQVMsT0FBTyxPQUFPLE9BQU87QUFDOUIsV0FBUyxPQUFPLE9BQU8sTUFBTTtBQUM3QixXQUFTLE9BQU8sT0FBTyxPQUFPO0FBQzlCLFdBQVMsT0FBTyxPQUFPLFFBQVE7QUFDL0IsV0FBUyxPQUFPLE9BQU8sTUFBTTtBQUM3QixXQUFTLE9BQU8sT0FBTyxTQUFTO0FBQ2hDLFdBQVMsT0FBTyxPQUFPO0FBQ3ZCLFFBQU0sSUFBSSxRQUFRO0FBRWxCLFFBQU0sYUFBYSxJQUFVLGtCQUFXLFVBQVUsS0FBSyxJQUFJLEdBQUc7QUFDOUQsYUFBVyxTQUFTLElBQUksTUFBTSxLQUFLLENBQUc7QUFDdEMsUUFBTSxJQUFJLFVBQVU7QUFFcEIsUUFBTSxjQUFjLElBQVUsa0JBQVcsU0FBVSxHQUFLLElBQUksR0FBRztBQUMvRCxjQUFZLFNBQVMsSUFBSSxLQUFLLEdBQUssSUFBSTtBQUN2QyxRQUFNLElBQUksV0FBVztBQUVyQixXQUFTLGVBQXFCO0FBQzVCLFVBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxPQUFPLFdBQVc7QUFDeEMsVUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLE9BQU8sWUFBWTtBQUN6QyxXQUFPLFNBQVMsSUFBSTtBQUNwQixXQUFPLHVCQUF1QjtBQUM5QixhQUFTLFFBQVEsR0FBRyxHQUFHLEtBQUs7QUFBQSxFQUM5QjtBQUNBLGVBQWE7QUFDYixTQUFPLGlCQUFpQixVQUFVLFlBQVk7QUFDOUMsU0FBTyxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUNqRCxNQUFFLGVBQWU7QUFBQSxFQUNuQixDQUFDO0FBR0QsV0FBUyxPQUFPLE9BQU8sTUFBTTtBQUU3QixRQUFNLFFBQVEsSUFBSSxhQUFhLEtBQUs7QUFFcEMsTUFBSSxTQUFxQjtBQUN6QixNQUFJLFNBQVM7QUFDYixNQUFJLFFBQVE7QUFDWixNQUFJLGNBQWM7QUFDbEIsTUFBSSxTQUFTLEtBQUssS0FBSztBQUN2QixNQUFJLFdBQVc7QUFFZixNQUFJLGVBQW9DO0FBQ3hDLE1BQUksZ0JBQXFDO0FBQ3pDLE1BQUksY0FBNEM7QUFFaEQsUUFBTSxLQUFLLElBQUksT0FBTztBQUFBLElBQ3BCLGNBQWM7QUFBQSxJQUNkLFNBQVMsTUFBTTtBQUNiLFlBQU0sa0JBQWtCO0FBQ3hCLFlBQU0sS0FBSyxZQUFZLElBQUk7QUFDM0IsVUFBSSxDQUFDLE9BQU87QUFDVixzQkFBYztBQUNkLFdBQUcsVUFBVTtBQUNiLGlCQUFTLEtBQUssVUFBVSxPQUFPLFVBQVU7QUFDekM7QUFBQSxNQUNGO0FBQ0EscUJBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0EsY0FBYyxNQUFNO0FBQ2xCLFlBQU0sSUFBSSxNQUFNLFdBQVc7QUFDM0IsV0FBSyxjQUFjO0FBQ25CLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFDQSxTQUFTLE1BQU07QUFDYixZQUFNLEtBQUssWUFBWSxJQUFJO0FBQzNCLHNCQUFnQjtBQUFBLElBQ2xCO0FBQUEsSUFDQSxjQUFjLENBQUMsU0FBUztBQUN0QixlQUFTO0FBQUEsSUFDWDtBQUFBLEVBQ0YsQ0FBQztBQUVELFFBQU0sQ0FBQyxLQUFLLElBQUksTUFBTSxRQUFRLElBQUksQ0FBQyxhQUFhLEdBQUdDLFFBQU8sS0FBSyxDQUFDLENBQUM7QUFDakUsTUFBSSxNQUFNLE9BQU87QUFDZixVQUFNLFNBQVMsSUFBSTtBQUNuQixPQUFHLGFBQWEsSUFBSTtBQUFBLEVBQ3RCO0FBRUEsUUFBTSxRQUFRLElBQUlBLFFBQU8sTUFBTSxFQUFFLEdBQUcsR0FBRyxHQUFHLEtBQU8sR0FBRyxFQUFFLENBQUM7QUFDdkQsUUFBTSxZQUFZLElBQUksZUFBZSxLQUFLO0FBQzFDLFFBQU0sUUFBUSxJQUFJLFdBQVcsT0FBTyxLQUFLO0FBQ3pDLFFBQU0sU0FBUyxJQUFJLGlCQUFpQixPQUFPLE9BQU8sT0FBTyxTQUFTO0FBQ2xFLFFBQU0sU0FBUyxJQUFJLGFBQWEsT0FBTyxLQUFLO0FBRTVDLFFBQU0sYUFBYTtBQUNuQixRQUFNLFlBQVk7QUFFbEIsTUFBSSxRQUFRO0FBQ1osTUFBSSxZQUFZLE1BQU07QUFDdEIsTUFBSSxRQUFRO0FBQ1osTUFBSSxhQUFhO0FBQ2pCLE1BQUksY0FBYztBQUNsQixNQUFJLGNBQWM7QUFDbEIsTUFBSSxlQUFlO0FBQ25CLE1BQUksZUFBdUM7QUFDM0MsTUFBSSxpQkFBaUI7QUFDckIsTUFBSSxrQkFBa0I7QUFFdEIsUUFBTSxXQUFXLElBQVUsZUFBUSxNQUFNLE1BQU0sSUFBSTtBQUNuRCxTQUFPLFNBQVMsVUFBVSxLQUFLO0FBRS9CLFFBQU0sZUFBZSxNQUFNO0FBQ3pCLGFBQVM7QUFDVCxhQUFTO0FBQ1Qsc0JBQWtCO0FBQ2xCLE9BQUcsVUFBVTtBQUNiLGFBQVMsS0FBSyxVQUFVLE9BQU8sVUFBVTtBQUN6QyxPQUFHLFVBQVUsNkRBQTZEO0FBQzFFLG9CQUFnQixNQUFNLENBQUMsSUFBSSxPQUFPO0FBQ2hDLGdCQUFVLEtBQUs7QUFDZixpQkFBaUIsaUJBQVUsTUFBTSxXQUFXLEtBQUssTUFBTyxNQUFNLElBQUk7QUFBQSxJQUNwRSxDQUFDO0FBQUEsRUFDSDtBQUNBLGlCQUFlO0FBQ2Ysa0JBQWdCLE1BQU0sV0FBVztBQUNqQyxVQUFRO0FBRVIsTUFBSSxhQUFhO0FBQ2YsaUJBQWE7QUFBQSxFQUNmO0FBRUEsS0FBRyxzQkFBc0IsTUFBTSxXQUFXO0FBRzFDLE9BQUssUUFBUSxJQUFJLENBQUMsTUFBTSxXQUFXLEdBQUcsT0FBTyxVQUFVLEdBQUcsT0FBTyxRQUFRLENBQUMsQ0FBQyxFQUFFLEtBQUssTUFBTTtBQUN0RixVQUFNLHdCQUF3QjtBQUM5QixVQUFNLEtBQUs7QUFBQSxFQUNiLENBQUM7QUFFRCxpQkFBZSxhQUE0QjtBQUN6QyxVQUFNLGFBQWE7QUFBQSxNQUNqQixlQUFlO0FBQUEsTUFDZjtBQUFBLE1BQ0EsbUJBQW1CLE1BQU0sWUFBWSxPQUFPLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxJQUFJLENBQUMsTUFBTSxFQUFFLEVBQUU7QUFBQSxNQUMzRSxPQUFPLE1BQU0sUUFBUTtBQUFBLElBQ3ZCLENBQUM7QUFBQSxFQUNIO0FBQ0EsZ0JBQWM7QUFFZCxtQkFBaUIsT0FBTztBQUFBLElBQ3RCLGVBQWU7QUFBQSxJQUNmO0FBQUEsSUFDQSxtQkFBbUIsTUFBTSxZQUFZLE9BQU8sQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLElBQUksQ0FBQyxNQUFNLEVBQUUsRUFBRTtBQUFBLElBQzNFLE9BQU8sTUFBTSxRQUFRO0FBQUEsRUFDdkIsRUFBRTtBQUVGLE1BQUksVUFBVTtBQUNkLFFBQU0sWUFBWSxJQUFVLGVBQVE7QUFDcEMsUUFBTSxhQUFhLElBQVUsZUFBUTtBQUNyQyxRQUFNLFlBQVksSUFBVSxpQkFBVTtBQUd0QyxRQUFNLE9BQU8sb0JBQUksSUFBWTtBQUM3QixNQUFJLGFBQWE7QUFDakIsTUFBSSxhQUFhO0FBQ2pCLE1BQUksYUFBYTtBQUNqQixNQUFJLGFBQWE7QUFDakIsTUFBSSxnQkFBZ0I7QUFDcEIsTUFBSSxlQUFlO0FBQ25CLE1BQUksZUFBZTtBQUVuQixTQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxRQUFJLEVBQUUsT0FBUTtBQUNkLFNBQUssSUFBSSxFQUFFLElBQUk7QUFDZixRQUFJLEVBQUUsU0FBUyxTQUFTO0FBQ3RCLG1CQUFhO0FBQ2IsVUFBSSxXQUFXLFVBQVcsR0FBRSxlQUFlO0FBQUEsSUFDN0M7QUFDQSxRQUFJLEVBQUUsU0FBUyxVQUFVLEVBQUUsU0FBUyxPQUFRLGNBQWE7QUFDekQsUUFBSSxFQUFFLFNBQVMsT0FBUSxjQUFhO0FBQ3BDLFFBQUksRUFBRSxTQUFTLE9BQVEsY0FBYTtBQUFBLEVBQ3RDLENBQUM7QUFFRCxTQUFPLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUN0QyxTQUFLLE9BQU8sRUFBRSxJQUFJO0FBQUEsRUFDcEIsQ0FBQztBQUVELFNBQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFNO0FBQzVDLFFBQUksV0FBVyxhQUFhLE9BQVE7QUFDcEMsVUFBTSxrQkFBa0I7QUFDeEIsUUFBSSxFQUFFLFdBQVcsR0FBRztBQUNsQixtQkFBYTtBQUNiO0FBQUEsSUFDRjtBQUNBLFFBQUksRUFBRSxXQUFXLEdBQUc7QUFDbEIsc0JBQWdCO0FBQ2hCLHFCQUFlLEVBQUU7QUFDakIscUJBQWUsRUFBRTtBQUVqQixZQUFNLFNBQVMsRUFBRTtBQUNqQixZQUFNLFNBQVMsRUFBRTtBQUNqQixZQUFNLE9BQU8sQ0FBQyxVQUF3QjtBQUNwQyxlQUFPLG9CQUFvQixhQUFhLElBQUk7QUFDNUMsWUFBSSxLQUFLLE1BQU0sTUFBTSxVQUFVLFFBQVEsTUFBTSxVQUFVLE1BQU0sSUFBSSxHQUFHO0FBQ2xFLHVCQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLGlCQUFpQixhQUFhLElBQUk7QUFBQSxJQUMzQztBQUFBLEVBQ0YsQ0FBQztBQUVELFNBQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFNO0FBQzVDLFFBQUksQ0FBQyxpQkFBaUIsV0FBVyxhQUFhLE9BQVE7QUFDdEQsVUFBTSxLQUFLLEVBQUUsVUFBVTtBQUN2QixVQUFNLEtBQUssRUFBRSxVQUFVO0FBQ3ZCLG1CQUFlLEVBQUU7QUFDakIsbUJBQWUsRUFBRTtBQUNqQixjQUFVLEtBQUs7QUFDZixlQUFpQixpQkFBVSxNQUFNLFdBQVcsS0FBSyxPQUFRLE1BQU0sSUFBSTtBQUFBLEVBQ3JFLENBQUM7QUFFRCxTQUFPLGlCQUFpQixhQUFhLE1BQU07QUFDekMsb0JBQWdCO0FBQUEsRUFDbEIsQ0FBQztBQUVELFNBQU8saUJBQWlCLGVBQWUsQ0FBQyxNQUFNLEVBQUUsZUFBZSxDQUFDO0FBQ2hFLFNBQU87QUFBQSxJQUNMO0FBQUEsSUFDQSxDQUFDLE1BQU07QUFDTCxnQkFBZ0IsaUJBQVUsTUFBTSxVQUFVLEVBQUUsU0FBUyxPQUFRLEtBQUssR0FBRztBQUFBLElBQ3ZFO0FBQUEsSUFDQSxFQUFFLFNBQVMsS0FBSztBQUFBLEVBQ2xCO0FBRUEsV0FBUyxXQUFXLFlBQW9CLFVBQXlCLE9BQXFCO0FBQ3BGLGlCQUFhO0FBQ2IsVUFBTSxTQUFTLGFBQWE7QUFDNUIsYUFBUztBQUNULFFBQUksUUFBUSxXQUFXO0FBQ3JCLGtCQUFZO0FBQUEsSUFDZDtBQUNBLFlBQVEsS0FBSyxJQUFJLEdBQUcsUUFBUSxDQUFDO0FBQzdCLE9BQUcsZ0JBQWdCLElBQUksTUFBTSxJQUFJLEtBQUssSUFBSSxVQUFVLFNBQVMsSUFBSSxZQUFZLFNBQVM7QUFBQSxFQUN4RjtBQUVBLFdBQVMsYUFBbUI7QUFDMUIsVUFBTSxhQUFhLE9BQU8sY0FBYztBQUN4QyxRQUFJLGVBQWU7QUFHbkIsZUFBVyxLQUFLLE1BQU0sT0FBTztBQUMzQixVQUFJLEVBQUUsT0FBUTtBQUNkLFlBQU0sSUFBSSxFQUFFLEtBQUssWUFBWTtBQUM3QixZQUFNLEtBQUssRUFBRSxJQUFJLFdBQVc7QUFDNUIsWUFBTSxLQUFLLEVBQUUsSUFBSSxXQUFXO0FBQzVCLFlBQU0sS0FBSyxFQUFFLElBQUksV0FBVztBQUM1QixZQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksSUFBSSxFQUFFO0FBQ2xDLFVBQUksT0FBTyxLQUFLO0FBQ2QsdUJBQWU7QUFDZixZQUFJLGlCQUFpQixFQUFHLGdCQUFlO0FBRXZDLGNBQU0sT0FBTyxLQUFLLElBQUksT0FBTyxHQUFHO0FBQ2hDLGNBQU0sT0FBTyxLQUFLLElBQUksT0FBTyxHQUFHO0FBQ2hDLGNBQU0sZUFBZSxFQUFFLFVBQVUsT0FBTztBQUN4QyxVQUFFLEtBQUssT0FBTztBQUNkLFVBQUUsS0FBSztBQUFBLFVBQ0w7QUFBQSxZQUNFLEdBQUcsT0FBTyxnQkFBZ0IsS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFlBQ2pELEdBQUcsRUFBRSxVQUFVLE9BQU87QUFBQSxZQUN0QixHQUFHLE9BQU8sZ0JBQWdCLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUNuRDtBQUFBLFVBQ0E7QUFBQSxRQUNGO0FBQ0EsVUFBRSxLQUFLO0FBQUEsVUFDTDtBQUFBLFlBQ0UsSUFBSSxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsWUFDM0IsSUFBSSxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsWUFDM0IsSUFBSSxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQUEsVUFDN0I7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUVBLFlBQUksQ0FBQyxFQUFFLFdBQVcsaUJBQWlCLEVBQUUsY0FBYyxLQUFLO0FBQ3RELFlBQUUsVUFBVTtBQUNaLFlBQUUsY0FBYztBQUNoQjtBQUNBLHFCQUFXLEVBQUUsUUFBUSxJQUFVLGVBQVEsRUFBRSxHQUFHLEVBQUUsSUFBSSxNQUFNLEVBQUUsQ0FBQyxHQUFHLE9BQU87QUFDckUsZ0JBQU0sS0FBSyxnQkFBZ0IsTUFBTSxFQUFFO0FBQ25DLGlCQUFPLFlBQVksSUFBVSxlQUFRLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxDQUFDLENBQUM7QUFBQSxRQUNyRDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBR0EsUUFBSSxDQUFDLGNBQWM7QUFDakIsaUJBQVcsTUFBTSxNQUFNLGdCQUFnQjtBQUNyQyxZQUFJLEdBQUcsV0FBVyxFQUFHO0FBQ3JCLFlBQUksT0FBTyxTQUFTLFdBQVcsR0FBRyxRQUFRLEtBQUssR0FBRyxTQUFTLE1BQU07QUFDL0QsYUFBRyxXQUFXO0FBQ2Qsb0JBQVUsYUFBYSxVQUFVO0FBQ2pDLGdCQUFNLEtBQUssV0FBVyxLQUFLLEdBQUc7QUFDOUIscUJBQVcsR0FBRyxRQUFRLFdBQVcsTUFBTSxFQUFFLElBQUksSUFBVSxlQUFRLEdBQUcsS0FBSyxDQUFDLENBQUMsR0FBRyxVQUFVO0FBQ3RGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLFdBQVMsb0JBQTBCO0FBQ2pDLFFBQUksY0FBYztBQUVoQixtQkFBYSxLQUFLLFlBQVlBLFFBQU8sY0FBYyxTQUFTLElBQUk7QUFDaEUsbUJBQWEsU0FBUyxXQUFXLElBQUk7QUFDckMsWUFBTSxPQUFPLEtBQUssSUFBSSxPQUFPLEdBQUc7QUFDaEMsWUFBTSxPQUFPLEtBQUssSUFBSSxPQUFPLEdBQUc7QUFDaEMsbUJBQWEsS0FBSztBQUFBLFFBQ2hCO0FBQUEsVUFDRSxHQUFHLE9BQU8sU0FBUyxJQUFJLE9BQU87QUFBQSxVQUM5QixHQUFHLE9BQU8sU0FBUyxJQUFJO0FBQUEsVUFDdkIsR0FBRyxPQUFPLFNBQVMsSUFBSSxPQUFPO0FBQUEsUUFDaEM7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUNBLG1CQUFhLEtBQUssVUFBVSxFQUFFLEdBQUcsT0FBTyxLQUFLLEdBQUcsS0FBSyxHQUFHLE9BQU8sSUFBSSxHQUFHLElBQUk7QUFDMUUscUJBQWU7QUFDZixZQUFNLEtBQUssUUFBUSxHQUFHO0FBQ3RCO0FBQUEsSUFDRjtBQUVBLFFBQUksT0FBK0I7QUFDbkMsUUFBSSxRQUFRO0FBQ1osZUFBVyxLQUFLLE1BQU0sT0FBTztBQUMzQixVQUFJLEVBQUUsVUFBVSxDQUFDLEVBQUUsVUFBVztBQUM5QixZQUFNLElBQUksRUFBRSxLQUFLLFlBQVk7QUFDN0IsWUFBTSxJQUFJLEtBQUssTUFBTSxFQUFFLElBQUksT0FBTyxTQUFTLEdBQUcsRUFBRSxLQUFLLE9BQU8sU0FBUyxJQUFJLE1BQU0sRUFBRSxJQUFJLE9BQU8sU0FBUyxDQUFDO0FBQ3RHLFVBQUksSUFBSSxPQUFPO0FBQ2IsZ0JBQVE7QUFDUixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFDQSxRQUFJLE1BQU07QUFDUixxQkFBZTtBQUNmLFdBQUssS0FBSyxZQUFZQSxRQUFPLGNBQWMsd0JBQXdCLElBQUk7QUFDdkUsV0FBSyxTQUFTLFdBQVcsS0FBSztBQUM5QixZQUFNLFNBQVM7QUFDZixVQUFJLENBQUMsS0FBSyxTQUFTO0FBQ2pCLGFBQUssVUFBVTtBQUNmO0FBQ0EsbUJBQVcsS0FBSyxRQUFRLE9BQU8sU0FBUyxNQUFNLEVBQUUsSUFBSSxJQUFVLGVBQVEsR0FBRyxLQUFLLENBQUMsQ0FBQyxHQUFHLFNBQVM7QUFBQSxNQUM5RjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsV0FBUyxlQUFlLE1BQXFCLElBQTRCO0FBQ3ZFLFVBQU0sTUFBTSxJQUFVLGVBQVEsRUFBRSxXQUFXLElBQUksSUFBSTtBQUNuRCxVQUFNLE9BQU8sSUFBSSxPQUFPO0FBQ3hCLFFBQUksT0FBTyxLQUFNLFFBQU87QUFDeEIsUUFBSSxhQUFhLElBQUk7QUFDckIsY0FBVSxJQUFJLE1BQU0sR0FBRztBQUN2QixjQUFVLE1BQU0sT0FBTztBQUN2QixVQUFNLE9BQU8sVUFBVSxpQkFBaUIsTUFBTSxXQUFXLEtBQUs7QUFDOUQsV0FBTyxLQUFLLFdBQVc7QUFBQSxFQUN6QjtBQUVBLFdBQVMsY0FBMkI7QUFDbEMsUUFBSSxRQUFRO0FBQ1osUUFBSSxRQUFRO0FBQ1osUUFBSSxLQUFLLElBQUksTUFBTSxLQUFLLEtBQUssSUFBSSxXQUFXLEVBQUcsVUFBUztBQUN4RCxRQUFJLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxJQUFJLFlBQVksRUFBRyxVQUFTO0FBQ3pELFFBQUksS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLElBQUksU0FBUyxFQUFHLFVBQVM7QUFDdEQsUUFBSSxLQUFLLElBQUksTUFBTSxLQUFLLEtBQUssSUFBSSxXQUFXLEVBQUcsVUFBUztBQUN4RCxRQUFJLFlBQVksS0FBSyxJQUFJLFdBQVcsS0FBSyxLQUFLLElBQUksWUFBWTtBQUc5RCxVQUFNLE1BQU0sVUFBVSxjQUFjLFVBQVUsWUFBWSxJQUFJLENBQUM7QUFDL0QsZUFBVyxNQUFNLEtBQUs7QUFDcEIsVUFBSSxDQUFDLEdBQUk7QUFDVCxVQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxLQUFLLENBQUMsSUFBSSxLQUFNLFVBQVMsR0FBRyxLQUFLLENBQUM7QUFDeEQsVUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLENBQUMsS0FBSyxDQUFDLElBQUksS0FBTSxVQUFTLEdBQUcsS0FBSyxDQUFDO0FBQ3hELFVBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLEtBQUssQ0FBQyxJQUFJLEtBQU0sV0FBVSxHQUFHLEtBQUssQ0FBQyxJQUFJO0FBQzdELFVBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLEtBQUssQ0FBQyxJQUFJLE1BQU07QUFDcEMsbUJBQWlCLGlCQUFVLE1BQU0sV0FBVyxHQUFHLEtBQUssQ0FBQyxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQUEsTUFDM0U7QUFDQSxVQUFJLEdBQUcsUUFBUSxDQUFDLEdBQUcsUUFBUyxjQUFhO0FBQ3pDLFVBQUksR0FBRyxRQUFRLENBQUMsR0FBRyxXQUFXLEdBQUcsUUFBUSxDQUFDLEdBQUcsUUFBUyxjQUFhO0FBQ25FLFVBQUksR0FBRyxRQUFRLENBQUMsR0FBRyxRQUFTLGFBQVk7QUFDeEMsVUFBSSxHQUFHLFFBQVEsQ0FBQyxHQUFHLFFBQVMsY0FBYTtBQUFBLElBQzNDO0FBRUEsVUFBTSxRQUFxQjtBQUFBLE1BQ3pCLE9BQWEsaUJBQVUsTUFBTSxPQUFPLElBQUksQ0FBQztBQUFBLE1BQ3pDLE9BQWEsaUJBQVUsTUFBTSxPQUFPLElBQUksQ0FBQztBQUFBLE1BQ3pDLGFBQWE7QUFBQSxNQUNiO0FBQUEsTUFDQSxhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsSUFDZjtBQUVBLGlCQUFhO0FBQ2IsaUJBQWE7QUFDYixpQkFBYTtBQUNiLFdBQU87QUFBQSxFQUNUO0FBRUEsV0FBUyxlQUFlLElBQWtCO0FBQ3hDLHNCQUFrQjtBQUVsQixRQUFJLGFBQWEsR0FBRztBQUNsQixvQkFBYztBQUNkLFVBQUksY0FBYyxFQUFHLFNBQVE7QUFBQSxJQUMvQjtBQUVBLGVBQVcsTUFBTSxNQUFNLGdCQUFnQjtBQUNyQyxVQUFJLEdBQUcsV0FBVyxFQUFHLElBQUcsV0FBVyxLQUFLLElBQUksR0FBRyxHQUFHLFdBQVcsRUFBRTtBQUFBLElBQ2pFO0FBRUEsVUFBTSxRQUFRLFdBQVcsYUFBYSxDQUFDLFNBQ25DLFlBQVksSUFDWixFQUFFLE9BQU8sR0FBRyxPQUFPLEdBQUcsYUFBYSxPQUFPLFdBQVcsT0FBTyxhQUFhLE9BQU8sYUFBYSxNQUFNO0FBRXZHLFFBQUksY0FBYyxXQUFXLGFBQWEsQ0FBQyxRQUFRO0FBQ2pELHdCQUFrQjtBQUFBLElBQ3BCO0FBQ0EsaUJBQWE7QUFFYixRQUFJLE1BQU0sYUFBYTtBQUNyQixpQkFBVztBQUFBLElBQ2I7QUFFQSxXQUFPLE9BQU8sSUFBSSxRQUFRLEtBQUs7QUFHL0IsUUFBSSxXQUFXLGFBQWEsQ0FBQyxrQkFBa0IsS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE9BQU8sS0FBSyxJQUFJLE1BQU0sS0FBSyxJQUFJLE1BQU07QUFFMUcsWUFBTSxlQUFlLE9BQU8sTUFBTSxLQUFLO0FBQ3ZDLFVBQUksT0FBTyxlQUFlO0FBQzFCLGFBQU8sT0FBTyxLQUFLLEdBQUksU0FBUSxLQUFLLEtBQUs7QUFDekMsYUFBTyxPQUFPLENBQUMsS0FBSyxHQUFJLFNBQVEsS0FBSyxLQUFLO0FBQzFDLGdCQUFVLE9BQU8sS0FBSyxJQUFJLEdBQUcsT0FBTyxFQUFFO0FBQUEsSUFDeEM7QUFHQSxVQUFNLEtBQUs7QUFHWCxlQUFXLEtBQUssTUFBTSxPQUFPO0FBQzNCLFVBQUksRUFBRSxPQUFRO0FBQ2QsVUFBSSxpQkFBaUIsR0FBRztBQUN0QixjQUFNLGFBQWEsSUFBVSxlQUFRO0FBQ3JDLGVBQU8sWUFBWSxpQkFBaUIsVUFBVTtBQUM5QyxVQUFFLEtBQUssNEJBQTRCLEVBQUUsR0FBRyxXQUFXLEdBQUcsR0FBRyxXQUFXLEdBQUcsR0FBRyxXQUFXLEVBQUUsQ0FBQztBQUN4RixVQUFFLEtBQUssU0FBUyxLQUFLLFVBQVU7QUFDL0IsVUFBRSxLQUFLLFNBQVMsSUFBSSxPQUFPO0FBQzNCO0FBQUEsTUFDRjtBQUVBLFlBQU0sSUFBSSxFQUFFLEtBQUssWUFBWTtBQUM3QixZQUFNLElBQUksRUFBRSxLQUFLLFNBQVM7QUFDMUIsUUFBRSxLQUFLLFNBQVMsSUFBSSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUNqQyxRQUFFLEtBQUssV0FBVyxJQUFJLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUV4QyxVQUFJLEVBQUUsY0FBYyxHQUFHO0FBQ3JCLFVBQUUsZUFBZTtBQUNqQjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLEtBQUssRUFBRSxLQUFLLE9BQU87QUFDekIsWUFBTSxRQUFRLEtBQUssTUFBTSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUN6QyxZQUFNLFVBQVUsRUFBRSxTQUFTLElBQUksRUFBRSxJQUFJO0FBRXJDLFVBQUksRUFBRSxZQUFZLFdBQVcsRUFBRSxJQUFJLFFBQVEsUUFBUSxPQUFRLEVBQUUsV0FBVyxRQUFRLE9BQU8sRUFBRSxJQUFJLE9BQVE7QUFDbkcsVUFBRSxTQUFTO0FBQ1gsVUFBRSxLQUFLLFVBQVU7QUFDakIsVUFBRSxTQUFTLFdBQVcsS0FBSztBQUMzQixVQUFFLEtBQUssV0FBVyxLQUFLO0FBQ3ZCO0FBQ0EsY0FBTSxNQUFNLElBQVUsZUFBUSxFQUFFLEdBQUcsRUFBRSxJQUFJLEtBQUssRUFBRSxDQUFDO0FBQ2pELGtCQUFVLGFBQWEsS0FBSyxFQUFFLFVBQVU7QUFDeEMsY0FBTSxLQUFLLG1CQUFtQixLQUFLLEVBQUU7QUFDckMsbUJBQVcsRUFBRSxRQUFRLEtBQUssVUFBVTtBQUNwQyxlQUFPLFlBQVksR0FBRztBQUFBLE1BQ3hCLFdBQVcsQ0FBQyxFQUFFLFlBQVksV0FBVyxFQUFFLFNBQVMsV0FBVyxFQUFFLEtBQUssUUFBUSxJQUFJLE9BQU87QUFDbkYsVUFBRSxVQUFVO0FBQ1o7QUFDQSxjQUFNLEtBQUssZ0JBQWdCLEtBQUssRUFBRTtBQUNsQyxtQkFBVyxFQUFFLFFBQVEsRUFBRSxLQUFLLFNBQVMsTUFBTSxFQUFFLElBQUksSUFBVSxlQUFRLEdBQUcsTUFBTSxDQUFDLENBQUMsR0FBRyxVQUFVO0FBQzNGLGVBQU8sWUFBWSxFQUFFLEtBQUssUUFBUTtBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUdBLGVBQVcsUUFBUSxNQUFNLGFBQWE7QUFDcEMsVUFBSSxDQUFDLEtBQUssU0FBUyxPQUFPLFNBQVMsV0FBVyxLQUFLLFFBQVEsS0FBSyxLQUFLLFFBQVE7QUFDM0UsYUFBSyxRQUFRO0FBQ2IsZUFBTyxpQkFBaUI7QUFDeEIsa0JBQVUsb0JBQW9CLEtBQUssUUFBUTtBQUMzQyxjQUFNLEtBQUssZ0JBQWdCLElBQUk7QUFDL0IsbUJBQVcsS0FBSyxRQUFRLEtBQUssU0FBUyxNQUFNLEVBQUUsSUFBSSxJQUFVLGVBQVEsR0FBRyxLQUFLLENBQUMsQ0FBQyxHQUFHLFNBQVM7QUFDMUYsV0FBRyxVQUFVLHNCQUFzQixLQUFLLElBQUksT0FBTyxLQUFLLE1BQU0sS0FBSyxHQUFHO0FBQ3RFLFdBQUcsc0JBQXNCLE1BQU0sV0FBVztBQUMxQyxhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFHQSxRQUFJLFdBQVcsV0FBVztBQUN4QixVQUFJLGtCQUFrQixFQUFHLG1CQUFrQixLQUFLLElBQUksR0FBRyxrQkFBa0IsRUFBRTtBQUMzRSxZQUFNLFNBQVMsT0FBTyx1QkFBdUIsTUFBTSxjQUFjO0FBQ2pFLFlBQU0sZUFBZSxPQUFPLHNCQUFzQixNQUFNLGNBQWM7QUFDdEUsWUFBTSxhQUFhLGtCQUFrQixLQUFLLE9BQU8sU0FBUyxXQUFXLFFBQVEsSUFBSTtBQUNqRixZQUFNLEVBQUUsUUFBUSxRQUFRLElBQUksT0FBTztBQUFBLFFBQ2pDO0FBQUEsUUFDQSxPQUFPO0FBQUEsUUFDUDtBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1A7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFFQSxVQUFJLFNBQVM7QUFDWCxtQkFBVyxJQUFJLE9BQU8sU0FBUyxNQUFNLEVBQUUsSUFBSSxJQUFVLGVBQVEsR0FBRyxLQUFLLENBQUMsQ0FBQyxHQUFHLGdCQUFnQjtBQUMxRixXQUFHLFVBQVUsNEJBQTRCLENBQUc7QUFBQSxNQUM5QztBQUVBLFVBQUksUUFBUTtBQUNWO0FBQ0EsZ0JBQVE7QUFDUixxQkFBYTtBQUNiLDBCQUFrQjtBQUNsQixZQUFJLGFBQWMsbUJBQWtCO0FBQ3BDLGVBQU8sU0FBUyxVQUFVLEtBQUs7QUFDL0IsZUFBTyxNQUFNO0FBQ2IsY0FBTSxLQUFLLFVBQVUsSUFBSTtBQUN6QixXQUFHLFVBQVUscURBQXFELEdBQUc7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFFQSxjQUFVLE9BQU8sRUFBRTtBQUNuQixVQUFNLGNBQWMsY0FBYztBQUFBLEVBQ3BDO0FBRUEsV0FBUyxhQUFhLElBQWtCO0FBQ3RDLFFBQUksV0FBVyxTQUFTO0FBRXRCLFlBQU0sT0FBTyxLQUFLLElBQUksWUFBWSxJQUFJLElBQUksS0FBTyxJQUFJO0FBQ3JELGdCQUFVLElBQUksTUFBTSxNQUFNLEdBQUc7QUFDN0IsYUFBTyxTQUFTLElBQUksT0FBTyxNQUFNLE1BQU0sSUFBSTtBQUMzQyxhQUFPLE9BQU8sU0FBUztBQUN2QjtBQUFBLElBQ0Y7QUFFQSxjQUFVO0FBQUEsTUFDUixPQUFPLFNBQVM7QUFBQSxNQUNoQixPQUFPLFNBQVMsS0FBSyxPQUFPLFdBQVcsT0FBTztBQUFBLE1BQzlDLE9BQU8sU0FBUztBQUFBLElBQ2xCO0FBRUEsVUFBTSxZQUFZLEtBQUssSUFBSSxRQUFRLElBQUk7QUFDdkMsVUFBTSxXQUFXLEtBQUssSUFBSSxRQUFRLElBQUk7QUFDdEMsZUFBVztBQUFBLE1BQ1QsVUFBVSxJQUFJLEtBQUssSUFBSSxNQUFNLElBQUk7QUFBQSxNQUNqQyxLQUFLLElBQUksTUFBTSxVQUFVLElBQUksUUFBUTtBQUFBLE1BQ3JDLFVBQVUsSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJO0FBQUEsSUFDbkM7QUFHQSxVQUFNLFNBQVMsSUFBVSxlQUFRLEVBQUUsV0FBVyxZQUFZLFNBQVM7QUFDbkUsVUFBTSxXQUFXLE9BQU8sT0FBTztBQUMvQixRQUFJLFdBQVcsS0FBSztBQUNsQixhQUFPLGFBQWEsUUFBUTtBQUM1QixnQkFBVSxJQUFJLFdBQVcsTUFBTTtBQUMvQixnQkFBVSxNQUFNO0FBQ2hCLFlBQU0sT0FBTyxVQUFVLGlCQUFpQixNQUFNLGlCQUFpQixLQUFLO0FBQ3BFLFVBQUksS0FBSyxTQUFTLEtBQUssS0FBSyxDQUFDLEVBQUUsV0FBVyxVQUFVO0FBQ2xELGNBQU0sVUFBVSxLQUFLLElBQUksTUFBTSxLQUFLLENBQUMsRUFBRSxXQUFXLElBQUk7QUFDdEQsbUJBQVcsS0FBSyxTQUFTLEVBQUUsZ0JBQWdCLFFBQVEsT0FBTztBQUFBLE1BQzVEO0FBQUEsSUFDRjtBQUVBLFdBQU8sU0FBUyxLQUFLLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxFQUFFLENBQUM7QUFDckQsV0FBTyxPQUFPLFNBQVM7QUFBQSxFQUN6QjtBQUVBLFdBQVMsYUFBbUI7QUFDMUIsUUFBSSxhQUFjLG1CQUFrQjtBQUNwQyxVQUFNLGNBQWM7QUFDcEIsV0FBTyxNQUFNO0FBQ2IsY0FBVSxNQUFNO0FBQ2hCLFdBQU8sU0FBUyxVQUFVLEtBQUs7QUFDL0IsWUFBUTtBQUNSLFlBQVE7QUFDUixpQkFBYTtBQUNiLGtCQUFjO0FBQ2QsbUJBQWU7QUFDZixrQkFBYztBQUNkLGVBQVcsS0FBSyxNQUFNLFlBQWEsR0FBRSxRQUFRO0FBQzdDLE9BQUcsc0JBQXNCLE1BQU0sV0FBVztBQUMxQyxPQUFHLFVBQVUseUNBQXlDO0FBQUEsRUFDeEQ7QUFFQSxXQUFTLGNBQWlDO0FBQ3hDLFdBQU87QUFBQSxNQUNMO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxZQUFZLE9BQU8sV0FBVyxRQUFRLENBQUMsQ0FBQztBQUFBLE1BQ3hDLE9BQU87QUFBQSxNQUNQO0FBQUEsTUFDQSxjQUFjLE1BQU0sWUFBWSxPQUFPLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRTtBQUFBLE1BQ3ZELGNBQWMsTUFBTSxZQUFZO0FBQUEsTUFDaEM7QUFBQSxNQUNBO0FBQUEsTUFDQSxVQUFVLE9BQU87QUFBQSxNQUNqQixRQUFRLE9BQU8sdUJBQXVCLE1BQU0sY0FBYztBQUFBLE1BQzFELFVBQVUsZUFBZSxhQUFhLE9BQU87QUFBQSxNQUM3QyxRQUFRO0FBQUEsUUFDTixHQUFHLE9BQU8sT0FBTyxTQUFTLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUN0QyxHQUFHLE9BQU8sT0FBTyxTQUFTLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUN0QyxHQUFHLE9BQU8sT0FBTyxTQUFTLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUN0QyxLQUFLLE9BQU8sT0FBTyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsUUFDakMsVUFBVSxPQUFPO0FBQUEsUUFDakIsY0FBYyxPQUFPLHNCQUFzQixNQUFNLGNBQWM7QUFBQSxNQUNqRTtBQUFBLE1BQ0EsUUFBUSxPQUFPLFFBQVE7QUFBQSxJQUN6QjtBQUFBLEVBQ0Y7QUFFQSxRQUFNLGFBQXlCO0FBQUEsSUFDN0IsSUFBSSxRQUFRO0FBQ1YsYUFBTyxZQUFZO0FBQUEsSUFDckI7QUFBQSxJQUNBLElBQUksU0FBaUI7QUFDbkIsWUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3hELGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHVCQUFlLElBQUksRUFBRTtBQUFBLE1BQ3ZCO0FBQ0EsbUJBQWEsSUFBSSxFQUFFO0FBQUEsSUFDckI7QUFBQSxJQUNBLFFBQVE7QUFDTixlQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0EsU0FBUztBQUNQLGVBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLElBQ0EsaUJBQWlCLE9BQWU7QUFDOUIsWUFBTSxPQUFPLE1BQU0sWUFBWSxLQUFLO0FBQ3BDLFVBQUksQ0FBQyxLQUFNO0FBQ1gsYUFBTyxTQUFTLEtBQUssU0FBUyxNQUFNLEVBQUUsSUFBSSxJQUFVLGVBQVEsR0FBRyxLQUFLLENBQUMsQ0FBQyxDQUFDO0FBQ3ZFLHFCQUFlLElBQUksRUFBRTtBQUFBLElBQ3ZCO0FBQUEsSUFDQSxjQUFjO0FBQ1osbUJBQWE7QUFBQSxJQUNmO0FBQUEsRUFDRjtBQUNBLFNBQU8sT0FBTztBQUdkLFFBQU0sUUFBUSxJQUFVLGFBQU07QUFDOUIsTUFBSSxjQUFjO0FBQ2xCLFFBQU0sVUFBVSxJQUFJO0FBRXBCLFdBQVMsTUFBTSxLQUFtQjtBQUNoQywwQkFBc0IsS0FBSztBQUMzQixVQUFNLE9BQU8sR0FBRztBQUNoQixVQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sTUFBTSxTQUFTLENBQUM7QUFFMUMsUUFBSSxDQUFDLFFBQVE7QUFDWCxxQkFBZTtBQUNmLGFBQU8sZUFBZSxTQUFTO0FBQzdCLHVCQUFlLE9BQU87QUFDdEIsdUJBQWU7QUFBQSxNQUNqQjtBQUFBLElBQ0Y7QUFFQSxpQkFBYSxFQUFFO0FBQ2YsT0FBRyxPQUFPLElBQUksWUFBWSxHQUFHLFFBQVEsT0FBTyxhQUFhLE9BQU8sWUFBWTtBQUM1RSxhQUFTLE9BQU8sT0FBTyxNQUFNO0FBQUEsRUFDL0I7QUFFQSx3QkFBc0IsS0FBSztBQUM3QjtBQUVBLFVBQVUsRUFBRSxNQUFNLENBQUMsUUFBUTtBQUN6QixVQUFRLE1BQU0sMENBQTBDLEdBQUc7QUFDN0QsQ0FBQzsiLAogICJuYW1lcyI6IFsiSG93bGVyR2xvYmFsIiwgIkhvd2xlciIsICJlIiwgImkiLCAiSG93bCIsICJTb3VuZCIsICJUSFJFRSIsICJSQVBJRVIiLCAiVEhSRUUiLCAiR0xURkxvYWRlciIsICJUSFJFRSIsICJSQVBJRVIiLCAiR0xURkxvYWRlciIsICJUSFJFRSIsICJUSFJFRSIsICJSQVBJRVIiXQp9Cg==
