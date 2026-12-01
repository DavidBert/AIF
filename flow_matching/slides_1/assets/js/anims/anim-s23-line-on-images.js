/* anim-s23-line-on-images: the straight line on the cat, exact pixel arithmetic in the browser.
 * Deck convention: t = 0 noise x0 (blue), t = 1 image x1 (gold); x_t = (1 - t) x0 + t x1; v = x1 - x0 (shown x0.35, grey = 0).
 * Adapted from ref/anims/anim-fm-line.js (opposite direction there; DDPM plot dropped).
 * Steps: 0 the two ends · 1 the three in-between frames · 2 the velocity image + arrow across the row
 *        · 3 one larger frame sweeps x_t continuously from t = 0 to 1 (rests at t = 0.6). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650, S = 220, G = 52, X0 = (W - (5 * S + 4 * G)) / 2, Y0 = 6;
  var TS = [0, 0.25, 0.5, 0.75, 1], VSC = 0.35, TREST = 0.6;
  K.register('s23-line-on-images', {
    steps: 4,
    size: [W, H],
    captions: [
      'Two ends: <span class="c-noise">noise x<sub>0</sub></span> at t = 0, <span class="c-data">image x<sub>1</sub></span> at t = 1',
      '<span class="c-xt">x<sub>t</sub></span> = (1 − t) · <span class="c-noise">noise</span> + t · <span class="c-data">image</span>: a cross-fade',
      'The velocity is an image too, the <b>same</b> at every t',
      'Every pixel moves in a straight line, at constant speed'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var cx = function (i) { return X0 + i * (S + G) + S / 2; };
      var cols = TS.map(function (t, i) {
        var c = DL.canvas(R, X0 + i * (S + G), Y0, S, '');
        c.style.border = '5px solid ' + (i === 0 ? 'var(--c-noise)' : i === 4 ? 'var(--c-data)' : 'var(--c-xt)');
        c.style.borderRadius = '12px';
        var txt = i === 0 ? '<span class="c-noise">t = 0 · x<sub>0</sub></span>' : i === 4 ? '<span class="c-data">t = 1 · x<sub>1</sub></span>' : '<span class="c-xt">t = ' + t + '</span>';
        var l = K.label(R, cx(i), Y0 + S + 28, txt, 'an-b', 'c');
        return { c: c, l: l };
      });
      var AY = Y0 + S + 72;
      var arr = K.path(svg, K.line(cx(0), AY, cx(4) + 6, AY), { color: '--c-v', width: 6, arrow: true, arrowSize: 22 });
      var knob = K.s('circle', { cx: cx(0), cy: AY, r: 13, style: 'fill:var(--c-xt);stroke:var(--surface);stroke-width:3;transition:none' }, svg);
      var BY = AY + 24, BS = 260;
      var vx = cx(1) - BS / 2;
      var vc = DL.canvas(R, vx, BY, BS, ''); vc.style.border = '5px solid var(--c-v)'; vc.style.borderRadius = '12px';
      var vl = K.label(R, vx - 30, BY + BS / 2, '<span class="c-v an-b" style="font-size:36px">v = x<sub>1</sub> − x<sub>0</sub></span><br><span class="an-muted an-tiny">grey = 0 (shown ×0.35)</span>', '', 'r');
      vl.inner.style.textAlign = 'right';
      var sx = cx(3) - BS / 2;
      var sc = DL.canvas(R, sx, BY, BS, ''); sc.style.border = '5px solid var(--c-xt)'; sc.style.borderRadius = '12px';
      var sl = K.label(R, sx + BS + 30, BY + BS / 2, '', 'an-b', 'l');
      [vc, sc].concat(cols.map(function (o) { return o.c; })).forEach(function (c) { c.style.transition = 'opacity .7s'; });
      sl.style.transition = 'none';

      var img = null, eps = null, vel = null, T = TREST, anim = null, cur = -1;
      function paintSweep() {
        sl.inner.innerHTML = '<span class="c-xt" style="font-size:40px">x<sub>t</sub></span><br><span class="c-t" style="font-size:40px">t = ' + T.toFixed(2) + '</span>';
        var kx = cx(0) + (cx(4) - cx(0)) * T;
        knob.setAttribute('cx', kx);
        if (img) DL.paint(sc, img, [[1 - T, eps], [T, img.px]]);
      }
      DL.cat(function (im) {
        img = im; var n = im.w * im.h * 3;
        eps = DL.noise(n, 'cat-eps'); vel = new Float32Array(n);
        for (var i = 0; i < n; i++) vel[i] = im.px[i] - eps[i];
        TS.forEach(function (t, i) { DL.paint(cols[i].c, im, [[1 - t, eps], [t, im.px]]); });
        DL.paintSigned(vc, im, vel, VSC);
        paintSweep();
      });
      function show(s) {
        cols.forEach(function (o, i) {
          var on = i === 0 || i === 4 || s >= 1, d = on && i > 0 && i < 4 && s === 1 && cur === 0 ? (i * 0.35) + 's' : '0s';
          o.c.style.transitionDelay = d; o.l.style.transitionDelay = d;
          K.vis(o.c, on); K.vis(o.l, on);
        });
        K.draw(arr, s >= 2); K.vis(vc, s >= 2); K.vis(vl, s >= 2);
        K.vis(sc, s >= 3); K.vis(sl, s >= 3); K.vis(knob, s >= 3);
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          show(s);
          if (s === 3 && cur === 2) {
            T = 0; paintSweep();
            anim = DL.tween(4600, function (p) {
              T = p < 0.78 ? DL.ease(K.clamp(p / 0.74, 0, 1)) : 1 - (1 - TREST) * DL.ease(K.clamp((p - 0.82) / 0.18, 0, 1));
              paintSweep();
            });
          } else { T = TREST; paintSweep(); }
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
