/* anim-s2a-sampling: sampling = Euler integration of the learned field, forward from t = 0 (noise) to t = 1 (data).
 * Left: the 2D cat toy, EXACT field FM.vel(FM.mix.cat, ...), 300 noise points (seeded; points with |coord| >= 2.3 dropped so
 * that every path stays inside the frame), N Euler steps; 14 of them keep their trail with a dot at every step.
 * With N = 1 every point lands exactly on the data mean (v(x, 0) = E[x1] - x).
 * Right: REAL SiT-XL/2 outputs with the same N (assets/img/run/sit_N*.jpg, run 2026-11-20, class 281, same noise), cross-faded.
 * Adapted from ref/anims/anim-fm-field.js (opposite time convention there).
 * Steps: 0 N = 1 · 1 N = 2 · 2 N = 4 · 3 N = 8 · 4 N = 32 (each forward click replays the flight in N visible jumps; going back shows the rest state) */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 600, PS = 500, PX = 200, PY = 64, IS = 340, IX = 870, IY = PY + (PS - IS) / 2;
  var NS = [1, 2, 4, 8, 32], NTRAIL = 14, RNG = [-2.5, 2.5, -2.5, 2.5];
  K.register('s2a-sampling', {
    steps: 5,
    size: [W, H],
    build: function (st) {
      var R = st.root;
      var P = DL.plot(R, PX, PY, PS, PS, RNG);
      P.el.style.border = '2px solid var(--line)'; P.el.style.borderRadius = '14px';
      var cnt = K.label(R, W / 2, 26, '', 'an-b', 'c'); cnt.inner.style.fontSize = '44px';
      var lt = K.label(R, PX + PS / 2, PY + PS + 26, 'toy: 300 points, exact field', 'an-muted', 'c'); lt.inner.style.fontSize = '22px';
      var imgs = NS.map(function (n) {
        var im = K.h('img', { class: 'an-abs', src: 'assets/img/run/sit_N' + n + '.jpg', alt: 'SiT-XL/2 sample with ' + n + ' Euler steps' }, R);
        K.pos(im, IX, IY, IS, IS); im.style.borderRadius = '14px'; im.style.border = '5px dashed var(--c-data)';
        im.style.transition = 'opacity .9s'; return im;
      });
      var lr = K.label(R, IX + IS / 2, IY + IS + 44, 'run 2026-11-20 · SiT-XL/2 (flow matching)<br>class cat · Euler, same noise', 'an-mono an-muted', 'c');
      lr.inner.style.textAlign = 'center'; lr.inner.style.lineHeight = '1.35';
      lr.inner.style.fontSize = '20px';
      var ml = K.label(R, 0, 0, 'all 300 points land on the data mean', 'an-b c-data', 'l'); ml.inner.style.fontSize = '22px';
      var f = function (x, y, t) { return FM.vel(FM.mix.cat, x, y, t); };
      var pts = FM.sampleNoise(340, 's2a').filter(function (p) { return Math.abs(p[0]) < 2.3 && Math.abs(p[1]) < 2.3; }).slice(0, 300);
      var data = FM.sampleData(FM.mix.cat, 500, 's2a-bg');
      var paths = NS.map(function (n) { return pts.map(function (p) { return FM.euler(f, p, n); }); });
      var cur = -1, prog = 1, anim = null;
      function draw() {
        var s = Math.max(0, cur), n = NS[s], ps = paths[s];
        var cN = DL.css('--c-noise'), cD = DL.css('--c-data'), cX = DL.css('--c-xt');
        P.clear();
        P.dots(data, cD, 2, 0.16);
        // position along the Euler polyline: segment k, eased within the segment (visible jumps)
        var u = prog * n, k = Math.min(n - 1, Math.floor(u)), fr = DL.ease(K.clamp(u - k, 0, 1)), done = prog >= 1;
        function pos(path) { return done ? path[n] : FM.lerp(path[k], path[k + 1], fr); }
        for (var i = 0; i < NTRAIL; i++) {
          var path = ps[i], tr = path.slice(0, (done ? n : k) + 1).concat([pos(path)]);
          P.line(tr, cX, 2, 0.75);
          if (n <= 8) P.dots(path.slice(1, (done ? n : k) + 1), cX, 3.2, 0.9);
          P.dots([path[0]], cN, 4, 0.95);
        }
        P.dots(ps.map(pos), done ? cD : cX, 3.4, done ? 0.9 : 0.85);
        if (s === 0 && done) {          // N = 1: all 300 points are on the data mean
          var m = ps[0][1]; P.dots([m], cD, 9, 1);
          P.g.strokeStyle = cD; P.g.lineWidth = 2.5; P.g.beginPath(); P.g.arc(P.X(m[0]), P.Y(m[1]), 16, 0, 6.2832); P.g.stroke();
          P.g.setLineDash([5, 5]); P.g.beginPath(); P.g.moveTo(P.X(m[0]), 48); P.g.lineTo(P.X(m[0]), P.Y(m[1]) - 18); P.g.stroke(); P.g.setLineDash([]);
        }
        K.vis(ml, s === 0 && done);
      }
      var m0 = paths[0][0][1]; K.pos(ml, PX + PS / 2, PY + 30); ml.className = 'an-pin an-a-c';
      DL.onTheme(draw);
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var prev = cur; cur = s;
          var n = NS[s];
          cnt.inner.innerHTML = 'N = ' + n + (n === 1 ? ' step' : ' steps');
          imgs.forEach(function (im, i) { im.style.opacity = i === s ? 1 : 0; });
          if (prev !== -1 && s > prev) {
            prog = 0; draw();
            anim = DL.tween(n === 1 ? 1400 : 2400, function (p) { prog = p; draw(); });
          } else { prog = 1; draw(); }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
