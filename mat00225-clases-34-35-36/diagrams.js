/* ==========================================================================
   MAT00225 (Clases 34, 35 y 36) — Procedural 3D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 4: Interactive 3D Parametrized Surface Patch & Orientation Normal
   3) Slide 7: Interactive 3D Stokes (Open Dome + C) vs. Divergence (Closed V)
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

  function createProjector(cx, cy, scale, yawDeg, pitchDeg) {
    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    return function project(x, y, z) {
      const x1 = x * cyaw - y * syaw;
      const y1 = x * syaw + y * cyaw;
      return {
        x: cx + x1 * scale,
        y: cy - (z * cp - y1 * sp) * scale,
        depth: y1 * cp + z * sp
      };
    };
  }

  function drawArrow2D(ctx, x1, y1, x2, y2, color, width, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return;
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

  function drawHatLetter(ctx, ch, suffix, x, y, color, fontSize) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `italic 700 ${fontSize}px "STIX Two Text", Georgia, serif`;
    ctx.fillText(ch, x, y);
    const cw = ctx.measureText(ch).width;
    const hy = y - fontSize * 0.68;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 1, hy);
    ctx.lineTo(x + cw * 0.52, hy - 3.6);
    ctx.lineTo(x + cw - 0.5, hy);
    ctx.stroke();
    if (suffix) {
      ctx.font = `bold ${Math.round(fontSize * 0.92)}px "Source Sans 3", sans-serif`;
      ctx.fillText(suffix, x + cw + 3, y);
    }
    ctx.restore();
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

    const project = createProjector(w * 0.51, h * 0.78, 86, -34, 24);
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
     2) Slide 4: Interactive 3D Surface Patch & Normal Vector (Clase 35)
     ======================================================================== */
  let currentNormMode = 1; // 1 = upward (+k), 2 = downward (-k)

  function renderSurfaceNormal3D(canvas, mode) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 475;
    const h = 325;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.50;
    const cy = h * 0.74;
    const sc = 92;
    const proj = (x, y, z) => ({
      x: cx - x * 0.62 * sc + y * 0.86 * sc,
      y: cy + x * 0.34 * sc + y * 0.22 * sc - z * 0.90 * sc,
      depth: x * 0.65 + y * 0.45 + z * 0.12
    });

    const fSurf = (x, y) => 1.55 - 0.42 * (x * x + y * y);
    const pO = proj(0, 0, 0);

    // Subtle axes
    const axX = proj(1.65, 0, 0);
    const axY = proj(0, 1.72, 0);
    const axZ = proj(0, 0, 2.35);
    drawArrow2D(ctx, pO.x, pO.y, axX.x, axX.y, '#9aa0b8', 1.3, 6);
    drawArrow2D(ctx, pO.x, pO.y, axY.x, axY.y, '#9aa0b8', 1.3, 6);
    drawArrow2D(ctx, pO.x, pO.y, axZ.x, axZ.y, '#9aa0b8', 1.3, 6);
    ctx.fillStyle = '#525770';
    ctx.font = 'italic 700 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', axX.x - 13, axX.y + 10);
    ctx.fillText('y', axY.x + 5, axY.y + 4);
    ctx.fillText('z', axZ.x - 14, axZ.y + 5);

    // Painter-sorted surface grid on [-1, 1] x [-1, 1]
    const N = 12;
    const quads = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -1 + (2 * i) / N, x1 = -1 + (2 * (i + 1)) / N;
        const y0 = -1 + (2 * j) / N, y1 = -1 + (2 * (j + 1)) / N;
        const p00 = proj(x0, y0, fSurf(x0, y0));
        const p10 = proj(x1, y0, fSurf(x1, y0));
        const p11 = proj(x1, y1, fSurf(x1, y1));
        const p01 = proj(x0, y1, fSurf(x0, y1));
        const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
        const isPatch = i === 6 && j === 7;
        const shade = Math.max(0.25, Math.min(1, 0.55 + 0.25 * (1 - (xm * xm + ym * ym) * 0.4)));
        quads.push({
          pts: [p00, p10, p11, p01],
          depth: (p00.depth + p10.depth + p11.depth + p01.depth) / 4,
          fill: isPatch
            ? 'rgba(245, 158, 11, 0.65)'
            : mode === 1
              ? `rgba(${Math.round(70 * shade + 40)}, ${Math.round(135 * shade + 45)}, ${Math.round(210 * shade + 35)}, 0.52)`
              : `rgba(${Math.round(190 * shade + 35)}, ${Math.round(92 * shade + 35)}, ${Math.round(115 * shade + 35)}, 0.50)`,
          stroke: isPatch ? '#b45309' : 'rgba(42, 54, 110, 0.26)',
          lw: isPatch ? 1.8 : 0.7
        });
      }
    }
    quads.sort((a, b) => a.depth - b.depth);
    quads.forEach((q) => {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(q.pts[k].x, q.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      ctx.strokeStyle = q.stroke;
      ctx.lineWidth = q.lw;
      ctx.stroke();
    });

    // Sample point P0 = (0.12, 0.25, f(0.12, 0.25))
    const x0 = 0.12, y0 = 0.25, z0 = fSurf(x0, y0);
    const fx = -0.84 * x0;
    const fy = -0.84 * y0;
    const pP = proj(x0, y0, z0);

    // Tangent vectors Φ_x = (1, 0, fx) and Φ_y = (0, 1, fy) scaled by 0.65
    const pTx = proj(x0 + 0.65, y0, z0 + 0.65 * fx);
    const pTy = proj(x0, y0 + 0.65, z0 + 0.65 * fy);
    drawArrow2D(ctx, pP.x, pP.y, pTx.x, pTx.y, '#3333b3', 2.4, 7.5);
    drawArrow2D(ctx, pP.x, pP.y, pTy.x, pTy.y, '#007777', 2.4, 7.5);

    ctx.fillStyle = '#3333b3';
    ctx.font = 'bold 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('Φₓ', pTx.x - 20, pTx.y + 12);
    ctx.fillStyle = '#007777';
    ctx.fillText('Φᵧ', pTy.x + 6, pTy.y + 5);

    // Normal vector n = ±(-fx, -fy, 1) normalized and scaled
    const sign = mode === 1 ? 1 : -1;
    const nx = sign * (-fx), ny = sign * (-fy), nz = sign * 1;
    const nMag = Math.hypot(nx, ny, nz);
    const nLen = 0.92;
    const pNEnd = proj(x0 + (nx / nMag) * nLen, y0 + (ny / nMag) * nLen, z0 + (nz / nMag) * nLen);
    const nCol = mode === 1 ? '#007777' : '#b81d24';
    drawArrow2D(ctx, pP.x, pP.y, pNEnd.x, pNEnd.y, nCol, 3.2, 9.5);

    // Point marker
    ctx.beginPath();
    ctx.arc(pP.x, pP.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#181a24';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Clean badge for normal vector
    const bX = pNEnd.x + 8;
    const bY = pNEnd.y + (mode === 1 ? 2 : 12);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(bX - 4, bY - 14, 118, 20);
    ctx.fillStyle = nCol;
    ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
    ctx.fillText(mode === 1 ? '+Φₓ × Φᵧ (arriba)' : '−Φₓ × Φᵧ (abajo)', bX, bY);

    // Top-left legend
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Parche elemental dS · Orientación normal', 12, 20);
  }

  function updateNormalSlide(modeVal) {
    currentNormMode = Number(modeVal) >= 2 ? 2 : 1;
    const slider = document.getElementById('normal-orient-slider');
    if (slider && Number(slider.value) !== currentNormMode) {
      slider.value = String(currentNormMode);
    }
    const canvas = document.getElementById('surface-normal-3d');
    if (canvas) renderSurfaceNormal3D(canvas, currentNormMode);

    const titleEl = document.getElementById('norm-title');
    const texEl = document.getElementById('norm-formula-tex');
    const pillEl = document.getElementById('norm-pill');
    const statusEl = document.getElementById('normal-orient-status');

    if (currentNormMode === 1) {
      if (titleEl) titleEl.textContent = 'Normal hacia arriba / exterior (+k)';
      if (texEl && global.katex) {
        global.katex.render('\\vec{n} = +(\\Phi_x \\times \\Phi_y) = (-f_x,\\; -f_y,\\; {\\color{#007777}+1})', texEl, { throwOnError: false });
      }
      if (pillEl) { pillEl.className = 'status-pill-inline is-ok'; pillEl.textContent = 'Signo + (apunta hacia arriba)'; }
      if (statusEl) statusEl.textContent = '1 · Normal hacia arriba (+Φ_x × Φ_y)';
    } else {
      if (titleEl) titleEl.textContent = 'Normal hacia abajo / interior (−k)';
      if (texEl && global.katex) {
        global.katex.render('\\vec{n} = -(\\Phi_x \\times \\Phi_y) = (f_x,\\; f_y,\\; {\\color{#b81d24}-1})', texEl, { throwOnError: false });
      }
      if (pillEl) { pillEl.className = 'status-pill-inline is-bad'; pillEl.textContent = 'Signo − (¡invierte signo del flujo!)'; }
      if (statusEl) statusEl.textContent = '2 · Normal hacia abajo (−Φ_x × Φ_y)';
    }
  }

  /* ========================================================================
     3) Slide 7: Interactive 3D Stokes (Open Dome + C) vs Divergence (Closed V)
     ======================================================================== */
  let currentThmMode = 1; // 1 = Stokes (open dome + C), 2 = Divergence (closed hemisphere + lid + V)

  function renderStokesDiv3D(canvas, mode) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 475;
    const h = 325;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.50;
    const cy = h * 0.69;
    const sc = 118;
    const proj = (x, y, z) => ({
      x: cx - x * 0.60 * sc + y * 0.86 * sc,
      y: cy + x * 0.32 * sc + y * 0.22 * sc - z * 0.94 * sc,
      depth: x * 0.65 + y * 0.45 + z * 0.1
    });

    const pO = proj(0, 0, 0);

    // Subtle axes
    const axX = proj(1.48, 0, 0);
    const axY = proj(0, 1.54, 0);
    const axZ = proj(0, 0, 1.48);
    drawArrow2D(ctx, pO.x, pO.y, axX.x, axX.y, '#9aa0b8', 1.3, 6);
    drawArrow2D(ctx, pO.x, pO.y, axY.x, axY.y, '#9aa0b8', 1.3, 6);
    drawArrow2D(ctx, pO.x, pO.y, axZ.x, axZ.y, '#9aa0b8', 1.3, 6);
    ctx.fillStyle = '#525770';
    ctx.font = 'italic 700 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', axX.x - 13, axX.y + 10);
    ctx.fillText('y', axY.x + 5, axY.y + 5);
    ctx.fillText('z', axZ.x - 14, axZ.y + 5);

    // Base disk z = 0: dashed/open in Stokes, SOLID closed lid in Divergence!
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const p = proj(Math.cos(a), Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    if (mode === 1) {
      ctx.fillStyle = 'rgba(184, 29, 36, 0.06)';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0, 119, 119, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#006666';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }

    // Painter-sorted upper hemisphere dome z >= 0
    const Nth = 28, Nph = 8;
    const polys = [];
    for (let j = 0; j < Nph; j++) {
      const ph0 = (j / Nph) * (Math.PI / 2);
      const ph1 = ((j + 1) / Nph) * (Math.PI / 2);
      for (let i = 0; i < Nth; i++) {
        const t0 = (i / Nth) * Math.PI * 2;
        const t1 = ((i + 1) / Nth) * Math.PI * 2;
        const sp = (ph, th) => proj(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph));
        const a = sp(ph0, t0), b = sp(ph0, t1), c = sp(ph1, t1), d = sp(ph1, t0);
        const pm = (ph0 + ph1) / 2, tm = (t0 + t1) / 2;
        const shade = Math.max(0.25, Math.min(1, 0.45 + 0.35 * Math.sin(pm) * Math.sin(tm) + 0.45 * Math.cos(pm)));
        polys.push({
          pts: [a, b, c, d],
          depth: (a.depth + b.depth + c.depth + d.depth) / 4,
          fill: mode === 1
            ? `rgba(${Math.round(70 + 60 * shade)}, ${Math.round(80 + 70 * shade)}, ${Math.round(188 + 55 * shade)}, 0.56)`
            : `rgba(${Math.round(25 + 35 * shade)}, ${Math.round(120 + 62 * shade)}, ${Math.round(125 + 62 * shade)}, 0.58)`,
          stroke: mode === 1 ? 'rgba(42, 42, 130, 0.24)' : 'rgba(0, 90, 90, 0.24)'
        });
      }
    }
    polys.sort((p, q) => p.depth - q.depth);
    polys.forEach((poly) => {
      ctx.beginPath();
      ctx.moveTo(poly.pts[0].x, poly.pts[0].y);
      for (let k = 1; k < 4; k++) ctx.lineTo(poly.pts[k].x, poly.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = poly.fill;
      ctx.fill();
      ctx.strokeStyle = poly.stroke;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    });

    if (mode === 1) {
      // STOKES: Bold crimson boundary curve C with CCW direction arrows + single top normal n̂
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const p = proj(Math.cos(a), Math.sin(a), 0);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // CCW arrows along boundary C at theta = 0.35 and theta = 3.5
      [0.45, 3.6].forEach((ang) => {
        const p1 = proj(Math.cos(ang), Math.sin(ang), 0);
        const p2 = proj(Math.cos(ang + 0.26), Math.sin(ang + 0.26), 0);
        drawArrow2D(ctx, p1.x, p1.y, p2.x, p2.y, '#b81d24', 3.0, 9);
      });

      // Normal n̂ at dome apex (right-hand rule)
      const pTop = proj(0, 0, 1.0);
      const pTopEnd = proj(0, 0, 1.44);
      drawArrow2D(ctx, pTop.x, pTop.y, pTopEnd.x, pTopEnd.y, '#007777', 3.0, 9);
      drawHatLetter(ctx, 'n', '(mano derecha)', pTopEnd.x + 8, pTopEnd.y + 8, '#006666', 14.5);

      const pCLbl = proj(0.95, 0.72, 0);
      ctx.fillStyle = '#b81d24';
      ctx.font = 'italic 700 18px "STIX Two Text", Georgia, serif';
      ctx.fillText('Borde C', pCLbl.x + 10, pCLbl.y + 10);

      ctx.fillStyle = '#1b1e68';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.fillText('Superficie ABIERTA S (sin tapa) + borde C', 12, 20);
    } else {
      // DIVERGENCE: Outward normals on dome AND downward normal on bottom lid!
      const normals = [
        { p: [0, 0, 1], d: [0, 0, 0.42] },
        { p: [0, 0.86, 0.5], d: [0, 0.38, 0.22] },
        { p: [0.82, -0.32, 0.48], d: [0.36, -0.14, 0.21] },
        { p: [0, -0.86, 0.5], d: [0, -0.38, 0.22] },
        { p: [0.1, 0.1, 0], d: [0, 0, -0.46] } // Bottom lid outward normal = -k!
      ];
      normals.forEach((nv) => {
        const a = proj(nv.p[0], nv.p[1], nv.p[2]);
        const b = proj(nv.p[0] + nv.d[0], nv.p[1] + nv.d[1], nv.p[2] + nv.d[2]);
        drawArrow2D(ctx, a.x, a.y, b.x, b.y, '#b81d24', 2.6, 8);
      });

      const pV = proj(0, 0, 0.45);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(pV.x - 16, pV.y - 16, 32, 24);
      ctx.fillStyle = '#005555';
      ctx.font = 'italic 700 21px "STIX Two Text", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('V', pV.x, pV.y + 3);
      ctx.textAlign = 'left';

      const pLid = proj(0.1, 0.1, -0.46);
      ctx.fillStyle = '#b81d24';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      const lidPre = 'Tapa cerrada (';
      ctx.fillText(lidPre, pLid.x + 8, pLid.y + 4);
      const nX = pLid.x + 8 + ctx.measureText(lidPre).width;
      drawHatLetter(ctx, 'n', '= −k)', nX, pLid.y + 4, '#b81d24', 13.5);

      ctx.fillStyle = '#006666';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.fillText('Superficie CERRADA S = domo ∪ tapa → encierra V', 12, 20);
    }
  }

  function updateThmSlide(modeVal) {
    currentThmMode = Number(modeVal) >= 2 ? 2 : 1;
    const slider = document.getElementById('thm-mode-slider');
    if (slider && Number(slider.value) !== currentThmMode) {
      slider.value = String(currentThmMode);
    }
    const canvas = document.getElementById('stokes-div-3d');
    if (canvas) renderStokesDiv3D(canvas, currentThmMode);

    const titleEl = document.getElementById('thm-title');
    const texEl = document.getElementById('thm-formula-tex');
    const pillEl = document.getElementById('thm-pill');
    const cueEl = document.getElementById('thm-cue');
    const statusEl = document.getElementById('thm-mode-status');

    if (currentThmMode === 1) {
      if (titleEl) titleEl.textContent = 'Teorema de Stokes — superficie abierta S + borde C';
      if (texEl && global.katex) {
        global.katex.render('\\displaystyle \\oint_C \\vec{F}\\cdot d\\vec{r} = \\iint_S (\\nabla\\times\\vec{F})\\cdot\\hat{n}\\,dS', texEl, { throwOnError: false });
      }
      if (pillEl) { pillEl.className = 'status-pill-inline is-ok'; pillEl.textContent = 'Geometría: borde 1D (C) ↔ superficie abierta (S)'; }
      if (cueEl) {
        cueEl.innerHTML = 'Úsalo cuando aparece el <strong>rotacional ∇×F</strong> sobre una superficie abierta <em>S</em>, o una <strong>circulación 3D</strong> sobre una curva cerrada <em>C</em>.';
      }
      if (statusEl) statusEl.textContent = '1 · Stokes (cúpula abierta S + borde C)';
    } else {
      if (titleEl) titleEl.textContent = 'Teorema de la Divergencia — superficie cerrada S = ∂V';
      if (texEl && global.katex) {
        global.katex.render('\\displaystyle \\iint_S \\vec{F}\\cdot\\hat{n}\\,dS = \\iiint_V (\\nabla\\cdot\\vec{F})\\,dV', texEl, { throwOnError: false });
      }
      if (pillEl) { pillEl.className = 'status-pill-inline is-ok'; pillEl.textContent = 'Geometría: superficie cerrada (S) ↔ volumen (V)'; }
      if (cueEl) {
        cueEl.innerHTML = 'Úsalo cuando piden <strong>flujo de F</strong> por una superficie <strong>cerrada</strong> (o abierta que puedes cerrar con una tapa plana fácil y luego restar).';
      }
      if (statusEl) statusEl.textContent = '2 · Divergencia (cerrada S encierra V)';
    }
  }

  global.DeckSliders = [
    {
      id: 'normalOrient',
      elementId: 'normal-orient-slider',
      label: 'Orientación normal (1: Arriba +k | 2: Abajo −k)',
      min: 1,
      max: 2,
      step: 1,
      prefix: 'Modo ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentNormMode,
      formatValue: (v) => (Number(v) >= 2 ? '2 · Normal abajo (−k)' : '1 · Normal arriba (+k)'),
      onChange: (val) => updateNormalSlide(val)
    },
    {
      id: 'thmMode',
      elementId: 'thm-mode-slider',
      label: 'Teorema 3D (1: Stokes | 2: Divergencia)',
      min: 1,
      max: 2,
      step: 1,
      prefix: 'Modo ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentThmMode,
      formatValue: (v) => (Number(v) >= 2 ? '2 · Divergencia (cerrada V)' : '1 · Stokes (abierta + C)'),
      onChange: (val) => updateThmSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderSurfaceNormal3D,
    renderStokesDiv3D
  };
})(window);
