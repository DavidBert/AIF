/* anim-s15-field: a velocity field moves every point (2D cat toy, everything exact).
 * Arrows: v(x, t) = FM.vel(FM.mix.cat, x, y, t) on a 17 x 17 grid, drawn with a COMPRESSED length
 * (length = Lmax * tanh(|v| / v0), direction exact) so the field stays readable when |v| is large (t -> 1, near the data).
 * Particles: 200 noise points integrated with RK4 (FM.traj), they land on the cat outline.
 * Steps: 0 one particle at t = 0 with its arrow · 1 the whole field at t = 0 (arrows grow)
 *        · 2 at t = 0 every arrow aims at the mean of the data: v(x, 0) = E[x1] - x exactly
 *          (faint extension lines from the arrow tips meet at the mixture mean, gold ring + label)
 *        · 3 time runs 0 -> 1: field changes with t, particles move, extension lines fade
 *          (rest: t = 1, field of t = 0.9 faint) */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 660;
  K.register('s15-field', {
    steps: 4,
    size: [W, H],
    captions: [
      'At position x and time t, an arrow: <span class="c-v">v(x, t)</span>',
      'One arrow everywhere: a <b>velocity field</b> (here at t = 0)',
      'At t = 0 a point knows nothing: aim at the <span class="c-data">average</span>',
      'Time runs: the field changes, every point follows its arrow'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix.cat, RG = 2.4;
      var PS = 600, PX = 150, PY = 4;
      var P = DL.plot(R, PX, PY, PS, PS, [-RG, RG, -RG, RG]), g = P.g;
      var NG = 17, step = 2 * RG / NG, LMAX = 0.82 * step * PS / (2 * RG), V0 = 2.4;
      var grid = []; for (var i = 0; i < NG; i++) for (var j = 0; j < NG; j++) grid.push([-RG + (i + 0.5) * step, -RG + (j + 0.5) * step]);
      var data = FM.sampleData(mix, 500, 's15-data');
      var pts = FM.sampleNoise(200, 's15-noise').filter(function (p) { return Math.abs(p[0]) < RG - 0.1 && Math.abs(p[1]) < RG - 0.1; });
      var paths = pts.map(function (p) { return FM.traj(mix, p, 80); });
      var ONE = [1.55, -1.45], onePath = FM.traj(mix, ONE, 80);
      // right panel: time readout and bar
      var BX = 900, BW = 380, BY = 150;
      var tl = K.label(R, BX, BY - 50, 't = 0.00', 'an-mono an-b', 'l'); tl.inner.style.fontSize = '44px'; tl.style.transition = 'none';
      var bar = K.box(R, BX, BY, BW, 14, ''); bar.style.background = 'var(--line)'; bar.style.borderRadius = '7px';
      var fill = K.box(bar, 0, 0, 0, 14, ''); fill.style.background = 'var(--c-xt)'; fill.style.borderRadius = '7px'; fill.style.transition = 'none';
      var knob = K.box(bar, -11, -11, 36, 36, ''); knob.style.borderRadius = '50%'; knob.style.background = 'var(--surface)'; knob.style.border = '4px solid var(--c-xt)'; knob.style.transition = 'none';
      K.label(R, BX, BY + 50, '0 <span style="font-size:22px">noise</span>', 'an-b c-noise', 'l');
      K.label(R, BX + BW, BY + 50, '1 <span style="font-size:22px">data</span>', 'an-b c-data', 'r');
      var vlab = K.label(R, 0, 0, 'v(x, t)', 'an-b c-v', 'l'); vlab.style.transition = 'none';
      // mean of the mixture (weighted average of the component means): v(x, 0) = MEAN - x for every x
      var MEAN = [0, 0], WS = 0;
      mix.m.forEach(function (c, i) { MEAN[0] += mix.w[i] * c[0]; MEAN[1] += mix.w[i] * c[1]; WS += mix.w[i]; });
      MEAN = [MEAN[0] / WS, MEAN[1] / WS];
      var extSet = grid.filter(function (p, k) { var i = Math.floor(k / NG), j = k % NG; return i % 2 === 0 && j % 2 === 0; });
      var mlab = K.label(R, PX + P.X(MEAN[0]), PY + P.Y(MEAN[1]) + 44, 'average of the data', 'an-b c-data s15-mlab', 'c');
      mlab.style.transition = 'none';
      function rgb(c) { var k = document.createElement('canvas'); k.width = k.height = 1; var q = k.getContext('2d'); q.fillStyle = c; q.fillRect(0, 0, 1, 1); var d = q.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      var C = {};
      function colours() { ['--c-noise', '--c-data', '--c-xt', '--c-v', '--line', '--fg'].forEach(function (v) { C[v] = DL.css(v); C[v + 'rgb'] = rgb(C[v]); }); }
      function mixc(a, b, u) { return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * u); }).join(',') + ')'; }
      function partCol(t) { return t < 0.2 ? mixc(C['--c-noisergb'], C['--c-xtrgb'], t / 0.2) : t < 0.85 ? C['--c-xt'] : mixc(C['--c-xtrgb'], C['--c-datargb'], (t - 0.85) / 0.15); }
      // arrow in pixel space: from (X0, Y0), length L px along unit (ux, uy)
      function arr(X0, Y0, ux, uy, L, col, w, hd) {
        if (L < 1) return;
        hd = Math.min(hd, L * 0.6);
        var X1 = X0 + ux * L, Y1 = Y0 + uy * L;
        g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1 - ux * hd * 0.8, Y1 - uy * hd * 0.8); g.stroke();
        g.beginPath(); g.moveTo(X1, Y1); g.lineTo(X1 - ux * hd - uy * hd * 0.55, Y1 - uy * hd + ux * hd * 0.55);
        g.lineTo(X1 - ux * hd + uy * hd * 0.55, Y1 - uy * hd - ux * hd * 0.55); g.closePath(); g.fill();
      }
      function vecArrow(x, y, t, lmax, col, w, hd, grow) {
        var v = FM.vel(mix, x, y, t), n = Math.hypot(v[0], v[1]); if (n < 1e-9) return null;
        var L = lmax * Math.tanh(n / V0) * grow, ux = v[0] / n, uy = -v[1] / n;
        arr(P.X(x), P.Y(y), ux, uy, L, col, w, hd);
        return [P.X(x) + ux * L, P.Y(y) + uy * L];
      }
      var S = { grow: 0, t: 0, pa: 0, one: true, ext: 0, extA: 0 };
      // faint lines from arrow tips to the mean (drawn progress S.ext in [0,1], opacity S.extA)
      function extLine(tip, w, a) {
        var MX = P.X(MEAN[0]), MY = P.Y(MEAN[1]);
        g.globalAlpha = a * S.extA; g.strokeStyle = C['--c-v']; g.lineWidth = w; g.setLineDash([5, 5]);
        g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(tip[0] + S.ext * (MX - tip[0]), tip[1] + S.ext * (MY - tip[1])); g.stroke();
        g.setLineDash([]); g.globalAlpha = 1;
      }
      function marker() {
        var MX = P.X(MEAN[0]), MY = P.Y(MEAN[1]), a = S.extA * Math.max(0, Math.min(1, (S.ext - 0.6) / 0.4));
        if (a <= 0) return;
        g.globalAlpha = a;
        g.fillStyle = C['--surface']; g.beginPath(); g.arc(MX, MY, 15, 0, 6.2832); g.fill();
        g.strokeStyle = C['--c-data']; g.lineWidth = 4; g.beginPath(); g.arc(MX, MY, 13, 0, 6.2832); g.stroke();
        g.fillStyle = C['--c-data']; g.beginPath(); g.arc(MX, MY, 4, 0, 6.2832); g.fill();
        g.globalAlpha = 1;
      }
      function posAt(path, t) { return FM.at(path, Math.min(1, t / 0.995)); }
      function draw() {
        P.clear();
        g.strokeStyle = C['--line']; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(1, 1, PS - 2, PS - 2, 16); else g.rect(1, 1, PS - 2, PS - 2); g.stroke();
        P.dots(data, C['--c-data'], 2.6, S.t >= 1 ? 0.18 : 0.3);
        var t = S.t, tf = Math.min(t, 0.9);
        if (S.grow > 0) {
          g.globalAlpha = t > 0.85 ? 1 - 0.6 * Math.min(1, (t - 0.85) / 0.15) : 1;
          grid.forEach(function (p) { vecArrow(p[0], p[1], tf, LMAX, C['--c-v'], 2.6, 9, S.grow); });
          g.globalAlpha = 1;
          if (S.extA > 0 && S.ext > 0) extSet.forEach(function (p) {
            var v = FM.vel(mix, p[0], p[1], 0), n = Math.hypot(v[0], v[1]); if (n < 1e-9) return;
            var L = LMAX * Math.tanh(n / V0) * S.grow;
            extLine([P.X(p[0]) + v[0] / n * L, P.Y(p[1]) - v[1] / n * L], 1.5, 0.5);
          });
        }
        if (S.pa > 0) {
          var col = partCol(t);
          P.dots(paths.map(function (p) { return posAt(p, t); }), col, 4, 0.9 * S.pa);
        }
        if (S.one) {
          var q = posAt(onePath, t), k = Math.max(1, Math.round(Math.min(1, t / 0.995) * 80));
          if (t > 0) P.line(onePath.slice(0, k + 1).concat([q]), C['--c-xt'], 3, 0.6);
          var tip = null;
          if (t < 0.97) { g.globalAlpha = t > 0.9 ? (0.97 - t) / 0.07 : 1; tip = vecArrow(q[0], q[1], tf, 3.6 * LMAX, C["--c-v"], 6, 20, 1); g.globalAlpha = 1; }
          if (tip && S.extA > 0 && S.ext > 0) extLine(tip, 2.4, 0.8);
          marker();
          g.fillStyle = C['--surface'] || DL.css('--surface'); g.beginPath(); g.arc(P.X(q[0]), P.Y(q[1]), 12, 0, 6.2832); g.fill();
          g.fillStyle = partCol(t); g.beginPath(); g.arc(P.X(q[0]), P.Y(q[1]), 9, 0, 6.2832); g.fill();
          if (tip && S.grow === 0) { K.pos(vlab, PX + tip[0] + 14, PY + tip[1] - 4); K.vis(vlab, true); } else K.vis(vlab, false);
        } else { K.vis(vlab, false); marker(); }
        var la = S.extA * Math.max(0, Math.min(1, (S.ext - 0.6) / 0.4));
        mlab.style.opacity = la; K.vis(mlab, la > 0);
        tl.inner.textContent = 't = ' + t.toFixed(2);
        fill.style.width = (t * BW) + 'px'; knob.style.left = (t * BW - 18) + 'px';
      }
      function rest(s) { S.grow = s >= 1 ? 1 : 0; S.t = s >= 3 ? 1 : 0; S.pa = s >= 3 ? 1 : 0; S.one = true; S.ext = s === 2 ? 1 : 0; S.extA = s === 2 ? 1 : 0; }
      colours();
      DL.onTheme(function () { colours(); C['--surface'] = DL.css('--surface'); draw(); });
      C['--surface'] = DL.css('--surface');
      var cur = -1, anim = null;
      return {
        update: function (s) {
          if (s === cur) return;
          if (anim) { anim.stop(); anim = null; }
          var fwd = s === cur + 1 && cur >= 0; cur = s;
          rest(s);
          if (fwd && s === 1) {
            anim = DL.tween(1000, function (p) { S.grow = DL.ease(p); draw(); });
          } else if (fwd && s === 2) {
            S.ext = 0;
            anim = DL.tween(1300, function (p) { S.ext = DL.ease(p); draw(); });
          } else if (fwd && s === 3) {
            S.t = 0; S.pa = 0; S.ext = 1; S.extA = 1;
            anim = DL.tween(5200, function (p) {
              var u = p * 5200;
              S.pa = Math.min(1, u / 500);
              S.extA = Math.max(0, 1 - u / 700); if (S.extA === 0) S.ext = 0;
              var r = Math.max(0, Math.min(1, (u - 700) / 4500));
              S.t = r * r * (3 - 2 * r) * 0.35 + r * 0.65;
              draw();
            });
          } else draw();
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
