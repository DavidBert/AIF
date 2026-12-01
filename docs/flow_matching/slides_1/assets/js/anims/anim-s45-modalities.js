/* anim-s45-modalities: image, video, sound = the same three boxes (autoencoder -> transformer on latent tokens -> flow matching).
 * Only figures from MEDIA.md "Facts for slide 45": SD3 (f = 8, 16 channels, 8B), Wan2.1 (4x8x8, 16 channels, 1.3B / 14B),
 * TangoFlux (Stable Audio Open VAE: 44.1 kHz -> 21.5 Hz latents, 64 channels; 515M). Latent shapes are schematic (few tokens).
 * Media: assets/media/img/prx-pagoda.jpg, assets/media/video/wan22-polar-bear-lava.jpg (poster), MEDIA_PEAKS['sfx-tangoflux'].
 * Steps: 0 image row · 1 video row · 2 sound row · 3 the shared transformer and flow-matching columns light up. */
(function () {
  var K = window.AnimKit;
  var W = 1440, H = 630, CY = [125, 305, 485];
  var AE = [290, 590], LXc = 770, TR = [944, 1170], FL = [1214, 1430];
  var ROWS = [
    { cap: 'PRX · Photoroom', fig: '8 × 8 smaller', who: 'SD3 · 16 channels', shape: '2D grid', trw: 'SD3 · 8B', fm: 'rectified flow' },
    { cap: 'Wan2.2 · Alibaba', fig: '4 × 8 × 8 smaller', who: 'Wan2.1 · 16 channels', shape: '3D stack', trw: 'Wan2.1 · 1.3B/14B', fm: 'flow matching' },
    { cap: 'TangoFlux · DeCLaRe', fig: '44.1 kHz → 21.5 Hz', who: 'SAO VAE · 64 channels', shape: '1D sequence', trw: 'TangoFlux · 515M', fm: 'rectified flow' }
  ];
  K.register('s45-modalities', {
    steps: 4,
    size: [W, H],
    captions: [
      '<b>Image</b>: an autoencoder, then a 2D grid of latent tokens',
      '<b>Video</b>: the same, with time: a 3D stack',
      '<b>Sound</b>: a 1D sequence of latent tokens',
      'Same transformer, same flow matching: only the latent’s shape changes'
    ],
    build: function (st) {
      var R = st.root;
      // shared columns (behind the rows), lit on step 3
      var cols = [[TR, '--c-mod', 'transformer'], [FL, '--c-v', 'flow matching']].map(function (c) {
        var b = K.box(R, c[0][0] - 8, 2, c[0][1] - c[0][0] + 16, 574, '');
        b.style.borderRadius = '18px'; b.style.border = '3px solid var(' + c[1] + ')';
        b.style.background = K.tint(c[1], 12);
        var t = K.label(R, (c[0][0] + c[0][1]) / 2, 30, '<span class="an-b" style="font-size:30px;color:var(' + c[1] + ')">' + c[2] + '</span>', '', 'c');
        return [b, t];
      });
      var svg = st.layer();
      var rows = ROWS.map(function (d, r) {
        var cy = CY[r], els = [];
        // 1. media
        var media = K.box(R, 10, cy - 82, 240, 164, '');
        if (r === 0) {
          var im = K.h('img', { class: 'an-abs', src: 'assets/media/img/prx-pagoda.jpg', alt: 'PRX sample: a pagoda above clouds' }, media);
          K.pos(im, 52, 0, 136, 136); im.style.cssText += ';box-sizing:border-box;border:4px solid var(--c-data);border-radius:10px;object-fit:cover';
        } else if (r === 1) {
          [0, 1, 2].forEach(function (i) {
            var f = K.h('img', { class: 'an-abs', src: 'assets/media/video/wan22-polar-bear-lava.jpg', alt: i === 2 ? 'Wan2.2 video frame: an erupting volcano' : '' }, media);
            K.pos(f, 12 + i * 14, 8 + i * 12, 188, 106);
            f.style.cssText += ';box-sizing:border-box;border:3px solid var(--c-data);border-radius:8px;object-fit:cover';
          });
        } else {
          var pk = (window.MEDIA_PEAKS && window.MEDIA_PEAKS['sfx-tangoflux']) || [];
          var ws = K.s('svg', { class: 'an-svg', viewBox: '0 0 240 136', width: 240, height: 136 }, media);
          var NB = 40, bw = 240 / NB;
          for (var i = 0; i < NB; i++) {
            var m = 0; for (var j = Math.floor(i * pk.length / NB); j < Math.floor((i + 1) * pk.length / NB); j++) m = Math.max(m, pk[j]);
            var h = Math.max(4, m * 124);
            K.s('rect', { x: i * bw + 1, y: 66 - h / 2, width: bw - 2.2, height: h, rx: 1.6, style: 'fill:var(--c-data)' }, ws);
          }
        }
        K.label(media, 120, 152, d.cap, 'an-mono an-muted', 'c').inner.style.fontSize = '20px';
        els.push(media);
        // arrows
        function arrow(x1, x2) { return K.path(svg, K.line(x1, cy, x2, cy), { color: '--muted', width: 3, arrow: true, arrowSize: 16 }); }
        els.push(arrow(254, AE[0] - 8));
        // 2. autoencoder box
        var ae = K.box(R, AE[0], cy - 56, AE[1] - AE[0], 112, '');
        ae.style.cssText += ';box-sizing:border-box;border:2.5px solid var(--line);border-radius:14px;background:var(--surface-2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center';
        ae.innerHTML = '<span class="an-muted" style="font-size:22px">autoencoder</span>' +
          '<span class="an-b" style="font-size:32px;line-height:1.15">' + d.fig + '</span>' +
          '<span class="an-mono an-muted" style="font-size:20px">' + d.who + '</span>';
        els.push(ae);
        els.push(arrow(AE[1] + 6, LXc - 126));
        // 3. latent tokens (schematic)
        var lat = K.box(R, LXc - 120, cy - 82, 240, 164, '');
        var toks = [];
        function tok(x, y, w, h, op) {
          var t = K.box(lat, x, y, w, h, '');
          t.style.cssText += ';box-sizing:border-box;border:2px solid var(--c-xt);border-radius:5px;background:' + K.tint('--c-xt', op);
          toks.push(t); return t;
        }
        if (r === 0) {
          for (var a = 0; a < 16; a++) tok(51 + (a % 4) * 36, 0 + Math.floor(a / 4) * 36, 30, 30, 30);
        } else if (r === 1) {
          for (var g = 2; g >= 0; g--) {
            var px = 50 + g * 18, py = 24 - g * 16;
            var plate = K.box(lat, px, py, 110, 110, '');
            plate.style.cssText += ';box-sizing:border-box;border:2px solid var(--c-xt);border-radius:9px;background:var(--surface)';
            toks.push(plate);
            for (a = 0; a < 16; a++) tok(px + 6 + (a % 4) * 25.5, py + 6 + Math.floor(a / 4) * 25.5, 21, 21, [45, 35, 25][g]);
          }
        } else {
          for (a = 0; a < 12; a++) tok(2 + a * 20, 34, 16, 66, 30);
        }
        K.label(lat, 120, 152, d.shape, 'an-muted', 'c').inner.style.fontSize = '22px';
        els.push(lat);
        els.push(arrow(LXc + 122, TR[0] - 8));
        // 4. transformer cell, 5. flow-matching cell
        function cell(x0, x1, colVar, l1, l2) {
          var c = K.box(R, x0, cy - 40, x1 - x0, 80, '');
          c.style.cssText += ';box-sizing:border-box;border:2.5px solid var(' + colVar + ');border-radius:12px;background:var(--surface);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transition:opacity .5s, border-color .5s';
          c.innerHTML = l1 ? '<span class="an-b" style="font-size:28px;color:var(' + colVar + ')">' + l1 + '</span>' : '<span class="an-mono" style="font-size:20px;white-space:nowrap">' + l2 + '</span>';
          c._col = colVar; return c;
        }
        var tc = cell(TR[0], TR[1], '--c-mod', null, d.trw);
        els.push(tc);
        els.push(arrow(TR[1] + 4, FL[0] - 8));
        var fc = cell(FL[0], FL[1], '--c-v', d.fm, null);
        els.push(fc);
        els.forEach(function (e) { if (e.tagName !== 'path') e.style.transition = 'opacity .5s, transform .5s'; });
        toks.forEach(function (t) { t.style.transition = 'opacity .3s, transform .3s'; });
        return { els: els, toks: toks, cells: [tc, fc] };
      });
      cols.forEach(function (c) { c.forEach(function (e) { e.style.transition = 'opacity .8s'; }); });

      var cur = -1;
      return function (s) {
        var fwd = s === cur + 1;
        rows.forEach(function (row, r) {
          var on = s >= r, entering = fwd && s === r;
          row.els.forEach(function (e, i) {
            var d = entering ? (0.18 * i) + 's' : '0s';
            e.style.transitionDelay = d;
            if (e.tagName === 'path') { K.draw(e, on); }
            else { K.vis(e, on); e.style.transform = on ? 'none' : 'translateX(-16px)'; }
          });
          row.toks.forEach(function (t, i) {
            t.style.transitionDelay = entering ? (0.75 + 0.03 * i) + 's' : '0s';
            K.vis(t, on); t.style.transform = on ? 'none' : 'scale(0.4)';
          });
          row.cells.forEach(function (c) { c.style.borderColor = s >= 3 ? 'transparent' : 'var(' + c._col + ')'; c.style.background = s >= 3 ? 'transparent' : 'var(--surface)'; });
        });
        cols.forEach(function (c, i) {
          c.forEach(function (e) { e.style.transitionDelay = (fwd && s === 3) ? (0.35 * i) + 's' : '0s'; K.vis(e, s >= 3); });
        });
        cur = s;
      };
    }
  });
})();
