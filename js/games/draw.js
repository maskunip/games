/* Game 4: Draw - free drawing with colors, stamps and spoken drawing ideas. */
(function () {
  var U = KP.util, A = KP.audio;

  var COLORS = [['black', '#212529'], ['red', '#e03131'], ['blue', '#1c7ed6'], ['green', '#2f9e44'],
    ['yellow', '#fcc419'], ['orange', '#f76707'], ['purple', '#7048e8'], ['brown', '#8d5a2b']];
  var STAMPS = [['🚜', 'Tractor'], ['🏍️', 'Motorbike'], ['🚒', 'Fire truck'], ['🦖', 'Dinosaur'], ['🚀', 'Rocket'], ['🌳', 'Tree'], ['⭐', 'Star'], ['🏠', 'House']];
  var SIZES = [6, 14, 30];
  var IDEAS = [
    'Draw a big truck!', 'Draw a road for the motorbike!', 'Draw a dinosaur!', 'Draw a rocket going to the moon!',
    'Draw a tall building!', 'Draw your favorite animal!', 'Draw a tractor on a farm!', 'Draw a fire truck with a long ladder!',
    'Draw a bridge over the water!', 'Draw a robot!', 'Draw your family!', 'Draw a mountain and the sun!'
  ];

  var alive = false, timers = [];

  function mount(root, age) {
    alive = true; timers = [];
    root.classList.add('draw');
    root.innerHTML =
      '<div class="prompt-bar"><div class="prompt-text" id="d-p">Draw anything you like! Tap the dice for an idea.</div>' +
      '<button class="replay" id="d-idea" aria-label="Drawing idea">🎲</button></div>' +
      '<div class="draw-wrap" id="d-wrap"><canvas id="canvas"></canvas></div>' +
      '<div class="toolbar" id="d-colors"></div><div class="toolbar" id="d-tools"></div>';
    var wrap = root.querySelector('#d-wrap'), canvas = root.querySelector('#canvas'), ctx = canvas.getContext('2d');
    var pt = root.querySelector('#d-p');
    var color = '#212529', tool = 'pen', sizeIdx = 1, stamp = '⭐', dpr = 1;
    var undo = [];

    function resize() {
      var r = wrap.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (canvas.width === w && canvas.height === h) return;
      var tmp = null;
      if (canvas.width > 0 && canvas.height > 0) {
        tmp = document.createElement('canvas'); tmp.width = canvas.width; tmp.height = canvas.height;
        tmp.getContext('2d').drawImage(canvas, 0, 0);
      }
      canvas.width = w; canvas.height = h;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      if (tmp) ctx.drawImage(tmp, 0, 0);
      undo = [];
    }
    var onResize = function () { resize(); };
    window.addEventListener('resize', onResize);
    requestAnimationFrame(resize);
    timers.push(setTimeout(resize, 150));

    function snapshot() {
      try {
        undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
        if (undo.length > 8) undo.shift();
      } catch (e) {}
    }

    // ----- toolbar -----
    var colorsEl = root.querySelector('#d-colors'), toolsEl = root.querySelector('#d-tools');
    var swEls = [];
    COLORS.forEach(function (c) {
      var b = U.el('button', 'sw'); b.style.background = c[1]; b.setAttribute('aria-label', c[0]);
      b.onclick = function () {
        color = c[1]; if (tool === 'eraser' || tool === 'stamp') setTool('pen');
        swEls.forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel');
        A.sfx('pop'); A.speak(c[0].charAt(0).toUpperCase() + c[0].slice(1) + '!');
      };
      if (c[1] === color) b.classList.add('sel');
      swEls.push(b); colorsEl.appendChild(b);
    });

    var toolBtns = {};
    function setTool(t) {
      tool = t;
      Object.keys(toolBtns).forEach(function (k) { toolBtns[k].classList.toggle('sel', k === t); });
      stampBtns.forEach(function (b) { b.classList.toggle('sel', t === 'stamp' && b.getAttribute('data-e') === stamp); });
    }
    function tb(label, cls) { var b = U.el('button', 'tb ' + (cls || ''), label); toolsEl.appendChild(b); return b; }

    var sizeBtns = [];
    SIZES.forEach(function (s, i) {
      var b = tb('<span class="sizedot" style="width:' + (8 + i * 8) + 'px;height:' + (8 + i * 8) + 'px"></span>');
      b.onclick = function () { sizeIdx = i; sizeBtns.forEach(function (x, j) { x.classList.toggle('sel', j === i); }); A.sfx('tap'); };
      if (i === sizeIdx) b.classList.add('sel');
      sizeBtns.push(b);
    });
    toolBtns.pen = tb('✏️', 'sel'); toolBtns.pen.onclick = function () { setTool('pen'); A.sfx('tap'); };
    toolBtns.eraser = tb('🧽'); toolBtns.eraser.onclick = function () { setTool('eraser'); A.sfx('tap'); A.speak('Eraser!'); };
    var stampBtns = [];
    STAMPS.forEach(function (s) {
      var b = tb(s[0]); b.setAttribute('data-e', s[0]);
      b.onclick = function () { stamp = s[0]; setTool('stamp'); A.sfx('pop'); A.speak(s[1] + '!'); };
      stampBtns.push(b);
    });
    var undoBtn = tb('↩️');
    undoBtn.onclick = function () {
      var s = undo.pop(); A.sfx('tap');
      if (s) ctx.putImageData(s, 0, 0);
    };
    var clr = tb('<i></i>🗑️', 'clear-ring'), clrT = null, clrHint = false;
    clr.addEventListener('pointerdown', function (e) {
      clr.classList.add('hold');
      clrT = setTimeout(function () {
        clr.classList.remove('hold'); clrT = null;
        snapshot(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        A.sfx('whoosh'); A.speak('All clean! Draw something new!');
      }, 750);
      timers.push(clrT);
    });
    function cancelClear() {
      clr.classList.remove('hold');
      if (clrT) { clearTimeout(clrT); clrT = null; if (!clrHint) { clrHint = true; A.speak('Hold the trash can to clear.'); } }
    }
    clr.addEventListener('pointerup', cancelClear);
    clr.addEventListener('pointerleave', cancelClear);
    clr.addEventListener('pointercancel', cancelClear);

    root.querySelector('#d-idea').onclick = function () {
      var idea = U.pick(IDEAS); pt.textContent = idea; A.sfx('pop'); A.speak(idea);
    };

    // ----- drawing -----
    var pid = null, last = null, mid = null;
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    }
    function brush() {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = SIZES[sizeIdx] * dpr * (tool === 'eraser' ? 1.8 : 1);
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.fillStyle = ctx.strokeStyle;
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (pid !== null) return;
      pid = e.pointerId; try { canvas.setPointerCapture(pid); } catch (er) {}
      e.preventDefault();
      snapshot();
      var p = pos(e);
      if (tool === 'stamp') {
        var px = [60, 100, 160][sizeIdx] * dpr;
        ctx.font = px + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(stamp, p.x, p.y);
        A.sfx('pop');
        pid = null;
        return;
      }
      brush();
      ctx.beginPath(); ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
      last = p; mid = p;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid || !last) return;
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e];
      if (!evs.length) evs = [e];
      brush();
      evs.forEach(function (ev) {
        var p = pos(ev);
        var m = { x: (last.x + p.x) / 2, y: (last.y + p.y) / 2 };
        ctx.beginPath(); ctx.moveTo(mid.x, mid.y); ctx.quadraticCurveTo(last.x, last.y, m.x, m.y); ctx.stroke();
        last = p; mid = m;
      });
    });
    function up(e) { if (e.pointerId === pid) { pid = null; last = null; } }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    root._cleanup = function () { window.removeEventListener('resize', onResize); };
    mount.cleanup = root._cleanup;
    A.speak('Draw anything you like! Tap the dice for an idea.');
  }

  function unmount() {
    alive = false; timers.forEach(clearTimeout); timers = [];
    if (mount.cleanup) { mount.cleanup(); mount.cleanup = null; }
  }

  KP.registerGame({ id: 'draw', title: 'Draw', say: 'Draw!', emoji: '🎨', minAge: 0, mount: mount, unmount: unmount });
})();
