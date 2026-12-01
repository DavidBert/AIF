/* anim-s34-time: how the network is told the time t (deck convention: t = 0 noise, t = 1 data).
 * t -> sinusoidal features (exact: sin(w_k t), cos(w_k t) at 4 geometric frequencies, 0.25 / 1 / 4 / 16 cycles over [0, 1])
 *   -> small MLP (learned; here a fixed random 2-layer map, so the time vector is ILLUSTRATIVE)
 *   -> a time vector that scales and shifts the tokens of every block (adaLN in DiT).
 * The x_t thumbnail is exact pixel arithmetic on the cat: (1 - t) x0 + t x1.
 * Adapted from ref/anims/anim-t-embed.js (which used DDPM steps 0..1000, t = 1000 = noise).
 * Steps: 0 t = 0.50 and its features · 1 t sweeps 0.12 -> 0.93 (rests at 0.93) · 2 MLP -> time vector
 *        · 3 the vector enters every block: scale & shift. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640;
  var CYC = [0.25, 1, 4, 16];                     // cycles over t in [0, 1]
  var NF = CYC.length * 2, T0 = 0.5, T1 = 0.93, TLOW = 0.12;
  // layout
  var TX = 10, TS = 210, TY = 120;                // thumbnail
  var WX = 290, WW = 420, WY = 40, RH = 52, RG = 10; // waves
  var CX = WX + WW + 26, CS = RH;                 // feature cells
  var MX = 850, MW = 130, MH = 110;               // MLP
  var VX = 1052, VC = 32, VG = 6, NV = 10;        // time vector
  var BX = 1158, BW = 250, BH = 120, BG = 34;     // blocks
  function feats(t) {
    var v = [];
    CYC.forEach(function (c) { var w = 2 * Math.PI * c; v.push(Math.sin(w * t), Math.cos(w * t)); });
    return v;
  }
  // a fixed random 2-layer MLP (illustrative values only)
  var g = DL.gauss('s34-mlp'), W1 = [], W2 = [];
  for (var j = 0; j < 12; j++) { var r = []; for (var k = 0; k < NF; k++) r.push(g() * 0.7); W1.push(r); }
  for (j = 0; j < NV; j++) { r = []; for (k = 0; k < 12; k++) r.push(g() * 0.55); W2.push(r); }
  function mlp(f) {
    var h = W1.map(function (row) { var s = 0; row.forEach(function (w, k) { s += w * f[k]; }); return s / (1 + Math.exp(-s)); });
    return W2.map(function (row) { var s = 0; row.forEach(function (w, k) { s += w * h[k]; }); return Math.tanh(s); });
  }
  K.register('s34-time', {
    steps: 4,
    size: [W, H],
    captions: [
      'One number <span class="c-t">t</span> becomes a vector of sines and cosines',
      'Close times give close codes: everything changes smoothly',
      'A small MLP turns it into a <b>time vector</b>',
      'In <b>every</b> block, the time vector scales and shifts the tokens'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var yMid = WY + (NF * (RH + RG) - RG) / 2;
      // ---- left: x_t and the t chip
      var th = DL.canvas(R, TX, TY, TS, '');
      th.style.border = '5px solid var(--c-xt)'; th.style.borderRadius = '12px';
      K.label(R, TX + TS / 2, TY - 26, '<span class="c-xt">x<sub>t</sub></span>', 'an-b', 'c').inner.style.fontSize = '30px';
      var chip = K.box(R, TX + 10, TY + TS + 30, TS - 20, 70, 'an-tok');
      chip.style.borderColor = 'var(--c-t)'; chip.style.borderWidth = '3px'; chip.style.fontSize = '38px'; chip.style.fontFamily = 'var(--font-body)'; chip.style.transition = 'none';
      K.path(svg, K.line(TX + TS + 14, yMid, WX - 18, yMid), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      // ---- waves (canvas) + feature cells
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2, WH = NF * (RH + RG) - RG;
      cv.width = (WW + 20) * dpr; cv.height = (WH + 20) * dpr; K.pos(cv, WX - 10, WY - 10, WW + 20, WH + 20);
      var gc = cv.getContext('2d'); gc.scale(dpr, dpr);
      K.label(R, WX + WW / 2, WY - 26, 'sin, cos at 4 frequencies', 'an-small an-muted', 'c');
      K.label(R, WX, WY + WH + 28, '<span class="c-noise">t = 0</span>', 'an-small an-b', 'c');
      K.label(R, WX + WW, WY + WH + 28, '<span class="c-data">t = 1</span>', 'an-small an-b', 'c');
      var cells = [];
      for (var i = 0; i < NF; i++) {
        var c = K.box(R, CX, WY + i * (RH + RG), CS, CS, 'an-vcell');
        c.style.borderRadius = '8px'; c.style.transition = 'none'; cells.push(c);
      }
      // ---- MLP and time vector
      var a1 = K.path(svg, K.line(CX + CS + 16, yMid, MX - 14, yMid), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var mb = K.box(R, MX, yMid - MH / 2, MW, MH, 'an-card an-cell');
      mb.style.borderColor = 'var(--c-mod)'; mb.style.borderWidth = '3px'; mb.style.background = K.tint('--c-mod', 12);
      mb.innerHTML = '<span class="c-mod an-b" style="font-size:32px">MLP</span>';
      var vH = NV * (VC + VG) - VG, vY = yMid - vH / 2;
      var a2 = K.path(svg, K.line(MX + MW + 12, yMid, VX - 14, yMid), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var vcs = [];
      for (i = 0; i < NV; i++) {
        var vc = K.box(R, VX, vY + i * (VC + VG), VC, VC, 'an-vcell'); vc.style.borderRadius = '6px'; vcs.push(vc);
      }
      var vl = K.label(R, VX + VC / 2, vY + vH + 30, 'time vector', 'an-small an-b c-t', 'c');
      var ill = K.label(R, MX + MW / 2, yMid + MH / 2 + 34, '<span style="font:600 20px/1 var(--font-mono);color:var(--muted);border:1px dashed var(--muted);border-radius:6px;padding:4px 7px">illustrative</span>', '', 'c');
      // ---- blocks
      var nB = 3, bTop = yMid - (nB * BH + (nB - 1) * BG + 40) / 2, blocks = [], arrows = [];
      var bNames = ['block 1', 'block 2', 'block 28'];
      for (var b = 0; b < nB; b++) {
        var by = bTop + b * (BH + BG) + (b === 2 ? 40 : 0);
        var bx = K.box(R, BX, by, BW, BH, 'an-card');
        bx.style.borderColor = 'var(--c-mod)'; bx.style.borderWidth = '3px';
        K.label(bx, 12, 18, bNames[b], 'an-tiny an-muted', 'l');
        var hb = DL.gauss('s34-h' + b), bars = [], base = [];
        for (var q = 0; q < 6; q++) {
          var br = K.box(bx, 22 + q * 36, 0, 24, 0, 'an-bar'); br.style.background = 'var(--c-xt)'; br.style.borderRadius = '5px'; br.style.transition = 'none';
          bars.push(br); base.push(hb());
        }
        blocks.push({ el: bx, bars: bars, base: base, y: by });
        arrows.push(K.path(svg, K.hcurve(VX + VC + 12, yMid, BX - 12, by + BH / 2, 0.55), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 }));
      }
      var dots = K.label(R, BX + BW / 2, bTop + 2 * (BH + BG) + 20, '⋮', 'an-muted', 'c'); dots.inner.style.fontSize = '30px';
      var ss = K.label(R, (VX + VC + BX) / 2, bTop - 24, 'scale, shift', 'an-small an-b c-t', 'c');
      // travelling pulses
      var pul = [];
      for (i = 0; i < 4; i++) pul.push(K.s('circle', { r: 10, cx: 0, cy: 0, style: 'fill:var(--c-t);stroke:var(--surface);stroke-width:3;transition:none;opacity:0' }, svg));

      var T = T0, img = null, eps = null, mod = 0, anim = null, cur = -1;
      function paintWaves() {
        var cT = DL.css('--c-t'), cL = DL.css('--line'), f = feats(T);
        gc.clearRect(0, 0, WW + 20, WH + 20);
        for (var i = 0; i < NF; i++) {
          var y0 = 10 + i * (RH + RG) + RH / 2, amp = RH / 2 - 4, ci = Math.floor(i / 2), fn = i % 2 ? Math.cos : Math.sin, w = 2 * Math.PI * CYC[ci];
          gc.strokeStyle = cL; gc.lineWidth = 1; gc.beginPath(); gc.moveTo(10, y0); gc.lineTo(10 + WW, y0); gc.stroke();
          gc.strokeStyle = cT; gc.lineWidth = 2.5; gc.globalAlpha = 0.75; gc.beginPath();
          for (var p = 0; p <= 400; p++) { var u = p / 400, yy = y0 - amp * fn(w * u); if (p) gc.lineTo(10 + u * WW, yy); else gc.moveTo(10 + u * WW, yy); }
          gc.stroke(); gc.globalAlpha = 1;
        }
        var xc = 10 + T * WW;
        gc.strokeStyle = cT; gc.lineWidth = 2; gc.setLineDash([6, 6]); gc.beginPath(); gc.moveTo(xc, 4); gc.lineTo(xc, WH + 16); gc.stroke(); gc.setLineDash([]);
        for (i = 0; i < NF; i++) {
          var yc = 10 + i * (RH + RG) + RH / 2 - (RH / 2 - 4) * f[i];
          gc.fillStyle = cT; gc.strokeStyle = DL.css('--surface'); gc.lineWidth = 3;
          gc.beginPath(); gc.arc(xc, yc, 8, 0, 6.2832); gc.fill(); gc.stroke();
        }
      }
      function paint() {
        var f = feats(T);
        chip.innerHTML = '<span class="c-t an-b">t = ' + T.toFixed(2) + '</span>';
        paintWaves();
        cells.forEach(function (c, i) { c.style.background = K.tint('--c-t', 6 + 84 * (f[i] + 1) / 2); });
        var o = mlp(f);
        vcs.forEach(function (c, i) { c.style.background = K.tint('--c-t', 6 + 84 * (o[i] + 1) / 2); });
        blocks.forEach(function (bk, b) {
          bk.bars.forEach(function (br, q) {
            var gam = o[(b * 3 + q) % NV], bet = o[(b * 3 + q + 5) % NV];
            var h = bk.base[q] * (1 + mod * 0.9 * gam) + mod * 0.8 * bet;
            var px = K.clamp(Math.abs(h) * 34, 4, 40), mid = BH / 2 + 10;
            K.pos(br, null, h >= 0 ? mid - px : mid, null, px);
          });
        });
        if (img) DL.paint(th, img, [[1 - T, eps], [T, img.px]]);
      }
      DL.cat(function (im) { img = im; eps = DL.noise(im.w * im.h * 3, 'cat-eps'); paint(); });
      DL.onTheme(paintWaves);
      // baseline line across each block
      blocks.forEach(function (bk) { var l = K.box(bk.el, 14, BH / 2 + 9, BW - 28, 2, ''); l.style.background = 'var(--line)'; });

      function along(c, x1, y1, x2, y2, p) { c.setAttribute('cx', x1 + (x2 - x1) * p); c.setAttribute('cy', y1 + (y2 - y1) * p); }
      function bez(c, bkY, p) { // along the hcurve from the vector to a block
        var x1 = VX + VC + 12, y1 = yMid, x2 = BX - 12, y2 = bkY, dx = (x2 - x1) * 0.55, u = 1 - p;
        var x = u * u * u * x1 + 3 * u * u * p * (x1 + dx) + 3 * u * p * p * (x2 - dx) + p * p * p * x2;
        var y = u * u * u * y1 + 3 * u * u * p * y1 + 3 * u * p * p * y2 + p * p * p * y2;
        c.setAttribute('cx', x); c.setAttribute('cy', y);
      }
      function show(s) {
        K.draw(a1, s >= 2); K.vis(mb, s >= 2); K.draw(a2, s >= 2);
        vcs.forEach(function (c) { K.vis(c, s >= 2); }); K.vis(vl, s >= 2); K.vis(ill, s >= 2);
        blocks.forEach(function (bk) { K.vis(bk.el, s >= 3); }); arrows.forEach(function (a) { K.draw(a, s >= 3); });
        K.vis(dots, s >= 3); K.vis(ss, s >= 3);
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          pul.forEach(function (c) { c.style.opacity = 0; });
          show(s);
          var from = cur; cur = s;
          if (s === 1 && from === 0) {
            mod = 0;
            anim = DL.tween(4200, function (p) {
              T = p < 0.22 ? T0 + (TLOW - T0) * DL.ease(p / 0.22) : p < 0.32 ? TLOW : TLOW + (T1 - TLOW) * DL.ease((p - 0.32) / 0.68);
              paint();
            });
          } else if (s === 2 && from === 1) {
            T = T1; mod = 0; paint();
            vcs.forEach(function (c) { c.style.opacity = 0; });
            var c0 = pul[0];
            anim = DL.tween(1500, function (p) {
              c0.style.opacity = p < 0.95 ? 1 : 0;
              if (p < 0.5) along(c0, CX + CS + 16, yMid, MX - 4, yMid, p / 0.5);
              else along(c0, MX + MW + 12, yMid, VX - 6, yMid, (p - 0.5) / 0.5);
              mb.style.boxShadow = p > 0.4 && p < 0.65 ? '0 0 0 6px ' + K.tint('--c-mod', 35) : 'none';
              vcs.forEach(function (c, i) { c.style.opacity = p > 0.9 ? '' : 0; });
            }, function () { vcs.forEach(function (c) { c.style.opacity = ''; }); mb.style.boxShadow = 'none'; });
          } else if (s === 3 && from === 2) {
            T = T1; mod = 0; paint();
            anim = DL.tween(1800, function (p) {
              var q = K.clamp(p / 0.6, 0, 1);
              blocks.forEach(function (bk, b) { pul[b].style.opacity = q < 1 ? 1 : 0; bez(pul[b], bk.y + BH / 2, DL.ease(q)); });
              mod = p < 0.6 ? 0 : DL.ease((p - 0.6) / 0.4); paint();
            });
          } else {
            T = s === 0 ? T0 : T1; mod = s >= 3 ? 1 : 0; mb.style.boxShadow = 'none'; paint();
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
