/* anim-s36-reference: a reference image as tokens (FLUX.1 Redux [dev], Black Forest Labs).
 * The reference image (official sample, MEDIA.md) goes through a frozen image encoder (SigLIP) and a small trained
 * projection; the resulting tokens are APPENDED TO THE TEXT TOKENS (official code: txt = cat(txt, img_cond),
 * prepare_redux). The noisy image tokens then attend to text and reference tokens alike (joint attention).
 * Token counts are schematic (4 text, 4 reference, 6 noisy); arc widths are illustrative.
 * Steps: 0 text + noisy tokens · 1 reference -> encoder -> tokens appended to the text · 2 attention reads both
 *        · 3 the official output (a variation of the reference). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640;
  var M = 'assets/media/';
  var TK = 60, GP = 10, X0 = 40, RY = 400;            // token size / gap / row start / row top
  var NT = 4, NR = 4, NN = 6, GG = 40;                 // counts, group gap
  var XR = X0 + NT * (TK + GP) - GP + GG;              // reference group start (350)
  var XN1 = XR + NR * (TK + GP) - GP + GG;             // noisy group start once the reference is in (660)
  var XN0 = XR;                                        // noisy group start at step 0
  var RCX = XR + (NR * (TK + GP) - GP) / 2;            // centre of the reference group
  var IS = 170, IY = 0;                                // reference picture
  var EY = 200, EH = 50, PY = 272, PH = 46;            // encoder / projection boxes
  var OX = 1166, OH = 330, OW = OH * 341 / 611, OY = RY + TK / 2 - OH / 2;
  var TGT = 2;                                         // highlighted noisy token
  function tx(i) { return X0 + i * (TK + GP); }
  function rxp(i) { return XR + i * (TK + GP); }
  function nx(j, s) { return (s >= 1 ? XN1 : XN0) + j * (TK + GP); }

  K.register('s36-reference', {
    steps: 4,
    size: [W, H],
    captions: [
      'The usual input: <span class="c-cond">text tokens</span> and <span class="c-xt">noisy image tokens</span>',
      'A reference image becomes tokens, <b>appended to the text</b>',
      'The image tokens read text and reference alike',
      'FLUX.1 Redux: a variation of the reference'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function tok(x, col, pct) {
        var b = K.box(R, x, RY, TK, TK, '');
        b.style.border = '3px solid var(' + col + ')'; b.style.borderRadius = '12px'; b.style.background = K.tint(col, pct);
        return b;
      }
      // text tokens
      var tt = []; for (var i = 0; i < NT; i++) tt.push(tok(tx(i), '--c-cond', 14));
      K.label(R, X0, RY - 26, '<span class="c-cond an-b">text tokens</span>', 'an-small', 'l');
      // noisy tokens (slide right to make room)
      var nn = [];
      for (var j = 0; j < NN; j++) {
        var b = tok(nx(j, 0), '--c-xt', 14 + 30 * ((j * 7) % 5) / 4);
        b.style.transition = 'left 1s cubic-bezier(.45,.05,.25,1), box-shadow .4s';
        nn.push(b);
      }
      var nl = K.label(R, XN0, RY - 26, '<span class="c-xt an-b">noisy image tokens</span>', 'an-small', 'l');
      nl.style.transition = 'left 1s cubic-bezier(.45,.05,.25,1)';
      var ring = K.box(R, 0, RY - 8, TK + 16, TK + 16, '');
      ring.style.border = '4px solid var(--c-xt)'; ring.style.borderRadius = '16px';

      // reference picture -> encoder (frozen) -> projection (trained)
      var ref = K.h('img', { src: M + 'reference-flux1redux-robot-before.jpg', class: 'an-abs', alt: 'reference image' }, R);
      K.pos(ref, RCX - IS / 2, IY, IS, IS);
      ref.style.cssText += ';object-fit:cover;border:4px solid var(--c-data);border-radius:12px;background:#fff';
      var refl = K.label(R, RCX - IS / 2 - 14, IY + IS / 2, '<span class="c-data an-b">reference</span>', 'an-small', 'r');
      var enc = K.box(R, RCX - 150, EY, 300, EH, 'an-card an-cell');
      enc.style.borderColor = 'var(--muted)'; enc.style.borderWidth = '3px'; enc.style.fontFamily = 'var(--font-body)';
      enc.innerHTML = '<span style="font-size:24px">image encoder <span class="an-muted" style="font-size:20px">· frozen</span></span>';
      var prj = K.box(R, RCX - 100, PY, 200, PH, 'an-card an-cell');
      prj.style.borderColor = 'var(--c-mod)'; prj.style.borderWidth = '3px'; prj.style.background = K.tint('--c-mod', 12); prj.style.fontFamily = 'var(--font-body)';
      prj.innerHTML = '<span class="c-mod" style="font-size:24px">projection</span>'; prj.style.zIndex = 5;
      var a1 = K.path(svg, K.line(RCX, IY + IS + 6, RCX, EY - 8), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      var a2 = K.path(svg, K.line(RCX, EY + EH + 4, RCX, PY - 6), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      // reference tokens: fly from the projection box into the row, right after the text
      var rt = [];
      for (i = 0; i < NR; i++) {
        var r = tok(rxp(i), '--c-data', 22);
        r.style.transition = 'left 1s cubic-bezier(.45,.05,.25,1), top 1s cubic-bezier(.45,.05,.25,1), opacity .4s';
        r.style.zIndex = 3; rt.push(r);
      }
      var rl = K.label(R, XR, RY - 26, '<span class="c-data-ink an-b" style="color:var(--c-data-ink)">image tokens</span>', 'an-small', 'l');
      // bracket under text + reference: one conditioning sequence
      // one frame around text + reference tokens: they form one text sequence
      var br = K.box(R, X0 - 10, RY - 10, XR + NR * (TK + GP) - GP - X0 + 20, TK + 20, '');
      br.style.border = '2px solid var(--c-cond)'; br.style.borderRadius = '18px'; br.style.zIndex = 0;

      // attention arcs (below the row) from the highlighted noisy token to every text / reference token
      var AY = RY + TK + 12, arcs = [];
      function arcTo(x1, col, wd) {
        var x2 = nx(TGT, 1) + TK / 2, d = Math.min(105, 30 + 0.16 * Math.abs(x2 - x1));
        var a = { x1: x1, x2: x2, cy: AY + 2 * d, col: col };
        a.p = K.path(svg, 'M' + x1 + ',' + AY + ' Q' + (x1 + x2) / 2 + ',' + a.cy + ' ' + x2 + ',' + AY, { color: col, width: wd });
        return a;
      }
      var WT = [0.05, 0.3, 0.25, 0.1], WR = [0.35, 0.25, 0.3, 0.2];
      for (i = 0; i < NT; i++) arcs.push(arcTo(tx(i) + TK / 2, '--c-cond', 1.5 + 9 * WT[i]));
      for (i = 0; i < NR; i++) arcs.push(arcTo(rxp(i) + TK / 2, '--c-data', 1.5 + 9 * WR[i]));
      var dl = st.layer();
      var dots = arcs.map(function (a) { return K.s('circle', { r: 8, style: 'fill:var(' + a.col + ');stroke:var(--surface);stroke-width:2.5;transition:none;opacity:0' }, dl); });
      function at(c, a, p) {
        var u = 1 - p, x = u * u * a.x1 + 2 * u * p * (a.x1 + a.x2) / 2 + p * p * a.x2, y = u * u * AY + 2 * u * p * a.cy + p * p * AY;
        c.setAttribute('cx', x); c.setAttribute('cy', y);
      }

      // output (official sample)
      var aOut = K.path(svg, K.line(nx(NN - 1, 1) + TK + 12, RY + TK / 2, OX - 12, RY + TK / 2), { color: '--c-data', width: 3, arrow: true, arrowSize: 16 });
      var out = K.h('img', { src: M + 'reference-flux1redux-robot-after.jpg', class: 'an-abs', alt: 'output' }, R);
      K.pos(out, OX, OY, OW, OH);
      out.style.cssText += ';object-fit:cover;border:4px solid var(--c-data);border-radius:12px;background:#fff';
      var oc = K.label(R, OX + OW / 2, OY + OH + 32, '<div class="media-cap" style="font-size:18px;line-height:1.3">FLUX.1 Redux [dev]<br>Black Forest Labs</div>', '', 'c');

      var anim = null, cur = -1;
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          dots.forEach(function (c) { c.style.opacity = 0; });
          var fly = s === 1 && from === 0;
          nn.forEach(function (b, j) { b.style.transitionDelay = fly ? '0s' : '0s'; K.pos(b, nx(j, s)); });
          K.pos(nl, nx(0, s));
          [ref, refl, enc, prj, rl, br].forEach(function (e) { K.vis(e, s >= 1); });
          K.draw(a1, s >= 1); K.draw(a2, s >= 1);
          ref.style.transitionDelay = '0s'; enc.style.transitionDelay = fly ? '0.25s' : '0s'; prj.style.transitionDelay = fly ? '0.45s' : '0s';
          rl.style.transitionDelay = br.style.transitionDelay = fly ? '1.7s' : '0s';
          rt.forEach(function (r, i) {
            r.style.transitionDelay = fly ? (0.9 + 0.12 * i) + 's' : '0s';
            if (s >= 1) { K.pos(r, rxp(i), RY); r.style.opacity = 1; }
            else { K.pos(r, RCX - TK / 2, PY + PH / 2 - TK / 2); r.style.opacity = 0; }
          });
          ring.style.left = (nx(TGT, 1) - 8) + 'px'; K.vis(ring, s >= 2);
          arcs.forEach(function (a) { K.draw(a.p, s >= 2); });
          K.draw(aOut, s >= 3); K.vis(out, s >= 3); K.vis(oc, s >= 3);
          if (s === 2 && from === 1) {
            anim = DL.tween(2200, function (p) {
              arcs.forEach(function (a, k) {
                var q = K.clamp((p - 0.25 - 0.03 * k) / 0.45, 0, 1);
                dots[k].style.opacity = q > 0 && q < 1 ? 1 : 0;
                at(dots[k], a, DL.ease(q));
              });
            });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
