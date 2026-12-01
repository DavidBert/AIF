/* anim-s30-input: divider pictogram of section 03 "The input".
 * Same look as anim-sdv-picto (square design 360, one canvas at 4x, same stroke widths).
 * The noisy cat x_t (teal) feeds an orange network box v_θ; a second input (magenta frame: the cat with a grey hole,
 * i.e. a masked image) slides in next to x_t and feeds the same box. Velocity (green) leaves the box.
 * One step. With data-autoplay the loop runs only while the slide is active; the rest frame (u = 0) is the
 * meaningful one: both inputs in place, both arrows drawn. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var S = 360, DPR = 4, CYCLE = 5600, HOLD0 = 1500;
  var LW = 1.7, LB = 5.5, LF = 3;

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function ez(p) { return DL.ease(K.clamp(p, 0, 1)); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function head(g, x2, y2, ux, uy, w, col) {
    var hl = 4 + 2.2 * w, hw = hl * 0.55;
    g.fillStyle = col; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    g.lineTo(x2 - ux * hl * 0.75, y2 - uy * hl * 0.75); g.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw); g.closePath(); g.fill();
  }
  // cubic from p0 to p3 with horizontal tangents, drawn up to fraction f (sampled)
  function curve(g, p0, p3, f, w, col) {
    if (f <= 0) return;
    var dx = (p3[0] - p0[0]) * 0.55, c1 = [p0[0] + dx, p0[1]], c2 = [p3[0] - dx, p3[1]], N = 40, pts = [];
    for (var i = 0; i <= N; i++) {
      var s = i / N * f, a = 1 - s;
      pts.push([a * a * a * p0[0] + 3 * a * a * s * c1[0] + 3 * a * s * s * c2[0] + s * s * s * p3[0],
                a * a * a * p0[1] + 3 * a * a * s * c1[1] + 3 * a * s * s * c2[1] + s * s * s * p3[1]]);
    }
    var e = pts[N], q = pts[N - 3], L = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, ux = (e[0] - q[0]) / L, uy = (e[1] - q[1]) / L;
    var hl = 4 + 2.2 * w;
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var j = 1; j < N; j++) g.lineTo(pts[j][0], pts[j][1]);
    g.lineTo(e[0] - ux * hl * 0.8, e[1] - uy * hl * 0.8); g.stroke();
    head(g, e[0], e[1], ux, uy, w, col);
  }

  K.register('s30-input', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var R = st.root;
      var cv = K.h('canvas', { class: 'an-abs' }, R);
      cv.width = S * DPR; cv.height = S * DPR; cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d');
      var C = {}, u = 0;
      function readColours() { C.x = rgb('--c-xt'); C.v = rgb('--c-v'); C.m = rgb('--c-mod'); C.c = rgb('--c-cond'); C.bg = rgb('--surface'); C.fg = rgb('--fg'); C.mu = rgb('--muted'); }
      readColours();
      // layout
      var IM = 118, XX = 22, XY = 34, CX0 = 22, CY0 = 206;           // x_t and condition squares
      var BX = 196, BY = 112, BW = 142, BH = 136;                    // the network box
      // images: x_t at t = 0.6 (exact pixel mix) and the masked cat (grey rectangle where the hole is)
      var srcX = document.createElement('canvas'), srcC = document.createElement('canvas'), ready = false;
      DL.cat(function (img) {
        var n = img.w * img.h * 3, eps = DL.noise(n, 'cat-eps');
        srcX.width = srcC.width = img.w; srcX.height = srcC.height = img.h;
        DL.paint(srcX, img, [[0.4, eps], [0.6, img.px]]);
        var hole = new Float32Array(n);
        for (var y = 0; y < img.h; y++) for (var x = 0; x < img.w; x++) {
          var inside = x >= 0.28 * img.w && x < 0.72 * img.w && y >= 0.40 * img.h && y < 0.78 * img.h;
          for (var ch = 0; ch < 3; ch++) { var j = 3 * (y * img.w + x) + ch; hole[j] = inside ? 0 : img.px[j]; }
        }
        DL.paint(srcC, img, [[1, hole]]);
        ready = true; paint();
      });
      function drawImg(src, x, y, col, a) {
        if (a <= 0) return;
        g.globalAlpha = a;
        if (ready) { g.save(); rrect(g, x, y, IM, IM, 8); g.clip(); g.drawImage(src, x, y, IM, IM); g.restore(); }
        g.strokeStyle = css(col, 1); g.lineWidth = LF; rrect(g, x, y, IM, IM, 8); g.stroke();
        g.globalAlpha = 1;
      }
      function painter(u) {
        var out = seg(u, 0.30, 0.38), slide = ez(seg(u, 0.44, 0.70)), draw = ez(seg(u, 0.72, 0.86));
        var ca, cx, af;
        if (u < 0.30) { ca = 1; cx = CX0; af = 1; }
        else if (u < 0.40) { ca = 1 - out; cx = CX0; af = 1 - out; }
        else { ca = slide; cx = CX0 - 150 * (1 - slide); af = u < 0.72 ? 0 : draw; }
        // the box (fills a little more while the condition arrives)
        var pulse = u >= 0.72 && u < 0.98 ? Math.sin(Math.PI * seg(u, 0.72, 0.98)) : 0;
        g.fillStyle = css(C.m, 0.10 + 0.12 * pulse); g.strokeStyle = css(C.m, 1); g.lineWidth = LF;
        rrect(g, BX, BY, BW, BH, 14); g.fill(); g.stroke();
        g.fillStyle = css(C.m, 1); g.font = '700 46px ' + DL.css('--font-body'); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('v', BX + BW / 2 - 9, BY + BH / 2 - 4); g.font = '700 26px ' + DL.css('--font-body'); g.fillText('θ', BX + BW / 2 + 12, BY + BH / 2 + 10);
        // x_t and its arrow
        drawImg(srcX, XX, XY, C.x, 1);
        curve(g, [XX + IM + 6, XY + IM / 2], [BX - 5, BY + 38], 1, LW + 1.3, css(C.x, 1));
        // the condition and its arrow
        drawImg(srcC, cx, CY0, C.c, ca);
        curve(g, [CX0 + IM + 6, CY0 + IM / 2], [BX - 5, BY + BH - 38], af, LW + 1.3, css(C.c, 1));
        // velocity out
        var ox = BX + BW / 2, oy0 = BY + BH + 8, oy1 = 344;
        g.strokeStyle = css(C.v, 1); g.lineWidth = LB; g.lineCap = 'round';
        g.beginPath(); g.moveTo(ox, oy0); g.lineTo(ox, oy1 - 12); g.stroke(); head(g, ox, oy1, 0, 1, LB, css(C.v, 1));
      }
      function paint() { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, S, S); painter(u); }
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
        var on = loop && shouldRun();
        if (on === running) return;
        running = on;
        if (on) { t0 = null; raf = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(raf); u = 0; paint(); }
      }
      if (loop) {
        mo = new MutationObserver(sync);
        setTimeout(function () { var s = host(); if (s) mo.observe(s, { attributes: true, attributeFilter: ['class'] }); sync(); }, 0);
      }
      cv._picto = function (v) { running = false; cancelAnimationFrame(raf); u = v; paint(); };
      return {
        update: function () { if (!running) { u = 0; paint(); } },
        destroy: function () { running = false; cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
