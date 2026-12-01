/* anim-s00-title: ambient loop for the title slide of lecture 2 (data-autoplay, no click).
 * Round A (free): 300 noise points (blue) follow the EXACT flow of the cat toy (FM.traj on FM.mix.cat), turning
 * teal then gold, and land on the cat outline.
 * Round B (constrained): the landed cat dims, a vertical magenta line x = C draws in, and 150 fresh noise points
 * flow again under the same exact velocity (Euler, 40 steps) but after each step their horizontal coordinate is
 * overwritten by its noised known value (1 - t) x0 + t C (the replacement trick of slide 23): they slide onto the
 * line and land only where the line meets the outline.
 * The loop runs only while the slide is .active (MutationObserver on the section); it costs one canvas redraw per
 * frame (<= 450 points). Reduced motion / inactive / screenshots: rest state = dim cat + line + constrained points
 * landed on the line, with a few faint constrained trajectories. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 640, H = 640, RG = 2.1, NF = 300, NC = 150, C = 0.35, NE = 40;
  K.register('s00-title', {
    steps: 1,
    size: [W, H],
    build: function (st) {
      var R = st.root, mix = FM.mix.cat, S = 640, OX = 0, OY = 19;
      function SX(x) { return OX + (x + RG) / (2 * RG) * S; }
      function SY(y) { return OY + (RG - y) / (2 * RG) * S; }
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);

      /* paths (screen coordinates), cached per seed index k (cycles over 3 sets) */
      var cacheF = {}, cacheC = {};
      function free(k) {
        k = k % 3;
        if (!cacheF[k]) cacheF[k] = FM.sampleNoise(NF, 'fm2-title-f' + k).map(function (p) {
          return FM.traj(mix, p, 48).map(function (q) { return [SX(q[0]), SY(q[1])]; });
        });
        return cacheF[k];
      }
      function cons(k) {
        k = k % 3;
        if (!cacheC[k]) cacheC[k] = FM.sampleNoise(NC, 'fm2-title-c' + k).map(function (p) {
          var x = p[0], y = p[1], out = [[SX(x), SY(y)]];
          for (var i = 0; i < NE; i++) {
            var t = i / NE, v = FM.vel(mix, x, y, t), t1 = (i + 1) / NE;
            y += v[1] / NE; x = (1 - t1) * p[0] + t1 * C; // overwrite the known coordinate
            out.push([SX(x), SY(y)]);
          }
          return out;
        });
        return cacheC[k];
      }
      function posAt(path, t) {
        var n = path.length - 1, u = K.clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, a = path[i], b = path[i + 1];
        return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
      }

      /* colours: blue -> teal -> gold, mixed in RGB from the CSS variables */
      var TAB = [], CCOND = '#b2408e';
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      function mixc(a, b, u) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * u); }); }
      function readColours() {
        var CN = rgb('--c-noise'), CT = rgb('--c-xt'), CD = rgb('--c-data'); TAB = [];
        for (var i = 0; i < 64; i++) {
          var t = i / 63, c = t < 0.45 ? mixc(CN, CT, DL.ease(t / 0.45)) : t < 0.8 ? CT : mixc(CT, CD, DL.ease((t - 0.8) / 0.2));
          TAB.push('rgb(' + c.join(',') + ')');
        }
        CCOND = DL.css('--c-cond');
      }
      function col(t) { return TAB[Math.round(K.clamp(t, 0, 1) * 63)]; }

      function dots(P, t, a, r) {
        g.globalAlpha = a; g.fillStyle = col(t); g.beginPath();
        for (var m = 0; m < P.length; m++) {
          var q = posAt(P[m], t);
          if (q[0] < 4 || q[0] > W - 4 || q[1] < 4 || q[1] > H - 4) continue;
          g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, 6.2832);
        }
        g.fill(); g.globalAlpha = 1;
      }
      function tails(P, t, a) {
        if (t <= 0.01 || t >= 0.995) return;
        var t0 = Math.max(0, t - 0.14);
        g.strokeStyle = col(Math.max(0, t - 0.07)); g.lineWidth = 1.5; g.globalAlpha = 0.3 * a; g.lineCap = 'round'; g.beginPath();
        for (var i = 0; i < P.length; i++) {
          var n = P[i].length - 1, q0 = posAt(P[i], t0); g.moveTo(q0[0], q0[1]);
          for (var s = Math.ceil(t0 * n); s < t * n; s++) g.lineTo(P[i][s][0], P[i][s][1]);
          var q1 = posAt(P[i], t); g.lineTo(q1[0], q1[1]);
        }
        g.stroke(); g.globalAlpha = 1;
      }
      function line(p) { // magenta line, drawn top -> bottom up to fraction p
        if (p <= 0) return;
        var y0 = SY(1.95), y1 = SY(-1.75), x = SX(C);
        g.strokeStyle = CCOND; g.lineWidth = 3; g.lineCap = 'round'; g.globalAlpha = 0.9;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + (y1 - y0) * p); g.stroke(); g.globalAlpha = 1;
      }
      function edge() { // soft round edge: far noise points fade instead of being cut by the border
        g.globalCompositeOperation = 'destination-in';
        var rg = g.createRadialGradient(W / 2, H / 2, W * 0.42, W / 2, H / 2, W * 0.5);
        rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'source-over';
      }

      /* one frame. s = {k, tf, af, ghost, lp, tc, ac, trails} */
      function draw(s) {
        g.clearRect(0, 0, W, H);
        var F = free(s.k), Cc = cons(s.k);
        if (s.ghost > 0) dots(F, 1, s.ghost, 3.2);            // the free cat, dimmed behind the constrained round
        line(s.lp);
        if (s.af > 0) { tails(F, s.tf, s.af); dots(F, s.tf, 0.9 * s.af, 3.6); }
        if (s.trails > 0) {
          g.lineWidth = 1.4; g.globalAlpha = 0.32 * s.trails; g.strokeStyle = col(0.5); g.beginPath();
          for (var j = 0; j < Cc.length; j += 6) { var p = Cc[j]; g.moveTo(p[0][0], p[0][1]); for (var q = 1; q < p.length; q++) g.lineTo(p[q][0], p[q][1]); }
          g.stroke();
          g.globalAlpha = 0.8 * s.trails; g.fillStyle = col(0); g.beginPath();
          for (j = 0; j < Cc.length; j += 6) { g.moveTo(Cc[j][0][0] + 3.4, Cc[j][0][1]); g.arc(Cc[j][0][0], Cc[j][0][1], 3.4, 0, 6.2832); }
          g.fill(); g.globalAlpha = 1;
        }
        if (s.ac > 0) { tails(Cc, s.tc, s.ac); dots(Cc, s.tc, 0.95 * s.ac, 3.8); }
        edge();
      }

      /* the loop (ms): free: fade-in, wait, travel, hold | line draws, cat dims | constrained: fade-in, wait, travel, hold | fade-out */
      var PH = [600, 400, 3000, 1300, 900, 500, 300, 3000, 2000, 900], T = [0];
      PH.forEach(function (d) { T.push(T[T.length - 1] + d); });
      var CYC = T[T.length - 1];
      function stateAt(k, e) {
        var s = { k: k, tf: 0, af: 0, ghost: 0, lp: 0, tc: 0, ac: 0, trails: 0 };
        function ph(i) { return K.clamp((e - T[i]) / PH[i], 0, 1); }
        if (e < T[4]) { // free round
          s.af = ph(0); s.tf = DL.ease(ph(2));
        } else if (e < T[9]) { // line + constrained round
          var d = DL.ease(ph(4));
          s.af = 1 - d; s.tf = 1; s.ghost = 0.2 * d; s.lp = d;
          s.ac = ph(5); s.tc = DL.ease(ph(7));
        } else { // fade everything out
          s.ghost = 0.2; s.lp = 1; s.ac = 1; s.tc = 1; s.fade = 1 - ph(9);
        }
        return s;
      }
      var raf = 0, t0 = null, k = 0, last = null;
      function frame(ts) {
        raf = 0;
        if (!active()) { stop(); return; }
        if (t0 === null) t0 = ts - PH[0] - PH[1] * 0.5; // start already visible
        var e = ts - t0;
        if (e >= CYC) { k++; t0 = ts; e = 0; }
        last = stateAt(k, e);
        cv.style.opacity = last.fade === undefined ? 1 : last.fade; // final fade-out: cheap CSS opacity
        draw(last);
        raf = requestAnimationFrame(frame);
      }
      function sec() { return st.root.closest('.slide'); }
      function active() { var s = sec(); return !s || s.classList.contains('active'); }
      var REST = { k: 0, tf: 1, af: 0, ghost: 0.2, lp: 1, tc: 1, ac: 1, trails: 1 };
      function rest() { draw(REST); }
      function start() { if (raf || K.reduced()) return; t0 = null; k = 0; raf = requestAnimationFrame(frame); }
      function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; cv.style.opacity = 1; rest(); }
      readColours();
      DL.onTheme(function () { readColours(); if (!raf || !last) rest(); else draw(last); });
      var mo = null;
      setTimeout(function () {
        var s = sec(); if (!s || !window.MutationObserver) return;
        mo = new MutationObserver(function () { if (active()) start(); else stop(); });
        mo.observe(s, { attributes: true, attributeFilter: ['class'] });
        if (active()) start();
      }, 0);
      rest();
      return {
        update: function () { /* ambient: no steps */ },
        destroy: function () { if (raf) cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
