/* anim-s24-inversion: run the film backwards, on OUR FLUX.1 [dev] run (FLUX-REPORT §E4).
 * Top row: the real inversion path of the beagle photo, 50 steps, g = 1, prompt "a photograph of a beagle puppy on
 * green grass": decoded x_t at t = 1.00, 0.74, 0.50, 0.26 and, at t = 0, the inverted noise itself (latent channels
 * 0-2 shown as RGB, std 0.98). Bottom: forwards again from that noise (same N = 50) → another dog, 12.1 dB; the same
 * round trip with guidance 3.5 → 8.6 dB. Last step: a FLUX-generated image comes back at 21.7 dB.
 * PSNR is vs the VAE reconstruction of the photo (beagle_vae.png). All values: FLUX-REPORT.md §E4 / FLUX-MANIFEST.json.
 * Steps: 0 photo · 1 backwards to its noise · 2 forwards again · 3 with guidance 3.5 · 4 a generated image. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 720;
  var F = 196, G = 44, X0 = (W - (5 * F + 4 * G)) / 2, FY = 92;
  var P = 'assets/media/flux/';
  var PATH = [
    { f: 'E4_beagle_inverted_noise_N50_g1_latentch012.jpg', l: '<span class="c-noise">its noise · t = 0</span>', col: '--c-noise' },
    { f: 'E4_beagle_invpath_N50_g1_t0.26.jpg', l: '<span class="c-xt">t = 0.26</span>', col: '--c-xt' },
    { f: 'E4_beagle_invpath_N50_g1_t0.50.jpg', l: '<span class="c-xt">t = 0.50</span>', col: '--c-xt' },
    { f: 'E4_beagle_invpath_N50_g1_t0.74.jpg', l: '<span class="c-xt">t = 0.74</span>', col: '--c-xt' },
    { f: 'E4_beagle_invpath_N50_g1_t1.00.jpg', l: '<span class="c-data"><b>photo · t = 1</b></span>', col: '--c-data' }
  ];
  var RY = 404, RF = 196;

  K.register('s24-inversion', {
    steps: 5,
    size: [W, H],
    captions: [
      'A real photo is a point at <span class="c-data">t = 1</span>',
      'Run the ODE backwards, t: 1 → 0: we reach <span class="c-noise">its noise</span>',
      'Forwards again from that noise: <b>another dog</b>',
      'With guidance 3.5: even further away',
      'On a real photo, the full round trip fails'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function cx(i) { return X0 + i * (F + G) + F / 2; }
      function frame(src, x, y, s, col, dashed) {
        var d = K.h('img', { class: 'an-abs', src: P + src, alt: '' }, R);
        K.pos(d, x, y, s, s);
        d.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(' + col + ')';
        d.style.borderRadius = '12px'; d.style.objectFit = 'cover'; d.style.background = 'var(--surface)';
        return d;
      }
      function lab(x, y, html, size, anchor) { var l = K.label(R, x, y, html, '', anchor || 'c'); l.inner.style.fontSize = (size || 24) + 'px'; return l; }

      // equation and the backward arrow
      var eq = lab(W / 2, 26, '<span class="c-xt">x</span> ← <span class="c-xt">x</span> − Δt · <span class="c-v">v<sub>θ</sub></span>(<span class="c-xt">x</span>, <span class="c-t">t</span>)', 30);
      var back = K.path(svg, K.line(cx(4), 68, cx(0) + 6, 68), { color: '--c-xt', width: 4, arrow: true, arrowSize: 18 });
      var backL = lab(W - X0 + 16, 68, '<span class="c-t">t: 1 → 0</span>', 24, 'l');

      // the path (left = noise, right = photo)
      var fr = PATH.map(function (p, i) {
        var im = frame(p.f, X0 + i * (F + G), FY, F, p.col, false);
        var l = lab(cx(i), FY + F + 24, p.l, 24);
        return { im: im, l: l };
      });
      var std = lab(cx(0), FY + F + 52, '<span class="an-muted">std 0.98, like noise</span>', 21);
      var slot = K.box(R, X0, FY, F, F, ''); slot.style.border = '3px dashed var(--c-noise)'; slot.style.borderRadius = '12px';
      var q = lab(cx(0), FY + F / 2, '<span class="c-noise" style="font-size:64px;font-weight:700">?</span>', 26);

      // forwards again: from the noise, along the bottom of the row, down into the round trip (under the photo)
      var AY = FY + F + 92;
      var fwd = K.path(svg, 'M' + cx(0) + ',' + (FY + F + 72) + ' L' + cx(0) + ',' + AY + ' L' + (cx(4) - 26) + ',' + AY +
        ' Q' + cx(4) + ',' + AY + ' ' + cx(4) + ',' + (AY + 26) + ' L' + cx(4) + ',' + (RY - 6), { color: '--c-xt', width: 4, arrow: true, arrowSize: 18 });
      var fwdL = lab(cx(1) + 10, AY + 22, '<span class="c-t">t: 0 → 1</span>', 24, 'tl');
      var br = K.path(svg, 'M' + cx(3) + ',' + AY + ' L' + cx(3) + ',' + (RY - 6), { color: '--c-w', width: 4, arrow: true, arrowSize: 18 });

      // the round trips
      var rec1 = frame('E4_beagle_recon_N50_g1.jpg', cx(4) - RF / 2, RY, RF, '--c-data', true);
      var rec2 = frame('E4_beagle_recon_N50_g3.5.jpg', cx(3) - RF / 2, RY, RF, '--c-data', true);
      var db1 = lab(cx(4), RY + RF + 6, '<b style="font-size:46px">12.1 dB</b><br><span class="an-muted">g = 1</span>', 24, 't'); db1.inner.style.textAlign = 'center'; db1.inner.style.lineHeight = '1.1';
      var db2 = lab(cx(3), RY + RF + 6, '<b style="font-size:46px">8.6 dB</b><br><span class="c-w">g = 3.5</span>', 24, 't'); db2.inner.style.textAlign = 'center'; db2.inner.style.lineHeight = '1.1';
      var psnrL = lab(cx(3) - RF / 2 - 28, RY + RF + 32, '<span class="an-muted">PSNR vs the photo</span>', 24, 'r');

      // last step: an image FLUX generated itself
      var gen = lab(X0, RY + 90, '<b style="font-size:56px">21.7 dB</b><br><span class="an-muted">same round trip on an image<br>FLUX generated itself</span>', 24, 'l');
      gen.inner.style.lineHeight = '1.25';

      var cap = lab(X0, RY + RF - 8, '<div class="media-cap" style="margin:0;text-align:left">photo: Evin Ng / Pexels · our run · FLUX.1 [dev], 50 steps</div>', 17, 'l');

      var cur = -1;
      return {
        update: function (s) {
          var stagger = (s === 1 && cur === 0);
          fr.forEach(function (o, i) {
            var on = i === 4 || s >= 1;
            var d = stagger && i < 4 ? ((3 - i) * 0.45 + 0.25) + 's' : '0s';
            o.im.style.transitionDelay = d; o.l.style.transitionDelay = d;
            K.vis(o.im, on); K.vis(o.l, on);
          });
          std.style.transitionDelay = stagger ? '1.9s' : '0s';
          back.style.transitionDuration = stagger ? '1.8s' : '';
          K.vis(eq, s >= 1); K.draw(back, s >= 1); K.vis(backL, s >= 1); K.vis(std, s >= 1);
          K.vis(slot, s === 0); K.vis(q, s === 0);
          var fwdNow = (s === 2 && cur === 1);
          fwd.style.transitionDuration = fwdNow ? '1.4s' : '';
          rec1.style.transitionDelay = db1.style.transitionDelay = psnrL.style.transitionDelay = fwdNow ? '1.2s' : '0s';
          K.draw(fwd, s >= 2); K.vis(fwdL, s >= 2); K.vis(rec1, s >= 2); K.vis(db1, s >= 2); K.vis(psnrL, s >= 2);
          var brNow = (s === 3 && cur === 2);
          rec2.style.transitionDelay = db2.style.transitionDelay = brNow ? '0.6s' : '0s';
          K.draw(br, s >= 3); K.vis(rec2, s >= 3); K.vis(db2, s >= 3);
          K.vis(gen, s >= 4);
          K.vis(cap, true);
          cur = s;
        }
      };
    }
  });
})();
