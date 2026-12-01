/* anim-g2-gan: how a GAN works, on a REAL GAN trained on MNIST (window.GENREAL.gan, run 2026-11-21, lab/real_gan.py).
 * Everything shown is exported data:
 *   - the grey strip = the 64 numbers of the fixed noise vector z_0 (torch.randn(12, 64, seed 2026)[0], reproduced below);
 *   - generated images = gan.noise.imgs[c][k] (checkpoints 0, 100, 500, 1000, 3000, 8000, 15000, 30000);
 *   - D's bars = gan.d_scores: per-image at iteration 500 (steps 1-2), mean over the 12 fixed real / 12 generated
 *     images at each checkpoint (step 3); between checkpoints the counter and bars are interpolated for display only;
 *   - digit histogram = gan.classes (2000 generated vs 2000 real, judged by the classifier);
 *   - "74% recognised" = GENREAL.metrics.gan.recognised, VAE = metrics.vae.recognised.
 * Steps: 0 generator: z -> G -> speckle · 1 discriminator: real + generated -> D -> two bars (iteration 500)
 *        · 2 the game: D's arrows on the bars, G's signal back through D · 3 training plays 0 -> 30,000
 *        · 4 digit histogram + trilemma. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 650;
  // z_0: first of the 12 fixed noise vectors of the run (64 numbers, rounded to 2 decimals)
  var Z0 = [-0.18, 0.73, 0.62, 0.12, -0.03, -0.74, -1.36, -0.02, -0.55, 0.22, -1.5, 0.34, -0.19, -0.9, 1.0, 0.04, 0.24, 0.07, 0.9, -0.81, -0.53, 1.58, 1.45, -1.08, -2.19, 1.54, -0.78, 2.19, 0.93, 0.68, -0.6, 0.6, 0.95, -0.92, 0.43, -1.03, -1.19, 0.61, -0.86, 0.62, -1.68, -0.92, 0.23, 0.71, 1.3, 0.9, -0.48, -0.75, -0.93, -1.67, -0.08, -0.41, 0.46, 1.13, 0.05, -0.89, 0.4, -0.47, -1.21, -1.57, 0.45, -0.35, -0.09, 0.84];
  var KF = 0, KR = 10, C1 = 2;                 // generated sample z_0, real digit "8", checkpoint index of iteration 500
  var ROW = [0, 1, 2, 3, 4, 5, 8, 11];         // 8 of the 12 fixed noise vectors shown in step 3
  // geometry
  var ZC = 13, ZG = 2, ZCOLS = 16, ZW = ZCOLS * ZC + (ZCOLS - 1) * ZG, ZH = 4 * ZC + 3 * ZG, ZX = 22, ZY = 320 - ZH / 2;
  var GX = 300, GY = 230, GS = 180, GCX = GX + GS / 2, GCY = GY + GS / 2;
  var FX = 590, FY = 245, FS = 150, RX = 590, RY = 30, RS = 150;
  var DX = 840, DY = 125, DS = 180, DCX = DX + DS / 2, DCY = DY + DS / 2;
  var THX = 1052, TS = 46, BX = 1110, BW = 280, BH = 38, YR = 175, YF = 265;   // bars: centre y of real / fake bar
  var RWX = 236, RWY = 468, RWS = 96, RWG = 14;
  var CX0 = 40, CGW = 86, CBASE = 570, CSC = 560, CBW = 30;                       // class chart
  var DCOL = '--q';                                                               // discriminator colour (violet)

  K.register('g2-gan', {
    steps: 5,
    size: [W, H],
    captions: [
      'The <span class="c-mod an-b">generator</span> turns 64 random numbers into an image',
      'The <span class="an-b" style="color:var(--q)">discriminator</span> scores each image: probability that it is real',
      '<span style="color:var(--q)">D</span> learns to tell them apart, <span class="c-mod">G</span> learns to fool <span style="color:var(--q)">D</span>',
      'Training: the same noise vectors slowly become digits',
      'Sharp digits in one pass, but some digits come out too rarely'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg, GR = window.GENREAL, GA = GR.gan, it = GA.iters, NC = it.length - 1;
      var imgs = GA.noise.imgs, ds = GA.d_scores, cls = GA.classes;
      var slide = st.root.closest('.slide') || document.body;
      // preload every image used so swaps never flicker
      var cache = [];
      imgs.forEach(function (row) { row.forEach(function (src) { var im = new Image(); im.src = src; cache.push(im); }); });

      function fmtIt(v) { return v.toLocaleString('en-US'); }
      function pic(x, y, s, border, rad) {
        var d = K.box(R, x, y, s, s, '');
        d.style.border = border; d.style.borderRadius = (rad || 12) + 'px'; d.style.overflow = 'hidden'; d.style.background = '#000';
        var a = K.h('img', { src: imgs[0][0], style: 'position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;display:block' }, d);
        var b = K.h('img', { src: imgs[0][0], style: 'position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;display:block;opacity:0' }, d);
        d.set = function (sa, sb, f) {
          if (a.getAttribute('src') !== sa) a.setAttribute('src', sa);
          if (sb && b.getAttribute('src') !== sb) b.setAttribute('src', sb);
          b.style.opacity = sb ? f : 0;
        };
        return d;
      }
      function netBox(x, y, s, col, letter, word) {
        var b = K.box(R, x, y, s, s, 'an-card an-cell');
        b.style.borderColor = 'var(' + col + ')'; b.style.borderWidth = '4px'; b.style.borderRadius = '22px';
        b.style.background = K.tint(col, 14); b.style.flexDirection = 'column'; b.style.fontFamily = 'var(--font-body)';
        b.innerHTML = '<span class="an-b" style="color:var(' + col + ');font-size:84px;line-height:1">' + letter + '</span>' +
          '<span class="an-b" style="color:var(' + col + ');font-size:24px;margin-top:8px">' + word + '</span>';
        b.style.transition = 'box-shadow .35s';
        return b;
      }
      function lab(x, y, html, cls, anchor, fs) { var l = K.label(R, x, y, html, cls, anchor); l.inner.style.fontSize = (fs || 24) + 'px'; return l; }

      /* ---- arrows under the boxes (base svg) ---- */
      var aZ = K.path(svg, K.line(ZX + ZW + 8, GCY, GX - 10, GCY), { color: '--muted', width: 3, arrow: true, arrowSize: 16 });
      var aG = K.path(svg, K.line(GX + GS + 8, GCY, FX - 12, GCY), { color: '--c-mod', width: 3, arrow: true, arrowSize: 16 });
      var aR = K.path(svg, K.hcurve(RX + RS + 10, RY + RS / 2, DX - 12, DCY - 40), { color: '--c-data', width: 3, arrow: true, arrowSize: 16 });
      var aF = K.path(svg, K.hcurve(FX + FS + 10, GCY, DX - 12, DCY + 40), { color: '--c-mod', width: 3, arrow: true, arrowSize: 16 });
      var aDR = K.path(svg, K.hcurve(DX + DS + 8, DCY - 20, THX - 8, YR), { color: DCOL, width: 3, arrow: true, arrowSize: 14 });
      var aDF = K.path(svg, K.hcurve(DX + DS + 8, DCY + 20, THX - 8, YF), { color: DCOL, width: 3, arrow: true, arrowSize: 14 });

      /* ---- noise z ---- */
      var zl = lab(ZX + ZW / 2, ZY - 30, 'noise <span class="an-b">z</span>', 'c-noise', 'c', 26);
      var zs = lab(ZX + ZW / 2, ZY + ZH + 28, '64 random numbers', 'an-muted', 'c', 22);
      function zStrip(x, y) {
        var w = K.box(R, x, y, ZW, ZH, '');
        Z0.forEach(function (v, i) {
          var c = K.h('div', { class: 'an-vcell' }, w), r = Math.floor(i / ZCOLS), q = i % ZCOLS;
          c.style.width = c.style.height = ZC + 'px'; c.style.left = q * (ZC + ZG) + 'px'; c.style.top = r * (ZC + ZG) + 'px';
          var p = Math.round(K.clamp(50 + v * 22, 4, 96));
          c.style.background = 'color-mix(in srgb, var(--fg) ' + p + '%, var(--surface))';
        });
        w.style.transition = 'none';
        return w;
      }
      var zStr = zStrip(ZX, ZY), zGhost = zStrip(ZX, ZY); zGhost.style.opacity = 0; zGhost.style.transformOrigin = '50% 50%';

      /* ---- the two networks ---- */
      var Gb = netBox(GX, GY, GS, '--c-mod', 'G', 'generator');
      var Db = netBox(DX, DY, DS, DCOL, 'D', 'discriminator'); Db.style.paddingBottom = '34px';

      /* ---- images ---- */
      var Fi = pic(FX, FY, FS, '5px dashed var(--c-mod)'); Fi.style.transition = 'none'; Fi.style.transformOrigin = '50% 50%';
      var Fl = lab(FX + FS / 2, FY + FS + 24, 'generated', 'c-mod an-b', 'c', 24);
      var Ri = pic(RX, RY, RS, '5px solid var(--c-data)'); Ri.set(GA.real[KR].src);
      var Rl = lab(RX - 22, RY + RS / 2, 'a real digit', 'c-data an-b', 'r', 24);
      // ghosts that fly into D
      var gR = pic(RX, RY, RS, '5px solid var(--c-data)'); gR.set(GA.real[KR].src); gR.style.transition = 'none'; gR.style.opacity = 0;
      var gF = pic(FX, FY, FS, '5px dashed var(--c-mod)'); gF.style.transition = 'none'; gF.style.opacity = 0;
      [gR, gF].forEach(function (g) { g.style.transformOrigin = '0 0'; });

      /* ---- D's output: two bars ---- */
      var hdr = lab(BX + BW / 2, 112, 'probability <i>real</i>', 'an-muted', 'c', 24);
      var cnt = lab(BX + BW / 2, 52, '', 'an-mono', 'c', 26);
      var bars = K.s('g', null, svg);
      [YR, YF].forEach(function (y) { K.s('rect', { x: BX, y: y - BH / 2, width: BW, height: BH, rx: 6, style: 'fill:var(--surface-2);stroke:var(--line);stroke-width:2' }, bars); });
      K.s('line', { x1: BX + BW / 2, y1: YR - BH / 2 - 10, x2: BX + BW / 2, y2: YF + BH / 2 + 10, style: 'stroke:var(--muted);stroke-width:2;stroke-dasharray:5 5' }, bars);
      var bR = K.s('rect', { x: BX, y: YR - BH / 2, width: 0, height: BH, rx: 6, style: 'fill:var(--c-data);transition:none' }, bars);
      var bF = K.s('rect', { x: BX, y: YF - BH / 2, width: 0, height: BH, rx: 6, style: 'fill:var(--c-mod);transition:none' }, bars);
      var t0 = lab(BX, YF + BH / 2 + 20, '0', 'an-muted', 'c', 20), t5 = lab(BX + BW / 2, YF + BH / 2 + 20, '0.5', 'an-muted', 'c', 20), t1 = lab(BX + BW, YF + BH / 2 + 20, '1', 'an-muted', 'c', 20);
      var vR = lab(BX, YR, '', 'an-mono an-b', 'l', 24), vF = lab(BX, YF, '', 'an-mono an-b', 'l', 24);
      vR.inner.style.color = 'var(--c-data-ink)'; vF.inner.style.color = 'var(--c-mod)';
      [vR, vF].forEach(function (v) { v.inner.style.background = 'var(--surface)'; v.inner.style.padding = '0 5px'; v.inner.style.borderRadius = '6px'; });
      var thR = pic(THX, YR - TS / 2, TS, '3px solid var(--c-data)', 8); thR.set(GA.real[KR].src);
      var thF = pic(THX, YF - TS / 2, TS, '3px dashed var(--c-mod)', 8);

      /* ---- the game: training signals (layer above the boxes) ---- */
      var top = st.layer();
      var dUp = K.path(top, '', { color: DCOL, width: 4, arrow: true, arrowSize: 16 });
      var dDn = K.path(top, '', { color: DCOL, width: 4, arrow: true, arrowSize: 16 });
      var dLab = lab(BX + BW / 2 + 40, 352, 'D: tell them apart', 'an-b', 'c', 26); dLab.inner.style.color = 'var(--q)';
      var FBY = 448;
      var gBack = K.path(top, 'M1170,' + (YF + BH / 2 + 6) + ' C1170,360 1050,340 1010,' + (DY + DS - 26) + ' L866,' + (DY + DS - 26) +
        ' C820,' + (DY + DS - 26) + ' 800,' + FBY + ' 720,' + FBY + ' L520,' + FBY + ' C450,' + FBY + ' ' + (GCX + 10) + ',' + (FBY - 4) + ' ' + GCX + ',' + (GY + GS + 10),
      { color: '--c-mod', width: 4, arrow: true, arrowSize: 18 });
      var gLab = lab(620, FBY + 26, 'G: fool D', 'c-mod an-b', 'c', 26);

      /* ---- training: a row of 8 generated images ---- */
      var rowL = lab(RWX - 22, RWY + RWS / 2, 'same 8 z', 'c-mod an-b', 'r', 22);
      var row = ROW.map(function (k, j) { return pic(RWX + j * (RWS + RWG), RWY, RWS, '3px dashed var(--c-mod)', 10); });
      var rowBox = [rowL].concat(row);

      /* ---- what it misses: digit classes (2000 generated vs 2000 real) ---- */
      var chart = K.s('g', null, svg), cBars = [], cTxt = [];
      K.s('line', { x1: CX0 - 6, y1: CBASE, x2: CX0 + 10 * CGW, y2: CBASE, style: 'stroke:var(--line);stroke-width:2' }, chart);
      var chartLabs = [];
      for (var d = 0; d < 10; d++) {
        var cx = CX0 + d * CGW + CGW / 2, hi = d === 0 || d === 1;
        var g1 = K.s('rect', { x: cx - CBW - 8, y: CBASE, width: CBW, height: 0, rx: 3, style: 'fill:var(--c-mod);transition:none;opacity:' + (hi ? 1 : 0.4) }, chart);
        var g2 = K.s('rect', { x: cx + 8, y: CBASE, width: CBW, height: 0, rx: 3, style: 'fill:var(--c-data);transition:none;opacity:' + (hi ? 1 : 0.4) }, chart);
        cBars.push([g1, g2]);
        chartLabs.push(lab(cx, CBASE + 14, String(d), hi ? 'an-b' : 'an-muted', 'c', 22));
        if (hi) {
          var a1 = lab(cx - CBW / 2 - 8, CBASE - cls.gan[d] * CSC - 4, (cls.gan[d] * 100).toFixed(1) + '%', 'an-b c-mod', 'b', 20);
          var a2 = lab(cx + CBW / 2 + 8, CBASE - cls.real[d] * CSC - 4, (cls.real[d] * 100).toFixed(1) + '%', 'an-b', 'b', 20);
          a2.inner.style.color = 'var(--c-data-ink)';
          cTxt.push(a1, a2);
        }
      }
      var leg = lab(CX0 + 10 * CGW, 446, '<span style="display:inline-block;width:18px;height:18px;border-radius:3px;background:var(--c-mod);vertical-align:-2px"></span> generated &nbsp; ' +
        '<span style="display:inline-block;width:18px;height:18px;border-radius:3px;background:var(--c-data);vertical-align:-2px"></span> real', 'an-muted', 'r', 22);
      chartLabs.push(leg);

      /* ---- trilemma ---- */
      var T = window.Trilemma.make(st, 1200, 330, 300);
      var M = GR.metrics;
      var nums = lab(1190, 506, '1 network pass · ' + Math.round(M.gan.recognised * 100) + '% recognised (VAE: ' + Math.round(M.vae.recognised * 100) + '%)', 'an-muted', 'c', 22);
      var runTag = lab(ZX, 12, 'run 2026-11-21 · GAN on MNIST, 30,000 iterations', 'an-mono an-muted', 'l', 20);

      /* ---- state setters ---- */
      function setBars(r, f) {
        bR.setAttribute('width', BW * r); bF.setAttribute('width', BW * f);
        K.pos(vR, BX + BW * r + 10); K.pos(vF, BX + BW * f + 10);
        vR.inner.textContent = r.toFixed(2); vF.inner.textContent = f.toFixed(2);
      }
      function setD(sc) { // sc: 'one' (per image, iteration 500) or continuous checkpoint index
        if (sc === 'one') setBars(ds.real[C1][KR], ds.fake[C1][KF]);
        else { var a = Math.min(NC - 1, Math.floor(sc)), f = sc - a; setBars(ds.real_mean[a] + (ds.real_mean[a + 1] - ds.real_mean[a]) * f, ds.fake_mean[a] + (ds.fake_mean[a + 1] - ds.fake_mean[a]) * f); }
      }
      function setCk(c) { // continuous checkpoint index: images, counter
        var a = Math.min(NC - 1, Math.floor(c)), f = K.clamp(c - a, 0, 1), fe = DL.ease(f);
        Fi.set(imgs[a][KF], imgs[a + 1][KF], fe); thF.set(imgs[a][KF], imgs[a + 1][KF], fe);
        row.forEach(function (p, j) { p.set(imgs[a][ROW[j]], imgs[a + 1][ROW[j]], fe); });
        var v = it[a] + (it[a + 1] - it[a]) * f;
        cnt.inner.textContent = 'iteration ' + fmtIt(f < 1e-6 || f > 1 - 1e-6 ? Math.round(v) : Math.round(v / 100) * 100);
      }
      function setChart(p) {
        for (var d = 0; d < 10; d++) {
          var h1 = cls.gan[d] * CSC * p, h2 = cls.real[d] * CSC * p;
          cBars[d][0].setAttribute('y', CBASE - h1); cBars[d][0].setAttribute('height', h1);
          cBars[d][1].setAttribute('y', CBASE - h2); cBars[d][1].setAttribute('height', h2);
        }
      }
      function setBarPaths() { // D's push arrows, placed from the resting bar values of steps 1-2
        var r = ds.real[C1][KR], f = ds.fake[C1][KF];
        dUp.setAttribute('d', K.line(BX + BW * r - 70, YR - BH / 2 - 14, BX + BW + 2, YR - BH / 2 - 14));
        dDn.setAttribute('d', K.line(BX + BW * f + 70, YF - BH / 2 - 14, BX - 2, YF - BH / 2 - 14));
      }
      setBarPaths();
      function ghost(g, x0, y0, s0, p) { // fly from (x0,y0,size s0) into D's centre, shrinking
        var e = DL.ease(p), tx = (DCX - 20 - x0) * e, ty = (DCY - 20 - y0) * e, sc = 1 - e * (1 - 40 / s0);
        g.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')';
        g.style.opacity = p <= 0 || p >= 1 ? 0 : (p > 0.85 ? (1 - p) / 0.15 : 1);
      }
      function glow(b, on, col) { b.style.boxShadow = on ? '0 0 0 10px ' + K.tint(col, 35) : 'none'; }

      var cur = -1, tws = [], wasActive = false;
      function stopAll() { tws.forEach(function (t) { t.stop(); }); tws = []; }
      function tw(d, f, done) { var t = DL.tween(d, f, done); tws.push(t); return t; }

      return {
        update: function (s) {
          stopAll();
          var prev = cur; cur = s;
          var active = slide.classList.contains('active'), firstShow = s === 0 && active && !wasActive;
          wasActive = active;
          // persistent: z, G, D, generated image
          K.vis(Ri, s >= 1); K.vis(Rl, s >= 1); K.draw(aR, s >= 1); K.draw(aF, s >= 1);
          K.vis(hdr, s >= 1 && s <= 3); K.vis(bars, s >= 1 && s <= 3); K.draw(aDR, s >= 1 && s <= 3); K.draw(aDF, s >= 1 && s <= 3);
          [t0, t5, t1, vR, vF, thR, thF].forEach(function (e) { K.vis(e, s >= 1 && s <= 3); });
          hdr.inner.innerHTML = s === 3 ? 'probability <i>real</i>, mean of 12' : 'probability <i>real</i>';
          K.draw(dUp, s === 2); K.draw(dDn, s === 2); K.vis(dLab, s === 2); K.draw(gBack, s === 2); K.vis(gLab, s === 2);
          rowBox.forEach(function (e) { K.vis(e, s === 3); });
          K.vis(chart, s === 4); chartLabs.concat(cTxt).forEach(function (e) { K.vis(e, s === 4); });
          T.show(s === 4); T.set(s === 4 ? { quality: true, speed: true, diversity: false } : null); K.vis(nums, s === 4);
          K.draw(aZ, true); K.draw(aG, true);
          glow(Gb, false, '--c-mod'); glow(Db, false, DCOL);
          zGhost.style.opacity = 0; zGhost.style.transform = 'none';
          Fi.style.transform = 'none'; gR.style.opacity = 0; gF.style.opacity = 0;
          setChart(s === 4 ? 1 : 0);

          // resting state of each step
          if (s === 0) { setCk(0); setD('one'); }
          else if (s <= 2) { setCk(C1); setD('one'); }
          else { setCk(NC); setD(NC); }

          // motions
          if (s === 0 && firstShow) {                        // z flies into G, the image comes out
            Fi.style.opacity = 0;
            tw(1000, function (p) {
              var a = K.clamp(p / 0.45, 0, 1), b = K.clamp((p - 0.45) / 0.55, 0, 1), ea = DL.ease(a), eb = DL.ease(b);
              zGhost.style.opacity = a > 0 && a < 1 ? 1 : 0;
              zGhost.style.transform = 'translate(' + (GCX - ZX - ZW / 2) * ea + 'px,0) scale(' + (1 - 0.75 * ea) + ')';
              glow(Gb, a >= 1 && b < 0.6, '--c-mod');
              Fi.style.opacity = b > 0 ? 1 : 0;
              Fi.style.transform = 'translate(' + (GCX - FX - FS / 2) * (1 - eb) + 'px,0) scale(' + (0.2 + 0.8 * eb) + ')';
            }, function () { Fi.style.opacity = ''; Fi.style.transform = 'none'; glow(Gb, false); });
          } else Fi.style.opacity = '';
          if (s === 1 && prev === 0) {                       // generator moves on to iteration 500, both images fly into D, bars grow
            setCk(0); setBars(0, 0);
            gF.set(imgs[C1][KF]);
            tw(2000, function (p) {
              var a = K.clamp(p / 0.25, 0, 1), b = K.clamp((p - 0.25) / 0.4, 0, 1), c = K.clamp((p - 0.65) / 0.35, 0, 1);
              setCk(a * C1);
              ghost(gR, RX, RY, RS, b); ghost(gF, FX, FY, FS, b);
              glow(Db, b > 0.7 && c < 0.6, DCOL);
              var ec = DL.ease(c); setBars(ds.real[C1][KR] * ec, ds.fake[C1][KF] * ec);
              [vR, vF, thR, thF].forEach(function (e) { e.style.opacity = c > 0 ? 1 : 0; });
            }, function () { [vR, vF, thR, thF].forEach(function (e) { e.style.opacity = ''; }); glow(Db, false); });
          } else [vR, vF, thR, thF].forEach(function (e) { e.style.opacity = ''; });
          if (s === 3 && prev === 2) {                       // training plays: 0 -> 30,000
            setCk(0); setD(0);
            tw(2800, function (p) { var c = NC * p; setCk(c); setD(c); });
          }
          if (s === 4 && prev === 3) {
            setChart(0);
            tw(1000, function (p) { setChart(DL.ease(K.clamp((p - 0.2) / 0.8, 0, 1))); });
          }
        },
        destroy: stopAll
      };
    }
  });
})();
