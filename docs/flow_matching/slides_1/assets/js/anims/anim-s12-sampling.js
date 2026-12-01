/* anim-s12-sampling: generating = drawing a new point from the cloud.
 * Same design size and same right plot rectangle as anim-s11-cloud, so the data cloud does not move between slides.
 * Left: N(0, I) samples, FM.sampleNoise(400) (the same noise as slide 13). Right: FM.sampleData(FM.mix.cat, 500)
 * with the soft p_data shade of slide 11. Everything is the exact toy.
 * Steps: 0 both frames, data cloud · 1 noise points pop in, one by one then in bursts · 2 "a new point?" on the outline
 *        · 3 a big arrow from noise to data with "?" */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 650, PY = 22, PS = 560, RG = 2.4, LX = 60, RX = 788;
  K.register('s12-sampling', {
    steps: 4,
    size: [W, H],
    captions: [
      'Our <span class="c-data an-b">data</span> cloud, and a frame for <span class="c-noise an-b">noise</span>',
      'Noise: one line of code, as many points as we want',
      'Data: we want <b>new</b> points here. We only have examples',
      'Easy to sample noise. <b>Hard</b> to sample data.'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function SX(x0, x) { return x0 + (x + RG) / (2 * RG) * PS; }
      function SY(y) { return PY + (RG - y) / (2 * RG) * PS; }
      var noise = FM.sampleNoise(400), data = FM.sampleData(FM.mix.cat, 500), mix = FM.mix.cat;

      /* soft p_data shade (identical to slide 11) */
      var shade = K.h('canvas', { class: 'an-abs' }, R), SR = 200;
      shade.width = SR; shade.height = SR; K.pos(shade, RX, PY, PS, PS); shade.style.borderRadius = '16px';
      var s2 = 0.085 * 0.085, dens = new Float32Array(SR * SR), dmax = 0;
      for (var j = 0; j < SR; j++) for (var i = 0; i < SR; i++) {
        var x = -RG + (i + 0.5) / SR * 2 * RG, y = RG - (j + 0.5) / SR * 2 * RG, s = 0;
        for (var k = 0; k < mix.m.length; k++) { var dx = x - mix.m[k][0], dy = y - mix.m[k][1]; s += mix.w[k] * Math.exp(-(dx * dx + dy * dy) / (2 * s2)); }
        dens[j * SR + i] = s; if (s > dmax) dmax = s;
      }
      function paintShade() {
        var tmp = document.createElement('canvas').getContext('2d');
        tmp.fillStyle = DL.css('--c-data'); tmp.fillRect(0, 0, 1, 1);
        var c = tmp.getImageData(0, 0, 1, 1).data, sg = shade.getContext('2d'), id = sg.createImageData(SR, SR);
        for (var i = 0; i < SR * SR; i++) {
          var v = Math.pow(dens[i] / dmax, 0.55);
          id.data[4 * i] = c[0]; id.data[4 * i + 1] = c[1]; id.data[4 * i + 2] = c[2]; id.data[4 * i + 3] = Math.round(255 * 0.5 * v);
        }
        sg.putImageData(id, 0, 0);
      }

      /* canvas: both clouds */
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);

      /* frames and labels */
      [LX, RX].forEach(function (x0) { K.s('rect', { x: x0, y: PY, width: PS, height: PS, rx: 16, style: 'fill:none;stroke:var(--line);stroke-width:2' }, svg); });
      function pill(l, fs) { l.inner.style.cssText += ';font-size:' + fs + 'px;background:var(--surface);padding:2px 12px;border-radius:10px'; }
      var code = K.label(R, LX + 16, PY + 36, 'torch.randn(n, 2)', 'an-mono c-noise', 'l'); pill(code, 28);
      var pLab = K.label(R, SX(RX, 1.25), SY(1.9), 'p<sub style="font-style:normal">data</sub>', '', 'l');
      pLab.inner.style.cssText += ';font-size:40px;font-weight:700;color:var(--c-data-ink);font-style:italic';
      var easy = K.label(R, LX + PS / 2, PY + PS - 36, 'easy', 'c-noise an-b', 'c'); pill(easy, 34);
      var hard = K.label(R, RX + PS / 2, PY + PS - 36, 'hard', 'c-data an-b', 'c'); pill(hard, 34);

      /* the empty "new point?" marker: the outline component farthest from every sample (lower face) */
      var best = null, bd = -1;
      mix.m.forEach(function (m, k) {
        if (mix.cls[k] !== 0 || m[1] > -0.3) return;
        var d = 1e9; data.forEach(function (p) { d = Math.min(d, Math.hypot(p[0] - m[0], p[1] - m[1])); });
        if (d > bd) { bd = d; best = m; }
      });
      var MXp = SX(RX, best[0]), MYp = SY(best[1]);
      var mk = K.s('g', null, svg);
      var LXc = SX(RX, 0), LYc = SY(-0.42);
      K.s('path', { d: K.line(LXc + (MXp > LXc ? 30 : -30), LYc + 22, MXp + (MXp > LXc ? -14 : 14), MYp - 18), style: 'fill:none;stroke:var(--c-data);stroke-width:2.5;stroke-linecap:round' }, mk);
      var ring = K.s('circle', { cx: MXp, cy: MYp, r: 20, class: 's12-pulse', style: 'fill:none;stroke:var(--c-data);stroke-width:4;stroke-dasharray:7 5' }, mk);
      K.s('circle', { cx: MXp, cy: MYp, r: 4, style: 'fill:var(--c-data)' }, mk);
      var mkL = K.label(R, LXc, LYc, 'a new point?', 'an-b c-data', 'c');
      mkL.inner.style.fontSize = '30px';

      /* the big arrow + "?" */
      var AY = PY + PS / 2, ax0 = LX + PS + 22, ax1 = RX - 24;
      var arr = K.path(svg, K.line(ax0, AY, ax1, AY), { color: '--fg', width: 9, arrow: true, arrowSize: 40 });
      arr.style.transitionDuration = '.9s';
      var q = K.label(R, (ax0 + ax1) / 2 - 6, AY - 58, '?', 'an-display an-b', 'c'); q.inner.style.fontSize = '72px';

      // pop-in schedule: 8 points one by one, then bursts that double
      var times = [], t = 0, n = 0, burst = 16;
      for (; n < 8; n++) { t += 170; times.push(t); }
      t += 120;
      while (n < noise.length) { for (var b = 0; b < burst && n < noise.length; b++, n++) times.push(t + b * 3); t += 260; burst *= 2; }
      var TOTAL = times[times.length - 1] + 260;

      var cur = 0, clock = TOTAL, tw = null;
      function draw() {
        g.clearRect(0, 0, W, H);
        var cd = DL.css('--c-data'), cn = DL.css('--c-noise');
        g.fillStyle = cd; g.globalAlpha = 0.85;
        data.forEach(function (p) { g.beginPath(); g.arc(SX(RX, p[0]), SY(p[1]), 3.4, 0, 6.2832); g.fill(); });
        g.fillStyle = cn; g.save(); g.beginPath();
        if (g.roundRect) g.roundRect(LX + 1, PY + 1, PS - 2, PS - 2, 15); else g.rect(LX + 1, PY + 1, PS - 2, PS - 2);
        g.clip();
        if (cur >= 1) noise.forEach(function (p, i) {
          var a = (clock - times[i]) / 220; if (a <= 0 || Math.abs(p[0]) > 2.33 || Math.abs(p[1]) > 2.33) return;
          var rad = 3.4 * (a < 1 ? Math.sin(a * Math.PI / 2) * (1 + 0.6 * Math.sin(a * Math.PI)) : 1);
          g.beginPath(); g.arc(SX(LX, p[0]), SY(p[1]), rad, 0, 6.2832); g.fill();
        });
        g.restore(); g.globalAlpha = 1;
      }
      paintShade();
      DL.onTheme(function () { paintShade(); draw(); });
      function run(d, f) { var h = { done: false }; var t = DL.tween(d, f, function () { h.done = true; }); h.stop = function () { t.stop(); h.done = true; }; return h; }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return; // same step requested again while its motion runs: let it finish
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          if (s === 1 && was === 0) { clock = 0; draw(); tw = run(TOTAL, function (p) { clock = p * TOTAL; draw(); }); }
          else { clock = TOTAL; draw(); }
          K.vis(easy, s >= 1);
          K.vis(mk, s >= 2); K.vis(mkL, s >= 2);
          K.draw(arr, s >= 3); K.vis(q, s >= 3); K.vis(hard, s >= 3);
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
