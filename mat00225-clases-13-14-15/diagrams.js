/* ==========================================================================
   MAT00225 (Clases 13, 14 y 15) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 2: Multi-peak/valley 3D surface with cyan horizontal tangent planes
      at local extrema (matching Clase 13 p. 7)
   3) Slide 4: Interactive 3D Critical Point Classifier (Mínimo / Máximo / Silla)
      with phone-synced selector (matching Clase 13 pp. 13–16)
   4) Slide 6: Interactive 2D Lagrange Multipliers Visualizer around unit circle
      g(x,y) = x^2 + y^2 = 1 with f(x,y) = x + y (phone-synced angle theta)
   ========================================================================== */

(function (global) {
  'use strict';

  function parulaColor(t) {
    const stops = [
      [0.00, [53, 42, 135]],
      [0.25, [20, 133, 212]],
      [0.50, [56, 185, 158]],
      [0.75, [196, 188, 70]],
      [1.00, [249, 224, 48]]
    ];
    const c = Math.max(0, Math.min(1, t));
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (c >= t0 && c <= t1) {
        const u = (c - t0) / (t1 - t0);
        const r = Math.round(c0[0] + u * (c1[0] - c0[0]));
        const g = Math.round(c0[1] + u * (c1[1] - c0[1]));
        const b = Math.round(c0[2] + u * (c1[2] - c0[2]));
        return `rgb(${r},${g},${b})`;
      }
    }
    return 'rgb(249,224,48)';
  }

  function createCoverProjector(cx, cy, scale, yawDeg, pitchDeg) {
    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    return function project(x, y, z) {
      const x1 = x * cyaw - y * syaw;
      const y1 = x * syaw + y * cyaw;
      const sx = cx + x1 * scale;
      const sy = cy - (z * cp - y1 * sp) * scale;
      const depth = y1 * cp + z * sp;
      return { x: sx, y: sy, depth };
    };
  }

  function createOctantProjector(cx, cy, scale, azDeg, elDeg) {
    const az = (azDeg * Math.PI) / 180;
    const el = (elDeg * Math.PI) / 180;
    const caz = Math.cos(az);
    const saz = Math.sin(az);
    const cel = Math.cos(el);
    const sel = Math.sin(el);

    return function project(x, y, z) {
      const u = -x * saz + y * caz;
      const v = x * caz + y * saz;
      const sx = cx + u * scale;
      const sy = cy + (v * sel - z * cel) * scale;
      const depth = v * cel + z * sel;
      return { x: sx, y: sy, depth };
    };
  }

  function drawArrow2D(ctx, x1, y1, x2, y2, color, width, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const ang = Math.atan2(dy, dx);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(ang - 0.42), y2 - headLen * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - headLen * Math.cos(ang + 0.42), y2 - headLen * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  }

  /* ========================================================================
     1) Cover Paraboloid Mesh (Slide 1)
     ======================================================================== */
  function renderCoverParaboloid(canvas) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 420;
    const h = 250;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createCoverProjector(w * 0.51, h * 0.78, 86, -34, 24);

    ctx.strokeStyle = '#e5e7ef';
    ctx.lineWidth = 1;
    [-1, -0.5, 0, 0.5, 1].forEach((v) => {
      const p1 = project(v, -1, 0);
      const p2 = project(v, 1, 0);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      const q1 = project(-1, v, 0);
      const q2 = project(1, v, 0);
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
    });

    [0, 1, 2].forEach((zv) => {
      const a = project(-1, -1, zv * 0.65);
      const b = project(1, -1, zv * 0.65);
      const c = project(1, 1, zv * 0.65);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    });

    const N = 16;
    const quads = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -1 + (2 * i) / N;
        const x1 = -1 + (2 * (i + 1)) / N;
        const y0 = -1 + (2 * j) / N;
        const y1 = -1 + (2 * (j + 1)) / N;
        const f = (x, y) => (x * x + y * y) * 0.72;
        const p00 = project(x0, y0, f(x0, y0));
        const p10 = project(x1, y0, f(x1, y0));
        const p11 = project(x1, y1, f(x1, y1));
        const p01 = project(x0, y1, f(x0, y1));
        const zAvg = (f(x0, y0) + f(x1, y0) + f(x1, y1) + f(x0, y1)) / 4;
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        quads.push({ pts: [p00, p10, p11, p01], zAvg, depth });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);
    quads.forEach((q) => {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(q.pts[k].x, q.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = parulaColor(q.zAvg / 1.44);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 28, 45, 0.45)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
    });

    ctx.strokeStyle = '#666b7a';
    ctx.lineWidth = 1.2;
    const o = project(-1, 1, 0);
    const axX = project(1, 1, 0);
    const axY = project(-1, -1, 0);
    const axZ = project(-1, 1, 1.5);
    ctx.beginPath();
    ctx.moveTo(axX.x, axX.y); ctx.lineTo(o.x, o.y); ctx.lineTo(axY.x, axY.y);
    ctx.moveTo(o.x, o.y); ctx.lineTo(axZ.x, axZ.y);
    ctx.stroke();

    ctx.fillStyle = '#333';
    ctx.font = 'italic 14px "Source Sans 3", sans-serif';
    const lx = project(0.1, 1.25, 0);
    const ly = project(-1.25, 0.0, 0);
    const lz = project(-1.18, 1.05, 1.15);
    ctx.fillText('x', lx.x, lx.y);
    ctx.fillText('y', ly.x, ly.y);
    ctx.fillText('z', lz.x, lz.y);
  }

  /* ========================================================================
     2) Slide 2: Multi-peak/valley surface + horizontal cyan tangent planes (Clase 13 p. 7)
     ======================================================================== */
  function renderOptPeaks3D(canvas) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 540;
    const h = 390;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createOctantProjector(w * 0.50, h * 0.62, 92, 44, 18);
    const zScale = 1.0;

    // Two distinct peaks + one front valley matching Clase 13 pp. 5–7!
    const f = (x, y) => {
      const p1 = 1.55 * Math.exp(-2.8 * ((x - 0.72) ** 2 + (y + 0.72) ** 2));
      const p2 = 1.18 * Math.exp(-2.8 * ((x + 0.68) ** 2 + (y - 0.72) ** 2));
      const v1 = -0.78 * Math.exp(-3.4 * ((x - 0.62) ** 2 + (y - 0.62) ** 2));
      return p1 + p2 + v1;
    };

    const drawHorizPlane = (zLvl, alpha) => {
      const ps = 1.72;
      const pl = [
        project(-ps, -ps, zLvl * zScale),
        project(ps, -ps, zLvl * zScale),
        project(ps, ps, zLvl * zScale),
        project(-ps, ps, zLvl * zScale)
      ];
      ctx.beginPath();
      ctx.moveTo(pl[0].x, pl[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pl[i].x, pl[i].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(116, 214, 218, ${alpha})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 140, 152, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    // Bottom horizontal tangent plane touching the valley
    const zMin = f(0.62, 0.62);
    drawHorizPlane(zMin, 0.34);

    // Surface mesh
    const N = 26;
    const lim = 1.65;
    const quads = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -lim + (2 * lim * i) / N;
        const x1 = -lim + (2 * lim * (i + 1)) / N;
        const y0 = -lim + (2 * lim * j) / N;
        const y1 = -lim + (2 * lim * (j + 1)) / N;
        const z00 = f(x0, y0);
        const z10 = f(x1, y0);
        const z11 = f(x1, y1);
        const z01 = f(x0, y1);
        const p00 = project(x0, y0, z00 * zScale);
        const p10 = project(x1, y0, z10 * zScale);
        const p11 = project(x1, y1, z11 * zScale);
        const p01 = project(x0, y1, z01 * zScale);
        const zAvg = (z00 + z10 + z11 + z01) / 4;
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        quads.push({ pts: [p00, p10, p11, p01], zAvg, depth });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);
    quads.forEach((q) => {
      const shade = Math.max(0, Math.min(1, (q.zAvg + 0.78) / 2.35));
      const r = Math.round(212 + shade * 24);
      const g = Math.round(196 + shade * 20);
      const b = Math.round(176 + shade * 14);
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(q.pts[k].x, q.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.72)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 74, 58, 0.25)';
      ctx.lineWidth = 0.65;
      ctx.stroke();
    });

    // Coordinate axes
    const orig = project(0, 0, 0);
    const xPos = project(1.9, 0, 0);
    const yPos = project(0, 1.9, 0);
    const zTop = project(0, 0, 2.05 * zScale);
    drawArrow2D(ctx, orig.x, orig.y, xPos.x, xPos.y, '#181a24', 1.7, 7);
    drawArrow2D(ctx, orig.x, orig.y, yPos.x, yPos.y, '#181a24', 1.7, 7);
    drawArrow2D(ctx, orig.x, orig.y, zTop.x, zTop.y, '#181a24', 1.8, 8);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', xPos.x - 14, xPos.y + 15);
    ctx.fillText('y', yPos.x + 8, yPos.y + 11);
    ctx.fillText('z', zTop.x + 8, zTop.y + 6);

    // Upper horizontal tangent planes at the two peaks
    const zP2 = f(-0.68, 0.72);
    const zP1 = f(0.72, -0.72);
    drawHorizPlane(zP2, 0.28);
    drawHorizPlane(zP1, 0.28);

    // Red critical point dots on peaks & valley
    const pts = [
      { pt: project(0.72, -0.72, zP1 * zScale), lbl: 'Máx. local', dx: -42, dy: -12 },
      { pt: project(-0.68, 0.72, zP2 * zScale), lbl: 'Máx. local', dx: 12, dy: -8 },
      { pt: project(0.62, 0.62, zMin * zScale), lbl: 'Mín. local', dx: 12, dy: 14 }
    ];
    pts.forEach((item) => {
      ctx.beginPath();
      ctx.arc(item.pt.x, item.pt.y, 5.8, 0, 2 * Math.PI);
      ctx.fillStyle = '#c81d25';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#8a1419';
      ctx.font = 'bold 12.5px "Source Sans 3", sans-serif';
      ctx.fillText(item.lbl, item.pt.x + item.dx, item.pt.y + item.dy);
    });
  }

  /* ========================================================================
     3) Slide 4: Interactive 3D Critical Point Classifier (Min / Max / Saddle)
     ======================================================================== */
  let currentHessCase = 3; // Default 3 (Punto silla) — or let's start at 1 (Mínimo local) for clean progression 1 -> 2 -> 3!
  currentHessCase = 1;

  const HESS_CASES = {
    1: {
      name: '1. Mínimo local',
      fn: (x, y) => 0.75 * (x * x + y * y) - 0.55,
      formulaTex: 'f(x,y) = x^2 + y^2',
      hessTex: 'H_f(0,0) = \\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}',
      eigTex: '\\lambda_1 = 2 > 0,\\; \\lambda_2 = 2 > 0 \\;(\\det H_f = 4 > 0)',
      badgeClass: 'status-pill-inline is-ok',
      badgeText: 'Definida positiva → Mínimo local',
      desc: 'En todo entorno de (0,0), la superficie sube en todas las direcciones.',
      palette: 'min'
    },
    2: {
      name: '2. Máximo local',
      fn: (x, y) => -0.75 * (x * x + y * y) + 0.55,
      formulaTex: 'f(x,y) = -x^2 - y^2',
      hessTex: 'H_f(0,0) = \\begin{pmatrix} -2 & 0 \\\\ 0 & -2 \\end{pmatrix}',
      eigTex: '\\lambda_1 = -2 < 0,\\; \\lambda_2 = -2 < 0 \\;(\\det H_f = 4 > 0)',
      badgeClass: 'status-pill-inline is-bad',
      badgeText: 'Definida negativa → Máximo local',
      desc: 'En todo entorno de (0,0), la superficie cae en todas las direcciones.',
      palette: 'max'
    },
    3: {
      name: '3. Punto silla',
      fn: (x, y) => 0.72 * (x * x - y * y),
      formulaTex: 'f(x,y) = x^2 - y^2',
      hessTex: 'H_f(0,0) = \\begin{pmatrix} 2 & 0 \\\\ 0 & -2 \\end{pmatrix}',
      eigTex: '\\lambda_1 = 2 > 0,\\; \\lambda_2 = -2 < 0 \\;(\\det H_f = -4 < 0)',
      badgeClass: 'status-pill-inline',
      badgeText: 'Signos opuestos → Punto silla',
      desc: 'Sube a lo largo del eje x y baja a lo largo del eje y: no es máximo ni mínimo.',
      palette: 'saddle'
    }
  };

  function renderHessianSurface3D(canvas, caseNum) {
    if (!canvas) return;
    const cfg = HESS_CASES[caseNum] || HESS_CASES[1];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 520;
    const h = 345;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createOctantProjector(w * 0.50, h * 0.54, 114, 36, 22);
    const lim = 1.15;
    const N = 20;
    const quads = [];

    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -lim + (2 * lim * i) / N;
        const x1 = -lim + (2 * lim * (i + 1)) / N;
        const y0 = -lim + (2 * lim * j) / N;
        const y1 = -lim + (2 * lim * (j + 1)) / N;
        const z00 = cfg.fn(x0, y0);
        const z10 = cfg.fn(x1, y0);
        const z11 = cfg.fn(x1, y1);
        const z01 = cfg.fn(x0, y1);
        const p00 = project(x0, y0, z00);
        const p10 = project(x1, y0, z10);
        const p11 = project(x1, y1, z11);
        const p01 = project(x0, y1, z01);
        const zAvg = (z00 + z10 + z11 + z01) / 4;
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        quads.push({ pts: [p00, p10, p11, p01], zAvg, depth });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);
    quads.forEach((q) => {
      const t = Math.max(0, Math.min(1, (q.zAvg + 1.0) / 2.0));
      let fill;
      if (cfg.palette === 'min') {
        const r = Math.round(32 + t * 55);
        const g = Math.round(135 + t * 65);
        const b = Math.round(145 + t * 68);
        fill = `rgba(${r},${g},${b},0.84)`;
      } else if (cfg.palette === 'max') {
        const r = Math.round(150 + t * 72);
        const g = Math.round(58 + t * 64);
        const b = Math.round(62 + t * 44);
        fill = `rgba(${r},${g},${b},0.84)`;
      } else {
        // Olive-gold saddle matching Clase 13 p. 16!
        const r = Math.round(85 + t * 145);
        const g = Math.round(125 + t * 48);
        const b = Math.round(12 + t * 18);
        fill = `rgba(${r},${g},${b},0.88)`;
      }
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(q.pts[k].x, q.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 26, 36, 0.28)';
      ctx.lineWidth = 0.65;
      ctx.stroke();
    });

    // Draw principal slice curves along x-axis (y=0) and y-axis (x=0)
    const drawSlice = (isX, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let k = 0; k <= 32; k++) {
        const u = -lim + (2 * lim * k) / 32;
        const p = isX ? project(u, 0, cfg.fn(u, 0)) : project(0, u, cfg.fn(0, u));
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    };
    drawSlice(true, '#1d2466');
    drawSlice(false, '#b81d24');

    // Axes arrows
    const o = project(0, 0, cfg.fn(0, 0));
    const axX = project(1.42, 0, 0);
    const axY = project(0, 1.42, 0);
    const axZ = project(0, 0, 1.25);
    const orig0 = project(0, 0, 0);
    drawArrow2D(ctx, orig0.x, orig0.y, axX.x, axX.y, '#181a24', 1.6, 7);
    drawArrow2D(ctx, orig0.x, orig0.y, axY.x, axY.y, '#181a24', 1.6, 7);
    drawArrow2D(ctx, orig0.x, orig0.y, axZ.x, axZ.y, '#181a24', 1.6, 7);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', axX.x - 13, axX.y + 14);
    ctx.fillText('y', axY.x + 8, axY.y + 11);
    ctx.fillText('z', axZ.x + 7, axZ.y + 5);

    // Critical point marker at (0, 0, f(0,0))
    ctx.beginPath();
    ctx.arc(o.x, o.y, 6.5, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#c81d25';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  function updateHessSlide(caseNum) {
    currentHessCase = Math.max(1, Math.min(3, Math.round(Number(caseNum))));
    const cfg = HESS_CASES[currentHessCase];

    const slider = document.getElementById('hess-case-slider');
    if (slider && Number(slider.value) !== currentHessCase) {
      slider.value = String(currentHessCase);
    }

    const canvas = document.getElementById('hessian-surface-3d');
    if (canvas) renderHessianSurface3D(canvas, currentHessCase);

    const setTex = (id, tex) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (global.katex) global.katex.render(tex, el, { throwOnError: false });
      else el.textContent = tex;
    };

    setTex('hess-formula-tex', cfg.formulaTex);
    setTex('hess-matrix-tex', cfg.hessTex);
    setTex('hess-eig-tex', cfg.eigTex);

    const descEl = document.getElementById('hess-desc');
    if (descEl) descEl.textContent = cfg.desc;

    const pillEl = document.getElementById('hess-pill');
    if (pillEl) {
      pillEl.className = cfg.badgeClass;
      if (currentHessCase === 3) {
        pillEl.style.background = '#fff4e5';
        pillEl.style.color = '#9a4d06';
        pillEl.style.border = '1px solid #f0c282';
      } else {
        pillEl.style.background = '';
        pillEl.style.color = '';
        pillEl.style.border = '';
      }
      pillEl.textContent = cfg.badgeText;
    }

    const statusEl = document.getElementById('hess-status');
    if (statusEl) statusEl.textContent = cfg.name;
  }

  /* ========================================================================
     4) Slide 6: Interactive 2D Lagrange Multipliers around g(x,y)=x^2+y^2=1
     ======================================================================== */
  let currentLagTheta = 0;

  function renderLagrange2D(canvas, deg) {
    if (!canvas) return { fVal: 1, aligned: false, kind: '' };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 480;
    const h = 345;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.49;
    const cy = h * 0.52;
    const R = 104;

    const rad = (deg * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const fVal = ux + uy; // f(x, y) = x + y

    // Subtle parallel level lines of f(x,y) = x + y = k
    const levels = [-1.4142, -1.0, -0.5, 0, 0.5, 1.0, 1.4142];
    levels.forEach((k) => {
      const isExt = Math.abs(Math.abs(k) - 1.4142) < 0.01;
      // Line x + y = k passes through (k/2, k/2) with direction (-1, 1)
      const xA = k / 2 - 1.75;
      const yA = k / 2 + 1.75;
      const xB = k / 2 + 1.75;
      const yB = k / 2 - 1.75;
      ctx.save();
      if (!isExt) ctx.setLineDash([5, 5]);
      ctx.strokeStyle = isExt ? 'rgba(51, 51, 179, 0.36)' : 'rgba(51, 51, 179, 0.16)';
      ctx.lineWidth = isExt ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + xA * R, cy - yA * R);
      ctx.lineTo(cx + xB * R, cy - yB * R);
      ctx.stroke();
      ctx.restore();
    });

    // Active level curve passing through current point P = (ux, uy): x + y = fVal
    {
      const xA = fVal / 2 - 1.75;
      const yA = fVal / 2 + 1.75;
      const xB = fVal / 2 + 1.75;
      const yB = fVal / 2 - 1.75;
      ctx.strokeStyle = 'rgba(51, 51, 179, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx + xA * R, cy - yA * R);
      ctx.lineTo(cx + xB * R, cy - yB * R);
      ctx.stroke();
    }

    // Coordinate axes
    drawArrow2D(ctx, cx - R - 54, cy, cx + R + 58, cy, '#70768f', 1.3, 6);
    drawArrow2D(ctx, cx, cy + R + 46, cx, cy - R - 46, '#70768f', 1.3, 6);
    ctx.fillStyle = '#474d66';
    ctx.font = 'italic 600 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', cx + R + 62, cy + 5);
    ctx.fillText('y', cx + 7, cy - R - 42);

    // Constraint curve D: g(x,y) = x^2 + y^2 = 1
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.strokeStyle = '#14161f';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Label g(x,y) = c
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('D: g(x,y) = c', cx - R - 86, cy + R + 32);

    // Current point P(x,y) on D
    const px = cx + R * ux;
    const py = cy - R * uy;

    // Tangent vector φ'(0) = (-sin θ, cos θ) along the circle
    const tx = -uy;
    const ty = ux;
    const tanLen = 58;
    drawArrow2D(ctx, px, py, px + tanLen * tx, py - tanLen * ty, '#4a4f66', 2.0, 7.5);

    // Check alignment: max at 45°, min at 225°
    const normDeg = ((deg % 360) + 360) % 360;
    const isMax = normDeg === 45;
    const isMin = normDeg === 225;
    const aligned = isMax || isMin;

    // Gradient of constraint ∇g = (2x, 2y) — radial outward in crimson
    const gLen = 64;
    drawArrow2D(ctx, px, py, px + gLen * ux, py - gLen * uy, '#b81d24', 2.8, 9);

    // Gradient of objective ∇f = (1, 1) — constant diagonal in royal blue!
    const invS2 = 1 / Math.SQRT2;
    const fLen = 88;
    drawArrow2D(ctx, px, py, px + fLen * invS2, py - fLen * invS2, '#2952c8', 2.8, 9);

    // Highlight halo if aligned (Lagrange condition met!)
    if (aligned) {
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, 2 * Math.PI);
      ctx.fillStyle = isMax ? 'rgba(22, 138, 74, 0.22)' : 'rgba(184, 29, 36, 0.20)';
      ctx.fill();
    }

    // Point P dot
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, 2 * Math.PI);
    ctx.fillStyle = isMax ? '#168a4a' : (isMin ? '#c81d25' : '#14161f');
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Clean legend in top-left corner so labels never collide at any angle!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#dfe2f4';
    ctx.lineWidth = 1;
    ctx.fillRect(10, 10, 146, 70);
    ctx.strokeRect(10, 10, 146, 70);

    ctx.font = 'bold 13px "Source Sans 3", sans-serif';
    ctx.fillStyle = '#2952c8';
    ctx.fillText('→ ∇f  (obj. f = x + y)', 18, 28);
    ctx.fillStyle = '#b81d24';
    ctx.fillText('→ ∇g  (borde x²+y²=1)', 18, 48);
    ctx.fillStyle = '#4a4f66';
    ctx.fillText('→ φ\'  (tangente a D)', 18, 68);

    return { fVal, aligned, kind: isMax ? 'max' : (isMin ? 'min' : '') };
  }

  function updateLagrangeSlide(deg) {
    currentLagTheta = Math.max(0, Math.min(360, Math.round(Number(deg))));
    const slider = document.getElementById('lagrange-t-slider');
    if (slider && Number(slider.value) !== currentLagTheta) {
      slider.value = String(currentLagTheta);
    }

    const canvas = document.getElementById('lagrange-2d');
    const info = canvas ? renderLagrange2D(canvas, currentLagTheta) : { fVal: 1, aligned: false, kind: '' };

    const statusEl = document.getElementById('lagrange-t-status');
    if (statusEl) {
      const fStr = info.fVal.toFixed(2);
      const tex = `\\theta = ${currentLagTheta}^\\circ,\\; f(x,y) = ${fStr}`;
      if (global.katex) global.katex.render(tex, statusEl, { throwOnError: false });
      else statusEl.textContent = `θ = ${currentLagTheta}°, f = ${fStr}`;
    }

    const pillEl = document.getElementById('lagrange-t-pill');
    if (pillEl) {
      if (info.kind === 'max') {
        pillEl.className = 'status-pill-inline is-ok';
        pillEl.style.background = '';
        pillEl.style.color = '';
        pillEl.style.border = '';
        pillEl.textContent = '★ ∇f ∥ ∇g (λ > 0) · Máximo global';
      } else if (info.kind === 'min') {
        pillEl.className = 'status-pill-inline is-bad';
        pillEl.style.background = '';
        pillEl.style.color = '';
        pillEl.style.border = '';
        pillEl.textContent = '★ ∇f ∥ ∇g (λ < 0) · Mínimo global';
      } else {
        pillEl.className = 'status-pill-inline';
        pillEl.style.background = '#f0f2fa';
        pillEl.style.color = '#474d66';
        pillEl.style.border = '1px solid #d4d8ec';
        pillEl.textContent = '∇f y ∇g no son paralelos (no extremo)';
      }
    }
  }

  global.addEventListener('load', () => {
    renderOptPeaks3D(document.getElementById('opt-peaks-3d'));
  });

  // Register interactive phone-synced sliders with shared/app.js
  global.DeckSliders = [
    {
      id: 'hessCase',
      elementId: 'hess-case-slider',
      label: 'Clasificación 3D (1: Mín, 2: Máx, 3: Silla)',
      min: 1,
      max: 3,
      step: 1,
      prefix: 'Caso ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentHessCase,
      formatValue: (v) => {
        const c = Math.round(Number(v));
        return c === 1 ? '1 · Mínimo local' : (c === 2 ? '2 · Máximo local' : '3 · Punto silla');
      },
      onChange: (val) => updateHessSlide(val)
    },
    {
      id: 'lagTheta',
      elementId: 'lagrange-t-slider',
      label: 'Punto sobre frontera D (Ángulo θ)',
      min: 0,
      max: 360,
      step: 15,
      prefix: 'θ = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentLagTheta,
      formatValue: (v) => {
        const d = Math.round(Number(v)) % 360;
        if (d === 45) return 'θ = 45° (★ Máx)';
        if (d === 225) return 'θ = 225° (★ Mín)';
        return `θ = ${Math.round(Number(v))}°`;
      },
      onChange: (val) => updateLagrangeSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderOptPeaks3D,
    renderHessianSurface3D,
    renderLagrange2D
  };
})(window);
