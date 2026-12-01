/* fm-lib.js: exact toy maths for the flow matching deck (load after anim-core.js and diff-lib.js).
 * CONVENTION (Lipman et al.): t = 0 is noise x0 ~ N(0, I), t = 1 is data x1.
 *   x_t = (1 - t) x0 + t x1,   conditional velocity = x1 - x0,
 *   marginal velocity  v(x, t) = E[x1 - x0 | x_t = x]   (what a perfectly trained network outputs)
 * Sampling: integrate dx/dt = v(x, t) FORWARD from t = 0 to t = 1.
 * Data = Gaussian mixtures {m, s2, w, cls}, so everything is closed-form: no network, nothing illustrative.
 * Thin wrapper over DiffLib (which uses the opposite time direction). Colours: use DL.css('--c-data') etc.
 */
(function () {
  'use strict';
  var DL = window.DiffLib, K = window.AnimKit, FM = (window.FM = {});
  function curve(f, n, s, cls) { var m = [], c = []; for (var i = 0; i < n; i++) { var p = f((i + 0.5) / n); m.push([p[0], p[1]]); c.push(p[2] === undefined ? (cls || 0) : p[2]); } return { m: m, s2: s * s, w: m.map(function () { return 1 / n; }), cls: c }; }

  /* ---- toy datasets (2D mixtures, coordinates roughly in [-1.6, 1.6]) ---- */
  FM.mix = {
    cat: DL.catToy,                       // cat outline, 52 components (the deck's running toy)
    blobs3: DL.blobs3,                    // three overlapping classes (cls 0, 1, 2) for guidance
    two: { m: [[-1.15, 0], [1.15, 0]], s2: 0.2 * 0.2, w: [0.5, 0.5], cls: [0, 1] },
    ring8: curve(function (u) { var a = 2 * Math.PI * u; return [1.25 * Math.cos(a), 1.25 * Math.sin(a), Math.floor(u * 8)]; }, 8, 0.11),
    moons: curve(function (u) { if (u < 0.5) { var a = Math.PI * (u * 2); return [-0.45 + 0.95 * Math.cos(a), -0.2 + 0.95 * Math.sin(a), 0]; } var b = Math.PI * ((u - 0.5) * 2); return [0.45 - 0.95 * Math.cos(b), 0.2 - 0.95 * Math.sin(b), 1]; }, 40, 0.07),
    spiral: curve(function (u) { var a = 1.1 * Math.PI + 3.2 * Math.PI * u, r = 0.25 + 1.2 * u; return [r * Math.cos(a), r * Math.sin(a)]; }, 60, 0.05)
  };
  FM.mix1 = {
    two: DL.two1d,                                               // 1D: two modes at -1.2 and +1.2
    three: { m: [-1.5, 0.1, 1.4], s2: 0.14 * 0.14, w: [0.3, 0.4, 0.3] }
  };

  /* ---- 2D ---- */
  /** E[x1 | x_t = (x, y)]: where the data end of the line is expected to be (optionally for one class) */
  FM.x1hat = function (mix, x, y, t, only) { return DL.denoise2(mix, x, y, t, Math.max(1 - t, 1e-4), only); };
  /** marginal velocity v(x, t) = E[x1 - x0 | x_t]; equals (x1hat - x) / (1 - t) */
  FM.vel = function (mix, x, y, t, only) { var v = DL.vel2(mix, x, y, 1 - t, only); return [-v[0], -v[1]]; };
  /** classifier-free guidance: v_uncond + w (v_cond - v_uncond); w = 1 is plain conditional */
  FM.velCFG = function (mix, x, y, t, c, w) { var u = FM.vel(mix, x, y, t, null); if (w === 0) return u; var v = FM.vel(mix, x, y, t, c); return [u[0] + w * (v[0] - u[0]), u[1] + w * (v[1] - u[1])]; };
  /** density of x_t at (x, y) */
  FM.dens = function (mix, x, y, t) { var a = t, b = 1 - t, V = a * a * mix.s2 + b * b, s = 0; for (var k = 0; k < mix.m.length; k++) { var dx = x - a * mix.m[k][0], dy = y - a * mix.m[k][1]; s += mix.w[k] * Math.exp(-(dx * dx + dy * dy) / (2 * V)) / (2 * Math.PI * V); } return s; };
  /** Euler: n steps from t0 to t1 (default 0 -> 1). f(x, y, t) -> [vx, vy]. Returns the path [[x, y], ...] (n + 1 points) */
  FM.euler = function (f, p, n, t0, t1) { t0 = t0 || 0; t1 = t1 === undefined ? 1 : t1; var path = [[p[0], p[1]]], x = p[0], y = p[1], h = (t1 - t0) / n; for (var i = 0; i < n; i++) { var v = f(x, y, t0 + i * h); x += h * v[0]; y += h * v[1]; path.push([x, y]); } return path; };
  /** RK4 with n steps: use n >= 64 as the "exact" trajectory */
  FM.rk4 = function (f, p, n, t0, t1) { t0 = t0 || 0; t1 = t1 === undefined ? 1 : t1; var path = [[p[0], p[1]]], x = p[0], y = p[1], h = (t1 - t0) / n; for (var i = 0; i < n; i++) { var t = t0 + i * h, k1 = f(x, y, t), k2 = f(x + h / 2 * k1[0], y + h / 2 * k1[1], t + h / 2), k3 = f(x + h / 2 * k2[0], y + h / 2 * k2[1], t + h / 2), k4 = f(x + h * k3[0], y + h * k3[1], t + h); x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); path.push([x, y]); } return path; };
  /** exact flow trajectory of a noise point p under the marginal field of mix (RK4, n = 80 by default; stops at t = 0.995 to avoid the stiff end) */
  FM.traj = function (mix, p, n, only) { return FM.rk4(function (x, y, t) { return FM.vel(mix, x, y, t, only); }, p, n || 80, 0, 0.995); };
  /** position at time t along a path returned by euler/rk4/traj (linear interpolation) */
  FM.at = function (path, t) { var u = K.clamp(t, 0, 1) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(u)), f = u - i; return [path[i][0] + f * (path[i + 1][0] - path[i][0]), path[i][1] + f * (path[i + 1][1] - path[i][1])]; };

  /* ---- 1D (time on the horizontal axis) ---- */
  FM.x1hat1 = function (mix, x, t) { return DL.denoise1(mix, x, t, Math.max(1 - t, 1e-4)); };
  FM.vel1 = function (mix, x, t) { return -DL.vel1(mix, x, 1 - t); };
  FM.dens1 = function (mix, x, t) { return DL.dens1(mix, x, 1 - t); };
  /** exact 1D trajectory from noise x0 at t = 0 to t = 1: [[t, x], ...] (n RK4 steps, default 100) */
  FM.traj1 = function (mix, x0, n) { n = n || 100; var x = x0, h = 0.995 / n, out = [[0, x]], f = function (xx, tt) { return FM.vel1(mix, xx, tt); }; for (var i = 0; i < n; i++) { var t = i * h, k1 = f(x, t), k2 = f(x + h / 2 * k1, t + h / 2), k3 = f(x + h / 2 * k2, t + h / 2), k4 = f(x + h * k3, t + h); x += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); out.push([t + h, x]); } return out; };
  /** 1D Euler with n steps: [[t, x], ...] */
  FM.euler1 = function (mix, x0, n) { var x = x0, h = 1 / n, out = [[0, x]]; for (var i = 0; i < n; i++) { x += h * FM.vel1(mix, x, i * h); out.push([(i + 1) * h, x]); } return out; };

  /* ---- samples (seeded, reproducible) ---- */
  FM.sampleData = function (mix, n, seed) { return DL.sampleMix(mix, n, seed || 'data'); };     // [[x, y], ...]
  FM.sampleNoise = function (n, seed) { return DL.sampleNormal(n, seed || 'noise'); };          // [[x, y], ...] ~ N(0, I)
  FM.sampleData1 = function (mix, n, seed) { var g = DL.gauss(seed || 'd1'), r = K.rng((seed || 'd1') + 'k'), out = [], s = Math.sqrt(mix.s2); for (var i = 0; i < n; i++) { var u = r(), k = 0, acc = mix.w[0]; while (u > acc && k < mix.m.length - 1) { k++; acc += mix.w[k]; } out.push(mix.m[k] + s * g()); } return out; };
  FM.sampleNoise1 = function (n, seed) { var g = DL.gauss(seed || 'n1'), out = []; for (var i = 0; i < n; i++) out.push(g()); return out; };
  /** straight line between a noise point and a data point */
  FM.lerp = function (a, b, t) { return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
})();
