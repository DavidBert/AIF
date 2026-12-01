/* anim-s01-images: a justified mosaic of the 7 official samples (assets/media/img/), each tile starting as
 * Gaussian noise (blue frame) and resolving into its image by a linear cross-fade
 *   x_t = (1 - t) · noise + t · image      (canvas compositing: noise drawn opaque, image on top with alpha t)
 * in a staggered wave (0.25 s apart, 1.3 s each); the frame turns gold as the tile lands.
 * Steps: 0 noise everywhere · 1 the wave · 2 the captions (model · organisation).
 * Illustrative visual effect (the real generation process comes later in the lecture). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 660;
  var IMG = 'assets/media/img/';
  var ROWS = [
    [{ f: 'zimage-mountain.jpg', ar: 1024 / 647, m: 'Z-Image', o: 'Tongyi-MAI (Alibaba)' },
     { f: 'flux1-whale.jpg', ar: 0.75, m: 'FLUX.1', o: 'Black Forest Labs' },            // portrait, centre-cropped to 3:4
     { f: 'lumina2-red-cabin.jpg', ar: 1024 / 507, m: 'Lumina-Image 2.0', o: 'Alpha-VLLM' }],
    [{ f: 'flux2-frog.jpg', ar: 989 / 1023, m: 'FLUX.2 [dev]', o: 'Black Forest Labs' },
     { f: 'prx-pagoda.jpg', ar: 1, m: 'PRX', o: 'Photoroom' },
     { f: 'flux2klein-clay-sheep.jpg', ar: 604 / 464, m: 'FLUX.2 [klein]', o: 'Black Forest Labs' },
     { f: 'prx-lanterns.jpg', ar: 1, m: 'PRX', o: 'Photoroom' }]
  ];
  K.register('s01-images', {
    steps: 3,
    size: [W, H],
    build: function (st) {
      var R = st.root, GAP = 16, RGAP = 12, CAP = 58;
      /* justified rows of equal width Wr: row heights h_r = (Wr - gaps_r) / sum(ar_r), sum h_r = budget */
      var budget = H - ROWS.length * CAP - (ROWS.length - 1) * RGAP;
      var A = 0, B = 0;
      ROWS.forEach(function (r) { var s = r.reduce(function (a, t) { return a + t.ar; }, 0); A += 1 / s; B += (r.length - 1) * GAP / s; });
      var Wr = (budget + B) / A, x0 = (W - Wr) / 2, y = 0, tiles = [];
      ROWS.forEach(function (r) {
        var s = r.reduce(function (a, t) { return a + t.ar; }, 0), h = (Wr - (r.length - 1) * GAP) / s, x = x0;
        r.forEach(function (t) { tiles.push({ d: t, x: x, y: y, w: h * t.ar, h: h }); x += h * t.ar + GAP; });
        y += h + CAP + RGAP;
      });
      // wave order: by horizontal centre, so the wave sweeps left to right across both rows
      var order = tiles.map(function (t, i) { return i; }).sort(function (a, b) { return (tiles[a].x + tiles[a].w / 2) - (tiles[b].x + tiles[b].w / 2); });
      order.forEach(function (i, k) { tiles[i].delay = k * 250; });

      tiles.forEach(function (t, i) {
        var fr = K.box(R, t.x, t.y, t.w, t.h, 's01-tile');
        fr.style.cssText += ';border:4px solid var(--c-noise);border-radius:12px;overflow:hidden;background:#000';
        var cw = Math.round(t.w * 1.5), ch = Math.round(t.h * 1.5);
        var cv = K.h('canvas', { width: cw, height: ch }, fr);
        cv.style.cssText = 'display:block;width:100%;height:100%';
        // noise: one Gaussian value per channel on a coarse grid (about 2.6 design px per noise pixel)
        var nw = Math.round(t.w / 2.6), nh = Math.round(t.h / 2.6), nz = document.createElement('canvas');
        nz.width = nw; nz.height = nh;
        var ng = nz.getContext('2d'), id = ng.createImageData(nw, nh), gs = DL.gauss('s01-' + i);
        for (var p = 0; p < nw * nh; p++) {
          for (var c = 0; c < 3; c++) id.data[4 * p + c] = Math.max(0, Math.min(255, Math.round((0.6 * gs() + 1) * 127.5)));
          id.data[4 * p + 3] = 255;
        }
        ng.putImageData(id, 0, 0);
        var im = new Image();
        im.onload = function () { t.ready = true; paint(t); };
        im.src = IMG + t.d.f;
        // cover crop of the source
        t.src = function () {
          var iw = im.naturalWidth, ih = im.naturalHeight, ar = t.w / t.h;
          if (iw / ih > ar) { var sw = ih * ar; return [(iw - sw) / 2, 0, sw, ih]; }
          var sh = iw / ar; return [0, (ih - sh) / 2, iw, sh];
        };
        t.fr = fr; t.cv = cv; t.g = cv.getContext('2d'); t.nz = nz; t.im = im; t.p = 0;
        var cap = K.box(R, t.x - 20, t.y + t.h + 6, t.w + 40, CAP - 8, 's01-cap');
        cap.style.cssText += ';text-align:center;line-height:1.15';
        cap.innerHTML = '<div style="font:600 21px/1.15 var(--font-body);color:var(--fg)">' + t.d.m + '</div>' +
          '<div style="font:400 20px/1.15 var(--font-body);color:var(--muted)">' + t.d.o + '</div>';
        t.cap = cap;
      });

      function paint(t) {
        var g = t.g, cw = t.cv.width, ch = t.cv.height;
        g.globalAlpha = 1; g.imageSmoothingEnabled = false;
        g.drawImage(t.nz, 0, 0, cw, ch);
        if (t.ready && t.p > 0) {
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.globalAlpha = t.p; var s = t.src();
          g.drawImage(t.im, s[0], s[1], s[2], s[3], 0, 0, cw, ch);
          g.globalAlpha = 1;
        }
        t.fr.style.borderColor = t.p >= 0.5 ? 'var(--c-data)' : 'var(--c-noise)';
      }
      function setAll(p) { tiles.forEach(function (t) { t.p = p; paint(t); }); }

      var cur = -1, tw = null, DUR = 1300, TOT = 6 * 250 + DUR;
      return {
        update: function (s) {
          if (s === cur && tw) return;
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          tiles.forEach(function (t) { K.vis(t.cap, s >= 2); });
          if (s === 1 && was === 0) {
            setAll(0);
            tw = DL.tween(TOT, function (q) {
              var ms = q * TOT;
              tiles.forEach(function (t) { t.p = K.clamp((ms - t.delay) / DUR, 0, 1); paint(t); });
            }, function () { tw = null; });
          } else setAll(s >= 1 ? 1 : 0);
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
