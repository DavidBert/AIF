/* anim-sdv-picto: the four section pictograms (dividers 10/20/30/40, recap 50, closing 53).
 * One file, data-opts='{"kind":"clouds"|"lines"|"tokens"|"latent"}'. Square design 360 x 360, one canvas
 * (backing store at 4x, so it stays sharp when the divider scales it up to ~600 px).
 * Same look for the four: stroke widths LW (thin lines), LA (small arrows), LB (bold arrow), LF (image frames),
 * point radius PR; colours only from the deck's colour code (noise blue, data gold, x_t teal, velocity green, model orange).
 * One step, no click. With data-autoplay (opts.autoplay) each kind loops on a ~5.5 s cycle whose first 30 % is a rest
 * on the most meaningful frame (u = 0); the loop runs only while its slide is active (and its .fragment, if any, is
 * visible), restarting from the rest frame each time. Reduced motion, screenshots before the loop starts and inactive
 * slides show the rest frame.
 *   clouds : 120 noise points follow the exact flow of the cat toy (FM.traj on FM.mix.cat) and land on the outline.
 *   lines  : 1D, time horizontal: six straight noise->data lines through one point (t = 0.45, x = 0.3) of FM.mix1.two;
 *            their slopes x1 - x0 (small green arrows) merge into the exact average FM.vel1 (bold green arrow).
 *   tokens : the noisy cat (x_t at t = 0.7, exact pixel mix) with a 4x4 grid; its patches fly up into a row of
 *            16 teal tokens under an orange block (the transformer).
 *   latent : the cat shrinks through a funnel into its 2x2 grid of real latent channels (SD VAE, run 2026-11-20)
 *            and expands back. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var S = 360, DPR = 4, CYCLE = 5600, HOLD0 = 1500;
  var LW = 1.7, LA = 2.8, LB = 5.5, LF = 3, PR = 3.1;

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function ez(p) { return DL.ease(K.clamp(p, 0, 1)); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function arrow(g, x1, y1, x2, y2, w, col, head) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); if (L < 1) return;
    var ux = dx / L, uy = dy / L, hl = head || (4 + 2.2 * w), hw = hl * 0.55;
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - ux * hl * 0.8, y2 - uy * hl * 0.8); g.stroke();
    g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw); g.lineTo(x2 - ux * hl * 0.75, y2 - uy * hl * 0.75); g.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw); g.closePath(); g.fill();
  }
  function loadImg(src, cb) { var im = new Image(); im.onload = function () { cb(im); }; im.src = src; return im; }

  /* ------------------------------------------------------------------ clouds */
  function kindClouds(C) {
    var RG = 2.4, PS = 344, P0 = (S - PS) / 2, mix = FM.mix.cat;
    function SX(x) { return P0 + (x + RG) / (2 * RG) * PS; }
    function SY(y) { return P0 + (RG - y) / (2 * RG) * PS; }
    var paths = FM.sampleNoise(120, 'picto-clouds').map(function (p) { return FM.traj(mix, p, 48).map(function (q) { return [SX(q[0]), SY(q[1])]; }); });
    var NP = paths[0].length - 1;
    var ghost = FM.sampleData(mix, 220, 'picto-ghost').map(function (p) { return [SX(p[0]), SY(p[1])]; });
    // 22 trails spread around the circle (sorted by start angle, mid-radius starts)
    var cand = paths.map(function (p, i) { var dx = p[0][0] - S / 2, dy = p[0][1] - S / 2; return { i: i, a: Math.atan2(dy, dx), r: Math.hypot(dx, dy) }; })
      .filter(function (o) { return o.r > 70 && o.r < 165; }).sort(function (a, b) { return a.a - b.a; });
    var trails = []; for (var k = 0; k < 22; k++) trails.push(cand[Math.floor(k * cand.length / 22)].i);
    function inside(p) { return p[0] > 3 && p[0] < S - 3 && p[1] > 3 && p[1] < S - 3; }
    function pos(p, t) { var u = K.clamp(t, 0, 1) * NP, i = Math.min(NP - 1, Math.floor(u)), f = u - i; return [p[i][0] + f * (p[i + 1][0] - p[i][0]), p[i][1] + f * (p[i + 1][1] - p[i][1])]; }
    function colAt(t) { return t < 0.45 ? mixc(C.n, C.x, ez(t / 0.45)) : t < 0.85 ? C.x : mixc(C.x, C.d, ez((t - 0.85) / 0.15)); }
    return function (g, u) {
      // phases: rest (landed + trails) · fade to noise · hold · travel · trails redraw
      var fade = seg(u, 0.30, 0.38), travel = ez(seg(u, 0.44, 0.84)), trail = u < 0.30 ? 1 : ez(seg(u, 0.86, 0.98));
      var tpos = u < 0.30 ? 1 : (u < 0.38 ? 1 : travel);
      // faint data shape behind
      g.fillStyle = css(C.d, 0.16); g.beginPath();
      ghost.forEach(function (q) { g.moveTo(q[0] + 2.4, q[1]); g.arc(q[0], q[1], 2.4, 0, 6.2832); }); g.fill();
      // trails
      var ta = u < 0.30 ? 1 - 0 : (u < 0.38 ? 1 - fade : (u >= 0.86 ? 1 : 0));
      if (ta > 0 && trail > 0) {
        g.lineWidth = LW * 0.8; g.lineCap = 'round'; g.lineJoin = 'round';
        var m = trail * NP;
        trails.forEach(function (i) {
          var p = paths[i]; g.strokeStyle = css(C.x, 0.55 * ta); g.beginPath(); g.moveTo(p[0][0], p[0][1]);
          for (var s = 1; s <= Math.min(NP, Math.floor(m)); s++) g.lineTo(p[s][0], p[s][1]);
          var e = pos(p, trail); g.lineTo(e[0], e[1]); g.stroke();
          g.fillStyle = css(C.n, ta); g.beginPath(); g.arc(p[0][0], p[0][1], PR + 0.6, 0, 6.2832); g.fill();
        });
      }
      // particles: at rest they sit on the cat; during the fade the landed ones vanish while the noise appears
      function dots(t, a) {
        if (a <= 0) return;
        var c = colAt(t);
        // comet tails while moving
        if (t > 0.01 && t < 0.99) {
          var t0 = Math.max(0, t - 0.14); g.strokeStyle = css(c, 0.3 * a); g.lineWidth = LW * 0.8; g.beginPath();
          paths.forEach(function (p) { var A = pos(p, t0), B = pos(p, t); if (!inside(B)) return; g.moveTo(A[0], A[1]); for (var s = Math.ceil(t0 * NP); s < t * NP; s++) g.lineTo(p[s][0], p[s][1]); g.lineTo(B[0], B[1]); });
          g.stroke();
        }
        g.fillStyle = css(c, 0.92 * a); g.beginPath();
        paths.forEach(function (p) { var q = pos(p, t); if (!inside(q)) return; g.moveTo(q[0] + PR, q[1]); g.arc(q[0], q[1], PR, 0, 6.2832); });
        g.fill();
      }
      if (u < 0.30) dots(1, 1);
      else if (u < 0.38) { dots(1, 1 - fade); dots(0, fade); }
      else dots(tpos, 1);
      // ring the trail ends at rest
      if (ta > 0 && trail >= 1) {
        g.fillStyle = css(C.d, ta); g.strokeStyle = css(C.bg, ta); g.lineWidth = 1.4;
        trails.forEach(function (i) { var e = paths[i][NP]; g.beginPath(); g.arc(e[0], e[1], PR + 1, 0, 6.2832); g.fill(); g.stroke(); });
      }
    };
  }

  /* ------------------------------------------------------------------ lines */
  function kindLines(C) {
    var mix = FM.mix1.two, TX0 = 34, TX1 = 326, XR = 2.15, Y0 = 26, Y1 = 334;
    function SX(t) { return TX0 + t * (TX1 - TX0); }
    function SY(x) { return Y0 + (XR - x) / (2 * XR) * (Y1 - Y0); }
    var ts = 0.45, xs = 0.3;
    // six pairs whose straight lines pass through (ts, xs): x0 = (xs - ts x1) / (1 - ts); x1 from the data, mode chosen
    // in the proportion of the exact posterior at that point (4 top, 2 bottom)
    var x1s = [1.42, 1.22, 1.04, 1.32, -1.04, -1.38];
    var bg = [[1.75, -1.18], [-1.62, 1.22], [0.95, -1.3], [-0.85, 1.12], [0.2, 1.3], [-0.1, -1.22]]; // other pairs, faint
    var pairs = x1s.map(function (x1) { return { x1: x1, x0: (xs - ts * x1) / (1 - ts) }; });
    var vstar = FM.vel1(mix, xs, ts);                  // exact E[x1 - x0 | x_t = xs] at t = ts
    var noise = FM.sampleNoise1(16, 'picto-l0').map(function (v) { return K.clamp(v, -2.05, 2.05); });
    var data = FM.sampleData1(mix, 16, 'picto-l1');
    var PX = SX(ts), PY = SY(xs), DT = 0.3;
    function tip(slope, k) { return [SX(ts + DT * k), SY(xs + DT * k * slope)]; }
    return function (g, u) {
      // rest: lines + bold average arrow · lines vanish · lines redraw (one after the other) · fan · merge · rest
      var gone = seg(u, 0.30, 0.36), draw = u < 0.30 ? 1 : seg(u, 0.38, 0.58), fanIn = seg(u, 0.56, 0.64), merge = ez(seg(u, 0.70, 0.86));
      // time axis guides: t = 0 (blue) and t = 1 (gold)
      g.lineWidth = LW; g.strokeStyle = css(C.n, 0.45); g.beginPath(); g.moveTo(SX(0), Y0 - 8); g.lineTo(SX(0), Y1 + 8); g.stroke();
      g.strokeStyle = css(C.d, 0.55); g.beginPath(); g.moveTo(SX(1), Y0 - 8); g.lineTo(SX(1), Y1 + 8); g.stroke();
      // background samples
      g.fillStyle = css(C.n, 0.45); noise.forEach(function (v) { g.beginPath(); g.arc(SX(0), SY(v), PR - 0.4, 0, 6.2832); g.fill(); });
      g.fillStyle = css(C.d, 0.55); data.forEach(function (v) { g.beginPath(); g.arc(SX(1), SY(v), PR - 0.4, 0, 6.2832); g.fill(); });
      // faint background pairs (they cross too)
      var ba = u < 0.30 ? 1 : (u < 0.38 ? 1 - gone : draw);
      if (ba > 0) {
        g.strokeStyle = css(C.x, 0.3 * ba); g.lineWidth = LW * 0.8; g.beginPath();
        bg.forEach(function (q) { g.moveTo(SX(0), SY(q[0])); g.lineTo(SX(1), SY(q[1])); }); g.stroke();
      }
      // the six lines
      var la = u < 0.30 ? 1 : (u < 0.38 ? 1 - gone : 1);
      pairs.forEach(function (p, i) {
        var pr = u < 0.30 ? 1 : (u < 0.38 ? 1 : K.clamp(draw * pairs.length - i, 0, 1));
        if (pr <= 0 || la <= 0) return;
        var a = [SX(0), SY(p.x0)], b = [SX(1), SY(p.x1)];
        g.strokeStyle = css(C.x, 0.85 * la); g.lineWidth = LW; g.lineCap = 'round';
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * pr, a[1] + (b[1] - a[1]) * pr); g.stroke();
        g.fillStyle = css(C.n, la); g.beginPath(); g.arc(a[0], a[1], PR + 0.5, 0, 6.2832); g.fill();
        if (pr >= 1) { g.fillStyle = css(C.d, la); g.beginPath(); g.arc(b[0], b[1], PR + 0.5, 0, 6.2832); g.fill(); }
      });
      // arrows at the crossing point
      var restArrow = u < 0.30 ? 1 : (u < 0.36 ? 1 - gone : 0);
      if (u >= 0.56) {
        if (u < 0.88) {
          var fa = fanIn;
          pairs.forEach(function (p) {
            var sl = (p.x1 - p.x0) * (1 - merge) + vstar * merge, e = tip(sl, 1);
            arrow(g, PX, PY, e[0], e[1], LA + (LB - LA) * merge, css(C.v, (0.9 - 0.2 * merge) * fa));
          });
        } else restArrow = 1;
      }
      if (restArrow > 0) { var e2 = tip(vstar, 1); arrow(g, PX, PY, e2[0], e2[1], LB, css(C.v, restArrow)); }
      // the point
      var pa = u < 0.30 ? 1 : (u < 0.36 ? 1 - gone : seg(u, 0.52, 0.58));
      if (pa > 0) {
        g.fillStyle = css(C.bg, pa); g.strokeStyle = css(C.fg, pa); g.lineWidth = LW;
        g.beginPath(); g.arc(PX, PY, 6.5, 0, 6.2832); g.fill(); g.stroke();
        g.fillStyle = css(C.fg, pa); g.beginPath(); g.arc(PX, PY, 2.6, 0, 6.2832); g.fill();
      }
    };
  }

  /* ------------------------------------------------------------------ tokens */
  function kindTokens(C, redraw) {
    var NG = 4, IMG = 176, IX = (S - IMG) / 2, IY = 168, PSZ = IMG / NG;
    var TW = 19, TG = (340 - 16 * TW) / 15, TX = (S - 340) / 2, TY = 112;
    var BX = 34, BY = 18, BW = S - 68, BH = 56;
    var src = document.createElement('canvas'); src.width = 128; src.height = 128; var ready = false;
    DL.cat(function (img) {
      var n = DL.noise(img.w * img.h * 3, 'picto-tok');
      src.width = img.w; src.height = img.h;
      DL.paint(src, img, [[0.7, img.px], [0.3, n]]);
      ready = true; redraw();
    });
    // order in which the patches leave: row by row, left to right (raster order = token order)
    return function (g, u) {
      var sw = src.width / NG;
      // orange block (the transformer) and the connectors from tokens
      var fly = seg(u, 0.38, 0.80), con = u < 0.30 ? 1 : seg(u, 0.82, 0.92), out = seg(u, 0.30, 0.36);
      var rowA = u < 0.30 ? 1 : (u < 0.36 ? 1 - out : 0);
      g.fillStyle = css(C.m, 0.13); g.strokeStyle = css(C.m, 1); g.lineWidth = LF;
      rrect(g, BX, BY, BW, BH, 10); g.fill(); g.stroke();
      // image with grid
      if (ready) {
        g.save(); rrect(g, IX, IY, IMG, IMG, 8); g.clip(); g.drawImage(src, IX, IY, IMG, IMG); g.restore();
      }
      g.strokeStyle = css(C.x, 1); g.lineWidth = LF; rrect(g, IX, IY, IMG, IMG, 8); g.stroke();
      g.strokeStyle = css(C.bg, 0.95); g.lineWidth = 1.6; g.beginPath();
      for (var k = 1; k < NG; k++) { g.moveTo(IX + k * PSZ, IY + 1); g.lineTo(IX + k * PSZ, IY + IMG - 1); g.moveTo(IX + 1, IY + k * PSZ); g.lineTo(IX + IMG - 1, IY + k * PSZ); }
      g.stroke();
      // connectors (token -> block)
      var ca = u < 0.30 ? 1 : (u < 0.36 ? 1 - out : con);
      if (ca > 0) {
        g.strokeStyle = css(C.m, 0.55 * ca); g.lineWidth = LW; g.beginPath();
        for (var j = 0; j < 16; j++) { var cx = TX + j * (TW + TG) + TW / 2; g.moveTo(cx, TY - 3); g.lineTo(cx, BY + BH + 3 + (TY - 3 - BY - BH - 3) * (1 - ca)); }
        g.stroke();
      }
      // tokens: at rest all in the row; during the flight patch i travels in its own time slot
      for (var i = 0; i < 16; i++) {
        var r = Math.floor(i / NG), c = i % NG, a, p;
        if (u < 0.36) { p = 1; a = rowA; }
        else { var s0 = i / 16 * 0.62, pi = ez(K.clamp((fly - s0) / 0.38, 0, 1)); p = pi; a = fly > s0 ? 1 : 0; }
        if (a <= 0) continue;
        var x0 = IX + c * PSZ, y0 = IY + r * PSZ, x1 = TX + i * (TW + TG), y1 = TY;
        var x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(Math.PI * p) * 16, w = PSZ + (TW - PSZ) * p;
        g.globalAlpha = a;
        if (ready) { g.save(); rrect(g, x, y, w, w, 3); g.clip(); g.drawImage(src, c * sw, r * sw, sw, sw, x, y, w, w); g.restore(); }
        g.strokeStyle = css(C.x, 1); g.lineWidth = p > 0.5 ? 2 : 1.4; rrect(g, x, y, w, w, 3); g.stroke();
        g.globalAlpha = 1;
      }
    };
  }

  /* ------------------------------------------------------------------ latent */
  function kindLatent(C, redraw) {
    var IMG = 168, IX = (S - IMG) / 2, IY = 10, CS = 52, CG = 6, LS = 2 * CS + CG, LX = (S - LS) / 2, LY = S - 10 - LS;
    var cat = null, ch = [], nload = 0;
    loadImg('assets/img/cat256.jpg', function (im) { cat = im; redraw(); });
    [0, 1, 2, 3].forEach(function (k) { ch[k] = loadImg('assets/img/run/vae_c' + k + '.png', function () { nload++; redraw(); }); });
    function drawCat(g, x, y, w, a) {
      if (a <= 0) return; g.globalAlpha = a;
      if (cat) { g.save(); rrect(g, x, y, w, w, 8 * w / IMG + 2); g.clip(); g.drawImage(cat, x, y, w, w); g.restore(); }
      g.strokeStyle = css(C.d, 1); g.lineWidth = LF; rrect(g, x, y, w, w, 8 * w / IMG + 2); g.stroke(); g.globalAlpha = 1;
    }
    function drawLat(g, x, y, w, spread, a) {
      if (a <= 0) return; g.globalAlpha = a;
      var gap = CG * spread * w / LS, cs = (w - gap) / 2;
      for (var k = 0; k < 4; k++) {
        var cx = x + (k % 2) * (cs + gap), cy = y + Math.floor(k / 2) * (cs + gap);
        if (nload === 4) { g.save(); rrect(g, cx, cy, cs, cs, 4); g.clip(); g.drawImage(ch[k], cx, cy, cs, cs); g.restore(); }
        g.strokeStyle = css(C.d, 1); g.lineWidth = 2; rrect(g, cx, cy, cs, cs, 4); g.stroke();
      }
      g.globalAlpha = 1;
    }
    return function (g, u) {
      // rest: cat on top, latent below · the cat shrinks down into the latent · hold · the latent expands back up
      var down = ez(seg(u, 0.32, 0.54)), up = ez(seg(u, 0.68, 0.90));
      var moving = u >= 0.30 && u < 0.92;
      // funnel (the encoder squeezes, drawn as two converging guides)
      g.strokeStyle = css(C.mu, 0.55); g.lineWidth = LW; g.setLineDash([5, 6]); g.beginPath();
      g.moveTo(IX + 8, IY + IMG + 10); g.lineTo(LX - 6, LY - 10); g.moveTo(IX + IMG - 8, IY + IMG + 10); g.lineTo(LX + LS + 6, LY - 10); g.stroke(); g.setLineDash([]);
      if (!moving) { drawCat(g, IX, IY, IMG, 1); drawLat(g, LX, LY, LS, 1, 1); return; }
      // the source image stays as a faint ghost while its copy travels
      drawCat(g, IX, IY, IMG, 0.22);
      var p, x, y, w;
      if (u < 0.6) {           // going down: image -> latent (cross-fade over the second half of the move)
        p = down; w = IMG + (LS - IMG) * p; x = IX + (LX - IX) * p; y = IY + (LY - IY) * p;
        var f = seg(p, 0.55, 1);
        drawCat(g, x, y, w, 1 - f); drawLat(g, x, y, w, f, f);
      } else {                 // coming back up: latent -> image
        p = up; w = LS + (IMG - LS) * p; x = LX + (IX - LX) * p; y = LY + (IY - LY) * p;
        var f2 = seg(p, 0, 0.45);
        drawLat(g, LX, LY, LS, 1, 0.35 + 0.65 * p);          // the latent stays where it is
        drawLat(g, x, y, w, 1 - f2, 1 - f2); drawCat(g, x, y, w, f2);
      }
    };
  }

  K.register('sdv-picto', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var R = st.root, kind = opts.kind || 'clouds';
      var cv = K.h('canvas', { class: 'an-abs' }, R);
      cv.width = S * DPR; cv.height = S * DPR; cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d');
      var C = {}, u = 0;
      function readColours() { C.n = rgb('--c-noise'); C.d = rgb('--c-data'); C.x = rgb('--c-xt'); C.v = rgb('--c-v'); C.m = rgb('--c-mod'); C.bg = rgb('--surface'); C.fg = rgb('--fg'); C.mu = rgb('--muted'); }
      readColours();
      function paint() { if (!painter) return; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, S, S); painter(g, u); }
      var makers = { clouds: kindClouds, lines: kindLines, tokens: kindTokens, latent: kindLatent };
      var painter = null; painter = (makers[kind] || kindClouds)(C, function () { paint(); }); paint();
      DL.onTheme(function () { readColours(); paint(); });

      /* loop: only with autoplay, only while the slide is active (and the enclosing fragment visible) */
      var loop = !!opts.autoplay && !K.reduced(), running = false, raf = 0, t0 = null, mo = null;
      function host() { return cv.closest('.slide'); }
      function frag() { return cv.closest('.fragment'); }
      function shouldRun() { var s = host(); if (!s || !s.classList.contains('active')) return false; var f = frag(); return !f || f.classList.contains('visible'); }
      function tick(ts) {
        if (!running) return;
        if (t0 === null) t0 = ts + HOLD0;            // a longer first rest when the slide opens
        u = ts < t0 ? 0 : ((ts - t0) % CYCLE) / CYCLE; paint();
        raf = requestAnimationFrame(tick);
      }
      function sync() {
        var on = loop && shouldRun();
        if (on === running) return;
        running = on;
        if (on) { t0 = null; raf = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(raf); u = 0; paint(); }
      }
      if (loop) {
        mo = new MutationObserver(sync);
        setTimeout(function () {
          var s = host(); if (s) mo.observe(s, { attributes: true, attributeFilter: ['class'] });
          var f = frag(); if (f) mo.observe(f, { attributes: true, attributeFilter: ['class'] });
          sync();
        }, 0);
      }
      paint();
      cv._picto = function (v) { running = false; cancelAnimationFrame(raf); u = v; paint(); }; // preview hook: freeze at phase v
      return {
        update: function () { if (!running) { u = 0; paint(); } },
        destroy: function () { running = false; cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
