/* anim-s34b-class: conditioning on a class label, through the same door as time (deck convention: t = 0 noise, t = 1 data).
 * Mechanism (verified in lab/sit_fm.py and DiT, Peebles & Xie 2023, arXiv:2212.09748, sec. 3.2):
 *   c = t_embedder(t) + y_embedder(y), y_embedder = nn.Embedding(1000 + 1, d) (row 1000 = "no class", used for guidance),
 *   and every block regresses its scale / shift (and gate) from c (adaLN-Zero).
 * The blocks, their bars and the time vector are copied from anim-s34-time.js (same seeded values, ILLUSTRATIVE).
 * The table is drawn with 58 rows (the real one has 1,001); the class vector values are illustrative.
 * Real: assets/img/run2/{traj_xt_0, traj_xt_8, cls_88, cls_980, cls_417, cls_279, cls_947}.jpg
 *   (run 2026-11-21, SiT-XL/2, noise seed 0 for all, w = 4, 32 Euler steps; traj_xt_0 = decoded starting noise).
 * Steps: 0 recap: time vector -> scale, shift of every block · 1 label -> table row -> class vector
 *        · 2 class vector + time vector -> scale, shift (bars change) · 3 real samples from the same noise. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640;
  var NV = 10, T1 = 0.93;
  // blocks: same as s34
  var BX = 1158, BW = 250, BH = 120, BG = 34, yMid = 283;
  // vectors (horizontal) and the "+" node
  var VX = 712, VC = 26, VG = 4, VW = NV * (VC + VG) - VG;
  var yT = 92, yC = 470, NX = 1050, NR = 22;
  // time row
  var TCX = 330, TCW = 150, MX = 532, MW = 120, MH = 96;
  // class row: chip + embedding table
  var CCX = 14, CCW = 236, TBX = 330, TBY = 206, NROW = 58, RH = 3, RGp = 2;
  var SEL = Math.round(281 / 1001 * NROW);
  // real images (step 3)
  var IS = 172, IG = 14, NS = 150, IY = 362, NXI = 58, IX0 = NXI + NS + 40;
  var IMGS = [['traj_xt_8', 'tabby cat'], ['cls_88', 'macaw'], ['cls_980', 'volcano'], ['cls_417', 'balloon'], ['cls_279', 'arctic fox'], ['cls_947', 'mushroom']];

  var CYC = [0.25, 1, 4, 16], NF = 8;
  function feats(t) {
    var v = [];
    CYC.forEach(function (c) { var w = 2 * Math.PI * c; v.push(Math.sin(w * t), Math.cos(w * t)); });
    return v;
  }
  // the same fixed random MLP as s34 (same seed, so the same time vector)
  var g = DL.gauss('s34-mlp'), W1 = [], W2 = [], j, k, r;
  for (j = 0; j < 12; j++) { r = []; for (k = 0; k < NF; k++) r.push(g() * 0.7); W1.push(r); }
  for (j = 0; j < NV; j++) { r = []; for (k = 0; k < 12; k++) r.push(g() * 0.55); W2.push(r); }
  function mlp(f) {
    var h = W1.map(function (row) { var s = 0; row.forEach(function (w, k) { s += w * f[k]; }); return s / (1 + Math.exp(-s)); });
    return W2.map(function (row) { var s = 0; row.forEach(function (w, k) { s += w * h[k]; }); return Math.tanh(s); });
  }
  var TV = mlp(feats(T1));
  // the embedding table (illustrative values) and the selected row
  var ge = DL.gauss('s34b-table'), TAB = [];
  for (j = 0; j < NROW; j++) { r = []; for (k = 0; k < NV; k++) r.push(Math.tanh(ge() * 0.9)); TAB.push(r); }
  var CV = TAB[SEL];
  var SUM = TV.map(function (v, i) { return Math.tanh(v + 1.3 * CV[i]); });

  K.register('s34b-class', {
    steps: 4,
    size: [W, H],
    captions: [
      'Recap: the <span class="c-t">time vector</span> scales and shifts every block',
      'A class label picks one learned row: a <span class="c-cond">class vector</span>',
      'Same door as time: <b>add</b>, then scale and shift',
      'Same starting noise, different labels: different images'
    ],
    build: function (st) {
      var R = st.root;
      // ---- the diagram lives in a wrapper so that it can shrink at step 3
      var D = K.h('div', { class: 'an-abs' }, R);
      K.pos(D, 0, 0, W, H);
      D.style.transformOrigin = (W / 2) + 'px 0px';
      D.style.transition = 'transform 0.9s ease, opacity 0.9s ease';
      var svg = K.s('svg', { class: 'an-svg', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, D);

      // time row
      var chip = K.box(D, TCX, yT - 32, TCW, 64, 'an-tok');
      chip.style.borderColor = 'var(--c-t)'; chip.style.borderWidth = '3px'; chip.style.fontSize = '32px'; chip.style.fontFamily = 'var(--font-body)';
      chip.innerHTML = '<span class="c-t an-b">t = ' + T1.toFixed(2) + '</span>';
      K.path(svg, K.line(TCX + TCW + 10, yT, MX - 12, yT), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var mb = K.box(D, MX, yT - MH / 2, MW, MH, 'an-card an-cell');
      mb.style.borderColor = 'var(--c-mod)'; mb.style.borderWidth = '3px'; mb.style.background = K.tint('--c-mod', 12);
      mb.style.display = 'flex'; mb.style.alignItems = 'center'; mb.style.justifyContent = 'center';
      mb.innerHTML = '<span class="c-mod an-b" style="font-size:30px">MLP</span>';
      K.path(svg, K.line(MX + MW + 10, yT, VX - 12, yT), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var tcs = [];
      for (var i = 0; i < NV; i++) {
        var c = K.box(D, VX + i * (VC + VG), yT - VC / 2, VC, VC, 'an-vcell'); c.style.borderRadius = '6px';
        c.style.background = K.tint('--c-t', 6 + 84 * (TV[i] + 1) / 2); tcs.push(c);
      }
      K.label(D, VX + VW / 2, yT + 40, 'time vector', 'an-small an-b c-t', 'c');
      var ill = K.label(D, 70, 22, '<span style="font:600 20px/1 var(--font-mono);color:var(--muted);border:1px dashed var(--muted);border-radius:6px;padding:4px 7px">illustrative</span>', '', 'c');

      // connectors: time -> junction (step 0-1) or -> "+" (step 2+); class -> "+"
      var down = 'M' + (VX + VW + 10) + ',' + yT + ' L' + (NX - 14) + ',' + yT + ' Q' + NX + ',' + yT + ' ' + NX + ',' + (yT + 14);
      var tJ = K.path(svg, down + ' L' + NX + ',' + (yMid - 14) + ' Q' + NX + ',' + yMid + ' ' + (NX + 14) + ',' + yMid + ' L' + (NX + NR) + ',' + yMid, { color: '--c-t', width: 3 });
      var tN = K.path(svg, down + ' L' + NX + ',' + (yMid - NR - 6), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var cN = K.path(svg, 'M' + (VX + VW + 10) + ',' + yC + ' L' + (NX - 14) + ',' + yC + ' Q' + NX + ',' + yC + ' ' + NX + ',' + (yC - 14) + ' L' + NX + ',' + (yMid + NR + 6), { color: '--c-cond', width: 3, arrow: true, arrowSize: 16 });
      var node = K.s('g', { style: 'transition:opacity .4s' }, svg);
      K.s('circle', { cx: NX, cy: yMid, r: NR, style: 'fill:var(--surface);stroke:var(--fg);stroke-width:3' }, node);
      K.s('path', { d: K.line(NX - 11, yMid, NX + 11, yMid) + ' ' + K.line(NX, yMid - 11, NX, yMid + 11), style: 'stroke:var(--fg);stroke-width:3.5;stroke-linecap:round;fill:none' }, node);

      // blocks (same as s34)
      var nB = 3, bTop = yMid - (nB * BH + (nB - 1) * BG + 40) / 2, blocks = [], arrows = [];
      var bNames = ['block 1', 'block 2', 'block 28'];
      for (var b = 0; b < nB; b++) {
        var by = bTop + b * (BH + BG) + (b === 2 ? 40 : 0);
        var bx = K.box(D, BX, by, BW, BH, 'an-card');
        bx.style.borderColor = 'var(--c-mod)'; bx.style.borderWidth = '3px';
        K.label(bx, 12, 18, bNames[b], 'an-tiny an-muted', 'l');
        var hb = DL.gauss('s34-h' + b), bars = [], base = [];
        for (var q = 0; q < 6; q++) {
          var br = K.box(bx, 22 + q * 36, 0, 24, 0, 'an-bar'); br.style.background = 'var(--c-xt)'; br.style.borderRadius = '5px'; br.style.transition = 'none';
          bars.push(br); base.push(hb());
        }
        var l = K.box(bx, 14, BH / 2 + 9, BW - 28, 2, ''); l.style.background = 'var(--line)';
        blocks.push({ el: bx, bars: bars, base: base, y: by });
        arrows.push(K.path(svg, K.hcurve(NX + NR, yMid, BX - 12, by + BH / 2, 0.55), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 }));
      }
      var dots = K.label(D, BX + BW / 2, bTop + 2 * (BH + BG) + 20, '⋮', 'an-muted', 'c'); dots.inner.style.fontSize = '30px';
      K.label(D, BX + BW / 2 - 40, bTop - 24, 'scale, shift', 'an-small an-b', 'c');

      // class row: label chip, lookup arrow, embedding table, class vector
      var cchip = K.box(D, CCX, yC - 32, CCW, 64, 'an-tok');
      cchip.style.borderColor = 'var(--c-cond)'; cchip.style.borderWidth = '3px'; cchip.style.fontSize = '32px'; cchip.style.fontFamily = 'var(--font-body)';
      cchip.innerHTML = '<span class="c-cond an-b">tabby cat</span>';
      var cnum = K.label(D, CCX + CCW / 2, yC + 56, 'class 281 of 1,000', 'an-small an-muted', 'c');
      var selY = TBY + SEL * (RH + RGp);
      var look = K.path(svg, K.hcurve(CCX + CCW + 10, yC, TBX - 12, selY + RH / 2, 0.6), { color: '--c-cond', width: 3, arrow: true, arrowSize: 16 });
      var tabH = NROW * (RH + RGp) - RGp;
      var tcv = K.h('canvas', { class: 'an-abs' }, D), dpr = 2;
      tcv.width = VW * dpr; tcv.height = tabH * dpr; K.pos(tcv, TBX, TBY, VW, tabH);
      var tg = tcv.getContext('2d'); tg.scale(dpr, dpr);
      var tlab = K.label(D, TBX + VW / 2, TBY - 24, 'embedding table · 1,001 rows', 'an-small an-b c-cond', 'c');
      var tsub = K.label(D, TBX + VW / 2, TBY + tabH + 24, 'one learned row per class', 'an-tiny an-muted', 'c');
      var selF = K.box(D, TBX - 6, selY - 5, VW + 12, RH + 10, '');
      selF.style.border = '3px solid var(--c-cond)'; selF.style.borderRadius = '5px'; selF.style.transition = 'opacity .3s';
      var ccs = [];
      for (i = 0; i < NV; i++) {
        c = K.box(D, 0, 0, VC, VC, 'an-vcell'); c.style.transition = 'none';
        c.style.background = K.tint('--c-cond', 8 + 82 * (CV[i] + 1) / 2); ccs.push(c);
      }
      var cvl = K.label(D, VX + VW / 2, yC + 40, 'class vector', 'an-small an-b c-cond', 'c');
      function paintTable() {
        var cc = DL.css('--c-cond'), sf = DL.css('--surface');
        tg.clearRect(0, 0, VW, tabH);
        var cw = VW / NV;
        for (var r = 0; r < NROW; r++) for (var k = 0; k < NV; k++) {
          tg.fillStyle = sf; tg.fillRect(k * cw, r * (RH + RGp), cw, RH);
          tg.globalAlpha = 0.12 + 0.6 * (TAB[r][k] + 1) / 2; tg.fillStyle = cc;
          tg.fillRect(k * cw + 0.5, r * (RH + RGp), cw - 1, RH); tg.globalAlpha = 1;
        }
      }
      paintTable(); DL.onTheme(paintTable);
      // the selected row -> class vector, p in [0, 1]
      function placeCV(p) {
        var e = DL.ease(p), cw = VW / NV;
        ccs.forEach(function (c, i) {
          var x0 = TBX + i * cw + 0.5, y0 = selY, w0 = cw - 1, h0 = RH;
          var x1 = VX + i * (VC + VG), y1 = yC - VC / 2;
          // first slide right along the row, then drop to the class row while growing
          var ex = DL.ease(K.clamp(p / 0.6, 0, 1)), ey = DL.ease(K.clamp((p - 0.25) / 0.75, 0, 1));
          K.pos(c, x0 + (x1 - x0) * ex, y0 + (y1 - y0) * ey, w0 + (VC - w0) * e, h0 + (VC - h0) * ey);
          c.style.borderRadius = (1 + 5 * e) + 'px';
        });
      }

      // ---- step 3: real samples from the same noise (outside the wrapper)
      var real = K.h('div', { class: 'an-abs' }, R); K.pos(real, 0, 0, W, H);
      real.style.transition = 'opacity .5s';
      var nim = K.h('img', { class: 'an-abs', src: 'assets/img/run2/traj_xt_0.jpg', alt: 'decoded starting noise, seed 0' }, real);
      K.pos(nim, NXI, IY + (IS - NS) / 2, NS, NS); nim.style.border = '4px solid var(--c-noise)'; nim.style.borderRadius = '10px'; nim.style.boxSizing = 'border-box';
      K.label(real, NXI + NS / 2, IY - 30, '<span class="c-noise an-b">same noise</span>', 'an-small', 'c');
      var nar = K.s('svg', { class: 'an-svg', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, real);
      K.path(nar, K.line(NXI + NS + 8, IY + IS / 2, IX0 - 10, IY + IS / 2), { color: '--fg', width: 3, arrow: true, arrowSize: 16 });
      var tiles = IMGS.map(function (m, i) {
        var t = K.h('div', { class: 'an-abs' }, real); K.pos(t, IX0 + i * (IS + IG), IY - 50, IS, IS + 50);
        t.style.transition = 'opacity .5s, transform .5s';
        var lb = K.box(t, 0, 0, IS, 38, 'an-tok');
        lb.style.borderColor = 'var(--c-cond)'; lb.style.borderWidth = '2px'; lb.style.fontSize = '22px'; lb.style.fontFamily = 'var(--font-body)';
        lb.innerHTML = '<span class="c-cond an-b">' + m[1] + '</span>';
        var im = K.h('img', { class: 'an-abs', src: 'assets/img/run2/' + m[0] + '.jpg', alt: 'SiT-XL/2 sample, class ' + m[1] + ', seed 0, w = 4' }, t);
        K.pos(im, 0, 50, IS, IS); im.style.borderRadius = '10px';
        return t;
      });
      K.label(real, W / 2, IY + IS + 30, 'run 2026-11-21 · SiT-XL/2 · same noise, w = 4', 'an-tiny an-muted an-mono', 'c');

      var anim = null, cur = -1;
      function setBars(m) { // m = 0: time vector only, 1: time + class
        blocks.forEach(function (bk, b) {
          bk.bars.forEach(function (br, q) {
            var i1 = (b * 3 + q) % NV, i2 = (b * 3 + q + 5) % NV;
            var gam = TV[i1] + (SUM[i1] - TV[i1]) * m, bet = TV[i2] + (SUM[i2] - TV[i2]) * m;
            var h = bk.base[q] * (1 + 0.9 * gam) + 0.8 * bet;
            var px = K.clamp(Math.abs(h) * 34, 4, 40), mid = BH / 2 + 10;
            K.pos(br, null, h >= 0 ? mid - px : mid, null, px);
          });
        });
      }
      var pul = [];
      for (i = 0; i < 6; i++) pul.push(K.s('circle', { r: 10, cx: 0, cy: 0, style: 'fill:var(' + (i < 3 ? '--c-t' : '--c-cond') + ');stroke:var(--surface);stroke-width:3;transition:none;opacity:0' }, svg));
      function bez(c, y2, p) {
        var x1 = NX + NR, y1 = yMid, x2 = BX - 12, dx = (x2 - x1) * 0.55, u = 1 - p;
        c.setAttribute('cx', u * u * u * x1 + 3 * u * u * p * (x1 + dx) + 3 * u * p * p * (x2 - dx) + p * p * p * x2);
        c.setAttribute('cy', u * u * u * y1 + 3 * u * u * p * y1 + 3 * u * p * p * y2 + p * p * p * y2);
      }
      function lpath(c, pts, p) { // polyline through pts
        var L = [], tot = 0;
        for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
        var s = p * tot;
        for (i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { var u = L[i] ? Math.min(1, s / L[i]) : 1; c.setAttribute('cx', pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u); c.setAttribute('cy', pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); return; } s -= L[i]; }
      }
      function show(s) {
        [cchip, cnum, tcv, tlab, tsub].forEach(function (e) { K.vis(e, s >= 1); });
        K.draw(look, s >= 1); K.vis(selF, s === 1);
        ccs.forEach(function (c) { K.vis(c, s >= 1); }); K.vis(cvl, s >= 1);
        K.draw(tJ, s < 2); K.draw(tN, s >= 2); K.draw(cN, s >= 2); node.style.opacity = s >= 2 ? 1 : 0;
        D.style.transform = s >= 3 ? 'translateY(-4px) scale(0.5)' : 'none';
        real.style.opacity = s >= 3 ? 1 : 0;
        tiles.forEach(function (t, i) { t.style.transitionDelay = s >= 3 ? (0.35 + 0.18 * i) + 's' : '0s'; t.style.opacity = s >= 3 ? 1 : 0; t.style.transform = s >= 3 ? 'none' : 'translateY(16px)'; });
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          pul.forEach(function (c) { c.style.opacity = 0; });
          show(s);
          var from = cur; cur = s;
          if (s === 1 && from === 0) {
            placeCV(0);
            ccs.forEach(function (c) { c.style.opacity = 0; });
            anim = DL.tween(2000, function (p) {
              var q = K.clamp((p - 0.3) / 0.7, 0, 1);
              ccs.forEach(function (c) { c.style.opacity = p < 0.3 ? 0 : ''; });
              placeCV(q);
            }, function () { placeCV(1); ccs.forEach(function (c) { c.style.opacity = ''; }); });
          } else if (s === 2 && from === 1) {
            placeCV(1); setBars(0);
            var tp = [[VX + VW + 10, yT], [NX, yT], [NX, yMid]], cp = [[VX + VW + 10, yC], [NX, yC], [NX, yMid]];
            anim = DL.tween(2200, function (p) {
              var a = K.clamp(p / 0.4, 0, 1), bq = K.clamp((p - 0.4) / 0.35, 0, 1);
              pul[0].style.opacity = a < 1 ? 1 : 0; pul[3].style.opacity = a < 1 ? 1 : 0;
              lpath(pul[0], tp, DL.ease(a)); lpath(pul[3], cp, DL.ease(a));
              blocks.forEach(function (bk, b) { var c = pul[3 + b]; if (b > 0 || a >= 1) { c.style.opacity = a >= 1 && bq < 1 ? 1 : (b === 0 ? c.style.opacity : 0); if (a >= 1) bez(c, bk.y + BH / 2, DL.ease(bq)); } });
              setBars(p < 0.75 ? 0 : DL.ease((p - 0.75) / 0.25));
            }, function () { pul.forEach(function (c) { c.style.opacity = 0; }); setBars(1); });
          } else {
            placeCV(1); setBars(s >= 2 ? 1 : 0);
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
