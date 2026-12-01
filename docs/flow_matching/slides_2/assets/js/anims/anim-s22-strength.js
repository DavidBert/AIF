/* anim-s22-strength: quiz "how far back should we start?" on OUR FLUX.1 [dev] strength sweep (FLUX-REPORT §E2b).
 * Same input photo (inputs_beagle.jpg, Evin Ng / Pexels 8306128), same prompt "a watercolor painting of a beagle puppy
 * on green grass", guidance 3.5, 28-step default FLUX schedule. Start time t0 = first schedule time ≥ 1 − s
 * (FLUX-MANIFEST notes "start t="): s 0.85 → 0.1700, 0.87 → 0.1304, 0.905 → 0.0955, 0.96 → 0.0501, 1 → 0.
 * Seed 0 everywhere except s = 0.905 (seed 1: seed 0 had a painted signature, rejected).
 * Steps: 0 input + five hidden results with their t0 · 1 reveal, left to right · 2 what each one is
 *        · 3 the switch: between t0 = 0.13 and 0.095, two sampler steps apart. */
(function () {
  var K = window.AnimKit;
  var W = 1540, H = 520, IW = 220, IS = 230, G = 16, GI = 44, IY = 58;
  var F = 'assets/media/flux/E2b_beagle_';
  var RUNS = [
    { f: 's0.85_out', t: '0.17', s: '0.85', v: 'photo', c: 'an-muted' },
    { f: 's0.87_hi_out', t: '0.13', s: '0.87', v: 'photo', c: 'an-muted' },
    { f: 's0.905_hi_seed1_out', t: '0.095', s: '0.905', v: 'watercolour, pose kept', c: 'c-xt' },
    { f: 's0.96_hi_out', t: '0.05', s: '0.96', v: 'watercolour, freer', c: 'c-xt' },
    { f: 's1_out', t: '0', s: '1', v: 'a new image', c: 'an-muted' }
  ];
  function sx(k) { return k === 0 ? 30 : 30 + IW + GI + (k - 1) * (IS + G); }   // k = 0 input, 1..5 results
  K.register('s22-strength', {
    steps: 4,
    size: [W, H],
    captions: [
      'Same photo, same prompt, five start times: guess before the reveal',
      'Each run starts from the noised photo at its t₀',
      'Late starts keep the photo; early starts forget it',
      'The switch happens within two of the 28 steps'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function lab(x, y, html, cls) { return K.label(R, x, y, html, cls || 'an-small', 'c'); }
      /* input */
      var inp = K.h('img', { src: 'assets/media/flux/inputs_beagle.jpg', class: 'an-abs', alt: '' }, R);
      K.pos(inp, sx(0), IY + (IS - IW) / 2, IW, IW);
      inp.style.cssText += ';border:5px solid var(--muted);border-radius:14px;box-sizing:border-box;object-fit:cover';
      lab(sx(0) + IW / 2, IY - 26, '<span class="an-b">input</span>');
      K.label(R, sx(0) + IW / 2, IY + IS + 30, '<span class="media-cap" style="font-size:18px">photo: Evin Ng / Pexels</span>', '', 'c');
      /* results + covers */
      var slots = RUNS.map(function (r, i) {
        var x = sx(i + 1), cx = x + IS / 2;
        var im = K.h('img', { src: F + r.f + '.jpg', class: 'an-abs', alt: '' }, R);
        K.pos(im, x, IY, IS, IS);
        im.style.cssText += ';border:5px solid var(--c-data);border-radius:14px;box-sizing:border-box;object-fit:cover';
        var cov = K.box(R, x, IY, IS, IS, '');
        cov.style.cssText += ';border:5px dashed var(--c-data);border-radius:14px;background:var(--surface-2);box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:700;color:var(--muted)';
        cov.textContent = '?';
        cov.style.transitionDuration = '.6s';
        lab(cx, IY + IS + 32, '<span class="c-xt an-b" style="font-size:30px">t₀ = ' + r.t + '</span>', '');
        lab(cx, IY + IS + 66, '<span class="an-muted">strength ' + r.s + '</span>', 'an-tiny');
        var v = lab(cx, IY + IS + 108, '<span class="an-b ' + r.c + '">' + r.v + '</span>');
        return { im: im, cov: cov, v: v };
      });
      /* the switch (step 3): a line in the gap between t0 = 0.13 and 0.095 */
      var gx = sx(3) - G / 2;
      var sw = K.s('line', { x1: gx, y1: IY - 40, x2: gx, y2: IY + IS + 128, style: 'stroke:var(--fg);stroke-width:4;stroke-dasharray:10 8' }, svg);
      var swL = K.label(R, gx, IY - 28, '<span class="an-b" style="background:var(--bg);padding:0 12px">the switch</span>', 'an-small', 'c');
      K.label(R, (sx(1) + sx(5) + IS) / 2, H - 76, '<span class="media-cap" style="font-size:18px">our run · FLUX.1 [dev] · "a watercolor painting of a beagle puppy on green grass" · 28 steps</span>', '', 'c');
      var prev = -1;
      return function (s) {
        var fwd = s === 1 && prev === 0; prev = s;
        slots.forEach(function (o, i) {
          o.cov.style.transitionDelay = fwd ? (i * 0.45) + 's' : '0s';
          K.vis(o.cov, s < 1);
          K.vis(o.v, s >= 2);
        });
        K.vis(sw, s >= 3); K.vis(swL, s >= 3);
      };
    }
  });
})();
