/* Game 5 (age 5+): Puzzles - continue the pattern, and program a truck to reach the flag (first steps of coding). */
(function () {
  var U = KP.util, A = KP.audio;

  var THINGS = [
    { n: 'truck', e: '🚚' }, { n: 'bus', e: '🚌' }, { n: 'tractor', e: '🚜' }, { n: 'motorbike', e: '🏍️' },
    { n: 'fire truck', e: '🚒' }, { n: 'rocket', e: '🚀' }, { n: 'dinosaur', e: '🦖' }, { n: 'horse', e: '🐴' }
  ];
  var TEMPLATES = ['AB', 'AB', 'AAB', 'ABC', 'ABB'];

  // S = start, F = flag, # = rock
  var LEVELS = [
    ['....', 'S..F', '....'],
    ['S...', '....', '...F'],
    ['S.#.', '..#F', '....'],
    ['S.#.', '#.#.', '...F'],
    ['S..#', '.#..', '.#.#', '...F']
  ];
  var DIRS = { U: [-1, 0, '⬆️'], D: [1, 0, '⬇️'], L: [0, -1, '⬅️'], R: [0, 1, '➡️'] };

  var alive = false, timers = [], gen = 0;
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }

  function mount(root, age) {
    alive = true; timers = [];
    root.innerHTML = '<div class="tabs"><button class="tab sel" data-t="pat">🔁 Patterns</button><button class="tab" data-t="drive">🚚 Drive</button></div>' +
      '<div class="game" id="p-body" style="flex:1"></div>';
    var body = root.querySelector('#p-body');
    function select(t) {
      root.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-t') === t); });
      timers.forEach(clearTimeout); timers = []; A.stopSpeech();
      body.innerHTML = '';
      if (t === 'pat') patterns(body); else drive(body);
    }
    root.querySelector('.tabs').addEventListener('click', function (ev) {
      var b = ev.target.closest('.tab'); if (!b) return;
      A.sfx('pop'); select(b.getAttribute('data-t'));
    });
    select('pat');
  }

  /* ---------------- Patterns ---------------- */
  function patterns(body) {
    body.classList.remove('drive');
    var my = ++gen, round = 0, total = TEMPLATES.length;
    body.innerHTML = '<div class="prompt-bar"><div class="prompt-text">What comes next?</div><button class="replay" aria-label="Repeat">🔊</button></div>' +
      '<div class="stars"></div><div class="seq"></div><div class="choices n3"></div>';
    var stars = body.querySelector('.stars'), seq = body.querySelector('.seq'), ch = body.querySelector('.choices');
    var cur = null, locked = false, wrong = 0;
    body.querySelector('.replay').onclick = function () { A.sfx('tap'); A.speak('What comes next? Look at the pattern!'); };

    function paintStars() { var s = ''; for (var i = 0; i < total; i++) s += i < round ? '⭐' : '☆'; stars.textContent = s; }

    function build() {
      var tpl = TEMPLATES[round];
      var letters = {}, pool = U.shuffle(THINGS);
      var needed = tpl.split('').filter(function (c, i, a) { return a.indexOf(c) === i; });
      needed.forEach(function (l, i) { letters[l] = pool[i]; });
      var full = []; for (var i = 0; i < 6; i++) full.push(letters[tpl[i % tpl.length]]);
      var answer = full[5];
      var used = needed.map(function (l) { return letters[l]; });
      var opts = [answer];
      used.concat(pool.slice(needed.length)).forEach(function (t) { if (opts.length < 3 && opts.indexOf(t) < 0) opts.push(t); });
      return { shown: full.slice(0, 5), full: full, answer: answer, opts: U.shuffle(opts) };
    }

    function show() {
      if (my !== gen || !alive) return;
      if (round >= total) return finish();
      cur = build(); locked = false; wrong = 0; paintStars();
      seq.innerHTML = '';
      cur.shown.forEach(function (t) { seq.appendChild(U.el('div', 'cell', t.e)); });
      seq.appendChild(U.el('div', 'cell q', '?'));
      ch.innerHTML = '';
      cur.opts.forEach(function (t) {
        var b = U.el('button', 'choice', t.e); b.setAttribute('data-n', t.n);
        b.onclick = function () { pick(b, t); };
        ch.appendChild(b);
      });
      A.speak('What comes next? Look at the pattern!');
    }

    function pick(b, t) {
      if (locked) return;
      if (t === cur.answer) {
        locked = true; A.sfx('good'); b.classList.add('pulse');
        seq.lastChild.textContent = t.e; seq.lastChild.classList.remove('q');
        round++; paintStars();
        A.speak('Yes! ' + cur.full.map(function (x) { return x.n; }).join(', ') + '!').then(function () { later(show, 400); });
      } else {
        wrong++; A.sfx('bad'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
        A.speak('Oops! Look at the pattern again.');
        if (wrong >= 2) { var g = ch.querySelector('[data-n="' + cur.answer.n + '"]'); if (g) g.classList.add('hint'); }
      }
    }

    function finish() {
      A.sfx('win');
      var d = U.el('div', 'celebrate', '<div class="emoji">🧩</div><h1>Pattern master!</h1>');
      var again = U.el('button', 'big-btn green', '🔁 Again!');
      again.onclick = function () { A.sfx('pop'); patterns(body); };
      var go = U.el('button', 'big-btn blue', '🚚 Drive!');
      go.onclick = function () { A.sfx('pop'); body.parentNode.querySelector('[data-t="drive"]').click(); };
      d.appendChild(again); d.appendChild(go);
      body.appendChild(d);
      A.speak('You are a pattern master!');
    }
    show();
  }

  /* ---------------- Drive (tiny coding game) ---------------- */
  function drive(body) {
    var my = ++gen, lvl = 0;
    body.innerHTML = '<div class="prompt-bar"><div class="prompt-text" id="dr-p"></div><button class="replay" aria-label="Repeat">🔊</button></div>' +
      '<div class="grid-wrap" id="dr-grid"></div><div class="controls"><div class="queue" id="dr-q"></div>' +
      '<div class="arrows" id="dr-a"></div></div>';
    body.classList.add('drive');
    var pEl = body.querySelector('#dr-p'), gridWrap = body.querySelector('#dr-grid'),
      qEl = body.querySelector('#dr-q'), aEl = body.querySelector('#dr-a');
    var rows, cols, cells, start, goal, pos, queue, busy, cell, truck, prompt = '';

    body.querySelector('.replay').onclick = function () { A.sfx('tap'); A.speak(prompt); };

    ['U', 'L', 'D', 'R'].forEach(function (k) {
      var b = U.el('button', 'arrow', DIRS[k][2]);
      b.onclick = function () { if (busy || queue.length >= 12) return; A.sfx('tap'); queue.push(k); paintQueue(-1); };
      aEl.appendChild(b);
    });
    var del = U.el('button', 'arrow undo', '⌫'); del.onclick = function () { if (busy) return; queue.pop(); A.sfx('tap'); paintQueue(-1); };
    var go = U.el('button', 'arrow go', '▶ GO'); go.style.fontSize = '28px'; go.onclick = run;
    aEl.appendChild(del); aEl.appendChild(go);

    function say(t) { prompt = t; pEl.textContent = t; A.speak(t); }

    function load() {
      if (my !== gen || !alive) return;
      var L = LEVELS[lvl]; rows = L.length; cols = L[0].length;
      cells = []; queue = []; busy = false;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var ch = L[r][c];
        if (ch === 'S') start = [r, c];
        if (ch === 'F') goal = [r, c];
      }
      pos = start.slice();
      render();
      paintQueue(-1);
      say(lvl === 0 ? 'Tell the truck how to get to the flag! Tap the arrows, then press go!' : 'Help the truck reach the flag. Watch out for the rocks!');
    }

    function render() {
      var gr = gridWrap.getBoundingClientRect();
      cell = Math.max(40, Math.min(Math.floor((gr.width - 28) / cols), Math.floor((gr.height - 28) / rows), 96));
      gridWrap.innerHTML = '';
      var board = U.el('div', 'board');
      board.style.gridTemplateColumns = 'repeat(' + cols + ',' + cell + 'px)';
      board.style.gridAutoRows = cell + 'px';
      var L = LEVELS[lvl];
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var d = U.el('div', 'cellg', L[r][c] === '#' ? '🪨' : (L[r][c] === 'F' ? '🏁' : ''));
        d.style.fontSize = Math.floor(cell * 0.62) + 'px';
        board.appendChild(d);
      }
      truck = U.el('div', 'truck', '🚚');
      truck.style.width = cell + 'px'; truck.style.height = cell + 'px'; truck.style.fontSize = Math.floor(cell * 0.7) + 'px';
      board.appendChild(truck);
      gridWrap.appendChild(board);
      place(false);
    }

    function place(animate) {
      truck.style.transition = animate ? '' : 'none';
      truck.style.left = (6 + pos[1] * (cell + 4)) + 'px';
      truck.style.top = (6 + pos[0] * (cell + 4)) + 'px';
      if (!animate) { void truck.offsetWidth; truck.style.transition = ''; }
    }

    function paintQueue(active) {
      qEl.innerHTML = '';
      queue.forEach(function (k, i) { qEl.appendChild(U.el('div', 'qcmd' + (i === active ? ' run' : ''), DIRS[k][2])); });
    }

    function run() {
      if (busy) return;
      if (!queue.length) { A.sfx('bad'); A.speak('Tap the arrows first!'); return; }
      busy = true; pos = start.slice(); place(false);
      var i = 0, L = LEVELS[lvl];
      function step() {
        if (my !== gen || !alive) return;
        if (i >= queue.length) return finishRun();
        paintQueue(i);
        var d = DIRS[queue[i]], nr = pos[0] + d[0], nc = pos[1] + d[1];
        if (d[1] > 0) truck.style.transform = 'scaleX(-1)'; else if (d[1] < 0) truck.style.transform = '';
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || L[nr][nc] === '#') {
          A.sfx('bad'); truck.classList.add('shake');
          A.speak('Bump! Try again.');
          later(function () { truck.classList.remove('shake'); pos = start.slice(); place(false); truck.style.transform = ''; busy = false; paintQueue(-1); }, 1100);
          return;
        }
        pos = [nr, nc]; place(true); A.sfx('vroom');
        i++; later(step, 560);
      }
      function finishRun() {
        paintQueue(-1);
        if (pos[0] === goal[0] && pos[1] === goal[1]) {
          A.sfx('win'); A.speak('You did it! The truck got to the flag!');
          later(function () { lvl++; if (lvl >= LEVELS.length) allDone(); else load(); }, 2600);
        } else {
          A.sfx('bad'); A.speak('Almost! Change the arrows and try again.');
          later(function () { pos = start.slice(); place(false); truck.style.transform = ''; busy = false; }, 1200);
        }
      }
      step();
    }

    function allDone() {
      var d = U.el('div', 'celebrate', '<div class="emoji">🏁</div><h1>Super driver!</h1>');
      var again = U.el('button', 'big-btn green', '🔁 Again!');
      again.onclick = function () { A.sfx('pop'); drive(body); };
      d.appendChild(again); body.appendChild(d);
      A.speak('You are a super driver!');
    }

    requestAnimationFrame(load);
  }

  function unmount() { alive = false; gen++; timers.forEach(clearTimeout); timers = []; }

  KP.registerGame({ id: 'puzzles', title: 'Puzzles', say: 'Puzzles!', emoji: '🧩', minAge: 5, mount: mount, unmount: unmount });
})();
