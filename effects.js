// Clawed Club — glitch and claw-tear effects, plus the application form handler.
// The page occasionally glitches; less often, two crossing claw swipes shred it open,
// chunks of the page fall away, glitched code shows through, and it heals in jumps.
(function () {
  'use strict';

  var CODE = [
    '// a gremlin was here..',
    'const club = { name: "Clawed Club", versions: ["juniors", "main", "adults"] };',
    'function apply(member) { return review(member).then(accept); }',
    'if (member.ai.codeCapable) enroll(member);',
    'adults.tiers[2] = { list: 1110, discount: 0.30, price: 1110 * 0.70 }; // 777',
    'queue.push({ event: "mini contest", using: "AI", open: true });',
    'mentor.assign(member, { from: "experienced coder" });',
    '// a gremlin was here..',
    'while (club.running) { build(); ship(); learn(); }',
    'if (main.members.length >= 8) main.moveTo("venue"); else main.meetOn("zoom");',
    'juniors.require({ parent: "present", contract: "signed" });',
    'log("claw marks detected … healing");'
  ];
  function codeLine(n) { return CODE[n % CODE.length] + '   ' + CODE[(n + 5) % CODE.length]; }

  // ---- Code layer (DOM) used by the glitch: thin bands of code flash ----
  var layer = document.querySelector('.code-layer');
  if (layer) {
    var out = [];
    for (var i = 0; i < 60; i++) {
      var l = codeLine(i).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      out.push(l.indexOf('//') === 0 ? '<span class="dim">' + l + '</span>' : l);
    }
    var pre = document.createElement('pre');
    pre.innerHTML = out.join('\n');
    layer.appendChild(pre);
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;
  var wrap = document.querySelector('.wrap');
  var busy = false;
  function blocked() { return busy || document.hidden || (reduce && reduce.matches); }

  // ---- Glitch ----
  function flashGlitch() {
    root.classList.remove('is-glitching');
    void root.offsetWidth;
    root.classList.add('is-glitching');
    setTimeout(function () { root.classList.remove('is-glitching'); }, 750);
  }
  function glitch() {
    if (blocked()) return;
    busy = true;
    flashGlitch();
    setTimeout(function () { busy = false; }, 750);
  }

  // ---- Helpers ----
  var css = getComputedStyle(root);
  function token(name, fallback) { return (css.getPropertyValue(name) || '').trim() || fallback; }
  var COLOR = {
    codeBg: token('--color-code-bg', '#060504'),
    code: token('--color-code', '#E0B878'),
    dim: token('--color-code-dim', '#7A6D5E'),
    surface: token('--color-surface', '#1C1815'),
    glitch: token('--color-glitch-a', '#B5653F'),
    fibre: '#E9DEC9',   // exposed paper fibre along the torn edge
    pulp: '#B7A78D',    // the thicker, darker layer of the sheet under the fibre
    chipEdge: '#4A4038'
  };
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  // Smooth 1-D noise from a few sine waves with random phases
  function wave(freqs) {
    var parts = freqs.map(function (f) { return { f: f, p: rand(0, Math.PI * 2), a: 1 / f }; });
    var norm = parts.reduce(function (s, p) { return s + p.a; }, 0);
    return function (t) {
      var v = 0;
      for (var i = 0; i < parts.length; i++) v += Math.sin(t * parts[i].f * Math.PI * 2 + parts[i].p) * parts[i].a;
      return v / norm;
    };
  }

  // ---- Canvas and code texture ----
  var canvas, ctx, texture, W, H, dpr, low, TEX_EXTRA = 200, TEX_PAD = 32;
  var MAX_PARTS = 140;
  function setup() {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'tear-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
    }
    var nw = window.innerWidth, nh = window.innerHeight;
    if (nw !== W || nh !== H) texture = null;
    W = nw; H = nh;
    dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);   // capped for low-end phones
    // Low-end mode: phones and weak devices skip the blurred shadows, which cost the most to draw
    low = W < 700 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!texture && W && H) buildTexture();
  }
  // The texture is TEX_PAD wider on each side so glitched bands can shift sideways without gaps
  function buildTexture() {
    texture = document.createElement('canvas');
    texture.width = Math.round((W + TEX_PAD * 2) * dpr);
    texture.height = Math.round((H + TEX_EXTRA) * dpr);
    var t = texture.getContext('2d');
    t.scale(dpr, dpr);
    t.fillStyle = COLOR.codeBg;
    t.fillRect(0, 0, W + TEX_PAD * 2, H + TEX_EXTRA);
    t.font = '13px "JetBrains Mono", ui-monospace, Consolas, monospace';
    t.textBaseline = 'top';
    for (var n = 0, y = 8; y < H + TEX_EXTRA; n++, y += 22) {
      var line = codeLine(n);
      t.fillStyle = line.indexOf('//') === 0 ? COLOR.dim : COLOR.code;
      t.fillText(line + '   ' + codeLine(n + 3) + '   ' + codeLine(n + 7), 14 - (n * 53) % 120, y);
    }
  }

  // ---- Slash geometry ----
  // a = [x0, y0, cx, cy, x1, y1] in px (a quadratic curve); width = largest half-width in px
  function makeSlash(a, width) {
    var N = 110, pts = [];
    var wob = wave([1.3, 2.9]), eR = wave([3, 7, 13]), eL = wave([3, 7, 13]), rR = wave([5, 11, 23]), rL = wave([5, 11, 23]);
    for (var j = 0; j <= N; j++) {
      var t = j / N, u = 1 - t;
      var x = u * u * a[0] + 2 * u * t * a[2] + t * t * a[4];
      var y = u * u * a[1] + 2 * u * t * a[3] + t * t * a[5];
      var dx = 2 * u * (a[2] - a[0]) + 2 * t * (a[4] - a[2]);
      var dy = 2 * u * (a[3] - a[1]) + 2 * t * (a[5] - a[3]);
      var len = Math.hypot(dx, dy) || 1, nx = dy / len, ny = -dx / len;
      var w = wob(t) * 5;
      x += nx * w; y += ny * w;
      var env = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.6);   // deep near the top, long tail
      pts.push({
        t: t, x: x, y: y, nx: nx, ny: ny,
        r: env * width * (1 + 0.55 * eR(t)), l: env * width * (1 + 0.55 * eL(t)),
        jr: rand(-1.6, 1.6), jl: rand(-1.6, 1.6),
        rimR: env * (3.5 + 3 * rR(t) + rand(0, 3.2) + (Math.random() < 0.07 ? rand(3, 8) : 0)),
        rimL: env * (3.5 + 3 * rL(t) + rand(0, 3.2) + (Math.random() < 0.07 ? rand(3, 8) : 0))
      });
    }
    // Bounding box of the fully open slash, so drawing only touches that area
    var bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    pts.forEach(function (p) {
      var m = Math.max(p.r + p.rimR, p.l + p.rimL) + 4;
      bx0 = Math.min(bx0, p.x - m); bx1 = Math.max(bx1, p.x + m);
      by0 = Math.min(by0, p.y - m); by1 = Math.max(by1, p.y + m);
    });
    var s = { pts: pts, op: new Float32Array(N + 1), hairs: [], front: -1, hp: -1, max: 0,
      bb: { x0: Math.max(0, Math.floor(bx0)), x1: Math.min(W, Math.ceil(bx1)), y0: Math.max(0, Math.floor(by0)), y1: Math.min(H, Math.ceil(by1)) } };
    for (var h = 0; h < 40; h++) {
      s.hairs.push({ j: Math.floor(rand(0.06, 0.94) * N), side: Math.random() < 0.5 ? 1 : -1, len: rand(2, 8), a: rand(-0.7, 0.7) });
    }
    return s;
  }
  function at(s, t) { return s.pts[Math.round(clamp(t) * (s.pts.length - 1))]; }

  // Distance from the centre line to one edge; rim adds the exposed paper border
  function edge(p, o, side, rim) {
    var d = side > 0
      ? p.r * o + (o > 0.02 ? p.jr + rim * p.rimR * Math.min(1, o * 2.5) : 0)
      : p.l * o + (o > 0.02 ? p.jl + rim * p.rimL * Math.min(1, o * 2.5) : 0);
    return Math.max(0, d) * side;
  }
  function outline(s, rim) {
    var P = s.pts, op = s.op, j, p, d;
    ctx.beginPath();
    for (j = 0; j < P.length; j++) {
      p = P[j]; d = edge(p, op[j], 1, rim);
      if (j) ctx.lineTo(p.x + p.nx * d, p.y + p.ny * d); else ctx.moveTo(p.x + p.nx * d, p.y + p.ny * d);
    }
    for (j = P.length - 1; j >= 0; j--) {
      p = P[j]; d = edge(p, op[j], -1, rim);
      ctx.lineTo(p.x + p.nx * d, p.y + p.ny * d);
    }
    ctx.closePath();
  }

  // Per-point openness: the rip travels down the slash; it heals from both ends toward the
  // middle, in jumpy steps
  function opening(s, ms, c) {
    var front = (ms - c.delay) / c.rip, hp = (ms - c.healAt) / c.heal, max = 0, P = s.pts;
    for (var j = 0; j < P.length; j++) {
      var t = P[j].t;
      var o = easeOut(clamp((front * 1.25 - t) / 0.25));
      var h = easeInOut(clamp(hp * 1.5 - (1 - Math.abs(t - 0.5) * 2) * 0.5));
      var v = o * (1 - h);
      if (hp > 0) v = Math.round(v * 5) / 5;
      s.op[j] = v; if (v > max) max = v;
    }
    s.front = front; s.hp = hp; s.max = max;
  }

  // ---- Particles: chunks of the page and paper flecks ----
  var parts = [];
  function poly(r) {
    var k = Math.floor(rand(4, 7)), v = [], a0 = rand(0, 6.28);
    for (var i = 0; i < k; i++) { var a = a0 + (i / k) * 6.28 + rand(-0.3, 0.3), rr = r * rand(0.5, 1); v.push(Math.cos(a) * rr, Math.sin(a) * rr); }
    return v;
  }
  function stepParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      q.life -= dt;
      if (q.life <= 0) { parts.splice(i, 1); continue; }
      q.vy += q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
    }
  }
  function drawParts() {
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      ctx.save();
      ctx.globalAlpha = Math.min(1, q.life / 0.4);
      ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.beginPath(); ctx.moveTo(q.v[0], q.v[1]);
      for (var k = 2; k < q.v.length; k += 2) ctx.lineTo(q.v[k], q.v[k + 1]);
      ctx.closePath();
      if (q.chip) {
        // a cheap hard shadow (an offset dark copy) instead of a blurred one
        ctx.save(); ctx.translate(1.5, 3);
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = q.fill; ctx.fill();
      if (q.chip) { ctx.lineWidth = 1.2; ctx.strokeStyle = COLOR.chipEdge; ctx.stroke(); }
      ctx.restore();
    }
  }

  // ---- Shake (moves the page and the tear together) ----
  var shakeAmp = 0, shakeDecay = 0;
  function kick(a, ms) { if (a >= shakeAmp) { shakeAmp = a; shakeDecay = a / (ms / 1000); } }

  // ---- The shred: two crossing swipes of three claws each ----
  var DURATION = 4800;
  function build() {
    var b = Math.max(13, Math.min(W, H) * 0.022) * 0.85, sl = [], k, s, x0, x1;
    for (k = 0; k < 3; k++) {                      // first swipe: down and to the left
      x0 = W * (0.3 + k * 0.1); x1 = x0 - W * 0.16;
      s = makeSlash([x0, H * 0.06, (x0 + x1) / 2 + W * 0.03, H * 0.38, x1, H * 0.72], b);
      s.c = { delay: k * 70, rip: 200, healAt: 2800 + k * 90, heal: 1100 };
      sl.push(s);
    }
    for (k = 0; k < 3; k++) {                      // second swipe: down and to the right
      x0 = W * (0.42 + k * 0.1); x1 = x0 + W * 0.16;
      s = makeSlash([x0, H * 0.28, (x0 + x1) / 2 - W * 0.03, H * 0.6, x1, H * 0.94], b);
      s.c = { delay: 560 + k * 70, rip: 200, healAt: 3050 + k * 90, heal: 1100 };
      sl.push(s);
    }
    return { slashes: sl, bands: [], bandAt: -1000, hit1: false, hit2: false, hit3: false };
  }

  function drawSlash(st, s, ms) {
    var healing = s.hp > 0;
    if (healing && Math.random() < 0.22) return;              // flicker while healing
    ctx.save();
    if (healing && Math.random() < 0.3) ctx.translate(rand(-7, 7), 0);

    // 1. the torn sheet's edge: darker pulp with a drop shadow, then pale fibre just inside it
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = low ? 4 : 10; ctx.shadowOffsetY = 2;
    outline(s, 1); ctx.fillStyle = COLOR.pulp; ctx.fill();
    ctx.restore();
    ctx.save();
    outline(s, 1); ctx.clip();
    outline(s, 0);
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = COLOR.fibre; ctx.stroke();
    ctx.restore();

    // 2. the opening: code behind the page, cut into shifted bands, with stray glitch bars
    ctx.save();
    outline(s, 0); ctx.clip();
    // Each band copies only the part of the texture inside this slash's box (no full-screen draws)
    var bh = H / st.bands.length, drift = (ms / 1000) * 18, bb = s.bb, bw = bb.x1 - bb.x0;
    for (var i = 0; i < st.bands.length; i++) {
      var y0 = Math.max(i * bh, bb.y0), y1 = Math.min((i + 1) * bh + 1, bb.y1);
      if (y1 <= y0 || bw <= 0) continue;
      var sx = bb.x0 - st.bands[i] + TEX_PAD, sy = y0 + drift;
      ctx.drawImage(texture, sx * dpr, sy * dpr, bw * dpr, (y1 - y0) * dpr, bb.x0, y0, bw, y1 - y0);
    }
    ctx.fillStyle = 'rgba(181,101,63,.45)';
    for (var r = 0; r < 2; r++) ctx.fillRect(bb.x0, rand(bb.y0, bb.y1), bw, rand(2, 5));
    if (!low) { ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 9; }
    ctx.lineWidth = low ? 4 : 3; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    outline(s, 0); ctx.stroke();
    ctx.restore();

    // 3. loose fibres reaching across the gap
    ctx.strokeStyle = 'rgba(233,222,201,.85)'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath();
    for (var h = 0; h < s.hairs.length; h++) {
      var f = s.hairs[h], p = s.pts[f.j], o = s.op[f.j];
      if (o < 0.12) continue;
      var d = edge(p, o, f.side, 0), sx = p.x + p.nx * d, sy = p.y + p.ny * d;
      var dx = -f.side * p.nx, dy = -f.side * p.ny, c = Math.cos(f.a), sn = Math.sin(f.a), L = f.len * Math.min(1, o * 1.5);
      ctx.moveTo(sx, sy); ctx.lineTo(sx + (dx * c - dy * sn) * L, sy + (dx * sn + dy * c) * L);
    }
    ctx.stroke();
    ctx.restore();
  }

  function frame(st, ms) {
    if (!st.hit1) { st.hit1 = true; kick(6, 300); }
    if (!st.hit2 && ms >= 560) { st.hit2 = true; kick(8, 360); flashGlitch(); }
    if (!st.hit3 && ms >= 2900) { st.hit3 = true; flashGlitch(); }
    if (ms - st.bandAt > 90) {
      st.bandAt = ms; st.bands = [];
      for (var b = 0; b < 9; b++) st.bands.push(Math.random() < 0.35 ? 0 : rand(-26, 26));
    }
    st.slashes.forEach(function (s) {
      opening(s, ms, s.c);
      if (s.front > 0 && s.front < 1.02 && parts.length < MAX_PARTS) {   // chunks break off where the claw is
        var p = at(s, s.front);
        for (var n = 0; n < 2; n++) {
          var side = Math.random() < 0.5 ? 1 : -1, sp = rand(40, 170);
          parts.push({ chip: true, x: p.x + p.nx * side * rand(4, 14), y: p.y,
            vx: p.nx * side * sp + rand(-30, 30), vy: p.ny * side * sp + rand(-140, -10),
            g: 1150, life: rand(1.1, 1.8), rot: rand(0, 6), vr: rand(-9, 9), v: poly(rand(5, 15)), fill: COLOR.surface });
        }
        parts.push({ x: p.x, y: p.y, vx: rand(-70, 70), vy: rand(-110, 10), g: 650, life: rand(0.6, 1.3),
          rot: rand(0, 6), vr: rand(-10, 10), v: poly(rand(1.2, 3.2)), fill: pick([COLOR.fibre, COLOR.pulp]) });
      }
      if (s.max > 0.004) drawSlash(st, s, ms);
    });
  }

  function tear() {
    if (blocked()) return;
    setup();
    if (!W || !H || !texture) return;
    busy = true;
    parts.length = 0; shakeAmp = 0;
    var st = build();
    canvas.hidden = false;
    var start = performance.now(), last = start;
    function finish() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.hidden = true;
      if (wrap) wrap.style.transform = '';
      parts.length = 0; busy = false;
    }
    (function step(now) {
      var ms = now - start, dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (ms >= DURATION) { finish(); return; }
      var sx = 0, sy = 0;
      if (shakeAmp > 0) {
        sx = rand(-1, 1) * shakeAmp; sy = rand(-1, 1) * shakeAmp;
        shakeAmp = Math.max(0, shakeAmp - shakeDecay * dt);
      }
      if (wrap) wrap.style.transform = (sx || sy) ? 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)' : '';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
      try { frame(st, ms); stepParts(dt); drawParts(); }
      catch (err) { finish(); throw err; }
      requestAnimationFrame(step);
    })(start);
  }

  // ---- Scheduling ----
  function between(a, b) { return rand(a, b) * 1000; }
  function loop(fn, min, max) {
    setTimeout(function tick() { fn(); setTimeout(tick, between(min, max)); }, between(min, max));
  }
  if (layer) {
    loop(glitch, 14, 32);    // occasional
    loop(tear, 50, 110);     // rarer
  }
  window.clawedClub = { glitch: glitch, tear: tear };   // for previewing the effects from the console

  // ---- Early bird offers: hide them once they have ended ----
  // Early-bird families pay 20% off for their first two months; this only hides the offer for new sign-ups.
  var EARLY_BIRD_END = new Date('2027-01-01T00:00:00-08:00');   // midnight, Vancouver time
  if (new Date() >= EARLY_BIRD_END) {
    [].forEach.call(document.querySelectorAll('[data-early-bird]'), function (el) { el.hidden = true; });
    [].forEach.call(document.querySelectorAll('[data-regular]'), function (el) { el.hidden = false; });
    [].forEach.call(document.querySelectorAll('[data-regular-text]'), function (el) { el.textContent = el.getAttribute('data-regular-text'); });
  }

  // ---- Applications close themselves between seasons ----
  // Outside the application windows, the locked form says when applications open again.
  // Season 1: open until February 1, 2027. Season 2: June 1 to August 1, 2027.
  // Season 3: December 1, 2027 to February 1, 2028. After that, add the next dates here.
  var CLOSED = [
    { from: '2027-02-01T00:00:00-08:00', to: '2027-06-01T00:00:00-07:00', opens: 'June 1, 2027' },
    { from: '2027-08-01T00:00:00-07:00', to: '2027-12-01T00:00:00-08:00', opens: 'December 1, 2027' },
    { from: '2028-02-01T00:00:00-08:00', to: null, opens: null }
  ];
  var nowMs = Date.now();
  CLOSED.forEach(function (w) {
    if (nowMs < new Date(w.from).getTime() || (w.to && nowMs >= new Date(w.to).getTime())) return;
    var when = w.opens ? 'They open again on ' + w.opens + ', so try again then.' : 'The next date will be posted here, so try again then.';
    [].forEach.call(document.querySelectorAll('.form-lock'), function (lock) {
      var tag = lock.querySelector('.lock-tag');
      if (tag) tag.textContent = 'Closed until next season. ' + when;
      var sr = lock.querySelector('.sr-only');
      if (sr) sr.textContent = 'Applications are closed until next season. ' + when;
      var form = lock.querySelector('form');
      if (form) form.inert = true;
    });
  });

  // ---- Application form ----
  // Forms marked data-google send their answers to a Google Form (the form's action URL).
  // Google does not let the page read its reply, so a sent request is treated as success;
  // answers can be checked in the Google Form's Responses tab.
  // Forms without data-google are not connected yet: nothing is sent or stored.
  var form = document.querySelector('form[data-apply]');
  if (form) {
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    function say(text, isError) {
      status.textContent = text;
      status.className = 'form-status' + (isError ? ' error' : '');
    }
    // Fields that only apply sometimes: data-show-when="<field name>" with data-below (number)
    // or data-equals (value). Hidden fields are disabled, so they are neither required nor sent.
    var conditional = form.querySelectorAll('[data-show-when]');
    function valueOf(name) {
      var el = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('[name="' + name + '"]:not([type="radio"]):not([type="checkbox"])');
      return el ? el.value : '';
    }
    function updateConditional() {
      [].forEach.call(conditional, function (box) {
        var v = valueOf(box.getAttribute('data-show-when')), show = false;
        if (box.hasAttribute('data-below')) show = v !== '' && Number(v) < Number(box.getAttribute('data-below'));
        if (box.hasAttribute('data-equals')) show = box.getAttribute('data-equals').split('|').indexOf(v) !== -1;   // several values: a|b
        box.hidden = !show;
        [].forEach.call(box.querySelectorAll('input, select, textarea'), function (el) { el.disabled = !show; });
      });
    }
    // Checkbox groups where at least one box must be ticked: fieldset[data-require-one]
    var groups = form.querySelectorAll('fieldset[data-require-one]');
    function checkGroups() {
      [].forEach.call(groups, function (g) {
        var boxes = g.querySelectorAll('input[type="checkbox"]'), any = g.querySelector('input:checked');
        if (boxes.length) boxes[0].setCustomValidity(any ? '' : 'Pick at least one.');
      });
    }
    if (conditional.length) { form.addEventListener('input', updateConditional); form.addEventListener('change', updateConditional); updateConditional(); }
    if (groups.length) { form.addEventListener('change', checkGroups); checkGroups(); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      checkGroups();
      if (!form.checkValidity()) {
        say('Some required fields are empty or invalid. Check the form and try again.', true);
        form.reportValidity();
        return;
      }
      // Honeypot: people never see this field, so if it has a value it was a bot.
      // Act as if it was sent, so the bot gets no signal, but send nothing.
      var trap = form.querySelector('.hp input');
      if (trap && trap.value) {
        form.reset();
        say('Thank you. Your application was sent, and we will reply by email.');
        return;
      }
      if (!form.hasAttribute('data-google')) {
        say('This form is not connected yet, so your application was not sent.', true);
        return;
      }
      button.disabled = true;
      say('Sending…');
      fetch(form.action, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: (function () { var d = new FormData(form); d.delete('website'); return new URLSearchParams(d).toString(); })()
      }).then(function () {
        form.reset();
        updateConditional(); checkGroups();
        say('Thank you. Your application was sent, and we will reply by email.');
      }).catch(function () {
        say('Your application could not be sent. Check your connection and try again, or email info@acespaders.com.', true);
      }).then(function () { button.disabled = false; });
    });
  }
})();
