/* ==========================================================================
   MAT00225 (Clases 17 y 18) — Procedural 3D Mathematical Diagrams (Canvas)
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive 3D Riemann Prisms under z = f(x,y) on [0,1]x[0,1]
      with phone-synced subdivisions slider N in [2, 10] (Clase 17 p. 13)
   3) Slide 5: Interactive 3D Fubini Slicing of solid S on [a,b]x[c,d]
      sweeping cross-section A(x) (0..5) and A(y) (6..11) (Clase 18 pp. 5-6)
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

  // First-octant right-handed projector (+x down-left, +y down-right, +z straight up)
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

  function drawPoly(ctx, pts, fill, stroke, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1;
      ctx.stroke();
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
      drawPoly(ctx, q.pts, parulaColor(q.zAvg / 1.44), 'rgba(20, 28, 45, 0.45)', 0.75);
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
     2) Slide 3: Interactive 3D Riemann Sums under z = f(x,y) on [0,1]x[0,1]
     ======================================================================== */
  let currentRiemannN = 3;
  // Exact integral of f(x,y) = 0.45 + 0.60 x^2 + 0.45 y^2 + 0.30 xy on [0,1]^2 is 0.8750
  const EXACT_VOL = 0.875;
  const riemannFn = (x, y) => 0.45 + 0.60 * x * x + 0.45 * y * y + 0.30 * x * y;

  function renderRiemann3D(canvas, N) {
    if (!canvas) return EXACT_VOL;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 540;
    const h = 355;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Offset region into [a, b] x [c, d] = [0.25, 1.25] x [0.25, 1.25] visually so axes are super clear
    const project = createOctantProjector(w * 0.45, h * 0.66, 134, 42, 22);
    const offX = 0.28;
    const offY = 0.28;
    const zScale = 0.86;

    // First-octant axes
    const orig = project(0, 0, 0);
    const xEnd = project(1.75, 0, 0);
    const yEnd = project(0, 1.75, 0);
    const zEnd = project(0, 0, 1.88 * zScale);

    drawArrow2D(ctx, orig.x, orig.y, xEnd.x, xEnd.y, '#181a24', 1.8, 8);
    drawArrow2D(ctx, orig.x, orig.y, yEnd.x, yEnd.y, '#181a24', 1.8, 8);
    drawArrow2D(ctx, orig.x, orig.y, zEnd.x, zEnd.y, '#181a24', 1.9, 8);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', xEnd.x - 14, xEnd.y + 15);
    ctx.fillText('y', yEnd.x + 8, yEnd.y + 11);
    ctx.fillText('z', zEnd.x + 8, zEnd.y + 6);
    ctx.font = '600 13.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('0', orig.x - 14, orig.y + 4);

    // Dashed guides to a, b on x-axis and c, d on y-axis
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#6c728a';
    ctx.lineWidth = 1.2;
    const pA0 = project(offX, 0, 0);
    const pB0 = project(offX + 1, 0, 0);
    const p0C = project(0, offY, 0);
    const p0D = project(0, offY + 1, 0);
    const pAC = project(offX, offY, 0);
    const pBC = project(offX + 1, offY, 0);
    const pAD = project(offX, offY + 1, 0);
    const pBD = project(offX + 1, offY + 1, 0);
    ctx.beginPath();
    ctx.moveTo(pA0.x, pA0.y); ctx.lineTo(pAC.x, pAC.y);
    ctx.moveTo(pB0.x, pB0.y); ctx.lineTo(pBC.x, pBC.y);
    ctx.moveTo(p0C.x, p0C.y); ctx.lineTo(pAC.x, pAC.y);
    ctx.moveTo(p0D.x, p0D.y); ctx.lineTo(pAD.x, pAD.y);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#363c54';
    ctx.font = 'italic 600 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('a', pA0.x - 20, pA0.y + 1);
    ctx.fillText('b', pB0.x - 20, pB0.y + 3);
    ctx.fillText('c', p0C.x + 6, p0C.y - 6);
    ctx.fillText('d', p0D.x + 6, p0D.y - 6);

    // Base rectangle R
    drawPoly(ctx, [pAC, pBC, pBD, pAD], 'rgba(218, 206, 190, 0.45)', '#947e68', 1.2);

    // Build N x N prisms sorted far-to-near (painter's order: ascending i + j)
    const dx = 1 / N;
    const dy = 1 / N;
    let riemannSum = 0;

    const prisms = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const u0 = i * dx;
        const u1 = (i + 1) * dx;
        const v0 = j * dy;
        const v1 = (j + 1) * dy;
        const xm = (u0 + u1) / 2;
        const ym = (v0 + v1) / 2;
        const zVal = riemannFn(xm, ym);
        riemannSum += zVal * dx * dy;

        const x0 = offX + u0;
        const x1 = offX + u1;
        const y0 = offY + v0;
        const y1 = offY + v1;
        const depth = project(offX + xm, offY + ym, zVal * 0.5 * zScale).depth;
        prisms.push({ x0, x1, y0, y1, zVal, depth, highlight: i === N - 1 && j === Math.floor(N / 2) });
      }
    }

    prisms.sort((a, b) => a.depth - b.depth);

    prisms.forEach((p) => {
      const z = p.zVal * zScale;
      const b00 = project(p.x0, p.y0, 0);
      const b10 = project(p.x1, p.y0, 0);
      const b11 = project(p.x1, p.y1, 0);
      const b01 = project(p.x0, p.y1, 0);
      const t00 = project(p.x0, p.y0, z);
      const t10 = project(p.x1, p.y0, z);
      const t11 = project(p.x1, p.y1, z);
      const t01 = project(p.x0, p.y1, z);

      const isHi = p.highlight && N <= 6;
      const sideFrontX = isHi ? 'rgba(232, 162, 76, 0.80)' : 'rgba(116, 168, 224, 0.72)';
      const sideFrontY = isHi ? 'rgba(212, 134, 52, 0.85)' : 'rgba(84, 136, 200, 0.76)';
      const topFill = isHi ? 'rgba(250, 204, 124, 0.90)' : 'rgba(166, 206, 246, 0.84)';
      const edgeCol = isHi ? '#9e5408' : 'rgba(38, 72, 128, 0.55)';

      // Visible front faces in first octant: x = x1 face (b10-b11-t11-t10) and y = y1 face (b01-b11-t11-t01)
      drawPoly(ctx, [b10, b11, t11, t10], sideFrontX, edgeCol, 0.9);
      drawPoly(ctx, [b01, b11, t11, t01], sideFrontY, edgeCol, 0.9);
      drawPoly(ctx, [t00, t10, t11, t01], topFill, edgeCol, 1.0);

      // Center sample dot (x*_ij, y*_ij) on the highlighted prism
      if (isHi) {
        const tm = project((p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, z);
        ctx.beginPath();
        ctx.arc(tm.x, tm.y, 3.8, 0, 2 * Math.PI);
        ctx.fillStyle = '#b81d24';
        ctx.fill();
      }
    });

    // Draw smooth crimson-outlined true surface wireframe on top so convergence is unmistakable!
    const M = 10;
    ctx.strokeStyle = 'rgba(184, 29, 36, 0.52)';
    ctx.lineWidth = 1.25;
    for (let i = 0; i <= M; i++) {
      ctx.beginPath();
      for (let j = 0; j <= M; j++) {
        const u = i / M;
        const v = j / M;
        const p = project(offX + u, offY + v, riemannFn(u, v) * zScale);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    for (let j = 0; j <= M; j++) {
      ctx.beginPath();
      for (let i = 0; i <= M; i++) {
        const u = i / M;
        const v = j / M;
        const p = project(offX + u, offY + v, riemannFn(u, v) * zScale);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    // Surface label
    const lblP = project(offX + 0.15, offY + 0.95, riemannFn(0.15, 0.95) * zScale + 0.25);
    ctx.fillStyle = '#9a171e';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('z = f(x, y)', lblP.x + 8, lblP.y - 6);

    return riemannSum;
  }

  function updateRiemannSlide(nVal) {
    currentRiemannN = Math.max(2, Math.min(10, Math.round(Number(nVal))));
    const slider = document.getElementById('riemann-n-slider');
    if (slider && Number(slider.value) !== currentRiemannN) {
      slider.value = String(currentRiemannN);
    }

    const canvas = document.getElementById('riemann-3d');
    const sumVal = canvas ? renderRiemann3D(canvas, currentRiemannN) : EXACT_VOL;

    const statusEl = document.getElementById('riemann-n-status');
    if (statusEl) {
      const blocks = currentRiemannN * currentRiemannN;
      const tex = `N = ${currentRiemannN}\\;(${blocks}\\text{ prismas}) \\implies S_N \\approx ${sumVal.toFixed(4)} \\;(\\text{exacto: } ${EXACT_VOL.toFixed(3)})`;
      if (global.katex) global.katex.render(tex, statusEl, { throwOnError: false });
      else statusEl.textContent = `N = ${currentRiemannN} (${blocks} prismas) → S_N ≈ ${sumVal.toFixed(4)}`;
    }
  }

  /* ========================================================================
     3) Slide 5: Interactive 3D Fubini Slicing A(x) (0..5) & A(y) (6..11)
        Matches exact soft-green solid S from Clase 18 pp. 5–6!
     ======================================================================== */
  let currentFubiniSlice = 2;

  function renderFubini3D(canvas, sliceStep) {
    if (!canvas) return { mode: 'x', frac: 0.4 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 520;
    const h = 352;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createOctantProjector(w * 0.46, h * 0.66, 128, 43, 21);
    const a = 0.28;
    const b = 1.38;
    const c = 0.30;
    const d = 1.40;
    const zScale = 0.85;

    // Smooth curved dome roof over [a,b]x[c,d] matching Clase 18 pp. 5–6
    const f = (x, y) => {
      const u = (x - a) / (b - a);
      const v = (y - c) / (d - c);
      return 0.72 + 0.56 * Math.sin(Math.PI * (0.20 + 0.65 * v)) * (0.75 + 0.35 * (1 - u * u)) + 0.18 * (1 - u);
    };

    const mode = sliceStep <= 5 ? 'x' : 'y';
    const frac = mode === 'x' ? sliceStep / 5 : (sliceStep - 6) / 5;

    // Axes
    const orig = project(0, 0, 0);
    const xEnd = project(1.78, 0, 0);
    const yEnd = project(0, 1.78, 0);
    const zEnd = project(0, 0, 1.85 * zScale);

    drawArrow2D(ctx, orig.x, orig.y, xEnd.x, xEnd.y, '#181a24', 1.8, 8);
    drawArrow2D(ctx, orig.x, orig.y, yEnd.x, yEnd.y, '#181a24', 1.8, 8);
    drawArrow2D(ctx, orig.x, orig.y, zEnd.x, zEnd.y, '#181a24', 1.9, 8);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', xEnd.x - 14, xEnd.y + 15);
    ctx.fillText('y', yEnd.x + 8, yEnd.y + 11);
    ctx.fillText('z', zEnd.x + 8, zEnd.y + 6);

    // Dashed coordinate guides for [a,b] x [c,d]
    const pA0 = project(a, 0, 0);
    const pB0 = project(b, 0, 0);
    const p0C = project(0, c, 0);
    const p0D = project(0, d, 0);
    const pAC = project(a, c, 0);
    const pBC = project(b, c, 0);
    const pAD = project(a, d, 0);
    const pBD = project(b, d, 0);

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#6c728a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pA0.x, pA0.y); ctx.lineTo(pAC.x, pAC.y);
    ctx.moveTo(pB0.x, pB0.y); ctx.lineTo(pBC.x, pBC.y);
    ctx.moveTo(p0C.x, p0C.y); ctx.lineTo(pAC.x, pAC.y);
    ctx.moveTo(p0D.x, p0D.y); ctx.lineTo(pAD.x, pAD.y);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#363c54';
    ctx.font = 'italic 600 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('a', pA0.x - 20, pA0.y + 1);
    ctx.fillText('b', pB0.x - 20, pB0.y + 3);
    ctx.fillText('c', p0C.x + 6, p0C.y - 6);
    ctx.fillText('d', p0D.x + 6, p0D.y - 6);

    // Base floor of solid S
    drawPoly(ctx, [pAC, pBC, pBD, pAD], 'rgba(174, 212, 152, 0.28)', '#6b945c', 1.3);

    // Helper to build a vertical ribbon face of the green solid S
    const drawSideFace = (isConstX, fixedVal, t0, t1, fill, stroke) => {
      const pts = [];
      const steps = 20;
      if (isConstX) {
        pts.push(project(fixedVal, t0, 0));
        pts.push(project(fixedVal, t1, 0));
        for (let k = steps; k >= 0; k--) {
          const yv = t0 + ((t1 - t0) * k) / steps;
          pts.push(project(fixedVal, yv, f(fixedVal, yv) * zScale));
        }
      } else {
        pts.push(project(t0, fixedVal, 0));
        pts.push(project(t1, fixedVal, 0));
        for (let k = steps; k >= 0; k--) {
          const xv = t0 + ((t1 - t0) * k) / steps;
          pts.push(project(xv, fixedVal, f(xv, fixedVal) * zScale));
        }
      }
      drawPoly(ctx, pts, fill, stroke, 1.3);
    };

    // Back faces of green solid S (x = a and y = c)
    drawSideFace(true, a, c, d, 'rgba(148, 198, 128, 0.30)', '#6f9c5d');
    drawSideFace(false, c, a, b, 'rgba(138, 190, 118, 0.32)', '#6f9c5d');

    // Draw the translucent green curved roof z = f(x,y)
    const Nu = 12;
    const Nv = 12;
    const roofQuads = [];
    for (let i = 0; i < Nu; i++) {
      for (let j = 0; j < Nv; j++) {
        const x0 = a + ((b - a) * i) / Nu;
        const x1 = a + ((b - a) * (i + 1)) / Nu;
        const y0 = c + ((d - c) * j) / Nv;
        const y1 = c + ((d - c) * (j + 1)) / Nv;
        const p00 = project(x0, y0, f(x0, y0) * zScale);
        const p10 = project(x1, y0, f(x1, y0) * zScale);
        const p11 = project(x1, y1, f(x1, y1) * zScale);
        const p01 = project(x0, y1, f(x0, y1) * zScale);
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        roofQuads.push({ pts: [p00, p10, p11, p01], depth });
      }
    }
    roofQuads.sort((aQ, bQ) => aQ.depth - bQ.depth);
    roofQuads.forEach((q) => {
      drawPoly(ctx, q.pts, 'rgba(166, 212, 142, 0.34)', 'rgba(84, 130, 68, 0.24)', 0.7);
    });

    // Front faces of green solid S (x = b and y = d) — lighter so inner slice shines clearly!
    drawSideFace(true, b, c, d, 'rgba(154, 202, 132, 0.24)', '#5b8a49');
    drawSideFace(false, d, a, b, 'rgba(144, 194, 122, 0.26)', '#5b8a49');

    // NOW DRAW THE ACTIVE INTERACTIVE CROSS-SECTION SLICE ON TOP FOR MAXIMUM CLARITY!
    if (mode === 'x') {
      const xFix = a + frac * (b - a);
      drawSideFace(true, xFix, c, d, 'rgba(56, 108, 212, 0.44)', '#2249a8');

      // Bold top curve C on the slice
      ctx.strokeStyle = '#19378a';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const yv = c + ((d - c) * k) / 24;
        const pt = project(xFix, yv, f(xFix, yv) * zScale);
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Dashed guide from xFix on x-axis to slice
      const pXAx = project(xFix, 0, 0);
      const pXSlice = project(xFix, c, 0);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#2249a8';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(pXAx.x, pXAx.y); ctx.lineTo(pXSlice.x, pXSlice.y); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(pXAx.x, pXAx.y, 4.2, 0, 2 * Math.PI); ctx.fillStyle = '#2249a8'; ctx.fill();

      // Label A(x) centered inside the blue slice
      const pMid = project(xFix, (c + d) / 2, f(xFix, (c + d) / 2) * 0.46 * zScale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillRect(pMid.x - 22, pMid.y - 12, 44, 21);
      ctx.fillStyle = '#1b398f';
      ctx.font = 'italic 700 15.5px "STIX Two Text", Georgia, serif';
      ctx.fillText('A(x)', pMid.x - 16, pMid.y + 4);
    } else {
      const yFix = c + frac * (d - c);
      drawSideFace(false, yFix, a, b, 'rgba(0, 146, 138, 0.44)', '#006e68');

      // Bold top curve C on the slice
      ctx.strokeStyle = '#005752';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const xv = a + ((b - a) * k) / 24;
        const pt = project(xv, yFix, f(xv, yFix) * zScale);
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Dashed guide from yFix on y-axis to slice
      const pYAx = project(0, yFix, 0);
      const pYSlice = project(a, yFix, 0);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#006e68';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(pYAx.x, pYAx.y); ctx.lineTo(pYSlice.x, pYSlice.y); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(pYAx.x, pYAx.y, 4.2, 0, 2 * Math.PI); ctx.fillStyle = '#006e68'; ctx.fill();

      // Label A(y) centered inside the teal slice
      const pMid = project((a + b) / 2, yFix, f((a + b) / 2, yFix) * 0.46 * zScale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillRect(pMid.x - 22, pMid.y - 12, 44, 21);
      ctx.fillStyle = '#005c57';
      ctx.font = 'italic 700 15.5px "STIX Two Text", Georgia, serif';
      ctx.fillText('A(y)', pMid.x - 16, pMid.y + 4);
    }

    // Labels S and z = f(x, y)
    const pTopLbl = project(a, d, f(a, d) * zScale + 0.14);
    ctx.fillStyle = '#335229';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('z = f(x, y)', pTopLbl.x + 8, pTopLbl.y - 4);

    return { mode, frac };
  }

  function updateFubiniSlide(stepVal) {
    currentFubiniSlice = Math.max(0, Math.min(11, Math.round(Number(stepVal))));
    const slider = document.getElementById('fubini-slice-slider');
    if (slider && Number(slider.value) !== currentFubiniSlice) {
      slider.value = String(currentFubiniSlice);
    }

    const canvas = document.getElementById('fubini-3d');
    const info = canvas ? renderFubini3D(canvas, currentFubiniSlice) : { mode: 'x', frac: 0.4 };

    const statusEl = document.getElementById('fubini-slice-status');
    const pillEl = document.getElementById('fubini-slice-pill');
    const pct = Math.round(info.frac * 100);

    if (statusEl) {
      const tex = info.mode === 'x'
        ? `\\text{Fijar } x \\;(${pct}\\%) \\implies A(x) = \\int_c^d f(x,y)\\,dy`
        : `\\text{Fijar } y \\;(${pct}\\%) \\implies A(y) = \\int_a^b f(x,y)\\,dx`;
      if (global.katex) global.katex.render(tex, statusEl, { throwOnError: false });
      else statusEl.textContent = info.mode === 'x' ? `Corte A(x) (${pct}%)` : `Corte A(y) (${pct}%)`;
    }

    if (pillEl) {
      if (info.mode === 'x') {
        pillEl.className = 'status-pill-inline';
        pillEl.style.background = '#e8ecff';
        pillEl.style.color = '#203896';
        pillEl.style.border = '1px solid #b5c2f5';
        pillEl.textContent = 'Orden dy dx';
      } else {
        pillEl.className = 'status-pill-inline';
        pillEl.style.background = '#e4f5f4';
        pillEl.style.color = '#00615c';
        pillEl.style.border = '1px solid #9fd4d1';
        pillEl.textContent = 'Orden dx dy';
      }
    }
  }

  // Register interactive phone-synced sliders with shared/app.js
  global.DeckSliders = [
    {
      id: 'riemannN',
      elementId: 'riemann-n-slider',
      label: 'Subdivisiones de Riemann (N × N)',
      min: 2,
      max: 10,
      step: 1,
      prefix: 'N = ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentRiemannN,
      formatValue: (v) => {
        const n = Math.round(Number(v));
        return `N = ${n} (${n * n} prismas)`;
      },
      onChange: (val) => updateRiemannSlide(val)
    },
    {
      id: 'fubiniSlice',
      elementId: 'fubini-slice-slider',
      label: 'Rebanada 3D: 0–5 A(x) | 6–11 A(y)',
      min: 0,
      max: 11,
      step: 1,
      prefix: 'Corte ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentFubiniSlice,
      formatValue: (v) => {
        const s = Math.round(Number(v));
        return s <= 5 ? `A(x) · dy dx (${Math.round((s / 5) * 100)}%)` : `A(y) · dx dy (${Math.round(((s - 6) / 5) * 100)}%)`;
      },
      onChange: (val) => updateFubiniSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderRiemann3D,
    renderFubini3D
  };
})(window);
