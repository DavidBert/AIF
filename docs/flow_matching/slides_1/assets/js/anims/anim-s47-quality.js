/* anim-s47-quality: supervised fine-tuning (quality-tuning).
 * Left: eight real cat photos supplied by the lecturer as illustrations of the curation criteria
 * (assets/img/sft/good_*.jpg kept, bad_*.jpg rejected; not from the Emu data set).
 * Right: toy analogy with the deck's exact toy maths. "Web" data = FM.mix.blobs3; kept subset = blob class 0.
 * 300 noise points (FM.sampleNoise(300, 'g47')): pre-trained model = exact flow of the whole mixture FM.vel(mix, x, y, t, null);
 * fine-tuned model = exact flow restricted to the subset FM.vel(mix, x, y, t, 0). RK4, 60 steps, t: 0 -> 0.995 (FM.traj).
 * Steps: 0 mixed pre-training photos + pre-trained samples · 1 curation: kept (green) / rejected (red, reason)
 *        · 2 fine-tune on the kept set: same noise, new field · 3 the fact (Emu). */
(function () {
  var K = window.AnimKit, DL = window.DiffLib, FM = window.FM;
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

  /* ---- photos: native sizes, shown at one row height (scale 0.70 .. 1.18) ---- */
  var DIR = 'assets/img/sft/', RH = 140, GAP = 26, PCX = 370;
  var PH = [
    { f: 'good_1.jpg', w: 199, h: 149, good: true, alt: 'cat on a chair next to tulips' },
    { f: 'good_2.jpg', w: 172, h: 137, good: true, alt: 'kitten close-up' },
    { f: 'good_3.jpg', w: 142, h: 178, good: true, alt: 'cat in a beam of light' },
    { f: 'good_4.jpg', w: 126, h: 189, good: true, alt: 'black-and-white cat portrait' },
    { f: 'bad_1.jpg', w: 156, h: 189, good: false, why: 'blurry', alt: 'blurred cat' },
    { f: 'bad_2.jpg', w: 133, h: 200, good: false, why: 'text overlay', alt: 'cat under large advertising text' },
    { f: 'bad_3.jpg', w: 116, h: 119, good: false, why: 'dark, low-res', alt: 'dark low-resolution cat' },
    { f: 'bad_4.jpg', w: 165, h: 123, good: false, why: 'blurry', alt: 'blurry kitten' }
  ];
  PH.forEach(function (p) { p.dw = Math.round(p.w * RH / p.h); });
  function rowXs(idx, gap) {
    var tot = idx.reduce(function (a, i) { return a + PH[i].dw; }, 0) + gap * (idx.length - 1), x = PCX - tot / 2, out = {};
    idx.forEach(function (i) { out[i] = x; x += PH[i].dw + gap; });
    return out;
  }
  // step 0: mixed rows; step >= 1: kept row / rejected row
  var Y0 = [160, 322], Y1 = [160, 382];
  var MIX = [rowXs([0, 5, 2, 7], GAP), rowXs([4, 1, 6, 3], GAP)];
  var SORT = [rowXs([0, 1, 2, 3], GAP), rowXs([4, 5, 6, 7], 34)];
  function place(i, s) {
    if (s === 0) { var r = [0, 5, 2, 7].indexOf(i) >= 0 ? 0 : 1; return [MIX[r][i], Y0[r]]; }
    var r1 = PH[i].good ? 0 : 1; return [SORT[r1][i], Y1[r1]];
  }

  /* ---- toy plot ---- */
  var PS = 400, PX = 850, PY = 160, RG = [-2.3, 2.3, -2.05, 2.55], SUB = 0;

  K.register('s47-quality', {
    steps: 4,
    size: [W, H],
    captions: [
      'Pre-training uses every image, good or bad',
      'Fine-tuning data: keep only sharp, well-composed, well-lit images',
      'Fine-tune on the kept set: the same noise lands on it',
      'Same loss, new data: the default look improves, knowledge stays'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg, mix = FM.mix.blobs3;
      var tr = tracker(R, svg, 1);
      K.vis(tr.scale[2], false);

      /* photos */
      var hdAll = K.label(R, PCX, 128, '<span class="c-data an-b" style="font-size:26px">pre-training data: all of it is used</span>', '', 'c');
      var hdKeep = K.label(R, PCX, 128, '<span class="an-b" style="font-size:26px;color:var(--pos)">✓ kept: ≈ 2,000 like these</span>', '', 'c');
      var hdRej = K.label(R, PCX, 352, '<span class="an-b" style="font-size:26px;color:var(--neg)">✗ rejected for fine-tuning</span>', '', 'c');
      [hdAll, hdKeep, hdRej].forEach(function (e) { e.style.transition = 'opacity .6s'; });
      var fr = PH.map(function (p, i) {
        var d = K.box(R, 0, 0, p.dw, RH, '');
        d.style.cssText += ';box-sizing:border-box;border:3px solid var(--c-data);border-radius:8px;overflow:hidden;background:var(--surface);' +
          'transition:left 1s ease-in-out, top 1s ease-in-out, border-color .6s, opacity .6s';
        var im = K.h('img', { src: DIR + p.f, alt: p.alt }, d);
        im.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;transition:opacity .6s';
        d.img = im;
        if (!p.good) {
          var xy = place(i, 1);
          d.why = K.label(R, xy[0] + p.dw / 2, xy[1] + RH + 10, '<span style="font-size:23px;color:var(--neg)">' + p.why + '</span>', '', 't');
          d.why.style.transition = 'opacity .6s';
        }
        return d;
      });

      /* toy plot */
      var ttl = K.label(R, PX + PS / 2, 128, '<span class="an-muted an-b" style="font-size:26px">what the model generates</span>', '', 'c');
      var box = K.box(R, PX, PY, PS, PS, '');
      var P = DL.plot(box, 0, 0, PS, PS, RG);
      var data = FM.sampleData(mix, 600, 'g47d');
      var noise = FM.sampleNoise(300, 'g47');
      var PA = noise.map(function (p) { return FM.traj(mix, p, 60, null); });
      var PB = noise.map(function (p) { return FM.traj(mix, p, 60, SUB); });
      K.label(box, 14, 22, '<span class="tag-ill">toy analogy</span>', '', 'l');
      var mode = K.label(box, PS - 16, 26, '', 'an-b', 'r');
      var m = mix.m[SUB], cx = P.X(m[0]), cy = P.Y(m[1]), rr = 0.86 / (RG[1] - RG[0]) * PS;
      var keepLab = K.label(box, cx, cy + rr + 20, '<span class="an-b" style="font-size:22px;color:var(--pos);background:var(--surface);padding:0 6px;border-radius:6px">kept set</span>', '', 'c');
      keepLab.style.transition = 'opacity .6s';
      var dot = function (v) { return '<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:var(' + v + ');vertical-align:middle"></span> '; };
      K.label(R, PX + PS + 20, PY + 40, dot('--c-data') + '<span style="font-size:22px">samples</span>', '', 'l');
      K.label(R, PX + PS + 20, PY + 76, dot('--muted') + '<span class="an-muted" style="font-size:22px">web data</span>', '', 'l');

      /* arrow: fine-tune on the kept set */
      var ax0 = SORT[0][3] + PH[3].dw + 14, ay0 = Y1[0] + RH / 2;
      var arr = K.path(svg, K.hcurve(ax0, ay0, PX - 14, PY + cy, 0.6), { color: '--c-mod', width: 3, arrow: true, arrowSize: 14 });
      arr.style.transition = 'stroke-dashoffset 1s ease, opacity .4s';
      var arrLab = K.label(R, (ax0 + PX) / 2 + 6, ay0 - 26, '<span class="c-mod an-b" style="font-size:24px">fine-tune</span>', '', 'c');
      arrLab.style.transition = 'opacity .6s';

      var fact = K.box(R, 100, 590, W - 200, 40, '');
      fact.style.cssText += ';text-align:center;font-size:27px;color:var(--fg);transition:opacity .6s';
      fact.innerHTML = '<b>Emu</b>, 2,000 images: preferred to the pre-trained model 82.9 % of the time';
      mode.style.transition = 'opacity .6s';

      var S = { hl: 0, u: 1, which: 'A' }, cur = -1, anim = null;
      var REST = [{ hl: 0, u: 1, which: 'A' }, { hl: 1, u: 1, which: 'A' }, { hl: 1, u: 1, which: 'B' }, { hl: 1, u: 1, which: 'B' }];
      function hex(c) { c = c.trim().replace('#', ''); if (c.length === 3) c = c.split('').map(function (h) { return h + h; }).join(''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
      function lerpC(a, b, u) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * u); }).join(',') + ')'; }
      function draw() {
        var g = P.g, mu = DL.css('--muted'), cd = DL.css('--c-data');
        P.clear();
        g.save(); g.strokeStyle = DL.css('--line'); g.lineWidth = 1.5; g.beginPath();
        if (g.roundRect) g.roundRect(0.75, 0.75, PS - 1.5, PS - 1.5, 14); else g.rect(0.75, 0.75, PS - 1.5, PS - 1.5);
        g.stroke(); g.restore();
        P.dots(data.filter(function (p) { return p[2] !== SUB; }), mu, 2.4, 0.3);
        var sd = data.filter(function (p) { return p[2] === SUB; });
        P.dots(sd, mu, 2.4, 0.3 * (1 - S.hl));
        if (S.hl > 0) {
          P.dots(sd, cd, 2.6, 0.6 * S.hl);
          g.save(); g.globalAlpha = S.hl; g.strokeStyle = DL.css('--pos'); g.lineWidth = 2.5; g.setLineDash([9, 7]);
          g.beginPath(); g.arc(cx, cy, rr, 0, 6.2832); g.stroke(); g.restore();
        }
        var cn = hex(DL.css('--c-noise')), ct = hex(DL.css('--c-xt')), cdd = hex(cd), u = S.u;
        var col = u < 0.5 ? lerpC(cn, ct, u * 2) : lerpC(ct, cdd, (u - 0.5) * 2);
        var paths = S.which === 'A' ? PA : PB, sf = DL.css('--surface');
        g.fillStyle = col; g.strokeStyle = sf; g.lineWidth = 1.2; g.globalAlpha = 0.95;
        paths.forEach(function (path) { var q = FM.at(path, u); g.beginPath(); g.arc(P.X(q[0]), P.Y(q[1]), 4, 0, 6.2832); g.fill(); g.stroke(); });
        g.globalAlpha = 1;
        mode.inner.innerHTML = '<span class="c-mod" style="font-size:26px">' + (S.which === 'A' ? 'pre-trained' : 'fine-tuned') + '</span>';
        keepLab.style.opacity = S.hl;
      }
      DL.onTheme(draw);
      function copy(o) { return { hl: o.hl, u: o.u, which: o.which }; }
      function photos(s) {
        K.vis(hdAll, s === 0); K.vis(hdKeep, s >= 1); K.vis(hdRej, s >= 1);
        fr.forEach(function (d, i) {
          var p = PH[i], xy = place(i, s);
          K.pos(d, xy[0], xy[1]);
          d.style.borderColor = s === 0 ? 'var(--c-data)' : (p.good ? 'var(--pos)' : 'var(--neg)');
          d.img.style.opacity = (s >= 1 && !p.good) ? 0.55 : 1;
          if (d.why) K.vis(d.why, s >= 1);
        });
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var fwd = s === cur + 1; cur = s;
          photos(s);
          K.vis(fact, s >= 3); K.vis(tr.scale[1], s >= 1);
          K.draw(arr, s >= 2); K.vis(arrLab, s >= 2);
          if (fwd && s === 1) {
            anim = DL.tween(900, function (p) { S = copy(REST[1]); S.hl = DL.ease(p); draw(); });
          } else if (fwd && s === 2) {
            anim = DL.tween(2600, function (p) {
              S = copy(REST[1]);
              if (p < 0.35) { S.which = 'A'; S.u = 1 - DL.ease(p / 0.35); }
              else if (p < 0.42) { S.which = 'B'; S.u = 0; }
              else { S.which = 'B'; S.u = DL.ease((p - 0.42) / 0.58); }
              draw();
            });
          } else { S = copy(REST[s]); draw(); }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
