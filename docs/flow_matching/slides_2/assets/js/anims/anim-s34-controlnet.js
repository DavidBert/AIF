/* anim-s34-controlnet: ControlNet as an add-on to a frozen model.
 * Top lane: the pretrained model (4 blocks) turning x_t (+ prompt) into a velocity; it becomes frozen (grey, lock).
 * Bottom lane: a trainable copy of its first 3 blocks slides down out of it; the cat's real Canny edge map
 * (assets/img/run3/cat_edges.png, LAB.md) enters the copy only; each copy block sends a residual through a
 * zero-initialised layer into a "+" node of the frozen lane. Last click: the residuals start at 0 and grow (training).
 * x_t = 0.5·noise + 0.5·cat (exact pixel arithmetic, 128 px cat). Block counts are schematic (3–4 drawn).
 * Steps: 0 pretrained model · 1 freeze + trainable copy · 2 edge map enters the copy · 3 residuals into "+" nodes
 *        · 4 zero-init: residuals grow from 0. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 610;
  var BX = [300, 570, 840, 1110], BW = 160, BH = 110;
  var TY = 110, CY = 400;                       // top of the frozen / copy lanes
  var TC = TY + BH / 2, CC = CY + BH / 2;       // lane centres (150, 400)
  var PX = [0, 1, 2].map(function (k) { return BX[k] + BW + 55; });   // "+" nodes (gap midpoints)
  var PR = 19, ZY = 305, ZS = 38;               // plus radius, zero-layer box centre y and size
  var IS = 140, IX = 40;                        // input pictures
  var FROZEN_B = 'color-mix(in srgb, var(--c-mod) 30%, var(--muted))';

  K.register('s34-controlnet', {
    steps: 5,
    size: [W, H],
    captions: [
      'A pretrained model: <span class="c-xt">x<sub>t</sub></span> and the <span class="c-cond">prompt</span> in, velocity out',
      'Freeze it, and make a <b>trainable copy</b> of its first blocks',
      'The <span class="c-cond">edge map</span> enters the copy only',
      'The copy adds its outputs into the frozen blocks',
      '<b>Zero-initialised</b> links: training starts from the original model'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;

      // ---------------- inputs
      var chip = K.box(R, 20, 10, 200, 54, 'an-tok');
      chip.style.borderColor = 'var(--c-cond)'; chip.style.borderWidth = '3px'; chip.style.background = K.tint('--c-cond', 12);
      chip.style.fontFamily = 'var(--font-body)'; chip.innerHTML = '<span class="c-cond" style="font-size:27px">“a cat”</span>';
      var xt = DL.canvas(R, IX, TC - IS / 2 + 14, IS, '');
      xt.style.border = '4px solid var(--c-xt)'; xt.style.borderRadius = '12px';
      var xtl = K.label(R, IX - 12, TC + 14, '<span class="c-xt an-b" style="font-size:30px">x<sub>t</sub></span>', '', 'r');
      DL.cat(function (im) { var n = im.w * im.h * 3; DL.paint(xt, im, [[0.5, DL.noise(n, 'cat-eps')], [0.5, im.px]]); });

      var ed = K.h('img', { src: 'assets/img/run3/cat_edges.png', class: 'an-abs', alt: '' }, R);
      K.pos(ed, IX, CC - IS / 2, IS, IS);
      ed.style.border = '4px solid var(--c-cond)'; ed.style.borderRadius = '12px'; ed.style.background = '#000';
      var edl = K.label(R, IX + IS / 2, CC + IS / 2 + 26, '<span class="c-cond an-b">edge map</span>', 'an-small', 'c');

      // ---------------- frozen lane
      var aIn = K.path(svg, K.line(IX + IS + 12, TC + 14, BX[0] - 12, TC + 14), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      var aPr = K.path(svg, 'M226,37 C270,37 262,' + (TC - 22) + ' ' + (BX[0] - 12) + ',' + (TC - 22), { color: '--c-cond', width: 3, arrow: true, arrowSize: 16 });
      var blocks = BX.map(function (x) {
        var b = K.box(R, x, TY, BW, BH, 'an-card');
        b.style.borderWidth = '3px'; b.style.zIndex = 3; return b;
      });
      var links = [];
      for (var k = 0; k < 3; k++) links.push(K.path(svg, K.line(BX[k] + BW + 2, TC, BX[k + 1] - 12, TC), { color: '--muted', width: 3, arrow: true, arrowSize: 15 }));
      var aOut = K.path(svg, K.line(BX[3] + BW + 2, TC, BX[3] + BW + 66, TC), { color: '--c-v', width: 3, arrow: true, arrowSize: 16 });
      K.label(R, BX[3] + BW + 74, TC, '<span class="c-v an-b" style="font-size:34px">v<sub>θ</sub></span>', '', 'l');
      var lPre = K.label(R, BX[0], TY - 26, '<span class="c-mod an-b">pretrained model</span>', 'an-small', 'l');
      var lFro = K.label(R, BX[0] + 34, TY - 26, '<span class="an-muted an-b">frozen</span>', 'an-small', 'l');
      // small lock (SVG), left of the word "frozen"
      var lock = K.s('g', { style: 'opacity:0' }, svg);
      K.s('rect', { x: BX[0], y: TY - 32, width: 22, height: 17, rx: 3, style: 'fill:var(--muted)' }, lock);
      K.s('path', { d: 'M' + (BX[0] + 5) + ',' + (TY - 32) + ' v-5 a6,6 0 0 1 12,0 v5', style: 'fill:none;stroke:var(--muted);stroke-width:3' }, lock);

      // ---------------- trainable copy (3 blocks), slides down out of the frozen lane
      var cblk = [0, 1, 2].map(function (k) {
        var b = K.box(R, BX[k], TY, BW, BH, 'an-card');
        b.style.borderColor = 'var(--c-mod)'; b.style.borderWidth = '4px'; b.style.background = K.tint('--c-mod', 16); b.style.zIndex = 2;
        b.style.transition = 'top 1.1s cubic-bezier(.45,.05,.25,1), opacity .5s';
        return b;
      });
      var lCopy = K.label(R, BX[0], CY + BH + 28, '<span class="c-mod an-b">trainable copy</span>', 'an-small', 'l');
      var cl = [0, 1].map(function (k) { return K.path(svg, K.line(BX[k] + BW + 2, CC + 22, BX[k + 1] - 12, CC + 22), { color: '--c-mod', width: 3, arrow: true, arrowSize: 15 }); });
      var aBr = K.path(svg, 'M250,' + (TC + 14) + ' C250,' + (CC - 22) + ' 250,' + (CC - 22) + ' ' + (BX[0] - 12) + ',' + (CC - 22), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      var aEd = K.path(svg, K.line(IX + IS + 12, CC + 22, BX[0] - 12, CC + 22), { color: '--c-cond', width: 3, arrow: true, arrowSize: 16 });

      // ---------------- residuals: copy block -> zero layer -> "+" node of the frozen lane
      var res = [], zbox = [], plus = [];
      for (k = 0; k < 3; k++) {
        var x0 = BX[k] + BW + 2, px = PX[k], y0 = CY + 26;
        var d = 'M' + x0 + ',' + y0 + ' L' + (px - 16) + ',' + y0 + ' Q' + px + ',' + y0 + ' ' + px + ',' + (y0 - 16) + ' L' + px + ',' + (TC + PR + 6);
        var p = K.path(svg, d, { color: '--c-mod', width: 5, arrow: true, arrowSize: 18 });
        res.push(p);
        var z = K.box(R, px - ZS / 2, ZY - ZS / 2, ZS, ZS, 'an-cell');
        z.style.border = '3px solid var(--c-mod)'; z.style.borderRadius = '8px'; z.style.background = 'var(--surface)'; z.style.zIndex = 4;
        z.style.fontSize = '24px'; z.style.color = 'var(--c-mod)'; z.style.fontWeight = '700';
        z.innerHTML = '<span>0</span>';
        zbox.push(z);
        var g = K.s('g', { style: 'opacity:0' }, st.layer());
        K.s('circle', { cx: px, cy: TC, r: PR, style: 'fill:var(--surface);stroke:var(--c-mod);stroke-width:3.5' }, g);
        K.s('path', { d: 'M' + (px - 10) + ',' + TC + ' h20 M' + px + ',' + (TC - 10) + ' v20', style: 'stroke:var(--c-mod);stroke-width:3.5;stroke-linecap:round' }, g);
        plus.push(g);
      }
      var zl = K.label(R, PX[2] + ZS / 2 + 14, ZY, '<span class="c-mod an-b">zero-init</span>', 'an-small', 'l');

      // ---------------- travelling dots
      var dl = st.layer();
      function dot(col) { return K.s('circle', { r: 9, style: 'fill:var(' + col + ');stroke:var(--surface);stroke-width:3;opacity:0;transition:none' }, dl); }
      var dE = [dot('--c-cond'), dot('--c-cond'), dot('--c-cond')];
      var dR = [dot('--c-mod'), dot('--c-mod'), dot('--c-mod')];
      // the edge dot's route: edge map -> C1 -> C2 -> C3 (straight segments on y = CC + 22)
      var EX0 = IX + IS + 12, EX1 = BX[2] + BW / 2;

      var anim = null, cur = -1;
      function setRes(wd, zt, op) {
        res.forEach(function (p) { p.style.strokeWidth = wd; if (op !== undefined) p.style.opacity = op; });
        zbox.forEach(function (z) { z.firstChild.style.opacity = zt; });
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          dE.concat(dR).forEach(function (c) { c.style.opacity = 0; });
          // frozen lane look
          blocks.forEach(function (b) {
            b.style.borderColor = s >= 1 ? FROZEN_B : 'var(--c-mod)';
            b.style.background = s >= 1 ? K.tint('--muted', 10) : K.tint('--c-mod', 8);
          });
          links.forEach(function (l) { K.draw(l, true); });
          K.vis(lPre, s === 0); K.vis(lFro, s >= 1); lock.style.opacity = s >= 1 ? 1 : 0;
          // copy
          cblk.forEach(function (b, k) {
            b.style.transitionDelay = (s === 1 && from === 0) ? (0.15 * k) + 's' : '0s';
            K.pos(b, null, s >= 1 ? CY : TY); K.vis(b, s >= 1);
          });
          K.vis(lCopy, s >= 1); cl.forEach(function (l) { K.draw(l, s >= 1); }); K.draw(aBr, s >= 1);
          // edge map
          K.vis(ed, s >= 2); K.vis(edl, s >= 2); K.draw(aEd, s >= 2);
          // residuals
          res.forEach(function (p) { K.draw(p, s >= 3); });
          zbox.forEach(function (z) { K.vis(z, s >= 3); });
          plus.forEach(function (g) { g.style.opacity = s >= 3 ? 1 : 0; });
          K.vis(zl, s >= 4);
          setRes(5, 0);

          if (s === 2 && from === 1) {
            anim = DL.tween(2000, function (p) {
              dE.forEach(function (c, i) {
                var q = K.clamp((p - 0.15 - 0.12 * i) / 0.6, 0, 1);
                c.style.opacity = q > 0 && q < 1 ? 1 : 0;
                c.setAttribute('cx', EX0 + (EX1 - EX0) * DL.ease(q)); c.setAttribute('cy', CC + 22);
              });
            });
          } else if (s === 3 && from === 2) {
            anim = DL.tween(2000, function (p) {
              res.forEach(function (path, i) {
                var q = K.clamp((p - 0.25 - 0.08 * i) / 0.55, 0, 1), c = dR[i];
                c.style.opacity = q > 0 && q < 1 ? 1 : 0;
                var pt = path.getPointAtLength(path.getTotalLength() * DL.ease(q));
                c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
              });
            });
          } else if (s === 4 && from === 3) {
            // residuals collapse to zero, then grow while the "0" fades (training)
            res.forEach(function (p) { p.style.transition = 'none'; });
            setRes(0.01, 1, 0.1);
            anim = DL.tween(2000, function (p) {
              var q = DL.ease(K.clamp((p - 0.3) / 0.7, 0, 1));
              setRes(0.01 + 5 * q, 1 - q, 0.1 + 0.9 * q);
            }, function () { res.forEach(function (p) { p.style.transition = ''; }); });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
