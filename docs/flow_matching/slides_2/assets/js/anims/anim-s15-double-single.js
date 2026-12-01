/* anim-s15-double-single: FLUX-style backbone = a stack of double-stream (MMDiT) blocks, then a stack of
 * single-stream blocks. Tokens flow bottom → top (as in lecture 1, slides 33/36): text tokens magenta, image
 * tokens teal, blocks orange outlines. Token shades are illustrative (they only show that tokens change).
 * Block counts / widths / parameter counts: FACTS.md 15-double-single (official code src/flux/util.py,
 * src/flux2/model.py).
 * Steps: 0 double-stream stack (two lanes, one joint-attention band, × 19): tokens flow through
 *        · 1 the two rows concatenate, single-stream stack (one lane, × 38), text tokens dropped at the top
 *        · 2 FLUX.1 [dev]: 12B, width 3072 · 3 counts morph to FLUX.2 [dev]: 8 + 48, 32B, width 6144. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650;
  var NTX = 4, NIM = 8, N = NTX + NIM, TS = 40, TG = 12, GAPG = 70, CX = 650;
  var SEPW = N * (TS + TG) - 2 * TG + GAPG, X0 = CX - SEPW / 2;
  var MERW = N * (TS + TG) - TG, XM0 = CX - MERW / 2;
  var IN_Y = 498, MID_Y = 262, OUT_Y = 40;
  var BX = X0 - 34, BW = SEPW + 68, BY = 330, BH = 140;            // double-stream block
  var SBX = XM0 - 34, SBW = MERW + 68, SBY = 118, SBH = 112;        // single-stream block
  function xSep(k) { return k < NTX ? X0 + k * (TS + TG) : X0 + NTX * (TS + TG) - TG + GAPG + (k - NTX) * (TS + TG); }
  function xMer(k) { return XM0 + k * (TS + TG); }
  function isTxt(k) { return k < NTX; }
  function ease(p) { return DL.ease(K.clamp(p, 0, 1)); }

  K.register('s15-double-single', {
    steps: 4,
    size: [W, H],
    captions: [
      '<b>Double-stream</b>: own weights per modality, one joint attention',
      'Then one sequence: <b>single-stream</b> blocks share all weights',
      'FLUX.1 [dev]: 19 double-stream, then 38 single-stream blocks',
      'FLUX.2 [dev]: fewer double-stream blocks, many more single-stream'
    ],
    build: function (st) {
      var R = st.root;
      var shades = function (seed) { var r = K.rng(seed), a = []; for (var i = 0; i < N; i++) a.push(14 + 52 * r()); return a; };
      var S_IN = shades('s15-in'), S_MID = shades('s15-mid'), S_OUT = shades('s15-out');
      function token(x, y, k, shade) {
        var c = isTxt(k) ? '--c-cond' : '--c-xt';
        var t = K.box(R, x, y, TS, TS, '');
        t.style.border = '3px solid var(' + c + ')'; t.style.borderRadius = '9px';
        t.style.background = K.tint(c, shade);
        return t;
      }
      // ---- static input row + labels
      for (var k = 0; k < N; k++) token(xSep(k), IN_Y, k, S_IN[k]);
      K.label(R, (xSep(0) + xSep(NTX - 1) + TS) / 2, IN_Y + TS + 26, 'text tokens', 'an-b c-cond an-tiny', 'c');
      K.label(R, (xSep(NTX) + xSep(N - 1) + TS) / 2, IN_Y + TS + 26, 'image tokens', 'an-b c-xt an-tiny', 'c');

      // ---- flyers (created before the blocks so they pass behind them)
      var A = [], B = [];
      for (k = 0; k < N; k++) {
        var a = token(xSep(k), MID_Y, k, S_MID[k]); a.style.transition = 'opacity .35s, border-style 0s'; A.push(a);
        var b = token(xMer(k), OUT_Y, k, S_OUT[k]); b.style.transition = 'opacity .45s'; B.push(b);
      }

      // ---- blocks
      function stack(x, y, w, h) {
        var gs = [2, 1].map(function (i) {
          var g = K.box(R, x + 11 * i, y - 11 * i, w, h, '');
          g.style.border = '3px solid var(--c-mod)'; g.style.borderRadius = '18px'; g.style.background = 'var(--surface)';
          g.style.opacity = 1 - 0.3 * i; return g;
        });
        var b = K.box(R, x, y, w, h, '');
        b.style.border = '4px solid var(--c-mod)'; b.style.borderRadius = '18px'; b.style.background = 'var(--surface)';
        return { parts: gs.concat([b]), main: b };
      }
      var dbl = stack(BX, BY, BW, BH);
      function lane(x0, x1, cvar, txt, tcls) {
        var l = K.box(R, x0, BY + 14, x1 - x0, BH - 28, '');
        l.style.borderRadius = '12px'; l.style.background = K.tint(cvar, 12);
        l.style.border = '2px solid ' + K.tint(cvar, 55);
        var lb = K.label(R, (x0 + x1) / 2, BY + 36, txt, 'an-b an-tiny ' + tcls, 'c');
        return [l, lb];
      }
      var laneT = lane(xSep(0) - 14, xSep(NTX - 1) + TS + 14, '--c-cond', 'text weights', 'c-cond');
      var laneI = lane(xSep(NTX) - 14, xSep(N - 1) + TS + 14, '--c-xt', 'image weights', 'c-xt');
      var band = K.box(R, BX + 10, BY + 60, BW - 20, 40, '');
      band.style.borderRadius = '10px'; band.style.background = K.tint('--c-mod', 22);
      band.style.border = '2px solid var(--c-mod)';
      var bandL = K.label(R, CX, BY + 80, 'joint attention over all tokens', 'an-b an-tiny c-mod', 'c');
      var dName = K.label(R, BX - 26, BY + BH / 2, 'double-stream', 'an-b c-mod', 'r');
      var dCnt = K.label(R, BX + BW + 44, BY + BH / 2 - 10, '× 19', 'an-b c-mod', 'l'); dCnt.inner.style.fontSize = '50px';

      var sgl = stack(SBX, SBY, SBW, SBH);
      var sl = K.box(R, SBX + 14, SBY + 14, SBW - 28, SBH - 28, '');
      sl.style.borderRadius = '12px'; sl.style.background = K.tint('--c-mod', 22); sl.style.border = '2px solid var(--c-mod)';
      var slL = K.label(R, CX, SBY + SBH / 2, 'one set of weights for every token', 'an-b an-tiny c-mod', 'c');
      var sName = K.label(R, SBX - 26, SBY + SBH / 2, 'single-stream', 'an-b c-mod', 'r');
      var sCnt = K.label(R, SBX + SBW + 44, SBY + SBH / 2 - 10, '× 38', 'an-b c-mod', 'l'); sCnt.inner.style.fontSize = '50px';
      var sAll = sgl.parts.concat([sl, slL, sName, sCnt]);

      // ---- model label (right)
      var MX = 1180;
      var mName = K.label(R, MX, 250, '', 'an-b', 'tl'); mName.inner.style.fontSize = '36px';
      var mInfo = K.label(R, MX, 302, '', 'an-muted', 'tl'); mInfo.inner.style.lineHeight = '1.45';
      var mPrev = K.label(R, MX, 410, 'FLUX.1 [dev]: 19 + 38 · 12B', 'an-muted an-tiny', 'tl');
      [mName, mInfo].forEach(function (e) { e.style.transition = 'opacity .5s'; });

      var anim = null, cur = -1, D1 = 19, S1 = 38;
      function counts(d, s) { dCnt.inner.textContent = '× ' + Math.round(d); sCnt.inner.textContent = '× ' + Math.round(s); }
      function model(flux2) {
        mName.inner.textContent = flux2 ? 'FLUX.2 [dev]' : 'FLUX.1 [dev]';
        mInfo.inner.innerHTML = flux2 ? '32B parameters<br>width 6144' : '12B parameters<br>width 3072';
      }
      function placeA(p) {           // p: 0 = separated rows, 1 = merged sequence
        A.forEach(function (t, k) { t.style.left = (xSep(k) + (xMer(k) - xSep(k)) * p) + 'px'; });
      }
      function flyA(p) {             // p: 0 = input row, 1 = above the double block
        A.forEach(function (t, k) { t.style.top = (IN_Y + (MID_Y - IN_Y) * ease(p - 0.03 * (k % 4))) + 'px'; });
      }
      function flyB(p) {
        B.forEach(function (t, k) { t.style.top = (MID_Y + (OUT_Y - MID_Y) * ease(p - 0.03 * (k % 4))) + 'px'; });
      }
      function dropText(on) {
        B.forEach(function (t, k) { if (isTxt(k)) { t.style.opacity = on ? '0.35' : ''; t.style.borderStyle = on ? 'dashed' : 'solid'; t.style.background = on ? 'transparent' : K.tint('--c-cond', S_OUT[k]); } });
      }
      function rest(s) {
        flyA(1); placeA(s >= 1 ? 1 : 0); flyB(1); dropText(s >= 1);
        if (s >= 3) counts(8, 48); else counts(D1, S1);
      }
      function vis(s) {
        sAll.forEach(function (e) { K.vis(e, s >= 1); });
        B.forEach(function (t) { K.vis(t, s >= 1); });
        K.vis(mName, s >= 2); K.vis(mInfo, s >= 2); K.vis(mPrev, s >= 3);
        model(s >= 3);
      }
      function active() { var sl2 = st.root.closest('.slide'); return !sl2 || sl2.classList.contains('active'); }
      var played0 = false;
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          if (!active()) played0 = false;
          vis(s); rest(s);
          if (K.reduced()) return;
          if (s === 0 && active() && !played0 && from <= 0) {
            played0 = true; flyA(0);
            anim = DL.tween(1100, function (p) { flyA(p / 0.92); });
          } else if (s === 1 && from === 0) {
            placeA(0); flyB(0); dropText(false);
            B.forEach(function (t) { t.style.opacity = '0'; });
            anim = DL.tween(2300, function (p) {
              placeA(ease(p / 0.3));
              if (p > 0.32) B.forEach(function (t, k) { if (!isTxt(k) || p < 0.9) t.style.opacity = ''; });
              flyB((p - 0.32) / 0.55);
              if (p >= 0.9) dropText(true);
            });
          } else if (s === 3 && from === 2) {
            anim = DL.tween(1300, function (p) { var e = ease(p); counts(D1 + (8 - D1) * e, S1 + (48 - S1) * e); });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
