/* Clawed Club — screen glitches (draft, test triggers only).
   Press a number key (top row or keypad) to play one. Click or press Esc to end it early.
     1  black screen of death   — signal lost, a blinking cursor, then it reboots
     2  blue screen             — the club's own version: no Windows name or logo, no phone number,
                                  no links, never full screen, gone in a few seconds (fake system
                                  crashes are a classic scam, and security tools look for them)
     3  TV powering off         — the picture collapses to a line, then a dot; in the dark the gremlin
                                  types on his laptop, the page comes back on, and he walks off
                                  (the plain version is clawedClub.glitches.tvPlain())
     4  screen hit              — the page jolts and the display breaks where it was hit: cracks, dead
                                  black areas, rainbow shards, colored lines bleeding down
     5  half the screen         — one half turns an odd color
     6  jank                    — the screen stops drawing right: chunks jump, black holes
     7  TV static               — fades in, dips, in more, almost out, back in, then gone
     8  screen tearing          — strips of the picture slide sideways, out of sync
     9  artifacting             — blocks break up and smear like a bad video stream
   The older effects are still in the console: clawedClub.glitch(), .tear(), .terminal().
   Keys are ignored while typing in a form field. They also play on their own, rarely (see autoGlitch),
   and never for people whose device asks for reduced motion. */
