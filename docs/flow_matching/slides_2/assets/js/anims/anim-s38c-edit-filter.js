/* anim-s38c-edit-filter: a judge keeps only the good generated pairs.
 * Six candidate pairs, all OUR runs on the beagle photo (FLUX.1 [dev] / FlowEdit official code; FLUX-MANIFEST.json):
 *   keep: FlowEdit cat, FlowEdit scarf, inversion edit t0 = 0.10 (cat);
 *   reject: plain blend inpainting (pasted patch), RePaint j10 r3 (over-saturated cat), img2img from t0 = 0 (s = 1:
 *   a new watercolour puppy, not the same dog).
 * The instructions are ours, written from the target prompts. The verdicts are drawn by us, playing the judge
 * (no VLM was run): illustrative. Bars: published counts, exact proportions:
 *   InstructPix2Pix (arXiv:2211.09800, repo README): 451,990 (random sample) vs 313,010 (CLIP-filtered) released;
 *   OmniEdit (arXiv:2411.07199, App. Table 4): 5.2M before -> 1.22M kept (GPT-4o o-score >= 9).
 * Steps: 0 six candidates · 1 keep (3 green stamps) · 2 reject (3 red stamps) · 3 InstructPix2Pix bar · 4 OmniEdit bar. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 700;
  var F = 'assets/media/flux/';
  var S = 140, CW = 410, GX = 200, PX = 40, AG = 50;
  var ROWS = [42, 274];
  var JX = 22, JW = 140, JY = 192, JH = 92;
  var PAIRS = [
    { out: 'E6_cat_flowedit.jpg', ins: 'turn the dog into a ginger cat', ok: true, why: 'same scene, a cat' },
    { out: 'E3a_cat_blend_seed0.jpg', ins: 'turn the dog into a ginger cat', ok: false, why: 'pasted patch' },
    { out: 'E6_scarf_flowedit.jpg', ins: 'give the dog a red scarf', ok: true, why: 'same dog, red scarf' },
    { out: 'E3b_cat_repaint_j10_r3_seed1.jpg', ins: 'turn the dog into a ginger cat', ok: false, why: 'colours burnt' },
    { out: 'E5_cat_t0.1_inversion.jpg', ins: 'turn the dog into a ginger cat', ok: true, why: 'same pose, a cat' },
    { out: 'E2b_beagle_s1_out.jpg', ins: 'make it a watercolour painting', ok: false, why: 'not the same dog' }
  ];
  var BARS = [
    { name: 'InstructPix2Pix', how: 'CLIP filters', kept: 313010, all: 451990, k: '313,010', a: '451,990' },
    { name: 'OmniEdit', how: 'GPT-4o scores', kept: 1.22, all: 5.2, k: '1.22M', a: '5.2M' }
  ];
  var BX = 520, BWD = 640, BY = [520, 590], BH = 38;

  K.register('s38c-edit-filter', {
    steps: 5,
    size: [W, H],
    captions: [
      'Six generated pairs from our runs: which ones would you keep?',
      '<span class="an-pos">Keep</span>: follows the instruction, same scene',
      '<span class="an-neg">Reject</span>: each for a reason you can see',
      'InstructPix2Pix: CLIP filters keep 313,010 of 451,990',
      'Most generated pairs are thrown away'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frame(x, y, col, dashed) {
        var d = K.box(R, x, y, S, S, '');
        d.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(' + col + ')'; d.style.borderRadius = '12px';
        d.style.overflow = 'hidden'; d.style.background = '#000';
        return d;
      }
      function img(parent, src, alt) { var i = K.h('img', { src: src, alt: alt || '' }, parent); i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; return i; }
      function lab(x, y, html, size, anchor) { var l = K.label(R, x, y, html, '', anchor || 'c'); l.inner.style.fontSize = (size || 22) + 'px'; l.inner.style.lineHeight = '1.2'; return l; }

      // judge
      var judge = K.box(R, JX, JY, JW, JH, 'an-cell');
      judge.style.cssText += ';border:3px dashed var(--c-mod);border-radius:14px;background:' + K.tint('--c-mod', 12) + ';color:var(--c-mod);font-family:var(--font-body);font-weight:700;font-size:26px;line-height:1.15;flex-direction:column;text-align:center';
      judge.innerHTML = 'VLM<span style="font-size:22px;font-weight:400">judge</span>';
      lab(JX + JW / 2, JY + JH + 26, '<span class="tag-ill">illustrative</span>', 16);

      var cells = PAIRS.map(function (p, i) {
        var col = i % 3, row = Math.floor(i / 3), x0 = GX + col * CW + PX, y0 = ROWS[row];
        var c = { p: p };
        c.ins = lab(x0 + S + AG / 2, y0 - 22, '<span class="c-cond">“' + p.ins + '”</span>', 20);
        c.a = frame(x0, y0, '--c-data'); img(c.a, F + 'inputs_beagle.jpg', 'The beagle photo');
        c.b = frame(x0 + S + AG, y0, '--c-data', true); img(c.b, F + p.out, 'Candidate result');
        c.arr = K.path(svg, K.line(x0 + S + 6, y0 + S / 2, x0 + S + AG - 8, y0 + S / 2), { color: '--fg', width: 3, arrow: true, arrowSize: 14 });
        var sx = x0 + 2 * S + AG - 4, sy = y0 + 4;
        c.stamp = K.box(R, sx - 26, sy - 26, 52, 52, 'an-cell');
        c.stamp.style.cssText += ';border-radius:50%;background:var(' + (p.ok ? '--pos' : '--neg') + ');color:#fff;font-family:var(--font-body);font-weight:700;font-size:32px;z-index:5;box-shadow:0 0 0 4px var(--surface)';
        c.stamp.textContent = p.ok ? '✓' : '✗';
        c.why = lab(x0 + S + AG / 2, y0 + S + 24, '<b class="' + (p.ok ? 'an-pos' : 'an-neg') + '">' + p.why + '</b>', 22);
        c.sx = sx; c.sy = sy;
        return c;
      });
      lab(GX + 1.5 * CW, ROWS[1] + S + 62, '<div class="media-cap" style="margin:0">sources: photo Evin Ng / Pexels · results: our runs · FLUX.1 [dev]</div>', 17);
      var dl = st.layer();
      var dots = cells.map(function (c) { return K.s('circle', { r: 9, style: 'fill:var(--c-mod);stroke:var(--surface);stroke-width:2.5;transition:none;opacity:0' }, dl); });
      function dotAt(k, p) {
        var c = cells[k], x1 = JX + JW + 4, y1 = JY + JH / 2, cx = (x1 + c.sx) / 2, cy = c.sy - 60, u = 1 - p;
        dots[k].setAttribute('cx', u * u * x1 + 2 * u * p * cx + p * p * c.sx);
        dots[k].setAttribute('cy', u * u * y1 + 2 * u * p * cy + p * p * c.sy);
      }

      // bars
      var bars = BARS.map(function (b, i) {
        var y = BY[i], o = {};
        o.l = lab(BX - 18, y + BH / 2, '<div style="text-align:right"><b>' + b.name + '</b><br><span class="an-muted" style="font-size:20px">' + b.how + '</span></div>', 23, 'r');
        o.all = K.box(R, BX, y, BWD, BH, '');
        o.all.style.cssText += ';border:2px dashed var(--muted);border-radius:8px';
        o.keep = K.box(R, BX, y, BWD, BH, '');
        o.keep.style.cssText += ';border:3px solid var(--pos);border-radius:8px;transition:opacity .55s;background:' + K.tint('--pos', 30);
        o.f = b.kept / b.all;
        o.r = lab(BX + BWD + 16, y + BH / 2, '<b>' + b.k + '</b> <span class="an-muted">of ' + b.a + '</span>', 22, 'l');
        return o;
      });

      var anim = null, cur = -1;
      function stampOn(c, on) { K.vis(c.stamp, on); c.stamp.style.transform = on ? 'scale(1)' : 'scale(.3)'; K.vis(c.why, on); }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          dots.forEach(function (d) { d.style.opacity = 0; });
          cells.forEach(function (c) {
            var on = c.p.ok ? s >= 1 : s >= 2;
            stampOn(c, on);
            var dim = !c.p.ok && s >= 2;
            [c.a, c.b, c.ins].forEach(function (e) { e.style.opacity = dim ? 0.35 : ''; });
            c.arr.style.opacity = dim ? 0.3 : '';
          });
          bars.forEach(function (o, i) {
            var on = s >= 3 + i;
            [o.l, o.all, o.keep, o.r].forEach(function (e) { K.vis(e, on); });
            K.pos(o.keep, null, null, BWD * (on ? o.f : 1));
          });
          var grp = (s === 1 && from === 0) ? true : (s === 2 && from === 1) ? false : null;
          if (grp !== null) {
            var idx = []; cells.forEach(function (c, k) { if (c.p.ok === grp) { idx.push(k); stampOn(c, false); } });
            if (!grp) idx.forEach(function (k) { var c = cells[k]; [c.a, c.b, c.ins].forEach(function (e) { e.style.opacity = ''; }); c.arr.style.opacity = ''; });
            anim = DL.tween(1700, function (p) {
              idx.forEach(function (k, j) {
                var q = K.clamp((p - 0.1 - 0.12 * j) / 0.45, 0, 1);
                dots[k].style.opacity = q > 0 && q < 1 ? 1 : 0; dotAt(k, DL.ease(q));
                if (q >= 1 && cells[k].stamp.classList.contains('an-off')) {
                  stampOn(cells[k], true);
                  if (!grp) { var c = cells[k]; [c.a, c.b, c.ins].forEach(function (e) { e.style.opacity = 0.35; }); c.arr.style.opacity = 0.3; }
                }
              });
            });
          } else if (s >= 3 && from === s - 1) {
            var o = bars[s - 3];
            K.pos(o.keep, null, null, BWD);
            anim = DL.tween(1500, function (p) { K.pos(o.keep, null, null, BWD * (1 - (1 - o.f) * DL.ease(K.clamp((p - 0.35) / 0.65, 0, 1)))); });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
