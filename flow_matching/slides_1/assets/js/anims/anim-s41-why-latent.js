/* anim-s41-why-latent: why we compress before generating. Every number is computed here:
 *   pixels 1024 × 1024 × 3 = 3,145,728 numbers; patch 2 → (1024 / 2)² = 262,144 tokens; attention pairs = tokens²
 *   latent (autoencoder ÷8 per side, 4 channels) 128 × 128 × 4 = 65,536 numbers; patch 2 → 64² = 4,096 tokens
 *   big pixel patches: patch 16 → 64² = 4,096 tokens too, but 16·16·3 = 768 numbers per token vs 2·2·4 = 16.
 * Areas are to scale: the latent square has 1/8 the side of the image; a pair square's side ∝ number of tokens
 * (area ∝ pairs); a bar's length ∝ numbers per token.
 * Adapted from ref/anims/anim-latent-why.js (same argument, same numbers; rate–distortion sketch dropped).
 * Steps: 0 the image · 1 patch-2 tokens · 2 attention pairs · 3 the latent · 4 big patches instead. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 640;
  var S = 300, IX = 100, IY = 54, CY1 = IY + S / 2;               // pixel image
  var LS = S / 8, LCX = IX + S / 2, CY2 = 470, LX = LCX - LS / 2, LY = CY2 - LS / 2; // latent image (÷8)
  var TX = 610;                                                   // token column centre
  var QX = 830, QY = IY, QS = S;                                  // pairs square (row 1), top-left
  var NX = 1165;                                                  // pairs labels (left edge)
  var BX = 470, BW = 300;                                         // per-token bars
  var TOK0 = 262144;
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function sci(x) {
    var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    if (m >= 9.95) { m /= 10; e += 1; }
    return m.toFixed(1) + ' × 10<sup>' + e + '</sup>';
  }
  K.register('s41-why-latent', {
    steps: 5,
    size: [W, H],
    captions: [
      'One 1024 × 1024 colour image: <b>3,145,728</b> numbers',
      'Patches of 2 × 2 pixels: <b>262,144</b> tokens',
      'Attention looks at every pair of tokens: <b>6.9 × 10<sup>10</sup></b> pairs',
      'Compress first (÷8 per side): <b>4,096</b> tokens, <b>4,096×</b> fewer pairs',
      'Big pixel patches instead? Same 4,096 tokens, but <b>768</b> numbers each'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frame(el, col) { el.style.border = '5px solid var(' + col + ')'; el.style.borderRadius = '12px'; }
      // ---- row 1: the image
      var lab1 = K.label(R, IX + S / 2, IY - 30, '<span class="an-b c-data" style="font-size:30px">pixels</span> <span class="an-mono" style="font-size:24px">1024 × 1024 × 3</span>', '', 'c');
      var img = K.h('img', { class: 'an-abs', src: 'assets/img/cat256.jpg', alt: '' }, R); K.pos(img, IX, IY, S, S); frame(img, '--c-data');
      var gc = K.h('canvas', { class: 'an-abs' }, R); K.pos(gc, IX + 5, IY + 5, S - 10, S - 10); gc.width = 2 * (S - 10); gc.height = 2 * (S - 10);
      gc.style.borderRadius = '7px'; gc.style.transition = 'none';
      // ---- row 2: the latent
      var ghost = K.h('img', { class: 'an-abs', src: 'assets/img/cat256.jpg', alt: '' }, R); frame(ghost, '--c-data'); ghost.style.transition = 'none';
      var lat = K.h('img', { class: 'an-abs', src: 'assets/img/run/vae_c1.png', alt: '' }, R); K.pos(lat, LX, LY, LS, LS);
      lat.style.imageRendering = 'pixelated'; lat.style.border = '3px solid var(--c-data)'; lat.style.borderRadius = '4px'; lat.style.transition = 'none';
      var enc = K.path(svg, 'M' + (LCX) + ',' + (IY + S + 16) + ' L' + LCX + ',' + (LY - 14), { color: '--muted', width: 4, arrow: true, arrowSize: 18 });
      var encl = K.label(R, LCX + 22, (IY + S + LY) / 2 + 2, '<span style="font-size:24px">autoencoder ÷ 8 per side</span>', 'an-muted', 'l');
      var lab2 = K.label(R, LCX, LY + LS + 30, '<span class="an-b c-data" style="font-size:30px">latent</span> <span class="an-mono" style="font-size:24px">128 × 128 × 4</span>', '', 'c');
      // ---- token column
      function tokBlock(cy) {
        var n = K.label(R, TX, cy - 18, '', '', 'c'); n.style.transition = 'none';
        var c = K.label(R, TX, cy + 30, '', 'an-mono an-muted', 'c'); c.inner.style.fontSize = '24px'; c.style.transition = 'none';
        return { n: n, c: c };
      }
      var T1 = tokBlock(CY1 - 20), T2 = tokBlock(CY2);
      function setTok(T, tok, p) {
        T.n.inner.innerHTML = '<span class="an-b an-display" style="font-size:58px">' + fmt(tok) + '</span> <span style="font-size:28px">tokens</span>';
        T.c.inner.innerHTML = p;
      }
      // per-token bars (row 1 under the token block, row 2 under its block)
      function bar(y, col) {
        var b = K.box(R, BX, y, 0, 22, ''); b.style.background = K.tint(col, 70); b.style.borderRadius = '4px'; b.style.transition = 'none';
        var l = K.label(R, BX, y + 44, '', 'an-muted', 'l'); l.inner.style.fontSize = '24px'; l.style.transition = 'none';
        return { b: b, l: l };
      }
      var B1 = bar(CY1 + 60, '--c-xt'), B2 = bar(CY2 + 58, '--c-xt');
      // ---- pairs
      var q1 = K.box(R, QX, QY, 0, 0, ''); q1.style.background = K.tint('--c-mod', 30); q1.style.outline = '2px solid var(--c-mod)'; q1.style.transition = 'none';
      var q2 = K.box(R, QX, CY2 - 2.5, 0, 0, ''); q2.style.background = 'var(--c-mod)'; q2.style.transition = 'none';
      var ring2 = K.s('circle', { cx: QX + 2.4, cy: CY2, r: 20, style: 'fill:none;stroke:var(--c-mod);stroke-width:2.5;stroke-dasharray:5 4' }, svg);
      var ring1 = K.s('circle', { cx: QX + 2.4, cy: CY1, r: 20, style: 'fill:none;stroke:var(--c-mod);stroke-width:2.5;stroke-dasharray:5 4' }, svg);
      var P1 = K.label(R, NX, CY1 - 6, '', '', 'l'), P2 = K.label(R, NX, CY2 + 14, '', '', 'l');
      P1.style.transition = 'none'; P2.style.transition = 'none';
      var qh = K.label(R, QX + QS / 2, IY - 30, '<span style="font-size:28px">attention pairs</span>', 'an-muted', 'c');
      function setPairs(P, tok) {
        P.inner.innerHTML = '<span class="an-b an-display" style="font-size:52px">' + sci(tok * tok) + '</span><br><span class="an-mono an-muted" style="font-size:24px">' + fmt(tok) + '²</span>';
      }

      function grid(patch, reveal) {
        var g = gc.getContext('2d'), w = gc.width, n = 1024 / patch, c = w / n;
        g.clearRect(0, 0, w, w);
        if (reveal <= 0) return;
        g.fillStyle = patch < 3 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.75)';
        var lw = patch < 3 ? 1 : 2, hmax = w * reveal;
        for (var i = 1; i < n; i++) {
          var p = Math.round(i * c);
          g.fillRect(p, 0, lw, hmax);
          if (p < hmax) g.fillRect(0, p, w, lw);
        }
      }
      // state: g grid reveal, lp log2(patch), q pairs (0..1), L latent (0..1), b bars (0..1)
      var REST = [
        { g: 0, lp: 1, q: 0, L: 0, b: 0 },
        { g: 1, lp: 1, q: 0, L: 0, b: 0 },
        { g: 1, lp: 1, q: 1, L: 0, b: 0 },
        { g: 1, lp: 1, q: 1, L: 1, b: 0 },
        { g: 1, lp: 4, q: 1, L: 1, b: 1 }
      ];
      function render(S0) {
        var patch = Math.pow(2, S0.lp), tok = Math.pow(1024 / patch, 2);
        grid(S0.lp > 1.02 ? Math.pow(2, Math.round(S0.lp)) : 2, S0.g);
        K.vis(T1.n, S0.g > 0); K.vis(T1.c, S0.g > 0);
        var shownTok = S0.g < 1 ? TOK0 * DL.ease(S0.g) : tok;
        setTok(T1, shownTok, '1024² / ' + Math.pow(2, Math.round(S0.lp)) + '²');
        // pairs square: side ∝ tokens (area ∝ pairs)
        var side = QS * (tok / TOK0) * S0.q;
        K.pos(q1, QX, CY1 - side / 2, side, side);
        K.vis(q1, S0.q > 0); K.vis(qh, S0.q > 0);
        K.vis(P1, S0.q > 0.98); setPairs(P1, tok);
        ring1.style.opacity = S0.q > 0.98 && side < 12 ? 1 : 0;
        // latent row
        var L = S0.L, e = DL.ease(K.clamp(L / 0.7, 0, 1));
        var gs = S + (LS - S) * e, gx = (IX + S / 2) + (LCX - IX - S / 2) * e - gs / 2, gy = CY1 + (CY2 - CY1) * e - gs / 2;
        K.pos(ghost, gx, gy, gs, gs);
        ghost.style.opacity = L > 0 && L < 1 ? (L < 0.7 ? 0.9 : 0.9 * (1 - (L - 0.7) / 0.3)) : 0;
        ghost.style.borderWidth = Math.max(3, 5 - 2 * e) + 'px';
        lat.style.opacity = L >= 1 ? 1 : K.clamp((L - 0.6) / 0.4, 0, 1);
        K.draw(enc, L > 0); K.vis(encl, L > 0); K.vis(lab2, L > 0.6);
        var l2 = K.clamp((L - 0.6) / 0.4, 0, 1);
        K.vis(T2.n, L > 0.6); K.vis(T2.c, L > 0.6);
        setTok(T2, 4096 * (L >= 1 ? 1 : DL.ease(l2)), '128² / 2²');
        K.pos(q2, QX, CY2 - 2.4, 4.7 * l2, 4.7 * l2);
        K.vis(q2, L > 0.6); ring2.style.opacity = L > 0.95 ? 1 : 0;
        K.vis(P2, L > 0.95); setPairs(P2, 4096);
        // per-token bars
        var b = DL.ease(S0.b);
        K.pos(B1.b, BX, CY1 + 60, BW * b, 22); K.pos(B2.b, BX, CY2 + 58, BW * 16 / 768 * b, 22);
        K.vis(B1.b, S0.b > 0); K.vis(B2.b, S0.b > 0); K.vis(B1.l, S0.b > 0.9); K.vis(B2.l, S0.b > 0.9);
        B1.l.inner.innerHTML = '16 · 16 · 3 = <b style="color:var(--fg)">768</b> numbers per token';
        B2.l.inner.innerHTML = '2 · 2 · 4 = <b style="color:var(--fg)">16</b> numbers per token';
        K.pos(B2.l, BX + 24, CY2 + 69);
      }
      DL.onTheme(function () { render(REST[cur < 0 ? 0 : cur]); });
      function lerp(a, b, p) { var o = {}; for (var k in a) o[k] = a[k] + (b[k] - a[k]) * p; return o; }
      var anim = null, cur = -1;
      var DUR = [0, 1600, 1500, 1800, 2400];
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          if (s > 0 && cur === s - 1) {
            var A = REST[s - 1], Bs = REST[s];
            anim = DL.tween(DUR[s], function (p) {
              var S0;
              if (s === 4) { // staged: patch 2 → 4 → 8 → 16, then bars
                S0 = lerp(A, Bs, 0);
                S0.lp = Math.min(4, 1 + Math.floor(3 * K.clamp(p / 0.6, 0, 1) + 0.0001));
                S0.b = K.clamp((p - 0.6) / 0.4, 0, 1);
              } else S0 = lerp(A, Bs, s === 2 ? DL.ease(p) : p);
              render(S0);
            });
          } else render(REST[s]);
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
