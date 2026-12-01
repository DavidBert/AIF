/* anim-s36-dit: the whole Diffusion Transformer, x_t -> tokens -> blocks (t, c) -> linear -> un-patchify -> v.
 * Adapted from ref/anims/anim-dit-arch.js (which predicted eps with the DDPM direction): here the output is a velocity.
 * x_t = 0.5 x0 + 0.5 x1 on the 128 px cat (exact pixel arithmetic); the output image is the exact x1 - x0
 * (shown x0.35 around grey), i.e. an ideal prediction: tagged illustrative. Numbers: SiT-XL/2 = DiT-XL/2 backbone
 * (Peebles & Xie 2023; Ma et al. 2024): latent 32 x 32 x 4, patch 2 -> 256 tokens, width 1152, 28 blocks, 16 heads, 675M params.
 * Steps: 0 x_t and its tokens · 1 the stack of blocks, t and c enter, tokens rise through it · 2 linear head: each token -> a
 *        patch of velocity · 3 un-patchify: patches reassemble into v (dashed frame) · 4 the real numbers. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 680;
  var N = 4, NT = N * N, TS = 46, TG = 6, RX = 280;          // tokens
  var RW = NT * (TS + TG) - TG;                              // 730
  var YB = 450, YT = 71;                                     // bottom / top token rows (top edge)
  var IS = 190, IX = 20, IY = YB + TS / 2 - IS / 2;          // x_t image
  var VX = 1196, VY = YT + TS / 2 - IS / 2, PS = IS / N;     // v image
  var BX = RX - 10, BY = 190, BW = RW + 20, BH = 200;        // block stack
  var VSC = 0.35;
  function rx(i) { return RX + i * (TS + TG); }
  K.register('s36-dit', {
    steps: 5,
    size: [W, H],
    captions: [
      'Cut <span class="c-xt">x<sub>t</sub></span> into patches: one token per patch',
      'The tokens go through the blocks, steered by <span class="c-t">t</span> and <span class="c-cond">c</span>',
      'A linear layer turns each token into a patch of velocity',
      'Put the patches back: a velocity with the shape of the input',
      'SiT-XL/2: the real sizes'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      // ---- input image with grid
      var xin = DL.canvas(R, IX, IY, IS, ''); xin.style.border = '5px solid var(--c-xt)'; xin.style.borderRadius = '12px';
      var grid = K.box(R, IX + 5, IY + 5, IS - 10, IS - 10, '');
      grid.style.backgroundImage = 'linear-gradient(to right, var(--surface) 2px, transparent 2px), linear-gradient(to bottom, var(--surface) 2px, transparent 2px)';
      grid.style.backgroundSize = ((IS - 10) / N) + 'px ' + ((IS - 10) / N) + 'px'; grid.style.backgroundPosition = '-1px -1px';
      K.label(R, IX + IS / 2, IY + IS + 28, '<span class="c-xt">x<sub>t</sub></span>', 'an-b', 'c').inner.style.fontSize = '30px';
      K.path(svg, K.line(IX + IS + 14, YB + TS / 2, RX - 14, YB + TS / 2), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      // bottom row: patch tokens
      var bot = [];
      for (var i = 0; i < NT; i++) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 32; c.height = 32; K.pos(c, rx(i), YB, TS, TS);
        c.style.border = '3px solid var(--c-xt)'; c.style.borderRadius = '8px'; bot.push(c);
      }
      // ---- block stack (opaque, above the travelling tokens)
      var layers = [];
      for (var b = 2; b >= 0; b--) {
        var L = K.box(R, BX + b * 10, BY - b * 10, BW, BH, 'an-card');
        L.style.borderColor = 'var(--c-mod)'; L.style.borderWidth = '3px'; L.style.zIndex = 5;
        L.style.background = b ? K.tint('--c-mod', 6) : 'var(--surface)'; layers.push(L);
      }
      var front = layers[2];
      var bt = K.label(front, BW / 2, BH / 2 - 34, '<span class="c-mod an-b" style="font-size:34px">DiT blocks</span>', '', 'c');
      var bs = K.label(front, BW / 2, BH / 2 + 14, 'self-attention + MLP', 'an-small an-muted', 'c');
      var bn = K.label(front, BW / 2, BH / 2 + 28, '<span class="an-b c-mod">28 blocks · 16 heads · width 1152<br>675M parameters</span>', 'an-small', 'c'); bn.inner.style.textAlign = 'center'; bn.inner.style.lineHeight = '1.5';
      var aUp1 = K.path(svg, K.line(RX + RW / 2, YB - 10, RX + RW / 2, BY + BH + 14), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      var aUp2 = K.path(svg, K.line(RX + RW / 2, BY - 24, RX + RW / 2, YT + TS + 12), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
      // ---- t and c chips
      var chT = K.box(R, 14, 210, 170, 56, 'an-tok'); chT.style.borderColor = 'var(--c-t)'; chT.style.borderWidth = '3px'; chT.style.fontFamily = 'var(--font-body)';
      chT.innerHTML = '<span class="c-t an-b" style="font-size:30px">t = 0.5</span>';
      var chC = K.box(R, 14, 300, 170, 56, 'an-tok'); chC.style.borderColor = 'var(--c-cond)'; chC.style.borderWidth = '3px'; chC.style.fontFamily = 'var(--font-body)';
      chC.innerHTML = '<span class="c-cond an-b" style="font-size:28px">c: tabby cat</span>';
      var aT = K.path(svg, K.line(194, 238, BX - 14, 238), { color: '--c-t', width: 3, arrow: true, arrowSize: 16 });
      var aC = K.path(svg, K.line(194, 328, BX - 14, 328), { color: '--c-cond', width: 3, arrow: true, arrowSize: 16 });
      var pT = K.s('circle', { r: 9, style: 'fill:var(--c-t);stroke:var(--surface);stroke-width:3;transition:none;opacity:0' }, svg);
      var pC = K.s('circle', { r: 9, style: 'fill:var(--c-cond);stroke:var(--surface);stroke-width:3;transition:none;opacity:0' }, svg);
      // ---- travelling hidden tokens (behind the block), resting in the top row
      var hid = [];
      for (i = 0; i < NT; i++) {
        var hdv = K.box(R, rx(i), YB, TS, TS, '');
        hdv.style.border = '3px solid var(--c-xt)'; hdv.style.borderRadius = '8px'; hdv.style.background = K.tint('--c-xt', 22 + 40 * ((i * 7) % 5) / 4);
        hdv.style.zIndex = 2; hdv.style.transition = 'top 1.3s cubic-bezier(.45,.05,.25,1), opacity .4s'; hid.push(hdv);
      }
      // ---- linear head -> velocity patches, flying to the output image
      var lin = K.label(R, RX - 20, YT + TS / 2, '<span class="c-mod an-b">linear</span>', 'an-small', 'r');
      var vp = [], vs = [];
      for (i = 0; i < NT; i++) {
        var sc = K.h('canvas', { class: 'an-abs' }, R); sc.width = 32; sc.height = 32; K.pos(sc, rx(i), YT, TS, TS);
        sc.style.border = '3px solid var(--c-v)'; sc.style.borderRadius = '8px'; sc.style.transition = 'opacity .5s'; vs.push(sc);
      }
      for (i = 0; i < NT; i++) {
        var pc = K.h('canvas', { class: 'an-abs' }, R); pc.width = 32; pc.height = 32; pc.style.zIndex = 6;
        pc.style.transition = 'left 1.2s cubic-bezier(.45,.05,.25,1), top 1.2s cubic-bezier(.45,.05,.25,1), width 1.2s, height 1.2s, border-radius 1.2s, border-width 1.2s, opacity .5s';
        vp.push(pc);
      }
      var aOut = K.path(svg, K.line(RX + RW + 14, YT + TS / 2, VX - 16, YT + TS / 2), { color: '--c-v', width: 3, arrow: true, arrowSize: 16 });
      var vfr = K.box(R, VX - 6, VY - 6, IS + 12, IS + 12, '');
      vfr.style.border = '5px dashed var(--c-mod)'; vfr.style.borderRadius = '14px';
      var vl = K.label(R, VX + IS / 2, VY + IS + 30, '<span class="c-v an-b" style="font-size:32px">v<sub>θ</sub></span>', '', 'c');
      var vt = K.label(R, VX + IS / 2, VY + IS + 74, '<span style="font:600 20px/1 var(--font-mono);color:var(--muted);border:1px dashed var(--muted);border-radius:6px;padding:4px 7px">illustrative</span>', '', 'c');
      // ---- numbers
      var n256 = K.label(R, RX + RW + 24, YB + TS / 2, '<span class="c-mod an-b">256 tokens</span>', 'an-small', 'l');
      
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), vel = new Float32Array(n);
        for (var k = 0; k < n; k++) vel[k] = im.px[k] - eps[k];
        DL.paint(xin, im, [[0.5, eps], [0.5, im.px]]);
        var fv = document.createElement('canvas'); fv.width = im.w; fv.height = im.h; DL.paintSigned(fv, im, vel, VSC);
        for (var i = 0; i < NT; i++) {
          var r = Math.floor(i / N), q = i % N;
          bot[i].getContext('2d').drawImage(xin, q * 32, r * 32, 32, 32, 0, 0, 32, 32);
          vp[i].getContext('2d').drawImage(fv, q * 32, r * 32, 32, 32, 0, 0, 32, 32);
          vs[i].getContext('2d').drawImage(fv, q * 32, r * 32, 32, 32, 0, 0, 32, 32);
        }
      });
      function placeV(i, assembled) {
        var c = vp[i];
        if (assembled) {
          var r = Math.floor(i / N), q = i % N;
          K.pos(c, VX + q * PS, VY + r * PS, PS, PS); c.style.borderRadius = '0px'; c.style.border = '0px solid var(--c-v)';
        } else {
          K.pos(c, rx(i), YT, TS, TS); c.style.borderRadius = '8px'; c.style.border = '3px solid var(--c-v)';
        }
      }
      var anim = null, cur = -1;
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          pT.style.opacity = 0; pC.style.opacity = 0;
          // block + chips
          layers.forEach(function (L) { K.vis(L, s >= 1); });
          K.draw(aUp1, s >= 1); K.draw(aUp2, s >= 1);
          K.vis(chT, s >= 1); K.vis(chC, s >= 1); K.draw(aT, s >= 1); K.draw(aC, s >= 1);
          K.vis(bs, s < 4); K.vis(bn, s >= 4);
          // hidden tokens
          var rise = s === 1 && from === 0;
          hid.forEach(function (h, i) {
            h.style.transitionDelay = rise ? (0.5 + i * 0.04) + 's' : '0s';
            h.style.transitionDuration = (rise || (s === 0 && from === 1)) ? '' : '0s';
            K.pos(h, null, s >= 1 ? YT : YB);
            h.style.opacity = s === 1 ? 1 : s >= 2 ? 1 : 0;
          });
          if (rise) {
            anim = DL.tween(1300, function (p) {
              var q = DL.ease(p);
              pT.style.opacity = p < 1 ? 1 : 0; pC.style.opacity = p < 1 ? 1 : 0;
              pT.setAttribute('cx', 194 + (BX - 20 - 194) * q); pT.setAttribute('cy', 238);
              pC.setAttribute('cx', 194 + (BX - 20 - 194) * q); pC.setAttribute('cy', 328);
            });
          }
          // linear head
          K.vis(lin, s >= 2);
          var flip = s === 2 && from === 1, fly = s === 3 && from === 2;
          vp.forEach(function (c, i) {
            c.style.transitionDelay = flip ? (i * 0.07) + 's' : fly ? (i * 0.04) + 's' : '0s';
            if (!(flip || fly || (s === 2 && from === 3))) c.style.transitionDuration = '0s'; else c.style.transitionDuration = '';
            K.vis(c, s >= 2);
            vs[i].style.transitionDelay = c.style.transitionDelay; vs[i].style.transitionDuration = c.style.transitionDuration; K.vis(vs[i], s >= 2);
            placeV(i, s >= 3);
          });
          hid.forEach(function (h, i) { if (s >= 2) { h.style.transitionDelay = flip ? (i * 0.07) + 's' : '0s'; h.style.opacity = 0; } });
          // output
          K.draw(aOut, s >= 3); K.vis(vfr, s >= 3); K.vis(vl, s >= 3); K.vis(vt, s >= 3);
          vfr.style.transitionDelay = fly ? '1.6s' : '0s'; vl.style.transitionDelay = vfr.style.transitionDelay;
          // numbers
          K.vis(n256, s >= 4);
          [bn, n256].forEach(function (l, k) { l.style.transitionDelay = s === 4 && from === 3 ? (k * 0.35) + 's' : '0s'; });
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
