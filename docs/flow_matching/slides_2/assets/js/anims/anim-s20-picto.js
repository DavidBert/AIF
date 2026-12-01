/* anim-s20-picto: pictogram of divider 02 ("The trajectory"): a particle that starts in the middle of a trajectory.
 * Same look as anim-sdv-picto.js (square design 360, same stroke widths, canvas at 4x, loop only while the slide is active).
 * 1D, time horizontal (t = 0 noise on the left, t = 1 data on the right), toy FM.mix1.two (two modes at ±1.2).
 * Seven EXACT trajectories (FM.traj1, RK4) are drawn faint. The highlighted one: its first half (t < 0.5) is dashed
 * (skipped), a teal particle appears at t0 = 0.5 on it and follows it to the data (gold).
 * Rest frame (u = 0) = the landed particle, solid second half, dashed first half, ring at the start point t0. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var S = 360, DPR = 4, CYCLE = 5600, HOLD0 = 1500;
  var LW = 1.7, LF = 3, PR = 3.1;
  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function ez(p) { return DL.ease(K.clamp(p, 0, 1)); }

  K.register('s20-picto', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var R = st.root, mix = FM.mix1.two, TX0 = 34, TX1 = 326, XR = 2.15, Y0 = 26, Y1 = 334, T0 = 0.5;
      function SX(t) { return TX0 + t / 0.995 * (TX1 - TX0); }
      function SY(x) { return Y0 + (XR - x) / (2 * XR) * (Y1 - Y0); }
      var bgX0 = [-1.85, -1.2, -0.6, -0.1, 0.75, 1.35, 1.9];
      var bg = bgX0.map(function (x0) { return FM.traj1(mix, x0, 100); });
      var main = FM.traj1(mix, 0.32, 100), NP = main.length - 1, I0 = Math.round(T0 / 0.995 * NP);
      function P(path, i) { return [SX(path[i][0]), SY(path[i][1])]; }
      function posAt(path, f) { var u = K.clamp(f, 0, 1) * NP, i = Math.min(NP - 1, Math.floor(u)), r = u - i, a = P(path, i), b = P(path, i + 1); return [a[0] + r * (b[0] - a[0]), a[1] + r * (b[1] - a[1])]; }
      var cv = K.h('canvas', { class: 'an-abs' }, R);
      cv.width = S * DPR; cv.height = S * DPR; cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'), C = {}, u = 0;
      function readColours() { C.n = rgb('--c-noise'); C.d = rgb('--c-data'); C.x = rgb('--c-xt'); C.bg = rgb('--surface'); C.mu = rgb('--muted'); }
      readColours();
      function stroke(path, i0, f1, col, w, dash) {
        var i1 = f1 * NP; if (i1 <= i0) return;
        g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(dash || []);
        g.beginPath(); var a = P(path, i0); g.moveTo(a[0], a[1]);
        for (var i = i0 + 1; i <= Math.floor(i1); i++) { var q = P(path, i); g.lineTo(q[0], q[1]); }
        var e = posAt(path, f1); g.lineTo(e[0], e[1]); g.stroke(); g.setLineDash([]);
      }
      function paint() {
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, S, S);
        // phases: rest (landed) · fade out · particle appears at t0 · travels to t = 1 · lands
        var out = seg(u, 0.30, 0.38), appear = seg(u, 0.42, 0.50), travel = ez(seg(u, 0.52, 0.86)), land = seg(u, 0.80, 0.90);
        var f = u < 0.30 ? 1 : (u < 0.40 ? 1 : T0 + (1 - T0) * travel), restA = u < 0.30 ? 1 : 1 - out;
        // time guides: t = 0 (blue), t0 (grey, dashed), t = 1 (gold)
        g.lineWidth = LW; g.strokeStyle = css(C.n, 0.45); g.beginPath(); g.moveTo(SX(0), Y0 - 8); g.lineTo(SX(0), Y1 + 8); g.stroke();
        g.strokeStyle = css(C.d, 0.55); g.beginPath(); g.moveTo(SX(0.995), Y0 - 8); g.lineTo(SX(0.995), Y1 + 8); g.stroke();
        g.strokeStyle = css(C.mu, 0.6); g.setLineDash([4, 5]); g.beginPath(); g.moveTo(SX(T0), Y0 - 8); g.lineTo(SX(T0), Y1 + 8); g.stroke(); g.setLineDash([]);
        // faint exact trajectories
        bg.forEach(function (p) { stroke(p, 0, 1, css(C.x, 0.22), LW * 0.8); });
        bg.forEach(function (p) {
          var a = P(p, 0), b = P(p, NP);
          g.fillStyle = css(C.n, 0.5); g.beginPath(); g.arc(a[0], a[1], PR - 0.4, 0, 6.2832); g.fill();
          g.fillStyle = css(C.d, 0.6); g.beginPath(); g.arc(b[0], b[1], PR - 0.4, 0, 6.2832); g.fill();
        });
        // the highlighted trajectory: skipped first half (dashed), followed second half (solid, drawn as the particle runs)
        stroke(main, 0, T0, css(C.x, 0.7), LW, [3, 5]);
        var a0 = P(main, 0); g.fillStyle = css(C.n, 0.55); g.beginPath(); g.arc(a0[0], a0[1], PR + 0.4, 0, 6.2832); g.fill();
        if (u < 0.40) { if (restA > 0) stroke(main, I0, 1, css(C.x, restA), LW * 1.5); }
        else if (f > T0) stroke(main, I0, f, css(C.x, 1), LW * 1.5);
        // start ring at t0
        var s0 = P(main, I0), ra = u < 0.30 ? 1 : (u < 0.40 ? 1 - out : appear);
        if (ra > 0) { g.strokeStyle = css(C.x, ra); g.lineWidth = LW; g.beginPath(); g.arc(s0[0], s0[1], 7.5, 0, 6.2832); g.stroke(); }
        // the particle
        var pa = u < 0.30 ? 1 : (u < 0.40 ? 1 - out : appear);
        if (pa > 0) {
          var q = u < 0.40 ? P(main, NP) : posAt(main, f), col = u < 0.40 ? C.d : mixc(C.x, C.d, land);
          var r = PR + 2.4 + (u >= 0.40 && u < 0.50 ? 3 * (1 - appear) : 0);
          g.fillStyle = css(col, pa); g.strokeStyle = css(C.bg, pa); g.lineWidth = 1.6;
          g.beginPath(); g.arc(q[0], q[1], r, 0, 6.2832); g.fill(); g.stroke();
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
