/* anim-g0-timeline: a short history of generative models, 2013 -> 2022, five stops.
 * Every thumbnail = REAL samples of a tiny model trained on the cat toy (window.GENFAM, run 2026-11-21):
 * vae.samples, gan.final, flow.layers[8], diffusion.samples, fm.samples_by_steps["32"].
 * When a stop appears, its 400 points start at their shared noise input GENFAM.noise[i] (blue) and glide to the
 * model's sample for that input (gold). The glide is a straight interpolation (display only); the endpoints are real.
 * Steps: 0 axis + VAE · 1 + GAN · 2 + normalizing flows · 3 + diffusion · 4 + flow matching ("today"). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 650, TS = 236, AY = 372, X0 = 160, DX = 280;
  var RG = [-1.65, 1.65, -1.55, 1.75];
  K.register('g0-timeline', {
    steps: 5,
    size: [W, H],
    captions: [
      'Each picture: real samples of a tiny model trained on the cat',
      'Sharp samples from a single network call',
      'Exactly invertible maps from noise to data',
      'Learn to remove noise, one small step at a time',
      'Today: the recipe behind image, video and sound generators'
    ],
    build: function (st) {
      var R = st.root, G = window.GENFAM;
      var STOPS = [
        { year: '2013', name: 'VAE', idea: 'compress, then decode', pts: G.vae.samples },
        { year: '2014', name: 'GAN', idea: 'generator versus critic', pts: G.gan.final },
        { year: '2015', name: 'Normalizing flows', idea: 'an invertible map', pts: G.flow.layers[G.flow.layers.length - 1] },
        { year: '2015 · 2020', name: 'Diffusion', idea: 'learn to undo noise', pts: G.diffusion.samples },
        { year: '2022', name: 'Flow matching', idea: 'learn a velocity field', pts: G.fm.samples_by_steps['32'] }
      ];
      var N = STOPS.length;

      /* axis */
      var axis = K.path(st.svg, K.line(40, AY, W - 40, AY), { color: '--line', width: 3, arrow: true, arrowSize: 18 });
      var segs = [], dots = [], ticks = [], frames = [], plots = [], labs = [];
      STOPS.forEach(function (s, k) {
        var cx = X0 + k * DX, tx = cx - TS / 2, ty = AY - 56 - TS;
        frames.push(K.s('rect', { x: tx, y: ty, width: TS, height: TS, rx: 16, style: 'fill:none;stroke:var(--line);stroke-width:2;transition:opacity .5s,stroke .5s' }, st.svg));
        ticks.push(K.s('line', { x1: cx, y1: ty + TS + 6, x2: cx, y2: AY - 12, style: 'stroke:var(--line);stroke-width:2;transition:opacity .5s' }, st.svg));
        dots.push(K.s('circle', { cx: cx, cy: AY, r: 10, style: 'fill:var(--accent);stroke:var(--surface);stroke-width:3;transition:opacity .4s,r .4s' }, st.svg));
        var P = DL.plot(R, tx, ty, TS, TS, RG); plots.push(P);
        var y = K.label(R, cx, AY + 22, s.year, 'an-b an-muted', 't'); y.inner.style.fontSize = '27px';
        var n = K.label(R, cx, AY + 58, s.name, 'an-b an-display', 't'); n.inner.style.fontSize = '33px';
        var d = K.label(R, cx, AY + 100, s.idea, 'an-muted', 't'); d.inner.style.fontSize = '23px';
        labs.push([y, n, d]);
      });
      var today = K.label(R, X0 + 4 * DX, AY - 56 - TS - 12, 'today', 'an-b an-accent', 'b'); today.inner.style.fontSize = '26px';
      var runTag = K.label(R, W - 40, H - 62, 'real runs on the toy · run 2026-11-21', 'an-mono an-muted', 'r'); runTag.inner.style.fontSize = '18px';

      /* colours */
      var CN, CD;
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var a = t.getImageData(0, 0, 1, 1).data; return [a[0], a[1], a[2]]; }
      function mix(a, b, u) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * u) + ',' + Math.round(a[1] + (b[1] - a[1]) * u) + ',' + Math.round(a[2] + (b[2] - a[2]) * u) + ')'; }
      function readColours() { CN = rgb('--c-noise'); CD = rgb('--c-data'); }
      readColours();

      var prog = [0, 0, 0, 0, 0]; // 0 = hidden, (0,1) = travelling, 1 = landed
      function drawStop(k) {
        var P = plots[k], g = P.g, u = prog[k], pts = STOPS[k].pts, nz = G.noise;
        P.clear();
        if (u <= 0) return;
        g.save(); g.beginPath(); if (g.roundRect) g.roundRect(1, 1, TS - 2, TS - 2, 15); else g.rect(1, 1, TS - 2, TS - 2); g.clip();
        var e = DL.ease(u);
        g.fillStyle = mix(CN, CD, K.clamp((u - 0.35) / 0.65, 0, 1)); g.globalAlpha = 0.9 * K.clamp(u / 0.12, 0, 1);
        g.beginPath();
        for (var i = 0; i < pts.length; i++) {
          var x = nz[i][0] + (pts[i][0] - nz[i][0]) * e, y = nz[i][1] + (pts[i][1] - nz[i][1]) * e;
          var X = P.X(x), Y = P.Y(y); g.moveTo(X + 2.4, Y); g.arc(X, Y, 2.4, 0, 6.2832);
        }
        g.fill(); g.globalAlpha = 1; g.restore();
      }
      function drawAll() { for (var k = 0; k < N; k++) drawStop(k); }
      DL.onTheme(function () { readColours(); drawAll(); });

      var tw = null, cur = -1;
      function chrome(s) {
        for (var k = 0; k < N; k++) {
          var on = k <= s;
          frames[k].style.opacity = on ? 1 : 0; ticks[k].style.opacity = on ? 1 : 0; dots[k].style.opacity = on ? 1 : 0;
          labs[k].forEach(function (l) { K.vis(l, on); });
        }
        var hl = s === 4;
        frames[4].style.stroke = hl ? 'var(--accent)' : 'var(--line)'; frames[4].style.strokeWidth = hl ? 4 : 2;
        labs[4][1].inner.style.color = hl ? 'var(--accent-ink)' : '';
        K.vis(today, hl);
      }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return;
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          chrome(s);
          for (var k = 0; k < N; k++) prog[k] = k <= s ? 1 : 0;
          if (s === was + 1 && s > 0) {
            prog[s] = 0.001; drawAll();
            var h = { done: false };
            var t = DL.tween(1800, function (p) { prog[s] = Math.max(0.001, p); drawStop(s); }, function () { h.done = true; });
            h.stop = function () { t.stop(); h.done = true; }; tw = h;
          } else drawAll();
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
