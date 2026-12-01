/* anim-s33-superres: super-resolution, the condition is a small image (shared picture of slides 31-33, same constants).
 * Steps: 0 the 32 × 32 cat (LAB.md cat_lr32.png: box-downsampled, shown nearest-neighbour) in the band · 1 a copy is
 * upsampled to full size and glued behind x_t as channels (H × W × (3 + 3), as SR3 in pixel space) · 2 sampling result
 * (real run: image-to-image from the upsampled small image, NOT a super-resolution model; LAB.md sr_i2i_s0) · 3 the
 * same small image with another seed (sr_i2i_s1): other details · 4 the official SR3 pair 64² → 256² (MEDIA.md).
 * x_t and the output are as on slide 31 (exact pixel mix at t = 0.4; exact target x1 − x0 ×0.35). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  // ---- shared layout (identical in anim-s31-extra, anim-s32-inpaint, anim-s33-superres) ----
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
  // ---- slide 33 ----
  var BS = 170, BYB = 436, LB = 70, S0 = 600, S1 = 780;           // band: small image, two results
  var Q0 = 992, Q1 = 1188, QS = 150, QY = 446;                     // SR3 pair (before, after)

  K.register('s33-superres', {
    steps: 5,
    size: [W, H],
    captions: [
      'Super-resolution: the condition is a small image',
      'Upsampled to full size, it is glued onto x<sub>t</sub> as channels',
      'Sampling adds the missing detail',
      'One small image, two seeds: many possible details',
      'A trained super-resolution model: SR3, 64 × 64 → 256 × 256'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function imFrame(par, x, y, s, src, color, pix) {
        var b = frameBox(par, x, y, s, color), im = fill(b, K.h('img', { src: src, alt: '' }));
        im.style.objectFit = 'cover'; if (pix) im.style.imageRendering = 'pixelated';
        return b;
      }
      // the flying copy (behind x_t)
      var fly = imFrame(R, LB, BYB, BS, 'assets/img/run3/cat_lr32.png', '--c-cond', true);
      fly.style.transitionDuration = '1.1s';
      var o = base(st);
      o.outDims.style.display = 'none';
      // band: the small image
      var small = imFrame(R, LB, BYB, BS, 'assets/img/run3/cat_lr32.png', '--c-cond', true);
      var lSmall = K.label(R, LB + BS / 2, BYB - 20, '<span class="c-cond an-b">32 × 32 image</span>', 'an-small', 'c');
      // stack decorations
      var yLab = K.label(R, IX + D + S / 2, IY - D - 22, '<span class="c-cond an-b" style="font-size:26px">small image, upsampled</span>', '', 'c');
      var dims = K.label(R, IX + S / 2, IY + S + 28, 'H × W × (3 + 3)', 'an-mono an-muted an-small', 'c');
      var edges = K.path(svg, K.line(IX + S - 6, IY + 6, IX + S + D - 6, IY - D + 6) + ' ' + K.line(IX + S - 6, IY + S - 6, IX + S + D - 6, IY + S - D - 6) + ' ' + K.line(IX + 6, IY + 6, IX + D + 6, IY - D + 6), { color: '--c-cond', width: 2.5 });
      var aIn = K.path(svg, K.line(IX + S + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });
      var aIn2 = K.path(svg, K.line(IX + S + D + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });
      // results (real run): image-to-image from the upsampled small image, seeds 0 and 1
      var r0 = imFrame(R, S0, BYB, BS, 'assets/img/run3/sr_i2i_s0.jpg', '--c-data');
      var r1 = imFrame(R, S1, BYB, BS, 'assets/img/run3/sr_i2i_s1.jpg', '--c-data');
      var mid = (S0 + S1 + BS) / 2;
      var hon1 = K.label(R, mid, BYB - 46, 'image-to-image from the upsampled image,', 'an-tiny', 'c');
      var hon2 = K.label(R, mid, BYB - 20, 'not a super-resolution model', 'an-tiny', 'c');
      var aRes = K.path(svg, K.line(LB + BS + 14, BYB + BS / 2, S0 - 14, BYB + BS / 2), { color: '--muted', width: 4, arrow: true, arrowSize: 18 });
      var lRes = K.label(R, (LB + BS + S0) / 2, BYB + BS / 2 - 24, 'sample with <span class="c-mod an-b">v<sub>θ</sub></span>', 'an-small', 'c');
      var lRun = K.label(R, (LB + BS + S0) / 2, BYB + BS / 2 + 26, 'run 2026-11-21 · SiT-XL/2', 'an-mono an-muted an-tiny', 'c');
      // SR3 official pair
      var q = K.box(R, 0, 0, W, H, ''); q.style.pointerEvents = 'none';
      imFrame(q, Q0, QY, QS, 'assets/media/superres-sr3-jaguar-before.jpg', '--c-cond');
      imFrame(q, Q1, QY, QS, 'assets/media/superres-sr3-jaguar-after.jpg', '--c-data');
      var aQ = K.path(svg, K.line(Q0 + QS + 8, QY + QS / 2, Q1 - 10, QY + QS / 2), { color: '--fg', width: 4, arrow: true, arrowSize: 16 });
      K.label(q, (Q0 + Q1 + QS) / 2, QY - 56, '64 × 64 → 256 × 256', 'an-small', 'c');
      K.label(q, (Q0 + Q1 + QS) / 2, QY - 26, 'SR3 · Google Research', 'an-mono an-muted an-tiny', 'c');

      o.ready();
      var cur = -1;
      return {
        update: function (s) {
          if (s >= 1) place(fly, IX + D, IY - D, S); else place(fly, LB, BYB, BS);
          fly.style.opacity = s >= 1 ? 1 : 0;
          var d1 = s >= 1 && cur === 0 ? '1s' : '0s';
          K.draw(edges, s >= 1); edges.style.transitionDelay = d1;
          [yLab, dims].forEach(function (l) { K.vis(l, s >= 1); l.style.transitionDelay = d1; });
          K.draw(aIn, s === 0); K.draw(aIn2, s >= 1);
          K.draw(aRes, s >= 2); K.vis(lRes, s >= 2); K.vis(lRun, s >= 2);
          K.vis(r0, s >= 2); K.vis(hon1, s >= 2); K.vis(hon2, s >= 2);
          [r0, hon1, hon2].forEach(function (e) { e.style.transitionDelay = s === 2 && cur === 1 ? '.6s' : '0s'; });
          K.vis(r1, s >= 3);
          r1.style.transform = s >= 3 ? 'translateX(0)' : 'translateX(-' + (S1 - S0) + 'px)';
          K.vis(q, s >= 4); K.draw(aQ, s >= 4);
          cur = s;
        }
      };
    }
  });
})();
