/* Game 1: Garage - fix a motorbike. Drag parts, choose the right tool, turn the key, paint it. */
(function () {
  var U = KP.util, A = KP.audio;

  var DRAW = {
    wheel: '<circle r="40" fill="none" stroke="#1f2933" stroke-width="12"/><circle r="30" fill="#cbd5e1"/>' +
      '<g stroke="#64748b" stroke-width="4"><line x1="-28" y1="0" x2="28" y2="0"/><line x1="0" y1="-28" x2="0" y2="28"/>' +
      '<line x1="-20" y1="-20" x2="20" y2="20"/><line x1="-20" y1="20" x2="20" y2="-20"/></g><circle r="9" fill="#475569"/>',
    headlight: '<circle r="22" fill="#ffd43b" stroke="#4a5568" stroke-width="5"/><circle r="10" fill="#fff9db"/>' +
      '<g stroke="#ffd43b" stroke-width="5" stroke-linecap="round"><line x1="30" y1="-10" x2="46" y2="-16"/>' +
      '<line x1="32" y1="0" x2="48" y2="0"/><line x1="30" y1="10" x2="46" y2="16"/></g>',
    handlebar: '<path d="M-38 14 Q-10 -6 26 -10" fill="none" stroke="#4a5568" stroke-width="9" stroke-linecap="round"/>' +
      '<rect x="-46" y="8" width="18" height="14" rx="6" fill="#1f2933"/><rect x="18" y="-18" width="16" height="12" rx="5" fill="#1f2933"/>',
    engine: '<rect x="-38" y="-26" width="76" height="52" rx="10" fill="#94a3b8" stroke="#475569" stroke-width="5"/>' +
      '<g stroke="#475569" stroke-width="4"><line x1="-30" y1="-12" x2="10" y2="-12"/><line x1="-30" y1="0" x2="10" y2="0"/><line x1="-30" y1="12" x2="10" y2="12"/></g>' +
      '<circle cx="24" cy="0" r="8" fill="#e2e8f0" stroke="#475569" stroke-width="3"/>',
    seat: '<path d="M-42 8 Q-40 -16 -10 -16 L30 -16 Q44 -16 42 8 Z" fill="#1f2933" stroke="#0b1220" stroke-width="4"/>' +
      '<rect x="-40" y="8" width="80" height="8" rx="4" fill="#64748b"/>'
  };

  var GHOST = {
    wheel: '<circle r="46" class="slot-ghost"/>',
    headlight: '<circle r="28" class="slot-ghost"/>',
    handlebar: '<rect x="-50" y="-24" width="92" height="52" rx="16" class="slot-ghost"/>',
    engine: '<rect x="-44" y="-32" width="88" height="64" rx="14" class="slot-ghost"/>',
    seat: '<rect x="-48" y="-24" width="96" height="46" rx="16" class="slot-ghost"/>'
  };

  var SLOTS = [
    { id: 'wheelF', type: 'wheel', name: 'front wheel', x: 325, y: 195 },
    { id: 'wheelR', type: 'wheel', name: 'back wheel', x: 95, y: 195 },
    { id: 'headlight', type: 'headlight', name: 'headlight', x: 362, y: 104 },
    { id: 'handlebar', type: 'handlebar', name: 'handlebar', x: 306, y: 72 },
    { id: 'engine', type: 'engine', name: 'engine', x: 205, y: 180 },
    { id: 'seat', type: 'seat', name: 'seat', x: 135, y: 108 }
  ];
  var TYPE_NAME = { wheel: 'Wheel', headlight: 'Headlight', handlebar: 'Handlebar', engine: 'Engine', seat: 'Seat' };

  var COLORS = [['red', '#e03131'], ['blue', '#1c7ed6'], ['green', '#2f9e44'], ['yellow', '#fcc419'],
    ['orange', '#f76707'], ['black', '#343a40'], ['white', '#f1f3f5'], ['purple', '#7048e8']];

  var TOOLS = [['wrench', '🔧'], ['hammer', '🔨'], ['screwdriver', '🪛']];

  function bikeSvg(slots) {
    var s = '<svg id="bike-svg" viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg">';
    s += '<rect x="0" y="238" width="420" height="22" rx="8" fill="#3b4658"/>';
    // frame
    s += '<g stroke-linecap="round"><line x1="95" y1="195" x2="190" y2="176" stroke="#475569" stroke-width="10"/>' +
      '<line x1="135" y1="124" x2="100" y2="192" stroke="#475569" stroke-width="9"/>' +
      '<line x1="300" y1="92" x2="325" y2="195" stroke="#94a3b8" stroke-width="10"/>' +
      '<line x1="285" y1="122" x2="302" y2="98" stroke="#475569" stroke-width="9"/></g>';
    s += '<path d="M178 132 Q184 84 236 82 Q282 82 287 120 L272 142 L190 148 Z" style="fill:var(--bike)" stroke="rgba(0,0,0,.35)" stroke-width="4"/>';
    slots.forEach(function (sl) {
      s += '<g id="inst-' + sl.id + '" transform="translate(' + sl.x + ' ' + sl.y + ')" style="display:none"><g class="' + (sl.type === 'wheel' ? 'wheelg' : '') + '">' + DRAW[sl.type] + '</g></g>';
    });
    slots.forEach(function (sl) {
      s += '<g id="ghost-' + sl.id + '" transform="translate(' + sl.x + ' ' + sl.y + ')">' + GHOST[sl.type] + '</g>';
    });
    return s + '</svg>';
  }

  var timers = [], alive = false;
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }

  function mount(root, age) {
    alive = true; timers = [];
    root.classList.add('garage');
    var need = age >= 5 ? ['wheelF', 'wheelR', 'headlight', 'handlebar', 'engine', 'seat'] : ['wheelF', 'wheelR', 'headlight'];
    var filled = {};
    var step = 'parts';
    var prompt = '';
    var busy = false;

    root.innerHTML =
      '<div class="prompt-bar"><div class="prompt-text" id="g-prompt"></div><button class="replay" id="g-replay" aria-label="Repeat">🔊</button></div>' +
      '<div class="garage-stage"><div id="bike-wrap">' + bikeSvg(SLOTS) + '</div></div>' +
      '<div class="swatches" id="g-sw"></div><div class="tray" id="g-tray"></div>';
    var wrap = root.querySelector('#bike-wrap'), tray = root.querySelector('#g-tray'), pr = root.querySelector('#g-prompt');
    wrap.style.setProperty('--bike', '#e03131');

    // Parts that are not part of this level's puzzle are already on the bike.
    SLOTS.forEach(function (sl) {
      if (need.indexOf(sl.id) < 0) {
        root.querySelector('#inst-' + sl.id).style.display = '';
        root.querySelector('#ghost-' + sl.id).style.display = 'none';
        filled[sl.id] = true;
      }
    });

    var sw = root.querySelector('#g-sw');
    COLORS.forEach(function (c) {
      var b = U.el('button', 'sw'); b.style.background = c[1]; b.setAttribute('aria-label', c[0]);
      b.onclick = function () { wrap.style.setProperty('--bike', c[1]); A.sfx('pop'); A.speak(c[0].charAt(0).toUpperCase() + c[0].slice(1) + '!'); touch(); };
      sw.appendChild(b);
    });

    function setPrompt(text, speakIt, spoken) {
      prompt = text; pr.textContent = text;
      if (speakIt !== false) A.speak(spoken || text);
      touch();
    }
    var idleT = null;
    function touch() {
      clearTimeout(idleT);
      idleT = setTimeout(function () {
        if (!alive || busy) return;
        A.speak(prompt);
        glowNext(true);
      }, 16000);
      timers.push(idleT);
    }
    root.querySelector('#g-replay').onclick = function () { A.sfx('tap'); A.speak(prompt); touch(); };
    root.addEventListener('pointerdown', function () { touch(); });

    function nextSlot() { for (var i = 0; i < need.length; i++) if (!filled[need[i]]) return SLOTS.filter(function (s) { return s.id === need[i]; })[0]; return null; }

    function glowNext(force) {
      root.querySelectorAll('.slot-ghost.glow').forEach(function (g) { g.classList.remove('glow'); });
      if (!(age < 5 || force)) return;
      var n = nextSlot(); if (!n) return;
      var g = root.querySelector('#ghost-' + n.id + ' .slot-ghost'); if (g) g.classList.add('glow');
    }

    function promptNext(first) {
      var n = nextSlot(); if (!n) return;
      var txt = first ? 'Let\'s fix the motorbike! Find the ' + n.name + '.' : 'Now find the ' + n.name + '.';
      setPrompt(txt);
      glowNext(false);
    }

    function buildTray() {
      tray.innerHTML = '';
      var parts = [];
      need.forEach(function (id) { parts.push(SLOTS.filter(function (s) { return s.id === id; })[0].type); });
      if (age >= 5) parts.push('junk:🍌', 'junk:🧸');
      U.shuffle(parts).forEach(function (t) {
        var p = U.el('div', 'part');
        if (t.indexOf('junk:') === 0) { p.setAttribute('data-type', 'junk'); p.textContent = t.slice(5); p.setAttribute('data-name', t.slice(5) === '🍌' ? 'Banana' : 'Teddy bear'); }
        else { p.setAttribute('data-type', t); p.setAttribute('data-name', TYPE_NAME[t]); p.innerHTML = '<svg viewBox="-50 -50 100 100">' + DRAW[t] + '</svg>'; }
        bindDrag(p);
        tray.appendChild(p);
      });
    }

    function bindDrag(p) {
      var sx = 0, sy = 0, pid = null;
      p.addEventListener('pointerdown', function (e) {
        if (busy || pid !== null) return;
        pid = e.pointerId; try { p.setPointerCapture(pid); } catch (er) {}
        sx = e.clientX; sy = e.clientY;
        p.classList.remove('back'); p.classList.add('drag'); p.style.transform = 'scale(1.15)';
        A.sfx('tap'); A.speak(p.getAttribute('data-name'));
        e.preventDefault();
      });
      p.addEventListener('pointermove', function (e) {
        if (e.pointerId !== pid) return;
        p.style.transform = 'translate(' + (e.clientX - sx) + 'px,' + (e.clientY - sy) + 'px) scale(1.15)';
      });
      function end(e) {
        if (e.pointerId !== pid) return;
        pid = null; drop(p);
      }
      p.addEventListener('pointerup', end);
      p.addEventListener('pointercancel', end);
    }

    function bounceBack(p) {
      p.classList.add('back'); p.style.transform = '';
      later(function () { p.classList.remove('drag'); p.classList.remove('back'); }, 280);
    }

    function drop(p) {
      var type = p.getAttribute('data-type');
      var r = p.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var best = null, bestD = 1e9, nearWrong = false;
      SLOTS.forEach(function (sl) {
        if (filled[sl.id] || need.indexOf(sl.id) < 0) return;
        var g = root.querySelector('#ghost-' + sl.id + ' .slot-ghost').getBoundingClientRect();
        var d = Math.hypot(cx - (g.left + g.width / 2), cy - (g.top + g.height / 2));
        var rad = Math.max(g.width, g.height) / 2 + 26;
        if (d < rad) {
          if (sl.type === type) { if (d < bestD) { best = sl; bestD = d; } } else nearWrong = true;
        }
      });
      if (best) {
        filled[best.id] = true;
        p.remove();
        root.querySelector('#inst-' + best.id).style.display = '';
        root.querySelector('#ghost-' + best.id).style.display = 'none';
        A.sfx('clank');
        var left = need.filter(function (id) { return !filled[id]; }).length;
        if (left === 0) { A.speak('The ' + best.name + '! Great job!'); later(finishParts, 900); }
        else { A.speak('The ' + best.name + '! Great job!'); later(function () { promptNext(false); }, 1300); }
        return;
      }
      bounceBack(p);
      if (type === 'junk') { A.sfx('bad'); A.speak('Hmm, that is not a motorbike part!'); }
      else if (nearWrong) { A.sfx('bad'); A.speak('That one goes somewhere else. Try again!'); }
    }

    function finishParts() {
      if (!alive) return;
      root.querySelectorAll('.slot-ghost.glow').forEach(function (g) { g.classList.remove('glow'); });
      if (age >= 5) showTools(); else showKey();
    }

    function showTools() {
      step = 'tools';
      tray.innerHTML = '';
      setPrompt('Tighten the bolts! Tap the wrench.');
      var row = U.el('div', 'tool-row');
      U.shuffle(TOOLS).forEach(function (t) {
        var b = U.el('button', 'tool', t[1]);
        b.onclick = function () {
          if (t[0] === 'wrench') {
            A.sfx('clank'); later(function () { A.sfx('clank'); }, 220);
            A.speak('Clank clank! Nice and tight!');
            later(showKey, 1800);
            row.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          } else {
            A.sfx('bad'); b.classList.add('shake'); later(function () { b.classList.remove('shake'); }, 400);
            A.speak('That is the ' + t[0] + '. Find the wrench!');
          }
        };
        row.appendChild(b);
      });
      tray.appendChild(row);
    }

    function showKey() {
      if (!alive) return;
      step = 'key';
      tray.innerHTML = '';
      setPrompt('The motorbike is ready! Tap the key and go vroom!');
      var k = U.el('button', 'key-btn', '🔑');
      k.onclick = function () { k.disabled = true; drive(); };
      tray.appendChild(k);
    }

    function drive() {
      busy = true;
      tray.innerHTML = '';
      A.sfx('rev');
      A.speak('Vroom vroom!');
      var wheels = wrap.querySelectorAll('.wheelg');
      later(function () {
        wheels.forEach(function (w) { w.classList.add('spin'); });
        wrap.style.transform = 'translateX(115%)';
        A.sfx('vroom');
      }, 700);
      later(function () {
        wrap.style.transition = 'none';
        wrap.style.transform = 'translateX(-115%)';
        void wrap.offsetWidth;
        wrap.style.transition = 'transform 1.2s ease-out';
        wrap.style.transform = 'translateX(0)';
      }, 2500);
      later(function () {
        wheels.forEach(function (w) { w.classList.remove('spin'); });
        wrap.style.transition = '';
        A.sfx('horn');
        busy = false;
        showDone();
      }, 3800);
    }

    function showDone() {
      step = 'done';
      setPrompt('You are a great mechanic! Pick a color to paint your bike!');
      tray.innerHTML = '';
      var row = U.el('div', 'after-row');
      var again = U.el('button', 'big-btn green', '🔁 Again!');
      again.style.minWidth = '0';
      again.onclick = function () { A.sfx('pop'); reset(); };
      row.appendChild(again);
      tray.appendChild(row);
    }

    function reset() {
      timers.forEach(clearTimeout); timers = [];
      alive = false; mount(root, age);
    }

    buildTray();
    promptNext(true);
  }

  function unmount() { alive = false; timers.forEach(clearTimeout); timers = []; }

  KP.registerGame({ id: 'garage', title: 'Garage', say: 'Garage!', emoji: '🏍️', minAge: 0, mount: mount, unmount: unmount });
})();
