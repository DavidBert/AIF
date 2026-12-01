/* anim-s38e-edit-eval: how do we score an edit?
 * Source: our beagle photo (Evin Ng, Pexels 8306128); instruction "turn the dog into a ginger cat".
 * Four candidates, all OUR runs (FLUX.1 [dev]; FLUX-MANIFEST.json): do nothing (the input), FlowEdit cat (E6),
 * image-to-image cat t0 = 0.10 (E5), plain pasted into a mask cat (E3a seed 0, visible pasted patch).
 * Scores: OUR measurements (EDIT-SCORES.json, _tools/edit_scores.py, 2026-11-23), CLIP ViT-L/14 + DINOv2-small:
 *   DINO   1.000 / 0.318 / 0.159 / 0.122     L1 0.000 / 0.074 / 0.125 / 0.078
 *   CLIP-dir  undefined / 0.400 / 0.307 / 0.480
 * Bars are drawn to scale on [0, 1] (both are cosines; DINO of the input with itself = 1).
 * The direction diagram: the angle between the two arrows is exact for the blend (arccos 0.48 = 61.3 deg);
 * arrow lengths are arbitrary. The VLM judgment is made up by us (no VLM was run): illustrative.
 * Steps: 0 source + 4 candidates · 1 DINO / L1 (do nothing wins) · 2 CLIP direction (blend wins) ·
 *        3 patch ringed + VLM judge (VIEScore) · 4 user study. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 700;
  var F = 'assets/media/flux/';
  var T = 200, X0 = 340, GAP = 72, TY = 12;
  var BW = 140, BH = 32, R1 = 262, R2 = 344;
  var C = [
    { img: 'inputs_beagle.jpg', name: 'do nothing', sub: '(the input)', dino: 1.000, l1: '0.000', dir: null, solid: true },
    { img: 'E6_cat_flowedit.jpg', name: 'FlowEdit', dino: 0.318, l1: '0.074', dir: 0.400 },
    { img: 'E5_cat_t0.1_img2img.jpg', name: 'image-to-image', dino: 0.159, l1: '0.125', dir: 0.307 },
    { img: 'E3a_cat_blend_seed0.jpg', name: 'pasted into a mask', dino: 0.122, l1: '0.078', dir: 0.480 }
  ];
  var BEST1 = 0, BEST2 = 3;

  K.register('s38e-edit-eval', {
    steps: 5,
    size: [W, H],
    captions: [
      'How do we score an edit? Four candidates',
      'Did it keep the rest? <b>Doing nothing</b> is perfect here',
      'Did it follow the instruction? The <b>blend</b> wins',
      'Neither number sees the <span class="an-neg">patch</span>',
      'Score both axes, and <b>look at the images</b>'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frame(x, y, s, col, dashed) {
        var d = K.box(R, x, y, s, s, '');
        d.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(' + col + ')'; d.style.borderRadius = '12px';
        d.style.overflow = 'hidden'; d.style.background = '#000';
        return d;
      }
      function img(parent, src, alt) { var i = K.h('img', { src: src, alt: alt || '' }, parent); i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; return i; }
      function lab(x, y, html, size, anchor) { var l = K.label(R, x, y, html, '', anchor || 'c'); l.inner.style.fontSize = (size || 22) + 'px'; l.inner.style.lineHeight = '1.2'; return l; }

      // ---- source + instruction (top-left)
      var SS = 170, SX = 76, SY = 16;
      var src = frame(SX, SY, SS, '--c-data'); img(src, F + 'inputs_beagle.jpg', 'The beagle photo');
      lab(SX + SS / 2, SY + SS + 36, '<div style="text-align:center"><span class="c-cond">“turn the dog into<br>a ginger cat”</span></div>', 22);
      K.path(svg, K.line(SX + SS + 14, SY + SS / 2, X0 - 16, TY + T / 2), { color: '--fg', width: 3, arrow: true, arrowSize: 14 });

      // ---- candidates
      var tiles = C.map(function (c, i) {
        var x = X0 + i * (T + GAP), o = { x: x, c: c };
        o.f = frame(x, TY, T, '--c-data', !c.solid); img(o.f, F + c.img, c.name);
        lab(x + T / 2, TY + T + 20, '<b>' + c.name + '</b>' + (c.sub ? ' <span class="an-muted">' + c.sub + '</span>' : ''), 21);
        return o;
      });

      // ---- row labels
      var rl1 = lab(X0 - 26, R1 + BH / 2 + 8, '<div style="text-align:right"><b>Kept the rest?</b><br><span class="an-muted" style="font-size:20px">DINO ↑ · L1 ↓</span></div>', 23, 'r');
      var rl2 = lab(X0 - 26, R2 + BH / 2, '<div style="text-align:right"><b>Followed it?</b><br><span class="an-muted" style="font-size:20px">CLIP direction ↑</span></div>', 23, 'r');

      // ---- bars (to scale on [0, 1])
      function bar(x, y, v, best) {
        var o = {};
        o.track = K.box(R, x, y, BW, BH, '');
        o.track.style.cssText += ';border:2px dashed var(--line);border-radius:8px';
        o.fill = K.box(R, x, y, 0, BH, '');
        var col = best ? '--pos' : '--muted';
        o.fill.style.cssText += ';border:3px solid var(' + col + ');border-radius:8px;transition:width 1.1s cubic-bezier(.45,.05,.25,1), opacity .45s;background:' + K.tint(col, best ? 34 : 22);
        o.val = lab(x + BW + 10, y + BH / 2, '<b' + (best ? ' class="an-pos"' : '') + '>' + v.toFixed(2) + '</b>', 23, 'l');
        o.v = v;
        return o;
      }
      var b1 = tiles.map(function (t, i) {
        var o = bar(t.x, R1, t.c.dino, i === BEST1);
        o.l1 = lab(t.x, R1 + BH + 15, '<span class="an-muted">L1 ' + t.c.l1 + '</span>', 20, 'l');
        return o;
      });
      var b2 = tiles.map(function (t, i) {
        if (t.c.dir === null) {
          return { none: lab(t.x + 4, R2 + BH / 2, '<span class="an-muted">— no change</span>', 22, 'l') };
        }
        return bar(t.x, R2, t.c.dir, i === BEST2);
      });
      var cap = lab((X0 + X0 + 3 * (T + GAP) + T) / 2, R2 + BH + 26, '<div class="media-cap" style="margin:0">our run · FLUX.1 [dev] · scores: ours, CLIP ViT-L/14 · DINOv2-small</div>', 17);

      // ---- CLIP direction diagram (bottom-left)
      var OX = 40, OY = 612, LT = 250, LI = 170, th = Math.acos(0.48);
      var dl = st.layer();
      var dirG = [];
      var aTxt = K.path(dl, K.line(OX, OY, OX + LT, OY), { color: '--c-cond', width: 5, arrow: true, arrowSize: 18 });
      var ix = OX + LI * Math.cos(th), iy = OY - LI * Math.sin(th);
      var aImg = K.path(dl, K.line(OX, OY, ix, iy), { color: '--c-data', width: 5, arrow: true, arrowSize: 18 });
      var ra = 62;
      var arc = K.path(dl, 'M' + (OX + ra) + ',' + OY + ' A' + ra + ',' + ra + ' 0 0 0 ' + (OX + ra * Math.cos(th)) + ',' + (OY - ra * Math.sin(th)), { color: '--fg', width: 2.5 });
      var lImg = lab(ix + 14, iy + 14, '<span style="color:var(--c-data-ink)"><b>ΔE<sub>img</sub></b><br><span style="font-size:20px">image change</span></span>', 23, 'l');
      var lTxt = lab(OX + LT - 4, OY - 42, '<span class="c-cond" style="text-align:right;display:block"><b>ΔE<sub>txt</sub></b><br><span style="font-size:20px">text change</span></span>', 23, 'r');
      var lTh = lab(OX + (ra + 18) * Math.cos(th / 2), OY - (ra + 18) * Math.sin(th / 2), '<span>θ</span>', 24, 'c');
      var lCos = lab(OX + 182, OY - 92, '<span>score = cos θ</span>', 23, 'l');
      dirG = [lImg, lTxt, lTh, lCos];

      // ---- ring on the pasted patch (blend tile; mask region from inputs_beagle_mask, 640 px -> T)
      var bt = tiles[3], sc = T / 640;
      var ring = K.s('ellipse', { cx: bt.x + 288 * sc, cy: TY + 312 * sc, rx: 205 * sc, ry: 138 * sc,
        style: 'fill:none;stroke:var(--neg);stroke-width:5;stroke-dasharray:10 7' }, dl);

      // ---- VLM judge (bottom-middle)
      var JX = 370, JY = 432, JW = 140, JH = 82;
      var judge = K.box(R, JX, JY, JW, JH, 'an-cell');
      judge.style.cssText += ';border:3px dashed var(--c-mod);border-radius:14px;background:' + K.tint('--c-mod', 12) + ';color:var(--c-mod);font-family:var(--font-body);font-weight:700;font-size:26px;line-height:1.15;flex-direction:column;text-align:center';
      judge.innerHTML = 'VLM<span style="font-size:22px;font-weight:400">judge</span>';
      var BX = 556, BWB = 520;
      var bub = K.box(R, BX, JY, BWB, JH, 'an-cell');
      bub.style.cssText += ';border:2px dashed var(--c-mod);border-radius:14px;background:var(--surface);font-family:var(--font-body);font-size:22px;line-height:1.25;flex-direction:column;align-items:flex-start;padding:0 16px;white-space:nowrap';
      bub.innerHTML = '<span><b>blend</b> · <b class="an-neg">PQ</b>: “a green patch floats behind the cat”</span><span class="tag-ill" style="margin-top:6px">illustrative</span>';
      var jArr = K.path(dl, K.line(JX + JW + 6, JY + JH / 2, BX - 8, JY + JH / 2), { color: '--c-mod', width: 3, arrow: true, arrowSize: 14 });
      var vie = lab(JX, 560, '<b>SC</b> <span class="an-muted">0–10</span> followed + kept &nbsp;·&nbsp; <b>PQ</b> <span class="an-muted">0–10</span> looks real &nbsp;·&nbsp; <b>O</b> = √(SC·PQ)', 23, 'l');
      var vie2 = lab(JX, 596, '<span class="an-muted">each score comes with a written reason (VIEScore)</span>', 20, 'l');
      var ged = lab(JX, 628, '<span class="an-muted">GEdit-Bench: 606 real user requests (Reddit), 11 categories, GPT-4.1 as judge</span>', 20, 'l');

      // ---- people (bottom-right)
      var PX = 1116, PY = 440, PS = 104;
      var pa = frame(PX, PY, PS, '--c-data', true); img(pa, F + 'E6_cat_flowedit.jpg', 'Candidate A');
      var pb = frame(PX + PS + 70, PY, PS, '--c-data', true); img(pb, F + 'E3a_cat_blend_seed0.jpg', 'Candidate B');
      var pA = lab(PX + PS / 2, PY + PS + 18, '<b>A</b>', 22), pB = lab(PX + PS + 70 + PS / 2, PY + PS + 18, '<b>B</b>', 22);
      var por = lab(PX + PS + 35, PY + PS / 2, '<b>?</b>', 30);
      var pTxt = lab(PX + PS + 35, PY + PS + 62, '<div style="text-align:center"><b>people choose</b><br><span class="an-muted" style="font-size:20px">user study: 55 participants</span></div>', 23);
      var people = [pa, pb, pA, pB, por, pTxt];

      var cur = -1;
      return {
        update: function (s) {
          cur = s;
          // row 1
          K.vis(rl1, s >= 1);
          b1.forEach(function (o) {
            [o.track, o.fill, o.val, o.l1].forEach(function (e) { K.vis(e, s >= 1); });
            K.pos(o.fill, null, null, s >= 1 ? Math.max(BW * o.v, 6) : 0);
          });
          // row 2
          K.vis(rl2, s >= 2); K.vis(cap, s >= 1);
          b2.forEach(function (o) {
            if (o.none) { K.vis(o.none, s >= 2); return; }
            [o.track, o.fill, o.val].forEach(function (e) { K.vis(e, s >= 2); });
            K.pos(o.fill, null, null, s >= 2 ? BW * o.v : 0);
          });
          [aTxt, aImg, arc].forEach(function (p) { K.draw(p, s >= 2); });
          dirG.forEach(function (e) { K.vis(e, s >= 2); });
          // step 3
          ring.style.opacity = s >= 3 ? 1 : 0;
          [judge, bub, vie, vie2, ged].forEach(function (e) { K.vis(e, s >= 3); });
          K.draw(jArr, s >= 3);
          // step 4
          people.forEach(function (e) { K.vis(e, s >= 4); });
        }
      };
    }
  });
})();
