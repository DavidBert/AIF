/* anim-s25-edit: invert once, come back with other prompts (RF-Inversion, Rout et al. 2024, Fig. 1c, on FLUX).
 * One row: the photo · its inverted noise · three edits ("sleeping cat", "origami cat", "tiger").
 * The noise square and the travelling frames are computed in the browser (exact pixel mixes
 * x_t = (1 - t)·noise + t·image): a SCHEMATIC of the paths, not the model's real states.
 * Steps: 0 the photo · 1 invert it to its noise · 2 back with "sleeping cat" · 3 "origami cat" and "tiger"
 *        · 4 guide lines: ears and box at the same height in every image (same noise, same layout). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 700, S = 232, G = 60, X0 = (W - (5 * S + 4 * G)) / 2, Y = 290, MS = 128;
  var KEYS = ['input', null, 'sleeping', 'origami', 'tiger'];
  var PROMPTS = [null, null, 'sleeping cat', 'origami cat', 'tiger'];
  var LIFT = [0, 0, 70, 130, 190];

  K.register('s25-edit', {
    steps: 5,
    size: [W, H],
    captions: [
      'A real photo',
      'Invert it once: <span class="c-noise">its noise</span>',
      'Come back from the same noise with a <span class="c-cond">new prompt</span>',
      'Same noise, other prompts',
      'Same noise, same layout: ears and paws do not move'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function cx(i) { return X0 + i * (S + G) + S / 2; }
      function mkCanvas(x, y, s, col) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 237; c.height = 237; K.pos(c, x, y, s, s);
        c.style.border = '4px solid var(' + col + ')'; c.style.borderRadius = '12px'; c.style.boxSizing = 'border-box';
        return c;
      }
      // the five images
      var cells = KEYS.map(function (k, i) {
        var col = i === 0 ? '--c-data' : i === 1 ? '--c-noise' : '--c-data';
        var c = mkCanvas(X0 + i * (S + G), Y, S, col);
        if (i >= 2) c.style.borderStyle = 'dashed';
        return c;
      });
      var labs = [
        K.label(R, cx(0), Y + S + 26, '<b class="c-data">photo</b>', '', 'c'),
        K.label(R, cx(1), Y + S + 26, '<b class="c-noise">its noise</b>', '', 'c'),
        K.label(R, cx(2), Y + S + 26, '<b class="c-cond">“sleeping cat”</b>', '', 'c'),
        K.label(R, cx(3), Y + S + 26, '<b class="c-cond">“origami cat”</b>', '', 'c'),
        K.label(R, cx(4), Y + S + 26, '<b class="c-cond">“tiger”</b>', '', 'c')
      ];
      labs.forEach(function (l) { l.inner.style.fontSize = '27px'; });
      var sub1 = K.label(R, cx(1), Y + S + 60, '<span class="an-muted">empty prompt <span class="c-cond">“”</span></span> <span class="tag-ill" style="font-size:17px">schematic</span>', '', 'c');
      sub1.inner.style.fontSize = '22px';
      var cap = K.label(R, (cx(2) + cx(4)) / 2, Y + S + 66, '<div class="media-cap" style="margin:0">RF-Inversion · Rout et al. 2024 · on FLUX</div>', '', 'c');
      var cap0 = K.label(R, cx(0), Y + S + 60, '<div class="media-cap" style="margin:0">RF-Inversion input</div>', '', 'c');
      // arrows: invert (photo -> noise), then arcs from the noise to each edit
      var inv = K.path(svg, K.line(X0 + S + 8, Y + S / 2, X0 + S + G - 8, Y + S / 2), { color: '--c-xt', width: 4, arrow: true, arrowSize: 18 });
      var arcs = [2, 3, 4].map(function (i) {
        var x1 = cx(1) + 20, x2 = cx(i) - 20, top = Y - LIFT[i] - 30;
        var d = 'M' + x1 + ',' + (Y - 8) + ' C' + x1 + ',' + top + ' ' + x2 + ',' + top + ' ' + x2 + ',' + (Y - 10);
        return { p: K.path(svg, d, { color: '--c-xt', width: 4, arrow: true, arrowSize: 18 }), P: [[x1, Y - 8], [x1, top], [x2, top], [x2, Y - 10]], i: i };
      });
      function bez(P, s) { var a = 1 - s; return [a * a * a * P[0][0] + 3 * a * a * s * P[1][0] + 3 * a * s * s * P[2][0] + s * s * s * P[3][0], a * a * a * P[0][1] + 3 * a * a * s * P[1][1] + 3 * a * s * s * P[2][1] + s * s * s * P[3][1]]; }
      // guide lines (step 4): ear tips and the box top, across the photo and the three edits
      var guides = [];
      [0.07, 0.925].forEach(function (f) {
        [0, 2, 3, 4].forEach(function (i) {
          var y = Y + f * S, ln = K.s('line', { x1: X0 + i * (S + G) - 10, y1: y, x2: X0 + i * (S + G) + S + 10, y2: y, style: 'stroke:var(--fg);stroke-width:3.5;stroke-dasharray:10 6' }, st.layer());
          guides.push(ln);
        });
      });
      // travelling frames
      var mvA = mkCanvas(0, 0, S, '--c-xt'), mv = [mkCanvas(0, 0, MS, '--c-xt'), mkCanvas(0, 0, MS, '--c-xt')];
      [mvA, mv[0], mv[1]].forEach(function (c) { c.style.transition = 'none'; c.style.zIndex = 4; c.style.boxShadow = '0 6px 18px rgba(0,0,0,.25)'; K.vis(c, false); });

      var px = {}, eps = null, dims = null, n = 0, anim = null, cur = -1;
      var names = ['input', 'sleeping', 'origami', 'tiger'];
      names.forEach(function (k) {
        DL.loadPixels(window.INVIMG[k], function (im) {
          // all four tiles are 237 x 237 except the tiger (236 x 237): resample onto 237 x 237 for the pixel mixes
          if (im.w !== 237 || im.h !== 237) {
            var c = document.createElement('canvas'); c.width = 237; c.height = 237; var g = c.getContext('2d');
            var c0 = document.createElement('canvas'); c0.width = im.w; c0.height = im.h; DL.paint(c0, im, [[1, im.px]]);
            g.drawImage(c0, 0, 0, 237, 237); var d = g.getImageData(0, 0, 237, 237).data, f = new Float32Array(237 * 237 * 3);
            for (var i = 0; i < 237 * 237; i++) { f[3 * i] = d[4 * i] / 127.5 - 1; f[3 * i + 1] = d[4 * i + 1] / 127.5 - 1; f[3 * i + 2] = d[4 * i + 2] / 127.5 - 1; }
            im = { w: 237, h: 237, px: f };
          }
          px[k] = im.px; dims = { w: 237, h: 237 };
          if (!eps) eps = DL.noise(237 * 237 * 3, 'inv-eps');
          n++; if (n === 4) ready();
        });
      });
      function mix(c, k, t) { if (eps && px[k]) DL.paint(c, dims, [[1 - t, eps], [t, px[k]]]); }
      function ready() {
        mix(cells[0], 'input', 1); mix(cells[1], 'input', 0);
        mix(cells[2], 'sleeping', 1); mix(cells[3], 'origami', 1); mix(cells[4], 'tiger', 1);
      }
      function rest(s) {
        cells.forEach(function (c, i) { K.vis(c, i === 0 || (i === 1 && s >= 1) || (i === 2 && s >= 2) || (i >= 3 && s >= 3)); });
        labs.forEach(function (l, i) { K.vis(l, i === 0 || (i === 1 && s >= 1) || (i === 2 && s >= 2) || (i >= 3 && s >= 3)); });
        K.vis(sub1, s >= 1); K.vis(cap, s >= 2); K.vis(cap0, true);
        K.draw(inv, s >= 1);
        arcs.forEach(function (a) { K.draw(a.p, (a.i === 2 && s >= 2) || (a.i >= 3 && s >= 3)); });
        guides.forEach(function (g) { g.style.opacity = s >= 4 ? 1 : 0; });
        K.vis(mvA, false); mv.forEach(function (c) { K.vis(c, false); });
      }
      function fly(c, a, key, s) { var p = bez(a.P, s); K.pos(c, p[0] - MS / 2, p[1] - MS / 2); mix(c, key, s); }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          rest(s);
          if (!eps || n < 4) { cur = s; return; }
          if (s === 1 && cur === 0) {
            K.vis(cells[1], false); K.vis(mvA, true); K.pos(mvA, X0, Y);
            anim = DL.tween(1800, function (p) {
              var e = DL.ease(p); K.pos(mvA, X0 + e * (S + G), Y); mix(mvA, 'input', 1 - e);
              if (p >= 1) { K.vis(cells[1], true); K.vis(mvA, false); }
            });
          } else if (s === 2 && cur === 1) {
            K.vis(cells[2], false); K.vis(labs[2], false); K.vis(mv[0], true); fly(mv[0], arcs[0], 'sleeping', 0);
            anim = DL.tween(2000, function (p) {
              fly(mv[0], arcs[0], 'sleeping', DL.ease(p));
              if (p >= 1) { K.vis(cells[2], true); K.vis(labs[2], true); K.vis(mv[0], false); }
            });
          } else if (s === 3 && cur === 2) {
            [3, 4].forEach(function (i) { K.vis(cells[i], false); K.vis(labs[i], false); });
            K.vis(mv[0], true); K.vis(mv[1], true); fly(mv[0], arcs[1], 'origami', 0); fly(mv[1], arcs[2], 'tiger', 0);
            anim = DL.tween(2200, function (p) {
              var e = DL.ease(p); fly(mv[0], arcs[1], 'origami', e); fly(mv[1], arcs[2], 'tiger', e);
              if (p >= 1) { [3, 4].forEach(function (i) { K.vis(cells[i], true); K.vis(labs[i], true); }); K.vis(mv[0], false); K.vis(mv[1], false); }
            });
          }
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
