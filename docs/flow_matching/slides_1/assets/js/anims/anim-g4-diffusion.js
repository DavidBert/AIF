/* anim-g4-diffusion: destroy the data with noise, learn to undo it step by step.
 * REAL run (GENFAM, 2026-11-21): DDPM, T = 200, cosine schedule, ancestral sampling (fresh noise at every step).
 *  - forward: GENFAM.diffusion.forward, data[0..59] along one simulated forward chain, snapshots k = 0, 25, …, 200
 *  - reverse: GENFAM.diffusion.traj, the same model sampling from noise[0..59], snapshots every 5 steps (41)
 *  - final:   GENFAM.diffusion.samples, all 400 samples (sample i comes from noise i)
 * Between snapshots the points move in straight lines (display interpolation); every snapshot is real.
 * Steps: 0 data · 1 forward: 60 data points dissolve into noise · 2 reverse: 60 jittery paths, counter to 200,
 *        then the 400 samples · 3 triangle */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 650, PS = 584, PX = 70, PY = 8, RG = 2.4;
  K.register('g4-diffusion', {
    steps: 4,
    size: [W, H],
    captions: [
      'The <span class="c-data an-b">data</span>',
      'Add a little noise, 200 times: nothing left (no learning)',
      'Learned: undo one small step at a time, with fresh noise',
      'Excellent and complete, but 200 network calls per sample'
    ],
    build: function (st) {
      var R = st.root, G = window.GENFAM, D = G.diffusion;
      function SX(x) { return PX + (x + RG) / (2 * RG) * PS; }
      function SY(y) { return PY + (RG - y) / (2 * RG) * PS; }
      function scr(p) { return [SX(p[0]), SY(p[1])]; }
      var data = G.data.map(scr), noise = G.noise.map(scr), samples = D.samples.map(scr);
      var fwd = D.forward.map(function (path) { return path.map(scr); });   // 60 x 9
      var rev = D.traj.map(function (path) { return path.map(scr); });      // 60 x 41
      var NF = fwd[0].length - 1, NR = rev[0].length - 1;

      K.s('rect', { x: PX, y: PY, width: PS, height: PS, rx: 16, style: 'fill:none;stroke:var(--line);stroke-width:2' }, st.svg);
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);
      K.label(R, PX + 16, PY + PS - 12, 'run 2026-11-21 · DDPM, 200 steps', 'an-mono an-muted', 'bl').inner.style.fontSize = '20px';

      /* step counter, between the plot and the triangle */
      var CX = 820;
      var cTop = K.label(R, CX, 250, '', 'an-muted', 'b'); cTop.inner.style.fontSize = '26px';
      var cNum = K.label(R, CX, 262, '', 'an-mono an-b', 't'); cNum.inner.style.fontSize = '44px'; cNum.inner.style.color = 'var(--fg)';
      function counter(kind, k) {
        cTop.inner.innerHTML = kind === 'f' ? 'noising step' : 'denoising step';
        cTop.inner.style.color = kind === 'f' ? 'var(--muted)' : 'var(--c-mod)';
        cNum.inner.innerHTML = Math.round(k) + ' / 200';
      }

      var T = window.Trilemma.make(st, 1200, 330, 300);
      var toy = K.label(R, 1200, 520, 'toy: 96% on the outline · all parts covered<br>200 network calls per sample', 'an-muted', 't');
      toy.inner.style.fontSize = '22px'; toy.inner.style.textAlign = 'center';

      /* colours */
      var CN, CT, CD, TAB = [];
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      function mix(a, b, u) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * u); }).join(',') + ')'; }
      function readColours() {
        CN = rgb('--c-noise'); CT = rgb('--c-xt'); CD = rgb('--c-data'); TAB = [];
        for (var i = 0; i < 64; i++) { var t = i / 63; TAB.push(t < 0.35 ? mix(CN, CT, DL.ease(t / 0.35)) : t < 0.8 ? mix(CT, CT, 0) : mix(CT, CD, DL.ease((t - 0.8) / 0.2))); }
      }
      function colAt(t) { return TAB[Math.round(K.clamp(t, 0, 1) * 63)]; }   // t: 0 noise .. 1 data
      function at(path, u) { var n = path.length - 1, x = u * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = path[i], b = path[i + 1]; return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]; }
      function inside(q) { return q[0] > PX + 4 && q[0] < PX + PS - 4 && q[1] > PY + 4 && q[1] < PY + PS - 4; }
      function dots(pts, col, r, a) {
        g.fillStyle = col; g.globalAlpha = a; g.beginPath();
        pts.forEach(function (q) { if (!inside(q)) return; g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, 6.2832); });
        g.fill(); g.globalAlpha = 1;
      }

      /* state: mode 'data' | 'fwd' | 'rev'; u in [0, 1] along the chain; fin = opacity of the 400 samples */
      var S = { mode: 'data', u: 0, fin: 0, bg: 1 };
      // a few paths keep their last 60 steps at rest (the noisy early part is shown only while moving)
      var keep = rev.map(function (p, i) { var e = p[NR], z = G.noise[i]; return { i: i, r: Math.hypot(z[0], z[1]), a: Math.atan2(e[1] - SY(0.1), e[0] - SX(0)) }; })
        .filter(function (o) { return o.r > 0.9 && o.r < 1.7; })
        .sort(function (a, b) { return a.a - b.a; });
      keep = [0, 1, 2, 3, 4, 5, 6, 7].map(function (j) { return keep[Math.floor((j + 0.5) * keep.length / 8)].i; });
      function trail(p, j0, u) {
        var m = u * NR; if (m <= j0) return;
        var a = at(p, j0 / NR); g.moveTo(a[0], a[1]);
        for (var j = Math.ceil(j0); j <= Math.floor(m); j++) g.lineTo(p[j][0], p[j][1]);
        var e = at(p, u); g.lineTo(e[0], e[1]);
      }
      function draw() {
        g.clearRect(0, 0, W, H);
        g.save(); g.beginPath(); g.roundRect ? g.roundRect(PX + 2, PY + 2, PS - 4, PS - 4, 14) : g.rect(PX + 2, PY + 2, PS - 4, PS - 4); g.clip();
        dots(data, mix(CD, CD, 0), 3, 0.18);
        if (S.mode === 'data') dots(data, colAt(1), 3.4, 0.9);
        else if (S.mode === 'fwd') {
          if (S.bg > 0) dots(data.slice(60), colAt(1), 3.4, 0.9 * S.bg);
          dots(fwd.map(function (p) { return at(p, S.u); }), colAt(1 - S.u), 4.6, 0.95);
        } else {
          // the other noise points wait, faint, while the 60 tracked ones walk back
          dots(noise.slice(60), colAt(0), 3, 0.35 * (1 - S.fin));
          g.lineJoin = 'round'; g.lineCap = 'round';
          // short comet tails while walking (the last 15 steps), fading out at the end
          if (S.u < 1) {
            g.strokeStyle = mix(CT, CT, 0); g.lineWidth = 1.6; g.globalAlpha = 0.45; g.beginPath();
            rev.forEach(function (p) { trail(p, Math.max(0, S.u * NR - 3), S.u); });
            g.stroke();
          }
          // the last 60 steps of a few paths stay drawn
          g.strokeStyle = mix(CT, CT, 0); g.lineWidth = 1.6; g.globalAlpha = 0.6; g.beginPath();
          keep.forEach(function (i) { trail(rev[i], 28, S.u); });
          g.stroke(); g.globalAlpha = 1;
          if (S.fin > 0) dots(samples, colAt(1), 3.4, 0.9 * S.fin);
          dots(rev.map(function (p, i) { return at(p, S.u); }).filter(function (q, i) { return S.u < 1 || keep.indexOf(i) >= 0; }), colAt(S.u), 4.6, 0.95);
        }
        g.restore();
      }
      readColours();
      DL.onTheme(function () { readColours(); draw(); });

      var cur = 0, tw = null;
      function run(d, f) { var h = { done: false }; var t = DL.tween(d, f, function () { h.done = true; }); h.stop = function () { t.stop(); h.done = true; }; return h; }
      function rest(s) {
        if (s === 0) { S.mode = 'data'; }
        else if (s === 1) { S.mode = 'fwd'; S.u = 1; S.bg = 0; }
        else { S.mode = 'rev'; S.u = 1; S.fin = 1; }
        K.vis(cTop, s >= 1); K.vis(cNum, s >= 1);
        if (s === 1) counter('f', 200); else if (s >= 2) counter('r', 200);
        T.show(s === 3); T.set(s === 3 ? { quality: true, speed: false, diversity: true } : null);
        K.vis(toy, s === 3);
        draw();
      }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return;
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          rest(s);
          if (s === 1 && was === 0) {
            S.u = 0; S.bg = 1; counter('f', 0); draw();
            tw = run(3000, function (p) {
              S.bg = 1 - K.clamp(p / 0.15, 0, 1);
              S.u = K.clamp((p - 0.1) / 0.9, 0, 1); counter('f', S.u * 200); draw();
            });
          } else if (s === 2 && was === 1) {
            S.u = 0; S.fin = 0; counter('r', 0); draw();
            tw = run(4600, function (p) {
              S.u = K.clamp(p / 0.88, 0, 1); counter('r', S.u * 200);
              S.fin = K.clamp((p - 0.88) / 0.12, 0, 1); draw();
            });
          }
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
