/* anim-s21-only-samples: the field is unknown; all we have are samples (noise blue, data gold, overlaid). We build
 * a path between a noise point and a data point (an interpolant x_t = a(t) x0 + b(t) x1), then take the simplest one.
 * Exact toy: noise = FM.sampleNoise(400), data = FM.sampleData(FM.mix.cat, 500). The greyed-out arrows are the
 * exact marginal field at t = 0.5 (FM.vel), blurred on purpose: "we do not know it".
 * The candidate paths are exact interpolants: (a, b) = (cos(pi t/2), sin(pi t/2)), ((1-t)^2, t^2), ((1-t)^3, t^3).
 * Steps: 0 clouds + blurred unknown field · 1 the field dissolves: only samples remain · 2 one pair lights up,
 *        three candidate interpolants with a travelling x_t · 3 the straight line (linear interpolant), others fade.
 * The pair (noise 382, data 275) is shared with slide 22. The line under the animation (.s21-line) follows the step. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 588, PS = 540, PX = (W - PS) / 2, PY = 4, RG = [-2.4, 2.4, -2.4, 2.4];
  var I0 = 382, I1 = 275, TREST = 0.5; // the highlighted pair (shared with slide 22)
  var AB = [
    function (t) { return [Math.cos(Math.PI * t / 2), Math.sin(Math.PI * t / 2)]; },
    function (t) { return [(1 - t) * (1 - t), t * t]; },
    function (t) { return [(1 - t) * (1 - t) * (1 - t), t * t * t]; }
  ];
  K.register('s21-only-samples', {
    steps: 4,
    size: [W, H],
    captions: [
      'The velocity field is <b>unknown</b>',
      'Remove the unknown: only the <b>samples</b> remain',
      'Build a path from noise to data: an <b>interpolant</b>',
      'Simplest choice: the <b>straight line</b>'
    ],
    build: function (st) {
      var R = st.root, mix = FM.mix.cat;
      var P = DL.plot(R, PX, PY, PS, PS, RG);
      var noise = FM.sampleNoise(400), data = FM.sampleData(mix, 500);
      var x0 = noise[I0], x1 = data[I1];
      var field = [];
      for (var i = -2; i <= 2.001; i += 0.5) for (var j = -2; j <= 2.001; j += 0.5) {
        var v = FM.vel(mix, i, j, 0.5), L = Math.hypot(v[0], v[1]) || 1, sc = 0.34 / L;
        field.push([i - v[0] * sc / 2, j - v[1] * sc / 2, v[0] * sc, v[1] * sc]);
      }
      function at(k, t) { var ab = AB[k](t); return [ab[0] * x0[0] + ab[1] * x1[0], ab[0] * x0[1] + ab[1] * x1[1]]; }
      var curves = AB.map(function (f, k) { var c = []; for (var n = 0; n <= 120; n++) c.push(at(k, n / 120)); return c; });
      var qL = K.label(R, PX - 46, PY + PS / 2, '<span class="an-muted">velocity field</span><br><span class="an-b an-muted" style="font-size:38px"><i>v</i>(x, t) = ?</span>', '', 'r');
      qL.inner.style.textAlign = 'right';
      var lg = K.box(R, PX + PS + 46, PY + PS / 2 - 50, 320, 100, '');
      lg.innerHTML = '<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px"><span style="width:16px;height:16px;border-radius:50%;background:var(--c-noise)"></span><span class="c-noise an-b">noise samples</span></div>' +
        '<div style="display:flex;align-items:center;gap:14px"><span style="width:16px;height:16px;border-radius:50%;background:var(--c-data)"></span><span class="c-data an-b">data samples</span></div>';
      var nt = K.box(R, PX + PS + 46, PY + PS / 2 + 84, 340, 80, '');
      nt.innerHTML = '<div class="an-muted" style="font-size:22px;line-height:1.45">starts at the <span class="c-noise">noise</span>,<br>ends at the <span class="c-data">data</span></div>';
      var px = function (p) { return [PX + P.X(p[0]), PY + P.Y(p[1])]; };
      var a0 = px(x0), a1 = px(x1);
      var l0 = K.label(R, a0[0] - 22, a0[1] + 6, '<span class="c-noise an-b" style="font-size:38px">x<sub>0</sub></span>', '', 'r');
      var l1 = K.label(R, a1[0] + 22, a1[1] - 6, '<span class="c-data an-b" style="font-size:38px">x<sub>1</sub></span>', '', 'l');
      [qL, l0, l1, nt].forEach(function (e) { e.style.transition = 'none'; });
      var line = st.root.closest('.slide'); line = line && line.querySelector('.s21-line');

      // state: fa field alpha, ca cloud alpha, pa/pb pair, cd curves drawn (0..1), tp point t, pv points visible,
      //        fd candidates faded (0..1), ln straight line drawn (0..1)
      var REST = [
        { fa: 1, ca: 0.42, pa: 0, pb: 0, cd: 0, tp: 0, pv: 0, fd: 0, ln: 0 },
        { fa: 0, ca: 0.8, pa: 0, pb: 0, cd: 0, tp: 0, pv: 0, fd: 0, ln: 0 },
        { fa: 0, ca: 0.3, pa: 1, pb: 1, cd: 1, tp: TREST, pv: 1, fd: 0, ln: 0 },
        { fa: 0, ca: 0.3, pa: 1, pb: 1, cd: 1, tp: TREST, pv: 1, fd: 1, ln: 1 }
      ];
      function sub(p, a, b) { return K.clamp((p - a) / (b - a), 0, 1); }
      function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
      var SCRIPT = [
        null,
        { dur: 1100, f: function (p) { var S = copy(REST[0]), e = DL.ease(p); S.fa = 1 - e; S.ca = 0.42 + (0.8 - 0.42) * e; return S; } },
        { dur: 2900, f: function (p) {
          var S = copy(REST[1]), e = DL.ease(sub(p, 0, 0.2));
          S.ca = 0.8 + (0.3 - 0.8) * e; S.pa = DL.ease(sub(p, 0, 0.12)); S.pb = DL.ease(sub(p, 0.08, 0.2));
          S.cd = sub(p, 0.22, 0.62); S.pv = S.cd > 0 ? 1 : 0;
          S.tp = p < 0.64 ? S.cd : TREST * DL.ease(sub(p, 0.66, 0.95));
          return S; } },
        { dur: 1600, f: function (p) {
          var S = copy(REST[2]); S.fd = DL.ease(sub(p, 0, 0.4)); S.ln = DL.ease(sub(p, 0.3, 0.95)); return S; } }
      ];
      var S = copy(REST[0]), cur = -1, anim = null;

      function draw() {
        var g = P.g, cn = DL.css('--c-noise'), cd = DL.css('--c-data'), cx = DL.css('--c-xt'), mu = DL.css('--muted');
        P.clear();
        g.save(); g.strokeStyle = DL.css('--line'); g.lineWidth = 1.5; g.beginPath();
        if (g.roundRect) g.roundRect(0.75, 0.75, PS - 1.5, PS - 1.5, 14); else g.rect(0.75, 0.75, PS - 1.5, PS - 1.5);
        g.stroke(); g.restore();
        P.dots(noise, cn, 3.2, S.ca); P.dots(data, cd, 3.2, S.ca);
        if (S.fa > 0.01) {
          g.save(); g.filter = 'blur(' + (3.5 + 5 * (1 - S.fa)).toFixed(1) + 'px)'; g.globalAlpha = 0.6 * S.fa;
          field.forEach(function (f) { P.arrow(f[0], f[1], f[2], f[3], mu, 3, 11); });
          g.restore();
        }
        var ka = 1 - 0.88 * S.fd; // candidates fade to almost nothing
        if (S.cd > 0) curves.forEach(function (c) {
          P.line(c.slice(0, Math.max(2, Math.round(S.cd * 120) + 1)), cx, 2.5, 0.6 * ka);
        });
        if (S.ln > 0) P.line([x0, FM.lerp(x0, x1, S.ln)], cx, 5, 0.7);
        [[x0, cn, S.pa], [x1, cd, S.pb]].forEach(function (q) {
          if (q[2] <= 0) return;
          g.globalAlpha = 0.25 * q[2]; g.fillStyle = q[1];
          g.beginPath(); g.arc(P.X(q[0][0]), P.Y(q[0][1]), 24 * q[2], 0, 6.2832); g.fill();
          g.globalAlpha = 1; g.beginPath(); g.arc(P.X(q[0][0]), P.Y(q[0][1]), 12 * q[2], 0, 6.2832); g.fill();
          g.lineWidth = 2.5; g.strokeStyle = DL.css('--surface'); g.stroke();
        });
        if (S.pv > 0 && S.tp > 0.001) AB.forEach(function (f, k) {
          var p = at(k, S.tp);
          g.globalAlpha = ka; g.fillStyle = cx;
          g.beginPath(); g.arc(P.X(p[0]), P.Y(p[1]), 8, 0, 6.2832); g.fill();
          g.lineWidth = 2; g.strokeStyle = DL.css('--surface'); g.stroke(); g.globalAlpha = 1;
        });
        l0.style.opacity = S.pa; l1.style.opacity = S.pb;
        nt.style.opacity = S.cd > 0 ? 1 : 0;
        qL.style.opacity = 0.35 + 0.65 * S.fa;
      }
      DL.onTheme(draw);
      return {
        update: function (s) {
          if (anim) anim.stop();
          var prev = cur; cur = s;
          if (line) line.setAttribute('data-st', s);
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
