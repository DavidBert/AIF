/* anim-s14-attn: the joint-attention matrix of an MMDiT for the sequence [text | image].
 * Rows = queries (who is looking), columns = keys/values (who is looked at); 4 text tokens (magenta), 6 image tokens
 * (teal), drawn schematically (real counts in the notes). Cell shades are illustrative attention weights (seeded).
 * Shared drawing: window.AttnMatrix (assets/js/data/14-attention-matrix-grid.js), reused on slide 38.
 * Steps: 0 sequence + empty matrix · 1 image reads image · 2 image reads text · 3 text reads image · 4 text reads text. */
(function () {
  var K = window.AnimKit;
  var W = 1408, H = 680, C = 48, GAP = 12;
  var TXT = 0, IMG = 1;
  var ORDER = [null, [IMG, IMG], [IMG, TXT], [TXT, IMG], [TXT, TXT]];
  var READ = {};
  READ[IMG + ',' + IMG] = ['image', 'image', 'layout, shapes'];
  READ[IMG + ',' + TXT] = ['image', 'text', 'follow the prompt'];
  READ[TXT + ',' + IMG] = ['text', 'image', 'adapt to the image'];
  READ[TXT + ',' + TXT] = ['text', 'text', 'words in context'];
  var COL = { text: 'c-cond', image: 'c-xt' };
  K.register('s14-attn', {
    steps: 6,
    size: [W, H],
    captions: [
      'One sequence [text | image]: every token can look at every token',
      '<b>Image reads image</b>: the picture organises itself',
      '<b>Image reads text</b>: the only block cross-attention had',
      '<b>Text reads image</b>: the prompt adapts to the picture',
      '<b>Text reads text</b>: four blocks, one joint attention',
      'To scale, FLUX.1 [dev] at 1024²: image reads image dominates'
    ],
    build: function (st) {
      var R = st.root;
      var size = 10 * C + GAP, X = 400, Y = 128;
      var M = window.AttnMatrix.build(st, {
        x: X, y: Y, cell: C, gap: GAP, seed: 's14',
        groups: [{ n: 4, color: '--c-cond', name: 'text' }, { n: 6, color: '--c-xt', name: 'image' }],
        labelSize: 26, rowLabelW: 120
      });
      // one reading label per block
      var labs = {};
      ORDER.forEach(function (ij) {
        if (!ij) return;
        var B = M.blocks[ij[0]][ij[1]], r = READ[ij[0] + ',' + ij[1]];
        var l = K.label(R, B.x + B.w / 2, B.y + B.h / 2,
          '<div style="font-size:20px;font-weight:600"><span class="' + COL[r[0]] + '">' + r[0] + '</span> <span class="an-muted">reads</span> <span class="' + COL[r[1]] + '">' + r[1] + '</span></div>' +
          '<div style="font-size:22px;font-weight:700">' + r[2] + '</div>', '', 'c');
        l.inner.style.textAlign = 'center'; l.inner.style.lineHeight = '1.25';
        l.inner.style.background = 'color-mix(in srgb, var(--surface) 90%, transparent)';
        l.inner.style.padding = '4px 6px'; l.inner.style.borderRadius = '10px';
        l.style.transitionDuration = '.5s';
        labs[ij[0] + ',' + ij[1]] = l;
      });
      // step 5: the four blocks morph to their real proportions (FLUX.1 [dev], 1024²: 512 text + 4096 image tokens)
      var LT = 512, LI = 4096, MS = 300, MX = 1030, MY = Y + 30, ft = LT / (LT + LI);
      var tw = Math.round(MS * ft), iw = MS - tw;
      var mini = [[TXT, TXT], [TXT, IMG], [IMG, TXT], [IMG, IMG]].map(function (ij) {
        var B = M.blocks[ij[0]][ij[1]];
        var d = K.box(R, B.x, B.y, B.w, B.h, '');
        d.style.borderRadius = '4px'; d.style.background = K.tint(ij[1] === TXT ? '--c-cond' : '--c-xt', ij[0] === ij[1] ? 60 : 38);
        d.style.border = '2px solid var(--surface)'; d.style.transitionDuration = '1.3s';
        d._from = [B.x, B.y, B.w, B.h];
        d._to = [MX + (ij[1] === TXT ? 0 : tw), MY + (ij[0] === TXT ? 0 : tw), ij[1] === TXT ? tw : iw, ij[0] === TXT ? tw : iw];
        return d;
      });
      var mlab = [
        K.label(R, MX + tw / 2, MY - 12, '512', 'an-mono an-b c-cond', 'b'),
        K.label(R, MX + tw + iw / 2, MY - 12, '4096', 'an-mono an-b c-xt', 'b'),
        K.label(R, MX + tw + iw / 2, MY + tw + iw / 2, '79%', 'an-b', 'c'),
        K.label(R, MX + MS / 2, MY + MS + 22, '4608² = 21,233,664 pairs', 'an-mono an-muted', 't'),
        K.label(R, MX + MS / 2, MY + MS + 56, 'per head, per layer', 'an-muted', 't')
      ];
      mlab[0].inner.style.fontSize = mlab[1].inner.style.fontSize = '22px';
      mlab[2].inner.style.fontSize = '44px'; mlab[2].inner.style.color = 'var(--fg)'; mlab[3].inner.style.fontSize = '21px'; mlab[4].inner.style.fontSize = '21px';
      mlab.forEach(function (l) { l.style.transitionDuration = '.6s'; });
      function placeMini(on, animate) {
        mini.forEach(function (d) {
          var g = on ? d._to : d._from;
          d.style.transitionDelay = '0s';
          K.pos(d, g[0], g[1], g[2], g[3]);
          d.style.opacity = on ? 1 : 0;
          if (!on) d.style.transitionDuration = '0s'; else d.style.transitionDuration = animate ? '1.3s' : '0s';
        });
        mlab.forEach(function (l) { l.style.transitionDelay = on && animate ? '1.2s' : '0s'; K.vis(l, on); });
      }
      var cur = -1, timers = [];
      function hiChips(i, j) {
        [0, 1].forEach(function (g) {
          M.rowChips[g].forEach(function (t) { t.style.borderWidth = g === i ? '4px' : '2px'; t.style.opacity = i === null || g === i ? 1 : 0.45; });
          M.colChips[g].forEach(function (t) { t.style.borderWidth = g === j ? '4px' : '2px'; t.style.opacity = j === null || g === j ? 1 : 0.45; });
        });
      }
      return {
        update: function (s) {
          timers.forEach(clearTimeout); timers = [];
          var animate = s === cur + 1 && cur >= 0;
          for (var k = 1; k < ORDER.length; k++) {
            var ij = ORDER[k], key = ij[0] + ',' + ij[1];
            var on = k <= s;
            if (s === 5) { M.set(ij[0], ij[1], 'on'); K.vis(labs[key], true); M.frameOn(ij[0], ij[1], null); continue; }
            if (k === s && animate) {
              M.set(ij[0], ij[1], 'on', 900);
              K.vis(labs[key], false);
              (function (l) { timers.push(setTimeout(function () { K.vis(l, true); }, 950)); })(labs[key]);
            } else { M.set(ij[0], ij[1], on ? 'on' : 'off'); K.vis(labs[key], on); }
            M.frameOn(ij[0], ij[1], k === s ? '--fg' : null);
          }
          placeMini(s >= 5, s === 5 && cur === 4);
          var a = s < 5 ? ORDER[s] : null;
          hiChips(a ? a[0] : null, a ? a[1] : null);
          cur = s;
        },
        destroy: function () { timers.forEach(clearTimeout); }
      };
    }
  });
})();
