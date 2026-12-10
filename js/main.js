/* App shell: welcome -> age -> grown-up timer -> game menu -> games */
(function () {
  var U = KP.util;
  var screen = document.getElementById('screen');
  var topbar = document.getElementById('topbar');
  var current = null;
  var where = 'welcome';
  var age = parseInt(U.store.get('kp_age', '0'), 10) || 0;

  function clear() {
    if (current) { try { current.unmount(); } catch (e) { console.error(e); } current = null; }
    screen.innerHTML = '';
    KP.audio.stopSpeech();
  }

  function grownupLink() {
    var b = U.el('button', 'small-link grownup', '👨‍👩‍👦 Grown-ups');
    b.onclick = function () { KP.audio.unlock(); KP.grownupMenu(); };
    return b;
  }

  function welcome() {
    clear(); where = 'welcome'; topbar.hidden = true;
    var d = U.el('div', 'screen-center',
      '<div class="vehicle-row">🏍️🚜🚒</div><h1>Play Time!</h1>' +
      '<button class="big-btn" id="go">▶ Let\'s play!</button>');
    d.appendChild(grownupLink());
    screen.appendChild(d);
    d.querySelector('#go').onclick = function () {
      KP.audio.unlock(); KP.audio.sfx('good');
      profile();
    };
  }

  function profile() {
    clear(); where = 'profile'; topbar.hidden = true;
    var d = U.el('div', 'screen-center',
      '<h2>How old are you?</h2>' +
      '<div class="age-row">' +
      '<button class="age-btn a3" data-age="3">3<small>years</small></button>' +
      '<button class="age-btn a5" data-age="5">5<small>years</small></button></div>');
    d.appendChild(grownupLink());
    screen.appendChild(d);
    KP.audio.speak('How old are you? Tap three, or five!');
    d.addEventListener('click', function (ev) {
      var b = ev.target.closest('.age-btn'); if (!b) return;
      age = parseInt(b.getAttribute('data-age'), 10);
      U.store.set('kp_age', String(age));
      KP.audio.unlock(); KP.audio.sfx('pop');
      ensureSession().then(function (ok) { if (ok) menu(true); });
    });
  }

  // A grown-up must enter the PIN and choose minutes before play starts.
  function ensureSession() {
    if (KP.timer.isActive()) return Promise.resolve(true);
    return KP.pin.gate('Grown-up: enter your PIN to start').then(function (ok) {
      if (!ok) return false;
      return KP.chooseMinutes().then(function (m) {
        if (!m) return false;
        KP.timer.start(m);
        return true;
      });
    });
  }

  function menu(greet) {
    clear(); where = 'menu'; topbar.hidden = false; KP.timer.paint();
    var grid = U.el('div', 'menu-grid');
    var n = 0;
    KP.gameOrder.forEach(function (id) {
      var g = KP.games[id];
      if ((g.minAge || 0) > age) return;
      n++;
      var t = U.el('button', 'tile t' + n, '<span>' + g.emoji + '</span>' + g.title);
      t.onclick = function () {
        KP.audio.sfx('pop');
        KP.audio.speak(g.say || g.title);
        openGame(id);
      };
      grid.appendChild(t);
    });
    screen.appendChild(grid);
    if (greet) KP.audio.speak('What do you want to play?');
  }

  function openGame(id) {
    clear(); where = 'game'; topbar.hidden = false;
    var root = U.el('div', 'game');
    screen.appendChild(root);
    current = KP.games[id];
    try { current.mount(root, age); } catch (e) { console.error(e); }
  }

  document.getElementById('btn-home').onclick = function () {
    KP.audio.sfx('tap');
    if (where === 'game') menu(false); else if (where === 'menu') profile();
  };

  var soundBtn = document.getElementById('btn-sound');
  function paintSound() { soundBtn.textContent = KP.audio.isMuted() ? '🔇' : '🔊'; }
  soundBtn.onclick = function () { KP.audio.setMuted(!KP.audio.isMuted()); paintSound(); KP.audio.sfx('tap'); };
  paintSound();

  KP.onLock = function () { clear(); topbar.hidden = true; where = 'locked'; };
  KP.onUnlock = function () { if (age) menu(false); else profile(); };

  document.addEventListener('visibilitychange', function () { if (document.hidden) KP.audio.stopAll(); });

  // Block pinch-zoom and double-tap zoom on iOS.
  ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });

  KP.timer.check();
  welcome();

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
