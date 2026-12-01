/* anim-s11-cloud: a dataset is a cloud of points.
 * Left: five cat images (cat256 = Chelsea CC0, a real SiT-XL/2 sample, the hero sample, and flips/crops of them).
 * Right: the deck's shared 2D plot (range [-2.4, 2.4]^2, no axes, thin rounded frame). The data cloud is the exact
 * toy FM.sampleData(FM.mix.cat, 500) (default seed, the same cloud as on slides 12, 13, 21, 22).
 * Step 0: one image -> its pixel numbers (8x8 mosaic of the real CAT128 pixels, red channel) -> one gold point.
 * Step 1: the other images fly to their own points. Step 2: 500 points: the cat outline. Step 3: soft density = p_data.
 * Layout shared with anim-s12-sampling (same design size, same plot rectangle). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
  var W = 1408, H = 650, PX = 788, PY = 22, PS = 560, RG = 2.4;
  K.register('s11-cloud', {
    steps: 4,
    size: [W, H],
    captions: [
      'One image = 196,608 numbers = <b>one point</b>',
      'Every image of the dataset is its own point',
      'Many images: the points draw a <b>shape</b>',
      'That shape is <span class="c-data an-b">p<sub>data</sub></span>. We only ever see samples'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var slideEl = st.root.closest('.slide');
      function SX(x) { return PX + (x + RG) / (2 * RG) * PS; }
      function SY(y) { return PY + (RG - y) / (2 * RG) * PS; }

      /* ---- data (exact toy) ---- */
      var data = FM.sampleData(FM.mix.cat, 500);
      var targets = [[-0.85, 1.35], [0.85, 1.35], [-1.05, -0.3], [1.05, -0.45], [0, -1.2]];
      var used = {};
      var pick = targets.map(function (t) {
        var best = -1, bd = 1e9;
        data.forEach(function (p, i) { if (used[i]) return; var d = Math.hypot(p[0] - t[0], p[1] - t[1]); if (d < bd) { bd = d; best = i; } });
        used[best] = 1; return best;
      });
      var r = K.rng('s11-pop'), order = data.map(function () { return r(); });

      /* ---- shade canvas (under the dots) ---- */
      var shade = K.h('canvas', { class: 'an-abs s11-shade' }, R);
      var SR = 200; shade.width = SR; shade.height = SR;
      K.pos(shade, PX, PY, PS, PS); shade.style.borderRadius = '16px';
      shade.style.transition = 'opacity 1.1s ease';
      // soft display density: the same mixture with a wider kernel (sd 0.085) so the shape is visible
      var mix = FM.mix.cat, s2 = 0.085 * 0.085, dens = new Float32Array(SR * SR), dmax = 0;
      for (var j = 0; j < SR; j++) for (var i = 0; i < SR; i++) {
        var x = -RG + (i + 0.5) / SR * 2 * RG, y = RG - (j + 0.5) / SR * 2 * RG, s = 0;
        for (var k = 0; k < mix.m.length; k++) { var dx = x - mix.m[k][0], dy = y - mix.m[k][1]; s += mix.w[k] * Math.exp(-(dx * dx + dy * dy) / (2 * s2)); }
        dens[j * SR + i] = s; if (s > dmax) dmax = s;
      }

      /* ---- plot frame + label ---- */
      K.s('rect', { x: PX, y: PY, width: PS, height: PS, rx: 16, style: 'fill:none;stroke:var(--line);stroke-width:2' }, svg);
      var dimL = K.label(R, PX + PS - 18, PY + PS - 20, '2D here · 196,608-D in reality', 'an-tiny an-muted', 'r');
      var pLab = K.label(R, SX(1.25), SY(1.9), 'p<sub style="font-style:normal">data</sub>', 's11-plab', 'l');
      pLab.inner.style.cssText += ';font-size:40px;font-weight:700;color:var(--c-data-ink);font-style:italic';

      /* ---- images (left column) ---- */
      var IS = 104, IX = 40, IG = 10;
      var srcs = [
        ['assets/img/cat256.jpg', ''],
        ['assets/img/run/hero.jpg', ''],
        ['assets/img/run/sit_N32.jpg', ''],
        ['assets/img/run/hero.jpg', 'scaleX(-1) scale(1.45) translate(4%, 8%)'],
        ['assets/img/run/sit_N32.jpg', 'scaleX(-1) scale(1.35) translate(-6%, 10%)']
      ];
      var imgs = srcs.map(function (s, k) {
        var fr = K.box(R, IX, PY + k * (IS + IG), IS, IS, 's11-img');
        fr.style.cssText += ';overflow:hidden;border-radius:10px;border:4px solid var(--c-data);background:var(--surface-2)';
        var im = K.h('img', { src: s[0], alt: 'cat photo ' + (k + 1) }, fr);
        im.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;transition:none;transform:' + (s[1] || 'none');
        return fr;
      });
      function anchor(k) { return [IX + IS + 2, PY + k * (IS + IG) + IS / 2]; }

      /* ---- mosaic of numbers (step 0) ---- */
      var MC = 44, MN = 8, MX = 214, MY = 70, cells = [];
      var mosaic = K.box(R, MX, MY, MC * MN, MC * MN, 's11-mosaic');
      mosaic.style.cssText += ';border-radius:10px;overflow:hidden;outline:4px solid var(--c-data);outline-offset:3px';
      for (var a = 0; a < MN; a++) for (var b = 0; b < MN; b++) {
        var c = K.h('div', { class: 'an-mono' }, mosaic);
        c.style.cssText = 'position:absolute;left:' + (b * MC) + 'px;top:' + (a * MC) + 'px;width:' + MC + 'px;height:' + MC +
          'px;display:flex;align-items:center;justify-content:center;font-size:20px;letter-spacing:-0.06em;transition:none';
        cells.push(c);
      }
      var mosL = K.label(R, MX + MC * MN / 2, MY + MC * MN + 42, '256 × 256 × 3 = <b>196,608</b> numbers', 'an-small', 'c');
      var mosA = K.path(svg, 'M' + (IX + IS + 8) + ',' + (PY + IS / 2) + ' C' + (IX + IS + 40) + ',' + (PY + IS / 2) + ' ' + (MX - 40) + ',' + (MY + 40) + ' ' + (MX - 12) + ',' + (MY + 40),
        { color: '--muted', width: 2.5, arrow: true, arrowSize: 12 });
      DL.cat(function (img) {
        var bs = img.w / MN;
        for (var a = 0; a < MN; a++) for (var b = 0; b < MN; b++) {
          var sr = 0, sg = 0, sb = 0, n = 0;
          for (var y = a * bs; y < (a + 1) * bs; y++) for (var x = b * bs; x < (b + 1) * bs; x++) {
            var q = 3 * (y * img.w + x); sr += img.px[q]; sg += img.px[q + 1]; sb += img.px[q + 2]; n++;
          }
          var R8 = Math.round((sr / n + 1) * 127.5), G8 = Math.round((sg / n + 1) * 127.5), B8 = Math.round((sb / n + 1) * 127.5);
          var c = cells[a * MN + b], lum = 0.299 * R8 + 0.587 * G8 + 0.114 * B8;
          c.style.background = 'rgb(' + R8 + ',' + G8 + ',' + B8 + ')';
          c.style.color = lum > 140 ? 'rgba(0,0,0,.78)' : 'rgba(255,255,255,.92)';
          c.textContent = R8;
        }
      });

      /* ---- main canvas: dots, flights, connectors ---- */
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);

      function bez(p0, p1, p2, p3, u) {
        var v = 1 - u;
        return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
                v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
      }
      function curveTo(k, from) {
        var d = data[pick[k]], p3 = [SX(d[0]), SY(d[1])], p0 = from || anchor(k);
        return [p0, [p0[0] + 170, p0[1]], [p3[0] - 150, p3[1]], p3];
      }
      var mainCurve = (function () { var d = data[pick[0]], p3 = [SX(d[0]), SY(d[1])], p0 = [MX + MC * MN + 14, MY + MC * MN / 2]; return [p0, [p0[0] + 140, p0[1]], [p3[0] - 120, p3[1] + 60], p3]; })();
      function stroke(c, upto, col, w, alpha, head) {
        if (upto <= 0 || alpha <= 0) return;
        g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = alpha; g.lineCap = 'round';
        g.beginPath(); var N = 60, m = Math.ceil(N * upto);
        for (var i = 0; i <= m; i++) { var q = bez(c[0], c[1], c[2], c[3], Math.min(upto, i / N)); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }
        g.stroke(); g.globalAlpha = 1;
      }
      function dot(x, y, rad, col, ring) {
        if (rad <= 0) return;
        g.beginPath(); g.arc(x, y, rad, 0, 6.2832);
        g.fillStyle = col; g.fill();
        if (ring) { g.lineWidth = 2.5; g.strokeStyle = DL.css('--surface'); g.stroke(); }
      }
      function ease(p) { return DL.ease(K.clamp(p, 0, 1)); }

      var cur = 0, a0 = 1, a1 = 0, a2 = 0, a3 = 0, tw = null, played = false;
      function draw() {
        var cg = DL.css('--c-data');
        g.clearRect(0, 0, W, H);
        // background cloud (step 2+)
        if (a2 > 0) {
          g.fillStyle = cg;
          data.forEach(function (p, i) {
            if (pick.indexOf(i) >= 0) return;
            var q = K.clamp((a2 - order[i] * 0.7) / 0.3, 0, 1); if (q <= 0) return;
            var rad = 3.4 * (q < 1 ? Math.sin(q * Math.PI / 2) * (1 + 0.35 * Math.sin(q * Math.PI)) : 1);
            g.globalAlpha = 0.85; g.beginPath(); g.arc(SX(p[0]), SY(p[1]), rad, 0, 6.2832); g.fill();
          });
          g.globalAlpha = 1;
        }
        // step 0: mosaic -> point
        var big = 7 - 3.6 * a3; // the highlighted points shrink into the cloud at step 2
        if (cur === 0) {
          var u = ease((a0 - 0.5) / 0.5);
          stroke(mainCurve, u, cg, 3, 0.9);
          if (u > 0) { var q = bez(mainCurve[0], mainCurve[1], mainCurve[2], mainCurve[3], u); dot(q[0], q[1], 7.5, cg, true); }
          if (u >= 1) { var d0 = data[pick[0]]; g.globalAlpha = 0.35; g.lineWidth = 2; g.strokeStyle = cg; g.beginPath(); g.arc(SX(d0[0]), SY(d0[1]), 16, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
          return;
        }
        // steps 1+: one connector per image
        var calpha = 0.55 * (1 - a3) + 0.16 * a3;
        for (var k = 0; k < 5; k++) {
          var c = curveTo(k), uu = k === 0 ? 1 : ease((a1 - (k - 1) * 0.13) / 0.6);
          stroke(c, uu, cg, 2.2, calpha);
          if (uu > 0) { var qq = bez(c[0], c[1], c[2], c[3], uu); dot(qq[0], qq[1], uu < 1 ? 7.5 : big, cg, a3 < 1); }
        }
      }
      function setMosaic(p) {
        cells.forEach(function (c, i) {
          var row = Math.floor(i / MN), col = i % MN, d = (row + col) / (2 * MN - 2);
          c.style.opacity = K.clamp((p * 2.1 - d * 0.8) / 0.25, 0, 1);
        });
      }
      /* shade painting (theme aware) */
      function paintShade() {
        var tmp = document.createElement('canvas').getContext('2d');
        tmp.fillStyle = DL.css('--c-data'); tmp.fillRect(0, 0, 1, 1);
        var c = tmp.getImageData(0, 0, 1, 1).data;
        var sg = shade.getContext('2d'), id = sg.createImageData(SR, SR);
        for (var i = 0; i < SR * SR; i++) {
          var v = Math.pow(dens[i] / dmax, 0.55);
          id.data[4 * i] = c[0]; id.data[4 * i + 1] = c[1]; id.data[4 * i + 2] = c[2]; id.data[4 * i + 3] = Math.round(255 * 0.5 * v);
        }
        sg.putImageData(id, 0, 0);
      }
      paintShade();
      DL.onTheme(function () { draw(); paintShade(); });

      function run(d, f) { var h = { done: false }; var t = DL.tween(d, f, function () { h.done = true; }); h.stop = function () { t.stop(); h.done = true; }; return h; }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return; // same step requested again while its motion runs: let it finish
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          var active = slideEl && slideEl.classList.contains('active');
          K.vis(mosaic, s === 0); K.vis(mosL, s === 0); K.draw(mosA, s === 0);
          imgs.forEach(function (im, k) { K.vis(im, k === 0 || s >= 1); });
          shade.style.opacity = s >= 3 ? 1 : 0; K.vis(pLab, s >= 3);
          K.vis(dimL, true);
          a3 = s >= 2 ? 1 : 0;
          if (s === 0) {
            a1 = 0; a2 = 0;
            if (active && !played) {
              played = true; a0 = 0; setMosaic(0); draw();
              tw = run(1900, function (p) { a0 = p; setMosaic(p); draw(); });
            } else { if (active) played = true; a0 = 1; setMosaic(1); draw(); }
          } else if (s === 1) {
            a0 = 1; a2 = 0; played = true;
            if (was === 0) { a1 = 0; draw(); tw = run(1500, function (p) { a1 = p; draw(); }); }
            else { a1 = 1; draw(); }
          } else if (s === 2) {
            a0 = 1; a1 = 1; played = true;
            if (was === 1) { a2 = 0; a3 = 0; draw(); tw = run(1600, function (p) { a2 = p; a3 = ease(p / 0.6); draw(); }); }
            else { a2 = 1; draw(); }
          } else { a0 = 1; a1 = 1; a2 = 1; played = true; draw(); }
        },
        destroy: function () { if (tw) tw.stop(); }
      };

    }
  });
})();
