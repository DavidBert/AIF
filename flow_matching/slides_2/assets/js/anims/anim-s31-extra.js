/* anim-s31-extra: two ways to show a condition y to the network.
 * Shared picture of slides 31-33 (same constants): the noisy cat x_t (t = 0.4, exact pixel mix, same noise as lecture 1)
 * enters the orange box v_θ, with the time chip and the prompt chip as in lecture 1 (anim-s31-contract); the velocity
 * leaves on the right (exact target x1 − x0, ×0.35, dashed = predicted).
 * Steps: 0 plain v_θ(x_t, t, c) · 1 channels: the condition y (the cat's edge map, LAB.md cat_edges.png) slides onto x_t
 *        and forms a thicker stack H × W × (C + C_y) · 2 tokens: x_t becomes 9 tokens, y becomes 4 tokens appended
 *        to the sequence · 3 the loss, unchanged except for the extra input. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  // ---- shared layout (identical in anim-s31-extra, anim-s32-inpaint, anim-s33-superres) ----
  var W = 1408, H = 660, S = 240, IX = 70, IY = 90, CY = IY + S / 2;
  var BW = 280, BH = 240, BX = 600, BY = CY - BH / 2, OX = W - 70 - S, D = 40, T = 0.4, VSC = 0.35;
  var CX = 470, TCY = 62, PCY = 362;

  function tex(s) {
    try { return window.katex.renderToString(s, { macros: window.DeckMacros || {}, trust: true, strict: false, throwOnError: false }); }
    catch (e) { return s; }
  }
  function frameBox(R, x, y, s, color, dashed) {
    var b = K.box(R, x, y, s, s, '');
    b.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(' + color + ')'; b.style.borderRadius = '12px';
    b.style.overflow = 'hidden'; b.style.background = 'var(--surface)';
    return b;
  }
  function fill(el, child) { child.style.position = 'absolute'; child.style.left = '0'; child.style.top = '0'; child.style.width = '100%'; child.style.height = '100%'; el.appendChild(child); return child; }
  function base(st) {
    var R = st.root, svg = st.svg, o = {};
    // input x_t (canvas in a frame)
    o.inBox = frameBox(R, IX, IY, S, '--c-xt');
    o.cin = fill(o.inBox, K.h('canvas', {}));
    o.cin.width = 128; o.cin.height = 128;
    o.inLab = K.label(R, IX - 14, CY, '<span class="c-xt an-b" style="font-size:32px">x<sub>t</sub></span>', '', 'r');
    // output
    o.outBox = frameBox(R, OX, IY, S, '--c-v', true);
    o.cout = fill(o.outBox, K.h('canvas', {})); o.cout.width = 128; o.cout.height = 128;
    K.label(R, OX + S + 14, CY, '<span class="c-v an-b" style="font-size:32px">v<sub>θ</sub></span>', '', 'l');
    o.outDims = K.label(R, OX + S / 2, IY + S + 28, 'H × W × C', 'an-mono an-muted an-small', 'c');
    // the model
    var box = K.box(R, BX, BY, BW, BH, '');
    box.style.border = '4px solid var(--c-mod)'; box.style.borderRadius = '22px'; box.style.background = K.tint('--c-mod', 7);
    K.label(R, BX + BW / 2, CY, '<span class="c-mod" style="font-size:72px">v<sub>θ</sub></span>', 'an-b', 'c');
    o.box = box;
    // arrows
    o.aOut = K.path(svg, K.line(BX + BW + 12, CY, OX - 14, CY), { color: '--c-v', width: 5, arrow: true, arrowSize: 20 });
    function chip(y, html, cvar, w) {
      var c = K.box(R, CX - w / 2, y - 26, w, 52, 'an-tok');
      c.innerHTML = html; c.style.fontSize = '26px';
      c.style.borderColor = 'var(' + cvar + ')'; c.style.borderWidth = '3px'; c.style.background = K.tint(cvar, 12);
      return c;
    }
    o.tChip = chip(TCY, '<span class="c-t an-b">t = 0.4</span>', '--c-t', 140);
    o.pChip = chip(PCY, '<span class="c-cond an-b">"a tabby cat"</span>', '--c-cond', 220);
    o.aT = K.path(svg, 'M' + CX + ',' + (TCY + 30) + ' C' + CX + ',' + (BY + 44) + ' ' + (BX - 60) + ',' + (BY + 46) + ' ' + (BX - 12) + ',' + (BY + 46), { color: '--c-t', width: 4, arrow: true, arrowSize: 18 });
    o.aP = K.path(svg, 'M' + CX + ',' + (PCY - 30) + ' C' + CX + ',' + (BY + BH - 44) + ' ' + (BX - 60) + ',' + (BY + BH - 46) + ' ' + (BX - 12) + ',' + (BY + BH - 46), { color: '--c-cond', width: 4, arrow: true, arrowSize: 18 });
    [o.aOut, o.aT, o.aP].forEach(function (p) { K.draw(p, true); });
    o.ready = function (cb) {
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), vel = new Float32Array(n);
        for (var i = 0; i < n; i++) vel[i] = im.px[i] - eps[i];
        DL.paint(o.cin, im, [[1 - T, eps], [T, im.px]]);
        DL.paintSigned(o.cout, im, vel, VSC);
        if (cb) cb(im, eps);
      });
    };
    return o;
  }
  function instant(el, fn) { el.style.transition = 'none'; fn(); void el.offsetWidth; el.style.transition = ''; }
  function place(el, x, y, s) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = s + 'px'; el.style.height = s + 'px'; }

  K.register('s31-extra', {
    steps: 4,
    size: [W, H],
    captions: [
      'The network of lecture 1: noisy image, time, prompt',
      '<b>Channels</b>: stack an image-shaped condition <span class="c-cond">y</span> onto x<sub>t</sub>, same grid',
      '<b>Tokens</b>: append the tokens of <span class="c-cond">y</span> to the sequence',
      'Training: the same flow-matching loss, with one more input'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      // the condition layer is created first so that it sits behind x_t
      var yBox = frameBox(R, IX, 470, 150, '--c-cond');
      var yImg = fill(yBox, K.h('img', { src: 'assets/img/run3/cat_edges.png', alt: '' }));
      yBox.style.transitionDuration = '1.1s';
      var o = base(st);
      R.appendChild(o.inBox);                                   // keep x_t above the condition layer
      var yLab = K.label(R, IX + D + S / 2, IY - D - 22, '<span class="c-cond an-b" style="font-size:30px">y</span>', '', 'c');
      var dims0 = K.label(R, IX + S / 2, IY + S + 28, 'H × W × C', 'an-mono an-muted an-small', 'c');
      var dims1 = K.label(R, IX + S / 2 + D / 2, IY + S + 28, 'H × W × (C + C<sub>y</sub>)', 'an-mono an-muted an-small', 'c');
      // depth edges of the stack (corner joins between the two layers)
      var edges = K.path(svg, K.line(IX + S - 6, IY + 6, IX + S + D - 6, IY - D + 6) + ' ' + K.line(IX + S - 6, IY + S - 6, IX + S + D - 6, IY + S - D - 6) + ' ' + K.line(IX + 6, IY + 6, IX + D + 6, IY - D + 6), { color: '--c-cond', width: 2.5 });
      var aIn = K.path(svg, K.line(IX + S + D + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });

      // tokens: 3 × 3 patches of x_t, 2 × 2 patches of y
      var TS = 32, TG = 5, TX0 = 24, TY = CY - TS / 2, toks = [];
      function rowX(i) { return TX0 + i * (TS + TG) + (i >= 9 ? 14 : 0); }
      for (var i = 0; i < 13; i++) {
        var isY = i >= 9, k = isY ? i - 9 : i, n = isY ? 2 : 3, r = Math.floor(k / n), c = k % n;
        var el = K.box(R, 0, 0, TS, TS, '');
        el.style.border = '3px solid var(' + (isY ? '--c-cond' : '--c-xt') + ')'; el.style.borderRadius = '6px'; el.style.overflow = 'hidden';
        el.style.background = 'var(--surface)'; el.style.transitionDuration = '.9s';
        var cv = fill(el, K.h('canvas', {})); cv.width = 64; cv.height = 64;
        var ps = (S - (isY ? 0 : 0)) / n;
        toks.push({ el: el, cv: cv, isY: isY, r: r, c: c, n: n,
          home: isY ? [IX + D + c * S / 2, IY - D + r * S / 2, S / 2] : [IX + c * S / 3, IY + r * S / 3, S / 3],
          row: [rowX(i), TY, TS], delay: (isY ? 0.45 + 0.08 * k : 0.05 * k) });
      }
      toks.forEach(function (t) { if (!t.isY) R.appendChild(t.el); });   // x_t tokens above the y tokens (as in the stack)
      var aTok = K.path(svg, K.line(rowX(12) + TS + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });
      var tLabX = K.label(R, (rowX(0) + rowX(8) + TS) / 2, TY - 26, '<span class="c-xt an-b" style="font-size:28px">x<sub>t</sub></span> <span class="an-muted an-small">9 tokens</span>', '', 'c');
      var tLabY = K.label(R, (rowX(9) + rowX(12) + TS) / 2, TY - 26, '<span class="c-cond an-b" style="font-size:28px">y</span> <span class="an-muted an-small">4 tokens</span>', '', 'c');
      var tLabS = K.label(R, (rowX(0) + rowX(12) + TS) / 2, TY + TS + 30, 'one sequence', 'an-muted an-small', 'c');

      // the loss (step 3)
      var loss = K.label(R, W / 2, 530, tex('\\mathcal{L} \\;=\\; \\mathbb{E}\\,\\left\\|\\,\\vth(\\xt,\\ts,\\cc,\\C{\\mathbf{y}}) \\;-\\; (\\xd - \\xn)\\,\\right\\|^2'), '', 'c');
      loss.inner.style.fontSize = '40px';
      var ex1 = K.label(R, IX + S / 2 + D / 2, 420, 'e.g. SD inpainting · SR3 · FLUX.1 Canny', 'an-muted an-small', 'c');
      var ex2 = K.label(R, (rowX(0) + rowX(12) + TS) / 2, 420, 'e.g. FLUX.1 Kontext · FLUX.1 Redux', 'an-muted an-small', 'c');
      var lossNote = K.label(R, W / 2, 594, 'pairs (image, y) as data · same regression', 'an-muted an-small', 'c');

      var edgeImg = null;
      o.ready(function () {
        var load = new Image();
        load.onload = function () { edgeImg = load; paintToks(); };
        load.src = 'assets/img/run3/cat_edges.png';
        paintToks();
      });
      function paintToks() {
        toks.forEach(function (t) {
          var g = t.cv.getContext('2d');
          if (t.isY) { if (!edgeImg) return; var q = edgeImg.width / t.n; g.drawImage(edgeImg, t.c * q, t.r * q, q, q, 0, 0, 64, 64); }
          else { var p = o.cin.width / t.n; g.drawImage(o.cin, t.c * p, t.r * p, p, p, 0, 0, 64, 64); }
        });
      }
      var cur = -1;
      return {
        update: function (s) {
          // condition layer: waiting below (hidden) · stacked behind x_t · stacked (hidden, its tokens took over)
          if (s >= 1) { place(yBox, IX + D, IY - D, S); } else { place(yBox, IX + D, 470, 150); }
          yBox.style.opacity = s === 1 ? 1 : 0;
          yBox.style.transitionDelay = s === 1 ? '0s' : '0s';
          K.vis(yLab, s === 1); K.draw(edges, s === 1); edges.style.transitionDelay = s === 1 && cur === 0 ? '.9s' : '0s';
          K.vis(dims0, s === 0); K.vis(dims1, s === 1);
          K.vis(o.inLab, s <= 1);
          K.draw(aIn, s <= 1);
          o.inBox.style.transitionDuration = '.25s'; o.inBox.style.opacity = s >= 2 ? 0 : 1;
          // tokens
          var goingIn = s >= 2 && cur < 2 && cur !== -1;
          toks.forEach(function (t) {
            if (s >= 2) {
              if (goingIn) instant(t.el, function () { place(t.el, t.home[0], t.home[1], t.home[2]); t.el.style.opacity = 1; });
              t.el.style.transitionDelay = goingIn ? t.delay + 's' : '0s';
              place(t.el, t.row[0], t.row[1], t.row[2]); t.el.style.opacity = 1;
            } else {
              t.el.style.transitionDelay = '0s';
              place(t.el, t.home[0], t.home[1], t.home[2]); t.el.style.opacity = 0;
            }
          });
          var late = goingIn ? '1.4s' : '0s';
          [tLabX, tLabY, tLabS].forEach(function (l) { l.style.transitionDelay = late; K.vis(l, s >= 2); });
          aTok.style.transitionDelay = late; K.draw(aTok, s >= 2);
          K.vis(ex1, s === 1); K.vis(ex2, s >= 2); ex2.style.transitionDelay = late;
          K.vis(loss, s >= 3); K.vis(lossNote, s >= 3);
          cur = s;
        }
      };
    }
  });
})();
