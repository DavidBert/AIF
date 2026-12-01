/* anim-s29-quiz: one giant Euler step from pure noise. Left: a noise image x0 (exact Gaussian pixels, same as slides 23/27).
 * Right: a "?" slot; on the click a point jumps along the arrow in one step and the REAL SiT-XL/2 output with 1 Euler step
 * (assets/img/run/sit_N1.jpg, run 2026-11-20) fades in. The anim also toggles .revealed on the slide (marks answer C).
 * Steps: 0 question · 1 reveal */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 380, S = 300, Y0 = 20, CY = Y0 + S / 2, NX = 196, RX = 912;
  K.register('s29-quiz', {
    steps: 2,
    size: [W, H],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var cN = DL.canvas(R, NX, Y0, S, ''); cN.style.border = '5px solid var(--c-noise)'; cN.style.borderRadius = '14px';
      K.label(R, NX + S / 2, Y0 + S + 34, '<span class="c-noise">pure noise x<sub>0</sub></span>', 'an-b', 'c').inner.style.fontSize = '28px';
      var A0 = NX + S + 26, A1 = RX - 26;
      K.path(svg, K.line(A0, CY, A1, CY), { color: '--c-mod', width: 4, arrow: true, arrowSize: 22 });
      var f = K.label(R, (A0 + A1) / 2, CY - 50, '<span class="c-data">x<sub>1</sub></span> ≈ <span class="c-noise">x<sub>0</sub></span> + 1 · <span class="c-mod">v<sub>θ</sub></span>(<span class="c-noise">x<sub>0</sub></span>, <span class="c-t">0</span>)', 'an-b', 'c');
      f.inner.style.fontSize = '34px';
      var f2 = K.label(R, (A0 + A1) / 2, CY + 44, 'one Euler step, Δt = 1', 'an-muted', 'c'); f2.inner.style.fontSize = '26px';
      // result slot
      var slot = K.box(R, RX, Y0, S, S, 'an-card'); slot.style.border = '5px dashed var(--c-data)'; slot.style.borderRadius = '14px';
      slot.style.background = 'var(--surface-2)';
      var q = K.label(R, RX + S / 2, CY, '?', 'an-b an-muted', 'c'); q.inner.style.fontSize = '120px';
      var im = K.h('img', { class: 'an-abs', src: 'assets/img/run/sit_N1.jpg', alt: 'SiT-XL/2 sample after one Euler step: a blurry brown average' }, R);
      K.pos(im, RX + 5, Y0 + 5, S - 10, S - 10); im.style.borderRadius = '9px'; im.style.transition = 'opacity 1s';
      var rl = K.label(R, RX + S / 2, Y0 + S + 34, 'run 2026-11-20 · SiT-XL/2 · 1 Euler step', 'an-mono an-muted', 'c'); rl.inner.style.fontSize = '20px';
      var dot = K.s('circle', { cx: A0, cy: CY, r: 14, style: 'fill:var(--c-xt);stroke:var(--surface);stroke-width:3;transition:none' }, svg);
      DL.cat(function (img) { DL.paint(cN, img, [[1, DL.noise(img.w * img.h * 3, 'cat-eps')]]); });
      var anim = null, cur = -1, slide = st.root.closest('.slide');
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          slide = slide || st.root.closest('.slide');
          if (slide) slide.classList.toggle('revealed', s >= 1);
          K.vis(rl, s >= 1); K.vis(q, s < 1);
          if (s === 1 && cur === 0) {
            im.style.opacity = 0; K.vis(dot, true); dot.setAttribute('cx', A0);
            anim = DL.tween(1000, function (p) { dot.setAttribute('cx', A0 + (A1 - A0) * DL.ease(p)); }, function () {
              K.vis(dot, false); im.style.opacity = 1;
            });
          } else { K.vis(dot, false); im.style.opacity = s >= 1 ? 1 : 0; }
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
