/* anim-s37-guidance: classifier-free guidance on the exact 3-class toy, then real SiT-XL/2 samples across w.
 * Toy: FM.mix.blobs3, class c = 2 (top). At x_t = (1.4, 0.5), t = 0.3: v_null = FM.vel(.., null), v_c = FM.vel(.., 2),
 * guided v = FM.velCFG(.., 2, w). Arrows are drawn at 0.6x the velocity (tips are collinear, as the formula says).
 * Particles: 300 noise points (FM.sampleNoise(300, 'g37')) carried by the exact guided field (RK4, 40 steps, t: 0 -> 0.995).
 * Real: assets/img/run2/cfg_w{1,1.5,2.5,4,7}_s{0,1}.jpg (run 2026-11-21, SiT-XL/2, class 281, 32 Euler steps, w = 1 = conditional).
 * Steps: 0 two arrows · 1 the guided arrow (w: 1 -> 3) · 2 particles, w = 1 · 3 particles, w = 3 · 4 the real images. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 600, PS = 560, RG = [-2.5, 2.5, -1.9, 3.1];
  var XC = (W - PS) / 2, XL = 0;                  // toy box x: centred (steps 0-3), left (step 4)
  var T = 0.3, PT = [1.4, 0.5], C = 2, WG = 3, AS = 0.6;
  var WS = [1, 1.5, 2.5, 4, 7], IS = 150, IG = 10, IX = 604, IY = 130;
  K.register('s37-guidance', {
    steps: 5,
    size: [W, H],
    captions: [
      'At <span class="c-xt">x<sub>t</sub></span>: the arrow without the prompt (∅) and with it (<span class="c-cond">c</span>)',
      'Exaggerate the difference: <span class="c-w">w = 3</span>',
      'Sampling with <span class="c-w">w = 1</span>: the plain conditional model',
      'With <span class="c-w">w = 3</span>: samples crowd into the core of the class',
      'A real model: larger <span class="c-w">w</span>, more “cat”, less variety'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix.blobs3;
      var box = K.box(R, XC, 0, PS, PS, '');
      box.style.transition = 'left 1.1s cubic-bezier(.4,0,.2,1)';
      var P = DL.plot(box, 0, 0, PS, PS, RG);
      var data = FM.sampleData(mix, 600, 'g37d');
      var vu = FM.vel(mix, PT[0], PT[1], T, null), vc = FM.vel(mix, PT[0], PT[1], T, C);
      function tip(v) { return [PT[0] + AS * v[0], PT[1] + AS * v[1]]; }
      function guided(w) { return [vu[0] + w * (vc[0] - vu[0]), vu[1] + w * (vc[1] - vu[1])]; }
      var noise = FM.sampleNoise(300, 'g37');
      function paths(w) { return noise.map(function (p) { return FM.rk4(function (x, y, t) { return FM.velCFG(mix, x, y, t, C, w); }, p, 40, 0, 0.995); }); }
      var PATHS = { 1: paths(1), 3: paths(WG) };

      // HTML labels inside the toy box
      var big = 'font-size:34px';
      function at(p) { return [P.X(p[0]), P.Y(p[1])]; }
      var q = at(PT);
      var lx = K.label(box, q[0] + 22, q[1] + 26, '<span class="c-xt an-b" style="' + big + '">x<sub>t</sub></span>', '', 'l');
      var tu = at(tip(vu)), tc = at(tip(vc));
      var lu = K.label(box, (q[0] + tu[0]) / 2 + 8, (q[1] + tu[1]) / 2 + 30, '<span class="an-muted an-b" style="' + big + '">v<sub>∅</sub></span>', '', 'c');
      var halo = ';text-shadow:0 0 4px var(--surface),0 0 8px var(--surface),0 0 12px var(--surface)';
      var lc = K.label(box, tc[0] - 16, tc[1] + 2, '<span class="c-cond an-b" style="' + big + halo + '">v<sub>c</sub></span>', '', 'r');
      var lw = K.label(box, 0, 0, '', 'an-b', 'r');
      var lcls = K.label(box, P.X(-1.0), P.Y(1.05), '<span class="c-cond an-b" style="font-size:28px">class c</span>', '', 'r');
      var lwp = K.label(box, PS - 22, 34, '', 'an-b', 'r');
      [lx, lu, lc, lw, lwp].forEach(function (e) { e.style.transition = 'opacity .5s'; });

      // real images (right), revealed on the last step
      var real = K.box(R, 0, 0, W, H, '');
      var imgs = [];
      WS.forEach(function (w, i) {
        var x = IX + i * (IS + IG);
        var l = K.label(real, x + IS / 2, IY - 26, '<span class="c-w an-b" style="font-size:30px">w = ' + w + '</span>', '', 'c');
        var col = [l];
        [0, 1].forEach(function (s) {
          var im = K.h('img', { class: 'an-abs', src: 'assets/img/run2/cfg_w' + w + '_s' + s + '.jpg', alt: 'SiT-XL/2 sample, w = ' + w + ', seed ' + s }, real);
          K.pos(im, x, IY + s * (IS + IG), IS, IS);
          im.style.border = '4px solid var(--c-data)'; im.style.borderRadius = '10px'; im.style.boxSizing = 'border-box';
          col.push(im);
        });
        imgs.push(col);
      });
      var run = K.label(real, IX + (5 * IS + 4 * IG) / 2, IY + 2 * IS + IG + 30, 'run 2026-11-21 · SiT-XL/2 · class “tabby cat” · 32 Euler steps', 'an-tiny an-muted an-mono', 't');
      imgs.forEach(function (col) { col.forEach(function (e) { e.style.transition = 'opacity .6s, transform .6s'; }); });
      run.style.transition = 'opacity .6s';

      // animated state: ar (arrows 0..1), w (guided arrow, 0 = hidden), pw (particle field: 1 | 3 | 0), pt (particle time 0..1)
      var REST = [
        { ar: 1, g: 0, w: 1, pw: 0, pt: 0 },
        { ar: 1, g: 1, w: WG, pw: 0, pt: 0 },
        { ar: 0, g: 0, w: WG, pw: 1, pt: 1 },
        { ar: 0, g: 0, w: WG, pw: 3, pt: 1 },
        { ar: 0, g: 0, w: WG, pw: 3, pt: 1 }
      ];
      function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
      function sub(p, a, b) { return K.clamp((p - a) / (b - a), 0, 1); }
      var SCRIPT = [
        null,
        { dur: 1800, f: function (p) { var S = copy(REST[0]); S.g = sub(p, 0, 0.15); S.w = 1 + (WG - 1) * DL.ease(sub(p, 0.12, 1)); return S; } },
        { dur: 3000, f: function (p) { var S = copy(REST[1]); S.ar = 1 - sub(p, 0, 0.15); S.g = S.ar; S.pw = 1; S.pt = DL.ease(sub(p, 0.12, 1)); return S; } },
        { dur: 3000, f: function (p) { var S = copy(REST[2]); S.pw = 3; S.pt = DL.ease(sub(p, 0.08, 1)); return S; } }
      ];
      var S = copy(REST[0]), cur = -1, anim = null;

      function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map(function (h) { return h + h; }).join(''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
      function lerpC(a, b, u) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * u); }).join(',') + ')'; }
      function draw() {
        var g = P.g, mu = DL.css('--muted'), cc = DL.css('--c-cond'), cw = DL.css('--c-w'), cx = DL.css('--c-xt');
        P.clear();
        g.save(); g.strokeStyle = DL.css('--line'); g.lineWidth = 1.5; g.beginPath();
        if (g.roundRect) g.roundRect(0.75, 0.75, PS - 1.5, PS - 1.5, 14); else g.rect(0.75, 0.75, PS - 1.5, PS - 1.5);
        g.stroke(); g.restore();
        var fade = S.pw ? 0.6 : 1;
        P.dots(data.filter(function (p) { return p[2] !== C; }), mu, 3, 0.22 * fade);
        P.dots(data.filter(function (p) { return p[2] === C; }), cc, 3, 0.4 * fade);
        if (S.ar > 0) {
          g.globalAlpha = S.ar;
          var a = tip(vu), b = tip(vc);
          P.arrow(PT[0], PT[1], a[0] - PT[0], a[1] - PT[1], mu, 6, 22);
          P.arrow(PT[0], PT[1], b[0] - PT[0], b[1] - PT[1], cc, 6, 22);
          if (S.g > 0) {
            var e = tip(guided(S.w));
            g.globalAlpha = S.g * S.ar;
            P.line([a, e], cw, 2.5, 0.8 * S.g * S.ar, [8, 7]);
            g.globalAlpha = S.g * S.ar;
            P.arrow(PT[0], PT[1], e[0] - PT[0], e[1] - PT[1], cw, 7, 26);
          }
          g.globalAlpha = S.ar; g.fillStyle = cx;
          g.beginPath(); g.arc(P.X(PT[0]), P.Y(PT[1]), 12, 0, 6.2832); g.fill();
          g.lineWidth = 3; g.strokeStyle = DL.css('--surface'); g.stroke();
          g.globalAlpha = 1;
        }
        if (S.pw) {
          var cn = hex(DL.css('--c-noise')), ct = hex(cx), cd = hex(DL.css('--c-data'));
          var col = S.pt < 0.5 ? lerpC(cn, ct, S.pt * 2) : lerpC(ct, cd, (S.pt - 0.5) * 2);
          P.dots(PATHS[S.pw].map(function (path) { return FM.at(path, S.pt); }), col, 3.6, 0.85);
        }
        // labels
        lx.style.opacity = S.ar; lu.style.opacity = S.ar; lc.style.opacity = S.ar;
        var e2 = at(tip(guided(S.w)));
        K.pos(lw, e2[0] - 20, e2[1] + 6);
        lw.inner.innerHTML = '<span class="c-w" style="' + big + '">w = ' + S.w.toFixed(1) + '</span>';
        lw.style.opacity = S.g * S.ar;
        lwp.inner.innerHTML = S.pw ? '<span class="c-w" style="font-size:38px">w = ' + S.pw + '</span>' : '';
        lwp.style.opacity = S.pw ? 1 : 0;
      }
      DL.onTheme(draw);

      function show(s, animate) {
        box.style.left = (s >= 4 ? XL : XC) + 'px';
        imgs.forEach(function (col, i) {
          col.forEach(function (e) {
            e.style.transitionDelay = (s >= 4 && animate) ? (0.6 + 0.22 * i) + 's' : '0s';
            K.vis(e, s >= 4);
            e.style.transform = s >= 4 ? 'none' : 'translateY(14px)';
          });
        });
        run.style.transitionDelay = (s >= 4 && animate) ? '1.6s' : '0s';
        K.vis(run, s >= 4);
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var prev = cur; cur = s;
          show(s, s === prev + 1);
          if (s === prev + 1 && SCRIPT[s]) {
            var sc = SCRIPT[s];
            anim = DL.tween(sc.dur, function (p) { S = sc.f(p); draw(); });
          } else { S = copy(REST[s]); draw(); }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
