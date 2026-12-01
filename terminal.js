// Clawed Club — terminal glitch. The screen flickers into an old green-phosphor terminal,
// with every box and word staying exactly where it was, then flickers back.
// It paints a picture of the page on a canvas on top, measured from the real page,
// so nothing underneath moves or reflows.
(function () {
  'use strict';

  var BG = '#0d110d', GREEN = '#33ff33', DIM = '#22b822';
  var HOLD = 2600;                                   // ms on screen
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var running = false, canvas, ctx, base, W, H, dpr, cursor;

  // VT323 is self-hosted in fonts/fonts.css; it only downloads when the terminal runs

  function setup() {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.className = 'terminal-canvas';
      canvas.style.cssText = 'position:fixed;left:0;top:0;z-index:42;pointer-events:none;display:none';
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      base = document.createElement('canvas');
    }
    W = document.documentElement.clientWidth;        // leaves the scrollbar alone
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = base.width = Math.round(W * dpr);
    canvas.height = base.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }

  function onScreen(r) { return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; }
  function shown(el) {
    if (el.closest('.code-layer, .tear-canvas, .terminal-canvas, .hp, script, style')) return false;
    if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return el.getClientRects().length > 0;
  }
  function seen(colour) { return colour && colour !== 'transparent' && !/rgba\([^)]*,\s*0\)/.test(colour); }

  // Boxes: borders, filled buttons, tick boxes and list dashes
  function paintBoxes(t) {
    var all = document.body.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i], r = el.getBoundingClientRect();
      if (!onScreen(r) || !shown(el)) continue;
      var s = getComputedStyle(el);
      t.strokeStyle = DIM; t.lineWidth = 1;
      if (el.matches('input[type="checkbox"], input[type="radio"]')) {
        t.strokeStyle = GREEN; t.fillStyle = GREEN;
        var round = el.type === 'radio', cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        t.beginPath();
        if (round) t.arc(cx, cy, r.width / 2 - 0.5, 0, Math.PI * 2); else t.rect(r.left + 0.5, r.top + 0.5, r.width - 1, r.height - 1);
        t.stroke();
        if (el.checked) { t.beginPath(); if (round) t.arc(cx, cy, r.width / 2 - 4, 0, Math.PI * 2); else t.rect(r.left + 4, r.top + 4, r.width - 8, r.height - 8); t.fill(); }
        continue;
      }
      if (el.matches('.btn') && !el.matches('.ghost')) { t.fillStyle = GREEN; t.fillRect(r.left, r.top, r.width, r.height); }
      else if (el.matches('.btn')) t.strokeRect(r.left + 0.5, r.top + 0.5, r.width - 1, r.height - 1);
      [['Top', r.left, r.top + 0.5, r.right, r.top + 0.5], ['Bottom', r.left, r.bottom - 0.5, r.right, r.bottom - 0.5],
       ['Left', r.left + 0.5, r.top, r.left + 0.5, r.bottom], ['Right', r.right - 0.5, r.top, r.right - 0.5, r.bottom]]
        .forEach(function (e) {
          if (parseFloat(s['border' + e[0] + 'Width']) > 0 && s['border' + e[0] + 'Style'] !== 'none' && seen(s['border' + e[0] + 'Color'])) {
            t.beginPath(); t.moveTo(e[1], e[2]); t.lineTo(e[3], e[4]); t.stroke();
          }
        });
      if (el.tagName === 'LI' && s.display === 'list-item' && s.listStyleType !== 'none') {
        t.fillStyle = GREEN; t.fillRect(r.left - 12, r.top + parseFloat(s.fontSize) * 0.75, 6, 2);
      }
    }
  }

  // One word, squeezed or stretched to fill exactly the space the real word takes
  function word(t, text, r, s, colour) {
    var size = parseFloat(s.fontSize) * 1.15;
    t.font = size + 'px VT323, ui-monospace, Consolas, monospace';
    var w = t.measureText(text).width;
    if (!w) return;
    t.save();
    t.translate(r.left, r.top + r.height / 2);
    t.scale(r.width / w, 1);
    t.fillStyle = colour;
    t.shadowColor = colour === BG ? 'transparent' : 'rgba(51,255,51,.7)';
    t.shadowBlur = 5;
    t.fillText(text, 0, 0);
    t.restore();
    if (s.textDecorationLine.indexOf('line-through') > -1 || s.textDecorationLine.indexOf('underline') > -1) {
      t.fillStyle = colour;
      t.fillRect(r.left, s.textDecorationLine.indexOf('line-through') > -1 ? r.top + r.height / 2 : r.bottom - 2, r.width, 1);
    }
  }

  function paintText(t) {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), node, range = document.createRange();
    cursor = null;
    t.textBaseline = 'middle';
    while ((node = walker.nextNode())) {
      var el = node.parentElement;
      if (!el || el.closest('select, textarea') || !node.nodeValue.trim() || !shown(el)) continue;
      var box = el.getBoundingClientRect();
      if (el !== document.body && (box.bottom < -200 || box.top > H + 200)) continue;
      var s = getComputedStyle(el);
      var button = el.closest('.btn');
      var colour = button && !button.matches('.ghost') ? BG
        : el.closest('.muted, .lede, .eyebrow, .gutter, footer, label, h3, small, .len') ? DIM : GREEN;
      var re = /\S+/g, m;
      while ((m = re.exec(node.nodeValue))) {
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        var rects = range.getClientRects(), text = m[0];
        if (s.textTransform === 'uppercase') text = text.toUpperCase();
        if (rects.length === 1) {
          if (!onScreen(rects[0])) continue;
          word(t, text, rects[0], s, colour);
          if (!cursor && el.closest('h1')) cursor = {};
          if (el.closest('h1')) cursor = { x: rects[0].right + 6, y: rects[0].top, h: rects[0].height };
        } else {                                       // a word split over two lines: letter by letter
          for (var c = 0; c < m[0].length; c++) {
            range.setStart(node, m.index + c); range.setEnd(node, m.index + c + 1);
            var one = range.getClientRects()[0];
            if (one && onScreen(one)) word(t, text.charAt(c), one, s, colour);
          }
        }
      }
    }
    // Form fields: what is typed or selected
    [].forEach.call(document.querySelectorAll('select, input[type="text"], input[type="email"], input[type="tel"], input[type="number"], textarea'), function (f) {
      var r = f.getBoundingClientRect();
      if (!onScreen(r) || !shown(f)) return;
      var value = f.tagName === 'SELECT' ? (f.options[f.selectedIndex] || {}).text : f.value;
      if (!value) return;
      t.save(); t.beginPath(); t.rect(r.left, r.top, r.width, r.height); t.clip();
      t.font = parseFloat(getComputedStyle(f).fontSize) * 1.15 + 'px VT323, monospace';
      t.fillStyle = GREEN; t.fillText(value, r.left + 12, r.top + Math.min(r.height / 2, 22));
      t.restore();
    });
  }

  function paint() {
    var t = base.getContext('2d');
    t.setTransform(dpr, 0, 0, dpr, 0, 0);
    t.fillStyle = BG; t.fillRect(0, 0, W, H);
    paintBoxes(t);
    paintText(t);
    t.fillStyle = 'rgba(0,0,0,.2)';                     // scanlines
    for (var y = 0; y < H; y += 4) t.fillRect(0, y + 2, W, 2);
    var v = t.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)');
    t.fillStyle = v; t.fillRect(0, 0, W, H);             // curved-glass shading
  }

  // Torn horizontal bands for the moments of switching in and out
  function blit(torn, ms) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!torn) {
      ctx.drawImage(base, 0, 0);
      if (cursor && cursor.x && Math.floor(ms / 500) % 2 === 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = GREEN; ctx.fillRect(cursor.x, cursor.y + cursor.h * 0.12, cursor.h * 0.42, cursor.h * 0.7);
      }
      return;
    }
    for (var y = 0; y < canvas.height;) {
      var h = Math.round((12 + Math.random() * 70) * dpr);
      if (Math.random() < 0.55) {
        var shift = Math.round((Math.random() - 0.5) * 40 * dpr);
        ctx.drawImage(base, 0, y, canvas.width, h, shift, y, canvas.width, h);
      }
      y += h;
    }
  }

  function terminal(force) {
    if (running || (!force && (document.hidden || (reduce && reduce.matches)))) return false;
    var a = document.activeElement;                      // never interrupt someone filling in the form
    if (!force && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    if (document.querySelector('.tear-canvas:not([hidden])')) return false;
    running = true;
    var go = function () {
      setup(); paint();
      canvas.style.display = 'block';
      var start = performance.now(), dirty = false;
      var moved = function () { dirty = true; };
      window.addEventListener('scroll', moved, { passive: true });
      window.addEventListener('resize', moved);
      (function step(now) {
        var ms = now - start;
        if (ms >= HOLD) {
          canvas.style.display = 'none'; running = false;
          window.removeEventListener('scroll', moved); window.removeEventListener('resize', moved);
          return;
        }
        if (dirty) { dirty = false; setup(); paint(); }
        // two quick breaks going in and two going out, so it never flashes more than three times a second
        var tIn = ms < 130 || (ms >= 260 && ms < 360);
        var tOut = ms > HOLD - 130;
        var gone = (ms >= 130 && ms < 190) || (ms > HOLD - 300 && ms < HOLD - 240);
        if (gone) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
        else blit(tIn || tOut, ms);
        requestAnimationFrame(step);
      })(start);
    };
    if (document.fonts && document.fonts.load) document.fonts.load('20px VT323').then(go, go); else go();
    return true;
  }

  (function schedule() {                                 // now and then, every 25 to 45 seconds
    setTimeout(function () { terminal(false); schedule(); }, 25000 + Math.random() * 20000);
  })();

  window.clawedClub = window.clawedClub || {};
  window.clawedClub.terminal = function () { return terminal(true); };   // preview from the console
})();
