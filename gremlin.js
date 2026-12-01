/* Clawed Club gremlin: pixel sprite traced from SpaceWize's sketch, neutral pose.
   A skinny, chill, quiet techy who happens to look like he lives in a cave.

   How it's built:
   - MAP is the sketch traced down to 48 x 80 pixels, then cleaned by hand
     (codes below). The shapes, wrinkles and hoodie lines come from the sketch.
   - Shading is procedural: each pixel is lit from the top left based on where
     it sits inside its shape, then sorted into 4 clear tones.
   - Outlines, the collar and cuff edges, and the sneakers are added on top.
   Use: ClawedGremlin.draw(canvas, { hood: true })  ->  a 48 x 80 sprite at 1x. */
(function () {
  'use strict';

  var W = 48, H = 80;

  /* MAP codes: . empty   s skin   c skin crease   e skin highlight   f skin deep shadow   q skin line
                h hoodie  l hoodie seam   k eye   g eye glint   m mouth   t tooth   n claw   N claw tip */
  var MAP = [
    '................................................',
    '................................................',
    '................................................',
    '................................................',
    '................................................',
    '..............ssssssss..........................',
    '............ssssssssssss........................',
    '...........ssssccsscccsscs......................',
    '...........ssssssssssssssss.....................',
    '..........ssscccsscccsscccss.......s............',
    '..........sscsssccsssccssscs.....sss............',
    '..........sscccssccsscccscss...scss.............',
    '..........sssssccsssssssssss.sscss..............',
    '......sss.scccscsscccccssssssscss...............',
    '....ssccssskgsssssskgsscsssssss.................',
    '.....ssscsskksseqsskkscssssss...................',
    '.......ssscsssseqsssscscsssss..hhhhh............',
    '..........sccsseqscccsssssssshhhhhhhhh..........',
    '..........ccssesqsscccscsssshhhhhhhhhhh.........',
    '..........scssesqsssssscsssslhhhhhhhhhhh........',
    '..........scsesmqscsssscssshlhhhhhhhhhhh........',
    '...........seqqqsssccssssshlhhhhhhhhhh..........',
    '...........sqscsssssscsssshhhhhhhhhhh...........',
    '............ssscmmtmmmcsssssshhhhhhhhhh.........',
    '............scscscccsscssssssshhhhhhhhhhh.......',
    '.............scssscsscssssssshlhhhhhhhhhh.......',
    '............hhhccccccssssssshhhllllllllllh......',
    '............hhhscsccscssssshhhhhhhhhhhhhhh......',
    '............hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh.....',
    '............hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh....',
    '...........hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '............hhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '............hhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '............hhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '...........hhhhhhlhhhlllllllllllllllhhh.hhhh....',
    '..........hhhhhhhlhhhlhhhhhhhhhhhhhlhhh.hhhhh...',
    '........llllllll.hhhhlhhhhhhhhhhhhhlhhh.hhhhh...',
    '.......hhhhhhhh..hhhhlhhhhhhhhhhhhhlhhh.hhhhh...',
    '.......hhhhhhh...hhhhlhhhhhhhhhhhhhlhhhlhhhh....',
    '........hhhhhhh...hhhlhhhhhhhhhhhhhlhhhllllll...',
    '.......sssss......hhhlhhhhhhhhhhhhhlh...hhhhh...',
    '......ssssss......hhhlllllllllllllllh...ssss....',
    '.....scscscs......hhhhhhhhhhhhhhhhhhh..scscs....',
    '....ssssssss......hhhhhhhhhhhhhhhhhhh.ssssss....',
    '....s.s.s.sss.....llllllllllllllllllllls.s.s....',
    '...s.s.s.s..s.....hhhhhhhhhhhhhhhhhhhhhs.s.s....',
    '...s.s.s.n..s.....hhhhhhhhhhhhhhhhhhhhhn.n.n....',
    '...n.n.n.N..n.....hhhhhhhhhhhhhhhhhhhhh..N..N...',
    '..N.N..N....N......sss........sss...............',
    '...................sss........sss...............',
    '...................sss........sss...............',
    '...................ssss.......sss...............',
    '...................sssss......ssss..............',
    '....................ccs......s.sss..............',
    '.....................sss.......ccs..............',
    '.....................sss.......sss..............',
    '.....................sss.......sss..............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '................................................'
  ];

  /* The same gremlin with his hood up (from the second sketch). */
  var MAP_HOOD = [
    '................................................',
    '................................................',
    '................................................',
    '...............hhhhhhhh.........................',
    '.............hhhhhhlhhhhh.......................',
    '...........hhhhhhhhlhhhhhhh.....................',
    '..........hhhhhhhhhlhhhhhhhh....................',
    '.........hhhhhhhhhhlhhhhhhhhh...................',
    '.........hhhhhhhhhlhhhhhhhhhh...................',
    '........hhhhhhhhhhlhhhhhhhhhhh.....s............',
    '........hhhhhhhhhhlhhhhhhhhhhh...sss............',
    '.......hhhhhhhhhhchhhhhhhhhhhhhscss.............',
    '.......hhhhssssccssssssshhhhhhhcss..............',
    '......shhhscccscsscccccsshhhhhhss...............',
    '....sschhsskgsssssskgsscsshhhhh.................',
    '.....shhcsskksseqsskkscsssshhhhh................',
    '.......hsscsssseqsssscscssshhhhhhhhh............',
    '.......hhhsccsseqscccsssssshhhhhhhhhhh..........',
    '.......hhhccssesqsscccscssshhhhhhhhhhhh.........',
    '.......hhhscssesqsssssscssshhhhhhhhhhhhh........',
    '........hhscsesmqscsssscsshhhhhhhhhhhhhh........',
    '........hhhseqqqsssccssssshhhhhhhhhhhh..........',
    '.........hhsqscsssssscsssshhhhhhhhhhh...........',
    '.........hhhssscmmtmmmcssshhhhhhhhhhhhh.........',
    '..........hhscscscccsscssshhhhhhhhhhhhhhh.......',
    '...........hhscssscsscsssshhhhlhhhhhhhhhh.......',
    '............hhhccccccssssshhhhhllllllllllh......',
    '............hhhscsccscsssshhhhhhhhhhhhhhhh......',
    '............hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh.....',
    '............hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh....',
    '...........hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhh....',
    '...........hhhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '............hhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '............hhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '............hhhhhlhhhhhhhhhhhhhhhhhhhhhlhhhhh...',
    '...........hhhhhhlhhhlllllllllllllllhhh.hhhh....',
    '..........hhhhhhhlhhhlhhhhhhhhhhhhhlhhh.hhhhh...',
    '........llllllll.hhhhlhhhhhhhhhhhhhlhhh.hhhhh...',
    '.......hhhhhhhh..hhhhlhhhhhhhhhhhhhlhhh.hhhhh...',
    '.......hhhhhhh...hhhhlhhhhhhhhhhhhhlhhhlhhhh....',
    '........hhhhhhh...hhhlhhhhhhhhhhhhhlhhhllllll...',
    '.......sssss......hhhlhhhhhhhhhhhhhlh...hhhhh...',
    '......ssssss......hhhlllllllllllllllh...ssss....',
    '.....scscscs......hhhhhhhhhhhhhhhhhhh..scscs....',
    '....ssssssss......hhhhhhhhhhhhhhhhhhh.ssssss....',
    '....s.s.s.sss.....llllllllllllllllllllls.s.s....',
    '...s.s.s.s..s.....hhhhhhhhhhhhhhhhhhhhhs.s.s....',
    '...s.s.s.n..s.....hhhhhhhhhhhhhhhhhhhhhn.n.n....',
    '...n.n.n.N..n.....hhhhhhhhhhhhhhhhhhhhh..N..N...',
    '..N.N..N....N......sss........sss...............',
    '...................sss........sss...............',
    '...................sss........sss...............',
    '...................ssss.......sss...............',
    '...................sssss......ssss..............',
    '....................ccs......s.sss..............',
    '.....................sss.......ccs..............',
    '.....................sss.......sss..............',
    '.....................sss.......sss..............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '.....................sss........sss.............',
    '................................................'
  ];
  var map = MAP;

  /* Each material: [highlight, base, shade, deep shade, seam, outline]. */
  var PAL = {
    skin: ['#f7e8dc', '#e3cdbd', '#c6a999', '#9e8276', '#7b615a', '#3b2927'],
    hood: ['#8c8c91', '#6a6a70', '#505056', '#3c3c42', '#2a2a30', '#0f0f12']
  };
  var C = {
    k: '#141010', g: '#ffffff', m: '#5a3430', t: '#f0d26a', n: '#5e4d40', N: '#2e241e',
    shadow: 'rgba(0,0,0,0.35)'
  };

  /* Sneakers: brown-and-white high-tops a size too big, toes pointing to our left. */
  var KICK = {
    o: '#2a2420',
    B: '#c08a5c', b: '#946340', d: '#5e3a24',
    W: '#ffffff', w: '#ece8df', s: '#c4bcae',
    l: '#fbf8f2', L: '#a9a193',
    m: '#f4f0e6', M: '#cfc7b8',
    u: '#6b4529'
  };
  var SHOE = [
    '.......oooooo.',
    '......oBbbbbdo',
    '......owLwwsdo',
    '.....oBlwwwsdo',
    '...ooBbLwwwsdo',
    '.ooBbbbwwwwsdo',
    'oBbbbbwWwwwsdo',
    'obbbbdwwwwssdo',
    'oMmmmmmmmmmmMo',
    'ouuuuuuuuuuuuo',
    '.oooooooooooo.'
  ];
  var SHOES = [[12, 68], [24, 69]];   // far shoe a touch further back, near shoe in front

  var L = norm([-0.5, -0.55, 1]);    // light from the top left, toward us
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  function mat(c) {
    if ('scefqmtkg'.indexOf(c) >= 0) return 'skin';
    if (c === 'h' || c === 'l') return 'hood';
    if (c === 'n' || c === 'N') return 'claw';
    return null;
  }

  function render() {
    var code = function (x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? '.' : (map[y][x] || '.'); };
    var M = function (x, y) { return mat(code(x, y)); };
    // pixels that count as one continuous surface for shading (seams split the hoodie into panels)
    var surf = function (x, y, m) { var c = code(x, y); return m === 'skin' ? mat(c) === 'skin' : c === 'h'; };
    var out = new Array(W * H).fill(null);
    var x, y;

    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var c = code(x, y), m = mat(c);
      if (!m) continue;
      if (C[c] && c !== 'c') { out[y * W + x] = C[c]; continue; }
      if (c === 'l') { out[y * W + x] = PAL.hood[4]; continue; }
      if (c === 'q') { out[y * W + x] = PAL.skin[4]; continue; }
      // where is this pixel inside its shape? (horizontal and vertical extent)
      var a = x, b = x, t = y, u = y;
      while (surf(a - 1, y, m)) a--;
      while (surf(b + 1, y, m)) b++;
      while (surf(x, t - 1, m) && y - t < 12) t--;
      while (surf(x, u + 1, m) && u - y < 12) u++;
      var nx = (x - (a + b) / 2) / Math.max(1, (b - a + 1) / 2);
      var ny = (y - (t + u) / 2) / Math.max(1, (u - t + 1) / 2);
      nx = Math.max(-1, Math.min(1, nx)); ny = Math.max(-1, Math.min(1, ny)) * 0.6;
      var n = norm([nx, ny, Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny * 0.5))]);
      var d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
      var tone = d > 0.9 ? 0 : d > 0.62 ? 1 : d > 0.28 ? 2 : 3;
      // the head and hoodie cast a little shadow on what's just under them
      if (m === 'skin' && M(x, y - 1) === 'hood') tone = Math.min(3, tone + 1);
      if (m === 'hood' && M(x, y - 1) === 'skin' && y > 26) tone = Math.min(3, tone + 1);
      if (c === 'c') tone = Math.min(3, tone + 1);                        // creases: one tone darker
      if (c === 'e') tone = 0;                                            // forced highlight (nose ridge)
      if (c === 'f') tone = 3;                                            // forced deep shadow (under the nose)
      // hoodie edges against skin (collar, cuffs) get the seam colour
      if (m === 'hood' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (dd) { return M(x + dd[0], y + dd[1]) === 'skin'; })) {
        out[y * W + x] = PAL.hood[4]; continue;
      }
      out[y * W + x] = PAL[m][tone];
    }

    // outline in the darkest colour of whatever it borders (skin wins, so hands and face stay crisp)
    var line = out.slice();
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (M(x, y)) continue;
      var near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(function (dd) { return M(x + dd[0], y + dd[1]); });
      if (near.indexOf('skin') >= 0 || near.indexOf('claw') >= 0) line[y * W + x] = PAL.skin[5];
      else if (near.indexOf('hood') >= 0) line[y * W + x] = PAL.hood[5];
    }
    out = line;

    // sneakers, stamped on top
    SHOES.forEach(function (o) {
      SHOE.forEach(function (r, dy) {
        for (var dx = 0; dx < r.length; dx++) {
          var px = o[0] + dx, py = o[1] + dy;
          if (r[dx] !== '.' && px < W && py < H) out[py * W + px] = KICK[r[dx]];
        }
      });
    });
    return out;
  }

  function hexToRgba(c) {
    if (c[0] === '#') return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16), 255];
    var m = c.match(/[\d.]+/g); return [+m[0], +m[1], +m[2], Math.round(+m[3] * 255)];
  }

  /* opts.hood: true draws him with the hood up */
  function draw(canvas, opts) {
    map = opts && opts.hood ? MAP_HOOD : MAP;
    var px = render();
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d'), img = ctx.createImageData(W, H);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {          // ground shadow
      var dx = (x + 0.5 - 25) / 16, dy = (y + 0.5 - 79) / 1.6;
      if (!px[y * W + x] && dx * dx + dy * dy <= 1) px[y * W + x] = C.shadow;
    }
    for (var i = 0; i < W * H; i++) if (px[i]) img.data.set(hexToRgba(px[i]), i * 4);
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  window.ClawedGremlin = { draw: draw, width: W, height: H };
})();
