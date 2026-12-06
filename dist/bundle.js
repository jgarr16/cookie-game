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
    const modelNames = [
      "sofa",
      "vase",
      "treat_jar",
      "plant_pot",
      "mug",
      "cookie_jar",
      "teapot",
      "cookie_plate",
      "cat_figurine"
    ];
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
      { kind: "cookie_plate", x: -5.42, y: 0.56, z: 1.78 },
      { kind: "teapot", x: -6.28, y: 0.56, z: 1.74 },
      { kind: "book", x: -6.55, y: 0.56, z: 2.42, color: 14244172 },
      { kind: "yarn", x: -4.8, y: 0.14, z: 1.1, color: 15093101 },
      // Living room Side Table & Bookshelf (including high tiers!)
      { kind: "mug", x: -8.12, y: 0.78, z: 4.82 },
      { kind: "plant_pot", x: -8.62, y: 0.78, z: 5.32 },
      { kind: "cookie_jar", x: -8.62, y: 0.78, z: 4.82 },
      { kind: "vase", x: -10.45, y: 1.18, z: 5.5 },
      { kind: "cat_figurine", x: -10.22, y: 1.18, z: 5.86 },
      { kind: "book", x: -10.55, y: 1.18, z: 4.9, color: 3903141 },
      { kind: "book", x: -10.55, y: 1.98, z: 4.5, color: 16032353 },
      { kind: "treat_jar", x: -10.45, y: 1.98, z: 3.9 },
      { kind: "teapot", x: -10.22, y: 1.98, z: 4.86 },
      { kind: "cookie_jar", x: -10.55, y: 2.89, z: 3.85 },
      { kind: "cat_figurine", x: -10.55, y: 2.89, z: 5.75 },
      // TV Console & Fireplace Mantle / Hearth
      { kind: "plant_pot", x: -10.9, y: 0.73, z: -0.95 },
      { kind: "cat_figurine", x: -10.76, y: 0.73, z: -1.65 },
      { kind: "cookie_plate", x: -10.76, y: 0.73, z: -2.35 },
      { kind: "vase", x: -10.9, y: 0.73, z: -3.05 },
      { kind: "yarn", x: -8.8, y: 0.14, z: -1.8, color: 5420936 },
      { kind: "teapot", x: -7.02, y: 1.39, z: -7.96 },
      { kind: "vase", x: -6.55, y: 1.39, z: -8 },
      { kind: "cat_figurine", x: -6, y: 1.39, z: -7.92 },
      { kind: "plant_pot", x: -5.45, y: 1.39, z: -8 },
      { kind: "cookie_jar", x: -4.95, y: 1.39, z: -7.96 },
      { kind: "bowl", x: -4.95, y: 0.37, z: -7.68, color: 15320170 },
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
    const isGlbFragile = kind === "vase" || kind === "treat_jar" || kind === "plant_pot" || kind === "mug" || kind === "cookie_jar" || kind === "teapot" || kind === "cookie_plate" || kind === "cat_figurine";
    if (isGlbFragile) {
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
      } else if (kind === "cookie_jar") {
        halfExtents.set(0.15, 0.21, 0.15);
        points = 95;
        shardColor = 16049089;
      } else if (kind === "teapot") {
        halfExtents.set(0.16, 0.15, 0.14);
        points = 80;
        shardColor = 7581838;
      } else if (kind === "cookie_plate") {
        halfExtents.set(0.17, 0.045, 0.17);
        points = 60;
        shardColor = 15789281;
      } else if (kind === "cat_figurine") {
        halfExtents.set(0.1, 0.17, 0.1);
        points = 90;
        shardColor = 16110714;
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
    if (isGlbFragile) {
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
      this.velocity.y = this.sneaking ? 6.6 : 8.45;
      if (mag > 0.1 && !this.sneaking) {
        this.velocity.x += dirX * 1.85;
        this.velocity.z += dirZ * 1.85;
      }
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.audio.play("jump", 0.1);
      this.particles.spawnDust(this.position, 6);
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
      8,
      true,
      RAPIER2.QueryFilterFlags.EXCLUDE_DYNAMIC,
      void 0,
      this.collider
    );
    const groundY = hit ? this.position.y + 0.15 - hit.timeOfImpact : 0;
    const heightAbove = Math.max(0, this.position.y - groundY);
    this.shadowBlob.position.set(this.position.x, groundY + 0.018, this.position.z);
    const shadowScale = Math.max(0.42, 1 - heightAbove * 0.18);
    this.shadowBlob.scale.setScalar(shadowScale);
    this.shadowBlob.material.opacity = Math.max(0.1, 0.28 - heightAbove * 0.05);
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
      this.bodyPivot.rotation.x = !this.grounded ? THREE3.MathUtils.clamp(-this.velocity.y * 0.055, -0.42, 0.42) : 0;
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
        const isCookieProp = p.kind === "cookie_jar" || p.kind === "cookie_plate";
        if (isCookieProp) {
          particles.spawnBurst(pos, 10, 13139259, {
            speed: 3.3,
            upBoost: 2.9,
            gravity: 13.5,
            scale: 0.85,
            life: 0.72,
            shape: "chip"
          });
        }
        audio.play("ceramic_shatter", 0.1, 80);
        awardChaos(p.points, pos, isCookieProp ? "CRUNCH!" : "SHATTER!");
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9ob3VzZS50cyIsICIuLi9zcmMvaHVtYW5zLnRzIiwgIi4uL3NyYy9raXR0ZW4udHMiLCAiLi4vc3JjL3BhcnRpY2xlcy50cyIsICIuLi9zcmMvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKiFcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIHRoZSBnbG9iYWwgY29udHJvbGxlci4gQWxsIGNvbnRhaW5lZCBtZXRob2RzIGFuZCBwcm9wZXJ0aWVzIGFwcGx5XG4gICAqIHRvIGFsbCBzb3VuZHMgdGhhdCBhcmUgY3VycmVudGx5IHBsYXlpbmcgb3Igd2lsbCBiZSBpbiB0aGUgZnV0dXJlLlxuICAgKi9cbiAgdmFyIEhvd2xlckdsb2JhbCA9IGZ1bmN0aW9uKCkge1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIENyZWF0ZSBhIGdsb2JhbCBJRCBjb3VudGVyLlxuICAgICAgc2VsZi5fY291bnRlciA9IDEwMDA7XG5cbiAgICAgIC8vIFBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cy5cbiAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sID0gW107XG4gICAgICBzZWxmLmh0bWw1UG9vbFNpemUgPSAxMDtcblxuICAgICAgLy8gSW50ZXJuYWwgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHt9O1xuICAgICAgc2VsZi5faG93bHMgPSBbXTtcbiAgICAgIHNlbGYuX211dGVkID0gZmFsc2U7XG4gICAgICBzZWxmLl92b2x1bWUgPSAxO1xuICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXl0aHJvdWdoJztcbiAgICAgIHNlbGYuX25hdmlnYXRvciA9ICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubmF2aWdhdG9yKSA/IHdpbmRvdy5uYXZpZ2F0b3IgOiBudWxsO1xuXG4gICAgICAvLyBQdWJsaWMgcHJvcGVydGllcy5cbiAgICAgIHNlbGYubWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBzZWxmLm5vQXVkaW8gPSBmYWxzZTtcbiAgICAgIHNlbGYudXNpbmdXZWJBdWRpbyA9IHRydWU7XG4gICAgICBzZWxmLmF1dG9TdXNwZW5kID0gdHJ1ZTtcbiAgICAgIHNlbGYuY3R4ID0gbnVsbDtcblxuICAgICAgLy8gU2V0IHRvIGZhbHNlIHRvIGRpc2FibGUgdGhlIGF1dG8gYXVkaW8gdW5sb2NrZXIuXG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSB0cnVlO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgIHNlbGYuX3NldHVwKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBnbG9iYWwgdm9sdW1lIGZvciBhbGwgc291bmRzLlxuICAgICAqIEBwYXJhbSAge0Zsb2F0fSB2b2wgVm9sdW1lIGZyb20gMC4wIHRvIDEuMC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXIvRmxvYXR9ICAgICBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbih2b2wpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2b2wgPSBwYXJzZUZsb2F0KHZvbCk7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgIC8vIERvbid0IHVwZGF0ZSBhbnkgb2YgdGhlIG5vZGVzIGlmIHdlIGFyZSBtdXRlZC5cbiAgICAgICAgaWYgKHNlbGYuX211dGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHVzaW5nIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIGFkanVzdCB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBjaGFuZ2Ugdm9sdW1lIGZvciBhbGwgSFRNTDUgYXVkaW8gbm9kZXMuXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hhbmdlIHRoZSB2b2x1bWVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIHZvbDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgbXV0aW5nIGFuZCB1bm11dGluZyBnbG9iYWxseS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBJcyBtdXRlZCBvciBub3QuXG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAvLyBXaXRoIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIG11dGUgdGhlIG1hc3RlciBnYWluLlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzZWxmLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYW5kIG11dGUgYWxsIEhUTUw1IEF1ZGlvIG5vZGVzLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgbWFyayB0aGUgYXVkaW8gbm9kZSBhcyBtdXRlZC5cbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IChtdXRlZCkgPyB0cnVlIDogc291bmQuX211dGVkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIHN0b3BwaW5nIGFsbCBzb3VuZHMgZ2xvYmFsbHkuXG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCBzdG9wIHRoZW0uXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0uc3RvcCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IGFsbCBjdXJyZW50bHkgbG9hZGVkIEhvd2wgb2JqZWN0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB0byBtYWtlIHN1cmUgaXQgaXMgZnVsbHkgcmVzZXQuXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvICYmIHNlbGYuY3R4ICYmIHR5cGVvZiBzZWxmLmN0eC5jbG9zZSAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHguY2xvc2UoKTtcbiAgICAgICAgc2VsZi5jdHggPSBudWxsO1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGNvZGVjIHN1cHBvcnQgb2Ygc3BlY2lmaWMgZXh0ZW5zaW9uLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXh0IEF1ZGlvIGZpbGUgZXh0ZW50aW9uLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59XG4gICAgICovXG4gICAgY29kZWNzOiBmdW5jdGlvbihleHQpIHtcbiAgICAgIHJldHVybiAodGhpcyB8fCBIb3dsZXIpLl9jb2RlY3NbZXh0LnJlcGxhY2UoL154LS8sICcnKV07XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldHVwIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBLZWVwcyB0cmFjayBvZiB0aGUgc3VzcGVuZC9yZXN1bWUgc3RhdGUgb2YgdGhlIEF1ZGlvQ29udGV4dC5cbiAgICAgIHNlbGYuc3RhdGUgPSBzZWxmLmN0eCA/IHNlbGYuY3R4LnN0YXRlIHx8ICdzdXNwZW5kZWQnIDogJ3N1c3BlbmRlZCc7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgYmVnaW4gdGhlIDMwLXNlY29uZCBzdXNwZW5kIHByb2Nlc3NcbiAgICAgIHNlbGYuX2F1dG9TdXNwZW5kKCk7XG5cbiAgICAgIC8vIENoZWNrIGlmIGF1ZGlvIGlzIGF2YWlsYWJsZS5cbiAgICAgIGlmICghc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIE5vIGF1ZGlvIGlzIGF2YWlsYWJsZSBvbiB0aGlzIHN5c3RlbSBpZiBub0F1ZGlvIGlzIHNldCB0byB0cnVlLlxuICAgICAgICBpZiAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGUgY2FucGxheXRocm91Z2ggZXZlbnQgaXMgYXZhaWxhYmxlLlxuICAgICAgICAgICAgaWYgKHR5cGVvZiB0ZXN0Lm9uY2FucGxheXRocm91Z2ggPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5JztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVGVzdCB0byBtYWtlIHN1cmUgYXVkaW8gaXNuJ3QgZGlzYWJsZWQgaW4gSW50ZXJuZXQgRXhwbG9yZXIuXG4gICAgICB0cnkge1xuICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuICAgICAgICBpZiAodGVzdC5tdXRlZCkge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2ggKGUpIHt9XG5cbiAgICAgIC8vIENoZWNrIGZvciBzdXBwb3J0ZWQgY29kZWNzLlxuICAgICAgaWYgKCFzZWxmLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fc2V0dXBDb2RlY3MoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBicm93c2VyIHN1cHBvcnQgZm9yIHZhcmlvdXMgY29kZWNzIGFuZCBjYWNoZSB0aGUgcmVzdWx0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwQ29kZWNzOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2YXIgYXVkaW9UZXN0ID0gbnVsbDtcblxuICAgICAgLy8gTXVzdCB3cmFwIGluIGEgdHJ5L2NhdGNoIGJlY2F1c2UgSUUxMSBpbiBzZXJ2ZXIgbW9kZSB0aHJvd3MgYW4gZXJyb3IuXG4gICAgICB0cnkge1xuICAgICAgICBhdWRpb1Rlc3QgPSAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykgPyBuZXcgQXVkaW8oKSA6IG51bGw7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmICghYXVkaW9UZXN0IHx8IHR5cGVvZiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHZhciBtcGVnVGVzdCA9IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXBlZzsnKS5yZXBsYWNlKC9ebm8kLywgJycpO1xuXG4gICAgICAvLyBPcGVyYSB2ZXJzaW9uIDwzMyBoYXMgbWl4ZWQgTVAzIHN1cHBvcnQsIHNvIHdlIG5lZWQgdG8gY2hlY2sgZm9yIGFuZCBibG9jayBpdC5cbiAgICAgIHZhciB1YSA9IHNlbGYuX25hdmlnYXRvciA/IHNlbGYuX25hdmlnYXRvci51c2VyQWdlbnQgOiAnJztcbiAgICAgIHZhciBjaGVja09wZXJhID0gdWEubWF0Y2goL09QUlxcLyhcXGQrKS9nKTtcbiAgICAgIHZhciBpc09sZE9wZXJhID0gKGNoZWNrT3BlcmEgJiYgcGFyc2VJbnQoY2hlY2tPcGVyYVswXS5zcGxpdCgnLycpWzFdLCAxMCkgPCAzMyk7XG4gICAgICB2YXIgY2hlY2tTYWZhcmkgPSB1YS5pbmRleE9mKCdTYWZhcmknKSAhPT0gLTEgJiYgdWEuaW5kZXhPZignQ2hyb21lJykgPT09IC0xO1xuICAgICAgdmFyIHNhZmFyaVZlcnNpb24gPSB1YS5tYXRjaCgvVmVyc2lvblxcLyguKj8pIC8pO1xuICAgICAgdmFyIGlzT2xkU2FmYXJpID0gKGNoZWNrU2FmYXJpICYmIHNhZmFyaVZlcnNpb24gJiYgcGFyc2VJbnQoc2FmYXJpVmVyc2lvblsxXSwgMTApIDwgMTUpO1xuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7XG4gICAgICAgIG1wMzogISEoIWlzT2xkT3BlcmEgJiYgKG1wZWdUZXN0IHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXAzOycpLnJlcGxhY2UoL15ubyQvLCAnJykpKSxcbiAgICAgICAgbXBlZzogISFtcGVnVGVzdCxcbiAgICAgICAgb3B1czogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwib3B1c1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dnOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nYTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3YXY6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2OyBjb2RlY3M9XCIxXCInKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdicpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBhYWM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgY2FmOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1jYWY7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRhOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGI6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG1wNDogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW1wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2ViYTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgd2VibTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgZG9sYnk6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7IGNvZGVjcz1cImVjLTNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGZsYWM6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1mbGFjOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vZmxhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKVxuICAgICAgfTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNvbWUgYnJvd3NlcnMvZGV2aWNlcyB3aWxsIG9ubHkgYWxsb3cgYXVkaW8gdG8gYmUgcGxheWVkIGFmdGVyIGEgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBBdHRlbXB0IHRvIGF1dG9tYXRpY2FsbHkgdW5sb2NrIGF1ZGlvIG9uIHRoZSBmaXJzdCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIENvbmNlcHQgZnJvbTogaHR0cDovL3BhdWxiYWthdXMuY29tL3R1dG9yaWFscy9odG1sNS93ZWItYXVkaW8tb24taW9zL1xuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfdW5sb2NrQXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gT25seSBydW4gdGhpcyBpZiBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkIGFuZCBpdCBoYXNuJ3QgYWxyZWFkeSBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKHNlbGYuX2F1ZGlvVW5sb2NrZWQgfHwgIXNlbGYuY3R4KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNvbWUgbW9iaWxlIGRldmljZXMvcGxhdGZvcm1zIGhhdmUgZGlzdG9ydGlvbiBpc3N1ZXMgd2hlbiBvcGVuaW5nL2Nsb3NpbmcgdGFicyBhbmQvb3Igd2ViIHZpZXdzLlxuICAgICAgLy8gQnVncyBpbiB0aGUgYnJvd3NlciAoZXNwZWNpYWxseSBNb2JpbGUgU2FmYXJpKSBjYW4gY2F1c2UgdGhlIHNhbXBsZVJhdGUgdG8gY2hhbmdlIGZyb20gNDQxMDAgdG8gNDgwMDAuXG4gICAgICAvLyBCeSBjYWxsaW5nIEhvd2xlci51bmxvYWQoKSwgd2UgY3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB3aXRoIHRoZSBjb3JyZWN0IHNhbXBsZVJhdGUuXG4gICAgICBpZiAoIXNlbGYuX21vYmlsZVVubG9hZGVkICYmIHNlbGYuY3R4LnNhbXBsZVJhdGUgIT09IDQ0MTAwKSB7XG4gICAgICAgIHNlbGYuX21vYmlsZVVubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2NyYXRjaCBidWZmZXIgZm9yIGVuYWJsaW5nIGlPUyB0byBkaXNwb3NlIG9mIHdlYiBhdWRpbyBidWZmZXJzIGNvcnJlY3RseSwgYXMgcGVyOlxuICAgICAgLy8gaHR0cDovL3N0YWNrb3ZlcmZsb3cuY29tL3F1ZXN0aW9ucy8yNDExOTY4NFxuICAgICAgc2VsZi5fc2NyYXRjaEJ1ZmZlciA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlcigxLCAxLCAyMjA1MCk7XG5cbiAgICAgIC8vIENhbGwgdGhpcyBtZXRob2Qgb24gdG91Y2ggc3RhcnQgdG8gY3JlYXRlIGFuZCBwbGF5IGEgYnVmZmVyLFxuICAgICAgLy8gdGhlbiBjaGVjayBpZiB0aGUgYXVkaW8gYWN0dWFsbHkgcGxheWVkIHRvIGRldGVybWluZSBpZlxuICAgICAgLy8gYXVkaW8gaGFzIG5vdyBiZWVuIHVubG9ja2VkIG9uIGlPUywgQW5kcm9pZCwgZXRjLlxuICAgICAgdmFyIHVubG9jayA9IGZ1bmN0aW9uKGUpIHtcbiAgICAgICAgLy8gQ3JlYXRlIGEgcG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzIHRoYXQgY2FuXG4gICAgICAgIC8vIGJlIHVzZWQgZm9yIHBsYXlpbmcgc291bmRzIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi4gSFRNTDVcbiAgICAgICAgLy8gQXVkaW8gb2JqZWN0cyBtdXN0IGJlIGluZGl2aWR1YWxseSB1bmxvY2tlZCwgYXMgb3Bwb3NlZFxuICAgICAgICAvLyB0byB0aGUgV2ViQXVkaW8gQVBJIHdoaWNoIG9ubHkgbmVlZHMgYSBzaW5nbGUgYWN0aXZhdGlvbi5cbiAgICAgICAgLy8gVGhpcyBtdXN0IG9jY3VyIGJlZm9yZSBXZWJBdWRpbyBzZXR1cCBvciB0aGUgc291cmNlLm9uZW5kZWRcbiAgICAgICAgLy8gZXZlbnQgd2lsbCBub3QgZmlyZS5cbiAgICAgICAgd2hpbGUgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCA8IHNlbGYuaHRtbDVQb29sU2l6ZSkge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgYXVkaW9Ob2RlID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIE1hcmsgdGhpcyBBdWRpbyBvYmplY3QgYXMgdW5sb2NrZWQgdG8gZW5zdXJlIGl0IGNhbiBnZXQgcmV0dXJuZWRcbiAgICAgICAgICAgIC8vIHRvIHRoZSB1bmxvY2tlZCBwb29sIHdoZW4gcmVsZWFzZWQuXG4gICAgICAgICAgICBhdWRpb05vZGUuX3VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgICAgLy8gQWRkIHRoZSBhdWRpbyBub2RlIHRvIHRoZSBwb29sLlxuICAgICAgICAgICAgc2VsZi5fcmVsZWFzZUh0bWw1QXVkaW8oYXVkaW9Ob2RlKTtcbiAgICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFueSBhc3NpZ25lZCBhdWRpbyBub2RlcyBhbmQgdW5sb2NrIHRoZW0uXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgdW5sb2NrIHRoZSBhdWRpbyBub2Rlcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUuX3VubG9ja2VkKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5sb2FkKCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXggQW5kcm9pZCBjYW4gbm90IHBsYXkgaW4gc3VzcGVuZCBzdGF0ZS5cbiAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhbiBlbXB0eSBidWZmZXIuXG4gICAgICAgIHZhciBzb3VyY2UgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IHNlbGYuX3NjcmF0Y2hCdWZmZXI7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KHNlbGYuY3R4LmRlc3RpbmF0aW9uKTtcblxuICAgICAgICAvLyBQbGF5IHRoZSBlbXB0eSBidWZmZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNvdXJjZS5ub3RlT24oMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291cmNlLnN0YXJ0KDApO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2FsbGluZyByZXN1bWUoKSBvbiBhIHN0YWNrIGluaXRpYXRlZCBieSB1c2VyIGdlc3R1cmUgaXMgd2hhdCBhY3R1YWxseSB1bmxvY2tzIHRoZSBhdWRpbyBvbiBBbmRyb2lkIENocm9tZSA+PSA1NS5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldHVwIGEgdGltZW91dCB0byBjaGVjayB0aGF0IHdlIGFyZSB1bmxvY2tlZCBvbiB0aGUgbmV4dCBldmVudCBsb29wLlxuICAgICAgICBzb3VyY2Uub25lbmRlZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNvdXJjZS5kaXNjb25uZWN0KDApO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSB1bmxvY2tlZCBzdGF0ZSBhbmQgcHJldmVudCB0aGlzIGNoZWNrIGZyb20gaGFwcGVuaW5nIGFnYWluLlxuICAgICAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIHRoZSB0b3VjaCBzdGFydCBsaXN0ZW5lci5cbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICAgICAgLy8gTGV0IGFsbCBzb3VuZHMga25vdyB0aGF0IGF1ZGlvIGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3VubG9jaycpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGEgdG91Y2ggc3RhcnQgbGlzdGVuZXIgdG8gYXR0ZW1wdCBhbiB1bmxvY2sgaW4uXG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFuIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLiBJZiBub25lIGFyZSBsZWZ0LFxuICAgICAqIHJldHVybiBhIG5ldyBBdWRpbyBvYmplY3QgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgKiBAcmV0dXJuIHtBdWRpb30gSFRNTDUgQXVkaW8gb2JqZWN0LlxuICAgICAqL1xuICAgIF9vYnRhaW5IdG1sNUF1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIFJldHVybiB0aGUgbmV4dCBvYmplY3QgZnJvbSB0aGUgcG9vbCBpZiBvbmUgZXhpc3RzLlxuICAgICAgaWYgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCkge1xuICAgICAgICByZXR1cm4gc2VsZi5faHRtbDVBdWRpb1Bvb2wucG9wKCk7XG4gICAgICB9XG5cbiAgICAgIC8vLkNoZWNrIGlmIHRoZSBhdWRpbyBpcyBsb2NrZWQgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgIHZhciB0ZXN0UGxheSA9IG5ldyBBdWRpbygpLnBsYXkoKTtcbiAgICAgIGlmICh0ZXN0UGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHRlc3RQbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgdGVzdFBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgdGVzdFBsYXkuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdIVE1MNSBBdWRpbyBwb29sIGV4aGF1c3RlZCwgcmV0dXJuaW5nIHBvdGVudGlhbGx5IGxvY2tlZCBhdWRpbyBvYmplY3QuJyk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gbmV3IEF1ZGlvKCk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBhY3RpdmF0ZWQgSFRNTDUgQXVkaW8gb2JqZWN0IHRvIHRoZSBwb29sLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfcmVsZWFzZUh0bWw1QXVkaW86IGZ1bmN0aW9uKGF1ZGlvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBEb24ndCBhZGQgYXVkaW8gdG8gdGhlIHBvb2wgaWYgd2UgZG9uJ3Qga25vdyBpZiBpdCBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChhdWRpby5fdW5sb2NrZWQpIHtcbiAgICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wucHVzaChhdWRpbyk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHN1c3BlbmQgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgYWZ0ZXIgbm8gc291bmQgaGFzIHBsYXllZCBmb3IgMzAgc2Vjb25kcy5cbiAgICAgKiBUaGlzIHNhdmVzIHByb2Nlc3NpbmcvZW5lcmd5IGFuZCBmaXhlcyB2YXJpb3VzIGJyb3dzZXItc3BlY2lmaWMgYnVncyB3aXRoIGF1ZGlvIGdldHRpbmcgc3R1Y2suXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvU3VzcGVuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCB8fCAhc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnN1c3BlbmQgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGFueSBzb3VuZHMgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxzZWxmLl9ob3dsc1tpXS5fc291bmRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl9zb3VuZHNbal0uX3BhdXNlZCkge1xuICAgICAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gc291bmQgaGFzIHBsYXllZCBhZnRlciAzMCBzZWNvbmRzLCBzdXNwZW5kIHRoZSBjb250ZXh0LlxuICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kaW5nJztcblxuICAgICAgICAvLyBIYW5kbGUgdXBkYXRpbmcgdGhlIHN0YXRlIG9mIHRoZSBhdWRpbyBjb250ZXh0IGFmdGVyIHN1c3BlbmRpbmcuXG4gICAgICAgIHZhciBoYW5kbGVTdXNwZW5zaW9uID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kZWQnO1xuXG4gICAgICAgICAgaWYgKHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCkge1xuICAgICAgICAgICAgZGVsZXRlIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZDtcbiAgICAgICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gRWl0aGVyIHRoZSBzdGF0ZSBnZXRzIHN1c3BlbmRlZCBvciBpdCBpcyBpbnRlcnJ1cHRlZC5cbiAgICAgICAgLy8gRWl0aGVyIHdheSwgd2UgbmVlZCB0byB1cGRhdGUgdGhlIHN0YXRlIHRvIHN1c3BlbmRlZC5cbiAgICAgICAgc2VsZi5jdHguc3VzcGVuZCgpLnRoZW4oaGFuZGxlU3VzcGVuc2lvbiwgaGFuZGxlU3VzcGVuc2lvbik7XG4gICAgICB9LCAzMDAwMCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHJlc3VtZSB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCB3aGVuIGEgbmV3IHNvdW5kIGlzIHBsYXllZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9SZXN1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcgJiYgc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCBzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgPT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgc2VsZi5jdHgucmVzdW1lKCkudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3J1bm5pbmcnO1xuXG4gICAgICAgICAgLy8gRW1pdCB0byBhbGwgSG93bHMgdGhhdCB0aGUgYXVkaW8gaGFzIHJlc3VtZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgncmVzdW1lJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGluZycpIHtcbiAgICAgICAgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuICB9O1xuXG4gIC8vIFNldHVwIHRoZSBnbG9iYWwgYXVkaW8gY29udHJvbGxlci5cbiAgdmFyIEhvd2xlciA9IG5ldyBIb3dsZXJHbG9iYWwoKTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGFuIGF1ZGlvIGdyb3VwIGNvbnRyb2xsZXIuXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgKi9cbiAgdmFyIEhvd2wgPSBmdW5jdGlvbihvKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gVGhyb3cgYW4gZXJyb3IgaWYgbm8gc291cmNlIGlzIHByb3ZpZGVkLlxuICAgIGlmICghby5zcmMgfHwgby5zcmMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdBbiBhcnJheSBvZiBzb3VyY2UgZmlsZXMgbXVzdCBiZSBwYXNzZWQgd2l0aCBhbnkgbmV3IEhvd2wuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgc2VsZi5pbml0KG8pO1xuICB9O1xuICBIb3dsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IEhvd2wgZ3JvdXAgb2JqZWN0LlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2F1dG9wbGF5ID0gby5hdXRvcGxheSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2Zvcm1hdCA9ICh0eXBlb2Ygby5mb3JtYXQgIT09ICdzdHJpbmcnKSA/IG8uZm9ybWF0IDogW28uZm9ybWF0XTtcbiAgICAgIHNlbGYuX2h0bWw1ID0gby5odG1sNSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX211dGVkID0gby5tdXRlIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbG9vcCA9IG8ubG9vcCB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX3Bvb2wgPSBvLnBvb2wgfHwgNTtcbiAgICAgIHNlbGYuX3ByZWxvYWQgPSAodHlwZW9mIG8ucHJlbG9hZCA9PT0gJ2Jvb2xlYW4nIHx8IG8ucHJlbG9hZCA9PT0gJ21ldGFkYXRhJykgPyBvLnByZWxvYWQgOiB0cnVlO1xuICAgICAgc2VsZi5fcmF0ZSA9IG8ucmF0ZSB8fCAxO1xuICAgICAgc2VsZi5fc3ByaXRlID0gby5zcHJpdGUgfHwge307XG4gICAgICBzZWxmLl9zcmMgPSAodHlwZW9mIG8uc3JjICE9PSAnc3RyaW5nJykgPyBvLnNyYyA6IFtvLnNyY107XG4gICAgICBzZWxmLl92b2x1bWUgPSBvLnZvbHVtZSAhPT0gdW5kZWZpbmVkID8gby52b2x1bWUgOiAxO1xuICAgICAgc2VsZi5feGhyID0ge1xuICAgICAgICBtZXRob2Q6IG8ueGhyICYmIG8ueGhyLm1ldGhvZCA/IG8ueGhyLm1ldGhvZCA6ICdHRVQnLFxuICAgICAgICBoZWFkZXJzOiBvLnhociAmJiBvLnhoci5oZWFkZXJzID8gby54aHIuaGVhZGVycyA6IG51bGwsXG4gICAgICAgIHdpdGhDcmVkZW50aWFsczogby54aHIgJiYgby54aHIud2l0aENyZWRlbnRpYWxzID8gby54aHIud2l0aENyZWRlbnRpYWxzIDogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhbGwgb3RoZXIgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSAwO1xuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmLl9lbmRUaW1lcnMgPSB7fTtcbiAgICAgIHNlbGYuX3F1ZXVlID0gW107XG4gICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbmVuZCA9IG8ub25lbmQgPyBbe2ZuOiBvLm9uZW5kfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uZmFkZSA9IG8ub25mYWRlID8gW3tmbjogby5vbmZhZGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkID0gby5vbmxvYWQgPyBbe2ZuOiBvLm9ubG9hZH1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWRlcnJvciA9IG8ub25sb2FkZXJyb3IgPyBbe2ZuOiBvLm9ubG9hZGVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheWVycm9yID0gby5vbnBsYXllcnJvciA/IFt7Zm46IG8ub25wbGF5ZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wYXVzZSA9IG8ub25wYXVzZSA/IFt7Zm46IG8ub25wYXVzZX1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXkgPSBvLm9ucGxheSA/IFt7Zm46IG8ub25wbGF5fV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc3RvcCA9IG8ub25zdG9wID8gW3tmbjogby5vbnN0b3B9XSA6IFtdO1xuICAgICAgc2VsZi5fb25tdXRlID0gby5vbm11dGUgPyBbe2ZuOiBvLm9ubXV0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnZvbHVtZSA9IG8ub252b2x1bWUgPyBbe2ZuOiBvLm9udm9sdW1lfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmF0ZSA9IG8ub25yYXRlID8gW3tmbjogby5vbnJhdGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zZWVrID0gby5vbnNlZWsgPyBbe2ZuOiBvLm9uc2Vla31dIDogW107XG4gICAgICBzZWxmLl9vbnVubG9jayA9IG8ub251bmxvY2sgPyBbe2ZuOiBvLm9udW5sb2NrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmVzdW1lID0gW107XG5cbiAgICAgIC8vIFdlYiBBdWRpbyBvciBIVE1MNSBBdWRpbz9cbiAgICAgIHNlbGYuX3dlYkF1ZGlvID0gSG93bGVyLnVzaW5nV2ViQXVkaW8gJiYgIXNlbGYuX2h0bWw1O1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IHRyeSB0byBlbmFibGUgYXVkaW8uXG4gICAgICBpZiAodHlwZW9mIEhvd2xlci5jdHggIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHggJiYgSG93bGVyLmF1dG9VbmxvY2spIHtcbiAgICAgICAgSG93bGVyLl91bmxvY2tBdWRpbygpO1xuICAgICAgfVxuXG4gICAgICAvLyBLZWVwIHRyYWNrIG9mIHRoaXMgSG93bCBncm91cCBpbiB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuXG4gICAgICBIb3dsZXIuX2hvd2xzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIElmIHRoZXkgc2VsZWN0ZWQgYXV0b3BsYXksIGFkZCBhIHBsYXkgZXZlbnQgdG8gdGhlIGxvYWQgcXVldWUuXG4gICAgICBpZiAoc2VsZi5fYXV0b3BsYXkpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9hZCB0aGUgc291cmNlIGZpbGUgdW5sZXNzIG90aGVyd2lzZSBzcGVjaWZpZWQuXG4gICAgICBpZiAoc2VsZi5fcHJlbG9hZCAmJiBzZWxmLl9wcmVsb2FkICE9PSAnbm9uZScpIHtcbiAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBhdWRpbyBmaWxlLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBsb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB1cmwgPSBudWxsO1xuXG4gICAgICAvLyBJZiBubyBhdWRpbyBpcyBhdmFpbGFibGUsIHF1aXQgaW1tZWRpYXRlbHkuXG4gICAgICBpZiAoSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGF1ZGlvIHN1cHBvcnQuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIG91ciBzb3VyY2UgaXMgaW4gYW4gYXJyYXkuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuX3NyYyA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgc2VsZi5fc3JjID0gW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCB0aGUgc291cmNlcyBhbmQgcGljayB0aGUgZmlyc3Qgb25lIHRoYXQgaXMgY29tcGF0aWJsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zcmMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdmFyIGV4dCwgc3RyO1xuXG4gICAgICAgIGlmIChzZWxmLl9mb3JtYXQgJiYgc2VsZi5fZm9ybWF0W2ldKSB7XG4gICAgICAgICAgLy8gSWYgYW4gZXh0ZW5zaW9uIHdhcyBzcGVjaWZpZWQsIHVzZSB0aGF0IGluc3RlYWQuXG4gICAgICAgICAgZXh0ID0gc2VsZi5fZm9ybWF0W2ldO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291cmNlIGlzIGEgc3RyaW5nLlxuICAgICAgICAgIHN0ciA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBpZiAodHlwZW9mIHN0ciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdOb24tc3RyaW5nIGZvdW5kIGluIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMgLSBpZ25vcmluZy4nKTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIEV4dHJhY3QgdGhlIGZpbGUgZXh0ZW5zaW9uIGZyb20gdGhlIFVSTCBvciBiYXNlNjQgZGF0YSBVUkkuXG4gICAgICAgICAgZXh0ID0gL15kYXRhOmF1ZGlvXFwvKFteOyxdKyk7L2kuZXhlYyhzdHIpO1xuICAgICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgICBleHQgPSAvXFwuKFteLl0rKSQvLmV4ZWMoc3RyLnNwbGl0KCc/JywgMSlbMF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IGV4dFsxXS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvZyBhIHdhcm5pbmcgaWYgbm8gZXh0ZW5zaW9uIHdhcyBmb3VuZC5cbiAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ05vIGZpbGUgZXh0ZW5zaW9uIHdhcyBmb3VuZC4gQ29uc2lkZXIgdXNpbmcgdGhlIFwiZm9ybWF0XCIgcHJvcGVydHkgb3Igc3BlY2lmeSBhbiBleHRlbnNpb24uJyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBpZiB0aGlzIGV4dGVuc2lvbiBpcyBhdmFpbGFibGUuXG4gICAgICAgIGlmIChleHQgJiYgSG93bGVyLmNvZGVjcyhleHQpKSB7XG4gICAgICAgICAgdXJsID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdXJsKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBjb2RlYyBzdXBwb3J0IGZvciBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX3NyYyA9IHVybDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAvLyBJZiB0aGUgaG9zdGluZyBwYWdlIGlzIEhUVFBTIGFuZCB0aGUgc291cmNlIGlzbid0LFxuICAgICAgLy8gZHJvcCBkb3duIHRvIEhUTUw1IEF1ZGlvIHRvIGF2b2lkIE1peGVkIENvbnRlbnQgZXJyb3JzLlxuICAgICAgaWYgKHdpbmRvdy5sb2NhdGlvbi5wcm90b2NvbCA9PT0gJ2h0dHBzOicgJiYgdXJsLnNsaWNlKDAsIDUpID09PSAnaHR0cDonKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IHNvdW5kIG9iamVjdCBhbmQgYWRkIGl0IHRvIHRoZSBwb29sLlxuICAgICAgbmV3IFNvdW5kKHNlbGYpO1xuXG4gICAgICAvLyBMb2FkIGFuZCBkZWNvZGUgdGhlIGF1ZGlvIGRhdGEgZm9yIHBsYXliYWNrLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIGxvYWRCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQbGF5IGEgc291bmQgb3IgcmVzdW1lIHByZXZpb3VzIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge1N0cmluZy9OdW1iZXJ9IHNwcml0ZSAgIFNwcml0ZSBuYW1lIGZvciBzcHJpdGUgcGxheWJhY2sgb3Igc291bmQgaWQgdG8gY29udGludWUgcHJldmlvdXMuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9ICAgICAgICAgIFNvdW5kIElELlxuICAgICAqL1xuICAgIHBsYXk6IGZ1bmN0aW9uKHNwcml0ZSwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpZCA9IG51bGw7XG5cbiAgICAgIC8vIERldGVybWluZSBpZiBhIHNwcml0ZSwgc291bmQgaWQgb3Igbm90aGluZyB3YXMgcGFzc2VkXG4gICAgICBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBzcHJpdGU7XG4gICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdzdHJpbmcnICYmIHNlbGYuX3N0YXRlID09PSAnbG9hZGVkJyAmJiAhc2VsZi5fc3ByaXRlW3Nwcml0ZV0pIHtcbiAgICAgICAgLy8gSWYgdGhlIHBhc3NlZCBzcHJpdGUgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIFVzZSB0aGUgZGVmYXVsdCBzb3VuZCBzcHJpdGUgKHBsYXlzIHRoZSBmdWxsIGF1ZGlvIGxlbmd0aCkuXG4gICAgICAgIHNwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgc2luZ2xlIHBhdXNlZCBzb3VuZCB0aGF0IGlzbid0IGVuZGVkLlxuICAgICAgICAvLyBJZiB0aGVyZSBpcywgcGxheSB0aGF0IHNvdW5kLiBJZiBub3QsIGNvbnRpbnVlIGFzIHVzdWFsLlxuICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgdmFyIG51bSA9IDA7XG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkICYmICFzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgICAgIG51bSsrO1xuICAgICAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1tpXS5faWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKG51bSA9PT0gMSkge1xuICAgICAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgaWQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNlbGVjdGVkIG5vZGUsIG9yIGdldCBvbmUgZnJvbSB0aGUgcG9vbC5cbiAgICAgIHZhciBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX2luYWN0aXZlU291bmQoKTtcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICBpZiAoIXNvdW5kKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3QgdGhlIHNwcml0ZSBkZWZpbml0aW9uLlxuICAgICAgaWYgKGlkICYmICFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gc291bmQuX3Nwcml0ZSB8fCAnX19kZWZhdWx0JztcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIHdlIG11c3Qgd2FpdCB0byBnZXQgdGhlIGF1ZGlvJ3MgZHVyYXRpb24uXG4gICAgICAvLyBXZSBhbHNvIG5lZWQgdG8gd2FpdCB0byBtYWtlIHN1cmUgd2UgZG9uJ3QgcnVuIGludG8gcmFjZSBjb25kaXRpb25zIHdpdGhcbiAgICAgIC8vIHRoZSBvcmRlciBvZiBmdW5jdGlvbiBjYWxscy5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgLy8gU2V0IHRoZSBzcHJpdGUgdmFsdWUgb24gdGhpcyBzb3VuZC5cbiAgICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgICAvLyBNYXJrIHRoaXMgc291bmQgYXMgbm90IGVuZGVkIGluIGNhc2UgYW5vdGhlciBzb3VuZCBpcyBwbGF5ZWQgYmVmb3JlIHRoaXMgb25lIGxvYWRzLlxuICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgICAvLyBBZGQgdGhlIHNvdW5kIHRvIHRoZSBxdWV1ZSB0byBiZSBwbGF5ZWQgb24gbG9hZC5cbiAgICAgICAgdmFyIHNvdW5kSWQgPSBzb3VuZC5faWQ7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheShzb3VuZElkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzb3VuZElkO1xuICAgICAgfVxuXG4gICAgICAvLyBEb24ndCBwbGF5IHRoZSBzb3VuZCBpZiBhbiBpZCB3YXMgcGFzc2VkIGFuZCBpdCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICBpZiAoaWQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgLy8gVHJpZ2dlciB0aGUgcGxheSBldmVudCwgaW4gb3JkZXIgdG8ga2VlcCBpdGVyYXRpbmcgdGhyb3VnaCBxdWV1ZS5cbiAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgncGxheScpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSBBdWRpb0NvbnRleHQgaXNuJ3Qgc3VzcGVuZGVkLCBhbmQgcmVzdW1lIGl0IGlmIGl0IGlzLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIEhvd2xlci5fYXV0b1Jlc3VtZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZXRlcm1pbmUgaG93IGxvbmcgdG8gcGxheSBmb3IgYW5kIHdoZXJlIHRvIHN0YXJ0IHBsYXlpbmcuXG4gICAgICB2YXIgc2VlayA9IE1hdGgubWF4KDAsIHNvdW5kLl9zZWVrID4gMCA/IHNvdW5kLl9zZWVrIDogc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwKTtcbiAgICAgIHZhciBkdXJhdGlvbiA9IE1hdGgubWF4KDAsICgoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWspO1xuICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgIHZhciBzdGFydCA9IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMDtcbiAgICAgIHZhciBzdG9wID0gKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMDtcbiAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgIC8vIE1hcmsgdGhlIHNvdW5kIGFzIGVuZGVkIGluc3RhbnRseSBzbyB0aGF0IHRoaXMgYXN5bmMgcGxheWJhY2tcbiAgICAgIC8vIGRvZXNuJ3QgZ2V0IGdyYWJiZWQgYnkgYW5vdGhlciBjYWxsIHRvIHBsYXkgd2hpbGUgdGhpcyBvbmUgd2FpdHMgdG8gc3RhcnQuXG4gICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgLy8gVXBkYXRlIHRoZSBwYXJhbWV0ZXJzIG9mIHRoZSBzb3VuZC5cbiAgICAgIHZhciBzZXRQYXJhbXMgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgIHNvdW5kLl9zdGFydCA9IHN0YXJ0O1xuICAgICAgICBzb3VuZC5fc3RvcCA9IHN0b3A7XG4gICAgICAgIHNvdW5kLl9sb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuICAgICAgfTtcblxuICAgICAgLy8gRW5kIHRoZSBzb3VuZCBpbnN0YW50bHkgaWYgc2VlayBpcyBhdCB0aGUgZW5kLlxuICAgICAgaWYgKHNlZWsgPj0gc3RvcCkge1xuICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQmVnaW4gdGhlIGFjdHVhbCBwbGF5YmFjay5cbiAgICAgIHZhciBub2RlID0gc291bmQuX25vZGU7XG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gV2ViIEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheVdlYkF1ZGlvID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICBzZWxmLl9yZWZyZXNoQnVmZmVyKHNvdW5kKTtcblxuICAgICAgICAgIC8vIFNldHVwIHRoZSBwbGF5YmFjayBwYXJhbXMuXG4gICAgICAgICAgdmFyIHZvbCA9IChzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQpID8gMCA6IHNvdW5kLl92b2x1bWU7XG4gICAgICAgICAgbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgICAvLyBQbGF5IHRoZSBzb3VuZCB1c2luZyB0aGUgc3VwcG9ydGVkIG1ldGhvZC5cbiAgICAgICAgICBpZiAodHlwZW9mIG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IHRpbWVyIGlmIG5vbmUgaXMgcHJlc2VudC5cbiAgICAgICAgICBpZiAodGltZW91dCAhPT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGlmIChIb3dsZXIuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBIb3dsZXIuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgICAgcGxheVdlYkF1ZGlvKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIGF1ZGlvIGNvbnRleHQgdG8gcmVzdW1lIGJlZm9yZSBwbGF5aW5nLlxuICAgICAgICAgIHNlbGYub25jZSgncmVzdW1lJywgcGxheVdlYkF1ZGlvKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gSFRNTDUgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5SHRtbDUgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICBub2RlLm11dGVkID0gc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IEhvd2xlci5fbXV0ZWQgfHwgbm9kZS5tdXRlZDtcbiAgICAgICAgICBub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgIC8vIFNvbWUgYnJvd3NlcnMgd2lsbCB0aHJvdyBhbiBlcnJvciBpZiB0aGlzIGlzIGNhbGxlZCB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBwbGF5ID0gbm9kZS5wbGF5KCk7XG5cbiAgICAgICAgICAgIC8vIFN1cHBvcnQgb2xkZXIgYnJvd3NlcnMgdGhhdCBkb24ndCBzdXBwb3J0IHByb21pc2VzLCBhbmQgdGh1cyBkb24ndCBoYXZlIHRoaXMgaXNzdWUuXG4gICAgICAgICAgICBpZiAocGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiBwbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgICAgICAgIC8vIEltcGxlbWVudHMgYSBsb2NrIHRvIHByZXZlbnQgRE9NRXhjZXB0aW9uOiBUaGUgcGxheSgpIHJlcXVlc3Qgd2FzIGludGVycnVwdGVkIGJ5IGEgY2FsbCB0byBwYXVzZSgpLlxuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAgICAgLy8gU2V0IHBhcmFtIHZhbHVlcyBpbW1lZGlhdGVseS5cbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG5cbiAgICAgICAgICAgICAgLy8gUmVsZWFzZXMgdGhlIGxvY2sgYW5kIGV4ZWN1dGVzIHF1ZXVlZCBhY3Rpb25zLlxuICAgICAgICAgICAgICBwbGF5XG4gICAgICAgICAgICAgICAgLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgLmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuXG4gICAgICAgICAgICAgICAgICAvLyBSZXNldCB0aGUgZW5kZWQgYW5kIHBhdXNlZCB2YWx1ZXMuXG4gICAgICAgICAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHRpbmcgcmF0ZSBiZWZvcmUgcGxheWluZyB3b24ndCB3b3JrIGluIElFLCBzbyB3ZSBzZXQgaXQgYWdhaW4gaGVyZS5cbiAgICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAgIC8vIElmIHRoZSBub2RlIGlzIHN0aWxsIHBhdXNlZCwgdGhlbiB3ZSBjYW4gYXNzdW1lIHRoZXJlIHdhcyBhIHBsYXliYWNrIGlzc3VlLlxuICAgICAgICAgICAgaWYgKG5vZGUucGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dXAgdGhlIGVuZCB0aW1lciBvbiBzcHJpdGVzIG9yIGxpc3RlbiBmb3IgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgICAgICAgaWYgKHNwcml0ZSAhPT0gJ19fZGVmYXVsdCcgfHwgc291bmQuX2xvb3ApIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgLy8gRmlyZSBlbmRlZCBvbiB0aGlzIGF1ZGlvIG5vZGUuXG4gICAgICAgICAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsIGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIElmIHRoaXMgaXMgc3RyZWFtaW5nIGF1ZGlvLCBtYWtlIHN1cmUgdGhlIHNyYyBpcyBzZXQgYW5kIGxvYWQgYWdhaW4uXG4gICAgICAgIGlmIChub2RlLnNyYyA9PT0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJykge1xuICAgICAgICAgIG5vZGUuc3JjID0gc2VsZi5fc3JjO1xuICAgICAgICAgIG5vZGUubG9hZCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUGxheSBpbW1lZGlhdGVseSBpZiByZWFkeSwgb3Igd2FpdCBmb3IgdGhlICdjYW5wbGF5dGhyb3VnaCdlIHZlbnQuXG4gICAgICAgIHZhciBsb2FkZWROb1JlYWR5U3RhdGUgPSAod2luZG93ICYmIHdpbmRvdy5lamVjdGEpIHx8ICghbm9kZS5yZWFkeVN0YXRlICYmIEhvd2xlci5fbmF2aWdhdG9yLmlzQ29jb29uSlMpO1xuICAgICAgICBpZiAobm9kZS5yZWFkeVN0YXRlID49IDMgfHwgbG9hZGVkTm9SZWFkeVN0YXRlKSB7XG4gICAgICAgICAgcGxheUh0bWw1KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAgICAgdmFyIGxpc3RlbmVyID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICAvLyBCZWdpbiBwbGF5YmFjay5cbiAgICAgICAgICAgIHBsYXlIdG1sNSgpO1xuXG4gICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuICAgICAgICAgIH07XG4gICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBhdXNlIHBsYXliYWNrIGFuZCBzYXZlIGN1cnJlbnQgcG9zaXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHBhdXNlIGFsbCBpbiBncm91cCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBwYXVzZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQgb3IgYSBwbGF5KCkgcHJvbWlzZSBpcyBwZW5kaW5nLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gcGF1c2Ugd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BhdXNlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgcGF1c2VkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWxmLnNlZWsoaWRzW2ldKTtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRmlyZSB0aGUgcGF1c2UgZXZlbnQsIHVubGVzcyBgdHJ1ZWAgaXMgcGFzc2VkIGFzIHRoZSAybmQgYXJndW1lbnQuXG4gICAgICAgIGlmICghYXJndW1lbnRzWzFdKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgncGF1c2UnLCBzb3VuZCA/IHNvdW5kLl9pZCA6IG51bGwpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdG9wIHBsYXliYWNrIGFuZCByZXNldCB0byBzdGFydC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gc3RvcCBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbihpZCwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzdG9wIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzdG9wJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zdG9wKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBzdG9wcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kJ3MgQXVkaW9CdWZmZXJTb3VyY2VOb2RlIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuXG4gICAgICAgICAgICAgIC8vIElmIHRoaXMgaXMgYSBsaXZlIHN0cmVhbSwgc3RvcCBkb3dubG9hZCBvbmNlIHRoZSBhdWRpbyBpcyBzdG9wcGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzdG9wJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIE11dGUvdW5tdXRlIGEgc2luZ2xlIHNvdW5kIG9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIFNldCB0byB0cnVlIHRvIG11dGUgYW5kIGZhbHNlIHRvIHVubXV0ZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFRoZSBzb3VuZCBJRCB0byB1cGRhdGUgKG9taXQgdG8gbXV0ZS91bm11dGUgYWxsKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIG11dGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnbXV0ZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYubXV0ZShtdXRlZCwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIGFwcGx5aW5nIG11dGUvdW5tdXRlIHRvIGFsbCBzb3VuZHMsIHVwZGF0ZSB0aGUgZ3JvdXAncyB2YWx1ZS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGlmICh0eXBlb2YgbXV0ZWQgPT09ICdib29sZWFuJykge1xuICAgICAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX211dGVkO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIG11dGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgICAgIC8vIENhbmNlbCBhY3RpdmUgZmFkZSBhbmQgc2V0IHRoZSB2b2x1bWUgdG8gdGhlIGVuZCB2YWx1ZS5cbiAgICAgICAgICBpZiAoc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShzb3VuZC5faWQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzb3VuZC5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IEhvd2xlci5fbXV0ZWQgPyB0cnVlIDogbXV0ZWQ7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnbXV0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHZvbHVtZSBvZiB0aGlzIHNvdW5kIG9yIG9mIHRoZSBIb3dsIGdyb3VwLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICB2b2x1bWUoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZvbHVtZSB2YWx1ZS5cbiAgICAgKiAgIHZvbHVtZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHZvbHVtZS5cbiAgICAgKiAgIHZvbHVtZSh2b2wpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHZvbHVtZSh2b2wsIGlkKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHZvbCwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIHZhbHVlIG9mIHRoZSBncm91cHMnIHZvbHVtZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEgfHwgYXJncy5sZW5ndGggPT09IDIgJiYgdHlwZW9mIGFyZ3NbMV0gPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyB2b2x1bWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIG9yIHJldHVybiB0aGUgY3VycmVudCB2b2x1bWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugdm9sdW1lIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3ZvbHVtZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnZvbHVtZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCB2b2x1bWUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgICAgaWYgKCFhcmdzWzJdKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkW2ldKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHZvbCAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgndm9sdW1lJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5fc291bmRzWzBdO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fdm9sdW1lIDogMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZhZGUgYSBjdXJyZW50bHkgcGxheWluZyBzb3VuZCBiZXR3ZWVuIHR3byB2b2x1bWVzIChpZiBubyBpZCBpcyBwYXNzZWQsIGFsbCBzb3VuZHMgd2lsbCBmYWRlKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCAob21pdCB0byBmYWRlIGFsbCBzb3VuZHMpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgZmFkZTogZnVuY3Rpb24oZnJvbSwgdG8sIGxlbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBmYWRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdmYWRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5mYWRlKGZyb20sIHRvLCBsZW4sIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIHRvL2Zyb20vbGVuIHZhbHVlcyBhcmUgbnVtYmVycy5cbiAgICAgIGZyb20gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KGZyb20pKSwgMSk7XG4gICAgICB0byA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQodG8pKSwgMSk7XG4gICAgICBsZW4gPSBwYXJzZUZsb2F0KGxlbik7XG5cbiAgICAgIC8vIFNldCB0aGUgdm9sdW1lIHRvIHRoZSBzdGFydCBwb3NpdGlvbi5cbiAgICAgIHNlbGYudm9sdW1lKGZyb20sIGlkKTtcblxuICAgICAgLy8gRmFkZSB0aGUgdm9sdW1lIG9mIG9uZSBvciBhbGwgc291bmRzLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbGluZWFyIGZhZGUgb3IgZmFsbCBiYWNrIHRvIHRpbWVvdXRzIHdpdGggSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFN0b3AgdGhlIHByZXZpb3VzIGZhZGUgaWYgbm8gc3ByaXRlIGlzIGJlaW5nIHVzZWQgKG90aGVyd2lzZSwgdm9sdW1lIGhhbmRsZXMgdGhpcykuXG4gICAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvLCBsZXQgdGhlIG5hdGl2ZSBtZXRob2RzIGRvIHRoZSBhY3R1YWwgZmFkZS5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgdmFyIGN1cnJlbnRUaW1lID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgICAgIHZhciBlbmQgPSBjdXJyZW50VGltZSArIChsZW4gLyAxMDAwKTtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSBmcm9tO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShmcm9tLCBjdXJyZW50VGltZSk7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRvLCBlbmQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3N0YXJ0RmFkZUludGVydmFsKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZHNbaV0sIHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdGFydHMgdGhlIGludGVybmFsIGludGVydmFsIHRvIGZhZGUgYSBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IHNvdW5kIFJlZmVyZW5jZSB0byBzb3VuZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaXNHcm91cCAgIElmIHRydWUsIHNldCB0aGUgdm9sdW1lIG9uIHRoZSBncm91cC5cbiAgICAgKi9cbiAgICBfc3RhcnRGYWRlSW50ZXJ2YWw6IGZ1bmN0aW9uKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZCwgaXNHcm91cCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHZvbCA9IGZyb207XG4gICAgICB2YXIgZGlmZiA9IHRvIC0gZnJvbTtcbiAgICAgIHZhciBzdGVwcyA9IE1hdGguYWJzKGRpZmYgLyAwLjAxKTtcbiAgICAgIHZhciBzdGVwTGVuID0gTWF0aC5tYXgoNCwgKHN0ZXBzID4gMCkgPyBsZW4gLyBzdGVwcyA6IGxlbik7XG4gICAgICB2YXIgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuXG4gICAgICAvLyBTdG9yZSB0aGUgdmFsdWUgYmVpbmcgZmFkZWQgdG8uXG4gICAgICBzb3VuZC5fZmFkZVRvID0gdG87XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIHZhbHVlIG9uIGVhY2ggaW50ZXJ2YWwgdGljay5cbiAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IHNldEludGVydmFsKGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBiYXNlZCBvbiB0aGUgdGltZSBzaW5jZSB0aGUgbGFzdCB0aWNrLlxuICAgICAgICB2YXIgdGljayA9IChEYXRlLm5vdygpIC0gbGFzdFRpY2spIC8gbGVuO1xuICAgICAgICBsYXN0VGljayA9IERhdGUubm93KCk7XG4gICAgICAgIHZvbCArPSBkaWZmICogdGljaztcblxuICAgICAgICAvLyBSb3VuZCB0byB3aXRoaW4gMiBkZWNpbWFsIHBvaW50cy5cbiAgICAgICAgdm9sID0gTWF0aC5yb3VuZCh2b2wgKiAxMDApIC8gMTAwO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdm9sdW1lIGlzIGluIHRoZSByaWdodCBib3VuZHMuXG4gICAgICAgIGlmIChkaWZmIDwgMCkge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWF4KHRvLCB2b2wpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWluKHRvLCB2b2wpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hhbmdlIHRoZSB2b2x1bWUuXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi52b2x1bWUodm9sLCBzb3VuZC5faWQsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCdzIHZvbHVtZS5cbiAgICAgICAgaWYgKGlzR3JvdXApIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHRoZSBmYWRlIGlzIGNvbXBsZXRlLCBzdG9wIGl0IGFuZCBmaXJlIGV2ZW50LlxuICAgICAgICBpZiAoKHRvIDwgZnJvbSAmJiB2b2wgPD0gdG8pIHx8ICh0byA+IGZyb20gJiYgdm9sID49IHRvKSkge1xuICAgICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICAgIHNlbGYudm9sdW1lKHRvLCBzb3VuZC5faWQpO1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9LCBzdGVwTGVuKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSW50ZXJuYWwgbWV0aG9kIHRoYXQgc3RvcHMgdGhlIGN1cnJlbnRseSBwbGF5aW5nIGZhZGUgd2hlblxuICAgICAqIGEgbmV3IGZhZGUgc3RhcnRzLCB2b2x1bWUgaXMgY2hhbmdlZCBvciB0aGUgc291bmQgaXMgc3RvcHBlZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9zdG9wRmFkZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMoSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgIHNlbGYudm9sdW1lKHNvdW5kLl9mYWRlVG8sIGlkKTtcbiAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBpZCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBsb29wIHBhcmFtZXRlciBvbiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBsb29wKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChsb29wKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIGZvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIGxvb3AobG9vcCwgaWQpIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvQm9vbGVhbn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgbG9vcCB2YWx1ZS5cbiAgICAgKi9cbiAgICBsb29wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIGxvb3AsIGlkLCBzb3VuZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgZm9yIGxvb3AgYW5kIGlkLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgZ3JvdSdzIGxvb3AgdmFsdWUuXG4gICAgICAgIHJldHVybiBzZWxmLl9sb29wO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdib29sZWFuJykge1xuICAgICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICAgIHNlbGYuX2xvb3AgPSBsb29wO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9sb29wIDogZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBsb29wZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9sb29wID0gbG9vcDtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IGxvb3A7XG4gICAgICAgICAgICBpZiAobG9vcCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3A7XG5cbiAgICAgICAgICAgICAgLy8gSWYgcGxheWluZywgcmVzdGFydCBwbGF5YmFjayB0byBlbnN1cmUgbG9vcGluZyB1cGRhdGVzLlxuICAgICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkc1tpXSkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLnBhdXNlKGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHBsYXliYWNrIHJhdGUgb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgcmF0ZSgpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUocmF0ZSkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHJhdGUocmF0ZSwgaWQpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKi9cbiAgICByYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHJhdGUsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHJhdGUgb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHJhdGUgdmFsdWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGxheWJhY2sgcmF0ZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdmFsdWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHJhdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBsYXliYWNrIHJhdGUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3JhdGUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5yYXRlLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHJhdGUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fcmF0ZSA9IHJhdGU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIC8vIEtlZXAgdHJhY2sgb2Ygb3VyIHBvc2l0aW9uIHdoZW4gdGhlIHJhdGUgY2hhbmdlZCBhbmQgdXBkYXRlIHRoZSBwbGF5YmFja1xuICAgICAgICAgICAgLy8gc3RhcnQgcG9zaXRpb24gc28gd2UgY2FuIHByb3Blcmx5IGFkanVzdCB0aGUgc2VlayBwb3NpdGlvbiBmb3IgdGltZSBlbGFwc2VkLlxuICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZFtpXSkpIHtcbiAgICAgICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IHNlbGYuX3dlYkF1ZGlvID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSA6IHNvdW5kLl9wbGF5U3RhcnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzb3VuZC5fcmF0ZSA9IHJhdGU7XG5cbiAgICAgICAgICAgIC8vIENoYW5nZSB0aGUgcGxheWJhY2sgcmF0ZS5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShyYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGxheWJhY2tSYXRlID0gcmF0ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIHRpbWVycy5cbiAgICAgICAgICAgIHZhciBzZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgIHZhciBkdXJhdGlvbiA9ICgoc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdKSAvIDEwMDApIC0gc2VlaztcbiAgICAgICAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG5cbiAgICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IGVuZCB0aW1lciBpZiBzb3VuZCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkW2ldXSB8fCAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkW2ldKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW2lkW2ldXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdyYXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3JhdGUgOiBzZWxmLl9yYXRlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgc2VlayBwb3NpdGlvbiBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBzZWVrKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhzZWVrKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBzb3VuZCBub2RlLlxuICAgICAqICAgc2VlayhzZWVrLCBpZCkgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqL1xuICAgIHNlZWs6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgc2VlaywgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcG9zaXRpb24gb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyBzZWVrIHBvc2l0aW9uLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZXJlIGlzIG5vIElELCBiYWlsIG91dC5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHJldHVybiAwO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHNlZWsgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3NlZWsnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnNlZWsuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIHNlZWsgPj0gMCkge1xuICAgICAgICAgIC8vIFBhdXNlIHRoZSBzb3VuZCBhbmQgdXBkYXRlIHBvc2l0aW9uIGZvciByZXN0YXJ0aW5nIHBsYXliYWNrLlxuICAgICAgICAgIHZhciBwbGF5aW5nID0gc2VsZi5wbGF5aW5nKGlkKTtcbiAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCwgdHJ1ZSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gTW92ZSB0aGUgcG9zaXRpb24gb2YgdGhlIHRyYWNrIGFuZCBjYW5jZWwgdGltZXIuXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWQpO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSBzZWVrIHBvc2l0aW9uIGZvciBIVE1MNSBBdWRpby5cbiAgICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTZWVrIGFuZCBlbWl0IHdoZW4gcmVhZHkuXG4gICAgICAgICAgdmFyIHNlZWtBbmRFbWl0ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBpZiB0aGUgc291bmQgd2FzIHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgICBzZWxmLnBsYXkoaWQsIHRydWUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzZWVrJywgaWQpO1xuICAgICAgICAgIH07XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgcGxheSBsb2NrIHRvIGJlIHVuc2V0IGJlZm9yZSBlbWl0dGluZyAoSFRNTDUgQXVkaW8pLlxuICAgICAgICAgIGlmIChwbGF5aW5nICYmICFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIGVtaXRTZWVrID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIHJlYWxUaW1lID0gc2VsZi5wbGF5aW5nKGlkKSA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgLSBzb3VuZC5fcGxheVN0YXJ0IDogMDtcbiAgICAgICAgICAgIHZhciByYXRlU2VlayA9IHNvdW5kLl9yYXRlU2VlayA/IHNvdW5kLl9yYXRlU2VlayAtIHNvdW5kLl9zZWVrIDogMDtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fc2VlayArIChyYXRlU2VlayArIHJlYWxUaW1lICogTWF0aC5hYnMoc291bmQuX3JhdGUpKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYSBzcGVjaWZpYyBzb3VuZCBpcyBjdXJyZW50bHkgcGxheWluZyBvciBub3QgKGlmIGlkIGlzIHByb3ZpZGVkKSwgb3IgY2hlY2sgaWYgYXQgbGVhc3Qgb25lIG9mIHRoZSBzb3VuZHMgaW4gdGhlIGdyb3VwIGlzIHBsYXlpbmcgb3Igbm90LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gIGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHRoZSB3aG9sZSBzb3VuZCBncm91cCBpcyBjaGVja2VkLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59IFRydWUgaWYgcGxheWluZyBhbmQgZmFsc2UgaWYgbm90LlxuICAgICAqL1xuICAgIHBsYXlpbmc6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIENoZWNrIHRoZSBwYXNzZWQgc291bmQgSUQgKGlmIGFueSkuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAnbnVtYmVyJykge1xuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyAhc291bmQuX3BhdXNlZCA6IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBPdGhlcndpc2UsIGxvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGVjayBpZiBhbnkgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5fc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCB0aGUgZHVyYXRpb24gb2YgdGhpcyBzb3VuZC4gUGFzc2luZyBhIHNvdW5kIGlkIHdpbGwgcmV0dXJuIHRoZSBzcHJpdGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCByZXR1cm4gZnVsbCBzb3VyY2UgZHVyYXRpb24uXG4gICAgICogQHJldHVybiB7TnVtYmVyfSBBdWRpbyBkdXJhdGlvbiBpbiBzZWNvbmRzLlxuICAgICAqL1xuICAgIGR1cmF0aW9uOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGR1cmF0aW9uID0gc2VsZi5fZHVyYXRpb247XG5cbiAgICAgIC8vIElmIHdlIHBhc3MgYW4gSUQsIGdldCB0aGUgc291bmQgYW5kIHJldHVybiB0aGUgc3ByaXRlIGxlbmd0aC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgZHVyYXRpb24gPSBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0gLyAxMDAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gZHVyYXRpb247XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybnMgdGhlIGN1cnJlbnQgbG9hZGVkIHN0YXRlIG9mIHRoaXMgSG93bC5cbiAgICAgKiBAcmV0dXJuIHtTdHJpbmd9ICd1bmxvYWRlZCcsICdsb2FkaW5nJywgJ2xvYWRlZCdcbiAgICAgKi9cbiAgICBzdGF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4gdGhpcy5fc3RhdGU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSB0aGUgY3VycmVudCBIb3dsIG9iamVjdC5cbiAgICAgKiBUaGlzIHdpbGwgaW1tZWRpYXRlbHkgc3RvcCBhbGwgc291bmQgaW5zdGFuY2VzIGF0dGFjaGVkIHRvIHRoaXMgZ3JvdXAuXG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU3RvcCBwbGF5aW5nIGFueSBhY3RpdmUgc291bmRzLlxuICAgICAgdmFyIHNvdW5kcyA9IHNlbGYuX3NvdW5kcztcbiAgICAgIGZvciAodmFyIGk9MDsgaTxzb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gU3RvcCB0aGUgc291bmQgaWYgaXQgaXMgY3VycmVudGx5IHBsYXlpbmcuXG4gICAgICAgIGlmICghc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICBzZWxmLnN0b3Aoc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSZW1vdmUgdGhlIHNvdXJjZSBvciBkaXNjb25uZWN0LlxuICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gU2V0IHRoZSBzb3VyY2UgdG8gMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kc1tpXS5fbm9kZSk7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgYW55IGV2ZW50IGxpc3RlbmVycy5cbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzb3VuZHNbaV0uX2Vycm9yRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc291bmRzW2ldLl9sb2FkRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzb3VuZHNbaV0uX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBSZWxlYXNlIHRoZSBBdWRpbyBvYmplY3QgYmFjayB0byB0aGUgcG9vbC5cbiAgICAgICAgICBIb3dsZXIuX3JlbGVhc2VIdG1sNUF1ZGlvKHNvdW5kc1tpXS5fbm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBFbXB0eSBvdXQgYWxsIG9mIHRoZSBub2Rlcy5cbiAgICAgICAgZGVsZXRlIHNvdW5kc1tpXS5fbm9kZTtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgYWxsIHRpbWVycyBhcmUgY2xlYXJlZCBvdXQuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmRzW2ldLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSB0aGUgcmVmZXJlbmNlcyBpbiB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICB2YXIgaW5kZXggPSBIb3dsZXIuX2hvd2xzLmluZGV4T2Yoc2VsZik7XG4gICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICBIb3dsZXIuX2hvd2xzLnNwbGljZShpbmRleCwgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIERlbGV0ZSB0aGlzIHNvdW5kIGZyb20gdGhlIGNhY2hlIChpZiBubyBvdGhlciBIb3dsIGlzIHVzaW5nIGl0KS5cbiAgICAgIHZhciByZW1DYWNoZSA9IHRydWU7XG4gICAgICBmb3IgKGk9MDsgaTxIb3dsZXIuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChIb3dsZXIuX2hvd2xzW2ldLl9zcmMgPT09IHNlbGYuX3NyYyB8fCBzZWxmLl9zcmMuaW5kZXhPZihIb3dsZXIuX2hvd2xzW2ldLl9zcmMpID49IDApIHtcbiAgICAgICAgICByZW1DYWNoZSA9IGZhbHNlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChjYWNoZSAmJiByZW1DYWNoZSkge1xuICAgICAgICBkZWxldGUgY2FjaGVbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgZ2xvYmFsIGVycm9ycy5cbiAgICAgIEhvd2xlci5ub0F1ZGlvID0gZmFsc2U7XG5cbiAgICAgIC8vIENsZWFyIG91dCBgc2VsZmAuXG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYgPSBudWxsO1xuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50LlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgb25jZSAgKElOVEVSTkFMKSBNYXJrcyBldmVudCB0byBmaXJlIG9ubHkgb25jZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uOiBmdW5jdGlvbihldmVudCwgZm4sIGlkLCBvbmNlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBldmVudHMucHVzaChvbmNlID8ge2lkOiBpZCwgZm46IGZuLCBvbmNlOiBvbmNlfSA6IHtpZDogaWQsIGZuOiBmbn0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVtb3ZlIGEgY3VzdG9tIGV2ZW50LiBDYWxsIHdpdGhvdXQgcGFyYW1ldGVycyB0byByZW1vdmUgYWxsIGV2ZW50cy5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gcmVtb3ZlLiBMZWF2ZSBlbXB0eSB0byByZW1vdmUgYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgcmVtb3ZlIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9mZjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIEFsbG93IHBhc3NpbmcganVzdCBhbiBldmVudCBhbmQgSUQuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IGZuO1xuICAgICAgICBmbiA9IG51bGw7XG4gICAgICB9XG5cbiAgICAgIGlmIChmbiB8fCBpZCkge1xuICAgICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIHJlbW92ZSB0aGUgcGFzc2VkIGZ1bmN0aW9uLlxuICAgICAgICBmb3IgKGk9MDsgaTxldmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICB2YXIgaXNJZCA9IChpZCA9PT0gZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICBpZiAoZm4gPT09IGV2ZW50c1tpXS5mbiAmJiBpc0lkIHx8ICFmbiAmJiBpc0lkKSB7XG4gICAgICAgICAgICBldmVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50KSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIHRoaXMgdHlwZS5cbiAgICAgICAgc2VsZlsnX29uJyArIGV2ZW50XSA9IFtdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgZXZlcnkgdHlwZS5cbiAgICAgICAgdmFyIGtleXMgPSBPYmplY3Qua2V5cyhzZWxmKTtcbiAgICAgICAgZm9yIChpPTA7IGk8a2V5cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICgoa2V5c1tpXS5pbmRleE9mKCdfb24nKSA9PT0gMCkgJiYgQXJyYXkuaXNBcnJheShzZWxmW2tleXNbaV1dKSkge1xuICAgICAgICAgICAgc2VsZltrZXlzW2ldXSA9IFtdO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50IGFuZCByZW1vdmUgaXQgb25jZSBmaXJlZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbmNlOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYub24oZXZlbnQsIGZuLCBpZCwgMSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBFbWl0IGFsbCBldmVudHMgb2YgYSBzcGVjaWZpYyB0eXBlIGFuZCBwYXNzIHRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBTb3VuZCBJRC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IG1zZyAgIE1lc3NhZ2UgdG8gZ28gd2l0aCBldmVudC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbWl0OiBmdW5jdGlvbihldmVudCwgaWQsIG1zZykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgZmlyZSBhbGwgZnVuY3Rpb25zLlxuICAgICAgZm9yICh2YXIgaT1ldmVudHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICAvLyBPbmx5IGZpcmUgdGhlIGxpc3RlbmVyIGlmIHRoZSBjb3JyZWN0IElEIGlzIHVzZWQuXG4gICAgICAgIGlmICghZXZlbnRzW2ldLmlkIHx8IGV2ZW50c1tpXS5pZCA9PT0gaWQgfHwgZXZlbnQgPT09ICdsb2FkJykge1xuICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oZm4pIHtcbiAgICAgICAgICAgIGZuLmNhbGwodGhpcywgaWQsIG1zZyk7XG4gICAgICAgICAgfS5iaW5kKHNlbGYsIGV2ZW50c1tpXS5mbiksIDApO1xuXG4gICAgICAgICAgLy8gSWYgdGhpcyBldmVudCB3YXMgc2V0dXAgd2l0aCBgb25jZWAsIHJlbW92ZSBpdC5cbiAgICAgICAgICBpZiAoZXZlbnRzW2ldLm9uY2UpIHtcbiAgICAgICAgICAgIHNlbGYub2ZmKGV2ZW50LCBldmVudHNbaV0uZm4sIGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFBhc3MgdGhlIGV2ZW50IHR5cGUgaW50byBsb2FkIHF1ZXVlIHNvIHRoYXQgaXQgY2FuIGNvbnRpbnVlIHN0ZXBwaW5nLlxuICAgICAgc2VsZi5fbG9hZFF1ZXVlKGV2ZW50KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFF1ZXVlIG9mIGFjdGlvbnMgaW5pdGlhdGVkIGJlZm9yZSB0aGUgc291bmQgaGFzIGxvYWRlZC5cbiAgICAgKiBUaGVzZSB3aWxsIGJlIGNhbGxlZCBpbiBzZXF1ZW5jZSwgd2l0aCB0aGUgbmV4dCBvbmx5IGZpcmluZ1xuICAgICAqIGFmdGVyIHRoZSBwcmV2aW91cyBoYXMgZmluaXNoZWQgZXhlY3V0aW5nIChldmVuIGlmIGFzeW5jIGxpa2UgcGxheSkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfbG9hZFF1ZXVlOiBmdW5jdGlvbihldmVudCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fcXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB2YXIgdGFzayA9IHNlbGYuX3F1ZXVlWzBdO1xuXG4gICAgICAgIC8vIFJlbW92ZSB0aGlzIHRhc2sgaWYgYSBtYXRjaGluZyBldmVudCB3YXMgcGFzc2VkLlxuICAgICAgICBpZiAodGFzay5ldmVudCA9PT0gZXZlbnQpIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5zaGlmdCgpO1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSB0YXNrIGlmIG5vIGV2ZW50IHR5cGUgaXMgcGFzc2VkLlxuICAgICAgICBpZiAoIWV2ZW50KSB7XG4gICAgICAgICAgdGFzay5hY3Rpb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmlyZWQgd2hlbiBwbGF5YmFjayBlbmRzIGF0IHRoZSBlbmQgb2YgdGhlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbmRlZDogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlO1xuXG4gICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgSUUgYW5kIHRoZXJlIHdhcyBuZXR3b3JrIGxhdGVuY3kgd2UgbWF5IGJlIGNsaXBwaW5nXG4gICAgICAvLyBhdWRpbyBiZWZvcmUgaXQgY29tcGxldGVzIHBsYXlpbmcuIExldHMgY2hlY2sgdGhlIG5vZGUgdG8gbWFrZSBzdXJlIGl0XG4gICAgICAvLyBiZWxpZXZlcyBpdCBoYXMgY29tcGxldGVkLCBiZWZvcmUgZW5kaW5nIHRoZSBwbGF5YmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLnBhdXNlZCAmJiAhc291bmQuX25vZGUuZW5kZWQgJiYgc291bmQuX25vZGUuY3VycmVudFRpbWUgPCBzb3VuZC5fc3RvcCkge1xuICAgICAgICBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCAxMDApO1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gU2hvdWxkIHRoaXMgc291bmQgbG9vcD9cbiAgICAgIHZhciBsb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuXG4gICAgICAvLyBGaXJlIHRoZSBlbmRlZCBldmVudC5cbiAgICAgIHNlbGYuX2VtaXQoJ2VuZCcsIHNvdW5kLl9pZCk7XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGZvciBIVE1MNSBBdWRpbyBsb29wLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVzdGFydCB0aGlzIHRpbWVyIGlmIG9uIGEgV2ViIEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgdmFyIHRpbWVvdXQgPSAoKHNvdW5kLl9zdG9wIC0gc291bmQuX3N0YXJ0KSAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgfVxuXG4gICAgICAvLyBNYXJrIHRoZSBub2RlIGFzIHBhdXNlZC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuXG4gICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG5cbiAgICAgICAgLy8gQXR0ZW1wdCB0byBhdXRvLXN1c3BlbmQgQXVkaW9Db250ZXh0IGlmIG5vIHNvdW5kcyBhcmUgc3RpbGwgcGxheWluZy5cbiAgICAgICAgSG93bGVyLl9hdXRvU3VzcGVuZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBXaGVuIHVzaW5nIGEgc3ByaXRlLCBlbmQgdGhlIHRyYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENsZWFyIHRoZSBlbmQgdGltZXIgZm9yIGEgc291bmQgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYXJUaW1lcjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZF0pIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIHRpbWVvdXQgb3IgcmVtb3ZlIHRoZSBlbmRlZCBsaXN0ZW5lci5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLl9lbmRUaW1lcnNbaWRdICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX2VuZFRpbWVyc1tpZF0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tpZF0sIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBkZWxldGUgc2VsZi5fZW5kVGltZXJzW2lkXTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiB0aGUgc291bmQgaWRlbnRpZmllZCBieSB0aGlzIElELCBvciByZXR1cm4gbnVsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFNvdW5kIElEXG4gICAgICogQHJldHVybiB7T2JqZWN0fSAgICBTb3VuZCBvYmplY3Qgb3IgbnVsbC5cbiAgICAgKi9cbiAgICBfc291bmRCeUlkOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgZmluZCB0aGUgb25lIHdpdGggdGhpcyBJRC5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKGlkID09PSBzZWxmLl9zb3VuZHNbaV0uX2lkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGluYWN0aXZlIHNvdW5kIGZyb20gdGhlIHBvb2wgb3IgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH0gU291bmQgcGxheWJhY2sgb2JqZWN0LlxuICAgICAqL1xuICAgIF9pbmFjdGl2ZVNvdW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgc2VsZi5fZHJhaW4oKTtcblxuICAgICAgLy8gRmluZCB0aGUgZmlyc3QgaW5hY3RpdmUgbm9kZSB0byByZWN5Y2xlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV0ucmVzZXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpbmFjdGl2ZSBub2RlIHdhcyBmb3VuZCwgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgIHJldHVybiBuZXcgU291bmQoc2VsZik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIERyYWluIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMgZnJvbSB0aGUgcG9vbC5cbiAgICAgKi9cbiAgICBfZHJhaW46IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGxpbWl0ID0gc2VsZi5fcG9vbDtcbiAgICAgIHZhciBjbnQgPSAwO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBJZiB0aGVyZSBhcmUgbGVzcyBzb3VuZHMgdGhhbiB0aGUgbWF4IHBvb2wgc2l6ZSwgd2UgYXJlIGRvbmUuXG4gICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCA8IGxpbWl0KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ291bnQgdGhlIG51bWJlciBvZiBpbmFjdGl2ZSBzb3VuZHMuXG4gICAgICBmb3IgKGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICBjbnQrKztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgZXhjZXNzIGluYWN0aXZlIHNvdW5kcywgZ29pbmcgaW4gcmV2ZXJzZSBvcmRlci5cbiAgICAgIGZvciAoaT1zZWxmLl9zb3VuZHMubGVuZ3RoIC0gMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIGlmIChjbnQgPD0gbGltaXQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIGF1ZGlvIHNvdXJjZSB3aGVuIHVzaW5nIFdlYiBBdWRpby5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc2VsZi5fc291bmRzW2ldLl9ub2RlKSB7XG4gICAgICAgICAgICBzZWxmLl9zb3VuZHNbaV0uX25vZGUuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBSZW1vdmUgc291bmRzIHVudGlsIHdlIGhhdmUgdGhlIHBvb2wgc2l6ZS5cbiAgICAgICAgICBzZWxmLl9zb3VuZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNudC0tO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbGwgSUQncyBmcm9tIHRoZSBzb3VuZHMgcG9vbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIE9ubHkgcmV0dXJuIG9uZSBJRCBpZiBvbmUgaXMgcGFzc2VkLlxuICAgICAqIEByZXR1cm4ge0FycmF5fSAgICBBcnJheSBvZiBJRHMuXG4gICAgICovXG4gICAgX2dldFNvdW5kSWRzOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICB2YXIgaWRzID0gW107XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZHMucHVzaChzZWxmLl9zb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBpZHM7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gW2lkXTtcbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgc291bmQgYmFjayBpbnRvIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9yZWZyZXNoQnVmZmVyOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgYnVmZmVyIHNvdXJjZSBmb3IgcGxheWJhY2suXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UgPSBIb3dsZXIuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IGNhY2hlW3NlbGYuX3NyY107XG5cbiAgICAgIC8vIENvbm5lY3QgdG8gdGhlIGNvcnJlY3Qgbm9kZS5cbiAgICAgIGlmIChzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9wYW5uZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCBsb29waW5nIGFuZCBwbGF5YmFjayByYXRlLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBzb3VuZC5fbG9vcDtcbiAgICAgIGlmIChzb3VuZC5fbG9vcCkge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3AgfHwgMDtcbiAgICAgIH1cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUoc291bmQuX3JhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUHJldmVudCBtZW1vcnkgbGVha3MgYnkgY2xlYW5pbmcgdXAgdGhlIGJ1ZmZlciBzb3VyY2UgYWZ0ZXIgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIFNvdW5kJ3MgYXVkaW8gbm9kZSBjb250YWluaW5nIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFuQnVmZmVyOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaXNJT1MgPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci52ZW5kb3IuaW5kZXhPZignQXBwbGUnKSA+PSAwO1xuXG4gICAgICBpZiAoIW5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoSG93bGVyLl9zY3JhdGNoQnVmZmVyICYmIG5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLm9uZW5kZWQgPSBudWxsO1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5kaXNjb25uZWN0KDApO1xuICAgICAgICBpZiAoaXNJT1MpIHtcbiAgICAgICAgICB0cnkgeyBub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBIb3dsZXIuX3NjcmF0Y2hCdWZmZXI7IH0gY2F0Y2goZSkge31cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgbm9kZS5idWZmZXJTb3VyY2UgPSBudWxsO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0IHRoZSBzb3VyY2UgdG8gYSAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBBdWRpbyBub2RlIHRvIGNsZWFyLlxuICAgICAqL1xuICAgIF9jbGVhclNvdW5kOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgY2hlY2tJRSA9IC9NU0lFIHxUcmlkZW50XFwvLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudCk7XG4gICAgICBpZiAoIWNoZWNrSUUpIHtcbiAgICAgICAgbm9kZS5zcmMgPSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBzb3VuZCBvYmplY3QsIHdoaWNoIGVhY2ggbm9kZSBhdHRhY2hlZCB0byBhIEhvd2wgZ3JvdXAgaXMgY29udGFpbmVkIGluLlxuICAgKiBAcGFyYW0ge09iamVjdH0gaG93bCBUaGUgSG93bCBwYXJlbnQgZ3JvdXAuXG4gICAqL1xuICB2YXIgU291bmQgPSBmdW5jdGlvbihob3dsKSB7XG4gICAgdGhpcy5fcGFyZW50ID0gaG93bDtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgU291bmQucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgU291bmQgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdGhlIGRlZmF1bHQgcGFyYW1ldGVycy5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSB1bmlxdWUgSUQgZm9yIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICAvLyBBZGQgaXRzZWxmIHRvIHRoZSBwYXJlbnQncyBwb29sLlxuICAgICAgcGFyZW50Ll9zb3VuZHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gQ3JlYXRlIHRoZSBuZXcgbm9kZS5cbiAgICAgIHNlbGYuY3JlYXRlKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDcmVhdGUgYW5kIHNldHVwIGEgbmV3IHNvdW5kIG9iamVjdCwgd2hldGhlciBIVE1MNSBBdWRpbyBvciBXZWIgQXVkaW8uXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgY3JlYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG4gICAgICB2YXIgdm9sdW1lID0gKEhvd2xlci5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgc2VsZi5fcGFyZW50Ll9tdXRlZCkgPyAwIDogc2VsZi5fdm9sdW1lO1xuXG4gICAgICBpZiAocGFyZW50Ll93ZWJBdWRpbykge1xuICAgICAgICAvLyBDcmVhdGUgdGhlIGdhaW4gbm9kZSBmb3IgY29udHJvbGxpbmcgdm9sdW1lICh0aGUgc291cmNlIHdpbGwgY29ubmVjdCB0byB0aGlzKS5cbiAgICAgICAgc2VsZi5fbm9kZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc2VsZi5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNlbGYuX25vZGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fbm9kZS5jb25uZWN0KEhvd2xlci5tYXN0ZXJHYWluKTtcbiAgICAgIH0gZWxzZSBpZiAoIUhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIC8vIEdldCBhbiB1bmxvY2tlZCBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC5cbiAgICAgICAgc2VsZi5fbm9kZSA9IEhvd2xlci5fb2J0YWluSHRtbDVBdWRpbygpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgZXJyb3JzIChodHRwOi8vZGV2LnczLm9yZy9odG1sNS9zcGVjLWF1dGhvci12aWV3L3NwZWMuaHRtbCNtZWRpYWVycm9yKS5cbiAgICAgICAgc2VsZi5fZXJyb3JGbiA9IHNlbGYuX2Vycm9yTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yICdjYW5wbGF5dGhyb3VnaCcgZXZlbnQgdG8gbGV0IHVzIGtub3cgdGhlIHNvdW5kIGlzIHJlYWR5LlxuICAgICAgICBzZWxmLl9sb2FkRm4gPSBzZWxmLl9sb2FkTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIHRoZSAnZW5kZWQnIGV2ZW50IG9uIHRoZSBzb3VuZCB0byBhY2NvdW50IGZvciBlZGdlLWNhc2Ugd2hlcmVcbiAgICAgICAgLy8gYSBmaW5pdGUgc291bmQgaGFzIGEgZHVyYXRpb24gb2YgSW5maW5pdHkuXG4gICAgICAgIHNlbGYuX2VuZEZuID0gc2VsZi5fZW5kTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gU2V0dXAgdGhlIG5ldyBhdWRpbyBub2RlLlxuICAgICAgICBzZWxmLl9ub2RlLnNyYyA9IHBhcmVudC5fc3JjO1xuICAgICAgICBzZWxmLl9ub2RlLnByZWxvYWQgPSBwYXJlbnQuX3ByZWxvYWQgPT09IHRydWUgPyAnYXV0bycgOiBwYXJlbnQuX3ByZWxvYWQ7XG4gICAgICAgIHNlbGYuX25vZGUudm9sdW1lID0gdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuXG4gICAgICAgIC8vIEJlZ2luIGxvYWRpbmcgdGhlIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fbm9kZS5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXNldCB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kIHRvIHRoZSBvcmlnaW5hbCBzdGF0ZSAoZm9yIHJlY3ljbGUpLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIHJlc2V0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBvZiB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcmF0ZVNlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIG5ldyBJRCBzbyB0aGF0IGl0IGlzbid0IGNvbmZ1c2VkIHdpdGggdGhlIHByZXZpb3VzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVycm9yIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lcnJvckxpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gRmlyZSBhbiBlcnJvciBldmVudCBhbmQgcGFzcyBiYWNrIHRoZSBjb2RlLlxuICAgICAgc2VsZi5fcGFyZW50Ll9lbWl0KCdsb2FkZXJyb3InLCBzZWxmLl9pZCwgc2VsZi5fbm9kZS5lcnJvciA/IHNlbGYuX25vZGUuZXJyb3IuY29kZSA6IDApO1xuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBjYW5wbGF5dGhyb3VnaCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfbG9hZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICAgIGlmIChPYmplY3Qua2V5cyhwYXJlbnQuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHBhcmVudC5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHBhcmVudC5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgICB9XG5cbiAgICAgIGlmIChwYXJlbnQuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICBwYXJlbnQuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgIHBhcmVudC5fZW1pdCgnbG9hZCcpO1xuICAgICAgICBwYXJlbnQuX2xvYWRRdWV1ZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlbmRlZCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZW5kTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gT25seSBoYW5kbGUgdGhlIGBlbmRlZGBgIGV2ZW50IGlmIHRoZSBkdXJhdGlvbiBpcyBJbmZpbml0eS5cbiAgICAgIGlmIChwYXJlbnQuX2R1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhcmVudCBkdXJhdGlvbiB0byBtYXRjaCB0aGUgcmVhbCBhdWRpbyBkdXJhdGlvbi5cbiAgICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgc3ByaXRlIHRoYXQgY29ycmVzcG9uZHMgdG8gdGhlIHJlYWwgZHVyYXRpb24uXG4gICAgICAgIGlmIChwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgcGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID0gcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDA7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHJlZ3VsYXIgZW5kZWQgbWV0aG9kLlxuICAgICAgICBwYXJlbnQuX2VuZGVkKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIgc2luY2UgdGhlIGR1cmF0aW9uIGlzIG5vdyBjb3JyZWN0LlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG4gICAgfVxuICB9O1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICB2YXIgY2FjaGUgPSB7fTtcblxuICAvKipcbiAgICogQnVmZmVyIGEgc291bmQgZnJvbSBVUkwsIERhdGEgVVJJIG9yIGNhY2hlIGFuZCBkZWNvZGUgdG8gYXVkaW8gc291cmNlIChXZWIgQXVkaW8gQVBJKS5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKi9cbiAgdmFyIGxvYWRCdWZmZXIgPSBmdW5jdGlvbihzZWxmKSB7XG4gICAgdmFyIHVybCA9IHNlbGYuX3NyYztcblxuICAgIC8vIENoZWNrIGlmIHRoZSBidWZmZXIgaGFzIGFscmVhZHkgYmVlbiBjYWNoZWQgYW5kIHVzZSBpdCBpbnN0ZWFkLlxuICAgIGlmIChjYWNoZVt1cmxdKSB7XG4gICAgICAvLyBTZXQgdGhlIGR1cmF0aW9uIGZyb20gdGhlIGNhY2hlLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSBjYWNoZVt1cmxdLmR1cmF0aW9uO1xuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VuZCBpbnRvIHRoaXMgSG93bC5cbiAgICAgIGxvYWRTb3VuZChzZWxmKTtcblxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICgvXmRhdGE6W147XSs7YmFzZTY0LC8udGVzdCh1cmwpKSB7XG4gICAgICAvLyBEZWNvZGUgdGhlIGJhc2U2NCBkYXRhIFVSSSB3aXRob3V0IFhIUiwgc2luY2Ugc29tZSBicm93c2VycyBkb24ndCBzdXBwb3J0IGl0LlxuICAgICAgdmFyIGRhdGEgPSBhdG9iKHVybC5zcGxpdCgnLCcpWzFdKTtcbiAgICAgIHZhciBkYXRhVmlldyA9IG5ldyBVaW50OEFycmF5KGRhdGEubGVuZ3RoKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxkYXRhLmxlbmd0aDsgKytpKSB7XG4gICAgICAgIGRhdGFWaWV3W2ldID0gZGF0YS5jaGFyQ29kZUF0KGkpO1xuICAgICAgfVxuXG4gICAgICBkZWNvZGVBdWRpb0RhdGEoZGF0YVZpZXcuYnVmZmVyLCBzZWxmKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTG9hZCB0aGUgYnVmZmVyIGZyb20gdGhlIFVSTC5cbiAgICAgIHZhciB4aHIgPSBuZXcgWE1MSHR0cFJlcXVlc3QoKTtcbiAgICAgIHhoci5vcGVuKHNlbGYuX3hoci5tZXRob2QsIHVybCwgdHJ1ZSk7XG4gICAgICB4aHIud2l0aENyZWRlbnRpYWxzID0gc2VsZi5feGhyLndpdGhDcmVkZW50aWFscztcbiAgICAgIHhoci5yZXNwb25zZVR5cGUgPSAnYXJyYXlidWZmZXInO1xuXG4gICAgICAvLyBBcHBseSBhbnkgY3VzdG9tIGhlYWRlcnMgdG8gdGhlIHJlcXVlc3QuXG4gICAgICBpZiAoc2VsZi5feGhyLmhlYWRlcnMpIHtcbiAgICAgICAgT2JqZWN0LmtleXMoc2VsZi5feGhyLmhlYWRlcnMpLmZvckVhY2goZnVuY3Rpb24oa2V5KSB7XG4gICAgICAgICAgeGhyLnNldFJlcXVlc3RIZWFkZXIoa2V5LCBzZWxmLl94aHIuaGVhZGVyc1trZXldKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHhoci5vbmxvYWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGdldCBhIHN1Y2Nlc3NmdWwgcmVzcG9uc2UgYmFjay5cbiAgICAgICAgdmFyIGNvZGUgPSAoeGhyLnN0YXR1cyArICcnKVswXTtcbiAgICAgICAgaWYgKGNvZGUgIT09ICcwJyAmJiBjb2RlICE9PSAnMicgJiYgY29kZSAhPT0gJzMnKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0ZhaWxlZCBsb2FkaW5nIGF1ZGlvIGZpbGUgd2l0aCBzdGF0dXM6ICcgKyB4aHIuc3RhdHVzICsgJy4nKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBkZWNvZGVBdWRpb0RhdGEoeGhyLnJlc3BvbnNlLCBzZWxmKTtcbiAgICAgIH07XG4gICAgICB4aHIub25lcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBJZiB0aGVyZSBpcyBhbiBlcnJvciwgc3dpdGNoIHRvIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgICAgICBkZWxldGUgY2FjaGVbdXJsXTtcbiAgICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNhZmVYaHJTZW5kKHhocik7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZW5kIHRoZSBYSFIgcmVxdWVzdCB3cmFwcGVkIGluIGEgdHJ5L2NhdGNoLlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IHhociBYSFIgdG8gc2VuZC5cbiAgICovXG4gIHZhciBzYWZlWGhyU2VuZCA9IGZ1bmN0aW9uKHhocikge1xuICAgIHRyeSB7XG4gICAgICB4aHIuc2VuZCgpO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIHhoci5vbmVycm9yKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBEZWNvZGUgYXVkaW8gZGF0YSBmcm9tIGFuIGFycmF5IGJ1ZmZlci5cbiAgICogQHBhcmFtICB7QXJyYXlCdWZmZXJ9IGFycmF5YnVmZmVyIFRoZSBhdWRpbyBkYXRhLlxuICAgKiBAcGFyYW0gIHtIb3dsfSAgICAgICAgc2VsZlxuICAgKi9cbiAgdmFyIGRlY29kZUF1ZGlvRGF0YSA9IGZ1bmN0aW9uKGFycmF5YnVmZmVyLCBzZWxmKSB7XG4gICAgLy8gRmlyZSBhIGxvYWQgZXJyb3IgaWYgc29tZXRoaW5nIGJyb2tlLlxuICAgIHZhciBlcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0RlY29kaW5nIGF1ZGlvIGRhdGEgZmFpbGVkLicpO1xuICAgIH07XG5cbiAgICAvLyBMb2FkIHRoZSBzb3VuZCBvbiBzdWNjZXNzLlxuICAgIHZhciBzdWNjZXNzID0gZnVuY3Rpb24oYnVmZmVyKSB7XG4gICAgICBpZiAoYnVmZmVyICYmIHNlbGYuX3NvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNhY2hlW3NlbGYuX3NyY10gPSBidWZmZXI7XG4gICAgICAgIGxvYWRTb3VuZChzZWxmLCBidWZmZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXJyb3IoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgLy8gRGVjb2RlIHRoZSBidWZmZXIgaW50byBhbiBhdWRpbyBzb3VyY2UuXG4gICAgaWYgKHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YS5sZW5ndGggPT09IDEpIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyKS50aGVuKHN1Y2Nlc3MpLmNhdGNoKGVycm9yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIsIHN1Y2Nlc3MsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogU291bmQgaXMgbm93IGxvYWRlZCwgc28gZmluaXNoIHNldHRpbmcgZXZlcnl0aGluZyB1cCBhbmQgZmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqIEBwYXJhbSAge09iamVjdH0gYnVmZmVyIFRoZSBkZWNvZGVkIGJ1ZmZlciBzb3VuZCBzb3VyY2UuXG4gICAqL1xuICB2YXIgbG9hZFNvdW5kID0gZnVuY3Rpb24oc2VsZiwgYnVmZmVyKSB7XG4gICAgLy8gU2V0IHRoZSBkdXJhdGlvbi5cbiAgICBpZiAoYnVmZmVyICYmICFzZWxmLl9kdXJhdGlvbikge1xuICAgICAgc2VsZi5fZHVyYXRpb24gPSBidWZmZXIuZHVyYXRpb247XG4gICAgfVxuXG4gICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgIGlmIChPYmplY3Qua2V5cyhzZWxmLl9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgc2VsZi5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHNlbGYuX2R1cmF0aW9uICogMTAwMF19O1xuICAgIH1cblxuICAgIC8vIEZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZCcpO1xuICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgYXVkaW8gY29udGV4dCB3aGVuIGF2YWlsYWJsZSwgb3Igc3dpdGNoIHRvIEhUTUw1IEF1ZGlvIG1vZGUuXG4gICAqL1xuICB2YXIgc2V0dXBBdWRpb0NvbnRleHQgPSBmdW5jdGlvbigpIHtcbiAgICAvLyBJZiB3ZSBoYXZlIGFscmVhZHkgZGV0ZWN0ZWQgdGhhdCBXZWIgQXVkaW8gaXNuJ3Qgc3VwcG9ydGVkLCBkb24ndCBydW4gdGhpcyBzdGVwIGFnYWluLlxuICAgIGlmICghSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvIGFuZCBzZXR1cCB0aGUgQXVkaW9Db250ZXh0IGlmIHdlIGFyZS5cbiAgICB0cnkge1xuICAgICAgaWYgKHR5cGVvZiBBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgQXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiB3ZWJraXRBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgd2Via2l0QXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gY2F0Y2goZSkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgYXVkaW8gY29udGV4dCBjcmVhdGlvbiBzdGlsbCBmYWlsZWQsIHNldCB1c2luZyB3ZWIgYXVkaW8gdG8gZmFsc2UuXG4gICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGEgd2VidmlldyBpcyBiZWluZyB1c2VkIG9uIGlPUzggb3IgZWFybGllciAocmF0aGVyIHRoYW4gdGhlIGJyb3dzZXIpLlxuICAgIC8vIElmIGl0IGlzLCBkaXNhYmxlIFdlYiBBdWRpbyBhcyBpdCBjYXVzZXMgY3Jhc2hpbmcuXG4gICAgdmFyIGlPUyA9ICgvaVAoaG9uZXxvZHxhZCkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IucGxhdGZvcm0pKTtcbiAgICB2YXIgYXBwVmVyc2lvbiA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLmFwcFZlcnNpb24ubWF0Y2goL09TIChcXGQrKV8oXFxkKylfPyhcXGQrKT8vKTtcbiAgICB2YXIgdmVyc2lvbiA9IGFwcFZlcnNpb24gPyBwYXJzZUludChhcHBWZXJzaW9uWzFdLCAxMCkgOiBudWxsO1xuICAgIGlmIChpT1MgJiYgdmVyc2lvbiAmJiB2ZXJzaW9uIDwgOSkge1xuICAgICAgdmFyIHNhZmFyaSA9IC9zYWZhcmkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50LnRvTG93ZXJDYXNlKCkpO1xuICAgICAgaWYgKEhvd2xlci5fbmF2aWdhdG9yICYmICFzYWZhcmkpIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYW5kIGV4cG9zZSB0aGUgbWFzdGVyIEdhaW5Ob2RlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvICh1c2VmdWwgZm9yIHBsdWdpbnMgb3IgYWR2YW5jZWQgdXNhZ2UpLlxuICAgIGlmIChIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4gPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKEhvd2xlci5fbXV0ZWQgPyAwIDogSG93bGVyLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uY29ubmVjdChIb3dsZXIuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICB9XG5cbiAgICAvLyBSZS1ydW4gdGhlIHNldHVwIG9uIEhvd2xlci5cbiAgICBIb3dsZXIuX3NldHVwKCk7XG4gIH07XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIEFNRCAoQXN5bmNocm9ub3VzIE1vZHVsZSBEZWZpbml0aW9uKSBsaWJyYXJpZXMgc3VjaCBhcyByZXF1aXJlLmpzLlxuICBpZiAodHlwZW9mIGRlZmluZSA9PT0gJ2Z1bmN0aW9uJyAmJiBkZWZpbmUuYW1kKSB7XG4gICAgZGVmaW5lKFtdLCBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIEhvd2xlcjogSG93bGVyLFxuICAgICAgICBIb3dsOiBIb3dsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIENvbW1vbkpTIGxpYnJhcmllcyBzdWNoIGFzIGJyb3dzZXJpZnkuXG4gIGlmICh0eXBlb2YgZXhwb3J0cyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBleHBvcnRzLkhvd2xlciA9IEhvd2xlcjtcbiAgICBleHBvcnRzLkhvd2wgPSBIb3dsO1xuICB9XG5cbiAgLy8gQWRkIHRvIGdsb2JhbCBpbiBOb2RlLmpzIChmb3IgdGVzdGluZywgZXRjKS5cbiAgaWYgKHR5cGVvZiBnbG9iYWwgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZ2xvYmFsLkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICBnbG9iYWwuSG93bGVyID0gSG93bGVyO1xuICAgIGdsb2JhbC5Ib3dsID0gSG93bDtcbiAgICBnbG9iYWwuU291bmQgPSBTb3VuZDtcbiAgfSBlbHNlIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJykgeyAgLy8gRGVmaW5lIGdsb2JhbGx5IGluIGNhc2UgQU1EIGlzIG5vdCBhdmFpbGFibGUgb3IgdW51c2VkLlxuICAgIHdpbmRvdy5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgd2luZG93Lkhvd2xlciA9IEhvd2xlcjtcbiAgICB3aW5kb3cuSG93bCA9IEhvd2w7XG4gICAgd2luZG93LlNvdW5kID0gU291bmQ7XG4gIH1cbn0pKCk7XG5cblxuLyohXG4gKiAgU3BhdGlhbCBQbHVnaW4gLSBBZGRzIHN1cHBvcnQgZm9yIHN0ZXJlbyBhbmQgM0QgYXVkaW8gd2hlcmUgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZC5cbiAqICBcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8vIFNldHVwIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fcG9zID0gWzAsIDAsIDBdO1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9vcmllbnRhdGlvbiA9IFswLCAwLCAtMSwgMCwgMSwgMF07XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBIZWxwZXIgbWV0aG9kIHRvIHVwZGF0ZSB0aGUgc3RlcmVvIHBhbm5pbmcgcG9zaXRpb24gb2YgYWxsIGN1cnJlbnQgSG93bHMuXG4gICAqIEZ1dHVyZSBIb3dscyB3aWxsIG5vdCB1c2UgdGhpcyB2YWx1ZSB1bmxlc3MgZXhwbGljaXRseSBzZXQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEByZXR1cm4ge0hvd2xlci9OdW1iZXJ9ICAgICBTZWxmIG9yIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCB1cGRhdGUgdGhlaXIgc3RlcmVvIHBhbm5pbmcuXG4gICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICBzZWxmLl9ob3dsc1tpXS5zdGVyZW8ocGFuKTtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyIGluIDNEIGNhcnRlc2lhbiBzcGFjZS4gU291bmRzIHVzaW5nXG4gICAqIDNEIHBvc2l0aW9uIHdpbGwgYmUgcmVsYXRpdmUgdG8gdGhlIGxpc3RlbmVyJ3MgcG9zaXRpb24uXG4gICAqIEBwYXJhbSAge051bWJlcn0geCBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiBUaGUgei1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICBTZWxmIG9yIGN1cnJlbnQgbGlzdGVuZXIgcG9zaXRpb24uXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHopIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1sxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzJdIDogejtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWC5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblkuc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25aLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRQb3NpdGlvbihzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIHNwYWNlLlxuICAgKiBBIGZyb250IGFuZCB1cCB2ZWN0b3IgbXVzdCBiZSBwcm92aWRlZC4gVGhlIGZyb250IGlzIHRoZSBkaXJlY3Rpb24gdGhlXG4gICAqIGZhY2Ugb2YgdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nLCBhbmQgdXAgaXMgdGhlIGRpcmVjdGlvbiB0aGUgdG9wIG9mIHRoZVxuICAgKiBsaXN0ZW5lciBpcyBwb2ludGluZy4gVGh1cywgdGhlc2UgdmFsdWVzIGFyZSBleHBlY3RlZCB0byBiZSBhdCByaWdodCBhbmdsZXNcbiAgICogZnJvbSBlYWNoIG90aGVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHhVcCBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5VXAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0gelVwIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgb3JpZW50YXRpb24gdmVjdG9ycy5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB2YXIgb3IgPSBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBvclsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gb3JbMl0gOiB6O1xuICAgIHhVcCA9ICh0eXBlb2YgeFVwICE9PSAnbnVtYmVyJykgPyBvclszXSA6IHhVcDtcbiAgICB5VXAgPSAodHlwZW9mIHlVcCAhPT0gJ251bWJlcicpID8gb3JbNF0gOiB5VXA7XG4gICAgelVwID0gKHR5cGVvZiB6VXAgIT09ICdudW1iZXInKSA/IG9yWzVdIDogelVwO1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgeiwgeFVwLCB5VXAsIHpVcF07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYLnNldFRhcmdldEF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWS5zZXRUYXJnZXRBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFouc2V0VGFyZ2V0QXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWC5zZXRUYXJnZXRBdFRpbWUoeFVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFkuc2V0VGFyZ2V0QXRUaW1lKHlVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBaLnNldFRhcmdldEF0VGltZSh6VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIG9yO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBvLm9yaWVudGF0aW9uIHx8IFsxLCAwLCAwXTtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IG8uc3RlcmVvIHx8IG51bGw7XG4gICAgICBzZWxmLl9wb3MgPSBvLnBvcyB8fCBudWxsO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IDAsXG4gICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogJ2ludmVyc2UnLFxuICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IDEwMDAwLFxuICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6ICdIUlRGJyxcbiAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiAxLFxuICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IDFcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uc3RlcmVvID0gby5vbnN0ZXJlbyA/IFt7Zm46IG8ub25zdGVyZW99XSA6IFtdO1xuICAgICAgc2VsZi5fb25wb3MgPSBvLm9ucG9zID8gW3tmbjogby5vbnBvc31dIDogW107XG4gICAgICBzZWxmLl9vbm9yaWVudGF0aW9uID0gby5vbm9yaWVudGF0aW9uID8gW3tmbjogby5vbm9yaWVudGF0aW9ufV0gOiBbXTtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzLCBvKTtcbiAgICB9O1xuICB9KShIb3dsLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgc3RlcmVvIHBhbm5pbmcgb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBhbGwgaW4gdGhlIGdyb3VwLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiAgQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4sIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugc3RlcmVvIHBhbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnc3RlcmVvJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0ZXJlbyhwYW4sIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGZvciBQYW5uZXJTdGVyZW9Ob2RlIHN1cHBvcnQgYW5kIGZhbGxiYWNrIHRvIFBhbm5lck5vZGUgaWYgaXQgZG9lc24ndCBleGlzdC5cbiAgICB2YXIgcGFubmVyVHlwZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIgPT09ICd1bmRlZmluZWQnKSA/ICdzcGF0aWFsJyA6ICdzdGVyZW8nO1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgc2VsZi5fcG9zID0gW3BhbiwgMCwgMF07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fc3RlcmVvO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3RyZW8gcGFubmluZyBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9zdGVyZW8gPSBwYW47XG4gICAgICAgICAgc291bmQuX3BvcyA9IFtwYW4sIDAsIDBdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBJZiB3ZSBhcmUgZmFsbGluZyBiYWNrLCBtYWtlIHN1cmUgdGhlIHBhbm5pbmdNb2RlbCBpcyBlcXVhbHBvd2VyLlxuICAgICAgICAgICAgc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsID0gJ2VxdWFscG93ZXInO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgIXNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCBwYW5uZXJUeXBlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHBhbm5lclR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihwYW4sIDAsIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0ZXJlbycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9zdGVyZW87XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgM0Qgc3BhdGlhbCBwb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGdyb3VwIHJlbGF0aXZlIHRvIHRoZSBnbG9iYWwgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBwb3NpdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwb3NpdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAncG9zJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnBvcyh4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gMCA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gLTAuNSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBwb3NpdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BvcycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9wb3M7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBhdWRpbyBzb3VyY2UgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBjb29yZGluYXRlXG4gICAqIHNwYWNlLiBEZXBlbmRpbmcgb24gaG93IGRpcmVjdGlvbiB0aGUgc291bmQgaXMsIGJhc2VkIG9uIHRoZSBgY29uZWAgYXR0cmlidXRlcyxcbiAgICogYSBzb3VuZCBwb2ludGluZyBhd2F5IGZyb20gdGhlIGxpc3RlbmVyIGNhbiBiZSBxdWlldCBvciBzaWxlbnQuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBvcmllbnRhdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIG9yaWVudGF0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdvcmllbnRhdGlvbicsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5vcmllbnRhdGlvbih4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzJdIDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX29yaWVudGF0aW9uO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBvcmllbnRhdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lcikge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ29yaWVudGF0aW9uJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX29yaWVudGF0aW9uO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBhbm5lciBub2RlJ3MgYXR0cmlidXRlcyBmb3IgYSBzb3VuZCBvciBncm91cCBvZiBzb3VuZHMuXG4gICAqIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGwgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgKiAgIHBhbm5lckF0dHIoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKG8pIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAqICAgcGFubmVyQXR0cihvLCBpZCkgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAqXG4gICAqICAgQXR0cmlidXRlczpcbiAgICogICAgIGNvbmVJbm5lckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgaW5zaWRlIG9mIHdoaWNoIHRoZXJlIHdpbGwgYmUgbm8gdm9sdW1lIHJlZHVjdGlvbi5cbiAgICogICAgIGNvbmVPdXRlckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgb3V0c2lkZSBvZiB3aGljaCB0aGUgdm9sdW1lIHdpbGwgYmUgcmVkdWNlZCB0byBhIGNvbnN0YW50IHZhbHVlIG9mIGBjb25lT3V0ZXJHYWluYC5cbiAgICogICAgIGNvbmVPdXRlckdhaW4gLSAoMCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyB0aGUgZ2FpbiBvdXRzaWRlIG9mIHRoZVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGBjb25lT3V0ZXJBbmdsZWAuIEl0IGlzIGEgbGluZWFyIHZhbHVlIGluIHRoZSByYW5nZSBgWzAsIDFdYC5cbiAgICogICAgIGRpc3RhbmNlTW9kZWwgLSAoJ2ludmVyc2UnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgYWxnb3JpdGhtIHVzZWQgdG8gcmVkdWNlIHZvbHVtZSBhcyBhdWRpbyBtb3ZlcyBhd2F5IGZyb21cbiAgICogICAgICAgICAgICAgICAgICAgICBsaXN0ZW5lci4gQ2FuIGJlIGBsaW5lYXJgLCBgaW52ZXJzZWAgb3IgYGV4cG9uZW50aWFsLlxuICAgKiAgICAgbWF4RGlzdGFuY2UgLSAoMTAwMDAgYnkgZGVmYXVsdCkgVGhlIG1heGltdW0gZGlzdGFuY2UgYmV0d2VlbiBzb3VyY2UgYW5kIGxpc3RlbmVyLCBhZnRlciB3aGljaCB0aGUgdm9sdW1lXG4gICAqICAgICAgICAgICAgICAgICAgIHdpbGwgbm90IGJlIHJlZHVjZWQgYW55IGZ1cnRoZXIuXG4gICAqICAgICByZWZEaXN0YW5jZSAtICgxIGJ5IGRlZmF1bHQpIEEgcmVmZXJlbmNlIGRpc3RhbmNlIGZvciByZWR1Y2luZyB2b2x1bWUgYXMgc291cmNlIG1vdmVzIGZ1cnRoZXIgZnJvbSB0aGUgbGlzdGVuZXIuXG4gICAqICAgICAgICAgICAgICAgICAgIFRoaXMgaXMgc2ltcGx5IGEgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBoYXMgYSBkaWZmZXJlbnQgZWZmZWN0IGRlcGVuZGluZyBvbiB3aGljaCBtb2RlbFxuICAgKiAgICAgICAgICAgICAgICAgICBpcyB1c2VkIGFuZCB0aGUgc2NhbGUgb2YgeW91ciBjb29yZGluYXRlcy4gR2VuZXJhbGx5LCB2b2x1bWUgd2lsbCBiZSBlcXVhbCB0byAxIGF0IHRoaXMgZGlzdGFuY2UuXG4gICAqICAgICByb2xsb2ZmRmFjdG9yIC0gKDEgYnkgZGVmYXVsdCkgSG93IHF1aWNrbHkgdGhlIHZvbHVtZSByZWR1Y2VzIGFzIHNvdXJjZSBtb3ZlcyBmcm9tIGxpc3RlbmVyLiBUaGlzIGlzIHNpbXBseSBhXG4gICAqICAgICAgICAgICAgICAgICAgICAgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBjYW4gYmUgaW4gdGhlIHJhbmdlIG9mIGBbMCwgMV1gIHdpdGggYGxpbmVhcmAgYW5kIGBbMCwgXHUyMjFFXWBcbiAgICogICAgICAgICAgICAgICAgICAgICB3aXRoIGBpbnZlcnNlYCBhbmQgYGV4cG9uZW50aWFsYC5cbiAgICogICAgIHBhbm5pbmdNb2RlbCAtICgnSFJURicgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyB3aGljaCBzcGF0aWFsaXphdGlvbiBhbGdvcml0aG0gaXMgdXNlZCB0byBwb3NpdGlvbiBhdWRpby5cbiAgICogICAgICAgICAgICAgICAgICAgICBDYW4gYmUgYEhSVEZgIG9yIGBlcXVhbHBvd2VyYC5cbiAgICpcbiAgICogQHJldHVybiB7SG93bC9PYmplY3R9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHBhbm5lciBhdHRyaWJ1dGVzLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucGFubmVyQXR0ciA9IGZ1bmN0aW9uKCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcbiAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICB2YXIgbywgaWQsIHNvdW5kO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgcmV0dXJuIHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnb2JqZWN0Jykge1xuICAgICAgICBvID0gYXJnc1swXTtcblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3UncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBpZiAoIW8ucGFubmVyQXR0cikge1xuICAgICAgICAgICAgby5wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogby5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IG8uY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IG8uY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogby5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgICBtYXhEaXN0YW5jZTogby5tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcmVmRGlzdGFuY2U6IG8ucmVmRGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IG8ucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgICAgcGFubmluZ01vZGVsOiBvLnBhbm5pbmdNb2RlbFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlIDogc2VsZi5fY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgOiBzZWxmLl9jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiA6IHNlbGYuX2NvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgOiBzZWxmLl9kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLm1heERpc3RhbmNlIDogc2VsZi5fbWF4RGlzdGFuY2UsXG4gICAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgOiBzZWxmLl9yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciA6IHNlbGYuX3JvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgOiBzZWxmLl9wYW5uaW5nTW9kZWxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcGFubmVyQXR0ciA6IHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgbyA9IGFyZ3NbMF07XG4gICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdGhlIHZhbHVlcyBvZiB0aGUgc3BlY2lmaWVkIHNvdW5kcy5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAvLyBNZXJnZSB0aGUgbmV3IHZhbHVlcyBpbnRvIHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHBhID0gc291bmQuX3Bhbm5lckF0dHI7XG4gICAgICAgIHBhID0ge1xuICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogcGEuY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiBwYS5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IHBhLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiBwYS5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogcGEubWF4RGlzdGFuY2UsXG4gICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiBwYS5yZWZEaXN0YW5jZSxcbiAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IHBhLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiBwYS5wYW5uaW5nTW9kZWxcbiAgICAgICAgfTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgaWYgb25lIGRvZXNuJ3QgYWxyZWFkeSBleGlzdC5cbiAgICAgICAgdmFyIHBhbm5lciA9IHNvdW5kLl9wYW5uZXI7XG4gICAgICAgIGlmICghcGFubmVyKSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlLlxuICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgIHBhbm5lciA9IHNvdW5kLl9wYW5uZXJcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFubmVyIHZhbHVlcyBvciBjcmVhdGUgYSBuZXcgcGFubmVyIGlmIG5vbmUgZXhpc3RzLlxuICAgICAgICBwYW5uZXIuY29uZUlubmVyQW5nbGUgPSBwYS5jb25lSW5uZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gcGEuY29uZU91dGVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJHYWluID0gcGEuY29uZU91dGVyR2FpbjtcbiAgICAgICAgcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBwYS5kaXN0YW5jZU1vZGVsO1xuICAgICAgICBwYW5uZXIubWF4RGlzdGFuY2UgPSBwYS5tYXhEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJlZkRpc3RhbmNlID0gcGEucmVmRGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yb2xsb2ZmRmFjdG9yID0gcGEucm9sbG9mZkZhY3RvcjtcbiAgICAgICAgcGFubmVyLnBhbm5pbmdNb2RlbCA9IHBhLnBhbm5pbmdNb2RlbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBTb3VuZCBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgU291bmQgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUgU291bmQncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgX3N1cGVyLmNhbGwodGhpcyk7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBPdmVycmlkZSB0aGUgU291bmQucmVzZXQgbWV0aG9kIHRvIGNsZWFuIHVwIHByb3BlcnRpZXMgZnJvbSB0aGUgc3BhdGlhbCBwbHVnaW4uXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgU291bmQgcmVzZXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5yZXNldCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgc3BhdGlhbCBwbHVnaW4gcHJvcGVydGllcyBvbiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bhbm5lcikge1xuICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBwYW5uZXIuXG4gICAgICAgIHNlbGYuX3Bhbm5lci5kaXNjb25uZWN0KDApO1xuICAgICAgICBzZWxmLl9wYW5uZXIgPSB1bmRlZmluZWQ7XG4gICAgICAgIHBhcmVudC5fcmVmcmVzaEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29tcGxldGUgcmVzZXR0aW5nIG9mIHRoZSBzb3VuZC5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzKTtcbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUucmVzZXQpO1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGFuZCBzYXZlIGl0IG9uIHRoZSBzb3VuZC5cbiAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFNwZWNpZmljIHNvdW5kIHRvIHNldHVwIHBhbm5pbmcgb24uXG4gICAqIEBwYXJhbSB7U3RyaW5nfSB0eXBlIFR5cGUgb2YgcGFubmVyIHRvIGNyZWF0ZTogJ3N0ZXJlbycgb3IgJ3NwYXRpYWwnLlxuICAgKi9cbiAgdmFyIHNldHVwUGFubmVyID0gZnVuY3Rpb24oc291bmQsIHR5cGUpIHtcbiAgICB0eXBlID0gdHlwZSB8fCAnc3BhdGlhbCc7XG5cbiAgICAvLyBDcmVhdGUgdGhlIG5ldyBwYW5uZXIgbm9kZS5cbiAgICBpZiAodHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVQYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZUlubmVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyR2FpbiA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW47XG4gICAgICBzb3VuZC5fcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsO1xuICAgICAgc291bmQuX3Bhbm5lci5tYXhEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLm1heERpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yZWZEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLnJlZkRpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yb2xsb2ZmRmFjdG9yID0gc291bmQuX3Bhbm5lckF0dHIucm9sbG9mZkZhY3RvcjtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFubmluZ01vZGVsID0gc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsO1xuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihzb3VuZC5fcG9zWzBdLCBzb3VuZC5fcG9zWzFdLCBzb3VuZC5fcG9zWzJdKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oc291bmQuX29yaWVudGF0aW9uWzBdLCBzb3VuZC5fb3JpZW50YXRpb25bMV0sIHNvdW5kLl9vcmllbnRhdGlvblsyXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUoc291bmQuX3N0ZXJlbywgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgfVxuXG4gICAgc291bmQuX3Bhbm5lci5jb25uZWN0KHNvdW5kLl9ub2RlKTtcblxuICAgIC8vIFVwZGF0ZSB0aGUgY29ubmVjdGlvbnMuXG4gICAgaWYgKCFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICBzb3VuZC5fcGFyZW50LnBhdXNlKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQsIHRydWUpO1xuICAgIH1cbiAgfTtcbn0pKCk7XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IFJBUElFUiBmcm9tICdAZGltZm9yZ2UvcmFwaWVyM2QtY29tcGF0JztcbmltcG9ydCB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgSG91c2VXb3JsZCB9IGZyb20gJy4vaG91c2UnO1xuaW1wb3J0IHsgSHVtYW5NYW5hZ2VyIH0gZnJvbSAnLi9odW1hbnMnO1xuaW1wb3J0IHsgS2l0dGVuQ29udHJvbGxlciwgdHlwZSBLaXR0ZW5JbnB1dCB9IGZyb20gJy4va2l0dGVuJztcbmltcG9ydCB7IFBhcnRpY2xlU3lzdGVtIH0gZnJvbSAnLi9wYXJ0aWNsZXMnO1xuaW1wb3J0IHsgbG9hZFByb2dyZXNzLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlUHJvZ3Jlc3MsIHNldFRvdWNoR2FtZXBhZCB9IGZyb20gJy4vcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIEdhbWVTY3JlZW4sIEdhbWVTdGF0ZVNuYXBzaG90LCBJbnRlcmFjdGl2ZVByb3AgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCkge1xuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3Qgcm9vdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtcm9vdCcpITtcblxuICBjb25zdCByZW5kZXJlciA9IG5ldyBUSFJFRS5XZWJHTFJlbmRlcmVyKHsgY2FudmFzLCBhbnRpYWxpYXM6IHRydWUsIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnIH0pO1xuICByZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvLCAyKSk7XG4gIHJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgcmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gIHJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA4O1xuICByZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gIHJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gIHNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHhjN2U2ZmEpO1xuICBzY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nKDB4ZGZlZWRkLCAyMiwgNDgpO1xuXG4gIGNvbnN0IGNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSg1NiwgMTYgLyA5LCAwLjEsIDgwKTtcbiAgY2FtZXJhLnBvc2l0aW9uLnNldCgtMS4zLCAxLjY1LCAtMy42KTtcbiAgY2FtZXJhLmxvb2tBdCgtNS4yLCAwLjU4LCAxLjQpO1xuXG4gIGNvbnN0IGhlbWlMaWdodCA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhmZmY1ZTQsIDB4YTg3ZDU2LCAxLjM1KTtcbiAgc2NlbmUuYWRkKGhlbWlMaWdodCk7XG5cbiAgY29uc3Qgc3VuTGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZjBkNCwgMi4zNSk7XG4gIHN1bkxpZ2h0LnBvc2l0aW9uLnNldCgxMSwgMTYsIC0xMik7XG4gIHN1bkxpZ2h0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICBzdW5MaWdodC5zaGFkb3cubWFwU2l6ZS5zZXQoMjA0OCwgMjA0OCk7XG4gIHN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gIHN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEuZmFyID0gNDI7XG4gIHN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubGVmdCA9IC0xNTtcbiAgc3VuTGlnaHQuc2hhZG93LmNhbWVyYS5yaWdodCA9IDE1O1xuICBzdW5MaWdodC5zaGFkb3cuY2FtZXJhLnRvcCA9IDE1O1xuICBzdW5MaWdodC5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC0xNTtcbiAgc3VuTGlnaHQuc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICBzY2VuZS5hZGQoc3VuTGlnaHQpO1xuXG4gIGNvbnN0IGxpdmluZ0xhbXAgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmY2Y4NywgMy4yLCAxNCwgMS41KTtcbiAgbGl2aW5nTGFtcC5wb3NpdGlvbi5zZXQoLTcuNSwgMi44LCAzLjApO1xuICBzY2VuZS5hZGQobGl2aW5nTGFtcCk7XG5cbiAgY29uc3Qga2l0Y2hlbkxhbXAgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmZTdiOCwgMy4wLCAxNCwgMS41KTtcbiAga2l0Y2hlbkxhbXAucG9zaXRpb24uc2V0KDYuNSwgMy4wLCAtMy41KTtcbiAgc2NlbmUuYWRkKGtpdGNoZW5MYW1wKTtcblxuICBmdW5jdGlvbiBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDEsIHJvb3RFbC5jbGllbnRXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIHJvb3RFbC5jbGllbnRIZWlnaHQpO1xuICAgIGNhbWVyYS5hc3BlY3QgPSB3IC8gaDtcbiAgICBjYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICB9XG4gIGhhbmRsZVJlc2l6ZSgpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgaGFuZGxlUmVzaXplKTtcbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gUmVuZGVyIGltbWVkaWF0ZWx5IHNvIHRpdGxlIGJhY2tkcm9wIGlzIG5ldmVyIGJsYWNrL2JsYW5rIHdoaWxlIFdBU00gJiBHTEJzIGluaXRpYWxpemVcbiAgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvTWFuYWdlcihmYWxzZSk7XG5cbiAgbGV0IHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIGxldCBwYXVzZWQgPSBmYWxzZTtcbiAgbGV0IHJlYWR5ID0gZmFsc2U7XG4gIGxldCBzdGFydFF1ZXVlZCA9IGZhbHNlO1xuICBsZXQgY2FtWWF3ID0gTWF0aC5QSSAtIDAuNTU7XG4gIGxldCBjYW1QaXRjaCA9IDAuMzQ7XG5cbiAgbGV0IG9uUmVhZHlTdGFydDogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIGxldCBvblJlc2V0QWN0aW9uOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlcnNpc3RIb29rOiAoKCkgPT4gUHJvbWlzZTx2b2lkPikgfCBudWxsID0gbnVsbDtcblxuICBjb25zdCB1aSA9IG5ldyBHYW1lVUkoe1xuICAgIGluaXRpYWxNdXRlZDogZmFsc2UsXG4gICAgb25TdGFydDogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ3VpX2NsaWNrJywgMC4wNCk7XG4gICAgICBpZiAoIXJlYWR5KSB7XG4gICAgICAgIHN0YXJ0UXVldWVkID0gdHJ1ZTtcbiAgICAgICAgdWkuaGlkZVRpdGxlKCk7XG4gICAgICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgb25SZWFkeVN0YXJ0Py4oKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgY29uc3QgbSA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHZvaWQgcGVyc2lzdEhvb2s/LigpO1xuICAgICAgcmV0dXJuIG07XG4gICAgfSxcbiAgICBvblJlc2V0OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCd1aV9jbGljaycsIDAuMDQpO1xuICAgICAgb25SZXNldEFjdGlvbj8uKCk7XG4gICAgfSxcbiAgICBvbkhlbHBUb2dnbGU6IChvcGVuKSA9PiB7XG4gICAgICBwYXVzZWQgPSBvcGVuO1xuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IFtzYXZlZF0gPSBhd2FpdCBQcm9taXNlLmFsbChbbG9hZFByb2dyZXNzKCksIFJBUElFUi5pbml0KCldKTtcbiAgaWYgKHNhdmVkLm11dGVkKSB7XG4gICAgYXVkaW8uc2V0TXV0ZWQodHJ1ZSk7XG4gICAgdWkuc2V0TXV0ZUxhYmVsKHRydWUpO1xuICB9XG5cbiAgY29uc3Qgd29ybGQgPSBuZXcgUkFQSUVSLldvcmxkKHsgeDogMCwgeTogLTE4LjAsIHo6IDAgfSk7XG4gIGNvbnN0IHBhcnRpY2xlcyA9IG5ldyBQYXJ0aWNsZVN5c3RlbShzY2VuZSk7XG4gIGNvbnN0IGhvdXNlID0gbmV3IEhvdXNlV29ybGQoc2NlbmUsIHdvcmxkKTtcbiAgY29uc3Qga2l0dGVuID0gbmV3IEtpdHRlbkNvbnRyb2xsZXIoc2NlbmUsIHdvcmxkLCBhdWRpbywgcGFydGljbGVzKTtcbiAgY29uc3QgaHVtYW5zID0gbmV3IEh1bWFuTWFuYWdlcihzY2VuZSwgYXVkaW8pO1xuXG4gIGhvdXNlLmluaXRUZXh0dXJlcygpO1xuICBob3VzZS5idWlsZFN0YXRpYygpO1xuXG4gIGxldCBzY29yZSA9IDA7XG4gIGxldCBiZXN0U2NvcmUgPSBzYXZlZC5iZXN0U2NvcmU7XG4gIGxldCBjb21ibyA9IDE7XG4gIGxldCBjb21ib1RpbWVyID0gMDtcbiAgbGV0IHRpbWVzU2hvb2VkID0gMDtcbiAgbGV0IHByb3BzQnJva2VuID0gMDtcbiAgbGV0IHByb3BzS25vY2tlZCA9IDA7XG4gIGxldCBjYXJyeWluZ1Byb3A6IEludGVyYWN0aXZlUHJvcCB8IG51bGwgPSBudWxsO1xuICBsZXQgZWxhcHNlZFNpbVRpbWUgPSAwO1xuICBsZXQgc3Bhd25HcmFjZVRpbWVyID0gMi41O1xuXG4gIGNvbnN0IHNwYXduUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoLTMuMiwgMC4yMiwgLTEuMik7XG4gIGtpdHRlbi50ZWxlcG9ydChzcGF3blBvcywgLTAuNTUpO1xuXG4gIGNvbnN0IGVudGVyUGxheWluZyA9ICgpID0+IHtcbiAgICBzY3JlZW4gPSAncGxheWluZyc7XG4gICAgcGF1c2VkID0gZmFsc2U7XG4gICAgc3Bhd25HcmFjZVRpbWVyID0gMi41O1xuICAgIHVpLmhpZGVUaXRsZSgpO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICB1aS5zaG93VG9hc3QoJ1RpbWUgZm9yIHNvbWUgbWlzY2hpZWYhIEtub2NrIHRoaW5ncyBvdmVyICYgZmluZCA1IHNlY3JldHMhJyk7XG4gICAgc2V0VG91Y2hHYW1lcGFkKHRydWUsIChkeCwgZHkpID0+IHtcbiAgICAgIGNhbVlhdyAtPSBkeCAqIDAuMDA2O1xuICAgICAgY2FtUGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoY2FtUGl0Y2ggKyBkeSAqIDAuMDA0LCAwLjE0LCAxLjA1KTtcbiAgICB9KTtcbiAgfTtcbiAgb25SZWFkeVN0YXJ0ID0gZW50ZXJQbGF5aW5nO1xuICBvblJlc2V0QWN0aW9uID0gKCkgPT4gcmVzZXRIb3VzZSgpO1xuICByZWFkeSA9IHRydWU7XG5cbiAgaWYgKHN0YXJ0UXVldWVkKSB7XG4gICAgZW50ZXJQbGF5aW5nKCk7XG4gIH1cblxuICB1aS51cGRhdGVTZWNyZXRDaGVja2xpc3QoaG91c2Uuc2VjcmV0U3BvdHMpO1xuXG4gIC8vIFN0cmVhbSBHTEIgbW9kZWxzIGluIHBhcmFsbGVsIHdoaWxlIHRoZSBob3VzZSBhbmQga2l0dGVuIGNvbnRyb2xsZXIgYXJlIGFscmVhZHkgbGl2ZVxuICB2b2lkIFByb21pc2UuYWxsKFtob3VzZS5sb2FkTW9kZWxzKCksIGtpdHRlbi5sb2FkTW9kZWwoKSwgaHVtYW5zLmxvYWRBbGwoKV0pLnRoZW4oKCkgPT4ge1xuICAgIGhvdXNlLmF0dGFjaFNvZmFBbmRTcGF3blByb3BzKCk7XG4gICAgYXVkaW8uaW5pdCgpO1xuICB9KTtcblxuICBhc3luYyBmdW5jdGlvbiBwZXJzaXN0Tm93KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IHNhdmVQcm9ncmVzcyh7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlLFxuICAgICAgZGlzY292ZXJlZFNlY3JldHM6IGhvdXNlLnNlY3JldFNwb3RzLmZpbHRlcigocykgPT4gcy5mb3VuZCkubWFwKChzKSA9PiBzLmlkKSxcbiAgICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gICAgfSk7XG4gIH1cbiAgcGVyc2lzdEhvb2sgPSBwZXJzaXN0Tm93O1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGJlc3RTY29yZSxcbiAgICBkaXNjb3ZlcmVkU2VjcmV0czogaG91c2Uuc2VjcmV0U3BvdHMuZmlsdGVyKChzKSA9PiBzLmZvdW5kKS5tYXAoKHMpID0+IHMuaWQpLFxuICAgIG11dGVkOiBhdWRpby5pc011dGVkKCksXG4gIH0pKTtcblxuICBsZXQgY2FtRGlzdCA9IDMuNTU7XG4gIGNvbnN0IGNhbVRhcmdldCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIGNvbnN0IGNhbURlc2lyZWQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBjb25zdCByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG5cbiAgLy8gSW5wdXQgdHJhY2tpbmdcbiAgY29uc3Qga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBsZXQganVtcFF1ZXVlZCA9IGZhbHNlO1xuICBsZXQgc3dhdFF1ZXVlZCA9IGZhbHNlO1xuICBsZXQgbWVvd1F1ZXVlZCA9IGZhbHNlO1xuICBsZXQgZHJhZ1F1ZXVlZCA9IGZhbHNlO1xuICBsZXQgZHJhZ2dpbmdNb3VzZSA9IGZhbHNlO1xuICBsZXQgbGFzdFBvaW50ZXJYID0gMDtcbiAgbGV0IGxhc3RQb2ludGVyWSA9IDA7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgIGtleXMuYWRkKGUuY29kZSk7XG4gICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAganVtcFF1ZXVlZCA9IHRydWU7XG4gICAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9XG4gICAgaWYgKGUuY29kZSA9PT0gJ0tleUUnIHx8IGUuY29kZSA9PT0gJ0tleUYnKSBzd2F0UXVldWVkID0gdHJ1ZTtcbiAgICBpZiAoZS5jb2RlID09PSAnS2V5TScpIG1lb3dRdWV1ZWQgPSB0cnVlO1xuICAgIGlmIChlLmNvZGUgPT09ICdLZXlRJykgZHJhZ1F1ZXVlZCA9IHRydWU7XG4gIH0pO1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAga2V5cy5kZWxldGUoZS5jb2RlKTtcbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgcGF1c2VkKSByZXR1cm47XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoZS5idXR0b24gPT09IDIpIHtcbiAgICAgIGRyYWdRdWV1ZWQgPSB0cnVlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoZS5idXR0b24gPT09IDApIHtcbiAgICAgIGRyYWdnaW5nTW91c2UgPSB0cnVlO1xuICAgICAgbGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgbGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgICAgLy8gT25seSB0cmlnZ2VyIHBhdyBzd2F0IG9uIHF1aWNrIGNsaWNrIChpZiBub3QgZHJhZ2dlZCBzaWduaWZpY2FudGx5KVxuICAgICAgY29uc3Qgc3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgY29uc3Qgc3RhcnRZID0gZS5jbGllbnRZO1xuICAgICAgY29uc3Qgb25VcCA9ICh1cEV2dDogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBvblVwKTtcbiAgICAgICAgaWYgKE1hdGguaHlwb3QodXBFdnQuY2xpZW50WCAtIHN0YXJ0WCwgdXBFdnQuY2xpZW50WSAtIHN0YXJ0WSkgPCA4KSB7XG4gICAgICAgICAgc3dhdFF1ZXVlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgb25VcCk7XG4gICAgfVxuICB9KTtcblxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgIGlmICghZHJhZ2dpbmdNb3VzZSB8fCBzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBwYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIGxhc3RQb2ludGVyWDtcbiAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIGxhc3RQb2ludGVyWTtcbiAgICBsYXN0UG9pbnRlclggPSBlLmNsaWVudFg7XG4gICAgbGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgIGNhbVlhdyAtPSBkeCAqIDAuMDA1ODtcbiAgICBjYW1QaXRjaCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChjYW1QaXRjaCArIGR5ICogMC4wMDQ1LCAwLjE0LCAxLjA1KTtcbiAgfSk7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICBkcmFnZ2luZ01vdXNlID0gZmFsc2U7XG4gIH0pO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdjb250ZXh0bWVudScsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAnd2hlZWwnLFxuICAgIChlKSA9PiB7XG4gICAgICBjYW1EaXN0ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGNhbURpc3QgKyBlLmRlbHRhWSAqIDAuMDAyNSwgMi4yLCA1LjgpO1xuICAgIH0sXG4gICAgeyBwYXNzaXZlOiB0cnVlIH1cbiAgKTtcblxuICBmdW5jdGlvbiBhd2FyZENoYW9zKGJhc2VQb2ludHM6IG51bWJlciwgd29ybGRQb3M6IFRIUkVFLlZlY3RvcjMsIGxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb21ib1RpbWVyID0gNC4wO1xuICAgIGNvbnN0IGdhaW5lZCA9IGJhc2VQb2ludHMgKiBjb21ibztcbiAgICBzY29yZSArPSBnYWluZWQ7XG4gICAgaWYgKHNjb3JlID4gYmVzdFNjb3JlKSB7XG4gICAgICBiZXN0U2NvcmUgPSBzY29yZTtcbiAgICB9XG4gICAgY29tYm8gPSBNYXRoLm1pbig1LCBjb21ibyArIDEpO1xuICAgIHVpLnNwYXduV29ybGRQb3B1cChgKyR7Z2FpbmVkfSAke2xhYmVsfWAsIHdvcmxkUG9zLCBjb21ibyA+PSA0ID8gJyNmZjhiNWMnIDogJyNmZmRmNjYnKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGhhbmRsZVN3YXQoKTogdm9pZCB7XG4gICAgY29uc3Qgc3dhdE9yaWdpbiA9IGtpdHRlbi5nZXRTd2F0T3JpZ2luKCk7XG4gICAgbGV0IGhpdFNvbWV0aGluZyA9IGZhbHNlO1xuXG4gICAgLy8gMS4gQ2hlY2sgbmVhcmJ5IGtub2NrYWJsZSBwcm9wc1xuICAgIGZvciAoY29uc3QgcCBvZiBob3VzZS5wcm9wcykge1xuICAgICAgaWYgKHAuYnJva2VuKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSBwLmJvZHkudHJhbnNsYXRpb24oKTtcbiAgICAgIGNvbnN0IGR4ID0gdC54IC0gc3dhdE9yaWdpbi54O1xuICAgICAgY29uc3QgZHkgPSB0LnkgLSBzd2F0T3JpZ2luLnk7XG4gICAgICBjb25zdCBkeiA9IHQueiAtIHN3YXRPcmlnaW4uejtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSwgZHopO1xuICAgICAgaWYgKGRpc3QgPCAxLjEpIHtcbiAgICAgICAgaGl0U29tZXRoaW5nID0gdHJ1ZTtcbiAgICAgICAgaWYgKGNhcnJ5aW5nUHJvcCA9PT0gcCkgY2FycnlpbmdQcm9wID0gbnVsbDtcblxuICAgICAgICBjb25zdCBkaXJYID0gTWF0aC5zaW4oa2l0dGVuLnlhdyk7XG4gICAgICAgIGNvbnN0IGRpclogPSBNYXRoLmNvcyhraXR0ZW4ueWF3KTtcbiAgICAgICAgY29uc3QgaW1wdWxzZVNjYWxlID0gcC5mcmFnaWxlID8gMS44NSA6IDEuNDU7XG4gICAgICAgIHAuYm9keS53YWtlVXAoKTtcbiAgICAgICAgcC5ib2R5LmFwcGx5SW1wdWxzZShcbiAgICAgICAgICB7XG4gICAgICAgICAgICB4OiBkaXJYICogaW1wdWxzZVNjYWxlICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40LFxuICAgICAgICAgICAgeTogcC5mcmFnaWxlID8gMS41NSA6IDEuMjUsXG4gICAgICAgICAgICB6OiBkaXJaICogaW1wdWxzZVNjYWxlICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40LFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdHJ1ZVxuICAgICAgICApO1xuICAgICAgICBwLmJvZHkuYXBwbHlUb3JxdWVJbXB1bHNlKFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHg6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzUsXG4gICAgICAgICAgICB5OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1LFxuICAgICAgICAgICAgejogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHRydWVcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAoIXAua25vY2tlZCAmJiBlbGFwc2VkU2ltVGltZSAtIHAubGFzdEhpdFRpbWUgPiAwLjQpIHtcbiAgICAgICAgICBwLmtub2NrZWQgPSB0cnVlO1xuICAgICAgICAgIHAubGFzdEhpdFRpbWUgPSBlbGFwc2VkU2ltVGltZTtcbiAgICAgICAgICBwcm9wc0tub2NrZWQrKztcbiAgICAgICAgICBhd2FyZENoYW9zKHAucG9pbnRzLCBuZXcgVEhSRUUuVmVjdG9yMyh0LngsIHQueSArIDAuMjUsIHQueiksICdTV0FUIScpO1xuICAgICAgICAgIGF1ZGlvLnBsYXkoJ3dvb2RfY2xhdHRlcicsIDAuMTIsIDYwKTtcbiAgICAgICAgICBodW1hbnMubm90aWZ5Tm9pc2UobmV3IFRIUkVFLlZlY3RvcjModC54LCB0LnksIHQueikpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgc2NyYXRjaGFibGUgZnVybml0dXJlXG4gICAgaWYgKCFoaXRTb21ldGhpbmcpIHtcbiAgICAgIGZvciAoY29uc3Qgc3Qgb2YgaG91c2Uuc2NyYXRjaFRhcmdldHMpIHtcbiAgICAgICAgaWYgKHN0LmNvb2xkb3duID4gMCkgY29udGludWU7XG4gICAgICAgIGlmIChraXR0ZW4ucG9zaXRpb24uZGlzdGFuY2VUbyhzdC5wb3NpdGlvbikgPD0gc3QucmFkaXVzICsgMC41NSkge1xuICAgICAgICAgIHN0LmNvb2xkb3duID0gMy4yO1xuICAgICAgICAgIHBhcnRpY2xlcy5zcGF3blNjcmF0Y2goc3dhdE9yaWdpbik7XG4gICAgICAgICAgYXVkaW8ucGxheSgnc2NyYXRjaCcsIDAuMSwgMTIwKTtcbiAgICAgICAgICBhd2FyZENoYW9zKHN0LnBvaW50cywgc3dhdE9yaWdpbi5jbG9uZSgpLmFkZChuZXcgVEhSRUUuVmVjdG9yMygwLCAwLjMsIDApKSwgJ1NDUkFUQ0ghJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBoYW5kbGVDYXJyeVRvZ2dsZSgpOiB2b2lkIHtcbiAgICBpZiAoY2FycnlpbmdQcm9wKSB7XG4gICAgICAvLyBEcm9wIC8gdG9zcyBsaWdodGx5IGZvcndhcmRcbiAgICAgIGNhcnJ5aW5nUHJvcC5ib2R5LnNldEJvZHlUeXBlKFJBUElFUi5SaWdpZEJvZHlUeXBlLkR5bmFtaWMsIHRydWUpO1xuICAgICAgY2FycnlpbmdQcm9wLmNvbGxpZGVyLnNldEVuYWJsZWQodHJ1ZSk7XG4gICAgICBjb25zdCBmd2RYID0gTWF0aC5zaW4oa2l0dGVuLnlhdyk7XG4gICAgICBjb25zdCBmd2RaID0gTWF0aC5jb3Moa2l0dGVuLnlhdyk7XG4gICAgICBjYXJyeWluZ1Byb3AuYm9keS5zZXRUcmFuc2xhdGlvbihcbiAgICAgICAge1xuICAgICAgICAgIHg6IGtpdHRlbi5wb3NpdGlvbi54ICsgZndkWCAqIDAuNTIsXG4gICAgICAgICAgeToga2l0dGVuLnBvc2l0aW9uLnkgKyAwLjMyLFxuICAgICAgICAgIHo6IGtpdHRlbi5wb3NpdGlvbi56ICsgZndkWiAqIDAuNTIsXG4gICAgICAgIH0sXG4gICAgICAgIHRydWVcbiAgICAgICk7XG4gICAgICBjYXJyeWluZ1Byb3AuYm9keS5zZXRMaW52ZWwoeyB4OiBmd2RYICogMi4yLCB5OiAxLjUsIHo6IGZ3ZFogKiAyLjIgfSwgdHJ1ZSk7XG4gICAgICBjYXJyeWluZ1Byb3AgPSBudWxsO1xuICAgICAgYXVkaW8ucGxheSgnc3dhdCcsIDAuMSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgbGV0IGJlc3Q6IEludGVyYWN0aXZlUHJvcCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RCA9IDEuMjU7XG4gICAgZm9yIChjb25zdCBwIG9mIGhvdXNlLnByb3BzKSB7XG4gICAgICBpZiAocC5icm9rZW4gfHwgIXAuZHJhZ2dhYmxlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSBwLmJvZHkudHJhbnNsYXRpb24oKTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHQueCAtIGtpdHRlbi5wb3NpdGlvbi54LCB0LnkgLSAoa2l0dGVuLnBvc2l0aW9uLnkgKyAwLjIpLCB0LnogLSBraXR0ZW4ucG9zaXRpb24ueik7XG4gICAgICBpZiAoZCA8IGJlc3REKSB7XG4gICAgICAgIGJlc3REID0gZDtcbiAgICAgICAgYmVzdCA9IHA7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChiZXN0KSB7XG4gICAgICBjYXJyeWluZ1Byb3AgPSBiZXN0O1xuICAgICAgYmVzdC5ib2R5LnNldEJvZHlUeXBlKFJBUElFUi5SaWdpZEJvZHlUeXBlLktpbmVtYXRpY1Bvc2l0aW9uQmFzZWQsIHRydWUpO1xuICAgICAgYmVzdC5jb2xsaWRlci5zZXRFbmFibGVkKGZhbHNlKTtcbiAgICAgIGF1ZGlvLnBsYXlNZW93KCk7XG4gICAgICBpZiAoIWJlc3Qua25vY2tlZCkge1xuICAgICAgICBiZXN0Lmtub2NrZWQgPSB0cnVlO1xuICAgICAgICBwcm9wc0tub2NrZWQrKztcbiAgICAgICAgYXdhcmRDaGFvcyhiZXN0LnBvaW50cywga2l0dGVuLnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNCwgMCkpLCAnU05BVENIIScpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIGhhc0xpbmVPZlNpZ2h0KGZyb206IFRIUkVFLlZlY3RvcjMsIHRvOiBUSFJFRS5WZWN0b3IzKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKHRvLCBmcm9tKTtcbiAgICBjb25zdCBkaXN0ID0gZGlyLmxlbmd0aCgpO1xuICAgIGlmIChkaXN0IDwgMC4wNSkgcmV0dXJuIHRydWU7XG4gICAgZGlyLmRpdmlkZVNjYWxhcihkaXN0KTtcbiAgICByYXljYXN0ZXIuc2V0KGZyb20sIGRpcik7XG4gICAgcmF5Y2FzdGVyLmZhciA9IGRpc3QgLSAwLjE1O1xuICAgIGNvbnN0IGhpdHMgPSByYXljYXN0ZXIuaW50ZXJzZWN0T2JqZWN0cyhob3VzZS5sb3NNZXNoZXMsIGZhbHNlKTtcbiAgICByZXR1cm4gaGl0cy5sZW5ndGggPT09IDA7XG4gIH1cblxuICBmdW5jdGlvbiBnYXRoZXJJbnB1dCgpOiBLaXR0ZW5JbnB1dCB7XG4gICAgbGV0IG1vdmVYID0gMDtcbiAgICBsZXQgbW92ZVogPSAwO1xuICAgIGlmIChrZXlzLmhhcygnS2V5QScpIHx8IGtleXMuaGFzKCdBcnJvd0xlZnQnKSkgbW92ZVggLT0gMTtcbiAgICBpZiAoa2V5cy5oYXMoJ0tleUQnKSB8fCBrZXlzLmhhcygnQXJyb3dSaWdodCcpKSBtb3ZlWCArPSAxO1xuICAgIGlmIChrZXlzLmhhcygnS2V5VycpIHx8IGtleXMuaGFzKCdBcnJvd1VwJykpIG1vdmVaICs9IDE7XG4gICAgaWYgKGtleXMuaGFzKCdLZXlTJykgfHwga2V5cy5oYXMoJ0Fycm93RG93bicpKSBtb3ZlWiAtPSAxO1xuICAgIGxldCBzbmVha0hlbGQgPSBrZXlzLmhhcygnU2hpZnRMZWZ0JykgfHwga2V5cy5oYXMoJ1NoaWZ0UmlnaHQnKTtcblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgc3VwcG9ydCAobGVmdCBzdGljayArIGZhY2UgYnV0dG9ucyArIHJpZ2h0IHN0aWNrIGNhbWVyYSlcbiAgICBjb25zdCBncHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGZvciAoY29uc3QgZ3Agb2YgZ3BzKSB7XG4gICAgICBpZiAoIWdwKSBjb250aW51ZTtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzBdID8/IDApID4gMC4xOCkgbW92ZVggKz0gZ3AuYXhlc1swXTtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzFdID8/IDApID4gMC4xOCkgbW92ZVogLT0gZ3AuYXhlc1sxXTtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzJdID8/IDApID4gMC4xOCkgY2FtWWF3IC09IGdwLmF4ZXNbMl0gKiAwLjA0O1xuICAgICAgaWYgKE1hdGguYWJzKGdwLmF4ZXNbM10gPz8gMCkgPiAwLjE4KSB7XG4gICAgICAgIGNhbVBpdGNoID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGNhbVBpdGNoICsgZ3AuYXhlc1szXSAqIDAuMDMsIDAuMTQsIDEuMDUpO1xuICAgICAgfVxuICAgICAgaWYgKGdwLmJ1dHRvbnNbMF0/LnByZXNzZWQpIGp1bXBRdWV1ZWQgPSB0cnVlO1xuICAgICAgaWYgKGdwLmJ1dHRvbnNbMl0/LnByZXNzZWQgfHwgZ3AuYnV0dG9uc1s3XT8ucHJlc3NlZCkgc3dhdFF1ZXVlZCA9IHRydWU7XG4gICAgICBpZiAoZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCkgc25lYWtIZWxkID0gdHJ1ZTtcbiAgICAgIGlmIChncC5idXR0b25zWzNdPy5wcmVzc2VkKSBtZW93UXVldWVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCBpbnB1dDogS2l0dGVuSW5wdXQgPSB7XG4gICAgICBtb3ZlWDogVEhSRUUuTWF0aFV0aWxzLmNsYW1wKG1vdmVYLCAtMSwgMSksXG4gICAgICBtb3ZlWjogVEhSRUUuTWF0aFV0aWxzLmNsYW1wKG1vdmVaLCAtMSwgMSksXG4gICAgICBqdW1wUHJlc3NlZDoganVtcFF1ZXVlZCxcbiAgICAgIHNuZWFrSGVsZCxcbiAgICAgIHN3YXRQcmVzc2VkOiBzd2F0UXVldWVkLFxuICAgICAgbWVvd1ByZXNzZWQ6IG1lb3dRdWV1ZWQsXG4gICAgfTtcblxuICAgIGp1bXBRdWV1ZWQgPSBmYWxzZTtcbiAgICBzd2F0UXVldWVkID0gZmFsc2U7XG4gICAgbWVvd1F1ZXVlZCA9IGZhbHNlO1xuICAgIHJldHVybiBpbnB1dDtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBlbGFwc2VkU2ltVGltZSArPSBkdDtcblxuICAgIGlmIChjb21ib1RpbWVyID4gMCkge1xuICAgICAgY29tYm9UaW1lciAtPSBkdDtcbiAgICAgIGlmIChjb21ib1RpbWVyIDw9IDApIGNvbWJvID0gMTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHN0IG9mIGhvdXNlLnNjcmF0Y2hUYXJnZXRzKSB7XG4gICAgICBpZiAoc3QuY29vbGRvd24gPiAwKSBzdC5jb29sZG93biA9IE1hdGgubWF4KDAsIHN0LmNvb2xkb3duIC0gZHQpO1xuICAgIH1cblxuICAgIGNvbnN0IGlucHV0ID0gc2NyZWVuID09PSAncGxheWluZycgJiYgIXBhdXNlZFxuICAgICAgPyBnYXRoZXJJbnB1dCgpXG4gICAgICA6IHsgbW92ZVg6IDAsIG1vdmVaOiAwLCBqdW1wUHJlc3NlZDogZmFsc2UsIHNuZWFrSGVsZDogZmFsc2UsIHN3YXRQcmVzc2VkOiBmYWxzZSwgbWVvd1ByZXNzZWQ6IGZhbHNlIH07XG5cbiAgICBpZiAoZHJhZ1F1ZXVlZCAmJiBzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhcGF1c2VkKSB7XG4gICAgICBoYW5kbGVDYXJyeVRvZ2dsZSgpO1xuICAgIH1cbiAgICBkcmFnUXVldWVkID0gZmFsc2U7XG5cbiAgICBpZiAoaW5wdXQuc3dhdFByZXNzZWQpIHtcbiAgICAgIGhhbmRsZVN3YXQoKTtcbiAgICB9XG5cbiAgICBraXR0ZW4udXBkYXRlKGR0LCBjYW1ZYXcsIGlucHV0KTtcblxuICAgIC8vIEdlbnRsZSBhdXRvLWZvbGxvdyBjYW1lcmEgd2hlbiBrZXlib2FyZC1tb3Zpbmcgd2l0aG91dCBtb3VzZSBkcmFnXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFkcmFnZ2luZ01vdXNlICYmIChNYXRoLmFicyhpbnB1dC5tb3ZlWCkgPiAwLjEgfHwgTWF0aC5hYnMoaW5wdXQubW92ZVopID4gMC4xKSkge1xuICAgICAgLy8gU2xpZ2h0bHkgc3RlZXIgY2FtZXJhIHRvd2FyZCBraXR0ZW4ncyBtb3ZlbWVudCBoZWFkaW5nIG9ubHkgd2hlbiBzdHJhZmluZy90dXJuaW5nXG4gICAgICBjb25zdCB0YXJnZXRDYW1ZYXcgPSBraXR0ZW4ueWF3ICsgTWF0aC5QSTtcbiAgICAgIGxldCBkaWZmID0gdGFyZ2V0Q2FtWWF3IC0gY2FtWWF3O1xuICAgICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgICAgd2hpbGUgKGRpZmYgPCAtTWF0aC5QSSkgZGlmZiArPSBNYXRoLlBJICogMjtcbiAgICAgIGNhbVlhdyArPSBkaWZmICogTWF0aC5taW4oMSwgMC41NSAqIGR0KTtcbiAgICB9XG5cbiAgICAvLyBTdGVwIFJhcGllciBkeW5hbWljIHBoeXNpY3NcbiAgICB3b3JsZC5zdGVwKCk7XG5cbiAgICAvLyBVcGRhdGUgY2FycmllZCBwcm9wIG9yIHN5bmMgZHluYW1pYyBwcm9wIG1lc2hlcyAmIGRldGVjdCBzaGF0dGVyIGltcGFjdHNcbiAgICBmb3IgKGNvbnN0IHAgb2YgaG91c2UucHJvcHMpIHtcbiAgICAgIGlmIChwLmJyb2tlbikgY29udGludWU7XG4gICAgICBpZiAoY2FycnlpbmdQcm9wID09PSBwKSB7XG4gICAgICAgIGNvbnN0IHdvcmxkTW91dGggPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICAgICAgICBraXR0ZW4ubW91dGhBbmNob3IuZ2V0V29ybGRQb3NpdGlvbih3b3JsZE1vdXRoKTtcbiAgICAgICAgcC5ib2R5LnNldE5leHRLaW5lbWF0aWNUcmFuc2xhdGlvbih7IHg6IHdvcmxkTW91dGgueCwgeTogd29ybGRNb3V0aC55LCB6OiB3b3JsZE1vdXRoLnogfSk7XG4gICAgICAgIHAubWVzaC5wb3NpdGlvbi5jb3B5KHdvcmxkTW91dGgpO1xuICAgICAgICBwLm1lc2gucm90YXRpb24ueSA9IGtpdHRlbi55YXc7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0ID0gcC5ib2R5LnRyYW5zbGF0aW9uKCk7XG4gICAgICBjb25zdCBxID0gcC5ib2R5LnJvdGF0aW9uKCk7XG4gICAgICBwLm1lc2gucG9zaXRpb24uc2V0KHQueCwgdC55LCB0LnopO1xuICAgICAgcC5tZXNoLnF1YXRlcm5pb24uc2V0KHEueCwgcS55LCBxLnosIHEudyk7XG5cbiAgICAgIGlmIChwLnNldHRsZVRpbWVyID4gMCkge1xuICAgICAgICBwLnNldHRsZVRpbWVyIC09IGR0O1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbHYgPSBwLmJvZHkubGludmVsKCk7XG4gICAgICBjb25zdCBzcGVlZCA9IE1hdGguaHlwb3QobHYueCwgbHYueSwgbHYueik7XG4gICAgICBjb25zdCBmZWxsT2ZmID0gcC5zcGF3blBvcy55IC0gdC55ID4gMC4zODtcblxuICAgICAgaWYgKHAuZnJhZ2lsZSAmJiAoZmVsbE9mZiAmJiB0LnkgPCAwLjM1ICYmIHNwZWVkIDwgMy41IHx8IChwLmtub2NrZWQgJiYgc3BlZWQgPiAyLjggJiYgdC55IDwgMC4zMikpKSB7XG4gICAgICAgIHAuYnJva2VuID0gdHJ1ZTtcbiAgICAgICAgcC5tZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgcC5jb2xsaWRlci5zZXRFbmFibGVkKGZhbHNlKTtcbiAgICAgICAgcC5ib2R5LnNldEVuYWJsZWQoZmFsc2UpO1xuICAgICAgICBwcm9wc0Jyb2tlbisrO1xuICAgICAgICBjb25zdCBwb3MgPSBuZXcgVEhSRUUuVmVjdG9yMyh0LngsIHQueSArIDAuMSwgdC56KTtcbiAgICAgICAgcGFydGljbGVzLnNwYXduU2hhdHRlcihwb3MsIHAuc2hhcmRDb2xvcik7XG4gICAgICAgIGNvbnN0IGlzQ29va2llUHJvcCA9IHAua2luZCA9PT0gJ2Nvb2tpZV9qYXInIHx8IHAua2luZCA9PT0gJ2Nvb2tpZV9wbGF0ZSc7XG4gICAgICAgIGlmIChpc0Nvb2tpZVByb3ApIHtcbiAgICAgICAgICBwYXJ0aWNsZXMuc3Bhd25CdXJzdChwb3MsIDEwLCAweGM4N2QzYiwge1xuICAgICAgICAgICAgc3BlZWQ6IDMuMyxcbiAgICAgICAgICAgIHVwQm9vc3Q6IDIuOSxcbiAgICAgICAgICAgIGdyYXZpdHk6IDEzLjUsXG4gICAgICAgICAgICBzY2FsZTogMC44NSxcbiAgICAgICAgICAgIGxpZmU6IDAuNzIsXG4gICAgICAgICAgICBzaGFwZTogJ2NoaXAnLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NlcmFtaWNfc2hhdHRlcicsIDAuMSwgODApO1xuICAgICAgICBhd2FyZENoYW9zKHAucG9pbnRzLCBwb3MsIGlzQ29va2llUHJvcCA/ICdDUlVOQ0ghJyA6ICdTSEFUVEVSIScpO1xuICAgICAgICBodW1hbnMubm90aWZ5Tm9pc2UocG9zKTtcbiAgICAgIH0gZWxzZSBpZiAoIXAua25vY2tlZCAmJiAoZmVsbE9mZiB8fCBwLnNwYXduUG9zLmRpc3RhbmNlVG8ocC5tZXNoLnBvc2l0aW9uKSA+IDAuNDUpKSB7XG4gICAgICAgIHAua25vY2tlZCA9IHRydWU7XG4gICAgICAgIHByb3BzS25vY2tlZCsrO1xuICAgICAgICBhdWRpby5wbGF5KCd3b29kX2NsYXR0ZXInLCAwLjEsIDgwKTtcbiAgICAgICAgYXdhcmRDaGFvcyhwLnBvaW50cywgcC5tZXNoLnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuMjUsIDApKSwgJ1RPUFBMRUQhJyk7XG4gICAgICAgIGh1bWFucy5ub3RpZnlOb2lzZShwLm1lc2gucG9zaXRpb24pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIFNlY3JldCBTcG90cyBkaXNjb3ZlcnlcbiAgICBmb3IgKGNvbnN0IHNwb3Qgb2YgaG91c2Uuc2VjcmV0U3BvdHMpIHtcbiAgICAgIGlmICghc3BvdC5mb3VuZCAmJiBraXR0ZW4ucG9zaXRpb24uZGlzdGFuY2VUbyhzcG90LnBvc2l0aW9uKSA8PSBzcG90LnJhZGl1cykge1xuICAgICAgICBzcG90LmZvdW5kID0gdHJ1ZTtcbiAgICAgICAga2l0dGVuLnRyaWdnZXJIYXBweVB1cnIoKTtcbiAgICAgICAgcGFydGljbGVzLnNwYXduU2VjcmV0U3BhcmtsZXMoc3BvdC5wb3NpdGlvbik7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3NlY3JldF9mb3VuZCcsIDAuMDIpO1xuICAgICAgICBhd2FyZENoYW9zKHNwb3QucG9pbnRzLCBzcG90LnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNSwgMCkpLCAnU0VDUkVUIScpO1xuICAgICAgICB1aS5zaG93VG9hc3QoYFNlY3JldCBTcG90IEZvdW5kOiAke3Nwb3QubmFtZX0hICgrJHtzcG90LnBvaW50c30pYCwgMy40KTtcbiAgICAgICAgdWkudXBkYXRlU2VjcmV0Q2hlY2tsaXN0KGhvdXNlLnNlY3JldFNwb3RzKTtcbiAgICAgICAgdm9pZCBwZXJzaXN0Tm93KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEh1bWFucyBBSVxuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHNwYXduR3JhY2VUaW1lciA+IDApIHNwYXduR3JhY2VUaW1lciA9IE1hdGgubWF4KDAsIHNwYXduR3JhY2VUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IGhpZGRlbiA9IGtpdHRlbi5pc0hpZGRlblVuZGVyRnVybml0dXJlKGhvdXNlLmNsaW1iYWJsZUJveGVzKTtcbiAgICAgIGNvbnN0IG9uUmVzdHJpY3RlZCA9IGtpdHRlbi5pc09uUmVzdHJpY3RlZFN1cmZhY2UoaG91c2UuY2xpbWJhYmxlQm94ZXMpO1xuICAgICAgY29uc3QgaW5TYWZlWm9uZSA9IHNwYXduR3JhY2VUaW1lciA+IDAgfHwga2l0dGVuLnBvc2l0aW9uLmRpc3RhbmNlVG8oc3Bhd25Qb3MpIDwgMS4zNTtcbiAgICAgIGNvbnN0IHsgY2F1Z2h0LCBlc2NhcGVkIH0gPSBodW1hbnMudXBkYXRlKFxuICAgICAgICBkdCxcbiAgICAgICAga2l0dGVuLnBvc2l0aW9uLFxuICAgICAgICBoaWRkZW4sXG4gICAgICAgIGtpdHRlbi5zbmVha2luZyxcbiAgICAgICAgb25SZXN0cmljdGVkLFxuICAgICAgICBpblNhZmVab25lLFxuICAgICAgICBoYXNMaW5lT2ZTaWdodFxuICAgICAgKTtcblxuICAgICAgaWYgKGVzY2FwZWQpIHtcbiAgICAgICAgYXdhcmRDaGFvcyg0MCwga2l0dGVuLnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuNSwgMCkpLCAnU05FQUtZIEVTQ0FQRSEnKTtcbiAgICAgICAgdWkuc2hvd1RvYXN0KCdTbGlwcGVkIGF3YXkgdW5zZWVuISArNDAnLCAyLjApO1xuICAgICAgfVxuXG4gICAgICBpZiAoY2F1Z2h0KSB7XG4gICAgICAgIHRpbWVzU2hvb2VkKys7XG4gICAgICAgIGNvbWJvID0gMTtcbiAgICAgICAgY29tYm9UaW1lciA9IDA7XG4gICAgICAgIHNwYXduR3JhY2VUaW1lciA9IDIuNTtcbiAgICAgICAgaWYgKGNhcnJ5aW5nUHJvcCkgaGFuZGxlQ2FycnlUb2dnbGUoKTtcbiAgICAgICAga2l0dGVuLnRlbGVwb3J0KHNwYXduUG9zLCAtMC41NSk7XG4gICAgICAgIGh1bWFucy5yZXNldCgpO1xuICAgICAgICBhdWRpby5wbGF5KCdjYXVnaHQnLCAwLjA2KTtcbiAgICAgICAgdWkuc2hvd1RvYXN0KCdTaG9vZWQgYmFjayB0byB0aGUgY296eSBiYXNrZXQhIFNuZWFrIHdpdGggU2hpZnQhJywgMi44KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBwYXJ0aWNsZXMudXBkYXRlKGR0KTtcbiAgICBob3VzZS51cGRhdGVWaXN1YWxzKGVsYXBzZWRTaW1UaW1lKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHVwZGF0ZUNhbWVyYShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIGNpbmVtYXRpYyBzaG93Y2FzZSBmcmFtaW5nIHRoZSBraXR0ZW4gaW4gdGhlIGJhc2tldCBhbmQgY296eSBsaXZpbmcgcm9vbVxuICAgICAgY29uc3Qgc3dheSA9IE1hdGguc2luKHBlcmZvcm1hbmNlLm5vdygpICogMC4wMDAzNSkgKiAwLjM1O1xuICAgICAgY2FtVGFyZ2V0LnNldCgtNS4yLCAwLjU4LCAxLjQpO1xuICAgICAgY2FtZXJhLnBvc2l0aW9uLnNldCgtMS4zICsgc3dheSwgMS42NSwgLTMuNik7XG4gICAgICBjYW1lcmEubG9va0F0KGNhbVRhcmdldCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY2FtVGFyZ2V0LnNldChcbiAgICAgIGtpdHRlbi5wb3NpdGlvbi54LFxuICAgICAga2l0dGVuLnBvc2l0aW9uLnkgKyAoa2l0dGVuLnNuZWFraW5nID8gMC4zNiA6IDAuNDgpLFxuICAgICAga2l0dGVuLnBvc2l0aW9uLnpcbiAgICApO1xuXG4gICAgY29uc3QgaG9yaXpEaXN0ID0gTWF0aC5jb3MoY2FtUGl0Y2gpICogY2FtRGlzdDtcbiAgICBjb25zdCB2ZXJ0RGlzdCA9IE1hdGguc2luKGNhbVBpdGNoKSAqIGNhbURpc3Q7XG4gICAgY2FtRGVzaXJlZC5zZXQoXG4gICAgICBjYW1UYXJnZXQueCArIE1hdGguc2luKGNhbVlhdykgKiBob3JpekRpc3QsXG4gICAgICBNYXRoLm1heCgwLjI4LCBjYW1UYXJnZXQueSArIHZlcnREaXN0KSxcbiAgICAgIGNhbVRhcmdldC56ICsgTWF0aC5jb3MoY2FtWWF3KSAqIGhvcml6RGlzdFxuICAgICk7XG5cbiAgICAvLyBQdWxsIGNhbWVyYSBmb3J3YXJkIGlmIGEgd2FsbC90YWxsIGNhYmluZXQgbGllcyBiZXR3ZWVuIGtpdHRlbiBhbmQgY2FtZXJhXG4gICAgY29uc3QgY2FtRGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKGNhbURlc2lyZWQsIGNhbVRhcmdldCk7XG4gICAgY29uc3QgdG90YWxMZW4gPSBjYW1EaXIubGVuZ3RoKCk7XG4gICAgaWYgKHRvdGFsTGVuID4gMC4xKSB7XG4gICAgICBjYW1EaXIuZGl2aWRlU2NhbGFyKHRvdGFsTGVuKTtcbiAgICAgIHJheWNhc3Rlci5zZXQoY2FtVGFyZ2V0LCBjYW1EaXIpO1xuICAgICAgcmF5Y2FzdGVyLmZhciA9IHRvdGFsTGVuO1xuICAgICAgY29uc3QgaGl0cyA9IHJheWNhc3Rlci5pbnRlcnNlY3RPYmplY3RzKGhvdXNlLmNhbWVyYU9ic3RhY2xlcywgZmFsc2UpO1xuICAgICAgaWYgKGhpdHMubGVuZ3RoID4gMCAmJiBoaXRzWzBdLmRpc3RhbmNlIDwgdG90YWxMZW4pIHtcbiAgICAgICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAuODUsIGhpdHNbMF0uZGlzdGFuY2UgLSAwLjI1KTtcbiAgICAgICAgY2FtRGVzaXJlZC5jb3B5KGNhbVRhcmdldCkuYWRkU2NhbGVkVmVjdG9yKGNhbURpciwgY2xhbXBlZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY2FtZXJhLnBvc2l0aW9uLmxlcnAoY2FtRGVzaXJlZCwgTWF0aC5taW4oMSwgMTQgKiBkdCkpO1xuICAgIGNhbWVyYS5sb29rQXQoY2FtVGFyZ2V0KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHJlc2V0SG91c2UoKTogdm9pZCB7XG4gICAgaWYgKGNhcnJ5aW5nUHJvcCkgaGFuZGxlQ2FycnlUb2dnbGUoKTtcbiAgICBob3VzZS5yZXNldEFsbFByb3BzKCk7XG4gICAgaHVtYW5zLnJlc2V0KCk7XG4gICAgcGFydGljbGVzLmNsZWFyKCk7XG4gICAga2l0dGVuLnRlbGVwb3J0KHNwYXduUG9zLCAtMC41NSk7XG4gICAgc2NvcmUgPSAwO1xuICAgIGNvbWJvID0gMTtcbiAgICBjb21ib1RpbWVyID0gMDtcbiAgICBwcm9wc0Jyb2tlbiA9IDA7XG4gICAgcHJvcHNLbm9ja2VkID0gMDtcbiAgICB0aW1lc1Nob29lZCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIGhvdXNlLnNlY3JldFNwb3RzKSBzLmZvdW5kID0gZmFsc2U7XG4gICAgdWkudXBkYXRlU2VjcmV0Q2hlY2tsaXN0KGhvdXNlLnNlY3JldFNwb3RzKTtcbiAgICB1aS5zaG93VG9hc3QoJ0hvdXNlIHRpZGllZCB1cCEgUmVhZHkgZm9yIGZyZXNoIGNoYW9zIScpO1xuICB9XG5cbiAgZnVuY3Rpb24gZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBzY29yZSxcbiAgICAgIGJlc3RTY29yZSxcbiAgICAgIGNvbWJvLFxuICAgICAgY29tYm9UaW1lcjogTnVtYmVyKGNvbWJvVGltZXIudG9GaXhlZCgyKSksXG4gICAgICBsaXZlczogOSxcbiAgICAgIHRpbWVzU2hvb2VkLFxuICAgICAgc2VjcmV0c0ZvdW5kOiBob3VzZS5zZWNyZXRTcG90cy5maWx0ZXIoKHMpID0+IHMuZm91bmQpLmxlbmd0aCxcbiAgICAgIHRvdGFsU2VjcmV0czogaG91c2Uuc2VjcmV0U3BvdHMubGVuZ3RoLFxuICAgICAgcHJvcHNCcm9rZW4sXG4gICAgICBwcm9wc0tub2NrZWQsXG4gICAgICBzbmVha2luZzoga2l0dGVuLnNuZWFraW5nLFxuICAgICAgaGlkZGVuOiBraXR0ZW4uaXNIaWRkZW5VbmRlckZ1cm5pdHVyZShob3VzZS5jbGltYmFibGVCb3hlcyksXG4gICAgICBjYXJyeWluZzogY2FycnlpbmdQcm9wID8gY2FycnlpbmdQcm9wLmtpbmQgOiBudWxsLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE51bWJlcihraXR0ZW4ucG9zaXRpb24ueC50b0ZpeGVkKDIpKSxcbiAgICAgICAgeTogTnVtYmVyKGtpdHRlbi5wb3NpdGlvbi55LnRvRml4ZWQoMikpLFxuICAgICAgICB6OiBOdW1iZXIoa2l0dGVuLnBvc2l0aW9uLnoudG9GaXhlZCgyKSksXG4gICAgICAgIHlhdzogTnVtYmVyKGtpdHRlbi55YXcudG9GaXhlZCgyKSksXG4gICAgICAgIGdyb3VuZGVkOiBraXR0ZW4uZ3JvdW5kZWQsXG4gICAgICAgIG9uUmVzdHJpY3RlZDoga2l0dGVuLmlzT25SZXN0cmljdGVkU3VyZmFjZShob3VzZS5jbGltYmFibGVCb3hlcyksXG4gICAgICB9LFxuICAgICAgaHVtYW5zOiBodW1hbnMuZ2V0SW5mbygpLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBnYW1lSGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBnZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgICB9XG4gICAgICB1cGRhdGVDYW1lcmEoMSAvIDYwKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgcmVzZXRIb3VzZSxcbiAgICB0ZWxlcG9ydFRvU2VjcmV0KGluZGV4OiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHNwb3QgPSBob3VzZS5zZWNyZXRTcG90c1tpbmRleF07XG4gICAgICBpZiAoIXNwb3QpIHJldHVybjtcbiAgICAgIGtpdHRlbi50ZWxlcG9ydChzcG90LnBvc2l0aW9uLmNsb25lKCkuYWRkKG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuMSwgMCkpKTtcbiAgICAgIHN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyU3dhdCgpIHtcbiAgICAgIHN3YXRRdWV1ZWQgPSB0cnVlO1xuICAgIH0sXG4gIH07XG4gIHdpbmRvdy5nYW1lID0gZ2FtZUhhbmRsZTtcblxuICAvLyBNYWluIHJlbmRlciAmIGZpeGVkLXRpbWVzdGVwIHNpbXVsYXRpb24gbG9vcCB1c2luZyBUSFJFRS5UaW1lclxuICBjb25zdCB0aW1lciA9IG5ldyBUSFJFRS5UaW1lcigpO1xuICBsZXQgYWNjdW11bGF0b3IgPSAwO1xuICBjb25zdCBmaXhlZER0ID0gMSAvIDYwO1xuXG4gIGZ1bmN0aW9uIGZyYW1lKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbiAgICB0aW1lci51cGRhdGUobm93KTtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIHRpbWVyLmdldERlbHRhKCkpO1xuXG4gICAgaWYgKCFwYXVzZWQpIHtcbiAgICAgIGFjY3VtdWxhdG9yICs9IGR0O1xuICAgICAgd2hpbGUgKGFjY3VtdWxhdG9yID49IGZpeGVkRHQpIHtcbiAgICAgICAgc3RlcFNpbXVsYXRpb24oZml4ZWREdCk7XG4gICAgICAgIGFjY3VtdWxhdG9yIC09IGZpeGVkRHQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdXBkYXRlQ2FtZXJhKGR0KTtcbiAgICB1aS51cGRhdGUoZHQsIGdldFNuYXBzaG90KCksIGNhbWVyYSwgcm9vdEVsLmNsaWVudFdpZHRoLCByb290RWwuY2xpZW50SGVpZ2h0KTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2NlbmUsIGNhbWVyYSk7XG4gIH1cblxuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoZnJhbWUpO1xufVxuXG5ib290c3RyYXAoKS5jYXRjaCgoZXJyKSA9PiB7XG4gIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBpbml0aWFsaXplIFBhd3MgYW5kIENsdXR0ZXI6JywgZXJyKTtcbn0pO1xuIiwgImltcG9ydCB7IEhvd2wsIEhvd2xlciB9IGZyb20gJ2hvd2xlcic7XG5cbmV4cG9ydCB0eXBlIFNmeE5hbWUgPVxuICB8ICdtZW93XzEnXG4gIHwgJ21lb3dfMidcbiAgfCAncHVycidcbiAgfCAnc3dhdCdcbiAgfCAnanVtcCdcbiAgfCAnbGFuZCdcbiAgfCAnY2VyYW1pY19zaGF0dGVyJ1xuICB8ICd3b29kX2NsYXR0ZXInXG4gIHwgJ3NjcmF0Y2gnXG4gIHwgJ3NlY3JldF9mb3VuZCdcbiAgfCAnaHVtYW5fYWxlcnQnXG4gIHwgJ2NhdWdodCdcbiAgfCAndWlfY2xpY2snO1xuXG5jb25zdCBTRlhfRklMRVM6IFJlY29yZDxTZnhOYW1lLCB7IHNyYzogc3RyaW5nOyB2b2w6IG51bWJlciB9PiA9IHtcbiAgbWVvd18xOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9tZW93XzEud2F2Jywgdm9sOiAwLjU1IH0sXG4gIG1lb3dfMjogeyBzcmM6ICdhc3NldHMvYXVkaW8vbWVvd18yLndhdicsIHZvbDogMC41MiB9LFxuICBwdXJyOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9wdXJyLndhdicsIHZvbDogMC40NSB9LFxuICBzd2F0OiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9zd2F0LndhdicsIHZvbDogMC40OCB9LFxuICBqdW1wOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9qdW1wLndhdicsIHZvbDogMC40MCB9LFxuICBsYW5kOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9sYW5kLndhdicsIHZvbDogMC4zNSB9LFxuICBjZXJhbWljX3NoYXR0ZXI6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL2NlcmFtaWNfc2hhdHRlci53YXYnLCB2b2w6IDAuNjIgfSxcbiAgd29vZF9jbGF0dGVyOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby93b29kX2NsYXR0ZXIud2F2Jywgdm9sOiAwLjQ1IH0sXG4gIHNjcmF0Y2g6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NjcmF0Y2gud2F2Jywgdm9sOiAwLjUyIH0sXG4gIHNlY3JldF9mb3VuZDogeyBzcmM6ICdhc3NldHMvYXVkaW8vc2VjcmV0X2ZvdW5kLndhdicsIHZvbDogMC42NSB9LFxuICBodW1hbl9hbGVydDogeyBzcmM6ICdhc3NldHMvYXVkaW8vaHVtYW5fYWxlcnQud2F2Jywgdm9sOiAwLjU4IH0sXG4gIGNhdWdodDogeyBzcmM6ICdhc3NldHMvYXVkaW8vY2F1Z2h0LndhdicsIHZvbDogMC41NSB9LFxuICB1aV9jbGljazogeyBzcmM6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2Jywgdm9sOiAwLjQ1IH0sXG59O1xuXG5leHBvcnQgY2xhc3MgQXVkaW9NYW5hZ2VyIHtcbiAgcHJpdmF0ZSBiZ206IEhvd2wgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZnggPSBuZXcgTWFwPFNmeE5hbWUsIEhvd2w+KCk7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtdXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RQbGF5ZWQgPSBuZXcgTWFwPFNmeE5hbWUsIG51bWJlcj4oKTtcblxuICBjb25zdHJ1Y3Rvcihpbml0aWFsTXV0ZWQgPSBmYWxzZSkge1xuICAgIHRoaXMubXV0ZWQgPSBpbml0aWFsTXV0ZWQ7XG4gICAgSG93bGVyLm11dGUodGhpcy5tdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgaW5pdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iZ20pIHJldHVybjtcbiAgICB0aGlzLmJnbSA9IG5ldyBIb3dsKHtcbiAgICAgIHNyYzogWydhc3NldHMvYXVkaW8vYmdtX2NvenlfbWlzY2hpZWYubXAzJ10sXG4gICAgICBsb29wOiB0cnVlLFxuICAgICAgdm9sdW1lOiAwLjI4LFxuICAgICAgcHJlbG9hZDogdHJ1ZSxcbiAgICB9KTtcblxuICAgIChPYmplY3Qua2V5cyhTRlhfRklMRVMpIGFzIFNmeE5hbWVbXSkuZm9yRWFjaCgoa2V5KSA9PiB7XG4gICAgICBjb25zdCBjZmcgPSBTRlhfRklMRVNba2V5XTtcbiAgICAgIHRoaXMuc2Z4LnNldChcbiAgICAgICAga2V5LFxuICAgICAgICBuZXcgSG93bCh7XG4gICAgICAgICAgc3JjOiBbY2ZnLnNyY10sXG4gICAgICAgICAgdm9sdW1lOiBjZmcudm9sLFxuICAgICAgICAgIHByZWxvYWQ6IHRydWUsXG4gICAgICAgIH0pXG4gICAgICApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuaW5pdCgpO1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICBpZiAoSG93bGVyLmN0eCAmJiBIb3dsZXIuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICB2b2lkIEhvd2xlci5jdHgucmVzdW1lKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLmJnbSAmJiAhdGhpcy5iZ20ucGxheWluZygpICYmICF0aGlzLm11dGVkKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZWQgPSBtdXRlO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIGlmICghdGhpcy5tdXRlZCAmJiB0aGlzLnVubG9ja2VkICYmIHRoaXMuYmdtICYmICF0aGlzLmJnbS5wbGF5aW5nKCkpIHtcbiAgICAgIHRoaXMuYmdtLnBsYXkoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnNldE11dGVkKCF0aGlzLm11dGVkKTtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5KG5hbWU6IFNmeE5hbWUsIHJhdGVKaXR0ZXIgPSAwLjA4LCBtaW5Db29sZG93bk1zID0gNDUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCB8fCAhdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLmxhc3RQbGF5ZWQuZ2V0KG5hbWUpID8/IDA7XG4gICAgaWYgKG5vdyAtIHByZXYgPCBtaW5Db29sZG93bk1zKSByZXR1cm47XG4gICAgdGhpcy5sYXN0UGxheWVkLnNldChuYW1lLCBub3cpO1xuXG4gICAgY29uc3Qgc291bmQgPSB0aGlzLnNmeC5nZXQobmFtZSk7XG4gICAgaWYgKCFzb3VuZCkgcmV0dXJuO1xuICAgIGNvbnN0IGlkID0gc291bmQucGxheSgpO1xuICAgIGlmIChyYXRlSml0dGVyID4gMCkge1xuICAgICAgc291bmQucmF0ZSgxICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiByYXRlSml0dGVyLCBpZCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlNZW93KCk6IHZvaWQge1xuICAgIHRoaXMucGxheShNYXRoLnJhbmRvbSgpIDwgMC41ID8gJ21lb3dfMScgOiAnbWVvd18yJywgMC4xLCAyNjApO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IFJBUElFUiBmcm9tICdAZGltZm9yZ2UvcmFwaWVyM2QtY29tcGF0JztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB0eXBlIHtcbiAgQ2xpbWJhYmxlQm94LFxuICBJbnRlcmFjdGl2ZVByb3AsXG4gIFByb3BLaW5kLFxuICBTY3JhdGNoVGFyZ2V0LFxuICBTZWNyZXRTcG90RGVmLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIExvYWRlZFRleHR1cmVzIHtcbiAgd29vZEZsb29yOiBUSFJFRS5UZXh0dXJlO1xuICBraXRjaGVuVGlsZTogVEhSRUUuVGV4dHVyZTtcbiAgcGxhc3RlcldhbGw6IFRIUkVFLlRleHR1cmU7XG4gIGNvenlSdWc6IFRIUkVFLlRleHR1cmU7XG4gIGZhYnJpY1NvZmE6IFRIUkVFLlRleHR1cmU7XG59XG5cbmV4cG9ydCBjbGFzcyBIb3VzZVdvcmxkIHtcbiAgcHVibGljIGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyBwcm9wczogSW50ZXJhY3RpdmVQcm9wW10gPSBbXTtcbiAgcHVibGljIHNjcmF0Y2hUYXJnZXRzOiBTY3JhdGNoVGFyZ2V0W10gPSBbXTtcbiAgcHVibGljIHNlY3JldFNwb3RzOiBTZWNyZXRTcG90RGVmW10gPSBbXTtcbiAgcHVibGljIGNsaW1iYWJsZUJveGVzOiBDbGltYmFibGVCb3hbXSA9IFtdO1xuICBwdWJsaWMgbG9zTWVzaGVzOiBUSFJFRS5PYmplY3QzRFtdID0gW107XG4gIHB1YmxpYyBjYW1lcmFPYnN0YWNsZXM6IFRIUkVFLk9iamVjdDNEW10gPSBbXTtcblxuICBwcml2YXRlIHRleHR1cmVzITogTG9hZGVkVGV4dHVyZXM7XG4gIHByaXZhdGUgbW9kZWxUZW1wbGF0ZXMgPSBuZXcgTWFwPHN0cmluZywgVEhSRUUuT2JqZWN0M0Q+KCk7XG4gIHByaXZhdGUgc3VuYmVhbU1lc2hlczogVEhSRUUuTWVzaFtdID0gW107XG5cbiAgY29uc3RydWN0b3IocHJpdmF0ZSBzY2VuZTogVEhSRUUuU2NlbmUsIHByaXZhdGUgd29ybGQ6IFJBUElFUi5Xb3JsZCkge1xuICAgIHRoaXMuZ3JvdXAubmFtZSA9ICdIb3VzZVdvcmxkJztcbiAgICBzY2VuZS5hZGQodGhpcy5ncm91cCk7XG4gIH1cblxuICBwdWJsaWMgaW5pdFRleHR1cmVzKCk6IHZvaWQge1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgY29uc3QgbG9hZFRleCA9ICh1cmw6IHN0cmluZywgcmVwZWF0WCA9IDEsIHJlcGVhdFkgPSAxKTogVEhSRUUuVGV4dHVyZSA9PiB7XG4gICAgICBjb25zdCB0ID0gdGV4TG9hZGVyLmxvYWQodXJsKTtcbiAgICAgIHQuY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgICAgdC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgdC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgdC5yZXBlYXQuc2V0KHJlcGVhdFgsIHJlcGVhdFkpO1xuICAgICAgdC5hbmlzb3Ryb3B5ID0gNDtcbiAgICAgIHJldHVybiB0O1xuICAgIH07XG5cbiAgICBjb25zdCBjb3p5UnVnID0gbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2NvenlfcnVnLnBuZycsIDEsIDEpO1xuICAgIGNvenlSdWcud3JhcFMgPSBUSFJFRS5DbGFtcFRvRWRnZVdyYXBwaW5nO1xuICAgIGNvenlSdWcud3JhcFQgPSBUSFJFRS5DbGFtcFRvRWRnZVdyYXBwaW5nO1xuXG4gICAgdGhpcy50ZXh0dXJlcyA9IHtcbiAgICAgIHdvb2RGbG9vcjogbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3dvb2RfZmxvb3IucG5nJywgNSwgNiksXG4gICAgICBraXRjaGVuVGlsZTogbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2tpdGNoZW5fdGlsZS5wbmcnLCA0LCA0KSxcbiAgICAgIHBsYXN0ZXJXYWxsOiBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvcGxhc3Rlcl93YWxsLnBuZycsIDQsIDIpLFxuICAgICAgY296eVJ1ZyxcbiAgICAgIGZhYnJpY1NvZmE6IGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9mYWJyaWNfc29mYS5wbmcnLCAzLCAzKSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWRNb2RlbHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgZ2x0ZkxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gICAgY29uc3QgbW9kZWxOYW1lcyA9IFtcbiAgICAgICdzb2ZhJyxcbiAgICAgICd2YXNlJyxcbiAgICAgICd0cmVhdF9qYXInLFxuICAgICAgJ3BsYW50X3BvdCcsXG4gICAgICAnbXVnJyxcbiAgICAgICdjb29raWVfamFyJyxcbiAgICAgICd0ZWFwb3QnLFxuICAgICAgJ2Nvb2tpZV9wbGF0ZScsXG4gICAgICAnY2F0X2ZpZ3VyaW5lJyxcbiAgICBdIGFzIGNvbnN0O1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgbW9kZWxOYW1lcy5tYXAoYXN5bmMgKG5hbWUpID0+IHtcbiAgICAgICAgY29uc3QgZ2x0ZiA9IGF3YWl0IGdsdGZMb2FkZXIubG9hZEFzeW5jKGBhc3NldHMvbW9kZWxzLyR7bmFtZX0uZ2xiYCk7XG4gICAgICAgIGNvbnN0IHJvb3QgPSBnbHRmLnNjZW5lO1xuICAgICAgICBjb25zdCBib3ggPSBuZXcgVEhSRUUuQm94MygpLnNldEZyb21PYmplY3Qocm9vdCk7XG4gICAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoYm94Lm1pbi55KSkge1xuICAgICAgICAgIHJvb3QucG9zaXRpb24ueSAtPSBib3gubWluLnk7XG4gICAgICAgIH1cbiAgICAgICAgcm9vdC50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICAgICAgaWYgKChvYmogYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgICAgICBvYmouY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5tb2RlbFRlbXBsYXRlcy5zZXQobmFtZSwgcm9vdCk7XG4gICAgICB9KVxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgYnVpbGRTdGF0aWMoKTogdm9pZCB7XG4gICAgdGhpcy5idWlsZEFyY2hpdGVjdHVyZSgpO1xuICAgIHRoaXMuYnVpbGRMaXZpbmdSb29tKCk7XG4gICAgdGhpcy5idWlsZEtpdGNoZW5BbmREaW5pbmcoKTtcbiAgICB0aGlzLmJ1aWxkSGFsbHdheUFuZFN0dWR5KCk7XG4gICAgdGhpcy5idWlsZFNlY3JldFNwb3RzKCk7XG4gIH1cblxuICBwdWJsaWMgYXR0YWNoU29mYUFuZFNwYXduUHJvcHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc29mYVRwbCA9IHRoaXMubW9kZWxUZW1wbGF0ZXMuZ2V0KCdzb2ZhJyk7XG4gICAgaWYgKHNvZmFUcGwpIHtcbiAgICAgIGNvbnN0IHNvZmEgPSBzb2ZhVHBsLmNsb25lKCk7XG4gICAgICBzb2ZhLnBvc2l0aW9uLnNldCgtNi4wLCAwLCA1LjIpO1xuICAgICAgc29mYS5yb3RhdGlvbi55ID0gTWF0aC5QSTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHNvZmEpO1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLnNjcmF0Y2hUYXJnZXRzLmZpbmQoKHMpID0+IHMuaWQgPT09ICdzY3JhdGNoX3NvZmEnKTtcbiAgICAgIGlmIChzdCkgc3QubWVzaCA9IHNvZmE7XG4gICAgfVxuICAgIHRoaXMuc3Bhd25Qcm9wcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRTdGF0aWNCb3goXG4gICAgbmFtZTogc3RyaW5nLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBjejogbnVtYmVyLFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3k6IG51bWJlcixcbiAgICBzejogbnVtYmVyLFxuICAgIG1hdDogVEhSRUUuTWF0ZXJpYWwsXG4gICAgb3B0cz86IHtcbiAgICAgIGNsaW1iYWJsZT86IGJvb2xlYW47XG4gICAgICByZXN0cmljdGVkPzogYm9vbGVhbjtcbiAgICAgIGhpZGVDbGVhcmFuY2VZPzogbnVtYmVyO1xuICAgICAgbG9zQmxvY2s/OiBib29sZWFuO1xuICAgICAgY2FtQmxvY2s/OiBib29sZWFuO1xuICAgICAgY2FzdFNoYWRvdz86IGJvb2xlYW47XG4gICAgfVxuICApOiBUSFJFRS5NZXNoIHtcbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoc3gsIHN5LCBzeik7XG4gICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgbWF0KTtcbiAgICBtZXNoLm5hbWUgPSBuYW1lO1xuICAgIG1lc2gucG9zaXRpb24uc2V0KGN4LCBjeSwgY3opO1xuICAgIG1lc2guY2FzdFNoYWRvdyA9IG9wdHM/LmNhc3RTaGFkb3cgPz8gdHJ1ZTtcbiAgICBtZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKG1lc2gpO1xuXG4gICAgY29uc3QgcmIgPSB0aGlzLndvcmxkLmNyZWF0ZVJpZ2lkQm9keShSQVBJRVIuUmlnaWRCb2R5RGVzYy5maXhlZCgpLnNldFRyYW5zbGF0aW9uKGN4LCBjeSwgY3opKTtcbiAgICBjb25zdCBjb2wgPSBSQVBJRVIuQ29sbGlkZXJEZXNjLmN1Ym9pZChzeCAqIDAuNSwgc3kgKiAwLjUsIHN6ICogMC41KS5zZXRDb2xsaXNpb25Hcm91cHMoMHgwMDAxZmZmZik7XG4gICAgdGhpcy53b3JsZC5jcmVhdGVDb2xsaWRlcihjb2wsIHJiKTtcblxuICAgIGlmIChvcHRzPy5jbGltYmFibGUpIHtcbiAgICAgIHRoaXMuY2xpbWJhYmxlQm94ZXMucHVzaCh7XG4gICAgICAgIG1pblg6IGN4IC0gc3ggKiAwLjUsXG4gICAgICAgIG1heFg6IGN4ICsgc3ggKiAwLjUsXG4gICAgICAgIG1pblk6IGN5IC0gc3kgKiAwLjUsXG4gICAgICAgIG1heFk6IGN5ICsgc3kgKiAwLjUsXG4gICAgICAgIG1pblo6IGN6IC0gc3ogKiAwLjUsXG4gICAgICAgIG1heFo6IGN6ICsgc3ogKiAwLjUsXG4gICAgICAgIHJlc3RyaWN0ZWQ6IG9wdHMucmVzdHJpY3RlZCxcbiAgICAgICAgaGlkZUNsZWFyYW5jZVk6IG9wdHMuaGlkZUNsZWFyYW5jZVksXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKG9wdHM/Lmxvc0Jsb2NrKSB0aGlzLmxvc01lc2hlcy5wdXNoKG1lc2gpO1xuICAgIGlmIChvcHRzPy5jYW1CbG9jaykgdGhpcy5jYW1lcmFPYnN0YWNsZXMucHVzaChtZXNoKTtcbiAgICByZXR1cm4gbWVzaDtcbiAgfVxuXG4gIHByaXZhdGUgYWRkVmlzdWFsQm94KFxuICAgIG5hbWU6IHN0cmluZyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgY3o6IG51bWJlcixcbiAgICBzeDogbnVtYmVyLFxuICAgIHN5OiBudW1iZXIsXG4gICAgc3o6IG51bWJlcixcbiAgICBtYXQ6IFRIUkVFLk1hdGVyaWFsXG4gICk6IFRIUkVFLk1lc2gge1xuICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoc3gsIHN5LCBzeiksIG1hdCk7XG4gICAgbWVzaC5uYW1lID0gbmFtZTtcbiAgICBtZXNoLnBvc2l0aW9uLnNldChjeCwgY3ksIGN6KTtcbiAgICBtZXNoLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIG1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQobWVzaCk7XG4gICAgcmV0dXJuIG1lc2g7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQXJjaGl0ZWN0dXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IHdvb2RNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBtYXA6IHRoaXMudGV4dHVyZXMud29vZEZsb29yLCByb3VnaG5lc3M6IDAuNzIgfSk7XG4gICAgY29uc3QgdGlsZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IG1hcDogdGhpcy50ZXh0dXJlcy5raXRjaGVuVGlsZSwgcm91Z2huZXNzOiAwLjU4IH0pO1xuICAgIGNvbnN0IHdhbGxNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBtYXA6IHRoaXMudGV4dHVyZXMucGxhc3RlcldhbGwsIHJvdWdobmVzczogMC44OCB9KTtcbiAgICBjb25zdCB0cmltTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZmZmNGUyLCByb3VnaG5lc3M6IDAuNjUgfSk7XG4gICAgY29uc3QgZ2FyZGVuTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4NzZjMDY4LCByb3VnaG5lc3M6IDAuOSB9KTtcbiAgICBjb25zdCBza3lNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhiN2U0ZmYgfSk7XG4gICAgY29uc3QgZ2xhc3NNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZGZmNmZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjM1LFxuICAgICAgcm91Z2huZXNzOiAwLjE1LFxuICAgIH0pO1xuXG4gICAgLy8gTGl2aW5nIFJvb20gJiBIYWxsd2F5IEhhcmR3b29kIEZsb29yc1xuICAgIGNvbnN0IGxpdmluZ0Zsb29yID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDEyLjIsIDAuMiwgMTguMiksIHdvb2RNYXQpO1xuICAgIGxpdmluZ0Zsb29yLnBvc2l0aW9uLnNldCgtNi4wLCAtMC4xLCAwKTtcbiAgICBsaXZpbmdGbG9vci5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZChsaXZpbmdGbG9vcik7XG5cbiAgICBjb25zdCBoYWxsRmxvb3IgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMTIuMiwgMC4yLCA4LjIpLCB3b29kTWF0KTtcbiAgICBoYWxsRmxvb3IucG9zaXRpb24uc2V0KDYuMCwgLTAuMSwgNS4wKTtcbiAgICBoYWxsRmxvb3IucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQoaGFsbEZsb29yKTtcblxuICAgIC8vIEtpdGNoZW4gQ2VyYW1pYyBUaWxlIEZsb29yXG4gICAgY29uc3Qga2l0Y2hlbkZsb29yID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDEyLjIsIDAuMiwgMTAuMiksIHRpbGVNYXQpO1xuICAgIGtpdGNoZW5GbG9vci5wb3NpdGlvbi5zZXQoNi4wLCAtMC4xLCAtNC4wKTtcbiAgICBraXRjaGVuRmxvb3IucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQoa2l0Y2hlbkZsb29yKTtcblxuICAgIC8vIFNpbmdsZSBicm9hZCBncm91bmQgcGh5c2ljcyBmbG9vclxuICAgIGNvbnN0IGZsb29yUmIgPSB0aGlzLndvcmxkLmNyZWF0ZVJpZ2lkQm9keShSQVBJRVIuUmlnaWRCb2R5RGVzYy5maXhlZCgpLnNldFRyYW5zbGF0aW9uKDAsIC0wLjI1LCAwKSk7XG4gICAgdGhpcy53b3JsZC5jcmVhdGVDb2xsaWRlcihcbiAgICAgIFJBUElFUi5Db2xsaWRlckRlc2MuY3Vib2lkKDE0LCAwLjI1LCAxMSkuc2V0Q29sbGlzaW9uR3JvdXBzKDB4MDAwMWZmZmYpLFxuICAgICAgZmxvb3JSYlxuICAgICk7XG5cbiAgICAvLyBTdW5ueSBvdXRkb29yIGdhcmRlbiAmIHNreSBiYWNrZHJvcCB2aXNpYmxlIHRocm91Z2ggd2luZG93c1xuICAgIGNvbnN0IHlhcmQgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSg0NiwgMzYpLCBnYXJkZW5NYXQpO1xuICAgIHlhcmQucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICB5YXJkLnBvc2l0aW9uLnkgPSAtMC4xODtcbiAgICB5YXJkLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHlhcmQpO1xuXG4gICAgY29uc3Qgc2t5QmFja2Ryb3AgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSg0MCwgMTQpLCBza3lNYXQpO1xuICAgIHNreUJhY2tkcm9wLnBvc2l0aW9uLnNldCgwLCA1LCAtMTQpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHNreUJhY2tkcm9wKTtcblxuICAgIC8vIEV4dGVyaW9yIFdhbGxzIChoZWlnaHQgNC40bSwgb3BlbiBhaXJ5IHRvcCwgd2luZG93IGN1dG91dHMgb24gTm9ydGggd2FsbClcbiAgICBjb25zdCB3YWxsSCA9IDQuNDtcbiAgICAvLyBTb3V0aCB3YWxsXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1dhbGxfU291dGgnLCAwLCB3YWxsSCAqIDAuNSwgOS4xNSwgMjQuNiwgd2FsbEgsIDAuMywgd2FsbE1hdCwge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICAvLyBXZXN0IHdhbGxcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2FsbF9XZXN0JywgLTEyLjE1LCB3YWxsSCAqIDAuNSwgMCwgMC4zLCB3YWxsSCwgMTguNiwgd2FsbE1hdCwge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICAvLyBFYXN0IHdhbGxcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2FsbF9FYXN0JywgMTIuMTUsIHdhbGxIICogMC41LCAwLCAwLjMsIHdhbGxILCAxOC42LCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgLy8gTm9ydGggd2FsbCBzcGxpdCBhcm91bmQgdHdvIHN1bm55IHdpbmRvd3MgKExpdmluZyBSb29tICYgS2l0Y2hlbiBCYXkgV2luZG93KVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdXYWxsX05vcnRoX1cnLCAtOS44LCB3YWxsSCAqIDAuNSwgLTkuMTUsIDQuOCwgd2FsbEgsIDAuMywgd2FsbE1hdCwge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2FsbF9Ob3J0aF9NaWQnLCAtMS44LCB3YWxsSCAqIDAuNSwgLTkuMTUsIDcuNiwgd2FsbEgsIDAuMywgd2FsbE1hdCwge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2FsbF9Ob3J0aF9FJywgOS4yLCB3YWxsSCAqIDAuNSwgLTkuMTUsIDYuMCwgd2FsbEgsIDAuMywgd2FsbE1hdCwge1xuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYW1CbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICAvLyBXaW5kb3cgc2lsbHMgJiBoZWFkZXJzIChLaXRjaGVuIHdpbmRvdyB4PTQuNSwgTGl2aW5nIHdpbmRvdyB4PS02LjQpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1dpbl9MaXZpbmdfTG93ZXInLCAtNi41LCAwLjY1LCAtOS4xNSwgMi4yLCAxLjMsIDAuMywgd2FsbE1hdCwgeyBsb3NCbG9jazogdHJ1ZSB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2luX0xpdmluZ19VcHBlcicsIC02LjUsIDMuODUsIC05LjE1LCAyLjIsIDEuMSwgMC4zLCB3YWxsTWF0KTtcbiAgICBjb25zdCBsaXZHbGFzcyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgyLjAsIDEuOSwgMC4wNiksIGdsYXNzTWF0KTtcbiAgICBsaXZHbGFzcy5wb3NpdGlvbi5zZXQoLTYuNSwgMi4zLCAtOS4xNSk7XG4gICAgdGhpcy5ncm91cC5hZGQobGl2R2xhc3MpO1xuXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1dpbl9LaXRfTG93ZXInLCA0LjUsIDAuNjgsIC05LjE1LCAzLjYsIDEuMzYsIDAuMywgd2FsbE1hdCwgeyBsb3NCbG9jazogdHJ1ZSB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnV2luX0tpdF9VcHBlcicsIDQuNSwgMy45LCAtOS4xNSwgMy42LCAxLjAsIDAuMywgd2FsbE1hdCk7XG4gICAgY29uc3Qga2l0R2xhc3MgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMy40LCAyLjAsIDAuMDYpLCBnbGFzc01hdCk7XG4gICAga2l0R2xhc3MucG9zaXRpb24uc2V0KDQuNSwgMi40LCAtOS4xNSk7XG4gICAgdGhpcy5ncm91cC5hZGQoa2l0R2xhc3MpO1xuXG4gICAgLy8gSW50ZXJpb3IgRGl2aWRlciBXYWxsIGFsb25nIHggPSAwIHdpdGggdHdvIHdpZGUgYXJjaHdheXNcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRGl2X05vcnRoJywgMCwgd2FsbEggKiAwLjUsIC03LjgsIDAuMjgsIHdhbGxILCAyLjYsIHdhbGxNYXQsIHtcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgICAgY2FtQmxvY2s6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0Rpdl9DZW50ZXInLCAwLCB3YWxsSCAqIDAuNSwgMC4wLCAwLjI4LCB3YWxsSCwgMy4yLCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdEaXZfU291dGgnLCAwLCB3YWxsSCAqIDAuNSwgNy44LCAwLjI4LCB3YWxsSCwgMi42LCB3YWxsTWF0LCB7XG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIC8vIEFyY2ggaGVhZGVyc1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdEaXZfQXJjaF9OJywgMCwgMy44LCAtNC4wLCAwLjI4LCAxLjIsIDUuMCwgd2FsbE1hdCk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0Rpdl9BcmNoX1MnLCAwLCAzLjgsIDQuMCwgMC4yOCwgMS4yLCA1LjAsIHdhbGxNYXQpO1xuXG4gICAgLy8gQ296eSB3YWxsIGJhc2Vib2FyZHNcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnVHJpbV9TJywgMCwgMC4wOCwgOC45OCwgMjQsIDAuMTYsIDAuMDYsIHRyaW1NYXQpO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdUcmltX1cnLCAtMTEuOTgsIDAuMDgsIDAsIDAuMDYsIDAuMTYsIDE4LCB0cmltTWF0KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnVHJpbV9FJywgMTEuOTgsIDAuMDgsIDAsIDAuMDYsIDAuMTYsIDE4LCB0cmltTWF0KTtcblxuICAgIC8vIE91dHNpZGUgY2hlZXJmdWwgbG93LXBvbHkgZ2FyZGVuIGJ1c2hlcyAmIHRyZWUgdmlzaWJsZSB0aHJvdWdoIHdpbmRvd3NcbiAgICBjb25zdCBsZWFmTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4NGRhODRjLCByb3VnaG5lc3M6IDAuOCB9KTtcbiAgICBjb25zdCB0cnVua01hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDdjNTAzMiwgcm91Z2huZXNzOiAwLjg1IH0pO1xuICAgIGZvciAoY29uc3QgYnggb2YgWy02LjgsIC01LjksIDMuMiwgNS44XSkge1xuICAgICAgY29uc3QgYnVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Eb2RlY2FoZWRyb25HZW9tZXRyeSgwLjY1LCAwKSwgbGVhZk1hdCk7XG4gICAgICBidXNoLnBvc2l0aW9uLnNldChieCwgMC40LCAtMTAuOCk7XG4gICAgICB0aGlzLmdyb3VwLmFkZChidXNoKTtcbiAgICB9XG4gICAgY29uc3QgdHJlZVRydW5rID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4yMiwgMC4yOCwgMi4xLCA3KSwgdHJ1bmtNYXQpO1xuICAgIHRyZWVUcnVuay5wb3NpdGlvbi5zZXQoNC42LCAxLjAsIC0xMi40KTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0cmVlVHJ1bmspO1xuICAgIGNvbnN0IHRyZWVDcm93biA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Eb2RlY2FoZWRyb25HZW9tZXRyeSgxLjQ1LCAwKSwgbGVhZk1hdCk7XG4gICAgdHJlZUNyb3duLnBvc2l0aW9uLnNldCg0LjYsIDIuNiwgLTEyLjQpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRyZWVDcm93bik7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkTGl2aW5nUm9vbSgpOiB2b2lkIHtcbiAgICBjb25zdCB3b29kRGFyayA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDhkNTczNiwgcm91Z2huZXNzOiAwLjY1IH0pO1xuICAgIGNvbnN0IHdvb2RMaWdodCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGI5N2I0Yywgcm91Z2huZXNzOiAwLjYyIH0pO1xuICAgIGNvbnN0IHN0b25lTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZDljZmMxLCByb3VnaG5lc3M6IDAuODUgfSk7XG4gICAgY29uc3QgZW1iZXJNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmY3YjJlLFxuICAgICAgZW1pc3NpdmU6IDB4ZmY1YTE4LFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuOSxcbiAgICAgIHJvdWdobmVzczogMC40LFxuICAgIH0pO1xuICAgIGNvbnN0IGN1c2hpb25NYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiB0aGlzLnRleHR1cmVzLmZhYnJpY1NvZmEsXG4gICAgICByb3VnaG5lc3M6IDAuODUsXG4gICAgfSk7XG4gICAgY29uc3QgcnVnTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgbWFwOiB0aGlzLnRleHR1cmVzLmNvenlSdWcsIHJvdWdobmVzczogMC45IH0pO1xuICAgIGNvbnN0IHR2TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4MjYyOTMyLCByb3VnaG5lc3M6IDAuMyB9KTtcblxuICAgIC8vIFdvdmVuIENlbnRlciBSdWdcbiAgICBjb25zdCBydWcgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoNS42LCAwLjAyLCA0LjQpLCBydWdNYXQpO1xuICAgIHJ1Zy5wb3NpdGlvbi5zZXQoLTYuMCwgMC4wMSwgMS44KTtcbiAgICBydWcucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQocnVnKTtcbiAgICB0aGlzLnNjcmF0Y2hUYXJnZXRzLnB1c2goe1xuICAgICAgaWQ6ICdzY3JhdGNoX3J1ZycsXG4gICAgICBsYWJlbDogJ0xpdmluZyBSb29tIFJ1ZycsXG4gICAgICBwb3NpdGlvbjogbmV3IFRIUkVFLlZlY3RvcjMoLTYuMCwgMC4wOCwgMS44KSxcbiAgICAgIHJhZGl1czogMS41LFxuICAgICAgcG9pbnRzOiAzNSxcbiAgICAgIGNvb2xkb3duOiAwLFxuICAgICAgbWVzaDogcnVnLFxuICAgIH0pO1xuXG4gICAgLy8gQ296eSB3YWxsIGFydCBhYm92ZSB0aGUgU29mYSAoU291dGggd2FsbCkgJiBXYWxsIGNsb2NrIChXZXN0IHdhbGwpXG4gICAgY29uc3QgZnJhbWVXb29kID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ODI0ZjJlLCByb3VnaG5lc3M6IDAuNjUgfSk7XG4gICAgY29uc3QgYXJ0MU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGY0YTI2MSwgcm91Z2huZXNzOiAwLjg1IH0pO1xuICAgIGNvbnN0IGFydDJNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHg2N2E5OWIsIHJvdWdobmVzczogMC44NSB9KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnV2FsbEFydF9GcmFtZTEnLCAtNi43LCAyLjM1LCA4Ljk2LCAxLjA1LCAwLjgyLCAwLjA2LCBmcmFtZVdvb2QpO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdXYWxsQXJ0X0NhbnZhczEnLCAtNi43LCAyLjM1LCA4LjkyLCAwLjg4LCAwLjY2LCAwLjAzLCBhcnQxTWF0KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnV2FsbEFydF9GcmFtZTInLCAtNS4yLCAyLjM1LCA4Ljk2LCAwLjkyLCAwLjgyLCAwLjA2LCBmcmFtZVdvb2QpO1xuICAgIHRoaXMuYWRkVmlzdWFsQm94KCdXYWxsQXJ0X0NhbnZhczInLCAtNS4yLCAyLjM1LCA4LjkyLCAwLjc2LCAwLjY2LCAwLjAzLCBhcnQyTWF0KTtcblxuICAgIGNvbnN0IGNsb2NrUmltID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjM2LCAwLjM2LCAwLjA4LCAxNiksXG4gICAgICBmcmFtZVdvb2RcbiAgICApO1xuICAgIGNsb2NrUmltLnJvdGF0aW9uLnogPSBNYXRoLlBJIC8gMjtcbiAgICBjbG9ja1JpbS5wb3NpdGlvbi5zZXQoLTExLjk2LCAyLjQ1LCAwLjgpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKGNsb2NrUmltKTtcbiAgICBjb25zdCBjbG9ja0ZhY2UgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMjgsIDAuMjgsIDAuMDksIDE2KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGZmZjhlYSwgcm91Z2huZXNzOiAwLjUgfSlcbiAgICApO1xuICAgIGNsb2NrRmFjZS5yb3RhdGlvbi56ID0gTWF0aC5QSSAvIDI7XG4gICAgY2xvY2tGYWNlLnBvc2l0aW9uLnNldCgtMTEuOTUsIDIuNDUsIDAuOCk7XG4gICAgdGhpcy5ncm91cC5hZGQoY2xvY2tGYWNlKTtcblxuICAgIC8vIENvenkgS2l0dGVuIEJhc2tldCAoc3RhcnRpbmcgYXJlYSBhdCAtMy4yLCAwLCAtMS4yKVxuICAgIGNvbnN0IGJhc2tldE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGM5OGE0Yiwgcm91Z2huZXNzOiAwLjg1IH0pO1xuICAgIGNvbnN0IGJhc2tldElubmVyID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZmZlNGI4LCByb3VnaG5lc3M6IDAuOSB9KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnQmFza2V0QmFzZScsIC0zLjIsIDAuMDgsIC0xLjIsIDAuOTUsIDAuMTYsIDAuODIsIGJhc2tldE1hdCk7XG4gICAgdGhpcy5hZGRWaXN1YWxCb3goJ0Jhc2tldEN1c2hpb24nLCAtMy4yLCAwLjE3LCAtMS4yLCAwLjc4LCAwLjA4LCAwLjY2LCBiYXNrZXRJbm5lcik7XG5cbiAgICAvLyBQbHVzaCBTb2ZhIHNjcmF0Y2ggdGFyZ2V0IChzb2ZhLmdsYiBhdHRhY2hlZCBvbmNlIEdMQnMgZmluaXNoIGxvYWRpbmcpXG4gICAgdGhpcy5zY3JhdGNoVGFyZ2V0cy5wdXNoKHtcbiAgICAgIGlkOiAnc2NyYXRjaF9zb2ZhJyxcbiAgICAgIGxhYmVsOiAnU29mYSBDdXNoaW9uJyxcbiAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygtNi4wLCAwLjY1LCA1LjApLFxuICAgICAgcmFkaXVzOiAxLjYsXG4gICAgICBwb2ludHM6IDQwLFxuICAgICAgY29vbGRvd246IDAsXG4gICAgfSk7XG4gICAgLy8gU29mYSBjb2xsaXNpb24gYm94ZXMgKHNlYXQgKyBiYWNrcmVzdCArIGFybXMpXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NvZmFfU2VhdF9Db2wnLCAtNi4wLCAwLjQyLCA1LjE4LCAyLjksIDAuNDIsIDAuOTUsIGN1c2hpb25NYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGNhc3RTaGFkb3c6IGZhbHNlLFxuICAgIH0pO1xuICAgIC8vIE1ha2UgdGhlIHBoeXNpY3MgYm94IGludmlzaWJsZSAodGhlIEdMQiByZW5kZXJzIGl0ISlcbiAgICB0aGlzLmdyb3VwLmNoaWxkcmVuW3RoaXMuZ3JvdXAuY2hpbGRyZW4ubGVuZ3RoIC0gMV0udmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTb2ZhX0JhY2tfQ29sJywgLTYuMCwgMC44NiwgNS42MiwgMi45NSwgMC42MiwgMC4yOCwgY3VzaGlvbk1hdCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgbG9zQmxvY2s6IHRydWUsXG4gICAgICBjYXN0U2hhZG93OiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLmdyb3VwLmNoaWxkcmVuW3RoaXMuZ3JvdXAuY2hpbGRyZW4ubGVuZ3RoIC0gMV0udmlzaWJsZSA9IGZhbHNlO1xuXG4gICAgLy8gQ29mZmVlIFRhYmxlIGF0ICgtNi4wLCAwLCAyLjEpIHdpdGggMC40Mm0gY2xlYXJhbmNlIHVuZGVybmVhdGggc28ga2l0dGVuIGNhbiBISURFIVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdDb2ZmZWVUYWJsZV9Ub3AnLCAtNi4wLCAwLjUwLCAyLjEsIDIuMiwgMC4xMCwgMS4xNSwgd29vZExpZ2h0LCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICBoaWRlQ2xlYXJhbmNlWTogMC40NCxcbiAgICB9KTtcbiAgICBmb3IgKGNvbnN0IGx4IG9mIFstNi45NSwgLTUuMDVdKSB7XG4gICAgICBmb3IgKGNvbnN0IGx6IG9mIFsxLjYyLCAyLjU4XSkge1xuICAgICAgICB0aGlzLmFkZFN0YXRpY0JveChgQ29mZmVlTGVnXyR7bHh9XyR7bHp9YCwgbHgsIDAuMjIsIGx6LCAwLjA5LCAwLjQ0LCAwLjA5LCB3b29kRGFyayk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU2lkZSBFbmQgVGFibGUgbmV4dCB0byBTb2ZhIGF0ICgtOC40LCAwLCA1LjEpIC0+IGJyaWRnZSB0byBCb29rc2hlbGYhXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NpZGVUYWJsZV9Ub3AnLCAtOC40LCAwLjcyLCA1LjEsIDEuMSwgMC4xMCwgMS4wLCB3b29kTGlnaHQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGhpZGVDbGVhcmFuY2VZOiAwLjY1LFxuICAgIH0pO1xuICAgIGZvciAoY29uc3QgbHggb2YgWy04Ljg1LCAtNy45NV0pIHtcbiAgICAgIGZvciAoY29uc3QgbHogb2YgWzQuNjgsIDUuNTJdKSB7XG4gICAgICAgIHRoaXMuYWRkU3RhdGljQm94KGBTaWRlTGVnXyR7bHh9XyR7bHp9YCwgbHgsIDAuMzQsIGx6LCAwLjA4LCAwLjY4LCAwLjA4LCB3b29kRGFyayk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RlcHBlZCBCb29rc2hlbGYgYWdhaW5zdCBXZXN0IHdhbGwgYXQgeCA9IC0xMC44LCB6ID0gNC44IChzdGVwLWNsaW1icyB1cCB0byB5PTIuODUhKVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTaGVsZl9CYWNrJywgLTExLjQ1LCAxLjQ4LCA0LjgsIDAuMTQsIDIuOTYsIDMuMCwgd29vZERhcmssIHtcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgICAgY2FtQmxvY2s6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NoZWxmX1NpZGVOJywgLTEwLjc1LCAxLjQ4LCAzLjM1LCAxLjMsIDIuOTYsIDAuMTIsIHdvb2REYXJrLCB7IGxvc0Jsb2NrOiB0cnVlIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTaGVsZl9TaWRlUycsIC0xMC43NSwgMS40OCwgNi4yNSwgMS4zLCAyLjk2LCAwLjEyLCB3b29kRGFyaywgeyBsb3NCbG9jazogdHJ1ZSB9KTtcbiAgICAvLyBTdGVwcGVkIGNsaW1iYWJsZSBsZWRnZXMgKHN0YWdnZXJlZCBvdXQgc2xpZ2h0bHkgc28ga2l0dGVuIGNhbiBqdW1wIGNsZWFubHkgdXAhKVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTaGVsZl9TdGVwMScsIC0xMC41NSwgMS4xMiwgNS4zLCAxLjQ1LCAwLjEwLCAxLjYsIHdvb2RMaWdodCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU2hlbGZfU3RlcDInLCAtMTAuNTUsIDEuOTIsIDQuMywgMS40NSwgMC4xMCwgMS42LCB3b29kTGlnaHQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIHJlc3RyaWN0ZWQ6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1NoZWxmX1RvcCcsIC0xMC43NSwgMi44MiwgNC44LCAxLjM4LCAwLjEyLCAyLjksIHdvb2RMaWdodCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICB9KTtcbiAgICAvLyBDb3p5IGN1c2hpb24gb24gdG9wIG9mIEJvb2tzaGVsZiBmb3IgU2VjcmV0IFNwb3QgIzFcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnUGVyY2hDdXNoaW9uJywgLTEwLjc1LCAyLjkyLCA0LjgsIDAuODUsIDAuMDgsIDAuODUsIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGY0YTI2MSwgcm91Z2huZXNzOiAwLjg1IH0pKTtcblxuICAgIC8vIFRWIENvbnNvbGUgYWxvbmcgV2VzdCB3YWxsIGF0ICgtMTEuMCwgMCwgLTIuMClcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnVFZfQ29uc29sZScsIC0xMS4wLCAwLjM2LCAtMi4wLCAwLjksIDAuNzIsIDIuOCwgd29vZERhcmssIHsgY2xpbWJhYmxlOiB0cnVlIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdUVl9TY3JlZW4nLCAtMTEuMiwgMS4xOCwgLTIuMCwgMC4xMiwgMC44MiwgMS41LCB0dk1hdCk7XG5cbiAgICAvLyBGaXJlcGxhY2UgJiBNYW50bGUgb24gTm9ydGggd2FsbCBhdCAoLTYuMCwgMCwgLTguMylcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRmlyZXBsYWNlX0hlYXJ0aCcsIC02LjAsIDAuMTgsIC04LjAsIDIuOCwgMC4zNiwgMS4xLCBzdG9uZU1hdCwgeyBjbGltYmFibGU6IHRydWUgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0ZpcmVwbGFjZV9Cb2R5JywgLTYuMCwgMS44NSwgLTguNSwgMi4yLCAzLjcsIDAuOCwgc3RvbmVNYXQsIHsgbG9zQmxvY2s6IHRydWUgfSk7XG4gICAgdGhpcy5hZGRWaXN1YWxCb3goJ0ZpcmVwbGFjZV9FbWJlcnMnLCAtNi4wLCAwLjU2LCAtOC4xMiwgMC45LCAwLjM1LCAwLjI1LCBlbWJlck1hdCk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0ZpcmVwbGFjZV9NYW50bGUnLCAtNi4wLCAxLjMyLCAtOC4wMiwgMi41LCAwLjEyLCAwLjcyLCB3b29kRGFyaywge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICB9KTtcbiAgICAvLyBGb290c3Rvb2wgT3R0b21hbiBzdGVwcGluZyBzdG9uZSBuZWFyIGZpcmVwbGFjZVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdPdHRvbWFuJywgLTQuMSwgMC4yNywgLTcuMiwgMC44NSwgMC41NCwgMC44NSwgY3VzaGlvbk1hdCwgeyBjbGltYmFibGU6IHRydWUgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkS2l0Y2hlbkFuZERpbmluZygpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudGVyV29vZCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGUzYjg4OCwgcm91Z2huZXNzOiAwLjU4IH0pO1xuICAgIGNvbnN0IGNhYmluZXRNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHg1YzhiNzgsIHJvdWdobmVzczogMC43MiB9KTtcbiAgICBjb25zdCBmcmlkZ2VNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhmMmVkZTQsIHJvdWdobmVzczogMC4zNSB9KTtcbiAgICBjb25zdCBkaW5pbmdXb29kID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4YTY2YjQxLCByb3VnaG5lc3M6IDAuNjIgfSk7XG4gICAgY29uc3QgY2hhaXJNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhkOTdkNDgsIHJvdWdobmVzczogMC43IH0pO1xuXG4gICAgLy8gRGluaW5nIFRhYmxlIGF0ICg0LjUsIDAsIC0zLjUpIHdpdGggZ2VuZXJvdXMgY2xlYXJhbmNlIHVuZGVybmVhdGhcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnRGluaW5nVGFibGVfVG9wJywgNC41LCAwLjg1LCAtMy41LCAyLjQsIDAuMTAsIDEuNSwgZGluaW5nV29vZCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICAgIGhpZGVDbGVhcmFuY2VZOiAwLjc4LFxuICAgIH0pO1xuICAgIGZvciAoY29uc3QgbHggb2YgWzMuNDIsIDUuNThdKSB7XG4gICAgICBmb3IgKGNvbnN0IGx6IG9mIFstNC4xNSwgLTIuODVdKSB7XG4gICAgICAgIHRoaXMuYWRkU3RhdGljQm94KGBEaW5pbmdMZWdfJHtseH1fJHtsen1gLCBseCwgMC40MCwgbHosIDAuMTAsIDAuODAsIDAuMTAsIGRpbmluZ1dvb2QpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMgRGluaW5nIENoYWlycyAoc3RlcHBpbmcgc3RvbmVzIHRvIERpbmluZyBUYWJsZSAmIFdpbmRvdyBTaWxsISlcbiAgICBjb25zdCBjaGFpclBvczogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICBbMy4xLCAtMy41XSxcbiAgICAgIFs0LjUsIC0yLjM1XSxcbiAgICAgIFs0LjUsIC00LjY1XSxcbiAgICBdO1xuICAgIGNoYWlyUG9zLmZvckVhY2goKFtjeCwgY3pdLCBpKSA9PiB7XG4gICAgICB0aGlzLmFkZFN0YXRpY0JveChgRGluaW5nQ2hhaXJfJHtpfWAsIGN4LCAwLjQ2LCBjeiwgMC42MiwgMC4xMCwgMC42MiwgY2hhaXJNYXQsIHtcbiAgICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgICBoaWRlQ2xlYXJhbmNlWTogMC40MCxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5hZGRTdGF0aWNCb3goYERpbmluZ0NoYWlyTGVnc18ke2l9YCwgY3gsIDAuMjEsIGN6LCAwLjQ4LCAwLjQyLCAwLjQ4LCBkaW5pbmdXb29kKTtcbiAgICB9KTtcblxuICAgIC8vIEJheSBXaW5kb3cgU2lsbCBQbGF0Zm9ybSAoU2VjcmV0IFNwb3QgIzMpIGF0ICg0LjUsIDEuMzIsIC04LjM1KVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdCYXlXaW5kb3dfQmVuY2gnLCA0LjUsIDAuNjIsIC02LjQsIDEuNCwgMC4xMiwgMC44LCBjaGFpck1hdCwgeyBjbGltYmFibGU6IHRydWUgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0JheVdpbmRvd19TaWxsJywgNC41LCAxLjI4LCAtOC40NSwgMy4yLCAwLjEyLCAwLjk1LCBjb3VudGVyV29vZCwge1xuICAgICAgY2xpbWJhYmxlOiB0cnVlLFxuICAgICAgcmVzdHJpY3RlZDogdHJ1ZSxcbiAgICB9KTtcblxuICAgIC8vIEtpdGNoZW4gQ291bnRlcnRvcHMgYWxvbmcgRWFzdCB3YWxsIHggPSAxMS4wLCB6IFx1MjIwOCBbLTUuOCwgMC4yXVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdLaXRjaGVuX0NhYmluZXQnLCAxMS4xNSwgMC40OCwgLTIuOCwgMS41LCAwLjk2LCA2LjAsIGNhYmluZXRNYXQsIHsgbG9zQmxvY2s6IHRydWUgfSk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0tpdGNoZW5fQ291bnRlclRvcCcsIDExLjA1LCAxLjAwLCAtMi44LCAxLjcsIDAuMTAsIDYuMSwgY291bnRlcldvb2QsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIHJlc3RyaWN0ZWQ6IHRydWUsXG4gICAgfSk7XG4gICAgLy8gS2l0Y2hlbiBTdGVwIFN0b29sXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ0tpdGNoZW5fU3Rvb2wnLCA5LjY1LCAwLjI3LCAtMi4yLCAwLjcyLCAwLjU0LCAwLjcyLCBjaGFpck1hdCwgeyBjbGltYmFibGU6IHRydWUgfSk7XG5cbiAgICAvLyBTcGljZS9NaWNyb3dhdmUgU2hlbGYgYnJpZGdpbmcgQ291bnRlciAoMS4wNSkgLT4gRnJpZGdlIFRvcCAoMi4zNSlcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnS2l0Y2hlbl9TcGljZVNoZWxmJywgMTEuMTUsIDEuNjIsIC01LjIsIDEuMzUsIDAuMTIsIDEuMTUsIGNvdW50ZXJXb29kLCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICByZXN0cmljdGVkOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgLy8gUmVmcmlnZXJhdG9yIGF0ICgxMS4xLCAwLCAtNy4yKSBoZWlnaHQgMi4zMlxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdGcmlkZ2UnLCAxMS4xLCAxLjE2LCAtNy4yLCAxLjQ1LCAyLjMyLCAxLjQ1LCBmcmlkZ2VNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIHJlc3RyaWN0ZWQ6IHRydWUsXG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICAgIGNhbUJsb2NrOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEhhbGx3YXlBbmRTdHVkeSgpOiB2b2lkIHtcbiAgICBjb25zdCB3b29kTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4YjE3NzQ4LCByb3VnaG5lc3M6IDAuNjYgfSk7XG4gICAgY29uc3QgZGVza01hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDhkNTgzNywgcm91Z2huZXNzOiAwLjY0IH0pO1xuICAgIGNvbnN0IGJveE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGQ5YTg3MCwgcm91Z2huZXNzOiAwLjg4IH0pO1xuICAgIGNvbnN0IHRhcGVNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHhmNGRjYTgsIHJvdWdobmVzczogMC42IH0pO1xuICAgIGNvbnN0IGJlbmNoTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4NzM5ODhiLCByb3VnaG5lc3M6IDAuNzggfSk7XG5cbiAgICAvLyBIYWxsd2F5IFNob2UgQmVuY2ggYXQgKDMuMiwgMCwgOC4xKVxuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTaG9lQmVuY2hfVG9wJywgMy4yLCAwLjQ4LCA4LjEsIDIuMSwgMC4xMCwgMC43NSwgYmVuY2hNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGhpZGVDbGVhcmFuY2VZOiAwLjQwLFxuICAgIH0pO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTaG9lQmVuY2hfTGVnTCcsIDIuMjUsIDAuMjIsIDguMSwgMC4xMiwgMC40NCwgMC42NSwgd29vZE1hdCk7XG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1Nob2VCZW5jaF9MZWdSJywgNC4xNSwgMC4yMiwgOC4xLCAwLjEyLCAwLjQ0LCAwLjY1LCB3b29kTWF0KTtcblxuICAgIC8vIFN0dWR5IERlc2sgYXQgKDkuOCwgMCwgNy4yKSB3aXRoIGhpZGluZyBzcGFjZSB1bmRlcm5lYXRoXG4gICAgdGhpcy5hZGRTdGF0aWNCb3goJ1N0dWR5RGVza19Ub3AnLCA5LjgsIDAuODQsIDcuMiwgMi4yLCAwLjEwLCAxLjIsIGRlc2tNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIHJlc3RyaWN0ZWQ6IHRydWUsXG4gICAgICBoaWRlQ2xlYXJhbmNlWTogMC43NixcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU3R1ZHlEZXNrX0xlZ0wnLCA4LjgyLCAwLjQwLCA3LjIsIDAuMTIsIDAuODAsIDEuMDUsIHdvb2RNYXQpO1xuICAgIHRoaXMuYWRkU3RhdGljQm94KCdTdHVkeURlc2tfTGVnUicsIDEwLjc4LCAwLjQwLCA3LjIsIDAuMTIsIDAuODAsIDEuMDUsIHdvb2RNYXQpO1xuXG4gICAgLy8gU3R1ZHkgQ2hhaXIgKHNjcmF0Y2hhYmxlICYgY2xpbWJhYmxlISlcbiAgICBjb25zdCBzdHVkeUNoYWlyID0gdGhpcy5hZGRTdGF0aWNCb3goJ1N0dWR5Q2hhaXInLCA5LjYsIDAuNDgsIDUuOSwgMC43MiwgMC4xMiwgMC43MiwgYmVuY2hNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnU3R1ZHlDaGFpckJhc2UnLCA5LjYsIDAuMjIsIDUuOSwgMC4zLCAwLjQ0LCAwLjMsIGRlc2tNYXQpO1xuICAgIHRoaXMuc2NyYXRjaFRhcmdldHMucHVzaCh7XG4gICAgICBpZDogJ3NjcmF0Y2hfc3R1ZHlfY2hhaXInLFxuICAgICAgbGFiZWw6ICdTdHVkeSBDaGFpcicsXG4gICAgICBwb3NpdGlvbjogbmV3IFRIUkVFLlZlY3RvcjMoOS42LCAwLjU2LCA1LjkpLFxuICAgICAgcmFkaXVzOiAxLjAsXG4gICAgICBwb2ludHM6IDM1LFxuICAgICAgY29vbGRvd246IDAsXG4gICAgICBtZXNoOiBzdHVkeUNoYWlyLFxuICAgIH0pO1xuXG4gICAgLy8gQ2FyZGJvYXJkIEJveCBGb3J0IGluIE5vb2sgKHggfiAxMC40LCB6IH4gMi42KSAtPiBTZWNyZXQgU3BvdCAjNCFcbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnQm94X0xvdycsIDkuNSwgMC4zMiwgMy42LCAxLjEsIDAuNjQsIDEuMSwgYm94TWF0LCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmFkZFZpc3VhbEJveCgnQm94X0xvd19UYXBlJywgOS41LCAwLjY1LCAzLjYsIDEuMSwgMC4wMSwgMC4xNCwgdGFwZU1hdCk7XG5cbiAgICB0aGlzLmFkZFN0YXRpY0JveCgnQm94X01pZCcsIDEwLjYsIDAuNjIsIDMuNSwgMS4xNSwgMS4yNCwgMS4xNSwgYm94TWF0LCB7XG4gICAgICBjbGltYmFibGU6IHRydWUsXG4gICAgICBsb3NCbG9jazogdHJ1ZSxcbiAgICB9KTtcblxuICAgIGNvbnN0IHRvcEZvcnQgPSB0aGlzLmFkZFN0YXRpY0JveCgnQm94X0ZvcnRfVG9wJywgMTAuNiwgMC45MiwgMi4yLCAxLjM1LCAxLjg0LCAxLjM1LCBib3hNYXQsIHtcbiAgICAgIGNsaW1iYWJsZTogdHJ1ZSxcbiAgICAgIGxvc0Jsb2NrOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuc2NyYXRjaFRhcmdldHMucHVzaCh7XG4gICAgICBpZDogJ3NjcmF0Y2hfYm94X2ZvcnQnLFxuICAgICAgbGFiZWw6ICdDYXJkYm9hcmQgQm94JyxcbiAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMyg5LjUsIDAuNjYsIDMuNiksXG4gICAgICByYWRpdXM6IDEuMSxcbiAgICAgIHBvaW50czogMzUsXG4gICAgICBjb29sZG93bjogMCxcbiAgICAgIG1lc2g6IHRvcEZvcnQsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2VjcmV0U3BvdHMoKTogdm9pZCB7XG4gICAgY29uc3QgZGVmczogQXJyYXk8T21pdDxTZWNyZXRTcG90RGVmLCAnZm91bmQnIHwgJ21hcmtlckdyb3VwJz4+ID0gW1xuICAgICAge1xuICAgICAgICBpZDogJ3NlY3JldF9ib29rc2hlbGYnLFxuICAgICAgICBuYW1lOiAnU3VubnkgQm9va3NoZWxmIFBlcmNoJyxcbiAgICAgICAgcm9vbTogJ0xpdmluZyBSb29tJyxcbiAgICAgICAgaGludDogJ0NsaW1iIFNvZmEgXHUyMTkyIFNpZGUgVGFibGUgXHUyMTkyIEJvb2tzaGVsZiBzaGVsdmVzJyxcbiAgICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKC0xMC43NSwgMi45MiwgNC44KSxcbiAgICAgICAgcmFkaXVzOiAwLjk1LFxuICAgICAgICBwb2ludHM6IDE1MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VjcmV0X2ZyaWRnZScsXG4gICAgICAgIG5hbWU6ICdUb3Atb2YtRnJpZGdlIFRyZWF0IFN0YXNoJyxcbiAgICAgICAgcm9vbTogJ0tpdGNoZW4nLFxuICAgICAgICBoaW50OiAnSG9wIFN0b29sIFx1MjE5MiBDb3VudGVyIFx1MjE5MiBTcGljZSBTaGVsZiBcdTIxOTIgRnJpZGdlIFRvcCcsXG4gICAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygxMS4xLCAyLjM4LCAtNy4yKSxcbiAgICAgICAgcmFkaXVzOiAwLjk1LFxuICAgICAgICBwb2ludHM6IDE3NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VjcmV0X3dpbmRvdycsXG4gICAgICAgIG5hbWU6ICdHYXJkZW4gQmF5IFdpbmRvdyBTaWxsJyxcbiAgICAgICAgcm9vbTogJ0RpbmluZyBBcmVhJyxcbiAgICAgICAgaGludDogJ0p1bXAgRGluaW5nIENoYWlyIFx1MjE5MiBXaW5kb3cgQmVuY2ggXHUyMTkyIFN1bm55IFNpbGwnLFxuICAgICAgICBwb3NpdGlvbjogbmV3IFRIUkVFLlZlY3RvcjMoNC41LCAxLjM4LCAtOC40NSksXG4gICAgICAgIHJhZGl1czogMS4wLFxuICAgICAgICBwb2ludHM6IDE0MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VjcmV0X2JveGZvcnQnLFxuICAgICAgICBuYW1lOiAnQ2FyZGJvYXJkIEJveCBGb3J0JyxcbiAgICAgICAgcm9vbTogJ0hhbGx3YXkgTm9vaycsXG4gICAgICAgIGhpbnQ6ICdTY2FsZSB0aGUgc3RhY2tlZCBtb3ZpbmcgYm94ZXMgbmVhciB0aGUgU3R1ZHknLFxuICAgICAgICBwb3NpdGlvbjogbmV3IFRIUkVFLlZlY3RvcjMoMTAuNiwgMS44OCwgMi4yKSxcbiAgICAgICAgcmFkaXVzOiAwLjk1LFxuICAgICAgICBwb2ludHM6IDE1MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2VjcmV0X21hbnRsZScsXG4gICAgICAgIG5hbWU6ICdGaXJlcGxhY2UgTWFudGxlIFRyb3BoeSBMZWRnZScsXG4gICAgICAgIHJvb206ICdMaXZpbmcgUm9vbScsXG4gICAgICAgIGhpbnQ6ICdIb3AgT3R0b21hbiBcdTIxOTIgRmlyZXBsYWNlIE1hbnRsZScsXG4gICAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygtNi4wLCAxLjQwLCAtOC4wMiksXG4gICAgICAgIHJhZGl1czogMC45NSxcbiAgICAgICAgcG9pbnRzOiAxNDAsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICBjb25zdCBzdGFyTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZDc0ZCxcbiAgICAgIGVtaXNzaXZlOiAweGZmYWExZCxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjc1LFxuICAgICAgcm91Z2huZXNzOiAwLjI1LFxuICAgIH0pO1xuICAgIGNvbnN0IGJlYW1NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZlYWEwLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjE2LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgIH0pO1xuXG4gICAgdGhpcy5zZWNyZXRTcG90cyA9IGRlZnMubWFwKChkKSA9PiB7XG4gICAgICBjb25zdCBtYXJrZXJHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgbWFya2VyR3JvdXAucG9zaXRpb24uY29weShkLnBvc2l0aW9uKTtcblxuICAgICAgY29uc3Qgc3RhciA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5PY3RhaGVkcm9uR2VvbWV0cnkoMC4xOCwgMCksIHN0YXJNYXQpO1xuICAgICAgc3Rhci5wb3NpdGlvbi55ID0gMC40MjtcbiAgICAgIG1hcmtlckdyb3VwLmFkZChzdGFyKTtcblxuICAgICAgY29uc3QgYmVhbSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMzIsIDAuNTIsIDEuMiwgMTIsIDEsIHRydWUpLCBiZWFtTWF0KTtcbiAgICAgIGJlYW0ucG9zaXRpb24ueSA9IDAuNjtcbiAgICAgIG1hcmtlckdyb3VwLmFkZChiZWFtKTtcbiAgICAgIHRoaXMuc3VuYmVhbU1lc2hlcy5wdXNoKGJlYW0pO1xuXG4gICAgICB0aGlzLmdyb3VwLmFkZChtYXJrZXJHcm91cCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICAuLi5kLFxuICAgICAgICBmb3VuZDogZmFsc2UsXG4gICAgICAgIG1hcmtlckdyb3VwLFxuICAgICAgfTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Qcm9wcygpOiB2b2lkIHtcbiAgICBjb25zdCBwbGFjZW1lbnRzOiBBcnJheTx7IGtpbmQ6IFByb3BLaW5kOyB4OiBudW1iZXI7IHk6IG51bWJlcjsgejogbnVtYmVyOyBjb2xvcj86IG51bWJlciB9PiA9IFtcbiAgICAgIC8vIExpdmluZyByb29tIENvZmZlZSBUYWJsZVxuICAgICAgeyBraW5kOiAndmFzZScsIHg6IC01Ljk1LCB5OiAwLjU2LCB6OiAyLjA4IH0sXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAtNi43NSwgeTogMC41NiwgejogMS44MiB9LFxuICAgICAgeyBraW5kOiAnbXVnJywgeDogLTUuMzIsIHk6IDAuNTYsIHo6IDIuMjggfSxcbiAgICAgIHsga2luZDogJ2Nvb2tpZV9wbGF0ZScsIHg6IC01LjQyLCB5OiAwLjU2LCB6OiAxLjc4IH0sXG4gICAgICB7IGtpbmQ6ICd0ZWFwb3QnLCB4OiAtNi4yOCwgeTogMC41NiwgejogMS43NCB9LFxuICAgICAgeyBraW5kOiAnYm9vaycsIHg6IC02LjU1LCB5OiAwLjU2LCB6OiAyLjQyLCBjb2xvcjogMHhkOTU5NGMgfSxcbiAgICAgIHsga2luZDogJ3lhcm4nLCB4OiAtNC44LCB5OiAwLjE0LCB6OiAxLjEsIGNvbG9yOiAweGU2NGQ2ZCB9LFxuXG4gICAgICAvLyBMaXZpbmcgcm9vbSBTaWRlIFRhYmxlICYgQm9va3NoZWxmIChpbmNsdWRpbmcgaGlnaCB0aWVycyEpXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAtOC4xMiwgeTogMC43OCwgejogNC44MiB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogLTguNjIsIHk6IDAuNzgsIHo6IDUuMzIgfSxcbiAgICAgIHsga2luZDogJ2Nvb2tpZV9qYXInLCB4OiAtOC42MiwgeTogMC43OCwgejogNC44MiB9LFxuICAgICAgeyBraW5kOiAndmFzZScsIHg6IC0xMC40NSwgeTogMS4xOCwgejogNS41IH0sXG4gICAgICB7IGtpbmQ6ICdjYXRfZmlndXJpbmUnLCB4OiAtMTAuMjIsIHk6IDEuMTgsIHo6IDUuODYgfSxcbiAgICAgIHsga2luZDogJ2Jvb2snLCB4OiAtMTAuNTUsIHk6IDEuMTgsIHo6IDQuOSwgY29sb3I6IDB4M2I4ZWE1IH0sXG4gICAgICB7IGtpbmQ6ICdib29rJywgeDogLTEwLjU1LCB5OiAxLjk4LCB6OiA0LjUsIGNvbG9yOiAweGY0YTI2MSB9LFxuICAgICAgeyBraW5kOiAndHJlYXRfamFyJywgeDogLTEwLjQ1LCB5OiAxLjk4LCB6OiAzLjkgfSxcbiAgICAgIHsga2luZDogJ3RlYXBvdCcsIHg6IC0xMC4yMiwgeTogMS45OCwgejogNC44NiB9LFxuICAgICAgeyBraW5kOiAnY29va2llX2phcicsIHg6IC0xMC41NSwgeTogMi44OSwgejogMy44NSB9LFxuICAgICAgeyBraW5kOiAnY2F0X2ZpZ3VyaW5lJywgeDogLTEwLjU1LCB5OiAyLjg5LCB6OiA1Ljc1IH0sXG5cbiAgICAgIC8vIFRWIENvbnNvbGUgJiBGaXJlcGxhY2UgTWFudGxlIC8gSGVhcnRoXG4gICAgICB7IGtpbmQ6ICdwbGFudF9wb3QnLCB4OiAtMTAuOSwgeTogMC43MywgejogLTAuOTUgfSxcbiAgICAgIHsga2luZDogJ2NhdF9maWd1cmluZScsIHg6IC0xMC43NiwgeTogMC43MywgejogLTEuNjUgfSxcbiAgICAgIHsga2luZDogJ2Nvb2tpZV9wbGF0ZScsIHg6IC0xMC43NiwgeTogMC43MywgejogLTIuMzUgfSxcbiAgICAgIHsga2luZDogJ3Zhc2UnLCB4OiAtMTAuOSwgeTogMC43MywgejogLTMuMDUgfSxcbiAgICAgIHsga2luZDogJ3lhcm4nLCB4OiAtOC44LCB5OiAwLjE0LCB6OiAtMS44LCBjb2xvcjogMHg1MmI3ODggfSxcbiAgICAgIHsga2luZDogJ3RlYXBvdCcsIHg6IC03LjAyLCB5OiAxLjM5LCB6OiAtNy45NiB9LFxuICAgICAgeyBraW5kOiAndmFzZScsIHg6IC02LjU1LCB5OiAxLjM5LCB6OiAtOC4wIH0sXG4gICAgICB7IGtpbmQ6ICdjYXRfZmlndXJpbmUnLCB4OiAtNi4wLCB5OiAxLjM5LCB6OiAtNy45MiB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogLTUuNDUsIHk6IDEuMzksIHo6IC04LjAgfSxcbiAgICAgIHsga2luZDogJ2Nvb2tpZV9qYXInLCB4OiAtNC45NSwgeTogMS4zOSwgejogLTcuOTYgfSxcbiAgICAgIHsga2luZDogJ2Jvd2wnLCB4OiAtNC45NSwgeTogMC4zNywgejogLTcuNjgsIGNvbG9yOiAweGU5YzQ2YSB9LFxuXG4gICAgICAvLyBLaXRjaGVuIERpbmluZyBUYWJsZSAmIFdpbmRvdyBTaWxsXG4gICAgICB7IGtpbmQ6ICd2YXNlJywgeDogNC41LCB5OiAwLjkxLCB6OiAtMy41IH0sXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAzLjg1LCB5OiAwLjkxLCB6OiAtMy4xNSB9LFxuICAgICAgeyBraW5kOiAnbXVnJywgeDogNS4xLCB5OiAwLjkxLCB6OiAtMy44NSB9LFxuICAgICAgeyBraW5kOiAnY2VyZWFsJywgeDogNC45NSwgeTogMC45MSwgejogLTMuMSwgY29sb3I6IDB4ZjZiOTNiIH0sXG4gICAgICB7IGtpbmQ6ICdib3dsJywgeDogMy45NSwgeTogMC45MSwgejogLTMuODUsIGNvbG9yOiAweDcwYzFiMyB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogMy41LCB5OiAxLjM1LCB6OiAtOC40NSB9LFxuICAgICAgeyBraW5kOiAncGxhbnRfcG90JywgeDogNS41LCB5OiAxLjM1LCB6OiAtOC40NSB9LFxuXG4gICAgICAvLyBLaXRjaGVuIENvdW50ZXIgJiBGcmlkZ2UgVG9wXG4gICAgICB7IGtpbmQ6ICd0cmVhdF9qYXInLCB4OiAxMC45LCB5OiAxLjA2LCB6OiAtMS4yIH0sXG4gICAgICB7IGtpbmQ6ICdtdWcnLCB4OiAxMC44NSwgeTogMS4wNiwgejogLTIuMSB9LFxuICAgICAgeyBraW5kOiAnYm93bCcsIHg6IDEwLjk1LCB5OiAxLjA2LCB6OiAtMy4wLCBjb2xvcjogMHhlNzZmNTEgfSxcbiAgICAgIHsga2luZDogJ2NlcmVhbCcsIHg6IDExLjAsIHk6IDEuMDYsIHo6IC00LjEsIGNvbG9yOiAweDU0YTBmZiB9LFxuICAgICAgeyBraW5kOiAndHJlYXRfamFyJywgeDogMTEuMCwgeTogMS42OSwgejogLTUuMiB9LFxuICAgICAgeyBraW5kOiAndHJlYXRfamFyJywgeDogMTEuMSwgeTogMi4zMywgejogLTcuMiB9LFxuXG4gICAgICAvLyBIYWxsd2F5ICYgU3R1ZHlcbiAgICAgIHsga2luZDogJ3NsaXBwZXInLCB4OiAyLjcsIHk6IDAuMDgsIHo6IDcuNCwgY29sb3I6IDB4NmM4ZWFkIH0sXG4gICAgICB7IGtpbmQ6ICdzbGlwcGVyJywgeDogMy4zLCB5OiAwLjA4LCB6OiA3LjM1LCBjb2xvcjogMHg2YzhlYWQgfSxcbiAgICAgIHsga2luZDogJ211ZycsIHg6IDkuMiwgeTogMC45MCwgejogNy4xIH0sXG4gICAgICB7IGtpbmQ6ICdib29rJywgeDogMTAuMiwgeTogMC45MCwgejogNy4zLCBjb2xvcjogMHg5YjVkZTUgfSxcbiAgICAgIHsga2luZDogJ3BsYW50X3BvdCcsIHg6IDEwLjUsIHk6IDAuOTAsIHo6IDYuOTUgfSxcbiAgICAgIHsga2luZDogJ3lhcm4nLCB4OiAxMC42LCB5OiAxLjk4LCB6OiAyLjIsIGNvbG9yOiAweGZmYjcwMyB9LFxuICAgIF07XG5cbiAgICBwbGFjZW1lbnRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgdGhpcy5jcmVhdGVQcm9wKGlkeCwgcC5raW5kLCBwLngsIHAueSwgcC56LCBwLmNvbG9yKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUHJvcChcbiAgICBpbmRleDogbnVtYmVyLFxuICAgIGtpbmQ6IFByb3BLaW5kLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgejogbnVtYmVyLFxuICAgIGNvbG9ySGV4PzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGxldCBtZXNoOiBUSFJFRS5PYmplY3QzRDtcbiAgICBsZXQgaGFsZkV4dGVudHMgPSBuZXcgVEhSRUUuVmVjdG9yMygwLjEyLCAwLjE0LCAwLjEyKTtcbiAgICBsZXQgZnJhZ2lsZSA9IGZhbHNlO1xuICAgIGxldCBkcmFnZ2FibGUgPSBmYWxzZTtcbiAgICBsZXQgcG9pbnRzID0gMzA7XG4gICAgbGV0IHNoYXJkQ29sb3IgPSBjb2xvckhleCA/PyAweDRjYTNiZDtcbiAgICBsZXQgaXNTcGhlcmUgPSBmYWxzZTtcbiAgICBsZXQgc3BoZXJlUmFkaXVzID0gMC4xNDtcblxuICAgIGNvbnN0IGlzR2xiRnJhZ2lsZSA9XG4gICAgICBraW5kID09PSAndmFzZScgfHxcbiAgICAgIGtpbmQgPT09ICd0cmVhdF9qYXInIHx8XG4gICAgICBraW5kID09PSAncGxhbnRfcG90JyB8fFxuICAgICAga2luZCA9PT0gJ211ZycgfHxcbiAgICAgIGtpbmQgPT09ICdjb29raWVfamFyJyB8fFxuICAgICAga2luZCA9PT0gJ3RlYXBvdCcgfHxcbiAgICAgIGtpbmQgPT09ICdjb29raWVfcGxhdGUnIHx8XG4gICAgICBraW5kID09PSAnY2F0X2ZpZ3VyaW5lJztcblxuICAgIGlmIChpc0dsYkZyYWdpbGUpIHtcbiAgICAgIGNvbnN0IHRwbCA9IHRoaXMubW9kZWxUZW1wbGF0ZXMuZ2V0KGtpbmQpO1xuICAgICAgbWVzaCA9IHRwbCA/IHRwbC5jbG9uZSgpIDogbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4xLCAwLjEsIDAuMjUsIDgpKTtcbiAgICAgIGZyYWdpbGUgPSB0cnVlO1xuICAgICAgaWYgKGtpbmQgPT09ICd2YXNlJykge1xuICAgICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xMywgMC4yMSwgMC4xMyk7XG4gICAgICAgIHBvaW50cyA9IDc1O1xuICAgICAgICBzaGFyZENvbG9yID0gMHg0MzllYjg7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICd0cmVhdF9qYXInKSB7XG4gICAgICAgIGhhbGZFeHRlbnRzLnNldCgwLjEzLCAwLjE4LCAwLjEzKTtcbiAgICAgICAgcG9pbnRzID0gODU7XG4gICAgICAgIHNoYXJkQ29sb3IgPSAweGE3ZTNlYjtcbiAgICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3BsYW50X3BvdCcpIHtcbiAgICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMTUsIDAuMjIsIDAuMTUpO1xuICAgICAgICBwb2ludHMgPSA2NTtcbiAgICAgICAgc2hhcmRDb2xvciA9IDB4Yzk2YjQ1O1xuICAgICAgfSBlbHNlIGlmIChraW5kID09PSAnY29va2llX2phcicpIHtcbiAgICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMTUsIDAuMjEsIDAuMTUpO1xuICAgICAgICBwb2ludHMgPSA5NTtcbiAgICAgICAgc2hhcmRDb2xvciA9IDB4ZjRlM2MxO1xuICAgICAgfSBlbHNlIGlmIChraW5kID09PSAndGVhcG90Jykge1xuICAgICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xNiwgMC4xNSwgMC4xNCk7XG4gICAgICAgIHBvaW50cyA9IDgwO1xuICAgICAgICBzaGFyZENvbG9yID0gMHg3M2IwOGU7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdjb29raWVfcGxhdGUnKSB7XG4gICAgICAgIGhhbGZFeHRlbnRzLnNldCgwLjE3LCAwLjA0NSwgMC4xNyk7XG4gICAgICAgIHBvaW50cyA9IDYwO1xuICAgICAgICBzaGFyZENvbG9yID0gMHhmMGVjZTE7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdjYXRfZmlndXJpbmUnKSB7XG4gICAgICAgIGhhbGZFeHRlbnRzLnNldCgwLjEwLCAwLjE3LCAwLjEwKTtcbiAgICAgICAgcG9pbnRzID0gOTA7XG4gICAgICAgIHNoYXJkQ29sb3IgPSAweGY1ZDQ3YTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGhhbGZFeHRlbnRzLnNldCgwLjA4LCAwLjA4LCAwLjA4KTtcbiAgICAgICAgcG9pbnRzID0gNTA7XG4gICAgICAgIHNoYXJkQ29sb3IgPSAweGY3Y2M0MztcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICd5YXJuJykge1xuICAgICAgaXNTcGhlcmUgPSB0cnVlO1xuICAgICAgc3BoZXJlUmFkaXVzID0gMC4xNDtcbiAgICAgIGRyYWdnYWJsZSA9IHRydWU7XG4gICAgICBwb2ludHMgPSAyNTtcbiAgICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiBjb2xvckhleCA/PyAweGU2NGQ2ZCwgcm91Z2huZXNzOiAwLjkgfSk7XG4gICAgICBtZXNoID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkljb3NhaGVkcm9uR2VvbWV0cnkoc3BoZXJlUmFkaXVzLCAxKSwgbWF0KTtcbiAgICAgIG1lc2guY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBtZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ2Jvb2snKSB7XG4gICAgICBoYWxmRXh0ZW50cy5zZXQoMC4xNiwgMC4wNCwgMC4xMik7XG4gICAgICBwb2ludHMgPSAzMDtcbiAgICAgIGNvbnN0IGcgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGNvbnN0IGNvdmVyID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjMyLCAwLjA4LCAwLjI0KSxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IGNvbG9ySGV4ID8/IDB4ZDk1OTRjLCByb3VnaG5lc3M6IDAuNzIgfSlcbiAgICAgICk7XG4gICAgICBjb3Zlci5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIGNvdmVyLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgZy5hZGQoY292ZXIpO1xuICAgICAgbWVzaCA9IGc7XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnY2VyZWFsJykge1xuICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMTEsIDAuMTYsIDAuMDYpO1xuICAgICAgcG9pbnRzID0gMzU7XG4gICAgICBjb25zdCBib3ggPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMjIsIDAuMzIsIDAuMTIpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogY29sb3JIZXggPz8gMHhmNmI5M2IsIHJvdWdobmVzczogMC43IH0pXG4gICAgICApO1xuICAgICAgYm94LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgYm94LnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgbWVzaCA9IGJveDtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdib3dsJykge1xuICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMTQsIDAuMDcsIDAuMTQpO1xuICAgICAgZnJhZ2lsZSA9IHRydWU7XG4gICAgICBwb2ludHMgPSA0NTtcbiAgICAgIHNoYXJkQ29sb3IgPSBjb2xvckhleCA/PyAweDcwYzFiMztcbiAgICAgIGNvbnN0IGJvd2wgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4xNSwgMC4wOSwgMC4xMywgMTIpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogc2hhcmRDb2xvciwgcm91Z2huZXNzOiAwLjM1IH0pXG4gICAgICApO1xuICAgICAgYm93bC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIGJvd2wucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBtZXNoID0gYm93bDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2xpcHBlclxuICAgICAgaGFsZkV4dGVudHMuc2V0KDAuMTQsIDAuMDYsIDAuMDkpO1xuICAgICAgZHJhZ2dhYmxlID0gdHJ1ZTtcbiAgICAgIHBvaW50cyA9IDI1O1xuICAgICAgY29uc3Qgc2xpcCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC4yOCwgMC4xMSwgMC4xNyksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiBjb2xvckhleCA/PyAweDZjOGVhZCwgcm91Z2huZXNzOiAwLjg4IH0pXG4gICAgICApO1xuICAgICAgc2xpcC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIHNsaXAucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBtZXNoID0gc2xpcDtcbiAgICB9XG5cbiAgICBjb25zdCBzcGF3blkgPSB5ICsgKGlzU3BoZXJlID8gc3BoZXJlUmFkaXVzIDogaGFsZkV4dGVudHMueSkgKyAwLjAxO1xuICAgIC8vIE9mZnNldCBjaGlsZCBHTEIgZG93biBieSBoYWxmRXh0ZW50cy55IHNvIG1lc2ggY2VudGVyIGFsaWducyB3aXRoIHJpZ2lkIGJvZHkgY2VudGVyXG4gICAgaWYgKGlzR2xiRnJhZ2lsZSkge1xuICAgICAgY29uc3Qgd3JhcHBlciA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgbWVzaC5wb3NpdGlvbi55ID0gLWhhbGZFeHRlbnRzLnk7XG4gICAgICB3cmFwcGVyLmFkZChtZXNoKTtcbiAgICAgIG1lc2ggPSB3cmFwcGVyO1xuICAgIH1cblxuICAgIG1lc2gucG9zaXRpb24uc2V0KHgsIHNwYXduWSwgeik7XG4gICAgdGhpcy5ncm91cC5hZGQobWVzaCk7XG5cbiAgICBjb25zdCByYkRlc2MgPSBSQVBJRVIuUmlnaWRCb2R5RGVzYy5keW5hbWljKClcbiAgICAgIC5zZXRUcmFuc2xhdGlvbih4LCBzcGF3blksIHopXG4gICAgICAuc2V0TGluZWFyRGFtcGluZygwLjM1KVxuICAgICAgLnNldEFuZ3VsYXJEYW1waW5nKDAuNDUpO1xuICAgIGNvbnN0IGJvZHkgPSB0aGlzLndvcmxkLmNyZWF0ZVJpZ2lkQm9keShyYkRlc2MpO1xuICAgIGNvbnN0IGNvbERlc2MgPSBpc1NwaGVyZVxuICAgICAgPyBSQVBJRVIuQ29sbGlkZXJEZXNjLmJhbGwoc3BoZXJlUmFkaXVzKS5zZXRSZXN0aXR1dGlvbigwLjU1KS5zZXREZW5zaXR5KDAuOClcbiAgICAgIDogUkFQSUVSLkNvbGxpZGVyRGVzYy5jdWJvaWQoaGFsZkV4dGVudHMueCwgaGFsZkV4dGVudHMueSwgaGFsZkV4dGVudHMueilcbiAgICAgICAgICAuc2V0UmVzdGl0dXRpb24oMC4yNSlcbiAgICAgICAgICAuc2V0RGVuc2l0eSgxLjEpO1xuICAgIGNvbERlc2Muc2V0Q29sbGlzaW9uR3JvdXBzKDB4MDAwNDAwMDUpOyAvLyBncm91cCA0LCBjb2xsaWRlcyB3aXRoIHdvcmxkICgxKSBhbmQgcHJvcHMgKDQpLCBOT1QgcGxheWVyIGNhcHN1bGUgKDIpXG4gICAgY29uc3QgY29sbGlkZXIgPSB0aGlzLndvcmxkLmNyZWF0ZUNvbGxpZGVyKGNvbERlc2MsIGJvZHkpO1xuXG4gICAgdGhpcy5wcm9wcy5wdXNoKHtcbiAgICAgIGlkOiBgcHJvcF8ke2tpbmR9XyR7aW5kZXh9YCxcbiAgICAgIGtpbmQsXG4gICAgICBtZXNoLFxuICAgICAgYm9keSxcbiAgICAgIGNvbGxpZGVyLFxuICAgICAgZnJhZ2lsZSxcbiAgICAgIGRyYWdnYWJsZSxcbiAgICAgIHBvaW50cyxcbiAgICAgIGJyb2tlbjogZmFsc2UsXG4gICAgICBrbm9ja2VkOiBmYWxzZSxcbiAgICAgIHNwYXduUG9zOiBuZXcgVEhSRUUuVmVjdG9yMyh4LCBzcGF3blksIHopLFxuICAgICAgc3Bhd25RdWF0OiBuZXcgVEhSRUUuUXVhdGVybmlvbigpLFxuICAgICAgc2V0dGxlVGltZXI6IDAuOCxcbiAgICAgIGxhc3RIaXRUaW1lOiAwLFxuICAgICAgc2hhcmRDb2xvcixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldEFsbFByb3BzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnByb3BzKSB7XG4gICAgICBwLmJyb2tlbiA9IGZhbHNlO1xuICAgICAgcC5rbm9ja2VkID0gZmFsc2U7XG4gICAgICBwLnNldHRsZVRpbWVyID0gMC44O1xuICAgICAgcC5tZXNoLnZpc2libGUgPSB0cnVlO1xuICAgICAgcC5jb2xsaWRlci5zZXRFbmFibGVkKHRydWUpO1xuICAgICAgcC5ib2R5LnNldEVuYWJsZWQodHJ1ZSk7XG4gICAgICBwLmJvZHkuc2V0VHJhbnNsYXRpb24oeyB4OiBwLnNwYXduUG9zLngsIHk6IHAuc3Bhd25Qb3MueSwgejogcC5zcGF3blBvcy56IH0sIHRydWUpO1xuICAgICAgcC5ib2R5LnNldFJvdGF0aW9uKHsgeDogMCwgeTogMCwgejogMCwgdzogMSB9LCB0cnVlKTtcbiAgICAgIHAuYm9keS5zZXRMaW52ZWwoeyB4OiAwLCB5OiAwLCB6OiAwIH0sIHRydWUpO1xuICAgICAgcC5ib2R5LnNldEFuZ3ZlbCh7IHg6IDAsIHk6IDAsIHo6IDAgfSwgdHJ1ZSk7XG4gICAgICBwLm1lc2gucG9zaXRpb24uY29weShwLnNwYXduUG9zKTtcbiAgICAgIHAubWVzaC5xdWF0ZXJuaW9uLmNvcHkocC5zcGF3blF1YXQpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zY3JhdGNoVGFyZ2V0cykge1xuICAgICAgcy5jb29sZG93biA9IDA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZVZpc3VhbHModGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBzcG90IG9mIHRoaXMuc2VjcmV0U3BvdHMpIHtcbiAgICAgIGlmIChzcG90Lm1hcmtlckdyb3VwKSB7XG4gICAgICAgIGNvbnN0IHN0YXIgPSBzcG90Lm1hcmtlckdyb3VwLmNoaWxkcmVuWzBdO1xuICAgICAgICBpZiAoc3Rhcikge1xuICAgICAgICAgIHN0YXIucm90YXRpb24ueSA9IHRpbWUgKiAxLjg7XG4gICAgICAgICAgc3Rhci5wb3NpdGlvbi55ID0gMC40MiArIE1hdGguc2luKHRpbWUgKiAyLjUpICogMC4wODtcbiAgICAgICAgICBzdGFyLnZpc2libGUgPSAhc3BvdC5mb3VuZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBiZWFtID0gc3BvdC5tYXJrZXJHcm91cC5jaGlsZHJlblsxXSBhcyBUSFJFRS5NZXNoIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAoYmVhbSkge1xuICAgICAgICAgIGNvbnN0IG1hdCA9IGJlYW0ubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gICAgICAgICAgbWF0Lm9wYWNpdHkgPSBzcG90LmZvdW5kID8gMC4wNSA6IDAuMTUgKyBNYXRoLnNpbih0aW1lICogMi4wKSAqIDAuMDQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgdHlwZSB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBIdW1hbkluZm8sIEh1bWFuU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIEh1bWFuQ29uZmlnIHtcbiAgbmFtZTogc3RyaW5nO1xuICBtb2RlbFVybDogc3RyaW5nO1xuICB3YXlwb2ludHM6IFRIUkVFLlZlY3RvcjNbXTtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgZm92UmFkOiBudW1iZXI7XG4gIHZpZXdEaXN0OiBudW1iZXI7XG59XG5cbmNsYXNzIEh1bWFuQWdlbnQge1xuICBwdWJsaWMgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHVibGljIHN0YXRlOiBIdW1hblN0YXRlID0gJ3BhdHJvbCc7XG4gIHB1YmxpYyBzdXNwaWNpb24gPSAwOyAvLyAwLi4xXG4gIHB1YmxpYyBwb3NpdGlvbiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHB1YmxpYyB5YXcgPSAwO1xuXG4gIHByaXZhdGUgbW9kZWw6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGlwUGl2b3Q6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGVhZFBpdm90OiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFybUw6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYXJtUjogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWdMOiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxlZ1I6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBjb25lTWVzaDogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBjb25lTWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgcHJpdmF0ZSByaW5nTWVzaDogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBiYWRnZVNwcml0ZTogVEhSRUUuU3ByaXRlO1xuICBwcml2YXRlIGJhZGdlQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBiYWRnZUN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJhZGdlVGV4OiBUSFJFRS5DYW52YXNUZXh0dXJlO1xuXG4gIHByaXZhdGUgd3BJbmRleCA9IDA7XG4gIHByaXZhdGUgcGF1c2VUaW1lciA9IDA7XG4gIHByaXZhdGUgaW52ZXN0aWdhdGVUYXJnZXQ6IFRIUkVFLlZlY3RvcjMgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpbnZlc3RpZ2F0ZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhbGVydExvc2VUaW1lciA9IDA7XG4gIHByaXZhdGUgd2Fsa1BoYXNlID0gMDtcbiAgcHJpdmF0ZSBsYXN0QmFkZ2VTdGF0ZSA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHNjZW5lOiBUSFJFRS5TY2VuZSxcbiAgICBwdWJsaWMgY2ZnOiBIdW1hbkNvbmZpZyxcbiAgICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXJcbiAgKSB7XG4gICAgdGhpcy5wb3NpdGlvbi5jb3B5KGNmZy53YXlwb2ludHNbMF0pO1xuICAgIHRoaXMuZ3JvdXAucG9zaXRpb24uY29weSh0aGlzLnBvc2l0aW9uKTtcbiAgICB0aGlzLmdyb3VwLm5hbWUgPSBgSHVtYW5fJHtjZmcubmFtZX1gO1xuICAgIHNjZW5lLmFkZCh0aGlzLmdyb3VwKTtcblxuICAgIC8vIEdyb3VuZCB2aXNpb24gY29uZSBzZWN0b3JcbiAgICBjb25zdCBzZWdzID0gMjI7XG4gICAgY29uc3QgaGFsZkZvdiA9IGNmZy5mb3ZSYWQgKiAwLjU7XG4gICAgY29uc3QgY29uZUdlbyA9IG5ldyBUSFJFRS5DaXJjbGVHZW9tZXRyeShjZmcudmlld0Rpc3QsIHNlZ3MsIE1hdGguUEkgKiAwLjUgLSBoYWxmRm92LCBjZmcuZm92UmFkKTtcbiAgICBjb25lR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICB0aGlzLmNvbmVNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZjdkZjk0LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjE2LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgIH0pO1xuICAgIHRoaXMuY29uZU1lc2ggPSBuZXcgVEhSRUUuTWVzaChjb25lR2VvLCB0aGlzLmNvbmVNYXQpO1xuICAgIHRoaXMuY29uZU1lc2gucG9zaXRpb24ueSA9IDAuMDI4O1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuY29uZU1lc2gpO1xuXG4gICAgY29uc3QgcmluZ0dlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMC40NSwgMC41NiwgMjApO1xuICAgIHJpbmdHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHRoaXMucmluZ01lc2ggPSBuZXcgVEhSRUUuTWVzaChyaW5nR2VvLCB0aGlzLmNvbmVNYXQpO1xuICAgIHRoaXMucmluZ01lc2gucG9zaXRpb24ueSA9IDAuMDM7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5yaW5nTWVzaCk7XG5cbiAgICAvLyBGbG9hdGluZyBzdGF0dXMgYmFkZ2UgKD8gLyAhKVxuICAgIHRoaXMuYmFkZ2VDYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICB0aGlzLmJhZGdlQ2FudmFzLndpZHRoID0gMTI4O1xuICAgIHRoaXMuYmFkZ2VDYW52YXMuaGVpZ2h0ID0gMTI4O1xuICAgIHRoaXMuYmFkZ2VDdHggPSB0aGlzLmJhZGdlQ2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICAgIHRoaXMuYmFkZ2VUZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZSh0aGlzLmJhZGdlQ2FudmFzKTtcbiAgICB0aGlzLmJhZGdlVGV4LmNvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLmJhZGdlU3ByaXRlID0gbmV3IFRIUkVFLlNwcml0ZShcbiAgICAgIG5ldyBUSFJFRS5TcHJpdGVNYXRlcmlhbCh7IG1hcDogdGhpcy5iYWRnZVRleCwgdHJhbnNwYXJlbnQ6IHRydWUsIGRlcHRoVGVzdDogZmFsc2UgfSlcbiAgICApO1xuICAgIHRoaXMuYmFkZ2VTcHJpdGUucG9zaXRpb24uc2V0KDAsIDIuMTUsIDApO1xuICAgIHRoaXMuYmFkZ2VTcHJpdGUuc2NhbGUuc2V0KDAuNTUsIDAuNTUsIDAuNTUpO1xuICAgIHRoaXMuYmFkZ2VTcHJpdGUudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuYmFkZ2VTcHJpdGUpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgbG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgICBjb25zdCBnbHRmID0gYXdhaXQgbG9hZGVyLmxvYWRBc3luYyh0aGlzLmNmZy5tb2RlbFVybCk7XG4gICAgY29uc3QgbW9kZWwgPSBnbHRmLnNjZW5lO1xuICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChtb2RlbCk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShib3gubWluLnkpKSB7XG4gICAgICBtb2RlbC5wb3NpdGlvbi55IC09IGJveC5taW4ueTtcbiAgICB9XG4gICAgbW9kZWwudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKChvYmogYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgIG9iai5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgb2JqLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMubW9kZWwgPSBtb2RlbDtcbiAgICB0aGlzLmdyb3VwLmFkZChtb2RlbCk7XG5cbiAgICB0aGlzLmhpcFBpdm90ID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdIaXBQaXZvdCcpID8/IG51bGw7XG4gICAgdGhpcy5oZWFkUGl2b3QgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0hlYWRQaXZvdCcpID8/IG51bGw7XG4gICAgdGhpcy5hcm1MID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdBcm1MJykgPz8gbnVsbDtcbiAgICB0aGlzLmFybVIgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0FybVInKSA/PyBudWxsO1xuICAgIHRoaXMubGVnTCA9IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnTGVnTCcpID8/IG51bGw7XG4gICAgdGhpcy5sZWdSID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdMZWdSJykgPz8gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBoZWFyTm9pc2UocG9zOiBUSFJFRS5WZWN0b3IzKTogdm9pZCB7XG4gICAgY29uc3QgZCA9IHRoaXMucG9zaXRpb24uZGlzdGFuY2VUbyhwb3MpO1xuICAgIGlmIChkIDwgNy41ICYmIHRoaXMuc3RhdGUgIT09ICdhbGVydGVkJykge1xuICAgICAgdGhpcy5pbnZlc3RpZ2F0ZVRhcmdldCA9IHBvcy5jbG9uZSgpO1xuICAgICAgdGhpcy5pbnZlc3RpZ2F0ZVRpbWVyID0gNC4yO1xuICAgICAgdGhpcy5zdGF0ZSA9ICdpbnZlc3RpZ2F0ZSc7XG4gICAgICB0aGlzLnN1c3BpY2lvbiA9IE1hdGgubWF4KHRoaXMuc3VzcGljaW9uLCAwLjQ1KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoKTogdm9pZCB7XG4gICAgdGhpcy5wb3NpdGlvbi5jb3B5KHRoaXMuY2ZnLndheXBvaW50c1swXSk7XG4gICAgdGhpcy5ncm91cC5wb3NpdGlvbi5jb3B5KHRoaXMucG9zaXRpb24pO1xuICAgIHRoaXMud3BJbmRleCA9IDA7XG4gICAgdGhpcy5zdGF0ZSA9ICdwYXRyb2wnO1xuICAgIHRoaXMuc3VzcGljaW9uID0gMDtcbiAgICB0aGlzLnBhdXNlVGltZXIgPSAwLjU7XG4gICAgdGhpcy5pbnZlc3RpZ2F0ZVRhcmdldCA9IG51bGw7XG4gICAgdGhpcy5hbGVydExvc2VUaW1lciA9IDA7XG4gICAgdGhpcy51cGRhdGVWaXN1YWxzKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKFxuICAgIGR0OiBudW1iZXIsXG4gICAga2l0dGVuUG9zOiBUSFJFRS5WZWN0b3IzLFxuICAgIGtpdHRlbkhpZGRlbjogYm9vbGVhbixcbiAgICBraXR0ZW5TbmVha2luZzogYm9vbGVhbixcbiAgICBraXR0ZW5PblJlc3RyaWN0ZWQ6IGJvb2xlYW4sXG4gICAga2l0dGVuSW5TYWZlWm9uZTogYm9vbGVhbixcbiAgICBoYXNMaW5lT2ZTaWdodDogKGZyb206IFRIUkVFLlZlY3RvcjMsIHRvOiBUSFJFRS5WZWN0b3IzKSA9PiBib29sZWFuXG4gICk6IHsgY2F1Z2h0OiBib29sZWFuOyBlc2NhcGVkOiBib29sZWFuIH0ge1xuICAgIGxldCBjYXVnaHQgPSBmYWxzZTtcbiAgICBsZXQgZXNjYXBlZCA9IGZhbHNlO1xuXG4gICAgY29uc3QgdG9LaXR0ZW4gPSBuZXcgVEhSRUUuVmVjdG9yMygpLnN1YlZlY3RvcnMoa2l0dGVuUG9zLCB0aGlzLnBvc2l0aW9uKTtcbiAgICB0b0tpdHRlbi55ID0gMDtcbiAgICBjb25zdCBkaXN0ID0gdG9LaXR0ZW4ubGVuZ3RoKCk7XG5cbiAgICAvLyBFZmZlY3RpdmUgdmlzaW9uIGRpc3RhbmNlIHNocmlua3Mgd2hlbiBzbmVha2luZ1xuICAgIGNvbnN0IGVmZmVjdGl2ZVJhbmdlID0ga2l0dGVuU25lYWtpbmcgPyB0aGlzLmNmZy52aWV3RGlzdCAqIDAuNDUgOiB0aGlzLmNmZy52aWV3RGlzdDtcbiAgICBsZXQgY2FuU2VlID0gZmFsc2U7XG5cbiAgICBpZiAoIWtpdHRlbkhpZGRlbiAmJiAha2l0dGVuSW5TYWZlWm9uZSAmJiBkaXN0IDwgZWZmZWN0aXZlUmFuZ2UpIHtcbiAgICAgIGNvbnN0IGZ3ZCA9IG5ldyBUSFJFRS5WZWN0b3IzKE1hdGguc2luKHRoaXMueWF3KSwgMCwgTWF0aC5jb3ModGhpcy55YXcpKTtcbiAgICAgIGNvbnN0IGRpciA9IGRpc3QgPiAwLjAwMSA/IHRvS2l0dGVuLmNsb25lKCkuZGl2aWRlU2NhbGFyKGRpc3QpIDogZndkO1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmFjb3MoVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGZ3ZC5kb3QoZGlyKSwgLTEsIDEpKTtcbiAgICAgIGNvbnN0IGluQ29uZSA9IGFuZ2xlIDw9IHRoaXMuY2ZnLmZvdlJhZCAqIDAuNSB8fCBkaXN0IDwgKGtpdHRlblNuZWFraW5nID8gMC44NSA6IDEuMzUpO1xuICAgICAgaWYgKGluQ29uZSkge1xuICAgICAgICBjb25zdCBleWVGcm9tID0gbmV3IFRIUkVFLlZlY3RvcjModGhpcy5wb3NpdGlvbi54LCAxLjUsIHRoaXMucG9zaXRpb24ueik7XG4gICAgICAgIGNvbnN0IHRhcmdldFRvID0gbmV3IFRIUkVFLlZlY3RvcjMoa2l0dGVuUG9zLngsIGtpdHRlblBvcy55ICsgMC4yNSwga2l0dGVuUG9zLnopO1xuICAgICAgICBjYW5TZWUgPSBoYXNMaW5lT2ZTaWdodChleWVGcm9tLCB0YXJnZXRUbyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGNhblNlZSkge1xuICAgICAgY29uc3QgcmF0ZSA9IGtpdHRlbk9uUmVzdHJpY3RlZCA/IDEuODUgOiBraXR0ZW5TbmVha2luZyA/IDAuNDIgOiAwLjcyO1xuICAgICAgdGhpcy5zdXNwaWNpb24gPSBNYXRoLm1pbigxLCB0aGlzLnN1c3BpY2lvbiArIHJhdGUgKiBkdCk7XG4gICAgICB0aGlzLmFsZXJ0TG9zZVRpbWVyID0gMy41O1xuICAgICAgaWYgKHRoaXMuc3VzcGljaW9uID49IDEgJiYgdGhpcy5zdGF0ZSAhPT0gJ2FsZXJ0ZWQnKSB7XG4gICAgICAgIHRoaXMuc3RhdGUgPSAnYWxlcnRlZCc7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnaHVtYW5fYWxlcnQnLCAwLjA4LCA0MDApO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN1c3BpY2lvbiA+IDAuMzUgJiYgdGhpcy5zdGF0ZSA9PT0gJ3BhdHJvbCcpIHtcbiAgICAgICAgdGhpcy5zdGF0ZSA9ICdpbnZlc3RpZ2F0ZSc7XG4gICAgICAgIHRoaXMuaW52ZXN0aWdhdGVUYXJnZXQgPSBraXR0ZW5Qb3MuY2xvbmUoKTtcbiAgICAgICAgdGhpcy5pbnZlc3RpZ2F0ZVRpbWVyID0gMy4wO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodGhpcy5zdGF0ZSA9PT0gJ2FsZXJ0ZWQnKSB7XG4gICAgICAgIHRoaXMuYWxlcnRMb3NlVGltZXIgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLmFsZXJ0TG9zZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnN0YXRlID0gJ3BhdHJvbCc7XG4gICAgICAgICAgdGhpcy5zdXNwaWNpb24gPSAwLjEyO1xuICAgICAgICAgIGVzY2FwZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN1c3BpY2lvbiA9IE1hdGgubWF4KDAsIHRoaXMuc3VzcGljaW9uIC0gMC4zOCAqIGR0KTtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUgPT09ICdpbnZlc3RpZ2F0ZScpIHtcbiAgICAgICAgICB0aGlzLmludmVzdGlnYXRlVGltZXIgLT0gZHQ7XG4gICAgICAgICAgaWYgKHRoaXMuaW52ZXN0aWdhdGVUaW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnN0YXRlID0gJ3BhdHJvbCc7XG4gICAgICAgICAgICB0aGlzLmludmVzdGlnYXRlVGFyZ2V0ID0gbnVsbDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZXRlcm1pbmUgc3RlZXJpbmcgdGFyZ2V0XG4gICAgbGV0IHRhcmdldFBvczogVEhSRUUuVmVjdG9yMyB8IG51bGwgPSBudWxsO1xuICAgIGxldCBtb3ZlU3BlZWQgPSB0aGlzLmNmZy5zcGVlZDtcblxuICAgIGlmICh0aGlzLnN0YXRlID09PSAnYWxlcnRlZCcpIHtcbiAgICAgIHRhcmdldFBvcyA9IGtpdHRlblBvcztcbiAgICAgIG1vdmVTcGVlZCA9IHRoaXMuY2ZnLnNwZWVkICogMS42NTtcbiAgICAgIGlmIChkaXN0IDwgMS4wNSAmJiBNYXRoLmFicyhraXR0ZW5Qb3MueSAtIHRoaXMucG9zaXRpb24ueSkgPCAxLjM1KSB7XG4gICAgICAgIGNhdWdodCA9IHRydWU7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlID09PSAnaW52ZXN0aWdhdGUnICYmIHRoaXMuaW52ZXN0aWdhdGVUYXJnZXQpIHtcbiAgICAgIHRhcmdldFBvcyA9IHRoaXMuaW52ZXN0aWdhdGVUYXJnZXQ7XG4gICAgICBtb3ZlU3BlZWQgPSB0aGlzLmNmZy5zcGVlZCAqIDEuMTU7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0aGlzLnBhdXNlVGltZXIgPiAwKSB7XG4gICAgICAgIHRoaXMucGF1c2VUaW1lciAtPSBkdDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRhcmdldFBvcyA9IHRoaXMuY2ZnLndheXBvaW50c1t0aGlzLndwSW5kZXhdO1xuICAgICAgfVxuICAgIH1cblxuICAgIGxldCBtb3ZpbmcgPSBmYWxzZTtcbiAgICBpZiAodGFyZ2V0UG9zKSB7XG4gICAgICBjb25zdCBkeCA9IHRhcmdldFBvcy54IC0gdGhpcy5wb3NpdGlvbi54O1xuICAgICAgY29uc3QgZHogPSB0YXJnZXRQb3MueiAtIHRoaXMucG9zaXRpb24uejtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KGR4LCBkeik7XG4gICAgICBpZiAoZCA+IDAuMjUpIHtcbiAgICAgICAgbW92aW5nID0gdHJ1ZTtcbiAgICAgICAgY29uc3Qgc3RlcCA9IE1hdGgubWluKGQsIG1vdmVTcGVlZCAqIGR0KTtcbiAgICAgICAgdGhpcy5wb3NpdGlvbi54ICs9IChkeCAvIGQpICogc3RlcDtcbiAgICAgICAgdGhpcy5wb3NpdGlvbi56ICs9IChkeiAvIGQpICogc3RlcDtcbiAgICAgICAgY29uc3QgZGVzaXJlZFlhdyA9IE1hdGguYXRhbjIoZHgsIGR6KTtcbiAgICAgICAgbGV0IGRpZmYgPSBkZXNpcmVkWWF3IC0gdGhpcy55YXc7XG4gICAgICAgIHdoaWxlIChkaWZmID4gTWF0aC5QSSkgZGlmZiAtPSBNYXRoLlBJICogMjtcbiAgICAgICAgd2hpbGUgKGRpZmYgPCAtTWF0aC5QSSkgZGlmZiArPSBNYXRoLlBJICogMjtcbiAgICAgICAgdGhpcy55YXcgKz0gZGlmZiAqIE1hdGgubWluKDEsIDcuNSAqIGR0KTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZSA9PT0gJ3BhdHJvbCcpIHtcbiAgICAgICAgdGhpcy53cEluZGV4ID0gKHRoaXMud3BJbmRleCArIDEpICUgdGhpcy5jZmcud2F5cG9pbnRzLmxlbmd0aDtcbiAgICAgICAgdGhpcy5wYXVzZVRpbWVyID0gMS40ICsgTWF0aC5yYW5kb20oKSAqIDEuMjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmdyb3VwLnBvc2l0aW9uLmNvcHkodGhpcy5wb3NpdGlvbik7XG4gICAgdGhpcy5ncm91cC5yb3RhdGlvbi55ID0gdGhpcy55YXc7XG5cbiAgICB0aGlzLmFuaW1hdGVMaW1icyhkdCwgbW92aW5nKTtcbiAgICB0aGlzLnVwZGF0ZVZpc3VhbHMoKTtcblxuICAgIHJldHVybiB7IGNhdWdodCwgZXNjYXBlZCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlTGltYnMoZHQ6IG51bWJlciwgbW92aW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm1vZGVsKSByZXR1cm47XG4gICAgaWYgKG1vdmluZykge1xuICAgICAgdGhpcy53YWxrUGhhc2UgKz0gZHQgKiAodGhpcy5zdGF0ZSA9PT0gJ2FsZXJ0ZWQnID8gMTEgOiA2LjUpO1xuICAgIH1cbiAgICBjb25zdCBzd2luZyA9IG1vdmluZyA/IE1hdGguc2luKHRoaXMud2Fsa1BoYXNlKSAqICh0aGlzLnN0YXRlID09PSAnYWxlcnRlZCcgPyAwLjY1IDogMC40MikgOiAwO1xuXG4gICAgaWYgKHRoaXMubGVnTCAmJiB0aGlzLmxlZ1IpIHtcbiAgICAgIHRoaXMubGVnTC5yb3RhdGlvbi54ID0gc3dpbmc7XG4gICAgICB0aGlzLmxlZ1Iucm90YXRpb24ueCA9IC1zd2luZztcbiAgICB9XG4gICAgaWYgKHRoaXMuYXJtTCAmJiB0aGlzLmFybVIpIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlID09PSAnYWxlcnRlZCcpIHtcbiAgICAgICAgLy8gV2F2aW5nIGFybXMgaW4gcGxheWZ1bCBcInNob28hXCIgZ2VzdHVyZVxuICAgICAgICB0aGlzLmFybUwucm90YXRpb24ueCA9IC0xLjYgKyBNYXRoLnNpbih0aGlzLndhbGtQaGFzZSAqIDEuNCkgKiAwLjQ1O1xuICAgICAgICB0aGlzLmFybVIucm90YXRpb24ueCA9IC0xLjYgLSBNYXRoLnNpbih0aGlzLndhbGtQaGFzZSAqIDEuNCkgKiAwLjQ1O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hcm1MLnJvdGF0aW9uLnggPSAtc3dpbmcgKiAwLjc7XG4gICAgICAgIHRoaXMuYXJtUi5yb3RhdGlvbi54ID0gc3dpbmcgKiAwLjc7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLmhpcFBpdm90KSB7XG4gICAgICB0aGlzLmhpcFBpdm90LnBvc2l0aW9uLnkgPSAwLjg0ICsgKG1vdmluZyA/IE1hdGguYWJzKE1hdGguc2luKHRoaXMud2Fsa1BoYXNlKSkgKiAwLjAzIDogMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmhlYWRQaXZvdCkge1xuICAgICAgdGhpcy5oZWFkUGl2b3Qucm90YXRpb24ueSA9IHRoaXMuc3RhdGUgPT09ICdpbnZlc3RpZ2F0ZScgPyBNYXRoLnNpbihwZXJmb3JtYW5jZS5ub3coKSAqIDAuMDA1KSAqIDAuMzUgOiAwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVmlzdWFscygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZSA9PT0gJ2FsZXJ0ZWQnKSB7XG4gICAgICB0aGlzLmNvbmVNYXQuY29sb3Iuc2V0SGV4KDB4ZWY0NDM4KTtcbiAgICAgIHRoaXMuY29uZU1hdC5vcGFjaXR5ID0gMC4zMjtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3VzcGljaW9uID4gMC4yNSkge1xuICAgICAgdGhpcy5jb25lTWF0LmNvbG9yLnNldEhleCgweGY3YTgyOCk7XG4gICAgICB0aGlzLmNvbmVNYXQub3BhY2l0eSA9IDAuMjU7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29uZU1hdC5jb2xvci5zZXRIZXgoMHhmN2UzOWMpO1xuICAgICAgdGhpcy5jb25lTWF0Lm9wYWNpdHkgPSAwLjE0O1xuICAgIH1cblxuICAgIGNvbnN0IGJhZGdlS2V5ID1cbiAgICAgIHRoaXMuc3RhdGUgPT09ICdhbGVydGVkJ1xuICAgICAgICA/ICchJ1xuICAgICAgICA6IHRoaXMuc3VzcGljaW9uID4gMC4yOFxuICAgICAgICA/ICc/J1xuICAgICAgICA6ICcnO1xuXG4gICAgdGhpcy5iYWRnZVNwcml0ZS52aXNpYmxlID0gYmFkZ2VLZXkgIT09ICcnO1xuICAgIGlmIChiYWRnZUtleSAmJiBiYWRnZUtleSAhPT0gdGhpcy5sYXN0QmFkZ2VTdGF0ZSkge1xuICAgICAgdGhpcy5sYXN0QmFkZ2VTdGF0ZSA9IGJhZGdlS2V5O1xuICAgICAgY29uc3QgY3R4ID0gdGhpcy5iYWRnZUN0eDtcbiAgICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgMTI4LCAxMjgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyg2NCwgNjQsIDUyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYmFkZ2VLZXkgPT09ICchJyA/ICcjZTUzOTM1JyA6ICcjZjU5ZTBiJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gODtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmOGViJztcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguZm9udCA9ICdib2xkIDc0cHggc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYmFkZ2VLZXksIDY0LCA2OCk7XG4gICAgICB0aGlzLmJhZGdlVGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB9XG4gIH1cbn1cblxuZXhwb3J0IGNsYXNzIEh1bWFuTWFuYWdlciB7XG4gIHByaXZhdGUgYWdlbnRzOiBIdW1hbkFnZW50W10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogVEhSRUUuU2NlbmUsIGF1ZGlvOiBBdWRpb01hbmFnZXIpIHtcbiAgICBjb25zdCBtYXlhID0gbmV3IEh1bWFuQWdlbnQoXG4gICAgICBzY2VuZSxcbiAgICAgIHtcbiAgICAgICAgbmFtZTogJ01heWEnLFxuICAgICAgICBtb2RlbFVybDogJ2Fzc2V0cy9tb2RlbHMvaHVtYW5fbWF5YS5nbGInLFxuICAgICAgICB3YXlwb2ludHM6IFtcbiAgICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMygzLjIsIDAsIDUuNSksXG4gICAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoLTIuNSwgMCwgNy4yKSxcbiAgICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMygtOC41LCAwLCA2LjIpLFxuICAgICAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKC04LjgsIDAsIC00LjUpLFxuICAgICAgICBdLFxuICAgICAgICBzcGVlZDogMS41LFxuICAgICAgICBmb3ZSYWQ6ICg3NiAqIE1hdGguUEkpIC8gMTgwLFxuICAgICAgICB2aWV3RGlzdDogNi4wLFxuICAgICAgfSxcbiAgICAgIGF1ZGlvXG4gICAgKTtcblxuICAgIGNvbnN0IGxlbyA9IG5ldyBIdW1hbkFnZW50KFxuICAgICAgc2NlbmUsXG4gICAgICB7XG4gICAgICAgIG5hbWU6ICdMZW8nLFxuICAgICAgICBtb2RlbFVybDogJ2Fzc2V0cy9tb2RlbHMvaHVtYW5fbGVvLmdsYicsXG4gICAgICAgIHdheXBvaW50czogW1xuICAgICAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKDYuMiwgMCwgLTUuMiksXG4gICAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoMy4yLCAwLCAtMi44KSxcbiAgICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMyg5LjIsIDAsIC0xLjgpLFxuICAgICAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKDguNSwgMCwgLTYuNSksXG4gICAgICAgIF0sXG4gICAgICAgIHNwZWVkOiAxLjQ1LFxuICAgICAgICBmb3ZSYWQ6ICg3NiAqIE1hdGguUEkpIC8gMTgwLFxuICAgICAgICB2aWV3RGlzdDogNS44LFxuICAgICAgfSxcbiAgICAgIGF1ZGlvXG4gICAgKTtcblxuICAgIHRoaXMuYWdlbnRzLnB1c2gobWF5YSwgbGVvKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkQWxsKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKHRoaXMuYWdlbnRzLm1hcCgoYSkgPT4gYS5sb2FkKCkpKTtcbiAgfVxuXG4gIHB1YmxpYyBub3RpZnlOb2lzZShwb3M6IFRIUkVFLlZlY3RvcjMpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hZ2VudHMpIHtcbiAgICAgIGEuaGVhck5vaXNlKHBvcyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2V0KCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYSBvZiB0aGlzLmFnZW50cykgYS5yZXNldCgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShcbiAgICBkdDogbnVtYmVyLFxuICAgIGtpdHRlblBvczogVEhSRUUuVmVjdG9yMyxcbiAgICBraXR0ZW5IaWRkZW46IGJvb2xlYW4sXG4gICAga2l0dGVuU25lYWtpbmc6IGJvb2xlYW4sXG4gICAga2l0dGVuT25SZXN0cmljdGVkOiBib29sZWFuLFxuICAgIGtpdHRlbkluU2FmZVpvbmU6IGJvb2xlYW4sXG4gICAgaGFzTGluZU9mU2lnaHQ6IChmcm9tOiBUSFJFRS5WZWN0b3IzLCB0bzogVEhSRUUuVmVjdG9yMykgPT4gYm9vbGVhblxuICApOiB7IGNhdWdodDogYm9vbGVhbjsgZXNjYXBlZDogYm9vbGVhbiB9IHtcbiAgICBsZXQgY2F1Z2h0ID0gZmFsc2U7XG4gICAgbGV0IGVzY2FwZWQgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGEgb2YgdGhpcy5hZ2VudHMpIHtcbiAgICAgIGNvbnN0IHJlcyA9IGEudXBkYXRlKFxuICAgICAgICBkdCxcbiAgICAgICAga2l0dGVuUG9zLFxuICAgICAgICBraXR0ZW5IaWRkZW4sXG4gICAgICAgIGtpdHRlblNuZWFraW5nLFxuICAgICAgICBraXR0ZW5PblJlc3RyaWN0ZWQsXG4gICAgICAgIGtpdHRlbkluU2FmZVpvbmUsXG4gICAgICAgIGhhc0xpbmVPZlNpZ2h0XG4gICAgICApO1xuICAgICAgaWYgKHJlcy5jYXVnaHQpIGNhdWdodCA9IHRydWU7XG4gICAgICBpZiAocmVzLmVzY2FwZWQpIGVzY2FwZWQgPSB0cnVlO1xuICAgIH1cbiAgICByZXR1cm4geyBjYXVnaHQsIGVzY2FwZWQgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRJbmZvKCk6IEh1bWFuSW5mb1tdIHtcbiAgICByZXR1cm4gdGhpcy5hZ2VudHMubWFwKChhKSA9PiAoe1xuICAgICAgbmFtZTogYS5jZmcubmFtZSxcbiAgICAgIHN0YXRlOiBhLnN0YXRlLFxuICAgICAgc3VzcGljaW9uOiBOdW1iZXIoYS5zdXNwaWNpb24udG9GaXhlZCgyKSksXG4gICAgICB4OiBOdW1iZXIoYS5wb3NpdGlvbi54LnRvRml4ZWQoMikpLFxuICAgICAgejogTnVtYmVyKGEucG9zaXRpb24uei50b0ZpeGVkKDIpKSxcbiAgICB9KSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgUkFQSUVSIGZyb20gJ0BkaW1mb3JnZS9yYXBpZXIzZC1jb21wYXQnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHR5cGUgeyBBdWRpb01hbmFnZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgUGFydGljbGVTeXN0ZW0gfSBmcm9tICcuL3BhcnRpY2xlcyc7XG5pbXBvcnQgdHlwZSB7IENsaW1iYWJsZUJveCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEtpdHRlbklucHV0IHtcbiAgbW92ZVg6IG51bWJlcjsgLy8gLTEuLjEgcmlnaHRcbiAgbW92ZVo6IG51bWJlcjsgLy8gLTEuLjEgZm9yd2FyZFxuICBqdW1wUHJlc3NlZDogYm9vbGVhbjtcbiAgc25lYWtIZWxkOiBib29sZWFuO1xuICBzd2F0UHJlc3NlZDogYm9vbGVhbjtcbiAgbWVvd1ByZXNzZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBLaXR0ZW5Db250cm9sbGVyIHtcbiAgcHVibGljIGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyBwb3NpdGlvbiA9IG5ldyBUSFJFRS5WZWN0b3IzKC00LjUsIDAuMDIsIDIuMik7XG4gIHB1YmxpYyB2ZWxvY2l0eSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHB1YmxpYyB5YXcgPSBNYXRoLlBJICogMC4xNTtcbiAgcHVibGljIGdyb3VuZGVkID0gdHJ1ZTtcbiAgcHVibGljIHNuZWFraW5nID0gZmFsc2U7XG4gIHB1YmxpYyBzd2F0VGltZXIgPSAwO1xuICBwdWJsaWMgbW91dGhBbmNob3IgPSBuZXcgVEhSRUUuT2JqZWN0M0QoKTtcblxuICBwcml2YXRlIG1vZGVsUm9vdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBib2R5UGl2b3Q6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGVhZFBpdm90OiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRhaWxQaXZvdDogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0YWlsVGlwUGl2b3Q6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVnRkw6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVnRlI6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVnQkw6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVnQlI6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hhZG93QmxvYjogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBzd2F0QXJjOiBUSFJFRS5NZXNoO1xuXG4gIHByaXZhdGUgY29udHJvbGxlcjogUkFQSUVSLktpbmVtYXRpY0NoYXJhY3RlckNvbnRyb2xsZXI7XG4gIHByaXZhdGUgYm9keTogUkFQSUVSLlJpZ2lkQm9keTtcbiAgcHJpdmF0ZSBjb2xsaWRlcjogUkFQSUVSLkNvbGxpZGVyO1xuXG4gIHByaXZhdGUgd2Fsa1BoYXNlID0gMDtcbiAgcHJpdmF0ZSBpZGxlUGhhc2UgPSAwO1xuICBwcml2YXRlIGNveW90ZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBqdW1wQnVmZmVyVGltZXIgPSAwO1xuICBwcml2YXRlIHdhc0dyb3VuZGVkID0gdHJ1ZTtcbiAgcHJpdmF0ZSBzdGVwRHVzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBoYXBweVB1cnJUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSByZWFkb25seSByYWRpdXMgPSAwLjIxO1xuICBwcml2YXRlIHJlYWRvbmx5IGhhbGZIZWlnaHQgPSAwLjEyO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHNjZW5lOiBUSFJFRS5TY2VuZSxcbiAgICBwcml2YXRlIHdvcmxkOiBSQVBJRVIuV29ybGQsXG4gICAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyLFxuICAgIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVN5c3RlbVxuICApIHtcbiAgICB0aGlzLmdyb3VwLm5hbWUgPSAnS2l0dGVuJztcbiAgICB0aGlzLmdyb3VwLnBvc2l0aW9uLmNvcHkodGhpcy5wb3NpdGlvbik7XG4gICAgc2NlbmUuYWRkKHRoaXMuZ3JvdXApO1xuXG4gICAgdGhpcy5tb3V0aEFuY2hvci5wb3NpdGlvbi5zZXQoMCwgMC4yNywgMC4zNik7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5tb3V0aEFuY2hvcik7XG5cbiAgICAvLyBDdXRlIGN1cnZlZCBwYXctc3dpcGUgYXJjIGZvciB2aXN1YWwgZmVlZGJhY2tcbiAgICBjb25zdCBhcmNHZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KDAuMjgsIDAuNDIsIDE0LCAxLCAtMC45LCAxLjgpO1xuICAgIGFyY0dlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgY29uc3QgYXJjTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZjZkYyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC43MixcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnN3YXRBcmMgPSBuZXcgVEhSRUUuTWVzaChhcmNHZW8sIGFyY01hdCk7XG4gICAgdGhpcy5zd2F0QXJjLnBvc2l0aW9uLnNldCgwLCAwLjI4LCAwLjM1KTtcbiAgICB0aGlzLnN3YXRBcmMudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuc3dhdEFyYyk7XG5cbiAgICAvLyBTb2Z0IGdyb3VuZGVkIHNoYWRvdyBkaXNjIHByb2plY3RlZCBvbnRvIHRoZSBzdXJmYWNlIGRpcmVjdGx5IGJlbG93IHRoZSBraXR0ZW5cbiAgICBjb25zdCBzaGFkb3dHZW8gPSBuZXcgVEhSRUUuQ2lyY2xlR2VvbWV0cnkoMC4yOCwgMTYpO1xuICAgIHNoYWRvd0dlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgY29uc3Qgc2hhZG93TWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDJhMTgwZCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC4yOCxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuc2hhZG93QmxvYiA9IG5ldyBUSFJFRS5NZXNoKHNoYWRvd0dlbywgc2hhZG93TWF0KTtcbiAgICB0aGlzLnNoYWRvd0Jsb2IucG9zaXRpb24ueSA9IDAuMDE1O1xuICAgIHNjZW5lLmFkZCh0aGlzLnNoYWRvd0Jsb2IpO1xuXG4gICAgdGhpcy5jb250cm9sbGVyID0gdGhpcy53b3JsZC5jcmVhdGVDaGFyYWN0ZXJDb250cm9sbGVyKDAuMDIpO1xuICAgIHRoaXMuY29udHJvbGxlci5lbmFibGVBdXRvc3RlcCgwLjI2LCAwLjE0LCB0cnVlKTtcbiAgICB0aGlzLmNvbnRyb2xsZXIuZW5hYmxlU25hcFRvR3JvdW5kKDAuMjQpO1xuICAgIHRoaXMuY29udHJvbGxlci5zZXRNYXhTbG9wZUNsaW1iQW5nbGUoKDQ4ICogTWF0aC5QSSkgLyAxODApO1xuICAgIHRoaXMuY29udHJvbGxlci5zZXRNaW5TbG9wZVNsaWRlQW5nbGUoKDU1ICogTWF0aC5QSSkgLyAxODApO1xuXG4gICAgY29uc3QgcmJEZXNjID0gUkFQSUVSLlJpZ2lkQm9keURlc2Mua2luZW1hdGljUG9zaXRpb25CYXNlZCgpLnNldFRyYW5zbGF0aW9uKFxuICAgICAgdGhpcy5wb3NpdGlvbi54LFxuICAgICAgdGhpcy5wb3NpdGlvbi55ICsgdGhpcy5yYWRpdXMgKyB0aGlzLmhhbGZIZWlnaHQsXG4gICAgICB0aGlzLnBvc2l0aW9uLnpcbiAgICApO1xuICAgIHRoaXMuYm9keSA9IHRoaXMud29ybGQuY3JlYXRlUmlnaWRCb2R5KHJiRGVzYyk7XG4gICAgY29uc3QgY29sRGVzYyA9IFJBUElFUi5Db2xsaWRlckRlc2MuY2Fwc3VsZSh0aGlzLmhhbGZIZWlnaHQsIHRoaXMucmFkaXVzKVxuICAgICAgLnNldENvbGxpc2lvbkdyb3VwcygweDAwMDIwMDAxKTsgLy8gZ3JvdXAgMiAocGxheWVyKSwgY29sbGlkZXMgd2l0aCBncm91cCAxICh3b3JsZC9zdGF0aWMpXG4gICAgdGhpcy5jb2xsaWRlciA9IHRoaXMud29ybGQuY3JlYXRlQ29sbGlkZXIoY29sRGVzYywgdGhpcy5ib2R5KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkTW9kZWwoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgbG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgICBjb25zdCBnbHRmID0gYXdhaXQgbG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9raXR0ZW4uZ2xiJyk7XG4gICAgY29uc3QgbW9kZWwgPSBnbHRmLnNjZW5lO1xuXG4gICAgLy8gR3JvdW5kIHRoZSBtb2RlbCBzbyBmZWV0IHJlc3QgY2xlYW5seSBhdCB5ID0gMFxuICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChtb2RlbCk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShib3gubWluLnkpKSB7XG4gICAgICBtb2RlbC5wb3NpdGlvbi55IC09IGJveC5taW4ueTtcbiAgICB9XG5cbiAgICBtb2RlbC50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGVsUm9vdCA9IG1vZGVsO1xuICAgIHRoaXMuZ3JvdXAuYWRkKG1vZGVsKTtcblxuICAgIHRoaXMuYm9keVBpdm90ID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdCb2R5UGl2b3QnKSA/PyBudWxsO1xuICAgIHRoaXMuaGVhZFBpdm90ID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdIZWFkUGl2b3QnKSA/PyBudWxsO1xuICAgIHRoaXMudGFpbFBpdm90ID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdUYWlsUGl2b3QnKSA/PyBudWxsO1xuICAgIHRoaXMudGFpbFRpcFBpdm90ID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdUYWlsVGlwUGl2b3QnKSA/PyBudWxsO1xuICAgIHRoaXMubGVnRkwgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0xlZ0ZMJykgPz8gbnVsbDtcbiAgICB0aGlzLmxlZ0ZSID0gbW9kZWwuZ2V0T2JqZWN0QnlOYW1lKCdMZWdGUicpID8/IG51bGw7XG4gICAgdGhpcy5sZWdCTCA9IG1vZGVsLmdldE9iamVjdEJ5TmFtZSgnTGVnQkwnKSA/PyBudWxsO1xuICAgIHRoaXMubGVnQlIgPSBtb2RlbC5nZXRPYmplY3RCeU5hbWUoJ0xlZ0JSJykgPz8gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyB0ZWxlcG9ydChwb3M6IFRIUkVFLlZlY3RvcjMsIHlhdz86IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucG9zaXRpb24uY29weShwb3MpO1xuICAgIHRoaXMudmVsb2NpdHkuc2V0KDAsIDAsIDApO1xuICAgIGlmICh5YXcgIT09IHVuZGVmaW5lZCkgdGhpcy55YXcgPSB5YXc7XG4gICAgdGhpcy5ib2R5LnNldE5leHRLaW5lbWF0aWNUcmFuc2xhdGlvbih7XG4gICAgICB4OiB0aGlzLnBvc2l0aW9uLngsXG4gICAgICB5OiB0aGlzLnBvc2l0aW9uLnkgKyB0aGlzLnJhZGl1cyArIHRoaXMuaGFsZkhlaWdodCxcbiAgICAgIHo6IHRoaXMucG9zaXRpb24ueixcbiAgICB9KTtcbiAgICB0aGlzLmJvZHkuc2V0VHJhbnNsYXRpb24oXG4gICAgICB7XG4gICAgICAgIHg6IHRoaXMucG9zaXRpb24ueCxcbiAgICAgICAgeTogdGhpcy5wb3NpdGlvbi55ICsgdGhpcy5yYWRpdXMgKyB0aGlzLmhhbGZIZWlnaHQsXG4gICAgICAgIHo6IHRoaXMucG9zaXRpb24ueixcbiAgICAgIH0sXG4gICAgICB0cnVlXG4gICAgKTtcbiAgICB0aGlzLmdyb3VwLnBvc2l0aW9uLmNvcHkodGhpcy5wb3NpdGlvbik7XG4gICAgdGhpcy5ncm91cC5yb3RhdGlvbi55ID0gdGhpcy55YXc7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclN3YXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3dhdFRpbWVyID4gMC4xMikgcmV0dXJuO1xuICAgIHRoaXMuc3dhdFRpbWVyID0gMC4yODtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N3YXQnLCAwLjEyLCA5MCk7XG4gICAgLy8gU21hbGwgZm9yd2FyZCBsdW5nZSBpZiBtaWQtYWlyIG9yIHN0YW5kaW5nXG4gICAgY29uc3QgZndkWCA9IE1hdGguc2luKHRoaXMueWF3KTtcbiAgICBjb25zdCBmd2RaID0gTWF0aC5jb3ModGhpcy55YXcpO1xuICAgIHRoaXMudmVsb2NpdHkueCArPSBmd2RYICogMS44O1xuICAgIHRoaXMudmVsb2NpdHkueiArPSBmd2RaICogMS44O1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJIYXBweVB1cnIoKTogdm9pZCB7XG4gICAgdGhpcy5oYXBweVB1cnJUaW1lciA9IDEuMjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3B1cnInLCAwLjA0LCA1MDApO1xuICB9XG5cbiAgcHVibGljIGdldFN3YXRPcmlnaW4oKTogVEhSRUUuVmVjdG9yMyB7XG4gICAgcmV0dXJuIG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgdGhpcy5wb3NpdGlvbi54ICsgTWF0aC5zaW4odGhpcy55YXcpICogMC41NSxcbiAgICAgIHRoaXMucG9zaXRpb24ueSArICh0aGlzLnNuZWFraW5nID8gMC4yMiA6IDAuMzQpLFxuICAgICAgdGhpcy5wb3NpdGlvbi56ICsgTWF0aC5jb3ModGhpcy55YXcpICogMC41NVxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgaXNIaWRkZW5VbmRlckZ1cm5pdHVyZShib3hlczogQ2xpbWJhYmxlQm94W10pOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc25lYWtpbmcpIHJldHVybiBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGIgb2YgYm94ZXMpIHtcbiAgICAgIGlmIChcbiAgICAgICAgYi5oaWRlQ2xlYXJhbmNlWSAhPT0gdW5kZWZpbmVkICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueCA+PSBiLm1pblggLSAwLjE1ICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueCA8PSBiLm1heFggKyAwLjE1ICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueiA+PSBiLm1pblogLSAwLjE1ICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueiA8PSBiLm1heFogKyAwLjE1ICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueSA8IGIuaGlkZUNsZWFyYW5jZVlcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHVibGljIGlzT25SZXN0cmljdGVkU3VyZmFjZShib3hlczogQ2xpbWJhYmxlQm94W10pOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5wb3NpdGlvbi55IDwgMC43MikgcmV0dXJuIGZhbHNlO1xuICAgIGZvciAoY29uc3QgYiBvZiBib3hlcykge1xuICAgICAgaWYgKFxuICAgICAgICBiLnJlc3RyaWN0ZWQgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi54ID49IGIubWluWCAtIDAuMSAmJlxuICAgICAgICB0aGlzLnBvc2l0aW9uLnggPD0gYi5tYXhYICsgMC4xICYmXG4gICAgICAgIHRoaXMucG9zaXRpb24ueiA+PSBiLm1pblogLSAwLjEgJiZcbiAgICAgICAgdGhpcy5wb3NpdGlvbi56IDw9IGIubWF4WiArIDAuMSAmJlxuICAgICAgICBNYXRoLmFicyh0aGlzLnBvc2l0aW9uLnkgLSBiLm1heFkpIDwgMC4zNVxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIsIGNhbWVyYVlhdzogbnVtYmVyLCBpbnB1dDogS2l0dGVuSW5wdXQpOiB2b2lkIHtcbiAgICB0aGlzLnNuZWFraW5nID0gaW5wdXQuc25lYWtIZWxkO1xuXG4gICAgaWYgKGlucHV0Lm1lb3dQcmVzc2VkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNZW93KCk7XG4gICAgfVxuICAgIGlmIChpbnB1dC5zd2F0UHJlc3NlZCkge1xuICAgICAgdGhpcy50cmlnZ2VyU3dhdCgpO1xuICAgIH1cblxuICAgIGlmIChpbnB1dC5qdW1wUHJlc3NlZCkge1xuICAgICAgdGhpcy5qdW1wQnVmZmVyVGltZXIgPSAwLjE0O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmp1bXBCdWZmZXJUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuanVtcEJ1ZmZlclRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmdyb3VuZGVkKSB7XG4gICAgICB0aGlzLmNveW90ZVRpbWVyID0gMC4xNDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb3lvdGVUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuY295b3RlVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gQ2FtZXJhLXJlbGF0aXZlIG1vdmVtZW50IGRpcmVjdGlvblxuICAgIGNvbnN0IGNhbUZ3ZFggPSAtTWF0aC5zaW4oY2FtZXJhWWF3KTtcbiAgICBjb25zdCBjYW1Gd2RaID0gLU1hdGguY29zKGNhbWVyYVlhdyk7XG4gICAgY29uc3QgY2FtUmlnaHRYID0gTWF0aC5jb3MoY2FtZXJhWWF3KTtcbiAgICBjb25zdCBjYW1SaWdodFogPSAtTWF0aC5zaW4oY2FtZXJhWWF3KTtcblxuICAgIGxldCBkaXJYID0gY2FtUmlnaHRYICogaW5wdXQubW92ZVggKyBjYW1Gd2RYICogaW5wdXQubW92ZVo7XG4gICAgbGV0IGRpclogPSBjYW1SaWdodFogKiBpbnB1dC5tb3ZlWCArIGNhbUZ3ZFogKiBpbnB1dC5tb3ZlWjtcbiAgICBjb25zdCBtYWcgPSBNYXRoLmh5cG90KGRpclgsIGRpclopO1xuICAgIGlmIChtYWcgPiAwLjAwMSkge1xuICAgICAgZGlyWCAvPSBtYWc7XG4gICAgICBkaXJaIC89IG1hZztcbiAgICB9XG5cbiAgICBjb25zdCBtYXhTcGVlZCA9IHRoaXMuc25lYWtpbmcgPyAyLjU1IDogNS40NTtcbiAgICBjb25zdCB0YXJnZXRWeCA9IGRpclggKiBtYXhTcGVlZCAqIE1hdGgubWluKDEsIG1hZyk7XG4gICAgY29uc3QgdGFyZ2V0VnogPSBkaXJaICogbWF4U3BlZWQgKiBNYXRoLm1pbigxLCBtYWcpO1xuICAgIGNvbnN0IGFjY2VsID0gdGhpcy5ncm91bmRlZCA/IDE4LjAgOiA5LjA7XG4gICAgdGhpcy52ZWxvY2l0eS54ICs9ICh0YXJnZXRWeCAtIHRoaXMudmVsb2NpdHkueCkgKiBNYXRoLm1pbigxLCBhY2NlbCAqIGR0KTtcbiAgICB0aGlzLnZlbG9jaXR5LnogKz0gKHRhcmdldFZ6IC0gdGhpcy52ZWxvY2l0eS56KSAqIE1hdGgubWluKDEsIGFjY2VsICogZHQpO1xuXG4gICAgLy8gSnVtcCAvIFBvdW5jZVxuICAgIGlmICh0aGlzLmp1bXBCdWZmZXJUaW1lciA+IDAgJiYgdGhpcy5jb3lvdGVUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudmVsb2NpdHkueSA9IHRoaXMuc25lYWtpbmcgPyA2LjYgOiA4LjQ1OyAvLyBIaWdoIGF0aGxldGljIGxlYXAgKH4yLjE1bSkgdG8gcmVhY2ggaGlnaCBib29rc2hlbHZlcyAmIGZ1cm5pdHVyZSFcbiAgICAgIGlmIChtYWcgPiAwLjEgJiYgIXRoaXMuc25lYWtpbmcpIHtcbiAgICAgICAgdGhpcy52ZWxvY2l0eS54ICs9IGRpclggKiAxLjg1O1xuICAgICAgICB0aGlzLnZlbG9jaXR5LnogKz0gZGlyWiAqIDEuODU7XG4gICAgICB9XG4gICAgICB0aGlzLmdyb3VuZGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmNveW90ZVRpbWVyID0gMDtcbiAgICAgIHRoaXMuanVtcEJ1ZmZlclRpbWVyID0gMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnanVtcCcsIDAuMSk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5zcGF3bkR1c3QodGhpcy5wb3NpdGlvbiwgNik7XG4gICAgfVxuXG4gICAgLy8gR3Jhdml0eVxuICAgIHRoaXMudmVsb2NpdHkueSAtPSAxNi41ICogZHQ7XG4gICAgaWYgKHRoaXMudmVsb2NpdHkueSA8IC0xOCkgdGhpcy52ZWxvY2l0eS55ID0gLTE4O1xuXG4gICAgLy8gTW92ZSBraW5lbWF0aWMgY2Fwc3VsZSB2aWEgUmFwaWVyIGNoYXJhY3RlciBjb250cm9sbGVyXG4gICAgY29uc3QgZGVzaXJlZE1vdmVtZW50ID0ge1xuICAgICAgeDogdGhpcy52ZWxvY2l0eS54ICogZHQsXG4gICAgICB5OiB0aGlzLnZlbG9jaXR5LnkgKiBkdCxcbiAgICAgIHo6IHRoaXMudmVsb2NpdHkueiAqIGR0LFxuICAgIH07XG4gICAgdGhpcy5jb250cm9sbGVyLmNvbXB1dGVDb2xsaWRlck1vdmVtZW50KHRoaXMuY29sbGlkZXIsIGRlc2lyZWRNb3ZlbWVudCwgUkFQSUVSLlF1ZXJ5RmlsdGVyRmxhZ3MuRVhDTFVERV9EWU5BTUlDKTtcbiAgICBjb25zdCBjb3JyZWN0ZWQgPSB0aGlzLmNvbnRyb2xsZXIuY29tcHV0ZWRNb3ZlbWVudCgpO1xuICAgIGNvbnN0IGN1clQgPSB0aGlzLmJvZHkudHJhbnNsYXRpb24oKTtcbiAgICBjb25zdCBuZXh0WCA9IGN1clQueCArIGNvcnJlY3RlZC54O1xuICAgIGNvbnN0IG5leHRZID0gY3VyVC55ICsgY29ycmVjdGVkLnk7XG4gICAgY29uc3QgbmV4dFogPSBjdXJULnogKyBjb3JyZWN0ZWQuejtcbiAgICB0aGlzLmJvZHkuc2V0TmV4dEtpbmVtYXRpY1RyYW5zbGF0aW9uKHsgeDogbmV4dFgsIHk6IG5leHRZLCB6OiBuZXh0WiB9KTtcblxuICAgIHRoaXMuZ3JvdW5kZWQgPSB0aGlzLmNvbnRyb2xsZXIuY29tcHV0ZWRHcm91bmRlZCgpO1xuICAgIGlmICh0aGlzLmdyb3VuZGVkICYmIHRoaXMudmVsb2NpdHkueSA8IDApIHtcbiAgICAgIGlmICghdGhpcy53YXNHcm91bmRlZCAmJiB0aGlzLnZlbG9jaXR5LnkgPCAtMy41KSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnbGFuZCcsIDAuMTIpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGF3bkR1c3QodGhpcy5wb3NpdGlvbiwgNCk7XG4gICAgICB9XG4gICAgICB0aGlzLnZlbG9jaXR5LnkgPSAtMC41O1xuICAgIH1cbiAgICB0aGlzLndhc0dyb3VuZGVkID0gdGhpcy5ncm91bmRlZDtcblxuICAgIC8vIFByZXZlbnQgdXB3YXJkIHZlbG9jaXR5IHN0aWNraW5nIG9uIGNlaWxpbmdcbiAgICBpZiAoZGVzaXJlZE1vdmVtZW50LnkgPiAwICYmIGNvcnJlY3RlZC55IDwgZGVzaXJlZE1vdmVtZW50LnkgKiAwLjI1KSB7XG4gICAgICB0aGlzLnZlbG9jaXR5LnkgPSAwO1xuICAgIH1cblxuICAgIHRoaXMucG9zaXRpb24uc2V0KG5leHRYLCBuZXh0WSAtICh0aGlzLnJhZGl1cyArIHRoaXMuaGFsZkhlaWdodCksIG5leHRaKTtcbiAgICB0aGlzLmdyb3VwLnBvc2l0aW9uLmNvcHkodGhpcy5wb3NpdGlvbik7XG5cbiAgICAvLyBTbW9vdGggeWF3IHRvd2FyZCBtb3ZlbWVudFxuICAgIGlmIChtYWcgPiAwLjA4KSB7XG4gICAgICBjb25zdCB0YXJnZXRZYXcgPSBNYXRoLmF0YW4yKGRpclgsIGRpclopO1xuICAgICAgbGV0IGRpZmYgPSB0YXJnZXRZYXcgLSB0aGlzLnlhdztcbiAgICAgIHdoaWxlIChkaWZmID4gTWF0aC5QSSkgZGlmZiAtPSBNYXRoLlBJICogMjtcbiAgICAgIHdoaWxlIChkaWZmIDwgLU1hdGguUEkpIGRpZmYgKz0gTWF0aC5QSSAqIDI7XG4gICAgICB0aGlzLnlhdyArPSBkaWZmICogTWF0aC5taW4oMSwgMTQgKiBkdCk7XG4gICAgfVxuICAgIHRoaXMuZ3JvdXAucm90YXRpb24ueSA9IHRoaXMueWF3O1xuXG4gICAgLy8gR3JvdW5kLXByb2plY3RlZCBzaGFkb3cgYmxvYiBvbnRvIHN1cmZhY2UgYmVsb3cga2l0dGVuIGZvciBhY2N1cmF0ZSBwbGF0Zm9ybWluZyBkZXB0aFxuICAgIGNvbnN0IHNoYWRvd1JheSA9IG5ldyBSQVBJRVIuUmF5KFxuICAgICAgeyB4OiB0aGlzLnBvc2l0aW9uLngsIHk6IHRoaXMucG9zaXRpb24ueSArIDAuMTUsIHo6IHRoaXMucG9zaXRpb24ueiB9LFxuICAgICAgeyB4OiAwLCB5OiAtMSwgejogMCB9XG4gICAgKTtcbiAgICBjb25zdCBoaXQgPSB0aGlzLndvcmxkLmNhc3RSYXkoXG4gICAgICBzaGFkb3dSYXksXG4gICAgICA4LjAsXG4gICAgICB0cnVlLFxuICAgICAgUkFQSUVSLlF1ZXJ5RmlsdGVyRmxhZ3MuRVhDTFVERV9EWU5BTUlDLFxuICAgICAgdW5kZWZpbmVkLFxuICAgICAgdGhpcy5jb2xsaWRlclxuICAgICk7XG4gICAgY29uc3QgZ3JvdW5kWSA9IGhpdCA/IHRoaXMucG9zaXRpb24ueSArIDAuMTUgLSBoaXQudGltZU9mSW1wYWN0IDogMDtcbiAgICBjb25zdCBoZWlnaHRBYm92ZSA9IE1hdGgubWF4KDAsIHRoaXMucG9zaXRpb24ueSAtIGdyb3VuZFkpO1xuICAgIHRoaXMuc2hhZG93QmxvYi5wb3NpdGlvbi5zZXQodGhpcy5wb3NpdGlvbi54LCBncm91bmRZICsgMC4wMTgsIHRoaXMucG9zaXRpb24ueik7XG4gICAgY29uc3Qgc2hhZG93U2NhbGUgPSBNYXRoLm1heCgwLjQyLCAxLjAgLSBoZWlnaHRBYm92ZSAqIDAuMTgpO1xuICAgIHRoaXMuc2hhZG93QmxvYi5zY2FsZS5zZXRTY2FsYXIoc2hhZG93U2NhbGUpO1xuICAgICh0aGlzLnNoYWRvd0Jsb2IubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwpLm9wYWNpdHkgPSBNYXRoLm1heCgwLjEsIDAuMjggLSBoZWlnaHRBYm92ZSAqIDAuMDUpO1xuXG4gICAgaWYgKHRoaXMuc3dhdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zd2F0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN3YXRUaW1lciAtIGR0KTtcbiAgICAgIHRoaXMuc3dhdEFyYy52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIGNvbnN0IHAgPSAxIC0gdGhpcy5zd2F0VGltZXIgLyAwLjI4O1xuICAgICAgdGhpcy5zd2F0QXJjLnJvdGF0aW9uLnkgPSAocCAtIDAuNSkgKiAxLjQ7XG4gICAgICB0aGlzLnN3YXRBcmMuc2NhbGUuc2V0U2NhbGFyKDAuODUgKyBwICogMC4zNSk7XG4gICAgICAodGhpcy5zd2F0QXJjLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKS5vcGFjaXR5ID0gTWF0aC5zaW4ocCAqIE1hdGguUEkpICogMC44O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN3YXRBcmMudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cbiAgICBpZiAodGhpcy5oYXBweVB1cnJUaW1lciA+IDApIHRoaXMuaGFwcHlQdXJyVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmhhcHB5UHVyclRpbWVyIC0gZHQpO1xuXG4gICAgY29uc3QgaG9yaXpTcGVlZCA9IE1hdGguaHlwb3QodGhpcy52ZWxvY2l0eS54LCB0aGlzLnZlbG9jaXR5LnopO1xuICAgIGlmICh0aGlzLmdyb3VuZGVkICYmIGhvcml6U3BlZWQgPiAyLjIgJiYgIXRoaXMuc25lYWtpbmcpIHtcbiAgICAgIHRoaXMuc3RlcER1c3RUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0ZXBEdXN0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnN0ZXBEdXN0VGltZXIgPSAwLjIyO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGF3bkR1c3QodGhpcy5wb3NpdGlvbiwgMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5hbmltYXRlUmlnKGR0LCBob3JpelNwZWVkKTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZVJpZyhkdDogbnVtYmVyLCBob3JpelNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubW9kZWxSb290KSByZXR1cm47XG4gICAgdGhpcy5pZGxlUGhhc2UgKz0gZHQgKiAyLjQ7XG5cbiAgICBjb25zdCBjcm91Y2hTY2FsZVkgPSB0aGlzLnNuZWFraW5nID8gMC43MiA6IDEuMDtcbiAgICBjb25zdCBjcm91Y2hTY2FsZVhaID0gdGhpcy5zbmVha2luZyA/IDEuMDcgOiAxLjA7XG4gICAgdGhpcy5tb2RlbFJvb3Quc2NhbGUubGVycChuZXcgVEhSRUUuVmVjdG9yMyhjcm91Y2hTY2FsZVhaLCBjcm91Y2hTY2FsZVksIGNyb3VjaFNjYWxlWFopLCBNYXRoLm1pbigxLCBkdCAqIDE0KSk7XG5cbiAgICBpZiAoaG9yaXpTcGVlZCA+IDAuMjUgJiYgdGhpcy5ncm91bmRlZCkge1xuICAgICAgdGhpcy53YWxrUGhhc2UgKz0gZHQgKiAodGhpcy5zbmVha2luZyA/IDguMCA6IDEyLjUpO1xuICAgIH1cblxuICAgIGNvbnN0IG1vdmluZyA9IGhvcml6U3BlZWQgPiAwLjI1ICYmIHRoaXMuZ3JvdW5kZWQ7XG4gICAgY29uc3Qgc3RyaWRlID0gbW92aW5nID8gTWF0aC5zaW4odGhpcy53YWxrUGhhc2UpICogKHRoaXMuc25lYWtpbmcgPyAwLjQyIDogMC42OCkgOiAwO1xuICAgIGNvbnN0IHN0cmlkZUFsdCA9IG1vdmluZyA/IE1hdGguc2luKHRoaXMud2Fsa1BoYXNlICsgTWF0aC5QSSAqIDAuODUpICogKHRoaXMuc25lYWtpbmcgPyAwLjQyIDogMC42OCkgOiAwO1xuXG4gICAgaWYgKHRoaXMubGVnRkwgJiYgdGhpcy5sZWdGUiAmJiB0aGlzLmxlZ0JMICYmIHRoaXMubGVnQlIpIHtcbiAgICAgIGlmICghdGhpcy5ncm91bmRlZCkge1xuICAgICAgICAvLyBQb3VuY2UgLyBqdW1wIHBvc2UhXG4gICAgICAgIHRoaXMubGVnRkwucm90YXRpb24ueCA9IC0wLjY1O1xuICAgICAgICB0aGlzLmxlZ0ZSLnJvdGF0aW9uLnggPSAtMC41NTtcbiAgICAgICAgdGhpcy5sZWdCTC5yb3RhdGlvbi54ID0gMC42NTtcbiAgICAgICAgdGhpcy5sZWdCUi5yb3RhdGlvbi54ID0gMC41NTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMubGVnRkwucm90YXRpb24ueCA9IHN0cmlkZTtcbiAgICAgICAgdGhpcy5sZWdCUi5yb3RhdGlvbi54ID0gLXN0cmlkZTtcbiAgICAgICAgdGhpcy5sZWdGUi5yb3RhdGlvbi54ID0gc3RyaWRlQWx0O1xuICAgICAgICB0aGlzLmxlZ0JMLnJvdGF0aW9uLnggPSAtc3RyaWRlQWx0O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN3YXQgcmlnaHQgcGF3IGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnN3YXRUaW1lciA+IDAgJiYgdGhpcy5sZWdGUikge1xuICAgICAgY29uc3QgdCA9IDEgLSB0aGlzLnN3YXRUaW1lciAvIDAuMjg7XG4gICAgICBjb25zdCBzd2luZyA9IE1hdGguc2luKHQgKiBNYXRoLlBJKTtcbiAgICAgIHRoaXMubGVnRlIucm90YXRpb24ueCA9IC0xLjQ1ICogc3dpbmc7XG4gICAgICB0aGlzLmxlZ0ZSLnJvdGF0aW9uLnogPSAwLjQ1ICogc3dpbmc7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxlZ0ZSKSB7XG4gICAgICB0aGlzLmxlZ0ZSLnJvdGF0aW9uLnogPSAwO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmJvZHlQaXZvdCkge1xuICAgICAgY29uc3QgYm9iID0gbW92aW5nID8gTWF0aC5hYnMoTWF0aC5zaW4odGhpcy53YWxrUGhhc2UpKSAqIDAuMDI1IDogTWF0aC5zaW4odGhpcy5pZGxlUGhhc2UpICogMC4wMDg7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5wb3NpdGlvbi55ID0gMC4yNCArIGJvYjtcbiAgICAgIHRoaXMuYm9keVBpdm90LnJvdGF0aW9uLnggPSAhdGhpcy5ncm91bmRlZCA/IFRIUkVFLk1hdGhVdGlscy5jbGFtcCgtdGhpcy52ZWxvY2l0eS55ICogMC4wNTUsIC0wLjQyLCAwLjQyKSA6IDA7XG4gICAgICB0aGlzLmJvZHlQaXZvdC5yb3RhdGlvbi56ID0gdGhpcy5zd2F0VGltZXIgPiAwID8gTWF0aC5zaW4oKHRoaXMuc3dhdFRpbWVyIC8gMC4yOCkgKiBNYXRoLlBJKSAqIC0wLjE4IDogMDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5oZWFkUGl2b3QpIHtcbiAgICAgIHRoaXMuaGVhZFBpdm90LnJvdGF0aW9uLnogPSB0aGlzLmhhcHB5UHVyclRpbWVyID4gMCA/IE1hdGguc2luKHRoaXMuaWRsZVBoYXNlICogMi41KSAqIDAuMTQgOiBNYXRoLnNpbih0aGlzLmlkbGVQaGFzZSAqIDAuNSkgKiAwLjA1O1xuICAgICAgdGhpcy5oZWFkUGl2b3Qucm90YXRpb24ueCA9IHRoaXMuc25lYWtpbmcgPyAwLjE4IDogMDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50YWlsUGl2b3QpIHtcbiAgICAgIGNvbnN0IHdhZ1NwZWVkID0gdGhpcy5oYXBweVB1cnJUaW1lciA+IDAgPyA1LjUgOiAyLjE7XG4gICAgICB0aGlzLnRhaWxQaXZvdC5yb3RhdGlvbi55ID0gTWF0aC5zaW4odGhpcy5pZGxlUGhhc2UgKiB3YWdTcGVlZCkgKiAwLjI4O1xuICAgICAgdGhpcy50YWlsUGl2b3Qucm90YXRpb24ueCA9IHRoaXMuc25lYWtpbmcgPyAtMC4yNSA6IDAuMTIgKyBNYXRoLmNvcyh0aGlzLmlkbGVQaGFzZSkgKiAwLjA4O1xuICAgIH1cbiAgICBpZiAodGhpcy50YWlsVGlwUGl2b3QpIHtcbiAgICAgIHRoaXMudGFpbFRpcFBpdm90LnJvdGF0aW9uLnkgPSBNYXRoLnNpbih0aGlzLmlkbGVQaGFzZSAqIDIuNCAtIDAuNykgKiAwLjMyO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgbWVzaDogVEhSRUUuTWVzaDtcbiAgdmVsOiBUSFJFRS5WZWN0b3IzO1xuICByb3RWZWw6IFRIUkVFLlZlY3RvcjM7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBncmF2aXR5OiBudW1iZXI7XG4gIHN0YXJ0U2NhbGU6IG51bWJlcjtcbiAgZmFkZU91dDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFBhcnRpY2xlU3lzdGVtIHtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIGdlb0NoaXAgPSBuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KDAuMDU1LCAwKTtcbiAgcHJpdmF0ZSBnZW9GbHVmZiA9IG5ldyBUSFJFRS5JY29zYWhlZHJvbkdlb21ldHJ5KDAuMDYsIDApO1xuICBwcml2YXRlIGdlb1NwYXJrbGUgPSBuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KDAuMDUsIDApO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBUSFJFRS5TY2VuZSkge1xuICAgIHRoaXMuZ3JvdXAubmFtZSA9ICdQYXJ0aWNsZXMnO1xuICAgIHNjZW5lLmFkZCh0aGlzLmdyb3VwKTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkJ1cnN0KFxuICAgIG9yaWdpbjogVEhSRUUuVmVjdG9yMyxcbiAgICBjb3VudDogbnVtYmVyLFxuICAgIGNvbG9ySGV4OiBudW1iZXIsXG4gICAgb3B0cz86IHtcbiAgICAgIHNwZWVkPzogbnVtYmVyO1xuICAgICAgdXBCb29zdD86IG51bWJlcjtcbiAgICAgIGdyYXZpdHk/OiBudW1iZXI7XG4gICAgICBzY2FsZT86IG51bWJlcjtcbiAgICAgIGxpZmU/OiBudW1iZXI7XG4gICAgICBzaGFwZT86ICdjaGlwJyB8ICdmbHVmZicgfCAnc3BhcmtsZSc7XG4gICAgICBlbWlzc2l2ZT86IGJvb2xlYW47XG4gICAgfVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzcGVlZCA9IG9wdHM/LnNwZWVkID8/IDMuMjtcbiAgICBjb25zdCB1cEJvb3N0ID0gb3B0cz8udXBCb29zdCA/PyAyLjY7XG4gICAgY29uc3QgZ3Jhdml0eSA9IG9wdHM/LmdyYXZpdHkgPz8gMTIuMDtcbiAgICBjb25zdCBzY2FsZSA9IG9wdHM/LnNjYWxlID8/IDEuMDtcbiAgICBjb25zdCBtYXhMaWZlID0gb3B0cz8ubGlmZSA/PyAwLjY1O1xuICAgIGNvbnN0IHNoYXBlID0gb3B0cz8uc2hhcGUgPz8gJ2NoaXAnO1xuICAgIGNvbnN0IGdlbyA9XG4gICAgICBzaGFwZSA9PT0gJ2ZsdWZmJyA/IHRoaXMuZ2VvRmx1ZmYgOiBzaGFwZSA9PT0gJ3NwYXJrbGUnID8gdGhpcy5nZW9TcGFya2xlIDogdGhpcy5nZW9DaGlwO1xuXG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBjb2xvckhleCxcbiAgICAgIHJvdWdobmVzczogb3B0cz8uZW1pc3NpdmUgPyAwLjMgOiAwLjY1LFxuICAgICAgZW1pc3NpdmU6IG9wdHM/LmVtaXNzaXZlID8gbmV3IFRIUkVFLkNvbG9yKGNvbG9ySGV4KSA6IG5ldyBUSFJFRS5Db2xvcigweDAwMDAwMCksXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogb3B0cz8uZW1pc3NpdmUgPyAwLjggOiAwLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAxLFxuICAgIH0pO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgICAgbWVzaC5wb3NpdGlvbi5jb3B5KG9yaWdpbik7XG4gICAgICBtZXNoLnBvc2l0aW9uLnggKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4xNjtcbiAgICAgIG1lc2gucG9zaXRpb24ueSArPSBNYXRoLnJhbmRvbSgpICogMC4xMjtcbiAgICAgIG1lc2gucG9zaXRpb24ueiArPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjE2O1xuICAgICAgY29uc3QgcyA9IHNjYWxlICogKDAuNjUgKyBNYXRoLnJhbmRvbSgpICogMC43KTtcbiAgICAgIG1lc2guc2NhbGUuc2V0U2NhbGFyKHMpO1xuICAgICAgbWVzaC5jYXN0U2hhZG93ID0gc2hhcGUgPT09ICdjaGlwJztcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKG1lc2gpO1xuXG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IGhvcml6ID0gKDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC44NSkgKiBzcGVlZDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICB2ZWw6IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgICAgIE1hdGguY29zKGFuZ2xlKSAqIGhvcml6LFxuICAgICAgICAgIHVwQm9vc3QgKiAoMC42ICsgTWF0aC5yYW5kb20oKSAqIDAuNyksXG4gICAgICAgICAgTWF0aC5zaW4oYW5nbGUpICogaG9yaXpcbiAgICAgICAgKSxcbiAgICAgICAgcm90VmVsOiBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgICAgICAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMixcbiAgICAgICAgICAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMixcbiAgICAgICAgICAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMlxuICAgICAgICApLFxuICAgICAgICBsaWZlOiBtYXhMaWZlICogKDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC40NSksXG4gICAgICAgIG1heExpZmUsXG4gICAgICAgIGdyYXZpdHksXG4gICAgICAgIHN0YXJ0U2NhbGU6IHMsXG4gICAgICAgIGZhZGVPdXQ6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3Bhd25EdXN0KG9yaWdpbjogVEhSRUUuVmVjdG9yMywgY291bnQgPSA1KTogdm9pZCB7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KG9yaWdpbiwgY291bnQsIDB4ZjdlN2NmLCB7XG4gICAgICBzcGVlZDogMS4xLFxuICAgICAgdXBCb29zdDogMC43LFxuICAgICAgZ3Jhdml0eTogMS41LFxuICAgICAgc2NhbGU6IDAuODUsXG4gICAgICBsaWZlOiAwLjM4LFxuICAgICAgc2hhcGU6ICdmbHVmZicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25TaGF0dGVyKG9yaWdpbjogVEhSRUUuVmVjdG9yMywgY29sb3JIZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3Bhd25CdXJzdChvcmlnaW4sIDE2LCBjb2xvckhleCwge1xuICAgICAgc3BlZWQ6IDMuOCxcbiAgICAgIHVwQm9vc3Q6IDMuMixcbiAgICAgIGdyYXZpdHk6IDE1LjAsXG4gICAgICBzY2FsZTogMS4xNSxcbiAgICAgIGxpZmU6IDAuNzgsXG4gICAgICBzaGFwZTogJ2NoaXAnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNwYXduU2NyYXRjaChvcmlnaW46IFRIUkVFLlZlY3RvcjMpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXduQnVyc3Qob3JpZ2luLCA5LCAweGZmZjBkNCwge1xuICAgICAgc3BlZWQ6IDIuMixcbiAgICAgIHVwQm9vc3Q6IDEuOCxcbiAgICAgIGdyYXZpdHk6IDYuNSxcbiAgICAgIHNjYWxlOiAwLjksXG4gICAgICBsaWZlOiAwLjQ4LFxuICAgICAgc2hhcGU6ICdmbHVmZicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25TZWNyZXRTcGFya2xlcyhvcmlnaW46IFRIUkVFLlZlY3RvcjMpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXduQnVyc3Qob3JpZ2luLCAyMiwgMHhmZmQ1NGYsIHtcbiAgICAgIHNwZWVkOiAyLjgsXG4gICAgICB1cEJvb3N0OiAzLjQsXG4gICAgICBncmF2aXR5OiAzLjIsXG4gICAgICBzY2FsZTogMS4yNSxcbiAgICAgIGxpZmU6IDEuMSxcbiAgICAgIHNoYXBlOiAnc3BhcmtsZScsXG4gICAgICBlbWlzc2l2ZTogdHJ1ZSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuZ3JvdXAucmVtb3ZlKHAubWVzaCk7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZlbC55IC09IHAuZ3Jhdml0eSAqIGR0O1xuICAgICAgcC5tZXNoLnBvc2l0aW9uLmFkZFNjYWxlZFZlY3RvcihwLnZlbCwgZHQpO1xuICAgICAgaWYgKHAubWVzaC5wb3NpdGlvbi55IDwgMC4wMykge1xuICAgICAgICBwLm1lc2gucG9zaXRpb24ueSA9IDAuMDM7XG4gICAgICAgIHAudmVsLnkgPSBNYXRoLmFicyhwLnZlbC55KSAqIDAuMzU7XG4gICAgICAgIHAudmVsLnggKj0gMC43NTtcbiAgICAgICAgcC52ZWwueiAqPSAwLjc1O1xuICAgICAgfVxuICAgICAgcC5tZXNoLnJvdGF0aW9uLnggKz0gcC5yb3RWZWwueCAqIGR0O1xuICAgICAgcC5tZXNoLnJvdGF0aW9uLnkgKz0gcC5yb3RWZWwueSAqIGR0O1xuICAgICAgcC5tZXNoLnJvdGF0aW9uLnogKz0gcC5yb3RWZWwueiAqIGR0O1xuXG4gICAgICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIHAubWVzaC5zY2FsZS5zZXRTY2FsYXIocC5zdGFydFNjYWxlICogKDAuMzUgKyAwLjY1ICogdCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjbGVhcigpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIHRoaXMuZ3JvdXAucmVtb3ZlKHAubWVzaCk7XG4gICAgfVxuICAgIHRoaXMucGFydGljbGVzLmxlbmd0aCA9IDA7XG4gIH1cbn1cbiIsICJleHBvcnQgaW50ZXJmYWNlIFNhdmVkUHJvZ3Jlc3Mge1xuICBzY2hlbWFWZXJzaW9uOiBudW1iZXI7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xuICBkaXNjb3ZlcmVkU2VjcmV0czogc3RyaW5nW107XG4gIG11dGVkOiBib29sZWFuO1xufVxuXG5jb25zdCBERUZBVUxUX1BST0dSRVNTOiBTYXZlZFByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGRpc2NvdmVyZWRTZWNyZXRzOiBbXSxcbiAgbXV0ZWQ6IGZhbHNlLFxufTtcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAncGF3c19hbmRfY2x1dHRlcl9wcm9ncmVzc192MSc7XG5jb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5mdW5jdGlvbiBzYWZlTG9jYWxHZXQ8VD4oa2V5OiBzdHJpbmcpOiBUIHwgbnVsbCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gd2luZG93LmxvY2FsU3RvcmFnZS5nZXRJdGVtKGtleSk7XG4gICAgcmV0dXJuIHJhdyA/IChKU09OLnBhcnNlKHJhdykgYXMgVCkgOiBudWxsO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gKG1lbW9yeUZhbGxiYWNrLmdldChrZXkpIGFzIFQgfCB1bmRlZmluZWQpID8/IG51bGw7XG4gIH1cbn1cblxuZnVuY3Rpb24gc2FmZUxvY2FsU2V0KGtleTogc3RyaW5nLCB2YWw6IHVua25vd24pOiB2b2lkIHtcbiAgbWVtb3J5RmFsbGJhY2suc2V0KGtleSwgdmFsKTtcbiAgdHJ5IHtcbiAgICB3aW5kb3cubG9jYWxTdG9yYWdlLnNldEl0ZW0oa2V5LCBKU09OLnN0cmluZ2lmeSh2YWwpKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gU2FuZGJveGVkIGlmcmFtZSB3aXRob3V0IGxvY2FsU3RvcmFnZSBhY2Nlc3M7IG1lbW9yeUZhbGxiYWNrIHJldGFpbnMgc3RhdGUuXG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9ncmVzcygpOiBQcm9taXNlPFNhdmVkUHJvZ3Jlc3M+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBsZXQgcmF3OiB1bmtub3duID0gbnVsbDtcbiAgdHJ5IHtcbiAgICBpZiAoc3RvcmFnZSkge1xuICAgICAgcmF3ID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgc3RvcmFnZS5nZXQoU1RPUkFHRV9LRVksIG51bGwpLFxuICAgICAgICBuZXcgUHJvbWlzZTxudWxsPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKG51bGwpLCA1MDApKSxcbiAgICAgIF0pO1xuICAgIH0gZWxzZSB7XG4gICAgICByYXcgPSBzYWZlTG9jYWxHZXQoU1RPUkFHRV9LRVkpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgcmF3ID0gbnVsbDtcbiAgfVxuXG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1BST0dSRVNTKTtcbiAgfVxuICBjb25zdCBvYmogPSByYXcgYXMgUGFydGlhbDxTYXZlZFByb2dyZXNzPjtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKG9iai5iZXN0U2NvcmUpICYmIChvYmouYmVzdFNjb3JlIGFzIG51bWJlcikgPj0gMCA/IChvYmouYmVzdFNjb3JlIGFzIG51bWJlcikgOiAwLFxuICAgIGRpc2NvdmVyZWRTZWNyZXRzOiBBcnJheS5pc0FycmF5KG9iai5kaXNjb3ZlcmVkU2VjcmV0cylcbiAgICAgID8gb2JqLmRpc2NvdmVyZWRTZWNyZXRzLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJylcbiAgICAgIDogW10sXG4gICAgbXV0ZWQ6IEJvb2xlYW4ob2JqLm11dGVkKSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9ncmVzcyhkYXRhOiBTYXZlZFByb2dyZXNzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2UpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgc3RvcmFnZS5zZXQoU1RPUkFHRV9LRVksIGRhdGEpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgYmVsb3dcbiAgICB9XG4gIH1cbiAgc2FmZUxvY2FsU2V0KFNUT1JBR0VfS0VZLCBkYXRhKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoZ2V0dGVyOiAoKSA9PiBTYXZlZFByb2dyZXNzKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHsgW1NUT1JBR0VfS0VZXTogZ2V0dGVyKCkgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEwMDAwIH1cbiAgICApO1xuICB9XG4gIHJldHVybiAoKSA9PiB7fTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoR2FtZXBhZChcbiAgYWN0aXZlOiBib29sZWFuLFxuICBvbkxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZFxuKTogdm9pZCB7XG4gIGlmICghYWN0aXZlKSB7XG4gICAgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKG51bGwpO1xuICAgIHJldHVybjtcbiAgfVxuICB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoe1xuICAgIGRwYWQ6ICd3YXNkJyxcbiAgICBhOiB7IGxhYmVsOiAnSnVtcCcsIGtleTogJ1NwYWNlJyB9LFxuICAgIGI6IHsgbGFiZWw6ICdTd2F0Jywga2V5OiAnS2V5RScgfSxcbiAgICB4OiB7IGxhYmVsOiAnU25lYWsnLCBrZXk6ICdTaGlmdExlZnQnIH0sXG4gICAgeTogeyBsYWJlbDogJ01lb3cnLCBrZXk6ICdLZXlNJyB9LFxuICAgIGxvb2s6IG9uTG9vayxcbiAgfSk7XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCwgU2VjcmV0U3BvdERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvYXRpbmdQb3B1cCB7XG4gIGVsOiBIVE1MRGl2RWxlbWVudDtcbiAgd29ybGRQb3M6IFRIUkVFLlZlY3RvcjM7XG4gIGFnZTogbnVtYmVyO1xuICBkdXJhdGlvbjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBiZXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJlc3QnKSE7XG4gIHByaXZhdGUgY29tYm9FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29tYm8nKSE7XG4gIHByaXZhdGUgY29tYm9MYWJlbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jb21iby1sYWJlbCcpITtcbiAgcHJpdmF0ZSBjb21ib0ZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29tYm8tZmlsbCcpITtcbiAgcHJpdmF0ZSBzZWNyZXRzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNlY3JldHMnKSE7XG4gIHByaXZhdGUgdG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9hc3QnKSE7XG4gIHByaXZhdGUgc3RhdHVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YXR1cycpITtcbiAgcHJpdmF0ZSBwb3B1cHNDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxvYXRpbmctcG9wdXBzJykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGhlbHBNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWxwLW1vZGFsJykhO1xuICBwcml2YXRlIGhlbHBTcG90c0xpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1zcG90cy1saXN0JykhO1xuICBwcml2YXRlIG11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaGVscENsb3NlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzZXRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBwb3B1cHM6IEZsb2F0aW5nUG9wdXBbXSA9IFtdO1xuICBwcml2YXRlIHByb2pWZWMgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuXG4gIGNvbnN0cnVjdG9yKGhhbmRsZXJzOiB7XG4gICAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gICAgb25SZXNldDogKCkgPT4gdm9pZDtcbiAgICBvbkhlbHBUb2dnbGU6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICAgIGluaXRpYWxNdXRlZDogYm9vbGVhbjtcbiAgfSkge1xuICAgIHRoaXMuc2V0TXV0ZUxhYmVsKGhhbmRsZXJzLmluaXRpYWxNdXRlZCk7XG5cbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaGFuZGxlcnMub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBoYW5kbGVycy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZUxhYmVsKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVzZXRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBoYW5kbGVycy5vblJlc2V0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmhlbHBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhlbHBNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGhhbmRsZXJzLm9uSGVscFRvZ2dsZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaGVscENsb3NlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBoYW5kbGVycy5vbkhlbHBUb2dnbGUoZmFsc2UpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gIH1cblxuICBwdWJsaWMgaGlkZVRpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBpc0hlbHBPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5oZWxwTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBkdXJhdGlvbiA9IDIuNik6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5hZGQoJ3Nob3cnKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSBkdXJhdGlvbjtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3bldvcmxkUG9wdXAodGV4dDogc3RyaW5nLCB3b3JsZFBvczogVEhSRUUuVmVjdG9yMywgY29sb3IgPSAnI2ZmZGY2NicpOiB2b2lkIHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGVsLmNsYXNzTmFtZSA9ICdmbG9hdC1wb3AnO1xuICAgIGVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICBlbC5zdHlsZS5jb2xvciA9IGNvbG9yO1xuICAgIHRoaXMucG9wdXBzQ29udGFpbmVyLmFwcGVuZENoaWxkKGVsKTtcbiAgICB0aGlzLnBvcHVwcy5wdXNoKHtcbiAgICAgIGVsLFxuICAgICAgd29ybGRQb3M6IHdvcmxkUG9zLmNsb25lKCksXG4gICAgICBhZ2U6IDAsXG4gICAgICBkdXJhdGlvbjogMS4wNSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVTZWNyZXRDaGVja2xpc3Qoc3BvdHM6IFNlY3JldFNwb3REZWZbXSk6IHZvaWQge1xuICAgIHRoaXMuaGVscFNwb3RzTGlzdC5pbm5lckhUTUwgPSBzcG90c1xuICAgICAgLm1hcChcbiAgICAgICAgKHMpID0+XG4gICAgICAgICAgYDxkaXYgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjRweDtcIj4ke3MuZm91bmQgPyAnXHUyNjA1JyA6ICdcdTI2MDYnfSA8c3Ryb25nPiR7cy5uYW1lfTwvc3Ryb25nPiAoJHtzLnJvb219KSBcdTIwMTQgPHNwYW4gc3R5bGU9XCJvcGFjaXR5OjAuODVcIj4ke3MuZm91bmQgPyAnRGlzY292ZXJlZCEnIDogcy5oaW50fTwvc3Bhbj48L2Rpdj5gXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKFxuICAgIGR0OiBudW1iZXIsXG4gICAgc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90LFxuICAgIGNhbWVyYTogVEhSRUUuQ2FtZXJhLFxuICAgIHZpZXdwb3J0VzogbnVtYmVyLFxuICAgIHZpZXdwb3J0SDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5iZXN0RWwudGV4dENvbnRlbnQgPSBgQmVzdDogJHtzdGF0ZS5iZXN0U2NvcmV9YDtcbiAgICB0aGlzLnNlY3JldHNFbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnNlY3JldHNGb3VuZH0vJHtzdGF0ZS50b3RhbFNlY3JldHN9YDtcblxuICAgIGlmIChzdGF0ZS5jb21ibyA+IDEgJiYgc3RhdGUuY29tYm9UaW1lciA+IDApIHtcbiAgICAgIHRoaXMuY29tYm9FbC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMuY29tYm9MYWJlbEVsLnRleHRDb250ZW50ID0gYHgke3N0YXRlLmNvbWJvfSBNaXNjaGllZiFgO1xuICAgICAgdGhpcy5jb21ib0ZpbGxFbC5zdHlsZS50cmFuc2Zvcm0gPSBgc2NhbGVYKCR7TWF0aC5taW4oMSwgc3RhdGUuY29tYm9UaW1lciAvIDQuMCl9KWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29tYm9FbC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdzaG93Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgYW55QWxlcnRlZCA9IHN0YXRlLmh1bWFucy5zb21lKChoKSA9PiBoLnN0YXRlID09PSAnYWxlcnRlZCcpO1xuICAgIGNvbnN0IGFueVN1cyA9IHN0YXRlLmh1bWFucy5zb21lKChoKSA9PiBoLnN1c3BpY2lvbiA+IDAuMzUpO1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGFueUFsZXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9ICdTcG90dGVkISBSdW4gb3IgSGlkZSEnO1xuICAgICAgICB0aGlzLnN0YXR1c0VsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBzaG93IGFsZXJ0ZWQnO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5oaWRkZW4pIHtcbiAgICAgICAgdGhpcy5zdGF0dXNFbC50ZXh0Q29udGVudCA9ICdIaWRkZW4gaW4gU2hhZG93cyc7XG4gICAgICAgIHRoaXMuc3RhdHVzRWwuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsIHNob3cnO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5jYXJyeWluZykge1xuICAgICAgICB0aGlzLnN0YXR1c0VsLnRleHRDb250ZW50ID0gYENhcnJ5aW5nICR7c3RhdGUuY2Fycnlpbmd9IChRIC8gUi1DbGljayB0byBkcm9wKWA7XG4gICAgICAgIHRoaXMuc3RhdHVzRWwuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsIHNob3cnO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5zbmVha2luZykge1xuICAgICAgICB0aGlzLnN0YXR1c0VsLnRleHRDb250ZW50ID0gJ1NuZWFraW5nIFF1aWV0bHknO1xuICAgICAgICB0aGlzLnN0YXR1c0VsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBzaG93JztcbiAgICAgIH0gZWxzZSBpZiAoYW55U3VzKSB7XG4gICAgICAgIHRoaXMuc3RhdHVzRWwudGV4dENvbnRlbnQgPSAnSHVtYW4gTG9va2luZyBOZWFyYnkuLi4nO1xuICAgICAgICB0aGlzLnN0YXR1c0VsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBzaG93JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhdHVzRWwuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsJztcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0dXNFbC5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwnO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBvcHVwcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucG9wdXBzW2ldO1xuICAgICAgcC5hZ2UgKz0gZHQ7XG4gICAgICBpZiAocC5hZ2UgPj0gcC5kdXJhdGlvbikge1xuICAgICAgICBwLmVsLnJlbW92ZSgpO1xuICAgICAgICB0aGlzLnBvcHVwcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgcHJvZyA9IHAuYWdlIC8gcC5kdXJhdGlvbjtcbiAgICAgIHRoaXMucHJvalZlYy5jb3B5KHAud29ybGRQb3MpO1xuICAgICAgdGhpcy5wcm9qVmVjLnkgKz0gcHJvZyAqIDAuODU7XG4gICAgICB0aGlzLnByb2pWZWMucHJvamVjdChjYW1lcmEpO1xuXG4gICAgICBpZiAodGhpcy5wcm9qVmVjLnogPiAxKSB7XG4gICAgICAgIHAuZWwuc3R5bGUub3BhY2l0eSA9ICcwJztcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBzeCA9ICh0aGlzLnByb2pWZWMueCAqIDAuNSArIDAuNSkgKiB2aWV3cG9ydFc7XG4gICAgICBjb25zdCBzeSA9ICgtdGhpcy5wcm9qVmVjLnkgKiAwLjUgKyAwLjUpICogdmlld3BvcnRIO1xuICAgICAgcC5lbC5zdHlsZS5sZWZ0ID0gYCR7c3h9cHhgO1xuICAgICAgcC5lbC5zdHlsZS50b3AgPSBgJHtzeX1weGA7XG4gICAgICBwLmVsLnN0eWxlLm9wYWNpdHkgPSBTdHJpbmcocHJvZyA+IDAuNjUgPyBNYXRoLm1heCgwLCAxIC0gKHByb2cgLSAwLjY1KSAvIDAuMzUpIDogMSk7XG4gICAgICBjb25zdCBzYyA9IDAuODUgKyBNYXRoLnNpbihNYXRoLm1pbigxLCBwcm9nICogMykgKiBNYXRoLlBJICogMC41KSAqIDAuMjU7XG4gICAgICBwLmVsLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGUoLTUwJSwgLTUwJSkgc2NhbGUoJHtzY30pYDtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBVUEsS0FBQyxXQUFXO0FBRVY7QUFTQSxVQUFJQSxnQkFBZSxXQUFXO0FBQzVCLGFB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UztBQUFBLE1BQzdELEVBQUUsTUFBTSxRQUFRLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxPQUFPLE9BQU8sUUFBUztBQUFBLE1BQzVELEVBQUUsTUFBTSxhQUFhLEdBQUcsS0FBSyxHQUFHLE1BQU0sR0FBRyxNQUFNO0FBQUEsTUFDL0MsRUFBRSxNQUFNLGFBQWEsR0FBRyxLQUFLLEdBQUcsTUFBTSxHQUFHLE1BQU07QUFBQTtBQUFBLE1BRy9DLEVBQUUsTUFBTSxhQUFhLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUEsTUFDL0MsRUFBRSxNQUFNLE9BQU8sR0FBRyxPQUFPLEdBQUcsTUFBTSxHQUFHLEtBQUs7QUFBQSxNQUMxQyxFQUFFLE1BQU0sUUFBUSxHQUFHLE9BQU8sR0FBRyxNQUFNLEdBQUcsSUFBTSxPQUFPLFNBQVM7QUFBQSxNQUM1RCxFQUFFLE1BQU0sVUFBVSxHQUFHLElBQU0sR0FBRyxNQUFNLEdBQUcsTUFBTSxPQUFPLFFBQVM7QUFBQSxNQUM3RCxFQUFFLE1BQU0sYUFBYSxHQUFHLElBQU0sR0FBRyxNQUFNLEdBQUcsS0FBSztBQUFBLE1BQy9DLEVBQUUsTUFBTSxhQUFhLEdBQUcsTUFBTSxHQUFHLE1BQU0sR0FBRyxLQUFLO0FBQUE7QUFBQSxNQUcvQyxFQUFFLE1BQU0sV0FBVyxHQUFHLEtBQUssR0FBRyxNQUFNLEdBQUcsS0FBSyxPQUFPLFFBQVM7QUFBQSxNQUM1RCxFQUFFLE1BQU0sV0FBVyxHQUFHLEtBQUssR0FBRyxNQUFNLEdBQUcsTUFBTSxPQUFPLFFBQVM7QUFBQSxNQUM3RCxFQUFFLE1BQU0sT0FBTyxHQUFHLEtBQUssR0FBRyxLQUFNLEdBQUcsSUFBSTtBQUFBLE1BQ3ZDLEVBQUUsTUFBTSxRQUFRLEdBQUcsTUFBTSxHQUFHLEtBQU0sR0FBRyxLQUFLLE9BQU8sU0FBUztBQUFBLE1BQzFELEVBQUUsTUFBTSxhQUFhLEdBQUcsTUFBTSxHQUFHLEtBQU0sR0FBRyxLQUFLO0FBQUEsTUFDL0MsRUFBRSxNQUFNLFFBQVEsR0FBRyxNQUFNLEdBQUcsTUFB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
