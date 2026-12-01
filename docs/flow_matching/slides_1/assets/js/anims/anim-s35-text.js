/* anim-s35-text: how the prompt reaches the DiT. Adapted from ref/anims/anim-cond-inject.js (simplified).
 * A frozen text encoder turns the prompt into text tokens (magenta); image tokens (teal) are real crops of the
 * noisy cat x_t (t = 0.5, exact pixel arithmetic). Cross-attention: only the image tokens read the text tokens
 * (the block contains the image tokens only). Arc widths (attention weights) are illustrative.
 * The mechanism itself (queries, keys, values, joint attention) is the next slide, anim-s35b-xattn.js.
 * Steps: 0 prompt + image tokens · 1 text encoder -> text tokens · 2 cross-attention */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640;
  var WORDS = ['a', 'tabby', 'cat', 'on', 'a', 'sofa'];
  var TK = 80, TW = 96, GP = 12, NI = 7, GAP = 76;
  var TOT = WORDS.length * (TW + GP) - GP + GAP + NI * (TK + GP) - GP;
  var X0 = (W - TOT) / 2, XI = X0 + WORDS.length * (TW + GP) - GP + GAP;
  var RY = 290;                                   // token row top
  var TGT = 1;                                    // highlighted image token (eye patch)
  var PATCH = [4, 5, 6, 7, 8, 9, 10];            // 4 x 4 grid of the 128 px cat, raster order
  var AW = [0.04, 0.34, 0.42, 0.03, 0.03, 0.14]; // illustrative weights for cross-attention
  function tx(i) { return X0 + i * (TW + GP) + TW / 2; }
  function ix(j) { return XI + j * (TK + GP) + TK / 2; }
  K.register('s35-text', {
    steps: 3,
    size: [W, H],
    captions: [
      'A prompt, and the image tokens of <span class="c-xt">x<sub>t</sub></span>',
      'A frozen text encoder turns the prompt into <span class="c-cond">text tokens</span>',
      '<b>Cross-attention</b>: image tokens read the text tokens'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var tcx = (tx(0) + tx(WORDS.length - 1)) / 2;
      // ---- DiT block outline (orange), behind the tokens
      var blk = K.box(R, XI - 22, RY - 58, NI * (TK + GP) - GP + 44, 320, '');
      blk.style.border = '3px solid var(--c-mod)'; blk.style.borderRadius = '18px';
      var bl = K.label(blk, 0, 26, '<span class="c-mod an-b">DiT block</span>', 'an-small', 'r');
      bl.style.left = 'calc(100% - 18px)';
      // ---- prompt chip and words
      var PY = 20, PH = 64, ENY = 140, ENH = 74;
      var pchip = K.box(R, tcx - 200, PY, 400, PH, 'an-tok'); pchip.style.borderColor = 'var(--c-cond)'; pchip.style.borderWidth = '3px';
      // word positions inside the prompt chip
      var ctx = document.createElement('canvas').getContext('2d'); ctx.font = '30px ' + getComputedStyle(R).fontFamily;
      var ws = WORDS.map(function (w) { return ctx.measureText(w).width * 1.02; }), sp = 11;
      var lineW = ws.reduce(function (a, b) { return a + b; }, 0) + sp * (WORDS.length - 1), px0 = tcx - lineW / 2, acc = 0;
      var pPos = WORDS.map(function (w, i) { var c = px0 + acc + ws[i] / 2; acc += ws[i] + sp; return c; });
      var pst = K.h('span', { class: 'an-muted', text: WORDS.join(' ') }, pchip); pst.style.fontSize = '26px'; pst.style.fontFamily = 'var(--font-body)';
      var enc = K.box(R, tcx - 180, ENY, 360, ENH, 'an-card an-cell');
      enc.style.borderColor = 'var(--muted)'; enc.style.borderWidth = '3px'; enc.style.zIndex = 3;
      enc.style.fontFamily = 'var(--font-body)'; enc.style.whiteSpace = 'nowrap';
      enc.innerHTML = '<span style="font-size:28px">text encoder <span class="an-muted" style="font-size:22px">· frozen</span></span>';
      var ea = K.path(svg, K.line(tcx, ENY + ENH + 10, tcx, RY - 14), { color: '--muted', width: 3, arrow: true, arrowSize: 16 });
      var ta = K.path(svg, K.line(tcx, PY + PH + 8, tcx, ENY - 10), { color: '--muted', width: 3, arrow: true, arrowSize: 16 });
      // text tokens (boxes) and the travelling words
      var tbox = [], words = [];
      WORDS.forEach(function (w, i) {
        var b = K.box(R, tx(i) - TW / 2, RY, TW, TK, 'an-tok');
        b.style.borderColor = 'var(--c-cond)'; b.style.borderWidth = '3px'; b.style.background = K.tint('--c-cond', 14); b.style.borderRadius = '14px';
        tbox.push(b);
        var l = K.label(R, pPos[i], PY + PH / 2, w, '', 'c'); l.inner.style.fontSize = '30px'; l.inner.style.color = 'var(--c-cond)';
        l.style.transition = 'left 1.1s cubic-bezier(.45,.05,.25,1), top 1.1s cubic-bezier(.45,.05,.25,1)'; l.style.zIndex = 2;
        words.push(l);
      });
      var tl = K.label(R, X0, RY - 30, '<span class="c-cond an-b">text tokens</span>', 'an-small', 'l');
      // image tokens: crops of the noisy cat
      var ibox = [];
      for (var j = 0; j < NI; j++) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 32; c.height = 32;
        K.pos(c, ix(j) - TK / 2, RY, TK, TK);
        c.style.border = '4px solid var(--c-xt)'; c.style.borderRadius = '14px';
        ibox.push(c);
      }
      K.label(R, XI, RY - 30, '<span class="c-xt an-b">image tokens</span>', 'an-small', 'l');
      var ring = K.box(R, ix(TGT) - TK / 2 - 9, RY - 9, TK + 18, TK + 18, '');
      ring.style.border = '4px solid var(--c-xt)'; ring.style.borderRadius = '20px'; ring.style.opacity = 0;
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), full = document.createElement('canvas');
        full.width = im.w; full.height = im.h;
        DL.paint(full, im, [[0.5, eps], [0.5, im.px]]);
        PATCH.forEach(function (p, j) {
          var r = Math.floor(p / 4), q = p % 4, g = ibox[j].getContext('2d');
          g.drawImage(full, q * 32, r * 32, 32, 32, 0, 0, 32, 32);
        });
      });
      // ---- attention arcs (below the row), all ending at the highlighted image token
      var BY = RY + TK + 6, X2 = ix(TGT);
      function arc(x1, k, depth) {
        var x2 = X2 + k * 3;
        return { x1: x1, x2: x2, cy: BY + 2 * depth };
      }
      function mk(a, col, w) {
        var p = K.path(svg, 'M' + a.x1 + ',' + BY + ' Q' + (a.x1 + a.x2) / 2 + ',' + a.cy + ' ' + a.x2 + ',' + BY, { color: col, width: w });
        a.p = p; a.col = col; return a;
      }
      var A = [];
      WORDS.forEach(function (w, i) {
        var dx = Math.abs(X2 - tx(i)), d = Math.min(150, 30 + 0.2 * dx);
        A.push(mk(arc(tx(i), i - 2.5, d), '--c-cond', 1.5 + 13 * AW[i]));
      });
      // travelling dots
      var dots = A.map(function (a) { return K.s('circle', { r: 8, style: 'fill:var(' + a.col + ');stroke:var(--surface);stroke-width:2.5;transition:none;opacity:0' }, svg); });
      function at(c, a, p) {
        var u = 1 - p, x = u * u * a.x1 + 2 * u * p * (a.x1 + a.x2) / 2 + p * p * a.x2, y = u * u * BY + 2 * u * p * a.cy + p * p * BY;
        c.setAttribute('cx', x); c.setAttribute('cy', y);
      }
      var anim = null, cur = -1;
      function placeWords(s, instant) {
        words.forEach(function (l, i) {
          if (instant) l.style.transitionDuration = '0s'; else l.style.transitionDuration = '';
          l.style.transitionDelay = (!instant && s >= 1 ? i * 0.08 : 0) + 's';
          K.pos(l, s >= 1 ? tx(i) : pPos[i], s >= 1 ? RY + TK / 2 : PY + PH / 2);
          l.inner.style.fontSize = (s >= 1 ? 27 : 30) + 'px';
        });
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          dots.forEach(function (c) { c.style.opacity = 0; });
          var from = cur; cur = s;
          placeWords(s, !(s === 1 && from === 0) && !(s === 0 && from === 1));
          K.vis(pchip, true); pst.style.opacity = s >= 1 ? 1 : 0; K.vis(enc, s >= 1); K.draw(ea, s >= 1); K.draw(ta, s >= 1); K.vis(tl, s >= 1);
          tbox.forEach(function (b, i) {
            b.style.transitionDelay = (s === 1 && from === 0 ? 0.9 + i * 0.08 : 0) + 's';
            K.vis(b, s >= 1);
          });
          ring.style.opacity = s >= 2 ? 1 : 0;
          A.forEach(function (a) { K.draw(a.p, s === 2); });
          if (s === 2 && from === 1) {
            var set = A;
            anim = DL.tween(2200, function (p) {
              set.forEach(function (a, k) {
                var q = K.clamp((p - 0.25 - 0.03 * k) / 0.45, 0, 1);
                dots[k].style.fill = 'var(' + a.col + ')';
                dots[k].style.opacity = q > 0 && q < 1 ? 1 : 0;
                at(dots[k], a, DL.ease(q));
              });
              ring.style.boxShadow = p > 0.7 && p < 0.95 ? '0 0 0 8px ' + K.tint('--c-xt', 30) : 'none';
            }, function () { ring.style.boxShadow = 'none'; dots.forEach(function (c) { c.style.opacity = 0; }); });
          } else ring.style.boxShadow = 'none';
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