(function () {
  var running = null;      // the glitch playing now: { end: function }
  var wrap = document.querySelector('.wrap');

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    e.setAttribute('aria-hidden', 'true');
    return e;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // Every glitch: start it, and hand back an end() that puts everything back
  function play(fn) {
    if (running) running.end();
    var done = false, cleanups = [];
    var g = {
      on: function (f) { cleanups.push(f); },
      get over() { return done; },
      end: function () {
        if (done) return;
        done = true;
        cleanups.reverse().forEach(function (f) { try { f(); } catch (e) {} });
        if (running === g) running = null;
      }
    };
    running = g;
    Promise.resolve(fn(g)).then(function () { g.end(); });
  }

  // A full-screen layer; clicking it ends the glitch
  function layer(g, cls, html) {
    var o = el('div', 'gx ' + cls, html);
    o.addEventListener('click', function () { g.end(); });
    document.body.appendChild(o);
    g.on(function () { o.remove(); });
    return o;
  }

  // ---- 1. Black screen of death ----
  async function blackScreen(g) {
    var o = layer(g, 'gx-black', '<div class="gx-term"><span class="gx-caret">_</span></div>');
    var term = o.querySelector('.gx-term');
    await wait(2200); if (g.over) return;
    var lines = ['signal lost', 'rebooting clawed club…', 'ok'];
    for (var i = 0; i < lines.length; i++) {
      var p = el('div', null); p.textContent = '> ' + lines[i];
      term.insertBefore(p, term.lastChild);
      await wait(i === 1 ? 900 : 450); if (g.over) return;
    }
    o.classList.add('is-leaving');
    await wait(350);
  }

  // ---- 2. Blue screen (the club's own) ----
  async function blueScreen(g) {
    var o = layer(g, 'gx-blue',
      '<div class="gx-blue-inner">' +
        '<p class="gx-face">:(</p>' +
        '<p>Clawed Club ran into a problem and needs to restart. A gremlin got into the wires. ' +
        'We\'re collecting some error info, and then we\'ll restart for you.</p>' +
        '<p><span class="gx-pct">0</span>% complete</p>' +
        '<p class="gx-small">Stop code: GREMLIN_IN_THE_WIRES</p>' +
      '</div>');
    var pct = o.querySelector('.gx-pct'), n = 0;
    while (n < 100) {
      await wait(rand(120, 420)); if (g.over) return;
      n = Math.min(100, n + Math.round(rand(4, 22)));
      pct.textContent = n;
    }
    await wait(500); if (g.over) return;
    o.classList.add('is-restarting');       // a moment of black before the page comes back
    await wait(450);
  }

  // ---- 3. TV powering off ----
  async function tvOff(g) {
    var mid = window.scrollY + window.innerHeight / 2;
    var back = layer(g, 'gx-tv-back');
    wrap.style.transformOrigin = '50% ' + mid + 'px';
    wrap.classList.add('gx-tv-off');
    g.on(function () { wrap.classList.remove('gx-tv-off', 'gx-tv-on'); wrap.style.transformOrigin = ''; });
    await wait(650); if (g.over) return;
    var dot = el('div', 'gx-tv-dot'); back.appendChild(dot);
    await wait(1300); if (g.over) return;
    dot.remove();
    wrap.classList.remove('gx-tv-off');
    wrap.classList.add('gx-tv-on');
    await wait(500);
  }

  // ---- 3 (with the gremlin). The TV powers off, and the gremlin fixes it ----
  // A greyish shape in the dark, then his laptop screen flicks on and lights him up,
  // crouched over it. He types, slams Enter, the page comes back on, he shuts the laptop,
  // tucks it under his arm and walks off the left of the screen.
  var LAPTOP = { case: [58, 62, 70], edge: [96, 101, 112], keys: [40, 43, 49], key: [74, 78, 88],
                 screen: [205, 230, 255], code: [120, 170, 225], dark: [24, 27, 33] };

  function gremlinStage(g) {
    var GR = window.ClawedGremlin;
    if (!GR) return null;
    var SW = 72, SH = 80, SX = 20;               // stage size; the sprite sits at x = 20
    var c = el('canvas', 'gx-gremlin');
    c.width = SW; c.height = SH;
    // small: his real pixel size (80 px tall), doubled only on very tall screens so he's still visible
    var scale = window.innerHeight >= 1400 ? 2 : 1;
    c.style.width = SW * scale + 'px'; c.style.height = SH * scale + 'px';
    var x = Math.round(window.innerWidth * 0.22 - SW * scale / 2);
    c.style.left = x + 'px';
    document.body.appendChild(c);
    g.on(function () { c.remove(); });
    var ctx = c.getContext('2d'), img = ctx.createImageData(SW, SH), cache = {};
    function pose(n) {
      if (!cache[n]) cache[n] = GR.frame(n).map(function (col) { return col ? GR.hexToRgba(col) : null; });
      return cache[n];
    }

    /* s: { pose, laptop: 'open' | 'closing1' | 'closing2' | 'closed' | 'tucked' | null,
            screen: 0..1, lines: [..], ambient: 0..1, glow: 0..1, ghost: 0..1 (grey shape) } */
    function draw(s) {
      var d = img.data; d.fill(0);
      function px(x, y, rgb, a) {
        if (x < 0 || y < 0 || x >= SW || y >= SH) return;
        var i = (y * SW + x) * 4;
        d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a === undefined ? 255 : a;
      }
      // light from the laptop screen falls off with distance, in 4 clear steps (pixel-art style)
      var LX = 12, LY = 62;
      function lit(rgb, x, y) {
        var k = s.ambient;
        if (s.glow > 0) {
          var a = Math.max(0, 1 - Math.hypot(x - LX, (y - LY) * 1.1) / 52);
          a = Math.ceil(a * 4) / 4;
          k += a * a * s.glow * 2.1;
        }
        return [Math.min(255, rgb[0] * k * .85), Math.min(255, rgb[1] * k * .95), Math.min(255, rgb[2] * k * 1.1)];
      }
      function shade(rgb) { return s.ghost ? null : lit(rgb, 0, 0); }

      // the laptop, open on the floor in front of him (drawn behind his hands)
      var lap = s.laptop;
      if (lap === 'open' || lap === 'closing1' || lap === 'closing2' || lap === 'closed') {
        for (var y = 73; y <= 76; y++) for (var x = 12 + (76 - y); x <= 40 - (y - 73); x++) {
          var edge = y === 76 || x === 12 + (76 - y);
          var key = y < 76 && x > 15 && (x + y) % 3 === 0;
          var col = edge ? LAPTOP.edge : key ? LAPTOP.key : LAPTOP.keys;
          if (s.screen > 0 && y < 75 && x < 30) col = col.map(function (v, j) { return v + LAPTOP.screen[j] * .12 * s.screen; });
          px(x, y, s.ghost ? [70, 70, 76] : lit(col, x, y), s.ghost ? Math.round(255 * s.ghost) : 255);
        }
        var h = lap === 'open' ? 17 : lap === 'closing1' ? 11 : lap === 'closing2' ? 5 : 1;
        for (var t = 0; t < h; t++) {                       // the lid leans back to the left
          var yy = 73 - t, x0 = 13 - Math.round(t * .45), w = 5;
          for (var xx = x0; xx < x0 + w; xx++) {
            var face = xx > x0 && xx < x0 + w - 1 && t > 0 && t < h - 1 && lap === 'open';
            var c2;
            if (s.ghost) { px(xx, yy, [70, 70, 76], Math.round(255 * s.ghost)); continue; }
            if (face && s.screen > 0) {
              var line = s.lines && s.lines[t % s.lines.length] > (xx - x0);
              c2 = (t % 2 && line ? LAPTOP.code : LAPTOP.screen).map(function (v, j) { return LAPTOP.dark[j] + (v - LAPTOP.dark[j]) * s.screen; });
            } else c2 = lit(face ? LAPTOP.dark : (xx === x0 ? LAPTOP.edge : LAPTOP.case), xx, yy);
            px(xx, yy, c2);
          }
        }
      }

      // a soft shadow on the floor once the room is lit
      if (s.ambient > .5 && !s.ghost) {
        var cx = s.pose.indexOf('side') === 0 ? 45 : s.pose.indexOf('walk') === 0 || s.pose === 'stand' ? 46 : 42;
        for (y = 77; y < 80; y++) for (x = cx - 17; x <= cx + 17; x++)
          if (Math.pow((x - cx) / 17, 2) + Math.pow((y - 78.6) / 1.6, 2) <= 1 && !d[(y * SW + x) * 4 + 3]) px(x, y, [0, 0, 0], 70);
      }

      // the gremlin
      var p = pose(s.pose), W = GR.width;
      for (var i = 0; i < p.length; i++) {
        if (!p[i]) continue;
        var sx = SX + i % W, sy = Math.floor(i / W);
        if (s.ghost) px(sx, sy, [70, 70, 76], Math.round(255 * s.ghost));
        else px(sx, sy, lit(p[i], sx, sy));
      }

      // the closed laptop, tucked under his near arm while he walks
      if (lap === 'tucked') {
        for (y = 37; y <= 52; y++) for (x = 61; x <= 65; x++) {
          var rim = x === 61 || y === 37, out = x === 65 || y === 52;
          px(x, y + (s.bob || 0), lit(out ? LAPTOP.dark : rim ? [150, 156, 170] : LAPTOP.edge, x, y));
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    return { canvas: c, draw: draw, scale: scale, x: x, width: SW * scale };
  }

  async function tvGremlin(g) {
    var mid = window.scrollY + window.innerHeight / 2;
    var back = layer(g, 'gx-tv-back');
    wrap.style.transformOrigin = '50% ' + mid + 'px';
    wrap.classList.add('gx-tv-off');
    g.on(function () { wrap.classList.remove('gx-tv-off', 'gx-tv-on'); wrap.style.transformOrigin = ''; });
    await wait(650); if (g.over) return;
    var dot = el('div', 'gx-tv-dot'); back.appendChild(dot);
    await wait(1300); if (g.over) return;
    dot.remove();

    var st = gremlinStage(g);
    function pageOn() {
      wrap.classList.remove('gx-tv-off');
      wrap.classList.add('gx-tv-on');
      back.classList.add('is-leaving');
    }
    if (!st) { pageOn(); await wait(500); return; }
    var s = { pose: 'crouch', laptop: 'open', screen: 0, lines: [3, 2, 3], ambient: 0, glow: 0, ghost: 0 };
    function newLines() { s.lines = [0, 1, 2].map(function () { return Math.floor(rand(1, 4)); }); }

    // 1. a greyish shape in the dark
    await wait(500); if (g.over) return;
    for (var t = 0; t <= 1; t += .1) { s.ghost = t * .5; st.draw(s); await wait(70); if (g.over) return; }
    await wait(900); if (g.over) return;

    // 2. the laptop screen flicks on and lights him up
    s.ghost = 0; s.ambient = .14;
    var flick = [1, 0, .6, 0, 1];
    for (var i = 0; i < flick.length; i++) {
      s.screen = flick[i]; s.glow = flick[i]; st.draw(s);
      await wait(i === flick.length - 1 ? 500 : rand(50, 110)); if (g.over) return;
    }

    // 3. he types
    var typing = ['type1', 'type2', 'type3'], last = '', stop = performance.now() + 2600;
    while (performance.now() < stop) {
      var n; do { n = typing[Math.floor(Math.random() * 3)]; } while (n === last);
      last = n; s.pose = n;
      if (Math.random() < .45) newLines();
      s.glow = rand(.9, 1);
      st.draw(s);
      await wait(Math.random() < .15 ? rand(260, 420) : rand(80, 150)); if (g.over) return;
    }
    s.pose = 'crouch'; st.draw(s); await wait(350); if (g.over) return;

    // 4. Enter
    s.pose = 'enter'; st.draw(s); await wait(260); if (g.over) return;
    s.pose = 'type3'; s.screen = 1; s.glow = 1.3; s.lines = [6, 6, 6]; st.draw(s); await wait(120); if (g.over) return;

    // 5. the screen comes back
    pageOn();
    s.pose = 'crouch';
    for (t = 0; t <= 1.001; t += .125) {
      s.ambient = .14 + .86 * t; s.glow = 1 - t; st.draw(s);
      await wait(55); if (g.over) return;
    }
    s.glow = 0; s.screen = 0; s.ambient = 1;
    await wait(500); if (g.over) return;

    // 6. he shuts the laptop, picks it up, stands
    var shut = ['closing1', 'closing2', 'closed'];
    for (i = 0; i < shut.length; i++) { s.laptop = shut[i]; st.draw(s); await wait(90); if (g.over) return; }
    await wait(350); if (g.over) return;
    s.laptop = 'tucked'; s.pose = 'stand'; st.draw(s);
    await wait(450); if (g.over) return;

    // 7. he turns side-on and walks off the left of the screen
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      st.canvas.style.transition = 'opacity .4s'; st.canvas.style.opacity = 0; await wait(450); return;
    }
    // 8-frame side-view walk; the planted foot slides back 3 px a frame, so the sprite moves
    // 3 px a frame to keep that foot stuck to the floor (no skating)
    var x = st.x, step = 0;
    s.laptop = null; s.bob = 0;                 // the side-view frames carry the laptop themselves
    while (x + st.width > 0) {
      s.pose = 'side' + (step % 8 + 1);
      st.draw(s);
      st.canvas.style.left = x + 'px';
      x -= 3 * st.scale;
      step++;
      await wait(70); if (g.over) return;
    }
  }

  // ---- 4. Screen hit: the display breaks ----
  // A dark impact hole with sharp radial cracks, dead black areas, shards full of rainbow noise,
  // colored lines bleeding down the panel and a washed-out patch in the far corner.
  var lastPointer = null;
  document.addEventListener('pointermove', function (e) { lastPointer = { x: e.clientX, y: e.clientY }; }, { passive: true });

  function canvasLayer(parent, W, H, cls) {
    var c = el('canvas', cls), dpr = window.devicePixelRatio || 1;
    c.width = W * dpr; c.height = H * dpr;
    parent.appendChild(c);
    var ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    return ctx;
  }

  async function screenHit(g) {
    var W = window.innerWidth, H = window.innerHeight;
    var p = lastPointer || { x: rand(W * .2, W * .45), y: rand(H * .3, H * .7) };
    wrap.classList.add('gx-jolt');
    g.on(function () { wrap.classList.remove('gx-jolt'); });
    var o = layer(g, 'gx-crack');
    var bleed = canvasLayer(o, W, H, 'gx-bleed');    // colored lines and the bright patch (these flicker)
    var glass = canvasLayer(o, W, H, 'gx-glass');    // black areas, shards and cracks
    var flash = el('div', 'gx-flash'); flash.style.left = p.x + 'px'; flash.style.top = p.y + 'px'; o.appendChild(flash);
    var shape = drawGlass(glass, p.x, p.y, W, H);
    await wait(120); if (g.over) return;
    await drawBleed(bleed, p.x, p.y, W, H, shape, g);
    await wait(5200); if (g.over) return;
    o.classList.add('is-leaving');
    await wait(600);
  }

  var NEON = ['#FF2D55', '#00E5FF', '#7CFF4F', '#3D5AFE', '#FF00E5', '#FFEA00', '#FFFFFF', '#00FF9C'];

  function stripePattern(ctx) {
    var s = document.createElement('canvas'); s.width = 48; s.height = 4;
    var x = s.getContext('2d');
    for (var i = 0; i < 48; i += Math.ceil(rand(1, 4))) {
      x.fillStyle = Math.random() < .25 ? '#000' : NEON[Math.floor(Math.random() * NEON.length)];
      x.fillRect(i, 0, Math.ceil(rand(1, 4)), 4);
    }
    return ctx.createPattern(s, 'repeat');
  }

  function jagged(x0, y0, ang, len, steps, wobble) {
    var pts = [[x0, y0]], cx = x0, cy = y0;
    for (var i = 0; i < steps; i++) {
      ang += rand(-wobble, wobble);
      cx += Math.cos(ang) * len / steps; cy += Math.sin(ang) * len / steps;
      pts.push([cx, cy]);
    }
    return pts;
  }

  function poly(ctx, pts) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  }

  function drawGlass(ctx, x, y, W, H) {
    var reach = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.1;
    // the damage spreads mostly away from the nearest edge
    var away = Math.atan2(H / 2 - y, W / 2 - x);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // dead black areas: wedges fanning out from the hole
    var wedges = Math.round(rand(3, 5));
    for (var i = 0; i < wedges; i++) {
      var a = away + rand(-1.1, 1.1), spread = rand(.08, .3), len = reach * rand(.35, .9);
      var edgeA = jagged(x, y, a - spread / 2, len, 8, .12), edgeB = jagged(x, y, a + spread / 2, len * rand(.6, 1), 8, .12);
      poly(ctx, edgeA.concat(edgeB.reverse()));
      ctx.fillStyle = 'rgba(0,0,0,.94)'; ctx.fill();
    }

    // shards full of rainbow noise: thin slivers pointing away from the hole
    var pat = stripePattern(ctx), slivers = Math.round(rand(4, 7));
    for (var s = 0; s < slivers; s++) {
      var sa = away + rand(-.9, .9), sr = rand(30, 120), sl = rand(90, 320), sw = rand(.05, .14);
      var bx = x + Math.cos(sa) * sr, by = y + Math.sin(sa) * sr;
      var pts = [[bx, by],
        [bx + Math.cos(sa - sw) * sl, by + Math.sin(sa - sw) * sl],
        [bx + Math.cos(sa) * sl * 1.15, by + Math.sin(sa) * sl * 1.15],
        [bx + Math.cos(sa + sw) * sl * .8, by + Math.sin(sa + sw) * sl * .8]];
      poly(ctx, pts); ctx.closePath();
      ctx.save(); ctx.translate(bx, by); ctx.rotate(rand(-.6, .6)); ctx.translate(-bx, -by);
      ctx.fillStyle = pat; ctx.globalAlpha = rand(.7, 1); ctx.fill(); ctx.restore();
      ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
    }

    // sharp radial cracks, thin and bright, with branches
    var arms = Math.round(rand(16, 24));
    for (var k = 0; k < arms; k++) {
      var ang = (k / arms) * Math.PI * 2 + rand(-.15, .15);
      var pts2 = jagged(x + Math.cos(ang) * 6, y + Math.sin(ang) * 6, ang, reach * rand(.3, 1), Math.round(rand(5, 9)), .1);
      poly(ctx, pts2);
      ctx.lineWidth = rand(.8, 1.6); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      if (Math.random() < .55) {
        var f = pts2[Math.round(rand(2, pts2.length - 2))];
        poly(ctx, jagged(f[0], f[1], ang + rand(-1, 1), reach * rand(.08, .25), 4, .15));
        ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
      }
    }
    // a few long cracks that cut across the panel
    for (var c = 0; c < 3; c++) {
      var ca = away + rand(-.5, .5);
      var start = [x + Math.cos(ca) * rand(40, 140), y + Math.sin(ca) * rand(40, 140)];
      poly(ctx, jagged(start[0], start[1], ca + rand(-1.4, 1.4), reach * rand(.5, .9), 10, .18));
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
    }

    // the hole: crushed ring, dark centre, chips
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,.9)'; ctx.fill();
    for (var r = 0; r < 26; r++) {
      var ra = rand(0, Math.PI * 2), rd = rand(9, 17);
      ctx.beginPath(); ctx.moveTo(x + Math.cos(ra) * rd, y + Math.sin(ra) * rd);
      ctx.lineTo(x + Math.cos(ra) * (rd + rand(3, 10)), y + Math.sin(ra) * (rd + rand(3, 10)));
      ctx.lineWidth = rand(.8, 2); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
    ctx.fillStyle = NEON[1]; ctx.fillRect(x + rand(-14, 14), y - rand(12, 22), 2, 2);
    return { away: away };
  }

  async function drawBleed(ctx, x, y, W, H, shape, g) {
    // washed-out patch in the corner furthest from the hit, with a grid of lines through it
    var cx = x < W / 2 ? W : 0, cy = y < H / 2 ? H : 0;
    var pw = rand(.25, .4) * W, ph = rand(.3, .5) * H;
    var px = cx === 0 ? 0 : W - pw, py = cy === 0 ? 0 : H - ph;
    // clip it to a broken, diagonal edge instead of a rectangle
    var sx = cx === 0 ? 1 : -1, sy = cy === 0 ? 1 : -1;
    var ex = cx + sx * pw, ey = cy + sy * ph;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, cy);
    var steps = 9;
    for (var j = 1; j < steps; j++) {
      var t = j / steps;
      ctx.lineTo(ex + (cx - ex) * t + rand(-30, 30), cy + (ey - cy) * t + rand(-30, 30));
    }
    ctx.lineTo(cx, ey); ctx.closePath(); ctx.clip();
    var grd = ctx.createLinearGradient(cx, cy, W - cx, H - cy);
    grd.addColorStop(0, 'rgba(190,240,255,.85)'); grd.addColorStop(.6, 'rgba(90,200,255,.35)'); grd.addColorStop(1, 'rgba(60,120,255,0)');
    ctx.fillStyle = grd; ctx.fillRect(px, py, pw, ph);
    for (var gx = px; gx < px + pw; gx += rand(3, 14)) {
      ctx.fillStyle = 'rgba(255,255,255,' + rand(.1, .5) + ')'; ctx.fillRect(gx, py, 1, ph);
    }
    for (var gy = py; gy < py + ph; gy += rand(4, 18)) {
      ctx.fillStyle = 'rgba(80,140,255,' + rand(.1, .45) + ')'; ctx.fillRect(px, gy, pw, 1);
    }
    ctx.restore();

    // colored lines bleeding down the panel, in a few bands, appearing in bursts
    var bands = Math.round(rand(2, 4));
    for (var b = 0; b < bands; b++) {
      var bx = b === 0 ? x + rand(-60, 160) : rand(0, W), bw = rand(40, 240);
      var top = Math.random() < .6 ? 0 : rand(0, y);
      for (var lx = bx; lx < bx + bw; lx += Math.ceil(rand(1, 6))) {
        var col = Math.random() < .2 ? '0,0,0' : hexToRgb(NEON[Math.floor(Math.random() * NEON.length)]);
        ctx.fillStyle = 'rgba(' + col + ',' + rand(.35, .9).toFixed(2) + ')';
        ctx.fillRect(lx, top, Math.random() < .85 ? 1 : 2, H - top);
      }
      await wait(rand(60, 180)); if (g.over) return;
    }
  }

  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }

  // ---- 7. TV static: fades in, dips, in more, almost out, back in, then gone ----
  async function tvStatic(g) {
    var o = layer(g, 'gx-static');
    var c = el('canvas'); o.appendChild(c);
    var scale = 2.5;
    c.width = Math.ceil(window.innerWidth / scale); c.height = Math.ceil(window.innerHeight / scale);
    var ctx = c.getContext('2d'), img = ctx.createImageData(c.width, c.height), d = img.data;
    var raf, roll = 0;
    (function frame() {
      for (var i = 0; i < d.length; i += 4) {
        var v = Math.random() * 255;
        d[i] = v * .92; d[i + 1] = v * .96; d[i + 2] = v; d[i + 3] = 255;
      }
      // a soft darker band that rolls up the screen
      roll = (roll + 3) % c.height;
      for (var y = 0; y < 18; y++) {
        var row = (c.height - roll + y) % c.height;
        for (var x = 0; x < c.width; x++) { var j = (row * c.width + x) * 4; d[j] *= .7; d[j + 1] *= .7; d[j + 2] *= .7; }
      }
      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(frame);
    })();
    g.on(function () { cancelAnimationFrame(raf); });
    var anim = o.animate([
      { opacity: 0,   offset: 0 },
      { opacity: .7,  offset: .12 },   // fade in
      { opacity: .45, offset: .24 },   // fade out slightly
      { opacity: .9,  offset: .38 },   // fade in more
      { opacity: .05, offset: .54 },   // almost gone
      { opacity: 1,   offset: .68 },   // back in
      { opacity: 1,   offset: .84 },
      { opacity: 0,   offset: 1 }      // gone
    ], { duration: 3600, easing: 'ease-in-out', fill: 'forwards' });
    await anim.finished.catch(function () {});
  }

  // ---- Copies of the page, for tearing and artifacting ----
  // Each slice is a full-screen layer holding a copy of the page, clipped to a strip or block.
  function makeSlice(parent) {
    var r = wrap.getBoundingClientRect();
    var s = el('div', 'gx-slice');
    var copy = wrap.cloneNode(true);
    copy.removeAttribute('id');
    Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    copy.classList.remove('gx-jolt', 'gx-tv-off', 'gx-tv-on');
    copy.style.cssText = 'position:absolute;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;';
    s.appendChild(copy);
    parent.appendChild(s);
    return { s: s, copy: copy, top: r.top };
  }
  function clipRect(sl, x, y, w, h) {
    sl.s.style.clipPath = 'inset(' + y + 'px ' + (window.innerWidth - x - w) + 'px ' + (window.innerHeight - y - h) + 'px ' + x + 'px)';
  }

  // ---- 8. Screen tearing: strips of the picture slide sideways, out of sync ----
  async function tearing(g) {
    var o = layer(g, 'gx-tearing');
    var slices = [makeSlice(o), makeSlice(o), makeSlice(o), makeSlice(o)];
    var W = window.innerWidth, H = window.innerHeight, stop = performance.now() + 1800;
    while (performance.now() < stop) {
      if (g.over) return;
      var y = rand(0, H * .3);
      slices.forEach(function (sl, i) {
        var h = rand(H * .06, H * .28);
        clipRect(sl, 0, y, W, h);
        var dx = (Math.random() < .5 ? -1 : 1) * rand(8, 70), dy = Math.random() < .25 ? rand(-6, 6) : 0;
        sl.copy.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px)';
        sl.s.style.visibility = Math.random() < .85 ? 'visible' : 'hidden';
        y += h + rand(0, H * .12);
      });
      await wait(rand(45, 140));
    }
  }

  // ---- 9. Artifacting: blocks of the picture break up like a bad video stream ----
  async function artifacting(g) {
    var o = layer(g, 'gx-artifacts');
    var W = window.innerWidth, H = window.innerHeight;
    var blocks = [], i;
    for (i = 0; i < 10; i++) blocks.push(makeSlice(o));
    var smear = makeSlice(o);
    var ctx = canvasLayer(o, W, H, 'gx-macro');
    var stop = performance.now() + 2600;
    while (performance.now() < stop) {
      if (g.over) return;
      // displaced blocks, on a 16px grid like video compression
      blocks.forEach(function (b) {
        var bw = 16 * Math.ceil(rand(1, 8)), bh = 16 * Math.ceil(rand(1, 4));
        var bx = 16 * Math.floor(rand(0, W / 16)), by = 16 * Math.floor(rand(0, H / 16));
        clipRect(b, bx, by, bw, bh);
        b.copy.style.transform = 'translate(' + (16 * Math.round(rand(-3, 3))) + 'px,' + (16 * Math.round(rand(-2, 2))) + 'px)';
      });
      // one row of pixels stretched into a smear
      var sy = rand(H * .1, H * .9), sh = rand(30, 120);
      clipRect(smear, 0, sy, W, sh);
      smear.copy.style.transformOrigin = '0 ' + (sy - smear.top) + 'px';
      smear.copy.style.transform = 'scaleY(' + (sh / 2).toFixed(0) + ')';
      // blocky green and magenta patches
      ctx.clearRect(0, 0, W, H);
      var n = Math.round(rand(4, 10));
      for (i = 0; i < n; i++) {
        var cx = 8 * Math.floor(rand(0, W / 8)), cy = 8 * Math.floor(rand(0, H / 8));
        var col = ['0,255,120', '255,0,200', '0,160,255', '140,255,0'][Math.floor(Math.random() * 4)];
        for (var k = 0; k < 14; k++) {
          ctx.fillStyle = 'rgba(' + col + ',' + rand(.25, .7).toFixed(2) + ')';
          ctx.fillRect(cx + 8 * Math.round(rand(-4, 4)), cy + 8 * Math.round(rand(-2, 2)), 8 * Math.ceil(rand(1, 3)), 8);
        }
      }
      await wait(rand(70, 200));
    }
  }

  // ---- 5. Half the screen turns an odd color ----
  async function halfColor(g) {
    var side = ['left', 'right', 'top', 'bottom'][Math.floor(Math.random() * 4)];
    // Every version flips the half to a light screen (the look of the white one). The colored ones then
    // push the whole half into one hue: lights turn solid yellow/blue/pink/green, text stays dark and readable.
    // Preview one from the console: clawedClub.glitches.half('yellow')
    var tint = ['white', 'yellow', 'blue', 'pink', 'green'][Math.floor(Math.random() * 5)];
    if (g.tint) tint = g.tint;
    layer(g, 'gx-half gx-half-' + side + ' gx-tint-' + tint);
    await wait(750);                    // same length as the code glitch (effects.js)
  }

  // ---- 6. Everything becomes jank: the screen stops drawing properly ----
  // Big rectangles of the page get drawn in the wrong place, some get stuck there while others keep
  // jumping, and the parts it never painted stay black (blocks, long bars, broken frame edges).
  // No color, no tilting: it should look like the graphics gave up, not like a collage.
  async function jank(g) {
    var o = layer(g, 'gx-jank');
    var W = window.innerWidth, H = window.innerHeight;
    var tiles = [], i;
    for (i = 0; i < 7; i++) tiles.push(makeSlice(o));
    var ctx = canvasLayer(o, W, H, 'gx-unpainted');

    function rollTile(t) {
      var w = rand(W * .15, W * .6), h = rand(H * .08, H * .45);
      clipRect(t, rand(-W * .05, W - w * .6), rand(-H * .05, H - h * .5), w, h);
      var dx = Math.random() < .3 ? 0 : rand(-W * .25, W * .25);
      var dy = Math.random() < .5 ? rand(-H * .03, H * .03) : rand(-H * .12, H * .12);
      t.copy.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px)';
      t.s.style.visibility = 'visible';
    }
    function paintHoles() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#000'; ctx.strokeStyle = '#000';
      var n = Math.round(rand(1, 3));
      for (var k = 0; k < n; k++) {                    // solid blocks it never drew
        ctx.fillRect(rand(0, W * .9), rand(0, H * .85), rand(40, W * .1), rand(H * .1, H * .45));
      }
      n = Math.round(rand(1, 3));
      for (k = 0; k < n; k++) {                        // long thin bars
        var bw = rand(W * .25, W);
        ctx.fillRect(Math.random() < .4 ? 0 : rand(0, W - bw), rand(0, H), bw, rand(4, 40));
      }
      if (Math.random() < .6) {                        // the edge of a frame that didn't clear (an L or a box)
        ctx.lineWidth = rand(6, 26);
        var fx = rand(0, W * .5), fy = rand(H * .2, H * .7), fw = rand(W * .2, W * .5), fh = rand(H * .15, H * .35);
        ctx.beginPath();
        ctx.moveTo(fx, fy); ctx.lineTo(fx, fy + fh); ctx.lineTo(fx + fw, fy + fh);
        if (Math.random() < .4) { ctx.lineTo(fx + fw, fy); ctx.closePath(); }
        ctx.stroke();
      }
    }

    tiles.forEach(rollTile);
    paintHoles();
    var stop = performance.now() + 4000;
    while (performance.now() < stop) {
      if (g.over) return;
      // Stutters: usually quick jumps, sometimes it freezes on a broken frame
      await wait(Math.random() < .2 ? rand(380, 700) : rand(60, 200));
      if (g.over) return;
      tiles.forEach(function (t) {
        var r = Math.random();
        if (r < .45) rollTile(t);                      // jumps somewhere new
        else if (r < .55) t.s.style.visibility = 'hidden';   // snaps back for a frame
        // otherwise it stays stuck where it was
      });
      if (Math.random() < .7) paintHoles();
    }
  }

  var GLITCHES = {
    '1': blackScreen, '2': blueScreen, '3': tvGremlin, '4': screenHit, '5': halfColor, '6': jank,
    '7': tvStatic, '8': tearing, '9': artifacting
  };

  // People whose device asks for less motion see no glitches at all.
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Glitches play on their own, rarely ----
  // At most one every 3 to 6 minutes across the whole site (shared between pages), never in the
  // first 45 seconds, never while someone is typing in a form, and never while the tab is hidden.
  // Each one plays before any repeats, so anyone who pokes around long enough sees them all.
  (function autoGlitch() {
    if (REDUCE) return;
    var KEY = 'clawedGlitches', MIN = 3 * 60e3, MAX = 6 * 60e3;
    var store = {};
    try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
    var nextAt = Math.max(Date.now() + 45e3, (store.last || 0) + MIN + Math.random() * (MAX - MIN));
    setInterval(function () {
      if (Date.now() < nextAt || running || document.hidden) return;
      var a = document.activeElement;
      if (a && a.closest && a.closest('input, textarea, select, [contenteditable]')) return;
      var keys = Object.keys(GLITCHES);
      var queue = (store.queue || []).filter(function (k) { return GLITCHES[k]; });
      if (!queue.length) {                                    // shuffle a fresh round
        queue = keys.slice();
        for (var i = queue.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = queue[i]; queue[i] = queue[j]; queue[j] = t; }
      }
      var k = queue.shift();
      store.queue = queue; store.last = Date.now(); save();
      nextAt = store.last + MIN + Math.random() * (MAX - MIN);
      play(GLITCHES[k]);
    }, 5000);
  })();

  document.addEventListener('keydown', function (e) {
    if (REDUCE) return;
    if (e.key === 'Escape' && running) { running.end(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    var t = e.target;
    if (t && (t.closest('input, textarea, select, [contenteditable]'))) return;
    var k = e.key;
    if (GLITCHES[k]) play(GLITCHES[k]);
  });

  window.clawedClub = window.clawedClub || {};
  window.clawedClub.glitches = {
    black: function () { play(blackScreen); }, blue: function () { play(blueScreen); },
    tv: function () { play(tvGremlin); }, tvPlain: function () { play(tvOff); }, hit: function () { play(screenHit); },
    half: function (tint) { play(function (g) { g.tint = tint; return halfColor(g); }); }, jank: function () { play(jank); },
    static: function () { play(tvStatic); }, tearing: function () { play(tearing); },
    artifacts: function () { play(artifacting); },
    stop: function () { if (running) running.end(); }
  };
})();
