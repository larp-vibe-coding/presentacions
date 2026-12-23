/* ==========================================================================
   MAT00225 (Clases 7, 8 y 9) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 2: Tangent Plane Pi with tangent lines L1 & L2 (Clase 7 pp. 4-6)
   3) Slide 4: Interactive Differentiability Local Approximation & Error |E|/r
      with phone-synced slider for neighborhood radius r -> 0 (Clase 8 pp. 8-10)
   4) Slide 6: Non-continuous surface with detached plane (Clase 9 p. 9)
   5) Slide 8: Interactive Unit-Circle Directional Derivative (Clase 9 p. 15)
      with phone-synced slider for angle theta in [0°, 360°]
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

  // Right-handed 3D projector (+x down-left, +y down-right, +z straight up)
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

  // Draws italic "v" with a crisp geometric vector arrow above it (zero missing glyphs)
  function drawVecSymbol(ctx, x, y, color, fontSize) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `italic 700 ${fontSize}px "STIX Two Text", Georgia, serif`;
    ctx.fillText('v', x, y);
    const arrowY = y - fontSize * 0.78;
    const xStart = x - 0.5;
    const xEnd = x + fontSize * 0.58;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(xStart, arrowY);
    ctx.lineTo(xEnd, arrowY);
    ctx.moveTo(xEnd - 3, arrowY - 2.2);
    ctx.lineTo(xEnd, arrowY);
    ctx.lineTo(xEnd - 3, arrowY + 2.2);
    ctx.stroke();
    ctx.restore();
  }

  // Shared helper to draw base grid, smooth bump surface, and axes (matching Clases 7–9)
  function drawBumpBase(ctx, project, bumpFn, lim, zScale, opts) {
    const gridSteps = [-1.5, -1.0, -0.5, 0.5, 1.0, 1.5];
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(130, 138, 162, 0.36)';
    ctx.lineWidth = 0.95;
    gridSteps.forEach((v) => {
      const a1 = project(v, -lim - 0.15, 0);
      const a2 = project(v, lim + 0.15, 0);
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
      const b1 = project(-lim - 0.15, v, 0);
      const b2 = project(lim + 0.15, v, 0);
      ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
    });
    ctx.restore();

    const origin = project(0, 0, 0);
    const zBot = project(0, 0, -0.45 * zScale);
    ctx.strokeStyle = '#2a2d3d';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(zBot.x, zBot.y); ctx.lineTo(origin.x, origin.y); ctx.stroke();

    // Build bump surface quads
    const N = 18;
    const quads = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x0 = -lim + (2 * lim * i) / N;
        const x1 = -lim + (2 * lim * (i + 1)) / N;
        const y0 = -lim + (2 * lim * j) / N;
        const y1 = -lim + (2 * lim * (j + 1)) / N;
        const z00 = bumpFn(x0, y0);
        const z10 = bumpFn(x1, y0);
        const z11 = bumpFn(x1, y1);
        const z01 = bumpFn(x0, y1);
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
      const shade = Math.max(0, Math.min(1, (q.zAvg - 0.15) / 1.05));
      const r = Math.round(234 - shade * 24);
      const g = Math.round(218 - shade * 30);
      const b = Math.round(196 - shade * 32);
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.62)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(105, 86, 68, 0.28)';
      ctx.lineWidth = 0.72;
      ctx.stroke();
    });

    // Positive x, y axes
    const xPos = project(lim + 0.28, 0, 0);
    const yPos = project(0, lim + 0.28, 0);
    drawArrow2D(ctx, origin.x, origin.y, xPos.x, xPos.y, '#181a24', 1.9, 8);
    drawArrow2D(ctx, origin.x, origin.y, yPos.x, yPos.y, '#181a24', 1.9, 8);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', xPos.x - 14, xPos.y + 15);
    ctx.fillText('y', yPos.x + 8, yPos.y + 11);

    if (opts && opts.drawZTop) {
      const zTop = project(0, 0, opts.zTopVal * zScale);
      drawArrow2D(ctx, origin.x, origin.y, zTop.x, zTop.y, '#181a24', 1.9, 8);
      ctx.fillText('z', zTop.x + 8, zTop.y + 6);
    }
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
     2) Slide 2: Tangent Plane Pi + Crossing Tangent Lines L1, L2 (Clase 7 p. 6)
     ======================================================================== */
  function renderTangentPlane3D(canvas) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 540;
    const h = 420;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createOctantProjector(w * 0.50, h * 0.67, 110, 44, 24);
    const zScale = 1.05;
    const lim = 1.50;
    const bump = (x, y) => 0.18 + 0.96 * Math.exp(-1.15 * (x * x + y * y));

    drawBumpBase(ctx, project, bump, lim, zScale, { drawZTop: false });

    const zPeak = bump(0, 0);

    // Translucent cyan tangent plane Pi at z = zPeak
    const ps = 1.48;
    const pl = [
      project(-ps, -ps, zPeak * zScale),
      project(ps, -ps, zPeak * zScale),
      project(ps, ps, zPeak * zScale),
      project(-ps, ps, zPeak * zScale)
    ];
    ctx.beginPath();
    ctx.moveTo(pl[0].x, pl[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pl[i].x, pl[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(116, 214, 218, 0.36)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 132, 145, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Subtle plane grid lines on Pi
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 128, 140, 0.18)';
    ctx.lineWidth = 0.8;
    [-0.9, -0.45, 0.45, 0.9].forEach((v) => {
      const a1 = project(v, -ps, zPeak * zScale);
      const a2 = project(v, ps, zPeak * zScale);
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
      const b1 = project(-ps, v, zPeak * zScale);
      const b2 = project(ps, v, zPeak * zScale);
      ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
    });
    ctx.restore();

    // Label Pi
    const pPi = project(1.15, -1.18, zPeak * zScale);
    ctx.fillStyle = '#0b5961';
    ctx.font = '700 22px "STIX Two Text", Georgia, serif';
    ctx.fillText('Π', pPi.x - 16, pPi.y + 8);

    // Upper z-axis & normal vector n (in indigo)
    const pSurf = project(0, 0, zPeak * zScale);
    const zTop = project(0, 0, 1.88 * zScale);
    const pOrig = project(0, 0, 0);

    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#40455a';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pOrig.x, pOrig.y); ctx.lineTo(pSurf.x, pSurf.y); ctx.stroke();
    ctx.restore();

    drawArrow2D(ctx, pSurf.x, pSurf.y, zTop.x, zTop.y, '#181a24', 1.8, 8);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('z', zTop.x + 8, zTop.y + 6);

    // Highlight normal vector n pointing upward from tangent point
    const pNormEnd = project(0, 0, (zPeak + 0.56) * zScale);
    drawArrow2D(ctx, pSurf.x, pSurf.y, pNormEnd.x, pNormEnd.y, '#3333b3', 2.8, 9);
    ctx.fillStyle = '#3333b3';
    ctx.font = 'italic 700 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('n', pNormEnd.x + 10, pNormEnd.y + 12);
    // Tiny vector bar over n
    ctx.strokeStyle = '#3333b3';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pNormEnd.x + 9, pNormEnd.y - 1);
    ctx.lineTo(pNormEnd.x + 20, pNormEnd.y - 1);
    ctx.moveTo(pNormEnd.x + 17, pNormEnd.y - 3.2);
    ctx.lineTo(pNormEnd.x + 20, pNormEnd.y - 1);
    ctx.lineTo(pNormEnd.x + 17, pNormEnd.y + 1.2);
    ctx.stroke();

    // Crossing tangent lines L1 (parallel to y) and L2 (parallel to x)
    const L1a = project(0, -1.72, zPeak * zScale);
    const L1b = project(0, 1.72, zPeak * zScale);
    const L2a = project(-1.72, 0, zPeak * zScale);
    const L2b = project(1.72, 0, zPeak * zScale);

    ctx.strokeStyle = '#14161f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(L1a.x, L1a.y); ctx.lineTo(L1b.x, L1b.y);
    ctx.moveTo(L2a.x, L2a.y); ctx.lineTo(L2b.x, L2b.y);
    ctx.stroke();

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 18px "STIX Two Text", Georgia, serif';
    ctx.fillText('ℒ₁', L1a.x - 16, L1a.y - 6);
    ctx.fillText('ℒ₂', L2a.x + 6, L2a.y - 6);

    // Red point (a, b, f(a, b))
    ctx.beginPath();
    ctx.arc(pSurf.x, pSurf.y, 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#c81d25';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Clean pill for (a, b, f(a, b))
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(pSurf.x + 14, pSurf.y - 14, 96, 22);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 600 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('(a, b, f(a, b))', pSurf.x + 19, pSurf.y + 2);
  }

  /* ========================================================================
     3) Slide 4: Interactive Differentiability Neighborhood r -> 0 (Clase 8 p. 10)
     ======================================================================== */
  let currentDiffR = 0.85;

  function renderDiffApprox3D(canvas, rVal) {
    if (!canvas) return { err: 0, ratio: 0 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 580;
    const h = 352;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createOctantProjector(w * 0.49, h * 0.69, 108, 43, 23);
    const zScale = 1.05;
    const lim = 1.52;

    // Smooth dome centered at (0,0): f(0,0) = 1.15, fx(0,0) = fy(0,0) = 0 -> tangent plane z = 1.15
    const f = (x, y) => 0.18 + 0.97 * Math.exp(-0.92 * (x * x + y * y));
    const z0 = f(0, 0);

    drawBumpBase(ctx, project, f, lim, zScale, { drawZTop: false });

    // Blue disk U_(a,b) of radius rVal on xy-plane z = 0
    ctx.beginPath();
    for (let k = 0; k <= 48; k++) {
      const ang = (2 * Math.PI * k) / 48;
      const p = project(rVal * Math.cos(ang), rVal * Math.sin(ang), 0);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(46, 98, 198, 0.30)';
    ctx.fill();
    ctx.strokeStyle = '#2552a8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Blue spherical cap on surface over U_(a,b) (matching Clase 8 p. 10!)
    const rRings = 6;
    const rSegs = 24;
    for (let ir = 0; ir < rRings; ir++) {
      const ra = (rVal * ir) / rRings;
      const rb = (rVal * (ir + 1)) / rRings;
      const za = f(ra, 0) * zScale;
      const zb = f(rb, 0) * zScale;
      for (let is = 0; is < rSegs; is++) {
        const a0 = (2 * Math.PI * is) / rSegs;
        const a1 = (2 * Math.PI * (is + 1)) / rSegs;
        const p00 = project(ra * Math.cos(a0), ra * Math.sin(a0), za);
        const p10 = project(rb * Math.cos(a0), rb * Math.sin(a0), zb);
        const p11 = project(rb * Math.cos(a1), rb * Math.sin(a1), zb);
        const p01 = project(ra * Math.cos(a1), ra * Math.sin(a1), za);
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 108, 206, 0.45)';
        ctx.fill();
      }
    }

    // Translucent cyan tangent plane Pi at z = z0
    const ps = 1.48;
    const pl = [
      project(-ps, -ps, z0 * zScale),
      project(ps, -ps, z0 * zScale),
      project(ps, ps, z0 * zScale),
      project(-ps, ps, z0 * zScale)
    ];
    ctx.beginPath();
    ctx.moveTo(pl[0].x, pl[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pl[i].x, pl[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(116, 214, 218, 0.34)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 132, 145, 0.52)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Label Pi
    const pPi = project(1.18, -1.16, z0 * zScale);
    ctx.fillStyle = '#0b5961';
    ctx.font = '700 20px "STIX Two Text", Georgia, serif';
    ctx.fillText('Π', pPi.x - 14, pPi.y + 8);

    // Dashed center rod + upper z-axis
    const pOrig = project(0, 0, 0);
    const pTop = project(0, 0, z0 * zScale);
    const zTop = project(0, 0, 1.78 * zScale);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#383d54';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pOrig.x, pOrig.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();
    ctx.restore();
    drawArrow2D(ctx, pTop.x, pTop.y, zTop.x, zTop.y, '#181a24', 1.8, 8);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('z', zTop.x + 8, zTop.y + 6);

    // Highlight error segment |E(x,y)| on rim of disk in screen-right direction (-0.4, 0.9165)
    const dirX = -0.35;
    const dirY = Math.sqrt(1 - dirX * dirX);
    const ex = rVal * dirX;
    const ey = rVal * dirY;
    const zSurfRim = f(ex, ey);
    const absErr = Math.abs(z0 - zSurfRim);
    const ratio = rVal > 1e-6 ? absErr / rVal : 0;

    const pRimBase = project(ex, ey, 0);
    const pRimSurf = project(ex, ey, zSurfRim * zScale);
    const pRimPlane = project(ex, ey, z0 * zScale);

    // Radius line on xy-plane
    ctx.strokeStyle = '#2552a8';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(pOrig.x, pOrig.y); ctx.lineTo(pRimBase.x, pRimBase.y); ctx.stroke();

    // Dashed projection from rim to surface
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = '#737994';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(pRimBase.x, pRimBase.y); ctx.lineTo(pRimSurf.x, pRimSurf.y); ctx.stroke();
    ctx.restore();

    // Crimson vertical error bar |E| between surface and tangent plane Pi!
    ctx.strokeStyle = '#c81d25';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(pRimSurf.x, pRimSurf.y); ctx.lineTo(pRimPlane.x, pRimPlane.y); ctx.stroke();

    ctx.beginPath(); ctx.arc(pRimSurf.x, pRimSurf.y, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#2552a8'; ctx.fill();
    ctx.beginPath(); ctx.arc(pRimPlane.x, pRimPlane.y, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#c81d25'; ctx.fill();

    // Label |E| next to crimson bar
    if (absErr > 0.04) {
      const midEY = (pRimSurf.y + pRimPlane.y) / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(pRimPlane.x + 8, midEY - 11, 46, 20);
      ctx.fillStyle = '#b81d24';
      ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
      ctx.fillText('|E|', pRimPlane.x + 15, midEY + 4);
    }

    // Blue base dot + U_(a,b) pill
    ctx.beginPath(); ctx.arc(pOrig.x, pOrig.y, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#2552a8'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(pOrig.x - 24, pOrig.y + 11, 52, 20);
    ctx.fillStyle = '#1d3268';
    ctx.font = 'italic 700 13.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('U(a,b)', pOrig.x - 19, pOrig.y + 25);

    // Red dot at (a, b, f(a, b))
    ctx.beginPath(); ctx.arc(pTop.x, pTop.y, 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#c81d25'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();

    return { err: absErr, ratio };
  }

  function updateDiffSlide(rVal) {
    currentDiffR = Math.max(0.10, Math.min(1.10, Number(rVal)));
    const slider = document.getElementById('diff-r-slider');
    if (slider && Math.abs(Number(slider.value) - currentDiffR) > 1e-6) {
      slider.value = currentDiffR.toFixed(2);
    }
    const canvas = document.getElementById('diff-surface-3d');
    const res = canvas ? renderDiffApprox3D(canvas, currentDiffR) : { err: 0, ratio: 0 };

    const statusEl = document.getElementById('diff-r-status');
    if (statusEl) {
      const rStr = currentDiffR.toFixed(2);
      const eStr = res.err.toFixed(3);
      const qStr = res.ratio.toFixed(2);
      const tex = `r = ${rStr},\\; |E| \\approx ${eStr} \\implies \\frac{|E|}{r} \\approx ${qStr}${currentDiffR <= 0.20 ? ' \\to 0' : ''}`;
      if (global.katex) {
        global.katex.render(tex, statusEl, { throwOnError: false });
      } else {
        statusEl.textContent = `r = ${rStr}, |E|/r ≈ ${qStr}`;
      }
    }
  }

  /* ========================================================================
     4) Slide 6: Non-continuous surface with floating plane (Clase 9 p. 9)
     ======================================================================== */
  function renderNonContSurface3D(canvas) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 490;
    const h = 360;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Slightly lower elevation to clearly show the vertical gap between bump & floating plane (Clase 9 p. 9!)
    const project = createOctantProjector(w * 0.50, h * 0.77, 102, 42, 13);
    const zScale = 1.05;
    const lim = 1.45;
    const bump = (x, y) => 0.14 + 0.88 * Math.exp(-1.55 * (x * x + y * y));

    drawBumpBase(ctx, project, bump, lim, zScale, { drawZTop: false });

    const zPeak = bump(0, 0);
    const zFloat = zPeak + 0.44; // detached floating plane height!

    // Hollow hole at surface peak
    const pPeak = project(0, 0, zPeak * zScale);
    const pFloat = project(0, 0, zFloat * zScale);
    const zTop = project(0, 0, (zFloat + 0.62) * zScale);

    // Vertical stem showing discontinuity jump
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(pPeak.x, pPeak.y); ctx.lineTo(pFloat.x, pFloat.y); ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(pPeak.x, pPeak.y, 4.8, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#5c4b3c';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Detached floating cyan plane at zFloat
    const ps = 1.42;
    const pl = [
      project(-ps, -ps, zFloat * zScale),
      project(ps, -ps, zFloat * zScale),
      project(ps, ps, zFloat * zScale),
      project(-ps, ps, zFloat * zScale)
    ];
    ctx.beginPath();
    ctx.moveTo(pl[0].x, pl[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pl[i].x, pl[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(116, 214, 218, 0.44)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 132, 145, 0.50)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Upper z-axis
    drawArrow2D(ctx, pFloat.x, pFloat.y, zTop.x, zTop.y, '#181a24', 1.9, 8);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('z', zTop.x + 8, zTop.y + 6);

    // Floating red dot f(a,b) detached from surface
    ctx.beginPath();
    ctx.arc(pFloat.x, pFloat.y, 6.5, 0, 2 * Math.PI);
    ctx.fillStyle = '#c81d25';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Clear annotation of the gap
    ctx.fillStyle = '#b81d24';
    ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
    ctx.fillText('¡Salto! El plano NO toca la superficie', pFloat.x + 14, pFloat.y + 24);
  }

  /* ========================================================================
     5) Slide 8: Interactive Unit-Circle Directional Derivative (Clase 9 p. 15)
     ======================================================================== */
  let currentDirTheta = 45;

  function renderDirCircle2D(canvas, deg) {
    if (!canvas) return { v1: 0.707, v2: 0.707, val: 0 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 440;
    const h = 355;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.47;
    const cy = h * 0.53;
    const R = 116;

    const rad = (deg * Math.PI) / 180;
    const v1 = Math.cos(rad);
    const v2 = Math.sin(rad);

    // Subtle unit-circle interior tint
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(244, 245, 253, 0.75)';
    ctx.fill();
    ctx.strokeStyle = '#252940';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Coordinate axes with arrows (matching Clase 9 p. 15)
    drawArrow2D(ctx, cx - R - 34, cy, cx + R + 34, cy, '#181a24', 1.6, 7);
    drawArrow2D(ctx, cx + R + 34, cy, cx - R - 34, cy, '#181a24', 1.6, 7);
    drawArrow2D(ctx, cx, cy + R + 30, cx, cy - R - 32, '#181a24', 1.6, 7);
    drawArrow2D(ctx, cx, cy - R - 32, cx, cy + R + 30, '#181a24', 1.6, 7);

    // Axis ticks "1"
    ctx.fillStyle = '#181a24';
    ctx.font = '600 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('1', cx + R + 5, cy - 7);
    ctx.fillText('1', cx - 15, cy - R - 6);

    // Axis derivative labels ∂f/∂x (below right arrow) and ∂f/∂y (left of top arrow)
    ctx.fillStyle = '#3333b3';
    ctx.font = 'bold 14.5px "Source Sans 3", sans-serif';
    ctx.fillText('∂f/∂x (a,b)', cx + R + 4, cy + 24);
    ctx.fillText('∂f/∂y (a,b)', cx - 84, cy - R - 18);

    // Angle arc theta
    if (deg > 0 && deg < 360) {
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, -rad, true);
      ctx.strokeStyle = '#007777';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Tip of unit vector v = (v1, v2)
    const tx = cx + R * v1;
    const ty = cy - R * v2;
    const isCardinal = Math.abs(v1) < 0.05 || Math.abs(v2) < 0.05;

    if (!isCardinal) {
      // Dashed component projections v1 (x-axis) & v2 (y-axis)
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#50587a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty); ctx.lineTo(tx, cy);
      ctx.moveTo(tx, ty); ctx.lineTo(cx, ty);
      ctx.stroke();
      ctx.restore();

      // Highlight v1 & v2 component segments along axes
      ctx.strokeStyle = '#3333b3';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, cy); ctx.stroke();

      ctx.strokeStyle = '#007777';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, ty); ctx.stroke();

      // Component labels v1, v2
      if (Math.abs(v1) > 0.24) {
        ctx.fillStyle = '#3333b3';
        ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
        ctx.fillText('v₁', cx + (R * v1) / 2 - 6, cy + (v2 >= 0 ? 18 : -8));
      }
      if (Math.abs(v2) > 0.24) {
        ctx.fillStyle = '#007777';
        ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
        ctx.fillText('v₂', cx + (v1 >= 0 ? -24 : 9), cy - (R * v2) / 2 + 5);
      }
    }

    // Crimson unit vector v
    drawArrow2D(ctx, cx, cy, tx, ty, '#b81d24', 2.9, 10);

    // Draw vector symbol v cleanly offset from axis/vector
    let vxLbl = cx + R * 0.54 * v1 - 15 * v2 - 4;
    let vyLbl = cy - R * 0.54 * v2 - 15 * v1 + 5;
    if (deg === 0 || deg === 360) { vxLbl = cx + R * 0.52 - 4; vyLbl = cy - 12; }
    else if (deg === 90) { vxLbl = cx + 12; vyLbl = cy - R * 0.52 + 5; }
    else if (deg === 180) { vxLbl = cx - R * 0.52 - 4; vyLbl = cy - 12; }
    else if (deg === 270) { vxLbl = cx + 12; vyLbl = cy + R * 0.52 + 5; }
    drawVecSymbol(ctx, vxLbl, vyLbl, '#b81d24', 17);

    // Tip label ∂f/∂v(a,b) with measured text width (zero gap) and collision-free cardinal placement
    ctx.font = 'bold 14px "Source Sans 3", sans-serif';
    const prefix = '∂f/∂';
    const pw = ctx.measureText(prefix).width;
    const boxW = pw + 22;

    let bx;
    let by;
    if (deg === 0 || deg === 360) {
      bx = tx - 20;
      by = ty - 26;
    } else if (deg === 90) {
      bx = tx + 14;
      by = ty + 6;
    } else if (deg === 180) {
      bx = tx - 14;
      by = ty - 24;
    } else if (deg === 270) {
      bx = tx + 14;
      by = ty + 4;
    } else {
      const lx = cx + (R + 28) * v1;
      const ly = cy - (R + 22) * v2;
      bx = Math.max(6, Math.min(w - boxW - 6, lx - boxW / 2));
      by = Math.max(18, Math.min(h - 14, ly));
    }
    bx = Math.max(6, Math.min(w - boxW - 6, bx));
    by = Math.max(18, Math.min(h - 14, by));

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(bx, by - 14, boxW, 20);
    ctx.fillStyle = '#b81d24';
    ctx.font = 'bold 14px "Source Sans 3", sans-serif';
    ctx.fillText(prefix, bx + 5, by + 1);
    drawVecSymbol(ctx, bx + 5 + pw + 1, by + 1, '#b81d24', 14.5);

    // Origin dot
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#181a24'; ctx.fill();

    return { v1, v2 };
  }

  function updateDirCircleSlide(deg) {
    currentDirTheta = ((Math.round(Number(deg)) % 360) + 360) % 360;
    if (Number(deg) === 360) currentDirTheta = 360;

    const slider = document.getElementById('dir-theta-slider');
    if (slider && Number(slider.value) !== currentDirTheta) {
      slider.value = String(currentDirTheta);
    }

    const canvas = document.getElementById('dir-circle-2d');
    const { v1, v2 } = canvas ? renderDirCircle2D(canvas, currentDirTheta) : { v1: 0.71, v2: 0.71 };

    const statusEl = document.getElementById('dir-theta-status');
    if (statusEl) {
      const c1 = Math.abs(v1) < 1e-4 ? '0' : v1.toFixed(2);
      const c2 = Math.abs(v2) < 1e-4 ? '0' : v2.toFixed(2);
      let tex = '';
      if (currentDirTheta === 0 || currentDirTheta === 360) {
        tex = `\\theta = ${currentDirTheta}^\\circ \\implies \\vec{v}=(1,0) \\implies \\tfrac{\\partial f}{\\partial\\vec{v}} = \\tfrac{\\partial f}{\\partial x}`;
      } else if (currentDirTheta === 90) {
        tex = `\\theta = 90^\\circ \\implies \\vec{v}=(0,1) \\implies \\tfrac{\\partial f}{\\partial\\vec{v}} = \\tfrac{\\partial f}{\\partial y}`;
      } else if (currentDirTheta === 180) {
        tex = `\\theta = 180^\\circ \\implies \\vec{v}=(-1,0) \\implies \\tfrac{\\partial f}{\\partial\\vec{v}} = -\\tfrac{\\partial f}{\\partial x}`;
      } else if (currentDirTheta === 270) {
        tex = `\\theta = 270^\\circ \\implies \\vec{v}=(0,-1) \\implies \\tfrac{\\partial f}{\\partial\\vec{v}} = -\\tfrac{\\partial f}{\\partial y}`;
      } else {
        tex = `\\theta = ${currentDirTheta}^\\circ \\implies \\vec{v}=(${c1},\\, ${c2})`;
      }
      if (global.katex) {
        global.katex.render(tex, statusEl, { throwOnError: false });
      } else {
        statusEl.textContent = `θ = ${currentDirTheta}°`;
      }
    }
  }

  // Render static 3D canvases on load alongside cover paraboloid
  global.addEventListener('load', () => {
    renderTangentPlane3D(document.getElementById('tangent-plane-3d'));
    renderNonContSurface3D(document.getElementById('noncont-plane-3d'));
  });

  // Register interactive phone-synced sliders with shared/app.js
  global.DeckSliders = [
    {
      id: 'diffR',
      elementId: 'diff-r-slider',
      label: 'Entorno de aproximación (Radio r)',
      min: 0.10,
      max: 1.10,
      step: 0.05,
      prefix: 'r = ',
      decimals: 2,
      autoAdvanceStep: 1,
      getValue: () => currentDiffR,
      formatValue: (v) => `r = ${Number(v).toFixed(2)}`,
      onChange: (val) => updateDiffSlide(val)
    },
    {
      id: 'dirTheta',
      elementId: 'dir-theta-slider',
      label: 'Dirección unitaria (Ángulo θ)',
      min: 0,
      max: 360,
      step: 15,
      prefix: 'θ = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentDirTheta,
      formatValue: (v) => `θ = ${Math.round(Number(v))}°`,
      onChange: (val) => updateDirCircleSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderTangentPlane3D,
    renderDiffApprox3D,
    renderNonContSurface3D,
    renderDirCircle2D
  };
})(window);
