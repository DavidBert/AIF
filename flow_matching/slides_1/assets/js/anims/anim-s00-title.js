/* anim-s00-title: ambient loop for the title slide (data-autoplay, no click).
 * 320 noise points (blue) follow the EXACT flow of the cat toy (FM.traj on FM.mix.cat), turning teal then gold,
 * land on the cat outline, hold, fade, and start again with fresh noise (seeds cycle over 4 sets, cached).
 * The loop runs only while the slide is .active (MutationObserver on the section). Reduced motion or inactive:
 * rest state = the landed cat with 36 faint trajectories. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 640, H = 640, RG = 2.1, NPTS = 320;
  K.register('s00-title', {
    steps: 1,
    size: [W, H],
    build: function (st) {
      var R = st.root, mix = FM.mix.cat, S = 640, OX = 0, OY = 19; // cat (y from -1.2 to 1.5) centred
      function SX(x) { return OX + (x + RG) / (2 * RG) * S; }
      function SY(y) { return OY + (RG - y) / (2 * RG) * S; }
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);

      /* trajectories, cached per seed */
      var cache = {};
      function set(k) {
        k = k % 4;
        if (!cache[k]) cache[k] = FM.sampleNoise(NPTS, 'title-' + k).map(function (p) {
          return FM.traj(mix, p, 48).map(function (q) { return [SX(q[0]), SY(q[1])]; });
        });
        return cache[k];
      }
      var NP = 48;
      function posAt(path, t) {
        var u = t * NP, i = Math.min(NP - 1, Math.floor(u)), f = u - i, a = path[i], b = path[i + 1];
        return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
      }

      /* colours: blue -> teal -> gold, mixed in RGB from the CSS variables */
      var TAB = [], CN, CD;
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      function mixc(a, b, u) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * u); }); }
      function readColours() {
        CN = rgb('--c-noise'); var CT = rgb('--c-xt'); CD = rgb('--c-data'); TAB = [];
        for (var i = 0; i < 64; i++) {
          var t = i / 63, c = t < 0.45 ? mixc(CN, CT, DL.ease(t / 0.45)) : t < 0.8 ? CT : mixc(CT, CD, DL.ease((t - 0.8) / 0.2));
          TAB.push('rgb(' + c.join(',') + ')');
        }
      }
      function col(t) { return TAB[Math.round(K.clamp(t, 0, 1) * 63)]; }

      /* one frame: set k at time t, opacity a; trails = alpha of the 36 rest trajectories */
      function draw(k, t, a, trails) {
        g.clearRect(0, 0, W, H);
        var P = set(k);
        if (trails > 0) {
          g.lineWidth = 1.4; g.globalAlpha = 0.35 * trails; g.strokeStyle = col(0.5); g.beginPath();
          for (var j = 0; j < P.length; j += 9) { var p = P[j]; g.moveTo(p[0][0], p[0][1]); for (var s = 1; s <= NP; s++) g.lineTo(p[s][0], p[s][1]); }
          g.stroke();
          g.globalAlpha = 0.8 * trails; g.fillStyle = col(0); g.beginPath();
          for (j = 0; j < P.length; j += 9) { g.moveTo(P[j][0][0] + 3.4, P[j][0][1]); g.arc(P[j][0][0], P[j][0][1], 3.4, 0, 6.2832); }
          g.fill();
        }
        if (t > 0.01 && t < 0.995) { // comet tails
          var t0 = Math.max(0, t - 0.14);
          g.strokeStyle = col(Math.max(0, t - 0.07)); g.lineWidth = 1.5; g.globalAlpha = 0.3 * a; g.lineCap = 'round'; g.beginPath();
          for (var i = 0; i < P.length; i++) {
            var q0 = posAt(P[i], t0); g.moveTo(q0[0], q0[1]);
            for (var s2 = Math.ceil(t0 * NP); s2 < t * NP; s2++) g.lineTo(P[i][s2][0], P[i][s2][1]);
            var q1 = posAt(P[i], t); g.lineTo(q1[0], q1[1]);
          }
          g.stroke();
        }
        g.globalAlpha = 0.9 * a; g.fillStyle = col(t); g.beginPath();
        for (var m = 0; m < P.length; m++) {
          var q = posAt(P[m], t);
          if (q[0] < 4 || q[0] > W - 4 || q[1] < 4 || q[1] > H - 4) continue;
          g.moveTo(q[0] + 3.6, q[1]); g.arc(q[0], q[1], 3.6, 0, 6.2832);
        }
        g.fill(); g.globalAlpha = 1;
        // soft round edge: points far out in the noise tail fade instead of being cut by the canvas border
        g.globalCompositeOperation = 'destination-in';
        var rg = g.createRadialGradient(W / 2, H / 2, W * 0.42, W / 2, H / 2, W * 0.5);
        rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'source-over';
      }

      /* the loop: fade in (0.7 s) · wait (0.5) · travel (3.2) · hold (1.8) · fade out (0.8) */
      var PH = [700, 500, 3200, 1800, 800], CYC = PH.reduce(function (a, b) { return a + b; }, 0);
      var raf = 0, t0 = null, k = 0, last = null;
      function frame(ts) {
        raf = 0;
        if (!active()) { stop(); return; }
        if (t0 === null) t0 = ts - PH[0] - PH[1] * 0.5; // start already visible
        var e = ts - t0;
        if (e >= CYC) { k++; t0 = ts; e = 0; }
        var a = 1, t = 0;
        if (e < PH[0]) a = e / PH[0];
        else if (e < PH[0] + PH[1]) t = 0;
        else if (e < PH[0] + PH[1] + PH[2]) t = DL.ease((e - PH[0] - PH[1]) / PH[2]);
        else if (e < CYC - PH[4]) t = 1;
        else { t = 1; a = 1 - (e - (CYC - PH[4])) / PH[4]; }
        last = [k, t, a]; draw(k, t, a, 0);
        raf = requestAnimationFrame(frame);
      }
      function sec() { return st.root.closest('.slide'); }
      function active() { var s = sec(); return !s || s.classList.contains('active'); }
      function rest() { draw(0, 1, 1, 1); }
      function start() { if (raf || K.reduced()) return; t0 = null; raf = requestAnimationFrame(frame); }
      function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; rest(); }
      readColours();
      DL.onTheme(function () { readColours(); if (!raf) rest(); else if (last) draw(last[0], last[1], last[2], 0); });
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
