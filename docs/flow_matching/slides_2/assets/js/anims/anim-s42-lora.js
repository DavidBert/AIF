/* anim-s42-lora: LoRA, a small low-rank update next to a frozen matrix.
 * Geometry (rows = outputs, columns = inputs; a matrix-vector product is drawn the textbook way: the input vector lies
 * along the columns, on top of the matrix, sweeps down, and output entry i appears beside row i):
 *   x (row, d cells) on top of W (d x d, frozen, muted) and A (r x d, bright, directly under W: it reads the same x);
 *   Wx comes out beside W, Ax (r numbers) beside A, i.e. exactly on top of B (d x r, bright), which reads Ax and
 *   gives BAx beside it; h = Wx + BAx. The dashed square under A and left of B is B·A: the shape of W.
 * Drawn with d = 16 cells and r = 2 cells (illustrative proportions); the counter uses the real d = 1152, r = 8:
 *   d^2 = 1,327,104 and 2·d·r = 18,432 = 1.39 % (FACTS 42). Values are seeded random numbers (illustrative).
 * Steps: 0 W and x -> Wx · 1 the bypass A, B (B = 0): x goes through A then B, output 0, h = Wx ·
 *        2 training fills B: the bypass output is no longer 0, the two paths add · 3 B·A: a full d x d update ·
 *        4 parameter counts */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1500, H = 640, DPR = 2;
  var N = 16, RK = 2, P = 20, CZ = 17, D = N * P - (P - CZ), RD = RK * P - (P - CZ);
  var TOP = 102;                                                    // top of W, B·A and B
  var LX = 330, XWY = TOP - 12 - CZ;                                // W, and its input row x
  var VX = LX + D + 16;                                             // Wx column
  var HX = VX + CZ + 70;                                            // h column
  var BVX = HX + CZ + 70;                                           // BAx column
  var BX = BVX + CZ + 56;                                           // B (d x r)
  var RX = BX + RD + 16;                                            // A (r x d) and B·A
  var AY = TOP - 12 - RD, XAY = AY - 12 - CZ;                       // A, and the copy of x on top of it
  var AXX = BX + RD - CZ;                                           // Ax column (left of A, above B)
  var CNY = TOP + D + 70;                                           // counts
  var dd = 1152, rr = 8;

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  K.register('s42-lora', {
    steps: 5,
    size: [W, H],
    captions: [
      'A frozen weight matrix <b>W</b>: the input <b>x</b> goes through it',
      'Add a bypass: <span class="c-mod">A</span> then <span class="c-mod">B</span>. <span class="c-mod">B</span> starts at zero: nothing changes yet',
      'Training fills <span class="c-mod">B</span>: the two paths add, <b>h = Wx + BAx</b>',
      '<span class="c-mod">B·A</span> is a full d × d update, built from two thin matrices',
      'Trainable: <span class="c-mod">18,432</span> instead of 1,327,104 weights'
    ],
    build: function (st) {
      var R = st.root, C = {};
      function readColours() { C.m = rgb('--c-mod'); C.mu = rgb('--muted'); C.bg = rgb('--surface'); C.fg = rgb('--fg'); C.ln = rgb('--line'); C.fz = mixc(C.mu, C.m, 0.35); }
      readColours();
      var cv = K.h('canvas', { class: 'an-abs' }, R); cv.width = W * DPR; cv.height = H * DPR; K.pos(cv, 0, 0, W, H);
      var g = cv.getContext('2d');
      var svg = st.layer();

      // ---- seeded values
      var rnd = K.rng('s42'), i, j, k;
      function u11() { return rnd() * 2 - 1; }
      var xv = [], Wm = [], Am = [], Bm = [];
      for (i = 0; i < N; i++) xv.push(u11());
      for (i = 0; i < N * N; i++) Wm.push(u11());
      for (i = 0; i < RK * N; i++) Am.push(u11());
      for (i = 0; i < N * RK; i++) Bm.push(u11());
      function norm(a) { var m = 0; a.forEach(function (v) { m = Math.max(m, Math.abs(v)); }); return a.map(function (v) { return v / m; }); }
      var Wx = [], Ax = [], BAx = [], dW = [];
      for (i = 0; i < N; i++) { var s = 0; for (j = 0; j < N; j++) s += Wm[i * N + j] * xv[j]; Wx.push(s); }
      for (k = 0; k < RK; k++) { var s2 = 0; for (j = 0; j < N; j++) s2 += Am[k * N + j] * xv[j]; Ax.push(s2); }
      for (i = 0; i < N; i++) { var s3 = 0; for (k = 0; k < RK; k++) s3 += Bm[i * RK + k] * Ax[k]; BAx.push(s3); }
      var dmax = 0;
      for (i = 0; i < N; i++) for (j = 0; j < N; j++) { var s4 = 0; for (k = 0; k < RK; k++) s4 += Bm[i * RK + k] * Am[k * N + j]; dW.push(s4); dmax = Math.max(dmax, Math.abs(s4)); }
      Wx = norm(Wx); Ax = norm(Ax); BAx = norm(BAx);
      var wAl = Wm.map(function (v) { return 0.3 + 0.45 * Math.abs(v); });

      // ---- state (everything drawn derives from it)
      var S = {};
      function rest(s) {
        return {
          A: s >= 1 ? 1 : 0, B: s >= 1 ? 1 : 0, bFill: s >= 2 ? 1 : 0, xc: s >= 1 ? 1 : 0, xcA: s >= 1 ? 1 : 0,
          sweepW: -1, sweepA: -1, sweepB: -1, ax: s >= 1 ? RK : 0, rot: s >= 1 ? 1 : 0,
          baxShown: s >= 1 ? N : 0, baxFull: s >= 2 ? N : 0, h: s >= 1 ? 1 : 0, hk: s >= 2 ? 1 : 0,
          dw: s >= 3 ? N : 0, dwBox: s >= 3 ? 1 : 0
        };
      }
      function cell(x, y, col, a, outline) {
        rrect(g, x, y, CZ, CZ, 3);
        if (outline) { g.fillStyle = css(C.bg, 1); g.fill(); g.strokeStyle = css(outline, 0.8); g.lineWidth = 1.5; g.stroke(); }
        else { g.fillStyle = css(col, a); g.fill(); }
      }
      function neutral(v) { return 0.12 + 0.7 * (v + 1) / 2; }
      function hval(i2) { return K.clamp(Wx[i2] + 0.9 * S.hk * BAx[i2], -1, 1); }
      function xrow(x0, y, al) { for (var j2 = 0; j2 < N; j2++) cell(x0 + j2 * P, y, C.fg, al * neutral(xv[j2])); }
      function frame(x, y, w, h, col, dashed) {
        if (dashed) g.setLineDash([8, 6]);
        g.strokeStyle = css(col, 0.95); g.lineWidth = 2.6; rrect(g, x - 7, y - 7, w + 14, h + 14, 9); g.stroke(); g.setLineDash([]);
      }
      function paint() {
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
        var a, b;
        // W (frozen) and its input x
        for (a = 0; a < N; a++) for (b = 0; b < N; b++) cell(LX + b * P, TOP + a * P, C.fz, wAl[a * N + b]);
        frame(LX, TOP, D, D, C.fz);
        xrow(LX, XWY, 1);
        // the copy of x travelling to the bypass (xc: 0 at W's input, 1 on top of A)
        if (S.xc > 0) {
          var e = DL.ease(S.xc), xx = LX + (RX - LX) * e, yy = XWY + (XAY - XWY) * e - Math.sin(Math.PI * e) * 46;
          xrow(xx, yy, 1);
        }
        // A
        if (S.A > 0) {
          g.globalAlpha = S.A;
          for (a = 0; a < RK; a++) for (b = 0; b < N; b++) cell(RX + b * P, AY + a * P, C.m, 0.4 + 0.6 * Math.abs(Am[a * N + b]));
          g.globalAlpha = 1;
        }
        // B (empty = zero, then filled row by row)
        if (S.B > 0) {
          g.globalAlpha = S.B;
          for (a = 0; a < N; a++) for (b = 0; b < RK; b++) {
            var f = K.clamp(S.bFill * (N + 1) - a, 0, 1);
            cell(BX + b * P, TOP + a * P, null, 0, C.m);
            if (f > 0.02) cell(BX + b * P, TOP + a * P, C.m, f * (0.4 + 0.6 * Math.abs(Bm[a * RK + b])));
          }
          g.globalAlpha = 1;
        }
        // B·A: dashed square (the shape of W), filled row by row
        if (S.dwBox > 0) {
          g.globalAlpha = S.dwBox; frame(RX, TOP, D, D, C.m, true); g.globalAlpha = 1;
          for (a = 0; a < N; a++) {
            var fr = K.clamp(S.dw - a, 0, 1); if (fr <= 0) continue;
            for (b = 0; b < N; b++) cell(RX + b * P, TOP + a * P, C.m, fr * (0.12 + 0.8 * Math.abs(dW[a * N + b]) / dmax));
          }
          if (S.dw > 0 && S.dw < N) {
            var yl = TOP + S.dw * P - 1.5;
            g.strokeStyle = css(C.fg, 0.6); g.lineWidth = 2.2; g.beginPath(); g.moveTo(BX - 8, yl); g.lineTo(RX + D + 10, yl); g.stroke();
          }
        }
        // Wx (the layer's output: always there)
        for (i = 0; i < N; i++) cell(VX, TOP + i * P, C.fg, neutral(Wx[i]));
        // Ax: a column beside A that turns into a row on top of B (rot 0 -> 1)
        for (k = 0; k < RK; k++) {
          var fa = K.clamp(S.ax - k, 0, 1); if (fa <= 0) continue;
          var x0 = AXX, y0 = AY + k * P, x1 = BX + k * P, y1 = AY + (RD - CZ) / 2, r = DL.ease(S.rot);
          cell(x0 + (x1 - x0) * r, y0 + (y1 - y0) * r, C.m, fa * (0.4 + 0.6 * Math.abs(Ax[k])));
        }
        // BAx
        for (i = 0; i < N; i++) {
          if (i < S.baxFull) cell(BVX, TOP + i * P, C.m, 0.3 + 0.7 * Math.abs(BAx[i]));
          else if (i < S.baxShown) cell(BVX, TOP + i * P, null, 0, C.m);
        }
        // h
        if (S.h > 0) {
          g.globalAlpha = S.h;
          for (i = 0; i < N; i++) cell(HX, TOP + i * P, C.fg, neutral(hval(i)));
          g.globalAlpha = 1;
        }
        // sweeps: x through W, its copy through A, Ax through B
        function band(x0, y, w) { g.fillStyle = css(C.fg, 0.07); g.fillRect(x0 - 9, y - 3, w + 18, CZ + 6); }
        if (S.sweepW >= 0) { var yw = XWY + (TOP + D + 3 - XWY) * S.sweepW; band(LX, yw, D); xrow(LX, yw, 0.95); }
        if (S.sweepA >= 0) { var ya = XAY + (AY + RD + 3 - XAY) * S.sweepA; band(RX, ya, D); xrow(RX, ya, 0.95); }
        if (S.sweepB >= 0) {
          var yb = AY + (RD - CZ) / 2 + (TOP + D + 3 - AY) * S.sweepB; band(BX, yb, RD);
          for (k = 0; k < RK; k++) cell(BX + k * P, yb, C.m, 0.4 + 0.6 * Math.abs(Ax[k]));
        }
      }

      // ---- labels and arrows
      function lab(x, y, html, cls, anc, fs) { var l = K.label(R, x, y, html, cls || '', anc || 'r'); l.inner.style.fontSize = (fs || 30) + 'px'; return l; }
      var LY = TOP + D + 30;
      var lX = lab(LX - 18, XWY + CZ / 2, '<b>x</b>', '', 'r', 30);
      var lXc = lab(RX - 18 - (RX - BX), XAY + CZ / 2, '<b>x</b>', '', 'r', 30);
      var lW = lab(LX - 28, TOP + D / 2 - 22, '<span class="an-b" style="color:var(--muted)">W</span>', '', 'r', 52);
      var lWf = lab(LX - 28, TOP + D / 2 + 22, 'frozen', 'an-muted', 'r', 28);
      var lWd = lab(LX - 28, TOP + D / 2 + 56, 'd × d', 'an-muted an-mono', 'r', 22);
      var lA = lab(RX + D + 22, AY + RD / 2, '<span class="an-b c-mod">A</span> <span class="an-muted an-mono" style="font-size:22px">r × d</span>', '', 'l', 40);
      var lB = lab(BX + RD / 2, LY, '<span class="an-b c-mod">B</span>', '', 'c', 40);
      var lB0 = lab(BX + RD / 2, LY + 42, '<span class="an-b c-mod">starts at 0</span>', '', 'c', 26);
      var lBd = lab(BX + RD + 12, LY + 2, 'd × r', 'an-muted an-mono', 'l', 22);
      var lBA = lab(RX + D + 22, TOP + D / 2, '<span class="an-b c-mod">B·A</span>', '', 'l', 44);
      var lBAd = lab(RX + D + 22, TOP + D / 2 + 40, 'd × d, like W', 'an-muted', 'l', 24);
      var lWx = lab(VX + CZ / 2, LY, '<b>Wx</b>', '', 'c', 28);
      var lBAx = lab(BVX + CZ / 2, LY, '<b class="c-mod">BAx</b>', '', 'c', 28);
      var lH = lab(HX + CZ / 2, LY, '<b>h</b>', '', 'c', 32);
      var lPlus = lab((HX + CZ + BVX) / 2, TOP + D / 2 - 34, '+', 'an-b', 'c', 40);
      var MY = TOP + D / 2;
      var arW = K.path(svg, K.line(VX + CZ + 8, MY, HX - 10, MY), { color: '--fg', width: 3, arrow: true, arrowSize: 15 });
      var arB = K.path(svg, K.line(BVX - 8, MY, HX + CZ + 10, MY), { color: '--c-mod', width: 3, arrow: true, arrowSize: 15 });
      // counts
      var cW = lab(LX + D / 2, CNY + 20, '', '', 'c', 30), cL = lab(RX + D / 2 - (RX - BX) / 2, CNY + 20, '', '', 'c', 30);
      function counts(p) {
        cW.inner.innerHTML = '<span class="an-muted an-mono" style="font-size:24px">1152 × 1152 = </span><span class="an-b" style="font-size:46px">' + fmt(dd * dd * p) + '</span>';
        cL.inner.innerHTML = '<span class="an-muted an-mono" style="font-size:24px">2 × 1152 × 8 = </span><span class="an-b c-mod" style="font-size:46px">' + fmt(2 * dd * rr * p) + '</span>' +
          '<span class="an-b c-mod" style="font-size:34px;margin-left:18px">(' + (100 * 2 * rr / dd * p).toFixed(1) + ' %)</span>';
      }

      var cur = -1, anims = [];
      function stopAll() { anims.forEach(function (a2) { a2.stop(); }); anims = []; }
      function labels(s) {
        K.vis(lXc, s >= 1); K.vis(lA, s >= 1); K.vis(lB, s >= 1); K.vis(lB0, s === 1); K.vis(lBd, s >= 1);
        K.vis(lBA, s >= 3); K.vis(lBAd, s >= 3);
        K.vis(lBAx, s >= 1); K.vis(lH, s >= 1); K.vis(lPlus, s >= 1);
        K.draw(arW, s >= 1); K.draw(arB, s >= 1);
        K.vis(cW, s >= 4); K.vis(cL, s >= 4);
      }
      DL.onTheme(function () { readColours(); paint(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
      return {
        update: function (s) {
          stopAll(); var prev = cur; cur = s;
          S = rest(s); labels(s); counts(s >= 4 ? 1 : 0);
          if (prev === 0 && s === 1) {
            // A, B appear; a copy of x travels to A; x sweeps W while its copy sweeps A; Ax lands on B and sweeps
            // through it (B = 0: BAx = 0); h = Wx
            S = rest(0);
            K.vis(lXc, false); K.vis(lBAx, false); K.vis(lH, false); K.vis(lPlus, false); K.draw(arW, false); K.draw(arB, false);
            anims.push(DL.tween(4200, function (p) {
              S.A = S.B = seg(p, 0, 0.1);
              S.xc = seg(p, 0.1, 0.3); if (p >= 0.3) K.vis(lXc, true);
              var q = seg(p, 0.32, 0.56), on = p >= 0.32 && p < 0.56;
              S.sweepW = on ? q : -1; S.sweepA = on ? q : -1;
              var ya = XAY + (AY + RD + 3 - XAY) * q;
              S.ax = p >= 0.32 ? K.clamp((ya - AY) / P, 0, RK) : 0;
              S.rot = seg(p, 0.58, 0.66);
              var q2 = seg(p, 0.68, 0.86);
              S.sweepB = p >= 0.68 && p < 0.86 ? q2 : -1;
              S.baxShown = p >= 0.68 ? K.clamp(q2 * (N + 1.5), 0, N) : 0;
              if (p >= 0.86) { K.vis(lBAx, true); K.draw(arW, true); K.draw(arB, true); K.vis(lPlus, true); K.vis(lH, true); }
              S.h = seg(p, 0.88, 1);
              paint();
            }, function () { S = rest(1); labels(1); paint(); }));
          } else if (prev === 1 && s === 2) {
            // training fills B; Ax sweeps through B again: BAx is no longer zero; h changes
            K.vis(lB0, true);
            S.bFill = 0; S.baxFull = 0; S.hk = 0;
            anims.push(DL.tween(3200, function (p) {
              S.bFill = seg(p, 0, 0.35); if (p >= 0.35) K.vis(lB0, false);
              var q = seg(p, 0.4, 0.72);
              S.sweepB = p >= 0.4 && p < 0.72 ? q : -1;
              S.baxFull = p >= 0.4 ? K.clamp(q * (N + 1.5), 0, N) : 0;
              S.hk = DL.ease(seg(p, 0.76, 1));
              paint();
            }, function () { S = rest(2); labels(2); paint(); }));
          } else if (prev === 2 && s === 3) {
            S.dw = 0; S.dwBox = 0;
            anims.push(DL.tween(2400, function (p) { S.dwBox = seg(p, 0, 0.15); S.dw = seg(p, 0.15, 1) * N; paint(); }, function () { S = rest(3); paint(); }));
          } else if (prev === 3 && s === 4) {
            counts(0);
            anims.push(DL.tween(1400, function (p) { counts(DL.ease(p)); }, function () { counts(1); }));
          }
          paint();
        },
        destroy: stopAll
      };
    }
  });
})();
