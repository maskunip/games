/* Core: helpers, game registry, PIN gate, play-time timer + lock screen. */
window.KP = window.KP || {};

KP.util = {
  shuffle: function (a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  },
  pick: function (a) { return a[Math.floor(Math.random() * a.length)]; },
  sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
  el: function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; },
  store: {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  }
};

KP.games = {};
KP.gameOrder = [];
KP.registerGame = function (g) { KP.games[g.id] = g; KP.gameOrder.push(g.id); };

/* ------------------------------------------------------------------ */
/* Overlays: PIN keypad, minutes chooser, grown-up menu               */
/* ------------------------------------------------------------------ */
KP.ui = (function () {
  var ov = null;
  function box() { return ov || (ov = document.getElementById('overlay')); }
  function open(node) { var o = box(); o.innerHTML = ''; o.appendChild(node); o.hidden = false; }
  function close() { var o = box(); o.hidden = true; o.innerHTML = ''; }
  return { open: open, close: close };
})();

KP.pin = (function () {
  var wrongCount = 0, coolUntil = 0;

  function getPin() { return KP.util.store.get('kp_pin', ''); }
  function hasPin() { return /^\d{4}$/.test(getPin()); }

  // Shows a 4-digit keypad. Resolves with the digits typed, or null when cancelled.
  function keypad(title, subtitle, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var buf = '';
      var card = KP.util.el('div', 'card');
      card.innerHTML = '<h2>' + title + '</h2><p>' + (subtitle || '') + '</p><div class="dots"><i></i><i></i><i></i><i></i></div>' +
        '<div class="keypad"></div><button class="link-btn" data-cancel>Cancel</button>';
      var pad = card.querySelector('.keypad');
      var dots = card.querySelectorAll('.dots i');
      var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
      keys.forEach(function (k) {
        var b = KP.util.el('button', 'key' + ((k === 'C' || k === '⌫') ? ' fn' : ''), k);
        b.setAttribute('data-k', k);
        pad.appendChild(b);
      });
      function paint() { for (var i = 0; i < 4; i++) dots[i].className = i < buf.length ? 'on' : ''; }
      card.addEventListener('click', function (ev) {
        var t = ev.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-cancel')) { KP.ui.close(); resolve(null); return; }
        var k = t.getAttribute('data-k'); if (!k) return;
        KP.audio.sfx('tap');
        if (k === 'C') buf = '';
        else if (k === '⌫') buf = buf.slice(0, -1);
        else if (buf.length < 4) buf += k;
        paint();
        if (buf.length === 4) {
          var v = buf;
          setTimeout(function () { KP.ui.close(); resolve(v); }, 120);
        }
      });
      KP.ui.open(card);
    });
  }

  function message(title, text) {
    return new Promise(function (resolve) {
      var card = KP.util.el('div', 'card', '<h2>' + title + '</h2><p>' + text + '</p><button class="row-btn">OK</button>');
      card.querySelector('button').onclick = function () { KP.ui.close(); resolve(); };
      KP.ui.open(card);
    });
  }

  // Ask for the existing PIN. Resolves true/false.
  function ask(reason) {
    var now = Date.now();
    if (now < coolUntil) {
      return message('Please wait', 'Too many wrong tries. Try again in ' + Math.ceil((coolUntil - now) / 1000) + ' seconds.').then(function () { return false; });
    }
    return keypad('🔒 Grown-ups only', reason || 'Enter your 4-digit PIN').then(function (v) {
      if (v == null) return false;
      if (v === getPin()) { wrongCount = 0; return true; }
      wrongCount++;
      if (wrongCount >= 4) { coolUntil = Date.now() + 30000; wrongCount = 0; }
      KP.audio.sfx('bad');
      return message('Wrong PIN', 'That PIN is not right.').then(function () { return false; });
    });
  }

  // Create (or change) the PIN. Resolves true when saved.
  function create() {
    return keypad('🔑 Create a PIN', 'Choose 4 digits. You will need it to give more play time.').then(function (a) {
      if (a == null) return false;
      return keypad('🔑 Type it again', 'Repeat the same 4 digits.').then(function (b) {
        if (b == null) return false;
        if (a !== b) { return message('Not the same', 'The two PINs were different. Please try again.').then(create); }
        KP.util.store.set('kp_pin', a);
        return true;
      });
    });
  }

  // Make sure a PIN exists, then verify it. Resolves true when the grown-up is confirmed.
  function gate(reason) {
    if (!hasPin()) return create();
    return ask(reason);
  }

  return { gate: gate, create: create, ask: ask, hasPin: hasPin, message: message };
})();

KP.chooseMinutes = function (title) {
  return new Promise(function (resolve) {
    var card = KP.util.el('div', 'card');
    card.innerHTML = '<h2>' + (title || '⏱ How long can we play?') + '</h2><div class="mins"></div><button class="link-btn" data-cancel>Cancel</button>';
    var g = card.querySelector('.mins');
    [10, 15, 20, 30].forEach(function (m) {
      var b = KP.util.el('button', '', m + ' min'); b.setAttribute('data-m', m); g.appendChild(b);
    });
    card.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-cancel')) { KP.ui.close(); resolve(null); return; }
      var m = parseInt(t.getAttribute('data-m'), 10);
      if (m) { KP.audio.sfx('good'); KP.ui.close(); resolve(m); }
    });
    KP.ui.open(card);
  });
};

