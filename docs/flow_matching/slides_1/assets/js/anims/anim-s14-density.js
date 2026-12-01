/* anim-s14-density: the probability path p_t in 1D, time on the horizontal axis (t = 0 noise left, t = 1 data right).
 * Exact: FM.dens1(FM.mix1.two, x, t) is the closed-form density of x_t = (1 - t) x0 + t x1 (Gaussian mixture).
 * Ridges are drawn on a COMMON scale (areas are comparable). The heat map is p_t(x) normalised per column (per t).
 * Steps: 0 p0 (blue) and p1 (gold) at the two edges · 1 a teal ridge p_t sweeps 0 -> 0.5 and rests
 *        · 2 heat map of p_t(x) fills the (t, x) plane (left-to-right wipe) · 3 replay t = 0 -> 1, leaving snapshots at 0.25, 0.5, 0.75 */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1400, H = 570;
  K.register('s14-density', {
    steps: 4,
    size: [W, H],
    captions: [
      'Noise at <span class="c-noise">t = 0</span>, data at <span class="c-data">t = 1</span>',
      'At every time in between, the points have a density <span class="c-xt">p<sub>t</sub></span>',
      'All the slices together: the <b>probability path</b>',
      'Noise deforms <b>continuously</b> into data'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix1.two;
      var T0 = 240, T1 = 1100, YT = 46, YB = 476, XR = 2.8;      // plot box (design px) and x range
      var S = 150;                                                 // px per unit of density (common to every ridge)
      var TX = function (t) { return T0 + t * (T1 - T0); };
      var XY = function (x) { return YB - (x + XR) / (2 * XR) * (YB - YT); };
      // canvas covering the whole stage (dpr 2)
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);
      // labels
      var lp0 = K.label(R, TX(0) + 6, YT - 20, 'p<sub>0</sub> <span style="font-size:24px">noise</span>', 'an-b c-noise', 'l');
      var lp1 = K.label(R, TX(1) + 6, YT - 20, 'p<sub>1</sub> <span style="font-size:24px">data</span>', 'an-b c-data', 'l');
      var lpt = K.label(R, TX(0.5), YT - 20, 'p<sub>t</sub>', 'an-b c-xt', 'l');
      var lt0 = K.label(R, TX(0), YB + 30, 't = 0', 'an-small an-mono an-muted', 'c');
      var lt1 = K.label(R, TX(1), YB + 30, 't = 1', 'an-small an-mono an-muted', 'c');
      var ltr = K.label(R, TX(0.5), YB + 30, 't = 0.50', 'an-small an-mono an-b c-xt', 'c');
      K.label(R, T1 + 290, YB + 2, 't', 'an-mono an-muted', 'c');
      K.label(R, T0 - 60, YT + 4, 'x', 'an-mono an-muted', 'c');
      // heat map, precomputed offscreen at 2x
      var HW = (T1 - T0) * 2, HH = (YB - YT) * 2, heat = document.createElement('canvas');
      heat.width = HW; heat.height = HH;
      var cols = [];                                                // per-column normalised densities
      (function () {
        for (var i = 0; i < HW; i++) {
          var t = (i + 0.5) / HW, col = new Float32Array(HH), mx = 0;
          for (var j = 0; j < HH; j++) { var x = XR - (j + 0.5) / HH * 2 * XR, p = FM.dens1(mix, x, t); col[j] = p; if (p > mx) mx = p; }
          for (j = 0; j < HH; j++) col[j] /= mx;
          cols.push(col);
        }
      })();
      function rgb(c) { var k = document.createElement('canvas'); k.width = k.height = 1; var q = k.getContext('2d'); q.fillStyle = c; q.fillRect(0, 0, 1, 1); var d = q.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      function paintHeat() {
        var c = rgb(DL.css('--c-xt')), q = heat.getContext('2d'), id = q.createImageData(HW, HH), d = id.data;
        for (var i = 0; i < HW; i++) for (var j = 0; j < HH; j++) {
          var k = 4 * (j * HW + i), v = cols[i][j];
          d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = Math.round(255 * 0.62 * Math.pow(v, 0.85));
        }
        q.putImageData(id, 0, 0);
      }
      // a density ridge standing on the vertical line at time t, bulging to the right
      function ridge(t, color, fillA, lw, alpha) {
        var x0 = TX(t);
        g.globalAlpha = alpha === undefined ? 1 : alpha;
        g.beginPath(); g.moveTo(x0, XY(-XR));
        for (var y = -XR; y <= XR + 1e-9; y += 0.01) g.lineTo(x0 + S * FM.dens1(mix, y, t), XY(y));
        g.lineTo(x0, XY(XR)); g.closePath();
        g.fillStyle = color; g.globalAlpha = (alpha === undefined ? 1 : alpha) * fillA; g.fill();
        g.globalAlpha = alpha === undefined ? 1 : alpha;
        g.beginPath();
        for (y = -XR; y <= XR + 1e-9; y += 0.01) { var px = x0 + S * FM.dens1(mix, y, t); if (y === -XR) g.moveTo(px, XY(y)); else g.lineTo(px, XY(y)); }
        g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
        g.beginPath(); g.moveTo(x0, XY(-XR)); g.lineTo(x0, XY(XR)); g.lineWidth = 2; g.stroke();
        g.globalAlpha = 1;
      }
      var S0 = { rt: 0.5, ron: false, heat: 0, snaps: 0, sweep: false };
      var cur = -1, anim = null;
      function draw() {
        var cn = DL.css('--c-noise'), cd = DL.css('--c-data'), ct = DL.css('--c-xt'), ln = DL.css('--line'), mu = DL.css('--muted');
        g.clearRect(0, 0, W, H);
        // heat map (wipe from the left)
        if (S0.heat > 0) {
          var wx = (T1 - T0) * S0.heat;
          g.save(); g.beginPath(); g.rect(T0, YT, wx, YB - YT); g.clip();
          g.imageSmoothingEnabled = true; g.drawImage(heat, T0, YT, T1 - T0, YB - YT); g.restore();
        }
        // axes: time arrow at the bottom, x arrow on the left, light guides at t = 0 and t = 1
        g.strokeStyle = mu; g.fillStyle = mu; g.lineWidth = 2;
        g.beginPath(); g.moveTo(T0 - 30, YB + 2); g.lineTo(T1 + 270, YB + 2); g.stroke();
        g.beginPath(); g.moveTo(T1 + 278, YB + 2); g.lineTo(T1 + 264, YB - 5); g.lineTo(T1 + 264, YB + 9); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(T0 - 30, YB + 2); g.lineTo(T0 - 30, YT + 10); g.stroke();
        g.beginPath(); g.moveTo(T0 - 30, YT + 2); g.lineTo(T0 - 37, YT + 16); g.lineTo(T0 - 23, YT + 16); g.closePath(); g.fill();
        [0, 0.25, 0.5, 0.75, 1].forEach(function (t) { g.beginPath(); g.moveTo(TX(t), YB + 2); g.lineTo(TX(t), YB + 12); g.stroke(); });
        g.strokeStyle = ln; g.lineWidth = 1.5; g.setLineDash([6, 6]);
        g.beginPath(); g.moveTo(TX(1), YT); g.lineTo(TX(1), YB); g.stroke(); g.setLineDash([]);
        // snapshots left by the replay
        [0.25, 0.5, 0.75].forEach(function (t, i) { if (S0.snaps > i) ridge(t, ct, 0.28, 3); });
        // the two ends
        ridge(0, cn, 0.32, 3.5);
        ridge(1, cd, 0.36, 3.5);
        // the moving ridge
        if (S0.ron) ridge(S0.rt, ct, 0.42, 4);
        K.pos(lpt, TX(S0.rt) + 6, null); K.vis(lpt, S0.ron);
        K.pos(ltr, TX(S0.rt), null); ltr.inner.textContent = 't = ' + S0.rt.toFixed(2); K.vis(ltr, S0.ron);
        K.vis(lt0, !(S0.ron && S0.rt < 0.1)); K.vis(lt1, !(S0.ron && S0.rt > 0.9));
      }
      function rest(s) {
        S0.rt = s === 3 ? 1 : 0.5; S0.ron = s === 1 || s === 2; S0.heat = s >= 2 ? 1 : 0; S0.snaps = s >= 3 ? 3 : 0;
      }
      DL.onTheme(function () { paintHeat(); draw(); });
      paintHeat();
      [lp0, lp1, lpt].forEach(function (l) { l.inner.style.fontSize = '34px'; });
      // labels must not lag behind the canvas
      [lpt, ltr].forEach(function (l) { l.style.transition = 'none'; });
      return {
        update: function (s) {
          if (s === cur) return;
          if (anim) { anim.stop(); anim = null; }
          var fwd = s === cur + 1 && cur >= 0; cur = s;
          rest(s);
          if (fwd && s === 1) {
            S0.ron = true;
            anim = DL.tween(2600, function (p) { S0.rt = 0.5 * DL.ease(p); draw(); });
          } else if (fwd && s === 2) {
            anim = DL.tween(1500, function (p) { S0.heat = DL.ease(p); draw(); });
          } else if (fwd && s === 3) {
            S0.ron = true; S0.snaps = 0;
            anim = DL.tween(3800, function (p) {
              var t = p < 0.06 ? 0 : Math.min(1, (p - 0.06) / 0.94);
              t = t * t * (3 - 2 * t) * 0.6 + t * 0.4;             // gentle ease, mostly uniform speed
              S0.rt = t; S0.snaps = t >= 0.75 ? 3 : t >= 0.5 ? 2 : t >= 0.25 ? 1 : 0;
              if (p >= 1) { S0.ron = false; S0.rt = 1; }
              draw();
            });
          } else draw();
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
