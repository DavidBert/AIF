/* anim-s48-reward: alignment as "bend the paths toward what people prefer".
 * Real material: SiT-XL/2 (run 2026-11-21, lab/branch_fm.py), class 281 "tabby cat", noise seed 0, 32 Euler steps.
 * Image A = the deterministic sample; image B = same noise, re-noised at t = 13/32 (stochastic step), then deterministic.
 * Judge = CLIP ViT-B/32 similarity to "a photo of a tabby cat" (real scores, see LAB.md).
 * The curves are schematic Bezier paths between real images; the bending (step 3) is illustrative.
 * Steps: 0 one noise, one path, image A · 1 burst of randomness at t = 0.4, branch to B · 2 a judge compares
 *        (frames green/red, CLIP scores) · 3 a green copy of path 1 bends to the winner · 4 who the judge is in practice. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 680;

  /* ---- shared tracker (identical code in s46 / s47 / s48) ---- */
  var TR = { names: ['Pre-train', 'Fine-tune', 'Align'],
    scales: ['≈ 1 billion image–text pairs', '≈ 2,000 hand-picked images', '≈ 800 K human choices'],
    cw: 236, ch: 54, gap: 340, y: 6 };
  function tracker(R, svg, cur) {
    var o = { scale: [] };
    TR.names.forEach(function (n, i) {
      var cx = W / 2 + (i - 1) * TR.gap, on = i === cur;
      var b = K.box(R, cx - TR.cw / 2, TR.y, TR.cw, TR.ch, '');
      b.style.cssText += ';display:flex;align-items:center;justify-content:center;gap:10px;border-radius:27px;font-size:28px;' +
        (on ? 'border:3px solid var(--fg);background:' + K.tint('--accent', 20) + ';color:var(--fg);font-weight:700'
            : 'border:2px solid var(--line);color:var(--muted)');
      b.innerHTML = '<span style="font-weight:700">' + (i + 1) + '</span><span>' + n + '</span>';
      var s = K.label(R, cx, TR.y + TR.ch + 12, '<span style="font-size:22px">' + TR.scales[i] + '</span>', 'an-muted', 't');
      s.style.transition = 'opacity .6s';
      o.scale.push(s);
      if (i < 2) {
        var p = K.path(svg, K.line(cx + TR.cw / 2 + 12, TR.y + TR.ch / 2, cx + TR.gap - TR.cw / 2 - 12, TR.y + TR.ch / 2),
          { color: '--muted', width: 2, arrow: true, arrowSize: 12 });
        p.style.opacity = 0.6; p._op = 0.6;
      }
    });
    return o;
  }

  /* ---- real material (lab/branch_fm.py, LAB.md "Branching run for slide 48") ---- */
  var DIR = 'assets/img/run4/';
  var IMG = { noise: 'branch_noise.jpg', A: 'branch_A_w2.5.jpg', B: 'branch_B_w2.5_r0.8_s1.jpg' };
  var SCORE = { A: '29.1', B: '30.3' };
  var VERD = { A: 'tangled front legs', B: 'clean paws' };

  /* ---- geometry ---- */
  var S = 204;
  var NX = 70, NY = 164;                     // noise image
  var IX = 790, AY = 116, BY = 390;          // A (top) and B (bottom)
  var P0 = [NX + S + 8, NY + S / 2], PA = [IX - 8, AY + S / 2], PB = [IX - 8, BY + S / 2];
  function cub(p0, c1, c2, p3) { return [p0, c1, c2, p3]; }
  var C1 = cub(P0, [P0[0] + 200, P0[1]], [PA[0] - 190, PA[1]], PA);        // path 1: noise -> A
  var C3 = cub(P0, [P0[0] + 200, P0[1]], [PB[0] - 190, PB[1]], PB);        // bent path: noise -> B
  function bez(c, u) {
    var a = 1 - u;
    return [0, 1].map(function (k) { return a * a * a * c[0][k] + 3 * a * a * u * c[1][k] + 3 * a * u * u * c[2][k] + u * u * u * c[3][k]; });
  }
  function dbez(c, u) {
    var a = 1 - u;
    return [0, 1].map(function (k) { return 3 * a * a * (c[1][k] - c[0][k]) + 6 * a * u * (c[2][k] - c[1][k]) + 3 * u * u * (c[3][k] - c[2][k]); });
  }
  function dstr(c) { return 'M' + c[0] + ' C' + c[1] + ' ' + c[2] + ' ' + c[3]; }
  function mix(a, b, u) { return a.map(function (p, i) { return [p[0] + (b[i][0] - p[0]) * u, p[1] + (b[i][1] - p[1]) * u]; }); }
  var UB = 0.4, PBr = bez(C1, UB), TB = dbez(C1, UB), tl = Math.hypot(TB[0], TB[1]);
  var C2 = cub(PBr, [PBr[0] + TB[0] / tl * 120, PBr[1] + TB[1] / tl * 120], [PB[0] - 150, PB[1]], PB);   // branch -> B

  K.register('s48-reward', {
    steps: 5,
    size: [W, H],
    captions: [
      'One noise, one path, one image',
      'Same noise: add randomness at t = 0.4, get a second image',
      'A judge compares the two renders',
      'Training pulls the model’s paths toward the winner',
      'In practice the judge is a model trained or prompted to score'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var tr = tracker(R, svg, 2);

      function img(src, x, y, col, alt) {
        var im = K.h('img', { class: 'an-abs', src: DIR + src, alt: alt }, R);
        K.pos(im, x, y, S, S);
        im.style.cssText += ';border:5px solid var(' + col + ');border-radius:12px;box-sizing:border-box;transition:border-color .6s, box-shadow .6s, opacity .6s';
        return im;
      }
      var imN = img(IMG.noise, NX, NY, '--c-noise', 'pure noise x0 decoded by the VAE');
      var imA = img(IMG.A, IX, AY, '--c-data', 'SiT-XL/2 sample A');
      var imB = img(IMG.B, IX, BY, '--c-data', 'SiT-XL/2 sample B, same noise');
      K.label(R, NX + S / 2, NY - 10, '<span class="c-noise an-b" style="font-size:26px">noise</span>', '', 'b');
      K.label(R, NX + S / 2, NY + S + 12, '<span class="an-tiny an-muted an-mono" style="line-height:1.35;text-align:center;display:block">run 2026-11-21 · SiT-XL/2<br>same noise, branch at t = 0.4</span>', '', 't');
      var lA = K.label(R, IX - 14, AY + 22, '<span class="an-b" style="font-size:30px">A</span>', '', 'r');
      var lB = K.label(R, IX - 14, BY + 22, '<span class="an-b" style="font-size:30px">B</span>', '', 'r');

      // paths
      var p1 = K.path(svg, dstr(C1), { color: '--c-xt', width: 8, arrow: true, arrowSize: 22 });
      p1.style.transitionDuration = '1.2s';
      var p2 = K.path(svg, dstr(C2), { color: '--q', width: 7, arrow: true, arrowSize: 20 });
      var g3 = K.s('g', null, svg);
      var p3 = K.path(g3, dstr(C1), { color: '--pos', width: 8, arrow: true, arrowSize: 22 });
      p3.style.transition = 'opacity .4s';
      var burst = [];
      for (var i = 0; i < 10; i++) {
        var a = i / 10 * Math.PI * 2 + 0.3, r = i % 2 ? 26 : 34;
        var c = K.s('circle', { cx: PBr[0], cy: PBr[1], r: i % 2 ? 4 : 5.5, style: 'fill:var(--q);stroke:none' }, svg);
        c._to = [PBr[0] + Math.cos(a) * r, PBr[1] + Math.sin(a) * r];
        burst.push(c);
      }
      var bLab = K.label(R, PBr[0] - 4, PBr[1] - 46, '<span class="qc an-b" style="font-size:26px">add randomness</span>', '', 'b');
      var tLab = K.label(R, PBr[0] - 30, PBr[1] + 44, '<span class="an-muted" style="font-size:22px">t = 0.4</span>', '', 't');
      var p1Lab = K.label(R, (P0[0] + PA[0]) / 2 + 40, PA[1] - 40, '<span class="c-xt an-b" style="font-size:24px">the model’s path</span>', '', 'b');
      var illT = K.label(R, IX - 14, BY + S - 14, '<span class="tag-ill">illustrative</span>', '', 'r');

      // judge
      var JX = 1150, JY = 270, JW = 240, JH = 108;
      var judge = K.box(R, JX, JY, JW, JH, '');
      judge.style.cssText += ';display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:14px;background:var(--fg);color:var(--surface);text-align:center;line-height:1.15';
      judge.innerHTML = '<span class="an-b" style="font-size:30px">a judge</span><span style="font-size:21px;opacity:.85;margin-top:4px">compares the two</span>';
      var jA = K.path(svg, K.line(IX + S + 6, AY + S / 2, JX - 6, JY + 30), { color: '--muted', width: 2.5, dashed: '7 7' });
      var jB = K.path(svg, K.line(IX + S + 6, BY + S / 2, JX - 6, JY + JH - 30), { color: '--muted', width: 2.5, dashed: '7 7' });
      var jNote = K.label(R, JX + JW / 2, JY + JH + 12, '<span class="an-muted" style="font-size:20px;line-height:1.25;display:block;text-align:center">score = CLIP score,<br>a simple stand-in for<br>a preference model</span>', '', 't');
      var vA = K.label(R, IX + S + 18, AY + 4, '<span style="font-size:26px;color:var(--neg)" class="an-b">✗ A: ' + VERD.A + '</span>' +
        '<br><span class="an-muted" style="font-size:20px">score ' + SCORE.A + '</span>', '', 'tl');
      var vB = K.label(R, IX + S + 18, BY + S - 4, '<span style="font-size:26px;color:var(--pos)" class="an-b">✓ B wins: ' + VERD.B + '</span>' +
        '<br><span class="an-muted" style="font-size:20px">score ' + SCORE.B + '</span>', '', 'bl');

      // step 4: who is the judge in practice
      var CX = 30, CY = 458;
      var chips = [
        '<b>Reward model</b> from human choices · HPS v2: ≈ 800 K',
        '<b>Vision-language model</b> + a rubric of questions',
        '<b>RL for flow models</b> · Flow-GRPO: GenEval 63 % → 95 %'
      ].map(function (t, i) {
        var b = K.box(R, CX, CY + i * 43, null, 38, '');
        b.style.cssText += ';display:flex;align-items:center;padding:0 16px;border:2px solid var(--line);border-radius:19px;background:var(--surface-2);font-size:22px;color:var(--fg);white-space:nowrap;transition:opacity .5s';
        b.style.transitionDelay = (0.15 * i) + 's';
        b.innerHTML = '<span>' + t + '</span>'; return b;
      });
      var llm = K.label(R, CX + 16, CY + 3 * 43 + 16, '<span class="an-muted" style="font-size:21px">language models: pre-training · SFT · RLHF</span>', '', 'l');
      llm.style.transition = 'opacity .5s'; llm.style.transitionDelay = '.45s';

      var fades = [bLab, tLab, judge, jNote, vA, vB, illT, p1Lab];
      fades.forEach(function (e) { e.style.transition = 'opacity .6s'; });

      var twB = null, twP = null, cur = -1;
      function setBurst(u) {
        burst.forEach(function (c) {
          c.setAttribute('cx', PBr[0] + (c._to[0] - PBr[0]) * u);
          c.setAttribute('cy', PBr[1] + (c._to[1] - PBr[1]) * u);
        });
      }
      function setBend(u) { p3.setAttribute('d', dstr(mix(C1, C3, DL.ease(u)))); }

      return {
        update: function (s) {
          var prev = cur; cur = s;
          if (twB) twB.stop(); if (twP) twP.stop();
          K.draw(p1, true);
          p1.style.opacity = s >= 3 ? 0.22 : 1;
          K.vis(p1Lab, s === 0);
          // step 1: burst + branch
          var br = s >= 1;
          burst.forEach(function (c) { c.style.opacity = br ? (s >= 3 ? 0.35 : 1) : 0; });
          if (br && prev === 0) { setBurst(0); twB = DL.tween(700, function (u) { setBurst(DL.ease(u)); }); }
          else setBurst(br ? 1 : 0);
          K.vis(bLab, s >= 1 && s <= 2); K.vis(tLab, s >= 1 && s <= 2);
          K.draw(p2, br);
          p2.style.transitionDelay = br && prev === 0 ? '.45s' : '0s';
          p2.style.transitionDuration = br ? '1.1s' : '.3s';
          if (br) p2.style.opacity = s >= 3 ? 0.35 : 1;
          K.vis(imB, br); K.vis(lB, br);
          imB.style.transitionDelay = br && prev === 0 ? '1.2s' : '0s';
          // step 2: judge
          var j = s >= 2;
          K.vis(judge, j); K.draw(jA, j); K.draw(jB, j); K.vis(jNote, j); K.vis(vA, j); K.vis(vB, j);
          imA.style.borderColor = j ? 'var(--neg)' : 'var(--c-data)';
          imB.style.borderColor = j ? 'var(--pos)' : 'var(--c-data)';
          imB.style.boxShadow = j ? '0 0 0 5px ' + K.tint('--pos', 35) : 'none';
          // step 3: bend
          var bend = s >= 3;
          p3.style.opacity = bend ? 1 : 0;
          p3.style.strokeDashoffset = '0';
          K.vis(illT, bend);
          if (bend && prev === 2) { setBend(0); twP = DL.tween(1600, setBend); }
          else setBend(bend ? 1 : 0);
          // step 4: chips
          chips.forEach(function (c) { K.vis(c, s >= 4); });
          K.vis(llm, s >= 4);
        }
      };
    }
  });
})();
