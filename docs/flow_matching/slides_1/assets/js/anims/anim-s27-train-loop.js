/* anim-s27-train-loop: one flow-matching training step on the cat, on one horizontal line.
 * Deck convention: x1 = image (gold), x0 = noise (blue), x_t = (1 - t) x0 + t x1 (teal), target v = x1 - x0 (green).
 * x_t and the target are EXACT pixel arithmetic (DL.paint), t = 0.37. Velocities shown x0.35 around mid grey (as on slide 23).
 * The prediction is ILLUSTRATIVE: exact target + a small smooth (low-frequency) error; the loss shown is computed on it.
 * Adapted from ref/anims/anim-train-loop.js (DDPM there).
 * Steps: 0 image x1 · 1 noise x0 · 2 t · 3 mix -> x_t · 4 network -> prediction · 5 target, loss, update theta */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 570, S = 176, Y0 = 160, CY = Y0 + S / 2, LY = Y0 + S + 34;
  var TT = 0.37, VSC = 0.35;
  // x positions of the objects on the line
  var X1 = 0, XN = 200, CH = 400, CW = 134, XT = 574, NX = 800, NW = 150, PR = 998, TG = 1232;
  K.register('s27-train-loop', {
    steps: 6,
    size: [W, H],
    captions: [
      'Pick a training image <span class="c-data">x<sub>1</sub></span>',
      'Draw fresh <span class="c-noise">noise x<sub>0</sub></span>, same size as the image',
      'Pick a random time <span class="c-t">t</span> between 0 and 1',
      'Mix them: <span class="c-xt">x<sub>t</sub></span> = (1 − t) · <span class="c-noise">x<sub>0</sub></span> + t · <span class="c-data">x<sub>1</sub></span>',
      'The network sees (<span class="c-xt">x<sub>t</sub></span>, t) and predicts a velocity',
      'Compare with the target <span class="c-v">x<sub>1</sub> − x<sub>0</sub></span>, then update <span class="c-mod">θ</span>'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frame(x, col, dashed) {
        var c = DL.canvas(R, x, Y0, S, '');
        c.style.border = '5px ' + (dashed ? 'dashed ' : 'solid ') + col; c.style.borderRadius = '12px';
        c.style.transition = 'opacity .7s, transform .9s cubic-bezier(.3,.7,.3,1)';
        return c;
      }
      function lab(x, html) { return K.label(R, x, LY, html, 'an-b', 'c'); }
      // arrows first (under the images)
      var arcD = K.path(svg, 'M' + (X1 + S / 2) + ',' + (Y0 - 8) + ' C' + (X1 + S / 2) + ',' + (Y0 - 150) + ' ' + (XT + 120) + ',' + (Y0 - 150) + ' ' + (XT + 120) + ',' + (Y0 - 10), { color: '--c-data', width: 3, arrow: true, arrowSize: 16 });
      var arcN = K.path(svg, 'M' + (XN + S / 2) + ',' + (Y0 - 8) + ' C' + (XN + S / 2) + ',' + (Y0 - 66) + ' ' + (XT + 56) + ',' + (Y0 - 66) + ' ' + (XT + 56) + ',' + (Y0 - 10), { color: '--c-noise', width: 3, arrow: true, arrowSize: 16 });
      var kD = K.label(R, (X1 + S / 2 + XT + 120) / 2, Y0 - 140, '× t', 'an-b c-data', 'c'); kD.inner.style.fontSize = '26px';
      var kN = K.label(R, (XN + S / 2 + XT + 56) / 2, Y0 - 78, '× (1 − t)', 'an-b c-noise', 'c'); kN.inner.style.fontSize = '26px';
      var aT = K.path(svg, K.line(CH + CW + 8, CY, XT - 10, CY), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var aIn = K.path(svg, K.line(XT + S + 8, CY, NX - 10, CY), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      var aOut = K.path(svg, K.line(NX + NW + 8, CY, PR - 10, CY), { color: '--c-mod', width: 3, arrow: true, arrowSize: 16 });
      var LCX = (PR + TG + S) / 2, LOY = LY + 92;
      var bL = K.path(svg, K.line(PR + S / 2, LY + 26, LCX - 30, LOY - 30), { color: '--line', width: 2.5 });
      var bR = K.path(svg, K.line(TG + S / 2, LY + 26, LCX + 30, LOY - 30), { color: '--line', width: 2.5 });
      var NB = CY + NW / 2;
      var upd = K.path(svg, 'M' + (LCX - 225) + ',' + LOY + ' C' + (NX + NW / 2 + 40) + ',' + LOY + ' ' + (NX + NW / 2) + ',' + (LOY - 10) + ' ' + (NX + NW / 2) + ',' + (NB + 12), { color: '--c-mod', width: 3, arrow: true, arrowSize: 16 });
      var updL = K.label(R, NX + NW / 2 - 18, LOY - 20, 'update <span class="c-mod">θ</span>', 'an-b', 'r'); updL.inner.style.fontSize = '26px';

      // objects
      var cD = frame(X1, 'var(--c-data)'), cN = frame(XN, 'var(--c-noise)'), cT = frame(XT, 'var(--c-xt)');
      var cP = frame(PR, 'var(--c-mod)', true), cV = frame(TG, 'var(--c-v)');
      var lD = lab(X1 + S / 2, '<span class="c-data">image x<sub>1</sub></span>');
      var lN = lab(XN + S / 2, '<span class="c-noise">noise x<sub>0</sub></span>');
      var lT = lab(XT + S / 2, '<span class="c-xt">x<sub>t</sub></span>');
      var lP = lab(PR + S / 2, '<span class="c-mod">v<sub>θ</sub>(x<sub>t</sub>, t)</span>');
      var tagP = K.label(R, PR + S / 2, Y0 - 22, '<span class="tag-ill">illustrative</span>', '', 'c');
      var lV = lab(TG + S / 2, '<span class="c-v">target x<sub>1</sub> − x<sub>0</sub></span>');
      // t chip with its [0, 1] track
      var chip = K.box(R, CH, CY - 50, CW, 100, 'an-tok');
      chip.style.borderColor = 'var(--c-t)'; chip.style.borderWidth = '3px'; chip.style.fontSize = '36px'; chip.style.borderRadius = '14px';
      var trk = K.s('g', null, svg), TX0 = CH + 8, TX1 = CH + CW - 8, TYk = CY + 82;
      K.s('line', { x1: TX0, y1: TYk, x2: TX1, y2: TYk, style: 'stroke:var(--line);stroke-width:4;stroke-linecap:round' }, trk);
      var knob = K.s('circle', { cx: TX0, cy: TYk, r: 9, style: 'fill:var(--c-t);transition:none' }, trk);
      var t0l = K.label(R, TX0, TYk + 24, '0', 'an-muted', 'c'), t1l = K.label(R, TX1, TYk + 24, '1', 'an-muted', 'c');
      [t0l, t1l].forEach(function (l) { l.inner.style.fontSize = '20px'; });
      // network
      var net = K.box(R, NX, CY - NW / 2, NW, NW, 'an-card an-cell');
      net.style.borderColor = 'var(--c-mod)'; net.style.borderWidth = '3px'; net.style.background = K.tint('--c-mod', 14);
      net.style.flexDirection = 'column'; net.style.fontFamily = 'var(--font-body)';
      net.innerHTML = '<span class="c-mod an-b" style="font-size:54px;line-height:1">v<sub>θ</sub></span><span class="an-muted" style="font-size:20px;margin-top:6px">network</span>';
      net.style.transition = 'opacity .55s, box-shadow .4s';
      // loss
      var loss = K.label(R, LCX, LOY, '', 'an-b', 'c'); loss.inner.style.fontSize = '30px';

      var img = null, eps = null, epsAlt = [], vel = null, pred = null, mse = 0, Tm = TT, anims = [], cur = -1;
      function paintMix() { if (img) DL.paint(cT, img, [[1 - Tm, eps], [Tm, img.px]]); }
      function setChip(t) {
        chip.innerHTML = '<span class="c-t an-b">t = ' + t.toFixed(2).replace(/^0/, '0') + '</span>';
        knob.setAttribute('cx', TX0 + (TX1 - TX0) * t);
      }
      function lossTxt(v) { loss.inner.innerHTML = '‖ <span class="c-mod">v<sub>θ</sub></span> − <span class="c-v">(x<sub>1</sub> − x<sub>0</sub>)</span> ‖² = <span class="an-mono">' + v.toFixed(3) + '</span>'; }
      chip.style.fontSize = '31px'; chip.style.fontFamily = 'var(--font-body)';
      DL.cat(function (im) {
        img = im; var n = im.w * im.h * 3, i;
        eps = DL.noise(n, 'cat-eps');
        for (var k = 0; k < 5; k++) epsAlt.push(DL.noise(n, 'roll-' + k));
        vel = new Float32Array(n); pred = new Float32Array(n);
        // smooth error: a coarse 6 x 6 x 3 Gaussian grid, bilinearly upsampled
        var G = 6, g = DL.noise(G * G * 3, 'pred-err'), A = 0.3, w = im.w, h = im.h;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
          var u = x / (w - 1) * (G - 1), v = y / (h - 1) * (G - 1), ix = Math.min(G - 2, Math.floor(u)), iy = Math.min(G - 2, Math.floor(v)), fx = u - ix, fy = v - iy;
          for (var c = 0; c < 3; c++) {
            var q = function (a, b) { return g[3 * (b * G + a) + c]; };
            var e = (1 - fx) * (1 - fy) * q(ix, iy) + fx * (1 - fy) * q(ix + 1, iy) + (1 - fx) * fy * q(ix, iy + 1) + fx * fy * q(ix + 1, iy + 1);
            i = 3 * (y * w + x) + c;
            vel[i] = im.px[i] - eps[i]; pred[i] = vel[i] + A * e; mse += (A * e) * (A * e);
          }
        }
        mse /= n;
        DL.paint(cD, im, [[1, im.px]]);
        DL.paint(cN, im, [[1, eps]]);
        DL.paintSigned(cV, im, vel, VSC);
        DL.paintSigned(cP, im, pred, VSC);
        paintMix();
        if (cur >= 5) lossTxt(mse);
      });
      function stopAll() { anims.forEach(function (a) { a.stop(); }); anims = []; }
      function slideFrom(c, on, dx, sc) { c.style.opacity = on ? 1 : 0; c.style.transform = on ? 'none' : 'translateX(' + dx + 'px) scale(' + sc + ')'; }
      return {
        update: function (s) {
          stopAll();
          var prev = cur; cur = s;
          K.vis(cD, true); K.vis(lD, true);
          K.vis(cN, s >= 1); K.vis(lN, s >= 1);
          K.vis(chip, s >= 2); K.vis(trk, s >= 2); K.vis(t0l, s >= 2); K.vis(t1l, s >= 2);
          K.draw(arcD, s >= 3); K.draw(arcN, s >= 3); K.vis(kD, s >= 3); K.vis(kN, s >= 3); K.draw(aT, s >= 3);
          K.vis(cT, s >= 3); K.vis(lT, s >= 3);
          K.vis(net, s >= 4); K.draw(aIn, s >= 4); K.draw(aOut, s >= 4); K.vis(lP, s >= 4); K.vis(tagP, s >= 4);
          slideFrom(cP, s >= 4, (NX + NW / 2) - (PR + S / 2), 0.3);
          K.vis(cV, s >= 5); K.vis(lV, s >= 5); K.draw(bL, s >= 5); K.draw(bR, s >= 5); K.vis(loss, s >= 5);
          K.draw(upd, s >= 5); K.vis(updL, s >= 5);
          net.style.boxShadow = 'none';
          // motions
          if (s === 1 && prev === 0 && img) {          // the noise "rolls" a few times, then settles
            anims.push(DL.tween(900, function (p) {
              var k = Math.min(5, Math.floor(p * 6));
              DL.paint(cN, img, [[1, k < 5 ? epsAlt[k] : eps]]);
            }));
          } else if (img) DL.paint(cN, img, [[1, eps]]);
          if (s === 2 && prev === 1) {                 // t wanders on [0, 1], settles at 0.37
            var r = K.rng('t-roll'), seq = [0.82, 0.14, 0.63, 0.29, 0.91, 0.52, TT];
            anims.push(DL.tween(1300, function (p) {
              var k = Math.min(seq.length - 1, Math.floor(p * seq.length)); setChip(seq[k]);
            }));
          } else setChip(TT);
          if (s === 3 && prev === 2) {                 // the mix fades from pure noise to t = 0.37
            Tm = 0; paintMix();
            anims.push(DL.tween(1500, function (p) { Tm = TT * DL.ease(p); paintMix(); }));
          } else { Tm = TT; paintMix(); }
          if (s === 5) {
            if (prev === 4 && img) {
              lossTxt(0);
              anims.push(DL.tween(900, function (p) { lossTxt(mse * p); }, function () {
                net.style.boxShadow = '0 0 0 8px ' + K.tint('--c-mod', 35);
                setTimeout(function () { if (cur === 5) net.style.boxShadow = 'none'; }, 700);
              }));
            } else lossTxt(mse);
          }
        },
        destroy: stopAll
      };
    }
  });
})();
