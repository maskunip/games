/* Game 3: Build - a sandbox city with trucks, cranes and buildings, plus small voice-guided missions. */
(function () {
  var U = KP.util, A = KP.audio;

  var ITEMS = [
    { id: 'truck', e: '🚛', n: 'Truck', cat: 'vehicle', fx: 'horn' },
    { id: 'tractor', e: '🚜', n: 'Tractor', cat: 'vehicle', fx: 'vroom' },
    { id: 'firetruck', e: '🚒', n: 'Fire truck', cat: 'vehicle', fx: 'horn' },
    { id: 'police', e: '🚓', n: 'Police car', cat: 'vehicle', fx: 'beep' },
    { id: 'ambulance', e: '🚑', n: 'Ambulance', cat: 'vehicle', fx: 'beep' },
    { id: 'motorbike', e: '🏍️', n: 'Motorbike', cat: 'vehicle', fx: 'vroom' },
    { id: 'helicopter', e: '🚁', n: 'Helicopter', cat: 'vehicle', fx: 'whoosh', sky: true },
    { id: 'rocket', e: '🚀', n: 'Rocket', cat: 'vehicle', fx: 'whoosh', sky: true },
    { id: 'crane', e: '🏗️', n: 'Crane', cat: 'site', fx: 'rumble', big: true },
    { id: 'barrier', e: '🚧', n: 'Barrier', cat: 'site', fx: 'clank' },
    { id: 'house', e: '🏠', n: 'House', cat: 'building', fx: 'ding' },
    { id: 'tallbuilding', e: '🏢', n: 'Tall building', cat: 'building', fx: 'ding', big: true },
    { id: 'factory', e: '🏭', n: 'Factory', cat: 'building', fx: 'clank', big: true },
    { id: 'tree', e: '🌳', n: 'Tree', cat: 'nature', fx: 'leaf' },
    { id: 'mountain', e: '⛰️', n: 'Mountain', cat: 'nature', fx: 'rumble', big: true },
    { id: 'rock', e: '🪨', n: 'Rock', cat: 'nature', fx: 'clank' },
    { id: 'dinosaur', e: '🦖', n: 'Dinosaur', cat: 'animal', fx: 'rumble', big: true }
  ];
  function byId(id) { return ITEMS.filter(function (i) { return i.id === id; })[0]; }

  var MISSIONS3 = [
    { text: 'Put 2 vehicles in the city!', need: { vehicle: 2 } },
    { text: 'Build a house!', need: { house: 1 } },
    { text: 'Plant 2 trees!', need: { tree: 2 } },
    { text: 'Add a truck! Then tap it to make it go!', need: { truck: 1, drive: 1 } },
    { text: 'Add a tractor!', need: { tractor: 1 } },
    { text: 'Add a dinosaur!', need: { dinosaur: 1 } }
  ];
  var MISSIONS5 = [
    { text: 'Build 3 houses and 2 trees!', need: { house: 3, tree: 2 } },
    { text: 'Make a building site! Add a crane and 2 barriers.', need: { crane: 1, barrier: 2 } },
    { text: 'Park 4 vehicles, then drive one!', need: { vehicle: 4, drive: 1 } },
    { text: 'Build a tall building and a factory!', need: { tallbuilding: 1, factory: 1 } },
    { text: 'Add a dinosaur and 2 rocks!', need: { dinosaur: 1, rock: 2 } },
    { text: 'Add 3 vehicles and a fire truck! Make them all go!', need: { vehicle: 3, firetruck: 1, drive: 3 } }
  ];

  var timers = [], alive = false;
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }

  function mount(root, age) {
    alive = true; timers = [];
    var queue = [], done = 0, counters = {}, base = {}, mission = null;

    root.innerHTML =
      '<div class="mission"><div class="prompt-text" id="b-m"></div><button class="replay" aria-label="Repeat">🔊</button></div>' +
      '<div class="stars" id="b-stars"></div>' +
      '<div class="scene" id="scene"><div class="trash" id="trash" hidden>🗑️</div></div>' +
      '<div class="palette" id="pal"></div>';
    var scene = root.querySelector('#scene'), trash = root.querySelector('#trash'), mEl = root.querySelector('#b-m'),
      starsEl = root.querySelector('#b-stars'), pal = root.querySelector('#pal');

    root.querySelector('.replay').onclick = function () { A.sfx('tap'); if (mission) A.speak(mission.text); };

    function bump(id, cat) {
      counters[id] = (counters[id] || 0) + 1;
      if (cat) counters[cat] = (counters[cat] || 0) + 1;
      checkMission();
    }
    function nextMission() {
      if (!queue.length) queue = U.shuffle(age >= 5 ? MISSIONS5 : MISSIONS3);
      mission = queue.shift();
      base = {}; Object.keys(counters).forEach(function (k) { base[k] = counters[k]; });
      mEl.textContent = mission.text;
      A.speak('New mission! ' + mission.text);
    }
    function checkMission() {
      if (!mission) return;
      var ok = Object.keys(mission.need).every(function (k) { return (counters[k] || 0) - (base[k] || 0) >= mission.need[k]; });
      if (!ok) return;
      mission = null;
      done++;
      var s = ''; for (var i = 0; i < done; i++) s += '⭐';
      starsEl.textContent = s;
      A.sfx('win');
      A.speak('Mission complete! Great building!');
      later(nextMission, 3200);
    }

    function addItem(def) {
      var r = scene.getBoundingClientRect();
      var el = U.el('div', 'item' + (def.big ? ' big' : ''), def.e);
      el.setAttribute('data-id', def.id);
      var w = def.big ? 90 : 70;
      var x = 10 + Math.random() * Math.max(10, r.width - w - 20);
      var yMin = def.sky ? 6 : r.height * 0.30, yMax = def.sky ? r.height * 0.30 : r.height - w - 10;
      var y = yMin + Math.random() * Math.max(10, yMax - yMin);
      el.style.left = x + 'px'; el.style.top = y + 'px';
      scene.appendChild(el);
      var items = scene.querySelectorAll('.item');
      if (items.length > 30) items[0].remove();
      bindItem(el, def);
      A.sfx(def.cat === 'vehicle' ? 'pop' : def.fx);
      A.speak(def.n + '!');
      bump(def.id, def.cat);
    }

    function drive(el, def) {
      if (el._driving) return;
      el._driving = true;
      var W = scene.getBoundingClientRect().width;
      var L0 = parseFloat(el.style.left) || 0;
      A.sfx(def.fx === 'horn' ? 'horn' : 'vroom');
      later(function () { A.sfx('vroom'); }, 500);
      var d1 = 700 + (L0 + 100) / W * 1500, d2 = 700 + (W - L0) / W * 1200;
      var a1 = el.animate([{ left: L0 + 'px' }, { left: '-110px' }], { duration: d1, easing: 'ease-in', fill: 'forwards' });
      a1.onfinish = function () {
        if (!alive) return;
        var a2 = el.animate([{ left: (W + 20) + 'px' }, { left: L0 + 'px' }], { duration: d2, easing: 'ease-out', fill: 'forwards' });
        a2.onfinish = function () { a1.cancel(); a2.cancel(); el.style.left = L0 + 'px'; el._driving = false; if (alive) A.sfx('horn'); };
      };
      bump('drive');
    }

    function bindItem(el, def) {
      var pid = null, ox = 0, oy = 0, sx = 0, sy = 0, moved = 0;
      el.addEventListener('pointerdown', function (e) {
        if (el._driving || pid !== null) return;
        pid = e.pointerId; try { el.setPointerCapture(pid); } catch (er) {}
        var r = el.getBoundingClientRect();
        ox = e.clientX - r.left; oy = e.clientY - r.top; sx = e.clientX; sy = e.clientY; moved = 0;
        el.classList.add('drag');
        e.preventDefault();
      });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerId !== pid) return;
        moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy));
        if (moved < 8) return;
        var s = scene.getBoundingClientRect();
        var x = Math.min(Math.max(-10, e.clientX - s.left - ox), s.width - 40);
        var y = Math.min(Math.max(0, e.clientY - s.top - oy), s.height - 40);
        el.style.left = x + 'px'; el.style.top = y + 'px';
        trash.hidden = false;
        trash.classList.toggle('hot', overTrash(el));
      });
      function end(e) {
        if (e.pointerId !== pid) return;
        pid = null; el.classList.remove('drag');
        var wasHot = moved >= 8 && overTrash(el);
        trash.hidden = true; trash.classList.remove('hot');
        if (wasHot) { A.sfx('whoosh'); el.remove(); return; }
        if (moved < 8) {
          if (def.cat === 'vehicle') drive(el, def);
          else { A.sfx(def.fx); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
        } else { A.sfx('tap'); }
      }
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    }

    function overTrash(el) {
      var a = el.getBoundingClientRect(), t = trash.getBoundingClientRect();
      return Math.hypot((a.left + a.width / 2) - (t.left + t.width / 2), (a.top + a.height / 2) - (t.top + t.height / 2)) < 70;
    }

    ITEMS.forEach(function (def) {
      var b = U.el('button', 'pal', def.e);
      b.setAttribute('aria-label', def.n);
      b.onclick = function () { addItem(def); };
      pal.appendChild(b);
    });

    A.speak('Let us build a city!').then(function () { if (alive) later(nextMission, 300); });
  }

  function unmount() { alive = false; timers.forEach(clearTimeout); timers = []; }

  KP.registerGame({ id: 'build', title: 'Build', say: 'Build a city!', emoji: '🏗️', minAge: 0, mount: mount, unmount: unmount });
})();
