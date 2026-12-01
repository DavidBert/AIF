/* anim-g5-trilemma: the families on the "generative trilemma" triangle (qualitative, after Xiao, Kreis & Vahdat 2022),
 * then flow matching: diffusion's road, straightened. Flow matching sits at the SAME place as diffusion on the
 * quality-diversity edge (a pair); its gain is shown separately, as a green arrow towards the fast corner.
 * Chip thumbnails and the right panel are REAL runs (GENFAM, 2026-11-21) on the cat toy:
 *   vae.samples, flow.layers[8], gan.final, diffusion.samples, fm.samples_by_steps['32'];
 *   paths: diffusion.traj (200 stochastic steps, snapshots every 5) vs fm.traj (Euler, 32 steps), same noise points.
 * Numbers: lab/genfam_fair.py -> lab/out_genfam/fair.json (5000 fresh noise points, same metric as GENFAM.metrics).
 * Steps: 0 empty triangle · 1 VAE, flow, GAN chips · 2 diffusion chip · 3 flow matching beside diffusion (pair)
 *        + paths panel, equal-step numbers · 4 green arrow towards fast sampling, 32 and 8 steps, corner half reached */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 650, RG = 2.4, TH = 92;
  // precision (share of samples within 0.1 of the nearest component mean), 5000 samples, lab/out_genfam/fair.json
  var FAIR = { dd200: 0.9618, fm200: 0.9508, fm32: 0.9456, fm8: 0.8408 };
  K.register('g5-trilemma', {
    steps: 5,
    size: [W, H],
    captions: [
      'What we want from a generator: three things at once',
      'Each family gets two of the three',
      'Diffusion: quality and diversity, but slow',
      'Flow matching: same quality, same diversity, <b>straight</b> paths',
      'Straight paths need fewer steps: towards fast sampling'
    ],
    build: function (st) {
      var R = st.root, G = window.GENFAM;
      var T = window.Trilemma.make(st, 430, 350, 470);
      var pc = function (p) { return Math.round(p * 100) + '%'; };

      /* ---- tiny scatter on a canvas ---- */
      function scatter(x, y, s, pts, colVar, r) {
        var c = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
        c.width = s * dpr; c.height = s * dpr; c.style.width = s + 'px'; c.style.height = s + 'px'; c.style.left = x + 'px'; c.style.top = y + 'px';
        function paint() {
          var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, s, s);
          g.fillStyle = DL.css(colVar); g.globalAlpha = 0.9; g.beginPath();
          pts.forEach(function (p) {
            var X = (p[0] + RG) / (2 * RG) * s, Y = (RG - p[1]) / (2 * RG) * s;
            if (X < 2 || X > s - 2 || Y < 2 || Y > s - 2) return;
            g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 6.2832);
          });
          g.fill();
        }
        paint(); DL.onTheme(paint);
        return c;
      }

      /* ---- a chip: thumbnail centred at (cx, cy), name beside it ---- */
      var layerChips = st.layer();
      function chip(cx, cy, pts, name, side, strong) {
        var o = {};
        o.wrap = K.h('div', { class: 'an-abs' }, R);
        o.wrap.style.left = '0px'; o.wrap.style.top = '0px'; o.wrap.style.transition = 'opacity .5s, transform 1s cubic-bezier(.45,.05,.25,1)';
        var bx = K.h('div', { class: 'an-abs' }, o.wrap);
        K.pos(bx, cx - TH / 2 - 4, cy - TH / 2 - 4, TH + 8, TH + 8);
        bx.style.background = 'var(--surface)'; bx.style.borderRadius = '12px';
        bx.style.border = strong ? '3px solid var(--accent)' : '2px solid var(--line)';
        o.box = bx;
        o.cv = scatter(0, 0, TH, pts, '--c-data', 1.1); bx.appendChild(o.cv); o.cv.style.left = '2px'; o.cv.style.top = '2px';
        var lx = side === 'l' ? cx - TH / 2 - 14 : side === 'r' ? cx + TH / 2 + 14 : cx,
            ly = side === 'a' ? cy - TH / 2 - 10 : cy;
        o.lab = K.label(o.wrap, lx, ly, name, 'an-b', side === 'l' ? 'r' : side === 'r' ? 'l' : 'b');
        o.lab.inner.style.fontSize = '26px'; o.lab.inner.style.whiteSpace = 'nowrap';
        o.lab.inner.style.background = 'var(--surface)'; o.lab.inner.style.padding = '0 6px'; o.lab.inner.style.borderRadius = '6px';
        if (strong) o.lab.inner.style.color = 'var(--accent-ink)';
        return o;
      }
      var Q = T.corner('quality'), Sp = T.corner('speed'), Dv = T.corner('diversity');
      function along(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
      var pV = along(Sp, Dv, 0.40), pF = along(Sp, Dv, 0.70), pG = along(Q, Sp, 0.5);
      // diffusion and flow matching: ONE point of the quality-diversity edge; the pair straddles it at the same height
      var pE = along(Q, Dv, 0.30), HALF = TH / 2 + 4 + 6;   // half the centre-to-centre distance of the pair
      var cV = chip(pV[0], pV[1], G.vae.samples, 'VAE', 'a');
      var cF = chip(pF[0], pF[1], G.flow.layers[8], 'Normalizing flow', 'a');
      var cG = chip(pG[0], pG[1], G.gan.final, 'GAN', 'l');
      var cD = chip(pE[0], pE[1], G.diffusion.samples, 'Diffusion', 'a');
      var cM = chip(pE[0] + HALF, pE[1], G.fm.samples_by_steps['32'], 'Flow matching', 'a', true);
      // the two names side by side above the pair: flow matching left-aligned, just right of the diffusion name
      cM.lab.className = cM.lab.className.replace('an-a-b', 'an-a-bl'); cM.lab.style.left = (pE[0] + HALF - 40) + 'px';
      // the pair frame + "same quality, same diversity"
      var fx0 = pE[0] - HALF - TH / 2 - 14, fx1 = pE[0] + HALF + TH / 2 + 14, fy0 = pE[1] - TH / 2 - 14, fy1 = pE[1] + TH / 2 + 14;
      var pair = K.h('div', { class: 'an-abs' }, R); pair.style.left = '0px'; pair.style.top = '0px'; pair.style.transition = 'opacity .6s';
      var psv = K.s('svg', { class: 'an-svg', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, pair);
      K.s('rect', { x: fx0, y: fy0, width: fx1 - fx0, height: fy1 - fy0, rx: 18, style: 'fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:2 6;stroke-linecap:round' }, psv);
      var same = K.label(pair, pE[0] + 40, fy1 + 8, 'same quality, same diversity', 'an-b', 't');
      same.inner.style.fontSize = '24px'; same.inner.style.whiteSpace = 'nowrap'; same.inner.style.background = 'var(--surface)';
      same.inner.style.padding = '0 6px'; same.inner.style.borderRadius = '6px';
      R.insertBefore(pair, cD.wrap);
      [cD, cM].forEach(function (c) { c.lab.style.top = (fy0 - 6) + 'px'; });   // names sit just above the frame

      /* ---- the speed gain: a green arrow from the pair towards the fast corner ---- */
      var S0 = [pE[0] - 40, fy1 + 62], dirx = Sp[0] - S0[0], diry = Sp[1] - S0[1], dl = Math.hypot(dirx, diry);
      var tipU = (dl - 40) / dl;   // stop 40 px before the corner's centre
      function ptU(u) { return [S0[0] + dirx * u * tipU, S0[1] + diry * u * tipU]; }
      var gain = K.h('div', { class: 'an-abs' }, R); gain.style.left = '0px'; gain.style.top = '0px'; gain.style.transition = 'opacity .4s';
      var gsv = K.s('svg', { class: 'an-svg', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, gain);
      var arrow = K.path(gsv, 'M0,0', { color: '--pos', width: 4, dashed: '10 9', arrow: true, arrowSize: 22 });
      function setArrow(u) { var e = ptU(Math.max(0.02, u)); arrow.setAttribute('d', 'M' + S0[0] + ',' + S0[1] + ' L' + e[0] + ',' + e[1]); }
      var ticks = [[0, '200 steps'], [0.42, '32'], [0.76, '8']].map(function (tk) {
        var p = ptU(tk[0]), l = K.label(gain, p[0], p[1], tk[1], 'an-b', 'c');
        l.inner.style.fontSize = '24px'; l.inner.style.color = 'var(--pos)'; l.inner.style.background = 'var(--surface)';
        l.inner.style.border = '2px solid var(--pos)'; l.inner.style.borderRadius = '14px'; l.inner.style.padding = '0 10px';
        l.inner.style.whiteSpace = 'nowrap'; l.inner.style.transition = 'opacity .3s';
        return { u: tk[0], l: l };
      });
      // the fast corner, half reached: outlined in green, left half filled (drawn over the shared triangle)
      var rD = Math.max(9, 470 * 0.045);
      var half = K.s('g', { style: 'transition:opacity .5s' }, gsv);
      K.s('circle', { cx: Sp[0], cy: Sp[1], r: rD, style: 'fill:var(--surface);stroke:var(--pos);stroke-width:3.5' }, half);
      K.s('path', { d: 'M' + Sp[0] + ',' + (Sp[1] - rD) + ' A' + rD + ',' + rD + ' 0 0 0 ' + Sp[0] + ',' + (Sp[1] + rD) + ' Z', style: 'fill:var(--pos)' }, half);
      var note = K.label(gain, Sp[0] + 10, Sp[1] + 82, 'all the way: distillation, lecture 2', 'an-muted', 't');
      note.inner.style.fontSize = '20px'; note.inner.style.whiteSpace = 'nowrap'; note.inner.style.transition = 'opacity .4s';

      /* ---- right panel: the same 10 noise points, two kinds of paths ---- */
      var PS = 270, P1 = [840, 52], P2 = [1140, 52];
      var panel = K.h('div', { class: 'an-abs' }, R); panel.style.left = '0px'; panel.style.top = '0px'; panel.style.transition = 'opacity .5s';
      var psvg = K.s('svg', { class: 'an-svg', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, panel);
      [P1, P2].forEach(function (P) { K.s('rect', { x: P[0], y: P[1], width: PS, height: PS, rx: 14, style: 'fill:none;stroke:var(--line);stroke-width:2' }, psvg); });
      function txt(par, x, y, html, fs, cls, anc) { var l = K.label(par, x, y, html, cls || '', anc || 't'); l.inner.style.fontSize = fs + 'px'; l.inner.style.whiteSpace = 'nowrap'; return l; }
      txt(panel, P1[0] + PS / 2, P1[1] - 8, 'diffusion', 26, 'an-b', 'b');
      txt(panel, P2[0] + PS / 2, P2[1] - 8, 'flow matching', 26, 'an-b', 'b');
      txt(panel, P1[0] + PS / 2, P1[1] + PS + 14, '200 steps: <b>' + pc(FAIR.dd200) + '</b>', 28, '');
      txt(panel, P2[0] + PS / 2, P2[1] + PS + 14, '200 steps: <b>' + pc(FAIR.fm200) + '</b>', 28, '');
      var more = K.h('div', { class: 'an-abs' }, panel); more.style.left = '0px'; more.style.top = '0px'; more.style.transition = 'opacity .5s';
      var m32 = txt(more, P2[0] + PS / 2, P2[1] + PS + 56, '32 steps: <b>' + pc(FAIR.fm32) + '</b>', 28, '');
      var m8 = txt(more, P2[0] + PS / 2, P2[1] + PS + 98, '8 steps: <b>' + pc(FAIR.fm8) + '</b>', 28, '');
      [m32, m8].forEach(function (l) { l.inner.style.color = 'var(--pos)'; });
      txt(panel, P1[0] + PS + 15, P1[1] + PS + 150, '% of samples on the outline · both cover all 61 parts', 20, 'an-muted');
      txt(panel, P1[0] + PS + 15, P1[1] + PS + 180, 'run 2026-11-21 · cat toy · 5000 samples each', 20, 'an-mono an-muted');
      var pcv = K.h('canvas', { class: 'an-abs' }, panel), dpr = 2;
      pcv.width = W * dpr; pcv.height = H * dpr; pcv.style.width = W + 'px'; pcv.style.height = H + 'px'; pcv.style.left = '0px'; pcv.style.top = '0px';
      pcv.style.pointerEvents = 'none';
      var g = pcv.getContext('2d'); g.scale(dpr, dpr);
      // 10 of the 60 tracked points, mid-radius starts, spread by angle
      var pick = G.noise.slice(0, 60).map(function (z, i) { return { i: i, r: Math.hypot(z[0], z[1]), a: Math.atan2(z[1], z[0]) }; })
        .filter(function (o) { return o.r > 0.8 && o.r < 2.0; }).sort(function (a, b) { return a.a - b.a; });
      pick = Array.apply(null, Array(10)).map(function (_, j) { return pick[Math.floor((j + 0.5) * pick.length / 10)].i; });
      function scr(P, p) { return [P[0] + (p[0] + RG) / (2 * RG) * PS, P[1] + (RG - p[1]) / (2 * RG) * PS]; }
      var dPaths = pick.map(function (i) { return G.diffusion.traj[i].map(function (p) { return scr(P1, p); }); });
      var mPaths = pick.map(function (i) { return G.fm.traj[i].map(function (p) { return scr(P2, p); }); });
      var dataA = G.data.map(function (p) { return scr(P1, p); }), dataB = G.data.map(function (p) { return scr(P2, p); });
      function at(path, u) { var n = path.length - 1, x = u * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = path[i], b = path[i + 1]; return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]; }
      var U = 1;
      function drawPanel() {
        g.clearRect(0, 0, W, H);
        [[P1, dataA, dPaths], [P2, dataB, mPaths]].forEach(function (set) {
          var P = set[0];
          g.save(); g.beginPath(); g.rect(P[0] + 2, P[1] + 2, PS - 4, PS - 4); g.clip();
          g.fillStyle = DL.css('--c-data'); g.globalAlpha = 0.16; g.beginPath();
          set[1].forEach(function (q) { g.moveTo(q[0] + 2.2, q[1]); g.arc(q[0], q[1], 2.2, 0, 6.2832); }); g.fill();
          g.strokeStyle = DL.css('--c-xt'); g.lineWidth = 1.6; g.globalAlpha = 0.7; g.lineJoin = 'round'; g.beginPath();
          set[2].forEach(function (p) {
            var n = p.length - 1, m = U * n; g.moveTo(p[0][0], p[0][1]);
            for (var j = 1; j <= Math.floor(m); j++) g.lineTo(p[j][0], p[j][1]);
            var e = at(p, U); g.lineTo(e[0], e[1]);
          });
          g.stroke(); g.globalAlpha = 1;
          g.fillStyle = DL.css('--c-noise'); set[2].forEach(function (p) { g.beginPath(); g.arc(p[0][0], p[0][1], 3.6, 0, 6.2832); g.fill(); });
          g.fillStyle = DL.css(U >= 1 ? '--c-data' : '--c-xt'); set[2].forEach(function (p) { var e = at(p, U); g.beginPath(); g.arc(e[0], e[1], 4.2, 0, 6.2832); g.fill(); });
          g.restore();
        });
      }
      drawPanel(); DL.onTheme(drawPanel);

      var cur = 0, tw = null;
      function run(d, f) { var h = { done: false }; var t = DL.tween(d, f, function () { h.done = true; }); h.stop = function () { t.stop(); h.done = true; }; return h; }
      function grow(u) {   // arrow length, tick labels, corner and note, all from one parameter u in [0, 1]
        setArrow(u);
        ticks.forEach(function (tk) { tk.l.inner.style.opacity = u >= tk.u + 0.04 || (tk.u === 0 && u > 0) ? 1 : 0; });
        half.style.opacity = u >= 0.98 ? 1 : 0; note.inner.style.opacity = u >= 0.98 ? 1 : 0;
        more.style.opacity = '';
        K.vis(m32, u >= 0.46); K.vis(m8, u >= 0.80);
      }
      function rest(s) {
        [cV, cF, cG].forEach(function (c) { K.vis(c.wrap, s >= 1); });
        K.vis(cD.wrap, s >= 2);
        cD.wrap.style.transform = s >= 3 ? 'translate(' + (-HALF) + 'px,0)' : 'none';
        K.vis(cM.wrap, s >= 3); K.vis(pair, s >= 3);
        K.vis(panel, s >= 3);
        K.vis(gain, s >= 4); grow(s >= 4 ? 1 : 0);
        U = 1; drawPanel();
      }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return;
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          rest(s);
          if (s === 3 && was === 2) {
            // diffusion steps aside, flow matching takes the place beside it; the paths draw themselves
            U = 0; drawPanel();
            tw = run(3000, function (p) { U = DL.ease(K.clamp((p - 0.15) / 0.8, 0, 1)); drawPanel(); });
          } else if (s === 4 && was === 3) {
            grow(0);
            tw = run(2200, function (p) { grow(DL.ease(K.clamp(p / 0.9, 0, 1))); });
          }
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
