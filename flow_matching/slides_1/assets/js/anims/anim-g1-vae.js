/* anim-g1-vae: how a VAE works, on a REAL VAE trained on MNIST with a 2-number code (window.GENREAL.vae, run 2026-11-21).
 * Everything at rest is real: input digits, encoder μ and σ, the drawn z = μ + σ·ε, decoder outputs, the 1500 test codes
 * of the same network trained without (codes.ae) and with (codes.vae) the KL term, the 12 samples z ~ N(0, I) and their decodings.
 * Display interpolations only: the flights between objects, the codes flying out of the origin (step 3), the morph (step 4).
 * Steps: 0 one digit · 1 encode: funnel → μ, σ, blob · 2 draw z, decode, flick through 2 other digits ·
 *        3 1500 codes without KL (zoom out) · 4 with KL (morph + zoom in) + loss · 5 sample N(0, I) → digits + triangle */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 650;
  var CY = 245, IS = 220, IX = 130, IY = CY - IS / 2;          // input image
  var E0 = 375, E1 = 525, D0 = 915, D1 = 1065, RX = 1090, NECK = 6; // funnels, reconstruction
  var P0 = { x: 550, y: CY - 170, s: 340 }, P1 = { x: 60, y: 45, s: 460 }; // latent plane: pipeline / stage
  var V0 = { cx: 0, cy: 0, h: 2.6 }, VAE_V = { cx: 0, cy: 0, h: 3.6 }, AE_V = { cx: 19.5, cy: 4, h: 24 };
  var INS = { x: P0.x + P0.s - 72, y: P0.y + 70, r: 62, k: 5 };  // magnifier (×5) in the plane's top-right corner
  var Q0 = 540, Q1 = 620, QY = P1.y + P1.s / 2;                 // decoder of step 5
  var GC = 88, GG = 12, GX = 640, GY = QY - (4 * GC + 3 * GG) / 2; // 3 × 4 grid of samples
  var FLICK = [0, 1, 3, 0];                                     // examples shown in step 2 (digits 7, 2, 0, back to 7)
  var PAL = {
    light: ['#3a6fb5', '#e07a1f', '#2e9a57', '#d23c3c', '#8457c2', '#8a5638', '#d1569f', '#6e6e6e', '#a39a12', '#159fb5'],
    dark: ['#76a7ea', '#f6a65c', '#62cc8c', '#f27a7a', '#b893ee', '#c99777', '#f290cb', '#b9b9b9', '#ddd35a', '#56d0e4']
  };
  function lerp(a, b, p) { return a + (b - a) * p; }
  function seg(p, a, b) { return K.clamp((p - a) / (b - a), 0, 1); }
  function ez(p) { return DL.ease(K.clamp(p, 0, 1)); }
  function f2(v) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2); }

  K.register('g1-vae', {
    steps: 6,
    size: [W, H],
    captions: [
      'One real handwritten digit: a grid of <span class="c-data an-b">784 numbers</span>',
      'The <span class="c-mod an-b">encoder</span> squeezes it into a small Gaussian: <b>2 numbers</b>',
      'Draw <span class="c-xt an-b">z</span> from the blob; the <span class="c-mod an-b">decoder</span> rebuilds a blurry digit',
      '1500 digits, no KL term: the codes sprawl far from N(0, I)',
      'With the KL term, the codes fill the unit Gaussian',
      'Generate: draw z ~ N(0, I) and decode. Fast, diverse, blurry'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg, G = window.GENREAL, V = G.vae, EX = V.examples, SM = V.samples, MT = G.metrics;
      var AE = V.codes.ae, VA = V.codes.vae, N = AE.length;
      [].concat(EX.map(function (e) { return e.input; }), EX.map(function (e) { return e.recon; }), SM.map(function (s) { return s.vae; }))
        .forEach(function (src) { var im = new Image(); im.src = src; });

      /* ---------- SVG: funnels ---------- */
      function funnel(x0, x1, hl, hr, cy) {
        var gr = K.s('g', { style: 'opacity:0' }, svg);
        var pts = [[x0, cy - hl / 2], [x1, cy - hr / 2], [x1, cy + hr / 2], [x0, cy + hl / 2]];
        K.s('polygon', { points: pts.map(function (p) { return p.join(','); }).join(' '), style: 'fill:' + K.tint('--c-mod', 16) + ';stroke:var(--c-mod);stroke-width:3;stroke-linejoin:round' }, gr);
        return gr;
      }
      var encG = funnel(E0, E1, IS, 2 * NECK, CY), decG = funnel(D0, D1, 2 * NECK, IS, CY), dec2G = funnel(Q0, Q1, 12, 4 * GC + 3 * GG, QY);
      function fH(x, x0, x1, h0, h1) { return x <= x0 ? h0 : x >= x1 ? h1 : lerp(h0, h1, (x - x0) / (x1 - x0)); }

      /* ---------- canvas (latent plane, dots) ---------- */
      var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr);

      /* ---------- DOM ---------- */
      function lab(x, y, html, cls, anc, fs) { var l = K.label(R, x, y, html, cls, anc); if (fs) l.inner.style.fontSize = fs + 'px'; return l; }
      function img(src, frame) {
        var i = K.h('img', { class: 'an-abs', src: src, alt: '' }, R);
        i.style.imageRendering = 'pixelated'; i.style.borderRadius = '10px'; i.style.border = frame; i.style.transition = 'none'; i.style.opacity = 0;
        return i;
      }
      var inp = img(EX[0].input, '4px solid var(--c-data)'); K.pos(inp, IX, IY, IS, IS);
      var ghost = img(EX[0].input, '3px solid var(--c-data)');
      var rec = img(EX[0].recon, '4px dashed var(--c-mod)');
      var grid = SM.map(function (s) { return img(s.vae, '3px dashed var(--c-mod)'); });
      var inpLab = lab(IX + IS / 2, IY - 14, '28 × 28 = <b>784</b> numbers', 'an-mono', 'b', 26);
      var recLab = lab(RX + IS / 2, IY - 14, 'reconstruction', '', 'b', 26);
      var encLab = lab((E0 + E1) / 2, CY + IS / 2 + 12, 'encoder', 'c-mod an-b', 't', 26);
      var decLab = lab((D0 + D1) / 2, CY + IS / 2 + 12, 'decoder', 'c-mod an-b', 't', 26);
      var dec2Lab = lab((Q0 + Q1) / 2, QY + (4 * GC + 3 * GG) / 2 + 10, 'decoder', 'c-mod an-b', 't', 24);
      var plTitle = lab(P0.x + P0.s / 2, P0.y - 10, 'latent plane', 'an-muted', 'b', 22);
      var numMu = lab(P0.x + P0.s / 2, P0.y + P0.s + 12, '', 'an-mono c-xt an-b', 't', 26);
      var numSig = lab(P0.x + P0.s / 2, P0.y + P0.s + 46, '', 'an-mono c-xt', 't', 26);
      var big = lab(W / 2, 545, '<span class="c-data">784 numbers</span> → <span class="c-xt">2 numbers</span>', 'an-b an-display', 'c', 44);
      var runTag = lab(W - 16, 16, 'run 2026-11-21 · VAE on MNIST, 2-number code', 'an-mono an-muted', 'r', 20);
      // right panel (steps 3-4)
      var RPX = 600;
      var head = lab(RPX, 80, '', '', 'l', 30);
      var stdLab = lab(RPX, 160, 'spread of the codes (std)', 'an-muted', 'l', 24);
      var stdVal = lab(RPX, 212, '', 'an-b an-display', 'l', 50);
      var legend = lab(RPX, 300, '', '', 'l', 30);
      var loss = lab(RPX, 410, '', '', 'l', 30);
      // step 5: metrics under the triangle
      var T = window.Trilemma.make(st, 1200, 330, 300);
      var met = lab(1200, 476, '1 network pass · all 10 digits appear<br>' + Math.round(MT.vae.recognised * 100) + '% recognised (GAN: ' + Math.round(MT.gan.recognised * 100) + '%)', 'an-muted', 't', 22);
      met.inner.style.textAlign = 'center'; met.inner.style.lineHeight = '1.35';
      loss.inner.innerHTML = 'loss = <span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:top">reconstruction<span class="an-muted an-mono" style="font-size:24px">' + V.losses.vae_recon.toFixed(1) + '</span></span>' +
        ' + <span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:top">KL( q(z | x) ‖ N(0, I) )<span class="an-muted an-mono" style="font-size:24px">' + V.losses.vae_kl.toFixed(1) + '</span></span>' +
        '<br><span class="an-muted" style="font-size:22px">average over test digits, nats per image</span>';
      var PA = PAL.light;
      function setLegend() {
        legend.inner.innerHTML = '<span class="an-muted" style="font-size:24px">digit&nbsp;&nbsp;</span>' + PA.map(function (c, k) { return '<b style="color:' + c + ';display:inline-block;width:32px;text-align:center">' + k + '</b>'; }).join('');
      }
      var pipeEls = [inpLab, recLab, encLab, decLab, plTitle, numMu, numSig, big];
      var panelEls = [head, stdLab, stdVal, legend];

      /* ---------- colours ---------- */
      var C = {};
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var a = t.getImageData(0, 0, 1, 1).data; return [a[0], a[1], a[2]]; }
      function readColours() {
        C.xt = DL.css('--c-xt'); C.noise = DL.css('--c-noise'); C.line = DL.css('--line'); C.muted = DL.css('--muted'); C.fg = DL.css('--fg'); C.surface = DL.css('--surface');
        var s = rgb('--surface'), dark = (0.3 * s[0] + 0.59 * s[1] + 0.11 * s[2]) < 110;
        PA = dark ? PAL.dark : PAL.light; setLegend();
      }
      readColours();

      /* ---------- scene state ---------- */
      var S;
      var order = []; for (var i = 0; i < N; i++) order.push((i * 0.6180339887) % 1);
      function aeStd() { return V.codes.ae_std; }
      function rest(s) {
        var e = EX[0];
        return {
          inpA: s <= 2 ? 1 : 0, ex: 0, ghost: null, recA: s === 2 ? 1 : 0, recG: 1,
          planeA: s >= 1 ? 1 : 0, plB: s >= 3 ? 1 : 0, view: s <= 2 ? V0 : s === 3 ? AE_V : VAE_V, ticksA: s >= 3 ? 1 : 0,
          mu: e.mu, sig: e.sig || e.sigma, z: e.z, blobA: (s === 1 || s === 2) ? 1 : 0, zA: s === 2 ? 1 : 0, fly: null,
          codesA: s >= 3 ? 1 : 0, spawn: 1, morph: s >= 4 ? 1 : 0, grey: s >= 5 ? 1 : 0, live: s === 3 || s === 4,
          smpA: s >= 5 ? 1 : 0, smpFly: null, gridP: s >= 5 ? [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] : null
        };
      }
      function setNums(k) {
        var e = EX[k];
        numMu.inner.innerHTML = 'μ = (' + f2(e.mu[0]) + ', ' + f2(e.mu[1]) + ')';
        numSig.inner.innerHTML = 'σ = (' + f2(e.sigma[0]) + ', ' + f2(e.sigma[1]) + ')';
        if (inp.getAttribute('src') !== e.input) { inp.src = e.input; ghost.src = e.input; }
        if (rec.getAttribute('src') !== e.recon) rec.src = e.recon;
      }

      /* ---------- drawing ---------- */
      function rect() { var b = S.plB; return { x: lerp(P0.x, P1.x, b), y: lerp(P0.y, P1.y, b), s: lerp(P0.s, P1.s, b) }; }
      function niceStep(h) { var r = h / 2.2, p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
      function draw() {
        g.clearRect(0, 0, W, H);
        var Rc = rect(), Vw = S.view, sc = Rc.s / (2 * Vw.h), ox = Rc.x + Rc.s / 2, oy = Rc.y + Rc.s / 2;
        function M(u, v) { return [ox + (u - Vw.cx) * sc, oy - (v - Vw.cy) * sc]; }
        if (S.planeA > 0) {
          g.globalAlpha = S.planeA;
          g.fillStyle = C.surface; g.strokeStyle = C.line; g.lineWidth = 2;
          g.beginPath(); g.roundRect(Rc.x, Rc.y, Rc.s, Rc.s, 14); g.fill(); g.stroke();
          g.save(); g.beginPath(); g.roundRect(Rc.x, Rc.y, Rc.s, Rc.s, 14); g.clip();
          var O = M(0, 0), stp = niceStep(Vw.h);
          // grid + ticks (stage mode)
          if (S.ticksA > 0) {
            g.globalAlpha = S.planeA * S.ticksA * 0.45; g.strokeStyle = C.line; g.lineWidth = 1;
            for (var t = Math.ceil((Vw.cx - Vw.h) / stp) * stp; t <= Vw.cx + Vw.h; t += stp) { var X = M(t, 0)[0]; g.beginPath(); g.moveTo(X, Rc.y); g.lineTo(X, Rc.y + Rc.s); g.stroke(); }
            for (t = Math.ceil((Vw.cy - Vw.h) / stp) * stp; t <= Vw.cy + Vw.h; t += stp) { var Y = M(0, t)[1]; g.beginPath(); g.moveTo(Rc.x, Y); g.lineTo(Rc.x + Rc.s, Y); g.stroke(); }
          }
          g.globalAlpha = S.planeA; g.strokeStyle = C.muted; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(Rc.x, O[1]); g.lineTo(Rc.x + Rc.s, O[1]); g.moveTo(O[0], Rc.y); g.lineTo(O[0], Rc.y + Rc.s); g.stroke();
          // codes of 1500 test digits
          var sx = 0, sy = 0, sxx = 0, syy = 0;
          if (S.codesA > 0) {
            var rad = 3.1;
            for (var i = 0; i < N; i++) {
              var mu = ez((S.morph - 0.3 * order[i]) / 0.7), sp = ez((S.spawn - 0.35 * order[i]) / 0.65);
              var u = lerp(AE[i][0], VA[i][0], mu) * sp, v = lerp(AE[i][1], VA[i][1], mu) * sp;
              sx += u; sy += v; sxx += u * u; syy += v * v;
              var q = M(u, v);
              if (q[0] < Rc.x - 4 || q[0] > Rc.x + Rc.s + 4 || q[1] < Rc.y - 4 || q[1] > Rc.y + Rc.s + 4) continue;
              g.globalAlpha = S.planeA * S.codesA * (0.85 - 0.62 * S.grey) * (sp > 0 ? 1 : 0);
              g.fillStyle = PA[AE[i][2]]; g.beginPath(); g.arc(q[0], q[1], rad, 0, 6.2832); g.fill();
            }
          }
          // unit circle of N(0, I) (on top of the codes)
          var rU = Math.max(sc, 1), far = rU < 30;
          g.globalAlpha = S.planeA * (far ? 0.55 : 0); g.fillStyle = C.surface; g.beginPath(); g.arc(O[0], O[1], rU, 0, 6.2832); g.fill();
          g.globalAlpha = S.planeA; g.strokeStyle = far || S.ticksA > 0.5 ? C.fg : C.muted; g.lineWidth = far ? 3 : 2.5; g.setLineDash(far ? [] : [7, 6]);
          if (!far && S.ticksA > 0.5) { g.save(); g.setLineDash([]); g.strokeStyle = C.surface; g.lineWidth = 6; g.beginPath(); g.arc(O[0], O[1], rU, 0, 6.2832); g.stroke(); g.restore(); g.lineWidth = 3; }
          g.beginPath(); g.arc(O[0], O[1], rU, 0, 6.2832); g.stroke(); g.setLineDash([]);
          g.fillStyle = far ? C.fg : C.muted; g.font = (far ? '600 22px ' : '20px ') + DL.css('--font-body'); g.textBaseline = 'middle';
          g.strokeStyle = C.surface; g.lineWidth = 5; g.lineJoin = 'round';
          if (far) {
            var L0 = [O[0] + rU * 0.7, O[1] + rU * 0.7], L1 = [O[0] + 70, O[1] + 75];
            g.save(); g.strokeStyle = C.fg; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L0[0], L0[1]); g.lineTo(L1[0], L1[1]); g.stroke(); g.restore();
            g.textAlign = 'left'; g.strokeText('N(0, I)', L1[0] + 4, L1[1] + 8); g.fillText('N(0, I)', L1[0] + 4, L1[1] + 8);
          } else {
            var rr = rU * 0.72; g.textAlign = 'right'; g.textBaseline = 'top';
            g.strokeText('N(0, I)', O[0] - rr - 2, O[1] + rr + 2); g.fillText('N(0, I)', O[0] - rr - 2, O[1] + rr + 2);
          }
          // the blob of one digit (true size) + ring marker
          if (S.blobA > 0) {
            var B = M(S.mu[0], S.mu[1]);
            g.globalAlpha = S.planeA * S.blobA; g.fillStyle = C.xt; g.strokeStyle = C.xt;
            g.beginPath(); g.ellipse(B[0], B[1], Math.max(S.sig[0] * sc, 1.5), Math.max(S.sig[1] * sc, 1.5), 0, 0, 6.2832); g.fill();
            g.lineWidth = 2.5; g.beginPath(); g.arc(B[0], B[1], 11, 0, 6.2832); g.stroke();
          }
          // samples z ~ N(0, I)
          if (S.smpA > 0) {
            g.globalAlpha = S.planeA * S.smpA; g.fillStyle = C.noise; g.strokeStyle = C.surface; g.lineWidth = 2;
            SM.forEach(function (s) { var q = M(s.z[0], s.z[1]); g.beginPath(); g.arc(q[0], q[1], 7, 0, 6.2832); g.fill(); g.stroke(); });
          }
          g.restore();
          // tick labels + zoom readout
          if (S.ticksA > 0) {
            g.globalAlpha = S.planeA * S.ticksA; g.fillStyle = C.muted; g.font = '20px ' + DL.css('--font-body');
            g.textAlign = 'center'; g.textBaseline = 'bottom';
            for (t = Math.ceil((Vw.cx - Vw.h) / stp) * stp; t <= Vw.cx + Vw.h; t += stp) {
              if (Math.abs(t) < stp / 2) continue; X = M(t, 0)[0]; if (X < Rc.x + 24 || X > Rc.x + Rc.s - 24) continue;
              g.fillText(String(Math.round(t * 100) / 100).replace('-', '−'), X, Rc.y + Rc.s - 6);
            }
            g.textAlign = 'left'; g.textBaseline = 'middle';
            for (t = Math.ceil((Vw.cy - Vw.h) / stp) * stp; t <= Vw.cy + Vw.h; t += stp) {
              if (Math.abs(t) < stp / 2) continue; Y = M(0, t)[1]; if (Y < Rc.y + 50 || Y > Rc.y + Rc.s - 30) continue;
              g.fillText(String(Math.round(t * 100) / 100).replace('-', '−'), Rc.x + 8, Y);
            }
            g.font = '600 22px ' + DL.css('--font-body'); g.textAlign = 'right'; g.textBaseline = 'top';
            g.fillText('view ±' + (Vw.h >= 10 ? Math.round(Vw.h) : Vw.h.toFixed(1)), Rc.x + Rc.s - 12, Rc.y + 10);
          }
          // live spread of the codes
          if (S.live && S.codesA > 0) {
            var mx = sx / N, my = sy / N, a = Math.sqrt(Math.max(0, sxx / N - mx * mx)), b = Math.sqrt(Math.max(0, syy / N - my * my));
            var fx = function (x) { return x >= 2 ? x.toFixed(1) : x.toFixed(2); };
            if (S.morph >= 1) { a = V.codes.vae_std[0]; b = V.codes.vae_std[1]; } else if (S.morph <= 0 && S.spawn >= 1) { a = V.codes.ae_std[0]; b = V.codes.ae_std[1]; }
            stdVal.inner.textContent = fx(a) + ' × ' + fx(b);
          }
        }
        // magnifier on the blob (×5)
        if (S.blobA > 0 && S.planeA > 0) {
          var al = S.planeA * S.blobA, B2 = M(S.mu[0], S.mu[1]), k = sc * INS.k;
          g.globalAlpha = al * 0.7; g.strokeStyle = C.xt; g.lineWidth = 1.5;
          var dx = INS.x - B2[0], dy = INS.y - B2[1], dl = Math.hypot(dx, dy) || 1;
          g.beginPath(); g.moveTo(B2[0] + dx / dl * 11, B2[1] + dy / dl * 11); g.lineTo(INS.x - dx / dl * INS.r, INS.y - dy / dl * INS.r); g.stroke();
          g.globalAlpha = al; g.fillStyle = C.surface; g.strokeStyle = C.xt; g.lineWidth = 2.5;
          g.beginPath(); g.arc(INS.x, INS.y, INS.r, 0, 6.2832); g.fill(); g.stroke();
          g.save(); g.beginPath(); g.arc(INS.x, INS.y, INS.r - 1, 0, 6.2832); g.clip();
          g.globalAlpha = al * 0.28; g.fillStyle = C.xt;
          g.beginPath(); g.ellipse(INS.x, INS.y, S.sig[0] * k, S.sig[1] * k, 0, 0, 6.2832); g.fill();
          g.globalAlpha = al; g.lineWidth = 2.5; g.stroke();
          g.fillStyle = C.xt; g.beginPath(); g.arc(INS.x, INS.y, 3.5, 0, 6.2832); g.fill();
          if (S.zA > 0) {
            var zq = [INS.x + (S.z[0] - S.mu[0]) * k, INS.y - (S.z[1] - S.mu[1]) * k];
            g.globalAlpha = al * S.zA; g.fillStyle = C.xt; g.strokeStyle = C.surface; g.lineWidth = 2.5;
            g.beginPath(); g.arc(zq[0], zq[1], 8, 0, 6.2832); g.fill(); g.stroke();
          }
          g.restore();
          g.globalAlpha = al; g.fillStyle = C.muted; g.font = '20px ' + DL.css('--font-body'); g.textAlign = 'center'; g.textBaseline = 'top';
          g.fillText('zoom ×5', INS.x, INS.y + INS.r + 6);
        }
        // flying dots (stage coordinates)
        function dot(p, col) { g.globalAlpha = 1; g.fillStyle = col; g.strokeStyle = C.surface; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 8, 0, 6.2832); g.fill(); g.stroke(); }
        if (S.fly) dot(S.fly, C.xt);
        if (S.smpFly) S.smpFly.forEach(function (f) { if (f) dot(f, C.noise); });
        g.globalAlpha = 1;
        // DOM images
        inp.style.opacity = S.inpA;
        if (S.ghost) { var gh = S.ghost; K.pos(ghost, gh.cx - gh.w / 2, CY - gh.h / 2, gh.w, gh.h); ghost.style.opacity = gh.a; ghost.style.borderWidth = gh.h < 60 ? '1px' : '3px'; }
        else ghost.style.opacity = 0;
        var rcx = lerp(D0, RX + IS / 2, S.recG), rh = fH(rcx, D0, D1, 2 * NECK, IS), rw = Math.max(rh, 8);
        K.pos(rec, rcx - (S.recG >= 1 ? IS / 2 : rw / 2), CY - rh / 2, S.recG >= 1 ? IS : rw, rh);
        rec.style.borderWidth = rh < 60 ? '1px' : '4px';
        rec.style.opacity = S.recA;
        grid.forEach(function (im, k) {
          var p = S.gridP ? S.gridP[k] : 0, c = k % 3, r = Math.floor(k / 3);
          var tx = GX + c * (GC + GG), ty = GY + r * (GC + GG), q = ez(p), sz = lerp(10, GC, q);
          K.pos(im, lerp(Q1 - 5, tx + GC / 2, q) - sz / 2, lerp(QY, ty + GC / 2, q) - sz / 2, sz, sz);
          im.style.opacity = p > 0 ? Math.min(1, p * 4) : 0;
        });
      }
      DL.onTheme(function () { readColours(); draw(); });

      /* ---------- discrete visibility per step ---------- */
      function vis(s) {
        encG.style.opacity = s >= 1 && s <= 2 ? 1 : 0;
        decG.style.opacity = s === 2 ? 1 : 0;
        dec2G.style.opacity = s >= 5 ? 1 : 0;
        K.vis(inpLab, s <= 2); K.vis(encLab, s === 1 || s === 2); K.vis(decLab, s === 2); K.vis(recLab, s === 2);
        K.vis(plTitle, s === 1 || s === 2); K.vis(numMu, s === 1 || s === 2); K.vis(numSig, s === 1 || s === 2); K.vis(big, s === 1 || s === 2);
        panelEls.forEach(function (e) { K.vis(e, s === 3 || s === 4); });
        head.inner.innerHTML = s >= 4 ? 'Same network, trained <b>with</b> the KL term' : 'Same network, trained <b>without</b> the KL term';
        K.vis(loss, s === 4); K.vis(dec2Lab, s >= 5); K.vis(met, s >= 5);
        T.show(s >= 5); T.set(s >= 5 ? { quality: false, speed: true, diversity: true } : null);
        K.vis(runTag, s >= 1);
      }

      /* ---------- transitions (forward by one click) ---------- */
      function jitterZ(e, p) { // hops through 7 draws z = μ + σ·ε inside the blob, then lands on the exported z
        var n = Math.floor(p * 8);
        if (n >= 7) return e.z;
        var gg = DL.gauss('g1-jit-' + n), a = gg(), b = gg();
        return [e.mu[0] + e.sigma[0] * a * 0.9, e.mu[1] + e.sigma[1] * b * 0.9];
      }
      function planeXY(u, v) { var Rc = rect(), sc = Rc.s / (2 * S.view.h); return [Rc.x + Rc.s / 2 + (u - S.view.cx) * sc, Rc.y + Rc.s / 2 - (v - S.view.cy) * sc]; }
      function lerpView(a, b, p) { return { cx: lerp(a.cx, b.cx, p), cy: lerp(a.cy, b.cy, p), h: Math.exp(lerp(Math.log(a.h), Math.log(b.h), p)) }; }
      var TR = {
        1: [2400, function (p) {
          S = rest(0); S.planeA = ez(seg(p, 0.05, 0.35)); S.blobA = ez(seg(p, 0.66, 0.86));
          var q = seg(p, 0.06, 0.56), cx = lerp(IX + IS / 2, E1, ez(q)), h = fH(cx, E0, E1, IS, 2 * NECK);
          S.ghost = q > 0 && q < 1 ? { cx: cx, h: h, w: Math.max(h, 10), a: 0.95 * (1 - Math.pow(q, 4)) } : null;
          var f = seg(p, 0.52, 0.7); if (f > 0 && f < 1) { var B = planeXY(EX[0].mu[0], EX[0].mu[1]), e = ez(f); S.fly = [lerp(E1, B[0], e), lerp(CY, B[1], e) - 40 * Math.sin(Math.PI * e)]; }
          if (p > 0.66) { [plTitle].forEach(function (x) { K.vis(x, true); }); }
          if (p > 0.72) { K.vis(numMu, true); K.vis(numSig, true); K.vis(big, true); K.vis(encLab, true); }
        }, function () { encG.style.opacity = 1; [inpLab].forEach(function (x) { K.vis(x, true); }); K.vis(runTag, true); }],
        2: [3000, function (p) {
          S = rest(1); var e0 = EX[0];
          S.zA = 1; S.z = jitterZ(e0, seg(p, 0, 0.3));
          var f = seg(p, 0.3, 0.42); if (f > 0 && f < 1) { var Z = planeXY(e0.z[0], e0.z[1]), e = ez(f); S.fly = [lerp(Z[0], D0, e), lerp(Z[1], CY, e)]; }
          var r = seg(p, 0.4, 0.56); S.recA = r > 0 ? 1 : 0; S.recG = ez(r);
          if (p > 0.56) K.vis(recLab, true);
          // flicks
          var fp = seg(p, 0.58, 1), j = Math.min(2, Math.floor(fp * 3)), u = fp * 3 - j;
          if (fp > 0) {
            var a = EX[FLICK[j]], b = EX[FLICK[j + 1]], m = ez(seg(u, 0, 0.45));
            S.mu = [lerp(a.mu[0], b.mu[0], m), lerp(a.mu[1], b.mu[1], m)];
            S.sig = [lerp(a.sigma[0], b.sigma[0], m), lerp(a.sigma[1], b.sigma[1], m)];
            S.z = [lerp(a.z[0], b.z[0], m), lerp(a.z[1], b.z[1], m)];
            var dip = u < 0.45 ? Math.abs(Math.cos(Math.PI * u / 0.45)) : 1; S.inpA = 0.15 + 0.85 * dip; S.recA = S.inpA;
            setNums(u < 0.225 ? FLICK[j] : FLICK[j + 1]);
          }
          if (fp >= 1) setNums(0);
        }, function () { encG.style.opacity = 1; decG.style.opacity = 1; K.vis(decLab, true); }],
        3: [2800, function (p) {
          S = rest(2); var fo = 1 - ez(seg(p, 0, 0.18)); S.inpA = fo; S.recA = fo; S.blobA = fo; S.zA = fo;
          S.plB = ez(seg(p, 0.05, 0.45)); S.ticksA = S.plB; S.view = lerpView(V0, AE_V, ez(seg(p, 0.25, 0.9)));
          S.codesA = p > 0.25 ? 1 : 0; S.spawn = seg(p, 0.25, 0.95); S.live = true;
          if (p > 0.6) panelEls.forEach(function (x) { K.vis(x, true); });
        }, function () { setNums(0); encG.style.opacity = 0; decG.style.opacity = 0; pipeEls.forEach(function (x) { K.vis(x, false); }); }],
        4: [2800, function (p) {
          S = rest(3); S.morph = seg(p, 0, 0.92); S.view = lerpView(AE_V, VAE_V, ez(seg(p, 0.05, 0.9)));
          if (p > 0.55) K.vis(loss, true);
        }, function () { head.inner.innerHTML = 'Same network, trained <b>with</b> the KL term'; }],
        5: [3000, function (p) {
          S = rest(4); S.live = false; S.grey = ez(seg(p, 0, 0.15)); S.smpA = ez(seg(p, 0.05, 0.2));
          S.gridP = []; S.smpFly = [];
          SM.forEach(function (s, k) {
            var t0 = 0.2 + 0.035 * k, f = seg(p, t0, t0 + 0.2);
            if (f > 0 && f < 1) { var Z = planeXY(s.z[0], s.z[1]), e = ez(f); S.smpFly.push([lerp(Z[0], Q0, e), lerp(Z[1], QY, e)]); } else S.smpFly.push(null);
            S.gridP.push(seg(p, t0 + 0.17, t0 + 0.35));
          });
          if (p > 0.8) { T.show(true); T.set({ quality: false, speed: true, diversity: true }); K.vis(met, true); }
        }, function () { panelEls.forEach(function (x) { K.vis(x, false); }); K.vis(loss, false); dec2G.style.opacity = 1; K.vis(dec2Lab, true); T.show(false); K.vis(met, false); }]
      };

      var cur = -1, tw = null;
      return {
        update: function (s) {
          if (s === cur && tw) return;
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          setNums(0);
          var tr = TR[s];
          if (tr && was === s - 1) {
            vis(s - 1); if (tr[2]) tr[2]();
            tw = DL.tween(tr[0], function (p) { tr[1](p); draw(); }, function () { tw = null; vis(s); S = rest(s); setNums(0); draw(); });
          } else { vis(s); S = rest(s); draw(); }
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
