/* anim-s22-straight-line: one pair (x0 noise, x1 data), the straight line x_t = (1 - t) x0 + t x1 and its
 * constant velocity v = x1 - x0. Exact: x0 = FM.sampleNoise(400)[382], x1 = FM.sampleData(FM.mix.cat, 500)[275]
 * (the pair of slide 21). v is drawn at TRUE scale (a parallel copy of the segment, shifted sideways); the small
 * arrow at x_t is one Euler step dt * v with dt = 0.3. ||v|| is computed from the pair.
 * Steps: 0 pick x0 · 1 pick x1 · 2 the line, x_t slides t = 0 -> 1, rests at t = 0.4 ·
 *        3 v at true scale + the step dt * v riding along x_t (t = 0 -> 0.7 -> 0.4). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 588, PS = 540, PX = (W - PS) / 2, PY = 4, RG = [-2.4, 2.4, -2.4, 2.4];
  var I0 = 382, I1 = 275, VS = 0.3, TREST = 0.4, OFF = 30;
  K.register('s22-straight-line', {
    steps: 4,
    size: [W, H],
    captions: [
      'Pick a random <span class="c-noise">noise point</span>',
      'Pick a random <span class="c-data">data point</span>, independently',
      'Join them with a straight line: <span class="c-xt">x<sub>t</sub></span> moves from noise to data',
      'True size of <span class="c-v">v</span>: the whole segment, the <b>same</b> at every t'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg, mix = FM.mix.cat;
      var P = DL.plot(R, PX, PY, PS, PS, RG);
      var noise = FM.sampleNoise(400), data = FM.sampleData(mix, 500);
      var x0 = noise[I0], x1 = data[I1], v = [x1[0] - x0[0], x1[1] - x0[1]];
      var px = function (p) { return [PX + P.X(p[0]), PY + P.Y(p[1])]; };
      var a0 = px(x0), a1 = px(x1), dL = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
      var dx = (a1[0] - a0[0]) / dL, dy = (a1[1] - a0[1]) / dL, nx = dy, ny = -dx; // n = up-left normal
      if (ny > 0) { nx = -nx; ny = -ny; }
      var big = 'font-size:38px';
      var l0 = K.label(R, a0[0] - 26, a0[1] + 10, '<span class="c-noise an-b" style="' + big + '">x<sub>0</sub></span>', '', 'r');
      var l1 = K.label(R, a1[0] + 26, a1[1] - 8, '<span class="c-data an-b" style="' + big + '">x<sub>1</sub></span>', '', 'l');
      var lt = K.label(R, 0, 0, '<span class="c-xt an-b" style="' + big + '">x<sub>t</sub></span>', '', 'c');
      var lv = K.label(R, 0, 0, '<span class="c-v an-b" style="font-size:30px">Δt · v</span><br><span class="an-muted" style="font-size:21px">Δt = ' + VS + '</span>', '', 'r');
      lv.inner.style.textAlign = 'right'; lv.inner.style.lineHeight = '1.15';
      // v at true scale: the segment shifted by OFF px to the right of the line
      var b0 = [a0[0] - nx * OFF, a0[1] - ny * OFF], b1 = [a1[0] - nx * OFF, a1[1] - ny * OFF];
      var bm = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2];
      var lV = K.label(R, bm[0] + 22, bm[1] + 20, '<span class="c-v an-b" style="' + big + '">v = x<sub>1</sub> − x<sub>0</sub></span>', '', 'l');
      var nv = Math.hypot(v[0], v[1]);
      // right: time bar
      var BX0 = PX + PS + 80, BX1 = BX0 + 300, BY = PY + PS / 2 + 20;
      var tb = K.s('g', {}, svg);
      K.s('line', { x1: BX0, y1: BY, x2: BX1, y2: BY, style: 'stroke:var(--line);stroke-width:6;stroke-linecap:round' }, tb);
      var tfill = K.s('line', { x1: BX0, y1: BY, x2: BX0, y2: BY, style: 'stroke:var(--c-xt);stroke-width:6;stroke-linecap:round;transition:none' }, tb);
      K.s('circle', { cx: BX0, cy: BY, r: 9, style: 'fill:var(--c-noise)' }, tb);
      K.s('circle', { cx: BX1, cy: BY, r: 9, style: 'fill:var(--c-data)' }, tb);
      var knob = K.s('circle', { cx: BX0, cy: BY, r: 15, style: 'fill:var(--c-xt);stroke:var(--surface);stroke-width:3;transition:none' }, tb);
      var tbl = K.box(R, BX0 - 40, BY + 26, 380, 40, '');
      tbl.innerHTML = '<span class="c-noise an-b" style="position:absolute;left:0;width:80px;text-align:center">0</span><span class="c-data an-b" style="position:absolute;left:300px;width:80px;text-align:center">1</span>';
      var tr = K.label(R, (BX0 + BX1) / 2, BY - 64, '', 'an-b', 'c');
      tr.inner.style.fontSize = '48px';
      var rd = K.box(R, BX0 - 40, BY + 96, 380, 110, '');
      rd.innerHTML = '<div style="text-align:center"><span class="c-v an-b" style="font-size:36px">‖v‖ = ' + nv.toFixed(2) + '</span><br>' +
        '<span class="an-muted" style="font-size:22px">the distance covered in one unit of time</span></div>';
      [lv, lV].forEach(function (e) { e.inner.style.textShadow = '0 0 5px var(--surface), 0 0 3px var(--surface), 0 0 2px var(--surface)'; });
      [lt, lv, lV, rd, tr, l0, l1].forEach(function (e) { e.style.transition = 'none'; });

      // state: p0, p1 (pick 0..1), ln (line drawn 0..1), xv (x_t shown 0..1), t, ar (arrow 0..1)
      var REST = [
        { p0: 1, p1: 0, ln: 0, xv: 0, t: 0, ar: 0 },
        { p0: 1, p1: 1, ln: 0, xv: 0, t: 0, ar: 0 },
        { p0: 1, p1: 1, ln: 1, xv: 1, t: TREST, ar: 0 },
        { p0: 1, p1: 1, ln: 1, xv: 1, t: TREST, ar: 1, vb: 1 }
      ];
      var NONE = { p0: 0, p1: 0, ln: 0, xv: 0, t: 0, ar: 0 };
      function sub(p, a, b) { return K.clamp((p - a) / (b - a), 0, 1); }
      function copy(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
      // forward animation INTO step s, p in [0, 1]
      var SCRIPT = [
        { dur: 900, f: function (p) { var S = copy(NONE); S.p0 = p; return S; } },
        { dur: 900, f: function (p) { var S = copy(REST[0]); S.p1 = p; return S; } },
        { dur: 4000, f: function (p) {
          var S = copy(REST[1]); S.ln = DL.ease(sub(p, 0, 0.2)); S.xv = sub(p, 0.18, 0.24);
          S.t = p < 0.78 ? DL.ease(sub(p, 0.24, 0.78)) : 1 - (1 - TREST) * DL.ease(sub(p, 0.82, 1)); return S; } },
        { dur: 4600, f: function (p) {
          var S = copy(REST[2]); S.vb = DL.ease(sub(p, 0, 0.2)); S.ar = sub(p, 0.2, 0.28);
          S.t = p < 0.42 ? TREST * (1 - DL.ease(sub(p, 0.28, 0.4))) : p < 0.84 ? 0.7 * DL.ease(sub(p, 0.42, 0.82)) : 0.7 - (0.7 - TREST) * DL.ease(sub(p, 0.86, 1));
          return S; } }
      ];
      var S = copy(NONE), cur = -1, anim = null;

      function dot(g, p, col, r, k) {
        g.globalAlpha = 0.22 * k; g.fillStyle = col;
        g.beginPath(); g.arc(P.X(p[0]), P.Y(p[1]), r * 2 * k, 0, 6.2832); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(P.X(p[0]), P.Y(p[1]), r * k, 0, 6.2832); g.fill();
        g.lineWidth = 3; g.strokeStyle = DL.css('--surface'); g.stroke();
      }
      function draw() {
        var g = P.g, cn = DL.css('--c-noise'), cd = DL.css('--c-data'), cx = DL.css('--c-xt'), cv = DL.css('--c-v');
        P.clear();
        g.save(); g.strokeStyle = DL.css('--line'); g.lineWidth = 1.5; g.beginPath();
        if (g.roundRect) g.roundRect(0.75, 0.75, PS - 1.5, PS - 1.5, 14); else g.rect(0.75, 0.75, PS - 1.5, PS - 1.5);
        g.stroke(); g.restore();
        P.dots(noise, cn, 3.2, 0.2); P.dots(data, cd, 3.2, 0.24);
        if (S.ln > 0) P.line([x0, FM.lerp(x0, x1, S.ln)], cx, 5, S.ar > 0 ? 0.45 : 0.7);
        if (S.p0 > 0) dot(g, x0, cn, 12, DL.ease(S.p0));
        if (S.p1 > 0) dot(g, x1, cd, 12, DL.ease(S.p1));
        var xt = FM.lerp(x0, x1, S.t);
        if (S.vb > 0) {
          // canvas px -> plot coordinates (the plot is square: RG on both axes)
          var u = function (X, Y) { return [RG[0] + (X - PX) / PS * (RG[1] - RG[0]), RG[3] - (Y - PY) / PS * (RG[3] - RG[2])]; };
          var s0 = u(b0[0], b0[1]), s1 = u(b1[0], b1[1]);
          g.globalAlpha = Math.min(1, S.vb * 3);
          P.arrow(s0[0], s0[1], (s1[0] - s0[0]) * S.vb, (s1[1] - s0[1]) * S.vb, cv, 6, 26);
          g.globalAlpha = 1;
        }
        if (S.ar > 0) {
          g.globalAlpha = S.ar;
          P.arrow(xt[0], xt[1], v[0] * VS, v[1] * VS, cv, 8, 28);
          g.globalAlpha = 1;
        }
        if (S.xv > 0) {
          g.globalAlpha = S.xv; g.fillStyle = cx;
          g.beginPath(); g.arc(P.X(xt[0]), P.Y(xt[1]), 14, 0, 6.2832); g.fill();
          g.lineWidth = 3; g.strokeStyle = DL.css('--surface'); g.stroke(); g.globalAlpha = 1;
        }
        // HTML parts
        var q = px(xt);
        var lo = S.ar > 0 ? -30 : 0; // x_t label steps back along the line to make room for the step label
        K.pos(lt, q[0] + nx * 44 + dx * lo, q[1] + ny * 44 + dy * lo); lt.style.opacity = S.xv;
        var m = px(FM.lerp(xt, [xt[0] + v[0] * VS, xt[1] + v[1] * VS], 0.6));
        K.pos(lv, m[0] + nx * 26, m[1] + ny * 26); lv.style.opacity = S.ar;
        lV.style.opacity = K.clamp((S.vb || 0) * 2 - 1, 0, 1); rd.style.opacity = lV.style.opacity;
        l0.style.opacity = S.p0; l1.style.opacity = S.p1;
        var bx = BX0 + (BX1 - BX0) * S.t;
        knob.setAttribute('cx', bx); tfill.setAttribute('x2', bx);
        tb.style.opacity = S.xv; tbl.style.opacity = S.xv; tr.style.opacity = S.xv;
        tr.inner.innerHTML = '<span class="c-t">t = ' + S.t.toFixed(2) + '</span>';
      }
      DL.onTheme(draw);
      return {
        update: function (s) {
          if (anim) anim.stop();
          var prev = cur; cur = s;
          if (s === prev + 1) {
            var sc = SCRIPT[s];
            anim = DL.tween(sc.dur, function (p) { S = sc.f(p); draw(); });
          } else { S = copy(REST[s]); draw(); }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