/* ------------------------------------------------------------------ */
/* Timer: stores the END time, so closing/reopening the app can't reset it */
/* ------------------------------------------------------------------ */
KP.timer = (function () {
  var KEY = 'kp_session';
  var st = load(), iv = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function now() { return Date.now(); }

  function isLocked() { return !!st.locked || (!!st.endAt && now() >= st.endAt); }
  function isActive() { return !!st.endAt && !st.locked && now() < st.endAt; }
  function remaining() { return Math.max(0, (st.endAt || 0) - now()); }

  function paint() {
    var bar = document.getElementById('topbar');
    if (!bar) return;
    var total = st.total || 1;
    var done = isActive() ? 1 - remaining() / total : 1;
    done = Math.min(1, Math.max(0, done));
    document.getElementById('road-car').style.left = 'calc((100% - 64px) * ' + done.toFixed(4) + ')';
    var s = Math.ceil(remaining() / 1000);
    document.getElementById('road-time').textContent = isActive() ? (Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2)) : '';
  }

  function tick() {
    if (!st.endAt) return;
    if (st.locked) return;
    var r = remaining();
    paint();
    if (r <= 0) { lock(true); return; }
    if (r <= 60000 && !st.warned) {
      st.warned = true; save();
      KP.audio.sfx('beep');
      KP.audio.speak('One more minute! Let us finish what we are doing.');
    }
  }

  function startLoop() { if (!iv) iv = setInterval(tick, 500); }
  function stopLoop() { if (iv) { clearInterval(iv); iv = null; } }

  function start(min) {
    st = { endAt: now() + min * 60000, total: min * 60000, locked: false, warned: false };
    save(); startLoop(); paint(); hideLock();
  }

  function lock(speak) {
    st.locked = true; save();
    stopLoop();
    KP.audio.stopAll();
    if (KP.onLock) KP.onLock();
    showLock();
    if (speak) {
      KP.audio.sfx('win');
      setTimeout(function () { KP.audio.speak('Time is up! Great playing! Now let us go play outside.'); }, 700);
    }
  }

  function showLock() {
    var lk = document.getElementById('lock');
    lk.innerHTML = '<div class="lock-inner"><div class="emoji">🌳⚽</div><h1>Time to rest!</h1>' +
      '<h2>Let\'s go play outside!</h2><button class="small-link" id="lk-gu">🔒 Grown-up</button></div>';
    lk.hidden = false;
    document.getElementById('lk-gu').onclick = function () {
      KP.audio.unlock();
      KP.pin.gate('Enter your PIN to add play time').then(function (ok) {
        if (!ok) return;
        KP.chooseMinutes('⏱ Add play time').then(function (m) {
          if (m) { start(m); if (KP.onUnlock) KP.onUnlock(); }
        });
      });
    };
  }
  function hideLock() { var lk = document.getElementById('lock'); lk.hidden = true; lk.innerHTML = ''; }

  // Call once at startup and whenever the app comes back to the foreground.
  function check() {
    if (isLocked()) {
      if (!st.locked) { st.locked = true; save(); }
      stopLoop();
      if (KP.onLock) KP.onLock();
      showLock();
      return;
    }
    if (isActive()) { startLoop(); paint(); }
  }

  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('pageshow', check);

  return { start: start, lock: lock, check: check, isActive: isActive, isLocked: isLocked, remaining: remaining, paint: paint };
})();

/* ------------------------------------------------------------------ */
/* Grown-up menu (from the home screen)                               */
/* ------------------------------------------------------------------ */
KP.grownupMenu = function () {
  KP.pin.gate('Enter your PIN').then(function (ok) {
    if (!ok) return;
    var left = KP.timer.isActive() ? Math.ceil(KP.timer.remaining() / 60000) + ' min left' : 'No play time set';
    var card = KP.util.el('div', 'card');
    card.innerHTML = '<h2>👨‍👩‍👦 Grown-ups</h2><p>' + left + '</p>' +
      '<button class="row-btn" data-a="time">⏱ Start / add play time</button>' +
      '<button class="row-btn danger" data-a="lock">🔒 Done for today (lock now)</button>' +
      '<button class="row-btn" data-a="pin">🔑 Change PIN</button>' +
      '<button class="link-btn" data-a="close">Close</button>';
    card.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t) return;
      var a = t.getAttribute('data-a');
      KP.ui.close();
      if (a === 'time') KP.chooseMinutes().then(function (m) { if (m) { KP.timer.start(m); if (KP.onUnlock) KP.onUnlock(); } });
      else if (a === 'lock') { KP.timer.lock(false); }
      else if (a === 'pin') KP.pin.create().then(function (done) { if (done) KP.pin.message('Saved', 'Your new PIN is set.'); });
    });
    KP.ui.open(card);
  });
};
