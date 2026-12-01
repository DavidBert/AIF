/* anim-s24b-inv-vs-img2img: don't go all the way, invert a little (OUR FLUX.1 [dev] run, FLUX-REPORT §E5).
 * Left: the beagle photo; from the same start time t0 = 0.065 (index 9 of 50), forwards with the same prompt and g = 1:
 * from the inversion path (the photo's own x_t0) → 31.8 dB; from image-to-image (fresh random noise) → 14.9 dB.
 * Right: PSNR vs t0, both curves, drawn here from the REPORT table (9 start times, .041 … .501).
 * Last step: a new prompt (a ginger cat), t0 = 0.10, g = 3.5: inversion keeps the scene, image-to-image re-invents it.
 * PSNR is vs the VAE reconstruction of the photo (beagle_vae.png).
 * Steps: 0 photo + two routes · 1 inversion · 2 image-to-image · 3 the chart · 4 the cat edit. */
(function () {
  var K = window.AnimKit;
  var W = 1440, H = 720;
  var P = 'assets/media/flux/';
  var T0 = [0.041, 0.065, 0.082, 0.100, 0.130, 0.151, 0.255, 0.360, 0.501];
  var INV = [30.0, 31.8, 32.2, 32.4, 32.5, 33.4, 34.2, 34.4, 34.8];
  var I2I = [14.0, 14.9, 15.7, 16.8, 17.9, 18.5, 21.2, 22.7, 24.2];
  // left column geometry
  var PS = 210, PX = 10, PY = 230, RS = 260, RX = 330, AY = 30, BY = 368, TX = RX + RS + 30;
  // chart geometry
  var CX0 = 960, CX1 = 1390, CY0 = 600, CY1 = 90, XMAX = 0.5, YMIN = 10, YMAX = 36;
  function sx(t) { return CX0 + (CX1 - CX0) * t / XMAX; }
  function sy(v) { return CY0 + (CY1 - CY0) * (v - YMIN) / (YMAX - YMIN); }

  K.register('s24b-inv-vs-img2img', {
    steps: 5,
    size: [W, H],
    captions: [
      'Same photo, same prompt, same start <span class="c-t">t₀ = 0.065</span>: two ways to get there',
      '<span class="c-xt">Inversion</span>: the photo\'s own state at t₀, then forwards',
      '<span class="c-mod">Image-to-image</span>: fresh random noise at t₀, then forwards',
      'At every t₀, the inverted start keeps far more of the photo',
      'New prompt: inversion keeps the scene, image-to-image does not'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function lab(x, y, html, size, anchor) { var l = K.label(R, x, y, html, '', anchor || 'c'); l.inner.style.fontSize = (size || 24) + 'px'; return l; }
      function img(src, x, y, s, col, dashed) {
        var d = K.h('img', { class: 'an-abs', src: P + src, alt: '' }, R);
        K.pos(d, x, y, s, s);
        d.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(' + col + ')';
        d.style.borderRadius = '12px'; d.style.objectFit = 'cover'; d.style.background = 'var(--surface)';
        return d;
      }
      function slot(x, y, s, col) { var b = K.box(R, x, y, s, s, ''); b.style.border = '3px dashed var(' + col + ')'; b.style.borderRadius = '12px'; b.style.opacity = '.55'; return b; }

      // the photo and the two routes
      img('inputs_beagle_vae.jpg', PX, PY, PS, '--c-data', false);
      lab(PX + PS / 2, PY + PS + 24, '<b class="c-data">photo</b>', 24);
      var t0a = lab(PX + PS / 2, PY + PS + 54, '<span class="c-t">start at t₀ = 0.065</span>', 22);
      var pa = K.path(svg, K.hcurve(PX + PS + 8, PY + PS / 2 - 20, RX - 10, AY + RS / 2, 0.6), { color: '--c-xt', width: 4, arrow: true, arrowSize: 18 });
      var pb = K.path(svg, K.hcurve(PX + PS + 8, PY + PS / 2 + 20, RX - 10, BY + RS / 2, 0.6), { color: '--c-mod', width: 4, arrow: true, arrowSize: 18 });
      slot(RX, AY, RS, '--c-xt'); slot(RX, BY, RS, '--c-mod');

      // results: reconstruction (same prompt) and the cat edit (new prompt), cross-faded in place
      var ra = img('E5_recon_t0.06_g1_inversion.jpg', RX, AY, RS, '--c-data', true);
      var rb = img('E5_recon_t0.06_g1_img2img.jpg', RX, BY, RS, '--c-data', true);
      var ca = img('E5_cat_t0.1_inversion.jpg', RX, AY, RS, '--c-data', true);
      var cb = img('E5_cat_t0.1_img2img.jpg', RX, BY, RS, '--c-data', true);

      // method names (always there) and the numbers / verdicts
      lab(TX, AY + 40, '<b class="c-xt">inversion</b>', 28, 'l');
      lab(TX, BY + 40, '<b class="c-mod">image-to-image</b>', 28, 'l');
      var na = lab(TX, AY + 82, '<span class="an-muted">the photo\'s own x<sub>t₀</sub></span>', 22, 'l');
      var nb = lab(TX, BY + 82, '<span class="an-muted">random noise at t₀</span>', 22, 'l');
      var da = lab(TX, AY + 160, '<b style="font-size:64px">31.8 dB</b>', 24, 'l');
      var db = lab(TX, BY + 160, '<b style="font-size:64px">14.9 dB</b>', 24, 'l');
      var va = lab(TX, AY + 150, 'same tree, lawn,<br>framing, pose', 26, 'l');
      var vb = lab(TX, BY + 150, 'new tree, new lawn,<br>new horizon', 26, 'l');
      va.inner.style.lineHeight = vb.inner.style.lineHeight = '1.25';
      var pr = lab(RX + RS / 2, BY + RS + 26, '<span class="c-cond">“a photograph of a ginger cat on green grass”</span>', 22);
      var psa = lab(TX, AY + 208, '<span class="an-muted">PSNR vs the photo</span>', 22, 'l');
      var psb = lab(TX, BY + 208, '<span class="an-muted">PSNR vs the photo</span>', 22, 'l');
      var cap = lab(PX + PS / 2, PY + PS + 104, '<div class="media-cap" style="margin:0">photo: Evin Ng / Pexels<br>our run · FLUX.1 [dev]</div>', 17, 'c');

      // the chart (SVG, theme colours through CSS variables)
      var ch = st.layer();
      var g = K.s('g', { class: 'an-chart' }, ch);
      [10, 20, 30].forEach(function (v) {
        K.s('line', { x1: CX0, x2: CX1, y1: sy(v), y2: sy(v), style: 'stroke:var(--line);stroke-width:1.5' }, g);
        var t = K.s('text', { x: CX0 - 12, y: sy(v) + 8, 'text-anchor': 'end', style: 'fill:var(--muted);font-size:22px' }, g); t.textContent = v;
      });
      [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach(function (x) {
        var t = K.s('text', { x: sx(x), y: CY0 + 32, 'text-anchor': 'middle', style: 'fill:var(--muted);font-size:22px' }, g); t.textContent = x === 0 ? '0' : x.toFixed(1);
      });
      K.s('line', { x1: CX0, x2: CX1, y1: CY0, y2: CY0, style: 'stroke:var(--muted);stroke-width:2' }, g);
      var xt = K.s('text', { x: (CX0 + CX1) / 2, y: CY0 + 66, 'text-anchor': 'middle', style: 'fill:var(--c-t);font-size:24px' }, g); xt.textContent = 'start time t₀ (0 = noise)';
      var yt = K.s('text', { x: CX0 - 50, y: CY1 - 34, 'text-anchor': 'start', style: 'fill:var(--fg);font-size:24px;font-weight:600' }, g); yt.textContent = 'PSNR vs the photo (dB)';
      // marker of the example start time
      K.s('line', { x1: sx(0.065), x2: sx(0.065), y1: CY0, y2: CY1 - 6, style: 'stroke:var(--c-t);stroke-width:2;stroke-dasharray:6 6' }, g);
      function poly(ys) { return T0.map(function (t, i) { return (i ? 'L' : 'M') + sx(t).toFixed(1) + ',' + sy(ys[i]).toFixed(1); }).join(' '); }
      var la = K.path(ch, poly(INV), { color: '--c-xt', width: 3.5 });
      var lb = K.path(ch, poly(I2I), { color: '--c-mod', width: 3.5 });
      var dots = K.s('g', null, ch);
      [[INV, '--c-xt'], [I2I, '--c-mod']].forEach(function (s) {
        s[0].forEach(function (v, i) { K.s('circle', { cx: sx(T0[i]), cy: sy(v), r: 6, style: 'fill:var(' + s[1] + ');stroke:var(--surface);stroke-width:2' }, dots); });
      });
      var ll = K.s('g', null, ch);
      var ta = K.s('text', { x: sx(0.5), y: sy(34.8) - 18, 'text-anchor': 'end', style: 'fill:var(--c-xt);font-size:24px;font-weight:700' }, ll); ta.textContent = 'inversion';
      var tb = K.s('text', { x: sx(0.5), y: sy(24.2) - 18, 'text-anchor': 'end', style: 'fill:var(--c-mod);font-size:24px;font-weight:700' }, ll); tb.textContent = 'image-to-image';
      g.style.transitionDelay = '0s';

      var cur = -1;
      return {
        update: function (s) {
          var drawNow = (s === 3 && cur === 2);
          la.style.transitionDuration = lb.style.transitionDuration = drawNow ? '1.6s' : '';
          dots.style.transitionDelay = ll.style.transitionDelay = drawNow ? '1.3s' : '0s';
          K.vis(g, s >= 3); K.draw(la, s >= 3); K.draw(lb, s >= 3); K.vis(dots, s >= 3); K.vis(ll, s >= 3);
          var cat = s >= 4;
          K.vis(ra, s >= 1 && !cat); K.vis(rb, s >= 2 && !cat);
          K.vis(ca, cat); K.vis(cb, cat);
          K.vis(da, s >= 1 && !cat); K.vis(db, s >= 2 && !cat); K.vis(psa, s >= 1 && !cat); K.vis(psb, s >= 2 && !cat);
          K.vis(va, cat); K.vis(vb, cat); K.vis(pr, cat);
          t0a.inner.innerHTML = '<span class="c-t">start at t₀ = ' + (cat ? '0.10' : '0.065') + '</span>';
          K.draw(pa, true); K.draw(pb, true);
          K.vis(na, true); K.vis(nb, true); K.vis(cap, true);
          cur = s;
        }
      };
    }
  });
})();
