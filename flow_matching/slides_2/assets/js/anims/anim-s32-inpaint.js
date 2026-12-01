/* anim-s32-inpaint: a model trained to inpaint (shared picture of slides 31-33, same constants).
 * The mask and the masked cat are computed in the browser from the cat (CC0): mask = white hole on black,
 * masked image = cat with the hole set to 0 (mid grey). Steps: 0 the two extra inputs in the band below x_t
 * · 1 copies fly behind x_t and form a 3-layer channel stack (4 + 1 + 4 = 9 channels in SD inpainting, FACTS.md)
 * · 2 training: a clean image and three masks flash in sequence (a box, "everything", a blob; rest on the blob)
 * · 3 the official SD-XL Inpainting 0.1 pair (MEDIA.md; magenta = official mask overlay).
 * x_t and the output are as on slide 31 (exact pixel mix at t = 0.4; exact target x1 − x0 ×0.35). */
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
  // ---- slide 32 ----
  var BS = 170, BYB = 436, XB = 70, MB = 280, KB = 470, D2 = 34;      // bottom band: x1, mask, masked image
  var PB0 = 870, PB1 = 1148, PS = 190, PY = 422;                                          // official pair (before, after)
  // masks in [0,1]^2 coordinates: 0 the example hole; 1..3 the training sequence (rest on 3)
  function blob(seed) {
    var r = K.rng(seed), cs = [];
    for (var i = 0; i < 5; i++) cs.push([0.35 + 0.4 * r(), 0.25 + 0.5 * r(), 0.10 + 0.08 * r()]);
    return function (u, v) { for (var i = 0; i < cs.length; i++) { var dx = u - cs[i][0], dy = v - cs[i][1]; if (dx * dx + dy * dy < cs[i][2] * cs[i][2]) return true; } return false; };
  }
  var MASKS = [
    function (u, v) { return u >= 0.30 && u < 0.70 && v >= 0.46 && v < 0.82; },
    function (u, v) { return u >= 0.06 && u < 0.50 && v >= 0.10 && v < 0.52; },
    function () { return true; },
    blob('s32-blob')
  ];
  var SEQ = [1, 2, 3], FLASH = 850;

  K.register('s32-inpaint', {
    steps: 4,
    size: [W, H],
    captions: [
      'An inpainting model gets two extra inputs: a mask and the masked image',
      'Glued onto x<sub>t</sub> as channels (Stable Diffusion inpainting: 9 channels)',
      'Training: real images, a new random mask each time, the usual loss',
      'The model fills the hole coherently'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      // stack copies first (behind x_t): masked image at the back, mask in the middle
      function cvFrame(x, y, s, color) { var b = frameBox(R, x, y, s, color); var c = fill(b, K.h('canvas', {})); c.width = 128; c.height = 128; b.cv = c; return b; }
      var sKey = cvFrame(KB, BYB, BS, '--c-cond'), sMask = cvFrame(MB, BYB, BS, '--c-cond');
      [sKey, sMask].forEach(function (b) { b.style.transitionDuration = '1.1s'; });
      var o = base(st);
      // band objects
      var bMask = cvFrame(MB, BYB, BS, '--c-cond'), bKey = cvFrame(KB, BYB, BS, '--c-cond'), bX1 = cvFrame(XB, BYB, BS, '--c-data');
      var lMask = K.label(R, MB + BS / 2, BYB - 20, '<span class="c-cond an-b">mask</span>', 'an-small', 'c');
      var lKey = K.label(R, KB + BS / 2, BYB - 20, '<span class="c-cond an-b">masked image</span>', 'an-small', 'c');
      var lX1 = K.label(R, XB + BS / 2, BYB - 20, '<span class="c-data an-b">training image</span>', 'an-small', 'c');
      var aX1 = K.path(svg, K.line(XB + BS + 6, BYB + BS / 2, MB - 8, BYB + BS / 2), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      // stack labels and depth edges
      var dims = K.label(R, IX + S / 2, IY + S + 28, '4 + 1 + 4 = 9 channels', 'an-mono an-muted an-small', 'c');
      o.outDims.style.display = 'none';
      var e1 = IX + S - 6, e0 = IX + 6, eT = IY + 6, eB = IY + S - 6;
      var edges = K.path(svg, K.line(e1, eT, e1 + 2 * D2, eT - 2 * D2) + ' ' + K.line(e1, eB, e1 + 2 * D2, eB - 2 * D2) + ' ' + K.line(e0, eT, e0 + 2 * D2, eT - 2 * D2), { color: '--c-cond', width: 2.5 });
      var aIn = K.path(svg, K.line(IX + S + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });
      var aIn2 = K.path(svg, K.line(IX + S + 2 * D2 + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });
      // official pair (step 3)
      var pair = K.box(R, 0, 0, W, H, ''); pair.style.pointerEvents = 'none';
      function pimg(x, src, color) { var b = frameBox(pair, x, PY, PS, color); fill(b, K.h('img', { src: src, alt: '' })).style.objectFit = 'cover'; return b; }
      pimg(PB0, 'assets/media/inpaint-sdxlinpaint-tiger-before.jpg', '--c-cond');
      pimg(PB1, 'assets/media/inpaint-sdxlinpaint-tiger-after.jpg', '--c-data');
      K.path(svg, K.line(PB0 + PS + 12, PY + PS / 2, PB1 - 14, PY + PS / 2), { color: '--fg', width: 4, arrow: true, arrowSize: 18 }).setAttribute('data-pair', '1');
      var pArrow = svg.querySelector('[data-pair]');
      K.label(pair, (PB0 + PB1 + PS) / 2, PY - 54, '<span class="c-cond">"a tiger sitting on a park bench"</span>', 'an-small', 'c');
      K.label(pair, (PB0 + PB1 + PS) / 2, PY - 22, 'SD-XL Inpainting 0.1 · Hugging Face', 'an-mono an-muted an-tiny', 'c');

      var img = null, timers = [];
      function paintMask(k) {
        if (!img) return;
        var n = img.w * img.h * 3, m = new Float32Array(n), key = new Float32Array(n), f = MASKS[k];
        for (var y = 0; y < img.h; y++) for (var x = 0; x < img.w; x++) {
          var hole = f((x + 0.5) / img.w, (y + 0.5) / img.h);
          for (var ch = 0; ch < 3; ch++) { var j = 3 * (y * img.w + x) + ch; m[j] = hole ? 1 : -1; key[j] = hole ? 0 : img.px[j]; }
        }
        [bMask, sMask].forEach(function (b) { DL.paint(b.cv, img, [[1, m]]); });
        [bKey, sKey].forEach(function (b) { DL.paint(b.cv, img, [[1, key]]); });
      }
      var shown = 0, cur = -1;
      o.ready(function (im) { img = im; DL.paint(bX1.cv, im, [[1, im.px]]); paintMask(shown); });
      function clear() { timers.forEach(clearTimeout); timers = []; }
      function show(k) { shown = k; paintMask(k); [bMask, bKey].forEach(function (b) { b.style.transform = 'scale(1)'; }); }
      function flash(k) { show(k); [bMask, bKey].forEach(function (b) { b.style.transitionDuration = '.18s'; b.style.transform = 'scale(1.04)'; }); timers.push(setTimeout(function () { [bMask, bKey].forEach(function (b) { b.style.transform = 'scale(1)'; }); }, 200)); }
      return {
        update: function (s) {
          clear();
          // the copies fly from the band into the stack behind x_t
          if (s >= 1) { place(sMask, IX + D2, IY - D2, S); place(sKey, IX + 2 * D2, IY - 2 * D2, S); }
          else { place(sMask, MB, BYB, BS); place(sKey, KB, BYB, BS); }
          sKey.style.transitionDelay = s >= 1 && cur === 0 ? '.15s' : '0s';
          sMask.style.opacity = sKey.style.opacity = s >= 1 ? 1 : 0;
          K.draw(edges, s >= 1); edges.style.transitionDelay = s >= 1 && cur === 0 ? '1.1s' : '0s';
          K.vis(dims, s >= 1); dims.style.transitionDelay = edges.style.transitionDelay;
          K.draw(aIn, s === 0); K.draw(aIn2, s >= 1);
          // training: the clean image and three random masks in sequence (rest on the last)
          K.vis(bX1, s >= 2); K.vis(lX1, s >= 2); K.draw(aX1, s >= 2);
          if (s === 2 && cur === 1) {
            SEQ.forEach(function (k, i) { timers.push(setTimeout(function () { flash(k); }, 500 + i * FLASH)); });
          } else show(s >= 2 ? SEQ[SEQ.length - 1] : 0);
          // the official pair
          K.vis(pair, s >= 3); K.draw(pArrow, s >= 3);
          cur = s;
        },
        destroy: clear
      };
    }
  });
})();
