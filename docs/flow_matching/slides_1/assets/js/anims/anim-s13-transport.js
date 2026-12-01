/* anim-s13-transport: a generative model is a map that moves every noise point onto the data.
 * Exact toy: noise FM.sampleNoise(400) (the same points as slide 12), data FM.mix.cat (faint: FM.sampleData(FM.mix.cat, 500)).
 * Trajectories = the exact flow of the toy, FM.traj (RK4 under the marginal velocity field), precomputed once at mount
 * for the two noise sets; the animation only interpolates along them (FM.at), so 400 points stay smooth.
 * Steps: 0 noise cloud, data faint behind · 1 the points travel and land on the cat (blue -> teal -> gold)
 *        · 2 forty trajectories stay drawn · 3 a fresh noise seed: new points, same shape */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 596, PS = 540, PX = (W - PS) / 2, PY = 6, RG = 2.4;
  K.register('s13-transport', {
    steps: 4,
    size: [W, H],
    captions: [
      '<span class="c-noise an-b">Noise</span>, and the <span class="c-data an-b">data</span> shape we want to reach',
      'Every noise point travels to a data point',
      'Each noise point has its own destination',
      'New noise, new points, same shape: <b>new samples</b>'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix.cat;
      function SX(x) { return PX + (x + RG) / (2 * RG) * PS; }
      function SY(y) { return PY + (RG - y) / (2 * RG) * PS; }

      /* ---- precompute (once) ---- */
      var data = FM.sampleData(mix, 500);
      function paths(pts) {
        return pts.map(function (p) {
          return FM.traj(mix, p, 64).map(function (q) { return [SX(q[0]), SY(q[1])]; }); // screen coordinates
        });
      }
      var setA = paths(FM.sampleNoise(400)), setB = paths(FM.sampleNoise(400, 'noise-s13b'));
      var NP = setA[0].length - 1;
      // 40 trajectories spread around the cloud: sort by angle, keep every 10th among mid-radius starts
      var cx0 = SX(0), cy0 = SY(0);
      var cand = setA.map(function (p, i) { var dx = p[0][0] - cx0, dy = p[0][1] - cy0; return { i: i, a: Math.atan2(dy, dx), r: Math.hypot(dx, dy) }; })
        .filter(function (o) { return o.r > 1.15 * PS / 4.8 && o.r < 2.2 * PS / 4.8; })
        .sort(function (a, b) { return a.a - b.a; });
      var trails = []; for (var k = 0; k < 40; k++) trails.push(cand[Math.floor(k * cand.length / 40)].i);
      var dataS = data.map(function (p) { return [SX(p[0]), SY(p[1])]; });

      /* ---- frame + canvas ---- */
      K.s('rect', { x: PX, y: PY, width: PS, height: PS, rx: 16, style: 'fill:none;stroke:var(--line);stroke-width:2' }, st.svg);
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);

      /* ---- colours (parsed once per theme) ---- */
      var CN, CT, CD;
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      /* colour along the way: blue -> teal (t 0..0.4), teal, then teal -> gold on landing (t 0.86..1), mixed in OKLab. Tabulated once per theme. */
      function toLab(c) {
        var l = c.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        var L = Math.cbrt(0.4122214708 * l[0] + 0.5363325363 * l[1] + 0.0514459929 * l[2]),
            M = Math.cbrt(0.2119034982 * l[0] + 0.6806995451 * l[1] + 0.1073969566 * l[2]),
            S2 = Math.cbrt(0.0883024619 * l[0] + 0.2817188376 * l[1] + 0.6299787005 * l[2]);
        var a = 1.9779984951 * L - 2.4285922050 * M + 0.4505937099 * S2, b = 0.0259040371 * L + 0.7827717662 * M - 0.8086757660 * S2;
        return [0.2104542553 * L + 0.7936177850 * M - 0.0040720468 * S2, Math.hypot(a, b), Math.atan2(b, a)];
      }
      function fromLab(L, C, h) {
        var a = C * Math.cos(h), b = C * Math.sin(h);
        var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s3 = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
        var r = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s3, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s3, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s3];
        return r.map(function (v) { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055; return Math.round(255 * K.clamp(v, 0, 1)); });
      }
      function lerpLch(A, B, u) { // straight line in OKLab
        var a = A[1] * Math.cos(A[2]) * (1 - u) + B[1] * Math.cos(B[2]) * u, b = A[1] * Math.sin(A[2]) * (1 - u) + B[1] * Math.sin(B[2]) * u;
        return fromLab(A[0] + (B[0] - A[0]) * u, Math.hypot(a, b), Math.atan2(b, a));
      }
      var TAB = [];
      function readColours() {
        CN = rgb('--c-noise'); CT = rgb('--c-xt'); CD = rgb('--c-data');
        var ln = toLab(CN), lt = toLab(CT), ld = toLab(CD);
        TAB = [];
        for (var i = 0; i < 64; i++) {
          var t = i / 63, c;
          if (t < 0.4) c = lerpLch(ln, lt, DL.ease(t / 0.4));
          else if (t < 0.86) c = CT;
          else c = lerpLch(lt, ld, DL.ease((t - 0.86) / 0.14));
          TAB.push('rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')');
        }
      }
      function colAt(t) { return TAB[Math.round(K.clamp(t, 0, 1) * 63)]; }
      function css(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }

      function posAt(path, t) {
        var u = t * NP, i = Math.min(NP - 1, Math.floor(u)), f = u - i, a = path[i], b = path[i + 1];
        return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
      }
      function inside(p) { return p[0] > PX + 4 && p[0] < PX + PS - 4 && p[1] > PY + 4 && p[1] < PY + PS - 4; }

      /* state: which set, its time t in [0, 1], its opacity; trails progress; the other (old) set fading out */
      var S = { set: setA, t: 0, alpha: 1, trail: 0, old: null, oldAlpha: 0 };
      function drawSet(set, t, alpha, withTails) {
        if (alpha <= 0) return;
        // comet tails while moving
        if (withTails && t > 0.01 && t < 0.999) {
          var t0 = Math.max(0, t - 0.16);
          g.strokeStyle = colAt(Math.max(0, t - 0.08)); g.lineWidth = 1.4; g.globalAlpha = 0.28 * alpha; g.lineCap = 'round';
          g.beginPath();
          for (var i = 0; i < set.length; i++) {
            var p = set[i], a = posAt(p, t0); if (!inside(a)) continue;
            g.moveTo(a[0], a[1]);
            for (var s = Math.ceil(t0 * NP); s < t * NP; s++) g.lineTo(p[s][0], p[s][1]);
            var b = posAt(p, t); g.lineTo(b[0], b[1]);
          }
          g.stroke();
        }
        g.fillStyle = colAt(t); g.globalAlpha = 0.88 * alpha;
        g.beginPath();
        for (var j = 0; j < set.length; j++) {
          var q = posAt(set[j], t); if (!inside(q)) continue;
          g.moveTo(q[0] + 3.4, q[1]); g.arc(q[0], q[1], 3.4, 0, 6.2832);
        }
        g.fill(); g.globalAlpha = 1;
      }
      function draw() {
        g.clearRect(0, 0, W, H);
        // faint data cloud behind
        g.fillStyle = css(CD); g.globalAlpha = 0.2; g.beginPath();
        dataS.forEach(function (q) { g.moveTo(q[0] + 3.2, q[1]); g.arc(q[0], q[1], 3.2, 0, 6.2832); });
        g.fill(); g.globalAlpha = 1;
        if (S.old) drawSet(S.old, 1, S.oldAlpha, false);
        // trajectories (step 2), drawn progressively from the noise end
        if (S.trail > 0) {
          var m = S.trail * NP;
          g.lineWidth = 1.7; g.lineCap = 'round'; g.lineJoin = 'round';
          g.globalAlpha = 0.8 * S.trailAlpha;
          var NB = 16;
          for (var bk = 0; bk < NB; bk++) {
            var s0 = Math.floor(bk * NP / NB), s1 = Math.floor((bk + 1) * NP / NB);
            if (s0 >= m) break;
            var end = Math.min(s1, Math.floor(m)), part = m < s1;
            g.strokeStyle = colAt((s0 + s1) / 2 / NP); g.beginPath();
            trails.forEach(function (i) {
              var p = setA[i]; g.moveTo(p[s0][0], p[s0][1]);
              for (var q = s0 + 1; q <= end; q++) g.lineTo(p[q][0], p[q][1]);
              if (part) { var e = posAt(p, S.trail); g.lineTo(e[0], e[1]); }
            });
            g.stroke();
          }
          g.globalAlpha = S.trailAlpha; g.fillStyle = css(CN);
          trails.forEach(function (i) { var p = setA[i]; g.beginPath(); g.arc(p[0][0], p[0][1], 4.6, 0, 6.2832); g.fill(); });
          g.globalAlpha = 1;
        }
        drawSet(S.set, S.t, S.alpha, true);
        // ring the trajectory ends so each destination reads clearly
        if (S.trail > 0) {
          g.globalAlpha = S.trailAlpha; g.fillStyle = css(CD); g.strokeStyle = DL.css('--surface'); g.lineWidth = 2;
          trails.forEach(function (i) { var e = posAt(setA[i], Math.min(1, S.trail)); g.beginPath(); g.arc(e[0], e[1], 5.2, 0, 6.2832); g.fill(); g.stroke(); });
          g.globalAlpha = 1;
        }
      }
      readColours();
      DL.onTheme(function () { readColours(); draw(); });

      var cur = 0, tw = null;
      function ease(p) { return DL.ease(K.clamp(p, 0, 1)); }
      function rest(s) {
        S.old = null; S.oldAlpha = 0; S.alpha = 1;
        S.set = s === 3 ? setB : setA;
        S.t = s >= 1 ? 1 : 0;
        S.trail = s === 2 ? 1 : 0; S.trailAlpha = 1;
      }
      function run(d, f) { var h = { done: false }; var t = DL.tween(d, f, function () { h.done = true; }); h.stop = function () { t.stop(); h.done = true; }; return h; }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return; // same step requested again while its motion runs: let it finish
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          rest(s);
          if (s === 1 && was === 0) {
            S.t = 0; draw();
            tw = run(2800, function (p) { S.t = ease(p); draw(); });
          } else if (s === 2 && was === 1) {
            S.trail = 0; draw();
            tw = run(1800, function (p) { S.trail = Math.max(0.001, ease(p)); draw(); });
          } else if (s === 3 && was === 2) {
            // the trails and the landed points fade out while the fresh noise fades in, then the new points travel
            S.old = setA; S.t = 0; S.alpha = 0; S.trail = 1;
            draw();
            tw = run(3400, function (p) {
              var a = K.clamp(p / 0.2, 0, 1);
              S.oldAlpha = 1 - a; S.trailAlpha = 1 - a; S.alpha = a;
              if (a >= 1) { S.old = null; S.trail = 0; }
              S.t = ease((p - 0.22) / 0.78);
              draw();
            });
          } else draw();
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
