/* anim-s26-limits: why training-free control is fragile, with three failures of OUR runs (FLUX.1 [dev], FLUX-REPORT).
 * Left: the input photo. Each click, a copy of the photo travels to its panel and cross-fades into what came out:
 *   1 full inversion round trip (N = 28, g = 1): another dog, PSNR 13.9 dB (E4_beagle_recon_N28_g1)
 *   2 FlowEdit (no inversion), prompt "… covered in snow": only a light frost on the lawn (E6_snow_flowedit)
 *   3 image-to-image, "watercolor" prompt: still a photo at t0 = 0.13, a painting at t0 = 0.095 (E2b, s = 0.87 / 0.905)
 *   4 the hand-over: "So: tell the network what you want" -> part 04. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 700, T = 216, TY = 110, F = 'assets/media/flux/';
  var X0 = 70, G1 = 84, G = 64, GI = 18;
  var P1 = X0 + T + G1, P2 = P1 + T + G, P3 = P2 + T + G, P3b = P3 + T + GI;
  var CAP = 'our run · FLUX.1 [dev]';

  K.register('s26-limits', {
    steps: 5,
    size: [W, H],
    captions: [
      'Our photo: where the training-free tricks broke',
      'Full round trip to noise: a different dog comes back',
      'Asked for snow: only a light frost',
      'Image-to-image: a photo at t₀ = 0.13, a painting at 0.095',
      'The network was never told what we want'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function pic(x, f, dashed) {
        var d = K.box(R, x, TY, T, T, ''); d.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(--c-data)'; d.style.borderRadius = '12px'; d.style.boxSizing = 'border-box'; d.style.overflow = 'hidden';
        var i = K.h('img', { src: F + f, alt: '' }, d); i.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
        return d;
      }
      function lab(x, y, html, size) { var l = K.label(R, x, y, html, '', 'c'); l.inner.style.fontSize = (size || 26) + 'px'; l.inner.style.lineHeight = '1.25'; l.inner.style.textAlign = 'center'; return l; }
      function cap(x, y, t) { return lab(x, y, '<div class="media-cap" style="margin:0">' + t + '</div>', 17); }
      // input
      var inp = pic(X0, 'inputs_beagle.jpg', false);
      var lIn = lab(X0 + T / 2, TY + T + 32, '<b class="c-data">our photo</b>');
      var cIn = cap(X0 + T / 2, TY + T + 66, 'photo: Evin Ng / Pexels');
      var sep = K.path(svg, K.line(X0 + T + G1 / 2, TY - 10, X0 + T + G1 / 2, TY + T + 90), { color: '--line', width: 2 });
      // 1 full inversion
      var a = pic(P1, 'E4_beagle_recon_N28_g1.jpg', true);
      var la = lab(P1 + T / 2, TY + T + 48, '<b>Full inversion:</b><br>another dog');
      var ca = cap(P1 + T / 2, TY + T + 122, CAP + '<br>N = 28 · PSNR 13.9 dB');
      // 2 FlowEdit snow
      var b = pic(P2, 'E6_snow_flowedit.jpg', true);
      var lb = lab(P2 + T / 2, TY + T + 48, '<b>“…in snow”:</b><br>a light frost');
      var cb = cap(P2 + T / 2, TY + T + 122, CAP + '<br>FlowEdit · 48 calls');
      // 3 image-to-image: two start times
      var c1 = pic(P3, 'E2b_beagle_s0.87_hi_out.jpg', true), c2 = pic(P3b, 'E2b_beagle_s0.905_hi_seed1_out.jpg', true);
      var lc = lab((P3 + P3b + T) / 2, TY + T + 48, '<b>Image-to-image:</b><br>all or nothing');
      var cc1 = lab(P3 + T / 2, TY - 26, '<span class="c-t">t₀ = 0.13</span>', 24), cc2 = lab(P3b + T / 2, TY - 26, '<span class="c-t">t₀ = 0.095</span>', 24);
      var cc = cap((P3 + P3b + T) / 2, TY + T + 122, CAP + '<br>same prompt, two start times');
      // hand-over
      var line = K.path(svg, K.line(W / 2 - 430, 520, W / 2 + 430, 520), { color: '--line', width: 2 });
      var so = lab(W / 2, 572, '<span style="font-weight:700">So: tell the network what you want</span> <span class="c-cond" style="font-weight:700">→ 04 · The input</span>', 44);
      // travelling copy of the photo
      var mv = K.box(R, X0, TY, T, T, ''); mv.style.border = '4px solid var(--c-xt)'; mv.style.borderRadius = '12px'; mv.style.boxSizing = 'border-box'; mv.style.overflow = 'hidden'; mv.style.zIndex = 4; mv.style.transition = 'none';
      var mvA = K.h('img', { src: F + 'inputs_beagle.jpg', alt: '' }, mv), mvB = K.h('img', { src: '', alt: '' }, mv);
      [mvA, mvB].forEach(function (i) { i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:none'; });
      var TARGET = { 1: [P1, 'E4_beagle_recon_N28_g1.jpg'], 2: [P2, 'E6_snow_flowedit.jpg'], 3: [P3b, 'E2b_beagle_s0.905_hi_seed1_out.jpg'] };
      var anim = null, cur = -1;
      function rest(s) {
        K.vis(mv, false);
        [a, la, ca].forEach(function (e) { K.vis(e, s >= 1); });
        [b, lb, cb].forEach(function (e) { K.vis(e, s >= 2); });
        [c1, c2, lc, cc1, cc2, cc].forEach(function (e) { K.vis(e, s >= 3); });
        K.vis(so, s >= 4); K.draw(line, s >= 4);
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          rest(s);
          if (TARGET[s] && cur === s - 1) {
            var tg = TARGET[s], el = s === 1 ? a : s === 2 ? b : c2;
            K.vis(el, false); if (s === 3) K.vis(c1, false);
            mvB.src = F + tg[1]; mvB.style.opacity = 0; K.pos(mv, X0, TY); K.vis(mv, true);
            anim = DL.tween(1600, function (p) {
              var e = DL.ease(p); K.pos(mv, X0 + (tg[0] - X0) * e, TY); mvB.style.opacity = K.clamp((p - 0.4) / 0.6, 0, 1);
              if (s === 3) K.vis(c1, p > 0.55);
              if (p >= 1) { K.vis(el, true); K.vis(c1, s >= 3); K.vis(mv, false); }
            });
          }
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
