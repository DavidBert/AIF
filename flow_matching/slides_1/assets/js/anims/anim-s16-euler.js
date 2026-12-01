/* anim-s16-euler: following the field with Euler steps (2D cat toy, zoomed on the upper half, everything exact).
 * Exact path: RK4 (300 steps, t = 0 -> 0.999) of the exact field FM.vel(FM.mix.cat). Euler: FM.euler with N steps, t = 0 -> 1.
 * Three noise points whose exact paths bend (they head for the ears). Panel: N, and the mean end-point error per N (bars).
 * Steps: 0 exact paths · 1 N = 1 · 2 N = 2 · 3 N = 4 · 4 N = 16 (each polyline is drawn segment by segment) */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 660, NS = [1, 2, 4, 16];
  K.register('s16-euler', {
    steps: 5,
    size: [W, H],
    captions: [
      'The exact paths bend: the field changes along the way',
      'N = 1: one big step with the first arrow, lands on the average',
      'N = 2: closer',
      'N = 4: closer still',
      'N = 16: on top of the exact path'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix.cat, f = function (x, y, t) { return FM.vel(mix, x, y, t); };
      var PX = 20, PY = 4, PW = 960, PH = 600, RX = [-2.72, 2.72], RY = [-0.9, 2.5];
      var P = DL.plot(R, PX, PY, PW, PH, [RX[0], RX[1], RY[0], RY[1]]), g = P.g;
      var data = FM.sampleData(mix, 500, 's16-data');
      var starts = [[-2.0, 1.4], [0.2, 2.2], [2.1, 1.0]];
      var exact = starts.map(function (p) { return FM.rk4(f, p, 300, 0, 0.999); });
      var eul = NS.map(function (n) { return starts.map(function (p) { return FM.euler(f, p, n); }); });
      var err = NS.map(function (n, k) {
        var s = 0; starts.forEach(function (p, i) { var a = eul[k][i][n], b = exact[i][exact[i].length - 1]; s += Math.hypot(a[0] - b[0], a[1] - b[1]); });
        return s / starts.length;
      });
      // right panel
      var BX = 1050;
      var nl = K.label(R, BX, 56, 'N = 1', 'an-mono an-b c-v', 'l'); nl.inner.style.fontSize = '56px';
      var nsub = K.label(R, BX, 112, 'Euler steps', 'an-small an-muted', 'l');
      var etl = K.label(R, BX, 186, 'end-point error', 'an-small an-muted', 'l');
      var BB = 410, BH = 190, bars = NS.map(function (n, k) {
        var x = BX + k * 82, b = K.box(R, x, BB, 56, 0, '');
        b.style.background = 'var(--fg)'; b.style.borderRadius = '6px 6px 0 0'; b.style.transitionDuration = '.7s';
        var l = K.label(R, x + 28, BB + 24, String(n), 'an-mono an-small', 'c');
        return { b: b, l: l, h: Math.max(4, BH * err[k] / err[0]) };
      });
      var base = K.box(R, BX - 10, BB, 4 * 82 - 26 + 20, 2, ''); base.style.background = 'var(--muted)';
      var nlab = K.label(R, BX + 4 * 82 - 26 + 18, BB + 24, 'N', 'an-mono an-small an-muted', 'l');
      var C = {};
      function colours() { ['--c-noise', '--c-data', '--c-xt', '--c-v', '--line', '--fg', '--muted', '--surface'].forEach(function (v) { C[v] = DL.css(v); }); }
      function arrowHead(X0, Y0, X1, Y1, col, hd) {
        var L = Math.hypot(X1 - X0, Y1 - Y0); if (L < 2) return; var ux = (X1 - X0) / L, uy = (Y1 - Y0) / L;
        g.fillStyle = col; g.beginPath(); g.moveTo(X1, Y1); g.lineTo(X1 - ux * hd - uy * hd * 0.5, Y1 - uy * hd + ux * hd * 0.5);
        g.lineTo(X1 - ux * hd + uy * hd * 0.5, Y1 - uy * hd - ux * hd * 0.5); g.closePath(); g.fill();
      }
      function dot(x, y, r, fillc, ring) {
        g.beginPath(); g.arc(P.X(x), P.Y(y), r + (ring ? 3 : 0), 0, 6.2832); g.fillStyle = C['--surface']; g.fill();
        g.beginPath(); g.arc(P.X(x), P.Y(y), r, 0, 6.2832); g.fillStyle = fillc; g.fill();
      }
      var S = { k: -1, prog: 1 };      // k: index in NS (-1 = none); prog: fraction of the polyline drawn (0..1)
      function draw() {
        P.clear();
        g.strokeStyle = C['--line']; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(1, 1, PW - 2, PH - 2, 16); else g.rect(1, 1, PW - 2, PH - 2); g.stroke();
        P.dots(data, C['--c-data'], 2.6, 0.28);
        exact.forEach(function (p) { P.line(p, C['--c-xt'], 4, 0.9); });
        if (S.k >= 0) {
          var n = NS[S.k], segs = n * S.prog;
          eul[S.k].forEach(function (path, i) {
            var full = Math.floor(segs), fr = segs - full, pts = path.slice(0, full + 1);
            if (full < n && fr > 0) { var a = path[full], b = path[full + 1]; pts.push([a[0] + fr * (b[0] - a[0]), a[1] + fr * (b[1] - a[1])]); }
            g.lineCap = 'round'; g.lineJoin = 'round';
            P.line(pts, C['--c-v'], n >= 16 ? 3 : 5, 1);
            // arrow heads on the segments already drawn (only when long enough to read)
            for (var j = 0; j < pts.length - 1; j++) {
              var X0 = P.X(pts[j][0]), Y0 = P.Y(pts[j][1]), X1 = P.X(pts[j + 1][0]), Y1 = P.Y(pts[j + 1][1]);
              if (Math.hypot(X1 - X0, Y1 - Y0) > 40) arrowHead(X0, Y0, X1, Y1, C['--c-v'], 18);
            }
            for (j = 1; j <= full; j++) dot(path[j][0], path[j][1], n >= 16 ? 3.5 : 6, C['--c-v'], true);
            if (S.prog >= 1) {            // gap between the Euler end point and the exact end point
              var e = path[n], x = exact[i][exact[i].length - 1];
              P.line([e, x], C['--fg'], 2.5, 0.75, [7, 6]);
            }
          });
        }
        exact.forEach(function (p, i) { dot(p[0][0], p[0][1], 10, C['--c-noise'], true); var z = p[p.length - 1]; dot(z[0], z[1], 10, C['--c-data'], true); });
      }
      function panel(s) {
        var k = s - 1;
        K.vis(nl, k >= 0); K.vis(nsub, k >= 0); K.vis(etl, k >= 0); K.vis(base, k >= 0); K.vis(nlab, k >= 0);
        if (k >= 0) nl.inner.textContent = 'N = ' + NS[k];
        bars.forEach(function (o, j) {
          var on = j <= k; o.b.style.height = (on ? o.h : 0) + 'px'; o.b.style.top = (BB - (on ? o.h : 0)) + 'px';
          o.b.style.opacity = on ? (j === k ? 0.85 : 0.3) : 0; K.vis(o.l, k >= 0); o.l.inner.style.fontWeight = j === k ? 700 : 400;
        });
      }
      colours();
      DL.onTheme(function () { colours(); draw(); });
      var cur = -1, anim = null;
      return {
        update: function (s) {
          if (s === cur) return;
          if (anim) { anim.stop(); anim = null; }
          var fwd = s === cur + 1 && cur >= 0; cur = s;
          S.k = s - 1; S.prog = 1; panel(s);
          if (fwd && s >= 1) {
            var n = NS[s - 1], dur = n === 1 ? 1100 : n === 2 ? 1400 : n === 4 ? 1700 : 2200;
            anim = DL.tween(dur, function (p) { S.prog = p; draw(); });
          } else draw();
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
