/* anim-s26-loss: the flow matching loss as a picture, in the 1D (t, x) view of slides 24-25.
 * One random pair (x0, x1) (pair #21 of slide 24, seed 'p72'), its point x_t at t = 0.45, the target arrow x1 - x0 (green),
 * the network's arrow v_theta (orange, dashed; its starting slope -1.6 is an arbitrary untrained guess) and the gap between
 * the tips (red, = (v_theta - (x1 - x0)) * dt: exactly what the loss squares, in 1D).
 * Step 1: the other lines through the same point appear (faint) and the dashed arrow turns onto their average,
 *         the exact v(x_t, t) = FM.vel1 (minimiser of the expected squared gap): the gap shrinks but not to zero.
 * Steps: 0 one pair, prediction, target, gap · 1 training: the prediction turns onto the average */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1400, H = 400;
  K.register('s26-loss', {
    steps: 2,
    size: [W, H],
    captions: [
      'The loss squares the <span style="color:var(--neg)"><b>gap</b></span> between the two arrows',
      'Over all pairs, the gap is smallest at the <b>average</b> arrow'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix1.two;
      var T0 = 360, T1 = 1040, YT = 14, YB = 318, XR = 1.75, TS = 0.45, LF = 0.4, V0 = -1.6;
      var TX = function (t) { return T0 + t * (T1 - T0); };
      var XY = function (x) { return (YT + YB) / 2 - x / XR * (YB - YT) / 2; };
      var x0s = FM.sampleNoise1(60, 'p72n'), x1s = FM.sampleData1(mix, 60, 'p72d'), I = 21;
      var A = x0s[I], B = x1s[I], V = B - A, XS = A + TS * V, VS = FM.vel1(mix, XS, TS);
      var others = [];
      for (var i = 0; i < 60; i++) if (i !== I && Math.abs(x0s[i] + TS * (x1s[i] - x0s[i]) - XS) < 0.13) others.push([x0s[i], x1s[i]]);
      R.setAttribute('data-check', 'xt=' + XS.toFixed(3) + ' target=' + V.toFixed(3) + ' vstar=' + VS.toFixed(3) + ' others=' + others.length);
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);
      K.label(R, TX(0), YB + 30, 't = 0', 'an-small an-mono an-muted', 'c');
      K.label(R, TX(1), YB + 30, 't = 1', 'an-small an-mono an-muted', 'c');
      K.label(R, TX(0) - 22, XY(A), 'x<sub>0</sub>', 'an-b c-noise', 'r');
      K.label(R, TX(1), XY(B) - 16, 'x<sub>1</sub>', 'an-b c-data', 'b');
      K.label(R, TX(TS) - 6, XY(XS) + 40, 'x<sub>t</sub>', 'an-b c-xt', 'c');
      var lGap = K.label(R, 0, 0, 'gap', 'an-b', 'l'); lGap.inner.style.color = 'var(--neg)';
      var lV = K.label(R, 0, 0, 'x<sub>1</sub> − x<sub>0</sub>', 'an-b c-v', 'r');
      var lP = K.label(R, 0, 0, 'v<sub>θ</sub>', 'an-b c-mod', 'r');
      var col = {};
      function colors() { ['--c-noise', '--c-data', '--c-xt', '--c-v', '--c-mod', '--neg', '--line', '--fg'].forEach(function (v) { col[v] = DL.css(v); }); }
      colors();
      function line(x1, y1, x2, y2, c, w, a, dash) { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = a; g.setLineDash(dash || []); g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      function dot(x, y, r, c, a) { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.globalAlpha = 1; }
      function arrow(X0, Y0, X1, Y1, c, w, hd, a, dash) {
        var L = Math.hypot(X1 - X0, Y1 - Y0); if (L < 1 || a <= 0.01) return;
        var ux = (X1 - X0) / L, uy = (Y1 - Y0) / L;
        line(X0, Y0, X1 - ux * hd * 0.7, Y1 - uy * hd * 0.7, c, w, a, dash);
        g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(X1, Y1); g.lineTo(X1 - ux * hd - uy * hd * 0.45, Y1 - uy * hd + ux * hd * 0.45);
        g.lineTo(X1 - ux * hd + uy * hd * 0.45, Y1 - uy * hd - ux * hd * 0.45); g.closePath(); g.fill(); g.globalAlpha = 1;
      }
      var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, seg = function (p, a, b) { return c01((p - a) / (b - a)); }, E = DL.ease;
      var p = 0;
      function draw() {
        g.clearRect(0, 0, W, H);
        line(TX(0), YT, TX(0), YB, col['--line'], 2, 1); line(TX(1), YT, TX(1), YB, col['--line'], 2, 1);
        var fo = E(seg(p, 0, 0.3)), rot = E(seg(p, 0.3, 1));
        var PX = TX(TS), PY = XY(XS), tipX = TX(TS + LF);
        // the other pairs through the same point (step 1), faint
        others.forEach(function (q) {
          line(TX(0), XY(q[0]), TX(1), XY(q[1]), col['--c-xt'], 1.6, 0.22 * fo);
          dot(TX(0), XY(q[0]), 5, col['--c-noise'], 0.5 * fo); dot(TX(1), XY(q[1]), 5, col['--c-data'], 0.5 * fo);
          arrow(PX, PY, tipX, XY(XS + (q[1] - q[0]) * LF), col['--c-v'], 2.2, 12, 0.32 * fo);
        });
        // the pair, its line, its point
        line(TX(0), XY(A), TX(1), XY(B), col['--c-xt'], 2.6, 0.9);
        dot(TX(0), XY(A), 8, col['--c-noise'], 1); dot(TX(1), XY(B), 8, col['--c-data'], 1);
        // target and prediction, gap between tips
        var vp = V0 + (VS - V0) * rot, yT = XY(XS + V * LF), yP = XY(XS + vp * LF);
        arrow(PX, PY, tipX, yT, col['--c-v'], 5, 20, 1);
        arrow(PX, PY, tipX, yP, col['--c-mod'], 4.5, 20, 1, [14, 9]);
        line(tipX + 14, yT, tipX + 14, yP, col['--neg'], 5, 0.95);
        line(tipX + 6, yT, tipX + 22, yT, col['--neg'], 3, 0.95); line(tipX + 6, yP, tipX + 22, yP, col['--neg'], 3, 0.95);
        dot(PX, PY, 8, col['--c-xt'], 1);
        K.pos(lGap, tipX + 30, (yT + yP) / 2); K.pos(lV, tipX - 30, yT - 34); K.pos(lP, tipX - 14, yP + 30);
      }
      var tw = null, cur = -1;
      DL.onTheme(function () { colors(); draw(); });
      return {
        update: function (s) {
          if (tw) { tw.stop(); tw = null; }
          if (s === 1 && cur === 0) tw = DL.tween(2600, function (u) { p = u; draw(); });
          else { p = s; draw(); }
          cur = s;
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
