/* Game 2: Find it! - listen to the voice and tap the right color, animal, vehicle, shape or number. */
(function () {
  var U = KP.util, A = KP.audio;

  var COLORS = [['red', '#e03131'], ['blue', '#1c7ed6'], ['green', '#2f9e44'], ['yellow', '#fcc419'], ['orange', '#f76707'],
    ['purple', '#7048e8'], ['brown', '#8d5a2b'], ['black', '#212529'], ['white', '#f8f9fa']];

  var THINGS = [
    { n: 'horse', e: '🐴', a: 3, p: 'horses' }, { n: 'cow', e: '🐮', a: 3, p: 'cows' }, { n: 'dog', e: '🐶', a: 3, p: 'dogs' },
    { n: 'cat', e: '🐱', a: 3, p: 'cats' }, { n: 'dinosaur', e: '🦖', a: 3, p: 'dinosaurs' }, { n: 'truck', e: '🚚', a: 3, p: 'trucks' },
    { n: 'fire truck', e: '🚒', a: 3, p: 'fire trucks' }, { n: 'bus', e: '🚌', a: 3, p: 'buses' }, { n: 'tractor', e: '🚜', a: 3, p: 'tractors' },
    { n: 'motorbike', e: '🏍️', a: 3, p: 'motorbikes' }, { n: 'rocket', e: '🚀', a: 3, p: 'rockets' },
    { n: 'lion', e: '🦁', a: 5, p: 'lions' }, { n: 'elephant', e: '🐘', a: 5, p: 'elephants' }, { n: 'tiger', e: '🐯', a: 5, p: 'tigers' },
    { n: 'monkey', e: '🐵', a: 5, p: 'monkeys' }, { n: 'helicopter', e: '🚁', a: 5, p: 'helicopters' },
    { n: 'police car', e: '🚓', a: 5, p: 'police cars' }, { n: 'ambulance', e: '🚑', a: 5, p: 'ambulances' }
  ];

  var SHAPES = {
    circle: '<circle cx="50" cy="50" r="40"/>',
    square: '<rect x="12" y="12" width="76" height="76" rx="6"/>',
    triangle: '<polygon points="50,10 92,88 8,88"/>',
    star: '<polygon points="50,6 62,38 96,38 68,58 79,92 50,71 21,92 32,58 4,38 38,38"/>'
  };
  var WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  var PRAISE = ['Yes!', 'Great job!', 'You got it!', 'Awesome!', 'Super!'];

  function others(arr, keyFn, exclude, n) {
    return U.shuffle(arr.filter(function (x) { return keyFn(x) !== exclude; })).slice(0, n);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function buildRound(type, age) {
    var n = age >= 5 ? 6 : 3, r, i;
    var things = THINGS.filter(function (t) { return t.a <= age; });
    var cols = age >= 5 ? COLORS : COLORS.slice(0, 5);

    if (type === 'color') {
      var c = U.pick(cols);
      var list = U.shuffle([c].concat(others(cols, function (x) { return x[0]; }, c[0], n - 1)));
      return {
        prompt: U.pick(['Tap the color ' + c[0] + '!', 'Find the color ' + c[0] + '!']),
        say: U.pick(['Can you tap the color ' + c[0] + '?', 'Find the color ' + c[0] + '!']),
        answer: c[0], praise: 'Yes! That is ' + c[0] + '!',
        choices: list.map(function (x) { return { key: x[0], cls: 'color', style: 'background:' + x[1], html: '' }; })
      };
    }
    if (type === 'thing') {
      var t = U.pick(things);
      var lt = U.shuffle([t].concat(others(things, function (x) { return x.n; }, t.n, n - 1)));
      return {
        prompt: 'Find the ' + t.n + '!',
        say: U.pick(['Can you find the ' + t.n + '?', 'Where is the ' + t.n + '? Tap it!']),
        answer: t.n, praise: 'Yes! That is the ' + t.n + '!',
        choices: lt.map(function (x) { return { key: x.n, cls: '', html: x.e }; })
      };
    }
    if (type === 'ct') {
      var cc = U.pick(COLORS.slice(0, 8)), tt = U.pick(things);
      var seen = {}, ch = [];
      function add(col, th) { var k = col[0] + '|' + th.n; if (seen[k]) return; seen[k] = 1; ch.push({ key: k, cls: 'ct', style: 'background:' + col[1], html: th.e }); }
      add(cc, tt);
      others(things, function (x) { return x.n; }, tt.n, 2).forEach(function (th) { add(cc, th); });
      others(COLORS.slice(0, 8), function (x) { return x[0]; }, cc[0], 2).forEach(function (col) { add(col, tt); });
      for (i = 0; ch.length < 6 && i < 20; i++) add(U.pick(COLORS.slice(0, 8)), U.pick(things));
      return {
        prompt: 'Find the ' + tt.n + ' on the ' + cc[0] + ' square!',
        say: 'Find the ' + tt.n + ' on the ' + cc[0] + ' square!',
        answer: cc[0] + '|' + tt.n, praise: 'Yes! The ' + tt.n + ' on the ' + cc[0] + ' square!',
        choices: U.shuffle(ch)
      };
    }
    if (type === 'count') {
      var max = age >= 5 ? 5 : 3, num = 1 + Math.floor(Math.random() * max), th = U.pick(things);
      var set = [num], tries = 0;
      while (set.length < 3 && tries++ < 50) { var v = 1 + Math.floor(Math.random() * (max + 1)); if (set.indexOf(v) < 0) set.push(v); }
      var seq = []; for (i = 1; i <= num; i++) seq.push(WORDS[i]);
      var cnt = ''; for (i = 0; i < num; i++) cnt += th.e;
      return {
        prompt: 'How many ' + th.p + '?', say: 'Count the ' + th.p + '. How many are there?',
        answer: String(num), count: cnt,
        praise: seq.join(', ') + '! ' + cap(WORDS[num]) + ' ' + (num === 1 ? th.n : th.p) + '!',
        choices: U.shuffle(set).map(function (x) { return { key: String(x), cls: 'num', html: String(x) }; })
      };
    }
    if (type === 'number') {
      var nn = 1 + Math.floor(Math.random() * 9), ns = [nn];
      while (ns.length < 4) { var q = 1 + Math.floor(Math.random() * 9); if (ns.indexOf(q) < 0) ns.push(q); }
      return {
        prompt: 'Find the number ' + WORDS[nn] + '!', say: 'Can you find the number ' + WORDS[nn] + '?',
        answer: String(nn), praise: 'Yes! That is ' + WORDS[nn] + '!',
        choices: U.shuffle(ns).map(function (x) { return { key: String(x), cls: 'num', html: String(x) }; })
      };
    }
    // shape
    var names = Object.keys(SHAPES), sn = U.pick(names);
    var shCols = ['#ff922b', '#4dabf7', '#51cf66', '#ffd43b'];
    return {
      prompt: 'Find the ' + sn + '!', say: 'Can you find the ' + sn + '?',
      answer: sn, praise: 'Yes! That is a ' + sn + '!',
      choices: U.shuffle(names).map(function (k, idx) {
        return { key: k, cls: '', html: '<svg viewBox="0 0 100 100" width="70%" height="70%" fill="' + shCols[idx % 4] + '" stroke="#1b2430" stroke-width="4">' + SHAPES[k] + '</svg>' };
      })
    };
  }

  var timers = [], alive = false;
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }

  function mount(root, age) {
    alive = true; timers = [];
    var plan = age >= 5
      ? U.shuffle(['color', 'thing', 'ct', 'ct', 'count', 'count', 'number', 'shape', 'thing', 'ct'])
      : U.shuffle(['color', 'color', 'color', 'thing', 'thing', 'thing', 'thing', 'count']);
    var idx = 0, round = null, locked = false, wrong = 0;

    root.innerHTML = '<div class="prompt-bar"><div class="prompt-text"></div><button class="replay" aria-label="Repeat">🔊</button></div>' +
      '<div class="stars"></div><div class="count-box" hidden></div><div class="choices"></div>';
    var pt = root.querySelector('.prompt-text'), stars = root.querySelector('.stars'),
      cb = root.querySelector('.count-box'), ch = root.querySelector('.choices');
    root.querySelector('.replay').onclick = function () { A.sfx('tap'); A.speak(round ? round.say : ''); };

    function paintStars() {
      var s = ''; for (var i = 0; i < plan.length; i++) s += i < idx ? '⭐' : '☆';
      stars.textContent = s;
    }

    function show() {
      if (!alive) return;
      if (idx >= plan.length) return finish();
      round = buildRound(plan[idx], age);
      locked = false; wrong = 0;
      pt.textContent = round.prompt;
      cb.hidden = !round.count; cb.textContent = round.count || '';
      ch.innerHTML = '';
      ch.className = 'choices n' + round.choices.length;
      round.choices.forEach(function (c) {
        var b = U.el('button', 'choice ' + (c.cls || ''), c.html);
        if (c.style) b.setAttribute('style', c.style);
        b.setAttribute('data-key', c.key);
        b.onclick = function () { pick(b, c.key); };
        ch.appendChild(b);
      });
      paintStars();
      A.speak(round.say);
    }

    function pick(btn, key) {
      if (locked) return;
      if (key === round.answer) {
        locked = true;
        A.sfx('good');
        btn.classList.add('pulse');
        idx++; paintStars();
        A.speak(round.praise).then(function () { later(show, 350); });
      } else {
        wrong++;
        A.sfx('bad');
        btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
        A.speak('Oops, try again! ' + round.say);
        if (wrong >= 2) {
          var good = ch.querySelector('[data-key="' + round.answer.replace(/"/g, '') + '"]');
          if (good) good.classList.add('hint');
        }
      }
    }

    function finish() {
      A.sfx('win');
      var d = U.el('div', 'celebrate', '<div class="emoji">🏆</div><h1>You found them all!</h1>');
      var again = U.el('button', 'big-btn green', '🔁 Again!');
      again.onclick = function () { A.sfx('pop'); unmount(); mount(root, age); };
      d.appendChild(again);
      root.appendChild(d);
      A.speak('You found them all! Amazing!');
    }

    show();
  }

  function unmount() { alive = false; timers.forEach(clearTimeout); timers = []; }

  KP.registerGame({ id: 'find', title: 'Find it!', say: 'Find it!', emoji: '🔍', minAge: 0, mount: mount, unmount: unmount });
})();
