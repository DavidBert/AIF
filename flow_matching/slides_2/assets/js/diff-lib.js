/* diff-lib.js: exact maths shared by the diffusion animations (load after anim-core.js).
 *  - schedules: DDPM linear (beta 1e-4 → 0.02, T = 1000) and cosine (Nichol & Dhariwal 2021)
 *  - the cat image (CAT128, CC0) as numbers in [-1, 1], noised exactly in the browser
 *  - 2D / 1D toy data = Gaussian mixtures, for which E[x0 | x_t] is known in closed form, so every
 *    arrow, trajectory and denoised point on the toy slides is exact (no network, nothing illustrative).
 * Path convention everywhere: x_t = a(t)·x0 + b(t)·eps.  DDPM: a = sqrt(abar_t), b = sqrt(1 - abar_t).
 * Flow matching (rectified flow, SD3 convention): a = 1 - t, b = t, t = 1 is pure noise; v = eps - x0. */
(function () {
  'use strict';
  var K = window.AnimKit;
  var DL = (window.DiffLib = {});

  /* ---------- schedules ---------- */
  DL.T = 1000;
  DL.abarLinear = (function () {
    var ab = [], p = 1;
    for (var i = 0; i < 1000; i++) { var beta = 1e-4 + (0.02 - 1e-4) * i / 999; p *= (1 - beta); ab.push(p); }
    return ab; // ab[t-1] for t = 1..1000
  })();
  DL.abarCosine = (function () {
    var s = 0.008, f = function (t) { var c = Math.cos(((t / 1000) + s) / (1 + s) * Math.PI / 2); return c * c; };
    var ab = [], f0 = f(0), prev = 1;
    for (var t = 1; t <= 1000; t++) {
      var a = f(t) / f0, beta = Math.min(1 - a / prev, 0.999); // beta clipped at 0.999 as in the paper
      var cur = prev * (1 - beta); ab.push(cur); prev = cur;
    }
    return ab;
  })();
  DL.ab = function (t, kind) { if (t <= 0) return 1; var arr = kind === 'cos' ? DL.abarCosine : DL.abarLinear; return arr[Math.min(1000, t) - 1]; };

  /* ---------- random numbers ---------- */
  DL.gauss = function (seed) {
    var r = K.rng(seed), spare = null;
    return function () {
      if (spare !== null) { var s = spare; spare = null; return s; }
      var u = Math.max(1e-9, r()), v = r(), m = Math.sqrt(-2 * Math.log(u));
      spare = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v);
    };
  };
  DL.noise = function (n, seed) { var g = DL.gauss(seed), a = new Float32Array(n); for (var i = 0; i < n; i++) a[i] = g(); return a; };

  /* ---------- theme-aware colours ---------- */
  DL.css = function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#888'; };
  var themeCbs = [];
  DL.onTheme = function (fn) { themeCbs.push(fn); };
  if (window.MutationObserver) {
    new MutationObserver(function () { themeCbs.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  /* ---------- images as numbers ---------- */
  var imgCache = {};
  DL.loadPixels = function (src, cb) {
    if (imgCache[src] && imgCache[src].data) { cb(imgCache[src].data); return; }
    if (imgCache[src]) { imgCache[src].cbs.push(cb); return; }
    var ent = imgCache[src] = { cbs: [cb], data: null };
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      var g = c.getContext('2d'); g.drawImage(im, 0, 0);
      var d = g.getImageData(0, 0, im.width, im.height).data, n = im.width * im.height, f = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) { f[3 * i] = d[4 * i] / 127.5 - 1; f[3 * i + 1] = d[4 * i + 1] / 127.5 - 1; f[3 * i + 2] = d[4 * i + 2] / 127.5 - 1; }
      ent.data = { w: im.width, h: im.height, px: f };
      ent.cbs.forEach(function (c2) { c2(ent.data); });
    };
    im.src = src;
  };
  DL.cat = function (cb) { DL.loadPixels(window.CAT128, cb); };
  /** canvas showing  a·x0 + b·eps (+ c·extra)  — exact pixel arithmetic, clipped to [-1, 1] for display */
  DL.canvas = function (parent, x, y, size, cls) {
    var c = K.h('canvas', { class: 'an-abs ' + (cls || '') }, parent);
    c.width = 128; c.height = 128; c.style.width = size + 'px'; c.style.height = size + 'px';
    c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.borderRadius = '8px';
    c.style.imageRendering = 'auto';
    return c;
  };
  DL.paint = function (cv, img, terms) {
    // terms: [[coef, Float32Array(3n)], ...]
    var g = cv.getContext('2d'), id = g.createImageData(img.w, img.h), d = id.data, n = img.w * img.h;
    for (var i = 0; i < n; i++) {
      for (var ch = 0; ch < 3; ch++) {
        var v = 0, j = 3 * i + ch;
        for (var k = 0; k < terms.length; k++) v += terms[k][0] * terms[k][1][j];
        d[4 * i + ch] = Math.max(0, Math.min(255, Math.round((v + 1) * 127.5)));
      }
      d[4 * i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
  };
  /** show a signed quantity (noise, velocity): 0 → mid grey, scaled */
  DL.paintSigned = function (cv, img, arr, scale) {
    DL.paint(cv, img, [[scale || 0.5, arr]]);
  };

  /* ---------- Gaussian-mixture toys ---------- */
  /** mixture: {m: [[x,y],...], s2: variance per component, w: weights, cls: class id per component} */
  DL.catToy = (function () {
    var pts = [], cls = [];
    function seg(x1, y1, x2, y2, n, c) { for (var i = 0; i < n; i++) { var u = (i + 0.5) / n; pts.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]); cls.push(c); } }
    // face: arc from the left ear base to the right ear base, around the chin
    var R = 1.05, cx = 0, cy = -0.15;
    for (var i = 0; i < 30; i++) {
      var a0 = Math.PI * (0.80), a1 = Math.PI * (2.20), a = a0 + (a1 - a0) * (i + 0.5) / 30; // from upper-left round the bottom to upper-right
      pts.push([cx + R * Math.cos(a), cy + R * Math.sin(-a) * -1]); cls.push(0);
    }
    // ears (y up)
    var lx = cx + R * Math.cos(Math.PI * 0.80), ly = cy + R * Math.sin(Math.PI * 0.80);
    var rx = cx + R * Math.cos(Math.PI * 0.20), ry = cy + R * Math.sin(Math.PI * 0.20);
    seg(lx, ly, -0.85, 1.45, 5, 1); seg(-0.85, 1.45, -0.25, 0.86, 5, 1);
    seg(rx, ry, 0.85, 1.45, 5, 2); seg(0.85, 1.45, 0.25, 0.86, 5, 2);
    seg(-0.25, 0.86, 0.25, 0.86, 3, 0);
    // eyes
    [[-0.4, 0.1], [0.4, 0.1]].forEach(function (e, k) { for (var j = 0; j < 4; j++) { var a = j * Math.PI / 2; pts.push([e[0] + 0.07 * Math.cos(a), e[1] + 0.07 * Math.sin(a)]); cls.push(3 + k); } });
    var w = pts.map(function () { return 1 / pts.length; });
    return { m: pts, s2: 0.03 * 0.03, w: w, cls: cls };
  })();
  /** three overlapping classes (for guidance) */
  DL.blobs3 = { m: [[-1.1, -0.55], [1.1, -0.55], [0, 1.05]], s2: 0.36 * 0.36, w: [1 / 3, 1 / 3, 1 / 3], cls: [0, 1, 2] };
  /** 1D two modes (for the crossing-paths slide) */
  DL.two1d = { m: [-1.2, 1.2], s2: 0.12 * 0.12, w: [0.5, 0.5] };

  /** posterior mean E[x0 | x_t] for a 2D isotropic mixture under x_t = a x0 + b eps.
   *  only: optional class id to condition on (restrict to that class's components) */
  DL.denoise2 = function (mix, x, y, a, b, only) {
    var s2 = mix.s2, V = a * a * s2 + b * b, best = -Infinity, lw = [], k, n = mix.m.length;
    for (k = 0; k < n; k++) {
      if (only !== undefined && only !== null && mix.cls[k] !== only) { lw.push(-Infinity); continue; }
      var dx = x - a * mix.m[k][0], dy = y - a * mix.m[k][1];
      var l = Math.log(mix.w[k]) - (dx * dx + dy * dy) / (2 * V);
      lw.push(l); if (l > best) best = l;
    }
    var Z = 0, ex = 0, ey = 0, g = a * s2 / V;
    for (k = 0; k < n; k++) {
      if (lw[k] === -Infinity) continue;
      var r = Math.exp(lw[k] - best); Z += r;
      ex += r * (mix.m[k][0] + g * (x - a * mix.m[k][0]));
      ey += r * (mix.m[k][1] + g * (y - a * mix.m[k][1]));
    }
    return [ex / Z, ey / Z];
  };
  /** rectified-flow velocity v = E[eps - x0 | x_t] at time t (a = 1 - t, b = t) */
  DL.vel2 = function (mix, x, y, t, only) {
    var a = 1 - t, b = Math.max(t, 1e-4), x0 = DL.denoise2(mix, x, y, a, b, only);
    var ex = (x - a * x0[0]) / b, ey = (y - a * x0[1]) / b;
    return [ex - x0[0], ey - x0[1]];
  };
  /** guided velocity: v_null + w (v_c - v_null) */
  DL.velCFG = function (mix, x, y, t, c, w) {
    var u = DL.vel2(mix, x, y, t, null); if (w === 0) return u;
    var v = DL.vel2(mix, x, y, t, c);
    return [u[0] + w * (v[0] - u[0]), u[1] + w * (v[1] - u[1])];
  };
  /** integrate the flow ODE from t1 to t0 (t decreasing) with n Euler steps; returns the path */
  DL.euler = function (f, p, t1, t0, n) {
    var path = [[p[0], p[1]]], x = p[0], y = p[1], h = (t1 - t0) / n;
    for (var i = 0; i < n; i++) { var t = t1 - i * h, v = f(x, y, t); x -= h * v[0]; y -= h * v[1]; path.push([x, y]); }
    return path;
  };
  DL.rk4 = function (f, p, t1, t0, n) {
    var path = [[p[0], p[1]]], x = p[0], y = p[1], h = (t1 - t0) / n;
    for (var i = 0; i < n; i++) {
      var t = t1 - i * h;
      var k1 = f(x, y, t), k2 = f(x - h / 2 * k1[0], y - h / 2 * k1[1], t - h / 2),
          k3 = f(x - h / 2 * k2[0], y - h / 2 * k2[1], t - h / 2), k4 = f(x - h * k3[0], y - h * k3[1], t - h);
      x -= h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y -= h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      path.push([x, y]);
    }
    return path;
  };
  /** 1D versions (two1d) */
  DL.denoise1 = function (mix, x, a, b) {
    var V = a * a * mix.s2 + b * b, g = a * mix.s2 / V, ls = mix.m.map(function (m, k) { var d = x - a * m; return Math.log(mix.w[k]) - d * d / (2 * V); });
    var best = Math.max.apply(null, ls), Z = 0, e = 0;
    mix.m.forEach(function (m, k) { var r = Math.exp(ls[k] - best); Z += r; e += r * (m + g * (x - a * m)); });
    return e / Z;
  };
  DL.vel1 = function (mix, x, t) { var a = 1 - t, b = Math.max(t, 1e-4), x0 = DL.denoise1(mix, x, a, b); return (x - a * x0) / b - x0; };


  DL.beta = function (t) { return 1e-4 + (0.02 - 1e-4) * (t - 1) / 999; };
  /** exact 1D flow trajectory from (t = 1, x1) down to t = 0 with n RK4 steps: [[t, x], ...] */
  DL.traj1 = function (mix, x1, n) {
    var x = x1, h = 1 / n, out = [[1, x]];
    for (var i = 0; i < n; i++) {
      var t = 1 - i * h, f = function (xx, tt) { return DL.vel1(mix, xx, tt); };
      var k1 = f(x, t), k2 = f(x - h / 2 * k1, t - h / 2), k3 = f(x - h / 2 * k2, t - h / 2), k4 = f(x - h * k3, t - h);
      x -= h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); out.push([t - h, x]);
    }
    return out;
  };
  /** exact density of the 1D mixture at time t (path a = 1 - t, b = t) */
  DL.dens1 = function (mix, x, t) {
    var a = 1 - t, b = t, V = a * a * mix.s2 + b * b, s = 0;
    mix.m.forEach(function (m, k) { var d = x - a * m; s += mix.w[k] * Math.exp(-d * d / (2 * V)) / Math.sqrt(2 * Math.PI * V); });
    return s;
  };

  /** samples */
  DL.sampleMix = function (mix, n, seed) {
    var g = DL.gauss(seed), r = K.rng(seed + 'k'), out = [], s = Math.sqrt(mix.s2);
    for (var i = 0; i < n; i++) {
      var u = r(), k = 0, acc = mix.w[0]; while (u > acc && k < mix.w.length - 1) { k++; acc += mix.w[k]; }
      out.push([mix.m[k][0] + s * g(), mix.m[k][1] + s * g(), k]);
    }
    return out;
  };
  DL.sampleNormal = function (n, seed) { var g = DL.gauss(seed), out = []; for (var i = 0; i < n; i++) out.push([g(), g()]); return out; };

  /* ---------- a 2D plot on a canvas ---------- */
  DL.plot = function (parent, x, y, w, h, range) {
    var c = K.h('canvas', { class: 'an-abs' }, parent), dpr = 2;
    c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.left = x + 'px'; c.style.top = y + 'px';
    var g = c.getContext('2d'); g.scale(dpr, dpr);
    var R = range || [-3, 3, -3, 3];
    var P = {
      el: c, g: g, w: w, h: h,
      X: function (u) { return (u - R[0]) / (R[1] - R[0]) * w; },
      Y: function (v) { return h - (v - R[2]) / (R[3] - R[2]) * h; },
      clear: function () { g.clearRect(0, 0, w, h); },
      dots: function (pts, color, r, alpha) {
        g.fillStyle = color; g.globalAlpha = alpha === undefined ? 0.85 : alpha;
        pts.forEach(function (p) { g.beginPath(); g.arc(P.X(p[0]), P.Y(p[1]), r || 2.6, 0, 6.2832); g.fill(); });
        g.globalAlpha = 1;
      },
      line: function (path, color, width, alpha, dash) {
        g.strokeStyle = color; g.lineWidth = width || 1.5; g.globalAlpha = alpha === undefined ? 1 : alpha; g.setLineDash(dash || []);
        g.beginPath(); path.forEach(function (p, i) { if (i) g.lineTo(P.X(p[0]), P.Y(p[1])); else g.moveTo(P.X(p[0]), P.Y(p[1])); });
        g.stroke(); g.globalAlpha = 1; g.setLineDash([]);
      },
      arrow: function (x0, y0, dx, dy, color, width, head) {
        var X0 = P.X(x0), Y0 = P.Y(y0), X1 = P.X(x0 + dx), Y1 = P.Y(y0 + dy), L = Math.hypot(X1 - X0, Y1 - Y0);
        if (L < 0.5) return;
        var hd = Math.min(head || 9, L * 0.5), ux = (X1 - X0) / L, uy = (Y1 - Y0) / L;
        g.strokeStyle = color; g.fillStyle = color; g.lineWidth = width || 2;
        g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1 - ux * hd * 0.7, Y1 - uy * hd * 0.7); g.stroke();
        g.beginPath(); g.moveTo(X1, Y1); g.lineTo(X1 - ux * hd - uy * hd * 0.5, Y1 - uy * hd + ux * hd * 0.5);
        g.lineTo(X1 - ux * hd + uy * hd * 0.5, Y1 - uy * hd - ux * hd * 0.5); g.closePath(); g.fill();
      },
      frame: function (color) { g.strokeStyle = color; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, w - 1.5, h - 1.5); }
    };
    return P;
  };

  /** tween helper: calls fn(p) for p in [0, 1] over dur ms (instant when reduced motion) */
  DL.tween = function (dur, fn, done) {
    if (K.reduced() || !dur) { fn(1); if (done) done(); return { stop: function () {} }; }
    var t0 = null, alive = true;
    function frame(ts) { if (!alive) return; if (t0 === null) t0 = ts; var p = Math.min(1, (ts - t0) / dur); fn(p); if (p < 1) requestAnimationFrame(frame); else if (done) done(); }
    requestAnimationFrame(frame);
    return { stop: function () { alive = false; } };
  };
  DL.ease = function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
})();
