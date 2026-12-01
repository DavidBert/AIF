/* anim-s40-lowrank: divider 04 pictogram. A big frozen matrix W (grid of muted orange-grey cells) and, beside it,
 * a thin low-rank pair: B (tall, thin) and A (wide, flat) in bright orange, laid out as a matrix product, with the
 * dashed square B·A at their intersection: same shape as W.
 * Same machinery as anim-sdv-picto.js: square design 360, one canvas at 4x, one step, loop only with data-autoplay
 * while the slide is active; the rest frame (u = 0) is the most meaningful frame (B·A filled).
 * Loop: rest · B·A empties · a scan line runs down B and every row of B·A fills (row i = b_i · A) · rest.
 * Illustrative (random cell values, seeded). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var S = 360, DPR = 4, CYCLE = 5600, HOLD0 = 1500;
  var N = 10, R = 2, P = 14, CS = 12;                 // W is N x N cells, rank R cells, pitch P, cell size CS
  var D = N * P - (P - CS);                           // 138 px
  var WX = 6, TOP = 126, AX = 212, AY = TOP - 7 - (R * P - (P - CS)), BX = AX - 7 - (R * P - (P - CS));
  var LF = 2.2;

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  K.register('s40-lowrank', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var Rt = st.root;
      var cv = K.h('canvas', { class: 'an-abs' }, Rt);
      cv.width = S * DPR; cv.height = S * DPR; cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'), C = {}, u = 0;
      function readColours() { C.m = rgb('--c-mod'); C.mu = rgb('--muted'); C.bg = rgb('--surface'); C.fg = rgb('--fg'); C.fz = mixc(C.mu, C.m, 0.35); }
      readColours();
      // seeded values
      var rr = K.rng('s40-w'), w = [], i, j, k;
      for (i = 0; i < N * N; i++) w.push(0.25 + 0.5 * rr());
      var ra = K.rng('s40-ab'), A = [], B = [];
      for (i = 0; i < R * N; i++) A.push(ra() * 2 - 1);
      for (i = 0; i < N * R; i++) B.push(ra() * 2 - 1);
      var dW = [], mx = 0;
      for (i = 0; i < N; i++) for (j = 0; j < N; j++) { var s = 0; for (k = 0; k < R; k++) s += B[i * R + k] * A[k * N + j]; dW.push(s); mx = Math.max(mx, Math.abs(s)); }

      function cells(x0, y0, rows, cols, colOf) {
        for (var a = 0; a < rows; a++) for (var b = 0; b < cols; b++) {
          var c = colOf(a, b); if (!c) continue;
          g.fillStyle = c; rrect(g, x0 + b * P, y0 + a * P, CS, CS, 2.5); g.fill();
        }
      }
      function paint() {
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, S, S);
        var empty = seg(u, 0.30, 0.38), fill = seg(u, 0.44, 0.82), glow = u > 0.84 && u < 0.98 ? Math.sin(Math.PI * seg(u, 0.84, 0.98)) : 0;
        var fillRows = u < 0.30 ? N : (u < 0.42 ? 0 : fill * N);
        var dA = u < 0.30 ? 1 : (u < 0.38 ? 1 - empty : 1);
        // W (frozen)
        cells(WX, TOP, N, N, function (a, b) { return css(C.fz, w[a * N + b]); });
        g.strokeStyle = css(C.fz, 0.9); g.lineWidth = LF; rrect(g, WX - 5, TOP - 5, D + 10, D + 10, 7); g.stroke();
        // plus sign
        var px = (WX + D + BX) / 2 + 2, py = TOP + D / 2;
        g.strokeStyle = css(C.fg, 0.75); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
        g.moveTo(px - 8, py); g.lineTo(px + 8, py); g.moveTo(px, py - 8); g.lineTo(px, py + 8); g.stroke();
        // B (tall, thin) and A (wide, flat), bright
        cells(BX, TOP, N, R, function (a, b) { return css(C.m, 0.45 + 0.55 * Math.abs(B[a * R + b])); });
        cells(AX, AY, R, N, function (a, b) { return css(C.m, 0.45 + 0.55 * Math.abs(A[a * N + b])); });
        // dashed outline of B·A: same shape as W
        g.setLineDash([5, 5]); g.strokeStyle = css(C.m, 0.9); g.lineWidth = LF;
        rrect(g, AX - 5, TOP - 5, D + 10, D + 10, 7); g.stroke(); g.setLineDash([]);
        // B·A cells, filled row by row (row a = sum_k b_ak A_k)
        cells(AX, TOP, N, N, function (a, b) {
          var f = K.clamp(fillRows - a, 0, 1); if (u >= 0.30 && u < 0.38) f = dA; if (f <= 0) return null;
          return css(C.m, f * (0.22 + 0.78 * Math.abs(dW[a * N + b]) / mx));
        });
        // scan line across B and B·A while filling
        if (u >= 0.44 && u < 0.82) {
          var y = TOP + Math.min(N - 0.001, fillRows) * P - 1;
          g.strokeStyle = css(C.fg, 0.55); g.lineWidth = 1.6; g.beginPath(); g.moveTo(BX - 6, y); g.lineTo(AX + D + 6, y); g.stroke();
        }
        if (glow > 0) { g.strokeStyle = css(C.m, 0.5 * glow); g.lineWidth = 6; rrect(g, AX - 8, TOP - 8, D + 16, D + 16, 9); g.stroke(); }
        // labels
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '600 22px ' + DL.css('--font-display').split(',')[0];
        g.fillStyle = css(C.fz, 1); g.fillText('W', WX + D / 2, TOP - 24);
        g.fillStyle = css(C.m, 1); g.fillText('B', BX + (R * P - (P - CS)) / 2, TOP + D + 26); g.fillText('A', AX + D / 2, AY - 20);
        g.font = '400 17px ' + DL.css('--font-body').split(',')[0];
        g.fillStyle = css(C.mu, 1); g.fillText('frozen', WX + D / 2, TOP + D + 26);
        g.fillStyle = css(C.m, 1); g.fillText('trainable', AX + D / 2, TOP + D + 26);
      }
      paint();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
      DL.onTheme(function () { readColours(); paint(); });

      var loop = !!opts.autoplay && !K.reduced(), running = false, raf = 0, t0 = null, mo = null;
      function shouldRun() { var s = cv.closest('.slide'); return !!(s && s.classList.contains('active')); }
      function tick(ts) {
        if (!running) return;
        if (t0 === null) t0 = ts + HOLD0;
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
        setTimeout(function () { var s = cv.closest('.slide'); if (s) mo.observe(s, { attributes: true, attributeFilter: ['class'] }); sync(); }, 0);
      }
      cv._picto = function (v) { running = false; cancelAnimationFrame(raf); u = v; paint(); };
      return {
        update: function () { if (!running) { u = 0; paint(); } },
        destroy: function () { running = false; cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
