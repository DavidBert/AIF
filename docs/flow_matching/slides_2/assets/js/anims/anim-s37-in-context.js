/* anim-s37-in-context: in-context editing (FLUX.1 Kontext; then Qwen-Image-Edit).
 * Sequence order as in the official Kontext code: [text | noisy image | source (context) image].
 * The source picture (official sample, MEDIA.md) is encoded by the same frozen autoencoder; its tokens (real patches
 * of the picture, 2 x 3 grid, centre-cropped to squares for display) fly from the picture into the sequence, after
 * the noisy tokens. Position ids: target (0, h, w), context (1, h, w) (Kontext Eq. 2, `img_cond_ids[..., 0] = 1`).
 * One joint attention spans the three groups (full attention in the released code). Then the edited output appears;
 * last click swaps in the Qwen-Image-Edit pair (same recipe: VAE latent of the input concatenated along the sequence).
 * Token counts are schematic (4 + 6 + 6); noisy tokens are seeded Gaussian noise; arc widths illustrative.
 * Steps: 0 [text | noisy] · 1 source tokens join · 2 one attention over all three · 3 output · 4 second official pair. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 680;
  var M = 'assets/media/';
  var TK = 62, GP = 10, GG = 44, X0 = 40, RY = 384;
  var NT = 4, NN = 6, NS = 6;
  var XN = X0 + NT * (TK + GP) - GP + GG;              // 362
  var XS = XN + NN * (TK + GP) - GP + GG;              // 828
  var XE = XS + NS * (TK + GP) - GP;                   // 1250
  var GWN = NN * (TK + GP) - GP;
  var OCX = XN + GWN / 2, SCX = XS + GWN / 2;          // picture centres (output over noisy, source over source)
  var PH = 224, PY = 6;                                // picture height / top
  var EY = 262, EH = 46;                               // autoencoder box
  var PAIRS = [
    { src: 'edit-fluxkontext-vase-before.jpg', out: 'edit-fluxkontext-vase-after.jpg', ar: 900 / 486,
      ins: 'change the vase base color to black', m: 'FLUX.1 Kontext', o: 'Black Forest Labs' },
    { src: 'edit-qwenimageedit-penguins-before.jpg', out: 'edit-qwenimageedit-penguins-after.jpg', ar: 626 / 416,
      ins: 'Add a small wooden sign in the foreground in front of the penguins with the text ‘Welcome to Penguin Beach’.', m: 'Qwen-Image-Edit', o: 'Qwen team, Alibaba' }
  ];
  var TGT = 2;
  function tx(i) { return X0 + i * (TK + GP); }
  function nx(j) { return XN + j * (TK + GP); }
  function sx(j) { return XS + j * (TK + GP); }

  K.register('s37-in-context', {
    steps: 5,
    size: [W, H],
    captions: [
      'Start as in text-to-image: <span class="c-cond">text</span> and <span class="c-xt">noisy image</span> tokens',
      'The <span class="c-data">source image</span> joins the sequence, through the same autoencoder',
      'One attention over all three groups',
      'After the sampling steps: the edited image',
      'Same recipe in Qwen-Image-Edit'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frameBox(cx, w, col) {
        var f = K.box(R, cx - w / 2, PY, w, PH, '');
        f.style.cssText += ';border:4px solid var(' + col + ');border-radius:12px;overflow:hidden;background:#000';
        f.style.transition = 'left .9s cubic-bezier(.45,.05,.25,1), width .9s cubic-bezier(.45,.05,.25,1), opacity .55s';
        return f;
      }
      function imgIn(f, src) {
        var im = K.h('img', { src: M + src, alt: '' }, f);
        im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .9s';
        return im;
      }
      // ---------------- instruction chip -> text tokens
      var chip = K.box(R, 16, 118, 330, 160, 'an-cell');
      chip.style.cssText += ';border:3px solid var(--c-cond);border-radius:14px;background:' + K.tint('--c-cond', 10) + ';padding:10px 16px;white-space:normal;text-align:center;font-family:var(--font-body)';
      var insT = PAIRS.map(function (p, k) {
        var d = K.h('div', { html: '“' + p.ins + '”' }, chip);
        d.style.cssText = 'position:absolute;inset:10px 16px;display:flex;align-items:center;justify-content:center;font-size:' + (k ? 22 : 26) + 'px;line-height:1.25;color:var(--c-cond);transition:opacity .7s';
        return d;
      });
      var chipL = K.label(R, 16, 96, '<span class="an-muted">instruction</span>', 'an-small', 'l');
      var aChip = K.path(svg, K.line(tx(0) + (NT * (TK + GP) - GP) / 2, 284, tx(0) + (NT * (TK + GP) - GP) / 2, RY - 36), { color: '--c-cond', width: 3, arrow: true, arrowSize: 14 });

      // ---------------- tokens
      var tt = [];
      for (var i = 0; i < NT; i++) {
        var b = K.box(R, tx(i), RY, TK, TK, '');
        b.style.border = '3px solid var(--c-cond)'; b.style.borderRadius = '12px'; b.style.background = K.tint('--c-cond', 14);
        tt.push(b);
      }
      K.label(R, X0, RY - 22, '<span class="c-cond an-b">text</span>', 'an-small', 'l');
      var nt = [];
      for (var j = 0; j < NN; j++) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 12; c.height = 12; K.pos(c, nx(j), RY, TK, TK);
        c.style.border = '3px solid var(--c-xt)'; c.style.borderRadius = '12px'; c.style.imageRendering = 'pixelated';
        var g = c.getContext('2d'), id = g.createImageData(12, 12), gs = DL.gauss('s37-n' + j);
        for (var p = 0; p < 144; p++) { for (var ch = 0; ch < 3; ch++) id.data[4 * p + ch] = Math.max(0, Math.min(255, Math.round((0.55 * gs() + 1) * 127.5))); id.data[4 * p + 3] = 255; }
        g.putImageData(id, 0, 0); nt.push(c);
      }
      K.label(R, XN, RY - 22, '<span class="c-xt an-b">noisy image</span>', 'an-small', 'l');
      var posN = K.label(R, XN + GWN, RY - 22, '<span class="an-muted">pos (0, h, w)</span>', 'an-small', 'r');
      var slab = K.label(R, XS, RY - 22, '<span class="an-b" style="color:var(--c-data-ink)">source image</span>', 'an-small', 'l');
      var posS = K.label(R, XE, RY - 22, '<span class="an-b" style="color:var(--c-data-ink)">pos (1, h, w)</span>', 'an-small', 'r');

      // ---------------- source picture, grid, autoencoder
      var w0 = PH * PAIRS[0].ar, w1 = PH * PAIRS[1].ar;
      var sf = frameBox(SCX, w0, '--c-data');
      var sIm = PAIRS.map(function (p) { return imgIn(sf, p.src); });
      var grid = K.h('div', {}, sf);
      grid.style.cssText = 'position:absolute;inset:0;transition:opacity .6s;background-image:linear-gradient(to right, var(--surface) 2px, transparent 2px), linear-gradient(to bottom, var(--surface) 2px, transparent 2px);background-size:33.333% 50%;background-position:-1px -1px';
      var enc = K.box(R, SCX - 150, EY, 300, EH, 'an-card an-cell');
      enc.style.borderColor = 'var(--muted)'; enc.style.borderWidth = '3px'; enc.style.fontFamily = 'var(--font-body)'; enc.style.zIndex = 2;
      enc.innerHTML = '<span style="font-size:23px">same autoencoder <span class="an-muted" style="font-size:20px">· frozen</span></span>';
      var aE1 = K.path(svg, K.line(SCX, PY + PH + 6, SCX, EY - 6), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      var aE2 = K.path(svg, K.line(SCX, EY + EH + 4, SCX, RY - 40), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      // source tokens: canvases with real patches of the picture
      var stok = [];
      for (j = 0; j < NS; j++) {
        var sc = K.h('canvas', { class: 'an-abs' }, R); sc.width = 64; sc.height = 64;
        sc.style.border = '3px solid var(--c-data)'; sc.style.borderRadius = '12px'; sc.style.zIndex = 4; sc.style.transition = 'none';
        stok.push(sc);
      }
      var loaded = [null, null];
      function paintTokens(k) {
        var im = loaded[k]; if (!im) return;
        var iw = im.naturalWidth, ih = im.naturalHeight, cw = iw / 3, chh = ih / 2, s = Math.min(cw, chh);
        stok.forEach(function (c, j) {
          var r = Math.floor(j / 3), q = j % 3;
          c.getContext('2d').drawImage(im, q * cw + (cw - s) / 2, r * chh + (chh - s) / 2, s, s, 0, 0, 64, 64);
        });
      }
      PAIRS.forEach(function (p, k) {
        var im = new Image(); im.onload = function () { loaded[k] = im; if (k === shownPair) paintTokens(k); }; im.src = M + p.src;
      });
      function cellRect(j, w) {   // cell j of the source picture (frame of width w), in stage coordinates
        var r = Math.floor(j / 3), q = j % 3, x = SCX - w / 2 + 4, cw = (w - 8) / 3, chh = (PH - 8) / 2;
        return [x + q * cw, PY + 4 + r * chh, cw, chh];
      }
      function placeTok(j, p, w) { // p = 0: on the picture cell, 1: in the row
        var a = cellRect(j, w), s = Math.min(a[2], a[3]);
        var x0 = a[0] + (a[2] - s) / 2, y0 = a[1] + (a[3] - s) / 2;
        var x = x0 + (sx(j) - x0) * p, y = y0 + (RY - y0) * p, z = s + (TK - s) * p;
        K.pos(stok[j], x, y, z, z);
      }

      // ---------------- one joint attention: band around the whole row + arcs
      var band = K.box(R, X0 - 14, RY - 12, XE - X0 + 28, TK + 24, '');
      band.style.border = '3px solid var(--c-mod)'; band.style.borderRadius = '20px'; band.style.background = K.tint('--c-mod', 7); band.style.zIndex = -1;
      var bandL = K.label(R, (X0 + XE) / 2, RY + TK + 154, '<span class="c-mod an-b">one joint attention</span>', 'an-small', 'c');
      var AY = RY + TK + 14, arcs = [];
      var X2 = nx(TGT) + TK / 2;
      function arc(x1, col, wd) {
        var d = Math.min(118, 26 + 0.15 * Math.abs(X2 - x1));
        var a = { x1: x1, x2: X2, cy: AY + 2 * d, col: col };
        a.p = K.path(svg, 'M' + x1 + ',' + AY + ' Q' + (x1 + X2) / 2 + ',' + a.cy + ' ' + X2 + ',' + AY, { color: col, width: wd });
        return a;
      }
      var WT = [0.06, 0.18, 0.2, 0.08], WS = [0.1, 0.3, 0.2, 0.15, 0.4, 0.2];
      for (i = 0; i < NT; i++) arcs.push(arc(tx(i) + TK / 2, '--c-cond', 1.5 + 9 * WT[i]));
      for (i = 0; i < NS; i++) arcs.push(arc(sx(i) + TK / 2, '--c-data', 1.5 + 9 * WS[i]));
      var ring = K.box(R, nx(TGT) - 8, RY - 8, TK + 16, TK + 16, '');
      ring.style.border = '4px solid var(--c-xt)'; ring.style.borderRadius = '16px'; ring.style.zIndex = 3;
      var dl = st.layer();
      var dots = arcs.map(function (a) { return K.s('circle', { r: 8, style: 'fill:var(' + a.col + ');stroke:var(--surface);stroke-width:2.5;transition:none;opacity:0' }, dl); });
      function at(c, a, p) {
        var u = 1 - p, x = u * u * a.x1 + 2 * u * p * (a.x1 + a.x2) / 2 + p * p * a.x2, y = u * u * AY + 2 * u * p * a.cy + p * p * AY;
        c.setAttribute('cx', x); c.setAttribute('cy', y);
      }

      // ---------------- output picture over the noisy tokens
      var of = frameBox(OCX, w0, '--c-data');
      var oIm = PAIRS.map(function (p) { return imgIn(of, p.out); });
      var aOut = K.path(svg, K.line(OCX, RY - 36, OCX, PY + PH + 8), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      var caps = PAIRS.map(function (p) {
        var l = K.label(R, OCX + 16, PY + PH + 46, '<div class="media-cap" style="font-size:18px;line-height:1.3;text-align:left;margin:0">' + p.m + '<br>' + p.o + '</div>', '', 'l');
        return l;
      });

      var anim = null, cur = -1, shownPair = 0;
      function setPair(k) {
        var w = k ? w1 : w0;
        [sf, of].forEach(function (f, n) { var cx = n ? OCX : SCX; K.pos(f, cx - w / 2, null, w, null); });
        sIm.forEach(function (im, n) { im.style.opacity = n === k ? 1 : 0; });
        oIm.forEach(function (im, n) { im.style.opacity = n === k ? 1 : 0; });
        insT.forEach(function (d, n) { d.style.opacity = n === k ? 1 : 0; });
        if (shownPair !== k) { shownPair = k; paintTokens(k); }
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          dots.forEach(function (c) { c.style.opacity = 0; });
          setPair(s >= 4 ? 1 : 0);
          var w = s >= 4 ? w1 : w0;
          // source
          [sf, enc, slab, posN, posS].forEach(function (e) { K.vis(e, s >= 1); });
          K.draw(aE1, s >= 1); K.draw(aE2, s >= 1);
          grid.style.opacity = s >= 1 && s < 3 ? 1 : 0;
          stok.forEach(function (c, j) { placeTok(j, s >= 1 ? 1 : 0, w); c.style.opacity = s >= 1 ? 1 : 0; });
          // attention
          K.vis(band, s >= 2); K.vis(bandL, s === 2); K.vis(ring, s === 2);
          arcs.forEach(function (a) { K.draw(a.p, s === 2); });
          // output
          K.vis(of, s >= 3); K.draw(aOut, s >= 3);
          caps.forEach(function (l, n) { K.vis(l, s >= 3 && (s >= 4 ? 1 : 0) === n); });

          if (s === 1 && from === 0) {
            stok.forEach(function (c, j) { placeTok(j, 0, w); c.style.opacity = 0; });
            anim = DL.tween(1800, function (p) {
              stok.forEach(function (c, j) {
                var a = K.clamp((p - 0.15) / 0.15, 0, 1), q = K.clamp((p - 0.33 - 0.05 * j) / 0.42, 0, 1);
                c.style.opacity = a; placeTok(j, DL.ease(q), w);
              });
            });
          } else if (s === 2 && from === 1) {
            anim = DL.tween(2200, function (p) {
              arcs.forEach(function (a, k) {
                var q = K.clamp((p - 0.2 - 0.025 * k) / 0.5, 0, 1);
                if (k % 2) q = 1 - q;                      // half the dots travel the other way: attention goes both ways
                var on = p > 0.2 + 0.025 * k && p < 0.7 + 0.025 * k;
                dots[k].style.opacity = on ? 1 : 0;
                at(dots[k], a, DL.ease(q));
              });
            });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
