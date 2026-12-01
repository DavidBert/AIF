/* anim-s2i-picto: pictogram of divider 03 ("Inversion"): an image goes to its noise and comes back.
 * Same look as anim-sdv-picto / anim-s20-picto / anim-s30-input (square design 360, one canvas at 4x, same strokes).
 * Noise square (blue, t = 0) on the left, the photo (gold, t = 1) on the right, as on every time axis of the deck.
 * Upper arc: backwards (photo -> noise), lower arc: forwards (noise -> photo). A small teal frame travels round the
 * loop and shows x_t = (1 - t)·noise + t·photo computed in the browser, t = its horizontal position (schematic).
 * Rest frame (u = 0): the travelling frame half-way along the upper arc (t = 0.5), both arcs drawn.
 * Photo: RF-Inversion Fig. 1(c) input (window.INVIMG.input, assets/js/data/24-inversion-images.js). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var S = 360, DPR = 4, CYCLE = 7200, HOLD0 = 1500;
  var LW = 1.7, LF = 3;
  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function bez(P, s) {
    var a = 1 - s;
    return [a * a * a * P[0][0] + 3 * a * a * s * P[1][0] + 3 * a * s * s * P[2][0] + s * s * s * P[3][0],
            a * a * a * P[0][1] + 3 * a * a * s * P[1][1] + 3 * a * s * s * P[2][1] + s * s * s * P[3][1]];
  }

  K.register('s2i-picto', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var R = st.root;
      var cv = K.h('canvas', { class: 'an-abs' }, R);
      cv.width = S * DPR; cv.height = S * DPR; cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'), C = {}, u = 0;
      function readColours() { C.n = rgb('--c-noise'); C.d = rgb('--c-data'); C.x = rgb('--c-xt'); C.bg = rgb('--surface'); }
      readColours();
      var IM = 116, NX = 8, PX = 236, IY = 122, XA = NX + IM / 2, XB = PX + IM / 2, MS = 84;
      var TOP = [[XB, IY - 8], [XB, 36], [XA, 36], [XA, IY - 8]];
      var BOT = [[XA, IY + IM + 8], [XA, S - 36], [XB, S - 36], [XB, IY + IM + 8]];
      var srcN = document.createElement('canvas'), srcP = document.createElement('canvas'), srcM = document.createElement('canvas');
      var img = null, eps = null, lastT = -1;
      DL.loadPixels(window.INVIMG.input, function (im) {
        img = im; eps = DL.noise(im.w * im.h * 3, 'inv-eps');
        [srcN, srcP, srcM].forEach(function (c) { c.width = im.w; c.height = im.h; });
        DL.paint(srcN, im, [[1, eps]]); DL.paint(srcP, im, [[1, im.px]]);
        lastT = -1; paint();
      });
      function drawSq(src, x, y, s, col, a) {
        if (a <= 0) return;
        g.globalAlpha = a;
        if (img) { g.save(); rrect(g, x, y, s, s, 8); g.clip(); g.drawImage(src, x, y, s, s); g.restore(); }
        else { g.fillStyle = css(C.bg, 1); rrect(g, x, y, s, s, 8); g.fill(); }
        g.strokeStyle = css(col, 1); g.lineWidth = LF; rrect(g, x, y, s, s, 8); g.stroke();
        g.globalAlpha = 1;
      }
      function arc(P, col) {
        var N = 48, e = bez(P, 1), q = bez(P, 0.97), L = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, ux = (e[0] - q[0]) / L, uy = (e[1] - q[1]) / L, hl = 10, hw = 5.6;
        g.strokeStyle = col; g.lineWidth = LW + 1.1; g.lineCap = 'round'; g.beginPath();
        for (var i = 0; i <= N; i++) { var p = bez(P, i / N * 0.97); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
        g.stroke();
        g.fillStyle = col; g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(e[0] - ux * hl - uy * hw, e[1] - uy * hl + ux * hw);
        g.lineTo(e[0] - ux * hl * 0.7, e[1] - uy * hl * 0.7); g.lineTo(e[0] - ux * hl + uy * hw, e[1] - uy * hl - ux * hw); g.closePath(); g.fill();
      }
      function paint() {
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, S, S);
        // loop parameter: phi = 0 is the middle of the upper arc; [0, .25] to the noise, [.25, .75] lower arc, [.75, 1] back to the middle
        var phi = DL.ease(seg(u, 0.08, 1)), P, s;
        if (phi < 0.25) { P = TOP; s = 0.5 + 2 * phi; }
        else if (phi < 0.75) { P = BOT; s = (phi - 0.25) * 2; }
        else { P = TOP; s = (phi - 0.75) * 2; }
        arc(TOP, css(C.x, 0.9)); arc(BOT, css(C.x, 0.9));
        drawSq(srcN, NX, IY, IM, C.n, 1); drawSq(srcP, PX, IY, IM, C.d, 1);
        var c = bez(P, s), t = K.clamp((c[0] - XA) / (XB - XA), 0, 1), a = K.clamp(Math.min(s, 1 - s) / 0.24, 0, 1);
        if (img && Math.abs(t - lastT) > 0.004) { DL.paint(srcM, img, [[1 - t, eps], [t, img.px]]); lastT = t; }
        if (a > 0) {
          g.globalAlpha = a; g.fillStyle = css(C.bg, 1); rrect(g, c[0] - MS / 2 - 3, c[1] - MS / 2 - 3, MS + 6, MS + 6, 9); g.fill(); g.globalAlpha = 1;
          drawSq(srcM, c[0] - MS / 2, c[1] - MS / 2, MS, C.x, a);
        }
      }
      paint();
      DL.onTheme(function () { readColours(); paint(); });
      var loop = !!opts.autoplay && !K.reduced(), running = false, raf = 0, t0 = null, mo = null;
      function host() { return cv.closest('.slide'); }
      function shouldRun() { var s = host(); return !!(s && s.classList.contains('active')); }
      function tick(ts) {
        if (!running) return;
        if (t0 === null) t0 = ts + HOLD0;
        u = ts < t0 ? 0 : ((ts - t0) % CYCLE) / CYCLE; paint();
        raf = requestAnimationFrame(tick);
      }
      function sync() {
        var on = loop && shouldRun(); if (on === running) return; running = on;
        if (on) { t0 = null; raf = requestAnimationFrame(tick); } else { cancelAnimationFrame(raf); u = 0; paint(); }
      }
      if (loop) { mo = new MutationObserver(sync); setTimeout(function () { var s = host(); if (s) mo.observe(s, { attributes: true, attributeFilter: ['class'] }); sync(); }, 0); }
      cv._picto = function (v) { running = false; cancelAnimationFrame(raf); u = v; paint(); };
      return {
        update: function () { if (!running) { u = 0; paint(); } },
        destroy: function () { running = false; cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
