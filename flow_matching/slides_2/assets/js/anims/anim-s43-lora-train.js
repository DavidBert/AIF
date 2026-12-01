/* anim-s43-lora-train: training a LoRA = the lecture-1 training step (anim-s27-train-loop) on a handful of photos of one
 * subject, with a frozen network body and a small bright LoRA part (B tall and thin, A wide and flat; B starts at 0).
 * The subject photos are the deck's own cat images (cat256, the SiT-XL/2 cat sit_N32, the VAE reconstruction
 * src_recon shown as a closer crop): they stand in for 3-5 photos of one subject (DreamBooth / textual inversion use 3-5).
 * x_t and the target x1 - x0 are EXACT pixel arithmetic on the cat (DL.paint), t = 0.37, velocities x0.35 around mid grey.
 * The prediction is ILLUSTRATIVE (exact target + a smooth error, as on lecture-1 slide 27); the loss is computed on it.
 * Steps: 0 the photos + the network (frozen body, LoRA with B = 0) · 1 the usual training step ·
 *        2 the gradient reaches only the LoRA: A and B change, W does not · 3 the caption with a rare token [V] */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1500, H = 640, DPR = 2;
  var CY = 300, S = 130, TS = 112;
  var DX = 34, DYs = [CY - 190, CY - 56, CY + 78];          // dataset thumbnails
  var X1 = 230, XN = 400, XT = 590, Y0 = CY - S / 2;
  var NX = 790, NW = 322, NH = 230, NY = CY - NH / 2;
  var PR = 1180, TG = 1342;
  var TT = 0.37, VSC = 0.35;
  // inside the network: frozen grid and the LoRA pair (Γ shape: A on top, B below its left end)
  var GN = 8, GP = 19, GC = 16, GX = NX + 22, GY = NY + 44;
  var LN = 6, LP = 14, LC = 12, LR = 2, LD = LN * LP - (LP - LC), LRD = LR * LP - (LP - LC);
  var LBX = NX + 198, LAY = NY + 56, LBY = LAY + LRD + 5, LAX = LBX + LRD + 5;
  var SRC = ['assets/img/cat256.jpg', 'assets/img/run/sit_N32.jpg', 'assets/img/run3/src_recon.jpg'];

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }

  K.register('s43-lora-train', {
    steps: 4,
    size: [W, H],
    captions: [
      'A few photos of one subject, a frozen model with a small <span class="c-mod">LoRA</span>',
      'The usual training step: noise, mix, predict, <b>same loss</b>',
      'The gradient reaches only <span class="c-mod">A and B</span>: W stays frozen',
      'Each caption uses a rare word, <span class="c-cond">[V]</span>, that comes to mean this cat'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg, C = {};
      function readColours() { C.m = rgb('--c-mod'); C.mu = rgb('--muted'); C.bg = rgb('--surface'); C.fg = rgb('--fg'); C.fz = mixc(C.mu, C.m, 0.35); }
      readColours();

      // ---- dataset thumbnails (the subject)
      var lSub = K.label(R, DX + TS / 2, DYs[0] - 30, '<span class="c-data an-b">the subject</span>', '', 'c'); lSub.inner.style.fontSize = '26px';
      var thumbs = SRC.map(function (src, k) {
        var d = K.box(R, DX, DYs[k], TS, TS, '');
        d.style.cssText += ';border:4px solid var(--c-data);border-radius:12px;background-image:url(' + src + ');background-repeat:no-repeat;' +
          (k === 2 ? 'background-size:170%;background-position:42% 38%' : 'background-size:cover;background-position:center');
        return d;
      });

      // ---- arrows (under the objects)
      var arcD = K.path(svg, 'M' + (X1 + S / 2) + ',' + (Y0 - 8) + ' C' + (X1 + S / 2) + ',' + (Y0 - 110) + ' ' + (XT + 90) + ',' + (Y0 - 110) + ' ' + (XT + 90) + ',' + (Y0 - 10), { color: '--c-data', width: 3, arrow: true, arrowSize: 15 });
      var arcN = K.path(svg, 'M' + (XN + S / 2) + ',' + (Y0 - 8) + ' C' + (XN + S / 2) + ',' + (Y0 - 52) + ' ' + (XT + 40) + ',' + (Y0 - 52) + ' ' + (XT + 40) + ',' + (Y0 - 10), { color: '--c-noise', width: 3, arrow: true, arrowSize: 15 });
      var aIn = K.path(svg, K.line(XT + S + 8, CY, NX - 10, CY), { color: '--c-xt', width: 3, arrow: true, arrowSize: 15 });
      var aOut = K.path(svg, K.line(NX + NW + 8, CY, PR - 10, CY), { color: '--c-mod', width: 3, arrow: true, arrowSize: 15 });
      var LCX = (PR + TG + S) / 2, LOY = Y0 + S + 104;
      var bL = K.path(svg, K.line(PR + S / 2, Y0 + S + 46, LCX - 26, LOY - 26), { color: '--line', width: 2.5 });
      var bR = K.path(svg, K.line(TG + S / 2, Y0 + S + 46, LCX + 26, LOY - 26), { color: '--line', width: 2.5 });
      var LoX = LBX + LRD / 2, LoY = LBY + LD + 8;
      var grad = K.path(svg, 'M' + (LCX - 190) + ',' + LOY + ' C' + (LoX + 60) + ',' + LOY + ' ' + LoX + ',' + (LOY - 10) + ' ' + LoX + ',' + (NY + NH + 14), { color: '--c-mod', width: 4, arrow: true, arrowSize: 18 });
      var gradL = K.label(R, LoX - 16, LOY + 6, 'update <span class="c-mod an-b">A, B</span> only', 'an-b', 'r'); gradL.inner.style.fontSize = '26px';
      var cond = K.path(svg, K.line(NX + NW / 2, NY - 62, NX + NW / 2, NY - 10), { color: '--c-cond', width: 3, arrow: true, arrowSize: 15 });

      // ---- images of the step
      function frame(x, col, dashed) {
        var c = DL.canvas(R, x, Y0, S, '');
        c.style.border = '4px ' + (dashed ? 'dashed ' : 'solid ') + col; c.style.borderRadius = '12px';
        c.style.transition = 'opacity .6s, transform .9s cubic-bezier(.3,.7,.3,1)';
        return c;
      }
      var cD = frame(X1, 'var(--c-data)'), cN = frame(XN, 'var(--c-noise)'), cT = frame(XT, 'var(--c-xt)');
      var cP = frame(PR, 'var(--c-mod)', true), cV = frame(TG, 'var(--c-v)');
      function lab(x, html) { var l = K.label(R, x, Y0 + S + 24, html, 'an-b', 'c'); l.inner.style.fontSize = '24px'; return l; }
      var lD = lab(X1 + S / 2, '<span class="c-data">x<sub>1</sub></span>');
      var lN = lab(XN + S / 2, '<span class="c-noise">noise x<sub>0</sub></span>');
      var lT = lab(XT + S / 2, '<span class="c-xt">x<sub>t</sub></span>');
      var lP = lab(PR + S / 2, '<span class="c-mod">v<sub>θ</sub></span> <span class="tag-ill">illustrative</span>');
      var lV = lab(TG + S / 2, '<span class="c-v">x<sub>1</sub> − x<sub>0</sub></span>');
      var lt = K.label(R, XT + 60, Y0 - 128, '<span class="c-t an-b">t = 0.37</span>', '', 'c'); lt.inner.style.fontSize = '24px';
      var loss = K.label(R, LCX, LOY, '', 'an-b', 'c'); loss.inner.style.fontSize = '27px';

      // ---- network: frame + canvas (frozen grid, LoRA pair)
      var net = K.box(R, NX, NY, NW, NH, 'an-card');
      net.style.borderColor = 'var(--c-mod)'; net.style.borderWidth = '3px'; net.style.transition = 'box-shadow .4s';
      var ncv = K.h('canvas', { class: 'an-abs' }, R); ncv.width = NW * DPR; ncv.height = NH * DPR; K.pos(ncv, NX, NY, NW, NH);
      var ng = ncv.getContext('2d');
      var nT = K.label(R, NX + 16, NY + 22, '<span class="c-mod an-b">v<sub>θ</sub></span>', '', 'l'); nT.inner.style.fontSize = '30px';
      var nF = K.label(R, GX + (GN * GP - (GP - GC)) / 2, GY + (GN * GP - (GP - GC)) / 2, 'frozen', 'an-b', 'c');
      nF.inner.style.cssText += ';font-size:24px;color:var(--muted);background:var(--surface);padding:0 10px;border-radius:8px';
      var nL = K.label(R, LBX + (LRD + 5 + LD) / 2, LBY + LD + 24, 'LoRA', 'an-b c-mod', 'c'); nL.inner.style.fontSize = '24px';
      var nA = K.label(R, LAX + LD / 2, LAY - 16, 'A', 'an-b c-mod', 'c'); nA.inner.style.fontSize = '22px';
      var nB = K.label(R, LBX - 6, LBY + LD / 2, 'B', 'an-b c-mod', 'r'); nB.inner.style.fontSize = '22px';
      var rr = K.rng('s43'), gw = [], A0 = [], A1 = [], B1 = [], i;
      for (i = 0; i < GN * GN; i++) gw.push(0.3 + 0.45 * rr());
      for (i = 0; i < LR * LN; i++) { A0.push(rr()); A1.push(rr()); }
      for (i = 0; i < LN * LR; i++) B1.push(rr());
      var Lt = 0, glow = 0;              // Lt: training progress of the LoRA (B: 0 -> trained; A: init -> trained)
      function pnet() {
        var g = ng; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, NW, NH);
        var a, b, ox = -NX, oy = -NY;
        for (a = 0; a < GN; a++) for (b = 0; b < GN; b++) { g.fillStyle = css(C.fz, gw[a * GN + b]); rrect(g, GX + ox + b * GP, GY + oy + a * GP, GC, GC, 3); g.fill(); }
        if (glow > 0) { g.fillStyle = css(C.m, 0.18 * glow); rrect(g, LBX + ox - 12, LAY + oy - 10, LRD + LD + 29, LRD + LD + 25, 10); g.fill(); }
        for (a = 0; a < LR; a++) for (b = 0; b < LN; b++) {             // A (wide, flat): Gaussian init, then trained
          var va = A0[a * LN + b] * (1 - Lt) + A1[a * LN + b] * Lt;
          g.fillStyle = css(C.m, 0.4 + 0.6 * va); rrect(g, LAX + ox + b * LP, LAY + oy + a * LP, LC, LC, 2); g.fill();
        }
        for (a = 0; a < LN; a++) for (b = 0; b < LR; b++) {             // B (tall, thin): zero (empty), then trained
          var x = LBX + ox + b * LP, y = LBY + oy + a * LP;
          rrect(g, x, y, LC, LC, 2); g.fillStyle = css(C.bg, 1); g.fill(); g.strokeStyle = css(C.m, 0.8); g.lineWidth = 1.2; g.stroke();
          if (Lt > 0) { g.fillStyle = css(C.m, Lt * (0.4 + 0.6 * B1[a * LR + b])); rrect(g, x, y, LC, LC, 2); g.fill(); }
        }
      }
      pnet();
      // ---- caption chip with the rare token
      var chip = K.box(R, NX + NW / 2 - 170, NY - 116, 340, 54, 'an-tok');
      chip.style.cssText += ';border-color:var(--c-cond);border-width:3px;font-family:var(--font-body);font-size:28px;border-radius:12px';
      chip.innerHTML = '<span>“a photo of <span class="c-cond an-b">[V]</span> cat”</span>';

      // ---- pixel data (exact)
      var img = null, eps = null, vel = null, pred = null, mse = 0, Tm = TT;
      DL.cat(function (im) {
        img = im; var n = im.w * im.h * 3;
        eps = DL.noise(n, 's43-eps');
        vel = new Float32Array(n); pred = new Float32Array(n);
        var G = 6, gr = DL.noise(G * G * 3, 's43-err'), Aerr = 0.3, w = im.w, h = im.h;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
          var u = x / (w - 1) * (G - 1), v = y / (h - 1) * (G - 1), ix = Math.min(G - 2, Math.floor(u)), iy = Math.min(G - 2, Math.floor(v)), fx = u - ix, fy = v - iy;
          for (var c = 0; c < 3; c++) {
            var q = function (a2, b2) { return gr[3 * (b2 * G + a2) + c]; };
            var e = (1 - fx) * (1 - fy) * q(ix, iy) + fx * (1 - fy) * q(ix + 1, iy) + (1 - fx) * fy * q(ix, iy + 1) + fx * fy * q(ix + 1, iy + 1);
            var j = 3 * (y * w + x) + c;
            vel[j] = im.px[j] - eps[j]; pred[j] = vel[j] + Aerr * e; mse += (Aerr * e) * (Aerr * e);
          }
        }
        mse /= n;
        DL.paint(cD, im, [[1, im.px]]); DL.paint(cN, im, [[1, eps]]);
        DL.paintSigned(cV, im, vel, VSC); DL.paintSigned(cP, im, pred, VSC);
        paintMix(); if (cur >= 1) lossTxt(mse);
      });
      function paintMix() { if (img) DL.paint(cT, img, [[1 - Tm, eps], [Tm, img.px]]); }
      function lossTxt(v) { loss.inner.innerHTML = '‖ <span class="c-mod">v<sub>θ</sub></span> − <span class="c-v">(x<sub>1</sub> − x<sub>0</sub>)</span> ‖² = <span class="an-mono">' + v.toFixed(3) + '</span>'; }
      DL.onTheme(function () { readColours(); pnet(); });

      var cur = -1, anims = [];
      function stopAll() { anims.forEach(function (a2) { a2.stop(); }); anims = []; }
      function place(c, on, dx, dy, sc) { c.style.opacity = on ? 1 : 0; c.style.transform = on ? 'none' : 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')'; }
      var stepEls = [cN, lN, arcD, arcN, lt, cT, lT, aIn, aOut, lP, cV, lV, bL, bR, loss];
      function showStep1(on, upto) {     // upto: 0..1 progress of the reveal order
        var k = upto === undefined ? 1 : upto;
        function at(th) { return on && k >= th; }
        K.vis(lD, at(0.05));
        K.vis(cN, at(0.18)); K.vis(lN, at(0.18));
        K.draw(arcD, at(0.32)); K.draw(arcN, at(0.32)); K.vis(lt, at(0.32));
        K.vis(cT, at(0.36)); K.vis(lT, at(0.36));
        K.draw(aIn, at(0.55)); K.draw(aOut, at(0.66)); K.vis(lP, at(0.66));
        K.vis(cV, at(0.78)); K.vis(lV, at(0.78)); K.draw(bL, at(0.86)); K.draw(bR, at(0.86)); K.vis(loss, at(0.86));
      }
      return {
        update: function (s) {
          stopAll(); var prev = cur; cur = s;
          net.style.boxShadow = 'none';
          // the picked photo (x1) comes from the first thumbnail
          var dx = (DX + TS / 2) - (X1 + S / 2), dy = (DYs[0] + TS / 2) - (Y0 + S / 2);
          place(cD, s >= 1, dx, dy, TS / S);
          place(cP, s >= 1, (NX + NW / 2) - (PR + S / 2), 0, 0.3);
          showStep1(s >= 1);
          Tm = TT; paintMix();
          if (s >= 1 && img) lossTxt(mse);
          if (s === 1 && prev === 0) {
            showStep1(true, 0); place(cP, false, (NX + NW / 2) - (PR + S / 2), 0, 0.3); Tm = 0; paintMix(); lossTxt(0);
            anims.push(DL.tween(3200, function (p) {
              showStep1(true, p);
              if (p >= 0.36) { Tm = TT * DL.ease(seg(p, 0.36, 0.55)); paintMix(); }
              if (p >= 0.66) place(cP, true, 0, 0, 1);
              if (p >= 0.86 && img) lossTxt(mse * seg(p, 0.86, 1));
            }, function () { showStep1(true, 1); Tm = TT; paintMix(); if (img) lossTxt(mse); }));
          }
          // gradient into the LoRA only
          K.draw(grad, s >= 2); K.vis(gradL, s >= 2);
          Lt = s >= 2 ? 1 : 0; glow = 0;
          if (s === 2 && prev === 1) {
            Lt = 0; K.vis(gradL, false);
            anims.push(DL.tween(2600, function (p) {
              if (p >= 0.3) K.vis(gradL, true);
              glow = Math.sin(Math.PI * seg(p, 0.25, 1)); Lt = DL.ease(seg(p, 0.3, 1)); pnet();
            }, function () { glow = 0; Lt = 1; pnet(); }));
          }
          pnet();
          // the caption with the rare token
          K.vis(chip, s >= 3); K.draw(cond, s >= 3);
          if (s === 3 && prev === 2) {
            chip.style.transform = 'scale(0.6)'; void chip.offsetWidth; chip.style.transform = 'none';
          } else chip.style.transform = 'none';
        },
        destroy: stopAll
      };
    }
  });
})();
