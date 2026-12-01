/* anim-s21-img2img: image-to-image = SDEdit (Meng et al. 2021, arXiv:2108.01073), worked on OUR FLUX run.
 * Input: inputs_beagle.jpg (Evin Ng, Pexels 8306128). Output: E2b_beagle_s0.905_hi_seed1_out.jpg = FLUX.1 [dev], prompt
 * "a watercolor painting of a beagle puppy on green grass", strength s = 0.905 → start time t0 = 0.0955 (first
 * schedule time ≥ 1 − s on the 28-step shifted schedule), 21 network calls, seed 1, guidance 3.5 (FLUX-MANIFEST.json).
 * The noised start tile is COMPUTED HERE, exact pixel arithmetic on the 640 px photo (data URL, 21-img2img-media.js):
 *   x_t0 = (1 − t0)·ε + t0·x_input, ε ~ N(0, I) seeded, pixels in [−1, 1]  (the run itself mixes in latent space).
 * The output is revealed by a fade (we did not save this run's intermediate states).
 * Steps: 0 input photo + time bar · 1 push it back to t0 (animated) · 2 follow the flow with the new prompt → our output
 *        · 3 the SDEdit paper's own example, small: stroke painting → town. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1480, H = 650, T0 = 0.0955, N = 640;
  var TS = 310, TY = 44, XC = [250, 740, 1230];
  var AY = 462, AX0 = 110, AX1 = 1370;
  function X(t) { return AX0 + t * (AX1 - AX0); }
  var F = 'assets/media/flux/', R0 = 'assets/media/r/';
  K.register('s21-img2img', {
    steps: 4,
    size: [W, H],
    captions: [
      'Input: a photo. Goal: the same scene as a watercolour',
      'Push it back to <span class="c-xt an-b">t₀ = 0.095</span>: pure noise to us, still a layout to the model',
      'Follow <span class="c-v an-b">v<sub>θ</sub></span> from t₀ to 1 with the new prompt: same pose, a watercolour',
      'The same recipe in the SDEdit paper: colour strokes → a realistic town'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frame(el, border) {
        K.pos(el, null, null, TS, TS);
        el.style.cssText += ';border:' + border + ';border-radius:14px;box-sizing:border-box;object-fit:cover';
        return el;
      }
      function lab(x, y, html, cls) { return K.label(R, x, y, html, cls || 'an-small', 'c'); }
      /* ---- prompt (step 2) */
      var pr = lab(W / 2 + 245, TY - 24, '<span class="c-cond an-b">c</span> = <span class="c-cond">"a watercolor painting of a beagle puppy on green grass"</span>', 'an-tiny');
      /* ---- tiles */
      var inp = frame(K.h('img', { src: F + 'inputs_beagle.jpg', class: 'an-abs', alt: '' }, R), '5px solid var(--muted)');
      K.pos(inp, XC[0] - TS / 2, TY);
      var cN = frame(K.h('canvas', { class: 'an-abs' }, R), '5px solid var(--c-xt)'); cN.width = N; cN.height = N;
      cN.style.transition = 'none';
      var out = frame(K.h('img', { src: F + 'E2b_beagle_s0.905_hi_seed1_out.jpg', class: 'an-abs', alt: '' }, R), '5px solid var(--c-data)');
      K.pos(out, XC[2] - TS / 2, TY); out.style.transition = 'opacity 1.1s';
      var LY = TY + TS + 24, CY = LY + 27;
      lab(XC[0], LY, '<span class="an-b">input</span>');
      K.label(R, XC[0], CY, '<span class="media-cap" style="font-size:18px">photo: Evin Ng / Pexels</span>', '', 'c');
      var nL = lab(XC[1], LY, '<span class="c-xt an-b">x<sub>t₀</sub></span>');
      var nC = K.label(R, XC[1], CY, '<span class="media-cap" style="font-size:18px">computed here, pixel space</span>', '', 'c');
      var oL = lab(XC[2], LY, '<span class="c-data an-b">output</span>');
      var oC = K.label(R, XC[2], CY, '<span class="media-cap" style="font-size:18px">our run · FLUX.1 [dev] · t₀ = 0.095</span>', '', 'c');
      /* ---- arrows between the tiles */
      var MY = TY + TS / 2, a0 = XC[0] + TS / 2 + 14, a1 = XC[1] - TS / 2 - 14, b0 = XC[1] + TS / 2 + 14, b1 = XC[2] - TS / 2 - 14;
      var aN = K.path(svg, K.line(a0, MY, a1, MY), { color: '--c-noise', width: 4, arrow: true, arrowSize: 18 });
      var aNL = lab((a0 + a1) / 2, MY - 32, '<span class="c-noise an-b">add noise</span>');
      var aO = K.path(svg, K.line(b0, MY, b1, MY), { color: '--c-v', width: 4, arrow: true, arrowSize: 18 });
      var aOL = lab((b0 + b1) / 2, MY - 32, '<span class="c-v an-b">follow v<sub>θ</sub></span>');
      var aOL2 = lab((b0 + b1) / 2, MY + 32, '<span class="an-muted">21 steps</span>', 'an-tiny');
      /* ---- time bar */
      var band = K.s('rect', { x: X(0), y: AY - 10, width: X(T0) - X(0), height: 20, rx: 8, style: 'fill:var(--muted);opacity:0' }, svg);
      K.s('line', { x1: X(0), y1: AY, x2: X(1), y2: AY, style: 'stroke:var(--line);stroke-width:4' }, svg);
      K.s('circle', { cx: X(0), cy: AY, r: 10, style: 'fill:var(--c-noise)' }, svg);
      K.s('circle', { cx: X(1), cy: AY, r: 10, style: 'fill:var(--c-data)' }, svg);
      lab(X(0), AY + 32, '<span class="c-noise an-b">t = 0</span>');
      lab(X(1), AY + 32, '<span class="c-data an-b">t = 1</span>');
      var tick = K.s('line', { x1: X(T0), y1: AY - 16, x2: X(T0), y2: AY + 16, style: 'stroke:var(--c-xt);stroke-width:4' }, svg);
      var tickL = lab(X(T0) + 44, AY + 32, '<span class="c-xt an-b">t₀ = 0.095</span>');
      var knob = K.s('circle', { cx: X(1), cy: AY, r: 14, style: 'fill:var(--c-xt);stroke:var(--surface);stroke-width:3;transition:none' }, svg);
      /* ---- the paper's example, small (step 3) */
      var PW = 128, PH = 96, PY = 506, px0 = 820;
      var pS = K.h('img', { src: R0 + 'sdedit-town-stroke.jpg', class: 'an-abs', alt: '' }, R);
      K.pos(pS, px0, PY, PW, PH); pS.style.cssText += ';border:3px solid var(--muted);border-radius:8px;object-fit:cover';
      var pA = K.path(svg, K.line(px0 + PW + 12, PY + PH / 2, px0 + PW + 62, PY + PH / 2), { color: '--c-v', width: 3, arrow: true, arrowSize: 14 });
      var pO = K.h('img', { src: R0 + 'sdedit-town-output.jpg', class: 'an-abs', alt: '' }, R);
      K.pos(pO, px0 + PW + 74, PY, PW, PH); pO.style.cssText += ';border:3px solid var(--c-data);border-radius:8px;object-fit:cover';
      var pC = K.label(R, px0 - 18, PY + PH / 2, '<span class="media-cap" style="font-size:18px">SDEdit · Meng et al. 2021, t₀ = 0.5</span>', '', 'r');

      /* ---- pixels */
      var px = null, eps = DL.noise(N * N * 3, 's21-eps'), dims = { w: N, h: N };
      DL.loadPixels(window.FM2MEDIA['beagle-640.jpg'], function (d) { px = d.px; draw(); });
      var S = { a: 0, b: 0 };                 // a: noising progress 0..1, b: flow progress 0..1
      function draw() {
        var e = DL.ease(S.a), t = 1 - e * (1 - T0);
        K.pos(cN, XC[0] - TS / 2 + e * (XC[1] - XC[0]), TY);
        K.vis(cN, S.a > 0);
        if (px) DL.paint(cN, dims, [[1 - t, eps], [t, px]]);
        var tk = S.b > 0 ? T0 + DL.ease(S.b) * (1 - T0) : t;
        knob.setAttribute('cx', X(tk));
        K.vis(knob, S.a > 0);
      }
      var anim = null, cur = -1;
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          var n = s >= 1, o = s >= 2, q = s >= 3;
          K.draw(aN, n); K.vis(aNL, n); K.vis(nL, n); K.vis(nC, n); K.vis(tick, n); K.vis(tickL, n);
          band.style.opacity = n ? 0.35 : 0;
          K.draw(aO, o); K.vis(aOL, o); K.vis(aOL2, o); K.vis(out, o); K.vis(oL, o); K.vis(oC, o); K.vis(pr, o);
          [pS, pO, pC].forEach(function (e) { K.vis(e, q); }); K.draw(pA, q);
          S.a = n ? 1 : 0; S.b = o ? 1 : 0;
          if (s === 1 && from === 0) {
            S.a = 0.001; draw();
            anim = DL.tween(2000, function (p) { S.a = Math.max(0.001, p); draw(); });
          } else if (s === 2 && from === 1) {
            S.b = 0; draw();
            anim = DL.tween(1300, function (p) { S.b = p; draw(); });
          } else draw();
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
