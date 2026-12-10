/* Sound: synthesized effects (no audio files) + spoken prompts (built-in iOS voice). */
window.KP = window.KP || {};

KP.audio = (function () {
  var ctx = null, master = null, muted = false, voice = null, voicesLoaded = false;
  try { muted = localStorage.getItem('kp_muted') === '1'; } catch (e) {}

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  // iPhones mute Web Audio when the ringer switch is on silent. Playing a silent
  // <audio> element (and asking for a "playback" session) keeps the sounds audible.
  var keepAlive = null;
  function playbackSession() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (keepAlive) return;
    try {
      var n = 800, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      var w = function (o, str) { for (var i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
      v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      keepAlive = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
      keepAlive.loop = true; keepAlive.volume = 0.01;
      var pr = keepAlive.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }

  // Must be called from a tap. iOS only allows sound after a user touch.
  function unlock() {
    playbackSession();
    var c = ensure();
    if (c) {
      try {
        var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
        s.buffer = b; s.connect(c.destination); s.start(0);
      } catch (e) {}
    }
    if (window.speechSynthesis) {
      loadVoices();
      try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (e) {}
    }
  }

  function tone(freq, start, dur, type, vol, slideTo, lp) {
    var c = ensure(); if (!c || muted) return;
    var t0 = c.currentTime + (start || 0);
    var o = c.createOscillator(), g = c.createGain(), last = o;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (lp) {
      var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
      o.connect(f); f.connect(g);
    } else { o.connect(g); }
    g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noise(start, dur, vol, f0, f1) {
    var c = ensure(); if (!c || muted) return;
    var t0 = c.currentTime + (start || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(); s.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.setValueAtTime(f0 || 1000, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }

  var PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

  var FX = {
    tap: function () { tone(660, 0, 0.07, 'triangle', 0.25); },
    pop: function () { tone(900, 0, 0.09, 'sine', 0.3, 450); },
    good: function () { tone(523, 0, .12, 'triangle', .3); tone(659, .1, .12, 'triangle', .3); tone(784, .2, .22, 'triangle', .3); },
    bad: function () { tone(300, 0, .28, 'sine', .3, 170); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * .13, .25, 'triangle', .32); }); tone(1047, .55, .5, 'triangle', .3); },
    vroom: function () { tone(70, 0, .8, 'sawtooth', .25, 260, 500); tone(72, 0, .8, 'square', .1, 270, 400); },
    rev: function () { tone(70, 0, .35, 'sawtooth', .25, 220, 500); tone(90, .4, .5, 'sawtooth', .25, 330, 600); },
    horn: function () { tone(392, 0, .4, 'square', .12, null, 900); tone(494, 0, .4, 'square', .12, null, 900); },
    clank: function () { noise(0, .08, .5, 2500); tone(1300, 0, .15, 'square', .12, 900); tone(820, .06, .2, 'triangle', .2); },
    whoosh: function () { noise(0, .45, .4, 400, 3000); },
    rumble: function () { noise(0, .5, .5, 150, 80); tone(60, 0, .5, 'sawtooth', .2, 45, 300); },
    ding: function () { tone(1320, 0, .35, 'sine', .25); tone(1760, 0, .3, 'sine', .1); },
    leaf: function () { noise(0, .25, .2, 3000, 1500); },
    beep: function () { tone(1000, 0, .1, 'square', .1); tone(1000, .15, .1, 'square', .1); },
    note: function (i) { tone(PENTA[(i || 0) % PENTA.length], 0, .3, 'triangle', .3); }
  };

  function sfx(name, arg) {
    if (muted) return;
    try { if (FX[name]) FX[name](arg); } catch (e) {}
  }

  var BLOCK = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/i;
  var PREFER = ['Samantha', 'Ava', 'Allison', 'Nicky', 'Aaron', 'Evan', 'Daniel', 'Karen', 'Moira', 'Tessa'];

  function loadVoices() {
    if (!window.speechSynthesis) return;
    var vs = speechSynthesis.getVoices() || [];
    if (!vs.length) {
      if (!loadVoices.hooked) {
        loadVoices.hooked = true;
        speechSynthesis.onvoiceschanged = function () { voice = null; pickVoice(); };
      }
      return;
    }
    voicesLoaded = true;
    pickVoice();
  }

  function pickVoice() {
    if (voice || !window.speechSynthesis) return voice;
    var vs = (speechSynthesis.getVoices() || []).filter(function (v) { return /^en/i.test(v.lang) && !BLOCK.test(v.name); });
    if (!vs.length) return null;
    for (var i = 0; i < PREFER.length; i++) {
      for (var j = 0; j < vs.length; j++) {
        if (vs[j].name.indexOf(PREFER[i]) === 0 || vs[j].name.indexOf(PREFER[i]) > -1) { voice = vs[j]; return voice; }
      }
    }
    voice = vs.filter(function (v) { return /en[-_]US/i.test(v.lang); })[0] || vs[0];
    return voice;
  }

  var speakToken = 0;
  // Returns a promise that resolves when speech ends (or after a safety timeout).
  function speak(text, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      if (muted || !window.speechSynthesis || !text) { resolve(); return; }
      var my = ++speakToken;
      try {
        if (!opts.queue) speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        var v = pickVoice();
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-US'; }
        u.rate = opts.rate || 0.88;
        u.pitch = opts.pitch || 1.1;
        u.volume = 1;
        var done = false;
        var fin = function () { if (!done) { done = true; resolve(); } };
        u.onend = fin; u.onerror = fin;
        setTimeout(fin, 2000 + text.length * 90);
        setTimeout(function () { if (my === speakToken || opts.queue) { try { speechSynthesis.speak(u); } catch (e) { fin(); } } else { fin(); } }, opts.queue ? 0 : 40);
      } catch (e) { resolve(); }
    });
  }

  function stopSpeech() { speakToken++; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
  function stopAll() { stopSpeech(); }

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem('kp_muted', muted ? '1' : '0'); } catch (e) {}
    if (muted) stopSpeech();
  }

  if (window.speechSynthesis) { try { loadVoices(); } catch (e) {} }

  return {
    unlock: unlock, sfx: sfx, speak: speak, stopSpeech: stopSpeech, stopAll: stopAll,
    setMuted: setMuted, isMuted: function () { return muted; }, ensure: ensure
  };
})();
