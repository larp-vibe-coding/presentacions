/* ==========================================================================
   MAT00225 (Clases 22, 23 y 24) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive Polar Area Element dA = r dr dθ (r,θ) -> (x,y)
   3) Slide 4: 3D Partitioned Parallelepiped T with sub-box B_ijk (Clase 23)
   4) Slide 6: Interactive 3D Cylindrical Coordinates (r, θ, z) on solid T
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
     2) Slide 3: Interactive Polar Area Element dA = r dr dθ
     ======================================================================== */
  let currentPolarR = 0.6;
  const DR = 0.4;
  const DTHETA = Math.PI / 5; // 36 deg
  const THETA0 = Math.PI / 6; // 30 deg

  function renderPolarWedge2D(canvas, rVal) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 540;
    const h = 325;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // --- Left Panel: (r, θ) plane ---
    const lOx = 42;
    const lOy = 270;
    const rScale = 64; // r in [0, 2.5] -> 160px
    const thScale = 115; // theta in [0, pi/2] -> 180px

    ctx.fillStyle = '#1b1e68';
    ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
    ctx.fillText('Plano polar (r, θ)', 56, 26);

    // Subtle grid
    ctx.strokeStyle = '#eceef7';
    ctx.lineWidth = 1;
    for (let rr = 0.5; rr <= 2.5; rr += 0.5) {
      const px = lOx + rr * rScale;
      ctx.beginPath(); ctx.moveTo(px, lOy); ctx.lineTo(px, 50); ctx.stroke();
    }
    [Math.PI / 6, Math.PI / 3, Math.PI / 2].forEach((tt) => {
      const py = lOy - tt * thScale;
      ctx.beginPath(); ctx.moveTo(lOx, py); ctx.lineTo(lOx + 2.6 * rScale, py); ctx.stroke();
    });

    // Axes (r, theta)
    drawArrow2D(ctx, lOx - 8, lOy, lOx + 2.65 * rScale, lOy, '#181a24', 1.6, 6.5);
    drawArrow2D(ctx, lOx, lOy + 8, lOx, 44, '#181a24', 1.6, 6.5);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('r', lOx + 2.68 * rScale, lOy + 5);
    ctx.fillText('θ', lOx - 4, 36);

    // Tick labels
    ctx.font = '600 12.5px "STIX Two Text", Georgia, serif';
    [1, 2].forEach((k) => {
      ctx.fillText(String(k), lOx + k * rScale - 4, lOy + 17);
    });
    ctx.fillText('π/2', lOx - 26, lOy - (Math.PI / 2) * thScale + 4);

    // Fixed-size rectangle [r, r+DR] x [THETA0, THETA0+DTHETA]
    const rx0 = lOx + rVal * rScale;
    const rw = DR * rScale;
    const ry1 = lOy - (THETA0 + DTHETA) * thScale;
    const rh = DTHETA * thScale;

    ctx.fillStyle = 'rgba(0, 119, 119, 0.28)';
    ctx.fillRect(rx0, ry1, rw, rh);
    ctx.strokeStyle = '#007777';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(rx0, ry1, rw, rh);

    ctx.fillStyle = '#005757';
    ctx.font = 'bold 12px "Source Sans 3", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Δr', rx0 + rw / 2, ry1 + rh + 14);
    ctx.fillText('Δθ', rx0 - 12, ry1 + rh / 2 + 4);
    ctx.fillText('Área fija', rx0 + rw / 2, ry1 - 7);
    ctx.textAlign = 'left';

    // Mapping arrow T between panels
    drawArrow2D(ctx, 224, 162, 266, 162, '#3333b3', 2.4, 8);
    ctx.fillStyle = '#3333b3';
    ctx.font = 'italic 700 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('T', 240, 152);

    // --- Right Panel: (x, y) plane ---
    const rOx = 294;
    const rOy = 270;
    const xyScale = 86; // r_max = 2.4 -> 206px

    ctx.fillStyle = '#1b1e68';
    ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
    ctx.fillText('Plano cartesiano (x, y)', 344, 26);

    // Concentric guide arcs
    ctx.strokeStyle = '#e5e8f5';
    ctx.lineWidth = 1.1;
    [0.5, 1.0, 1.5, 2.0, 2.4].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(rOx, rOy, rad * xyScale, -Math.PI / 2, 0);
      ctx.stroke();
    });

    // Rays at THETA0 and THETA0 + DTHETA
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#9aa1bc';
    ctx.lineWidth = 1.2;
    [THETA0, THETA0 + DTHETA].forEach((ang) => {
      ctx.beginPath();
      ctx.moveTo(rOx, rOy);
      ctx.lineTo(rOx + 2.48 * xyScale * Math.cos(ang), rOy - 2.48 * xyScale * Math.sin(ang));
      ctx.stroke();
    });
    ctx.restore();

    // Axes (x, y)
    drawArrow2D(ctx, rOx - 12, rOy, w - 16, rOy, '#181a24', 1.6, 6.5);
    drawArrow2D(ctx, rOx, rOy + 10, rOx, 44, '#181a24', 1.6, 6.5);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', w - 13, rOy + 5);
    ctx.fillText('y', rOx - 4, 36);
    ctx.font = '600 12.5px "STIX Two Text", Georgia, serif';
    [1, 2].forEach((k) => {
      ctx.fillText(String(k), rOx + k * xyScale - 4, rOy + 17);
    });

    // Draw mapped polar wedge [rVal, rVal + DR] x [THETA0, THETA0 + DTHETA]
    const rIn = rVal * xyScale;
    const rOut = (rVal + DR) * xyScale;
    ctx.beginPath();
    ctx.arc(rOx, rOy, rOut, -(THETA0 + DTHETA), -THETA0, false);
    ctx.arc(rOx, rOy, rIn, -THETA0, -(THETA0 + DTHETA), true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(184, 29, 36, 0.26)';
    ctx.fill();
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Label arc length r Δθ near outer arc midpoint
    const midAng = THETA0 + DTHETA / 2;
    const rMid = (rVal + DR / 2) * xyScale;
    const arcLblR = rOut + 18;
    const lx = rOx + arcLblR * Math.cos(midAng);
    const ly = rOy - arcLblR * Math.sin(midAng);
    ctx.fillStyle = '#b81d24';
    ctx.font = 'bold 13px "Source Sans 3", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`arco ≈ ${( (rVal + DR / 2) * DTHETA ).toFixed(2)}`, Math.min(w - 48, lx + 12), Math.max(54, ly));

    // Draw r label along inner ray
    if (rVal >= 0.6) {
      const rxm = rOx + (rIn * 0.55) * Math.cos(THETA0) + 8;
      const rym = rOy - (rIn * 0.55) * Math.sin(THETA0) + 12;
      ctx.fillStyle = '#3333b3';
      ctx.font = 'italic 700 13.5px "STIX Two Text", Georgia, serif';
      ctx.fillText(`r=${rVal.toFixed(1)}`, rxm, rym);
    }

    // Center marker dot
    const cxPt = rOx + rMid * Math.cos(midAng);
    const cyPt = rOy - rMid * Math.sin(midAng);
    ctx.beginPath();
    ctx.arc(cxPt, cyPt, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#b81d24';
    ctx.fill();
    ctx.textAlign = 'left';
  }

  function updatePolarSlide(rVal) {
    currentPolarR = Math.max(0.4, Math.min(2.0, Number(rVal)));
    const slider = document.getElementById('polar-r-slider');
    if (slider && Math.abs(Number(slider.value) - currentPolarR) > 1e-6) {
      slider.value = currentPolarR.toFixed(1);
    }
    const canvas = document.getElementById('polar-wedge-2d');
    if (canvas) renderPolarWedge2D(canvas, currentPolarR);

    const rBar = currentPolarR + DR / 2;
    const areaRT = DR * DTHETA; // 0.4 * pi/5 ≈ 0.2513
    const areaXY = rBar * areaRT; // exact! (r2^2 - r1^2)/2 * dtheta = rBar * dr * dtheta

    const texEl = document.getElementById('polar-area-tex');
    if (texEl && global.katex) {
      global.katex.render(
        `\\begin{aligned}` +
        `\\Delta r\\,\\Delta\\theta &= ${areaRT.toFixed(2)} \\;\\text{(constante)} \\\\[3pt]` +
        `\\Delta A_{xy} &= {\\color{#b81d24}${rBar.toFixed(2)}}\\cdot ${areaRT.toFixed(2)} = {\\color{#b81d24}${areaXY.toFixed(2)}}` +
        `\\end{aligned}`,
        texEl,
        { throwOnError: false }
      );
    }
    const statusEl = document.getElementById('polar-r-status');
    if (statusEl && global.katex) {
      global.katex.render(
        `r = ${currentPolarR.toFixed(1)} \\implies \\text{factor } \\bar{r} = ${rBar.toFixed(2)}\\times`,
        statusEl,
        { throwOnError: false }
      );
    }
  }

  /* ========================================================================
     3) Slide 4: 3D Partitioned Box T with sub-box B_ijk (Clase 23 pp. 4–6)
     ======================================================================== */
  function renderTripleBox3D(canvas) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 435;
    const h = 305;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Classic right-handed axes matching Clase 23 (x front-left, y right, z up)
    const ox = 128;
    const oy = 218;
    const proj = (x, y, z) => ({
      x: ox - x * 46 + y * 68,
      y: oy + x * 28 + y * 14 - z * 66
    });

    // Axes
    const pO = proj(0, 0, 0);
    const pX = proj(2.3, 0, 0);
    const pY = proj(0, 4.1, 0);
    const pZ = proj(0, 0, 2.85);
    drawArrow2D(ctx, pO.x, pO.y, pX.x, pX.y, '#181a24', 1.7, 7);
    drawArrow2D(ctx, pO.x, pO.y, pY.x, pY.y, '#181a24', 1.7, 7);
    drawArrow2D(ctx, pO.x, pO.y, pZ.x, pZ.y, '#181a24', 1.7, 7);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', pX.x - 14, pX.y + 12);
    ctx.fillText('y', pY.x + 6, pY.y + 5);
    ctx.fillText('z', pZ.x - 16, pZ.y + 6);
    ctx.font = '600 13.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('0', pO.x - 15, pO.y + 12);

    // Helper to draw a 3D axis-aligned box [x0,x1] x [y0,y1] x [z0,z1]
    function drawBox(x0, x1, y0, y1, z0, z1, fillTop, fillFront, fillRight, strokeCol, lw) {
      const p000 = proj(x0, y0, z0);
      const p100 = proj(x1, y0, z0);
      const p110 = proj(x1, y1, z0);
      const p010 = proj(x0, y1, z0);
      const p001 = proj(x0, y0, z1);
      const p101 = proj(x1, y0, z1);
      const p111 = proj(x1, y1, z1);
      const p011 = proj(x0, y1, z1);

      const drawFace = (pts, fill) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = lw;
        ctx.stroke();
      };
      // Visible faces from front-right-top view: +x (front-left), +y (right), +z (top)
      drawFace([p100, p110, p111, p101], fillFront);
      drawFace([p010, p110, p111, p011], fillRight);
      drawFace([p001, p101, p111, p011], fillTop);
    }

    // Outer box T: x in [0.4, 1.9], y in [0.8, 3.2], z in [0.6, 1.8]
    const X0 = 0.4, X1 = 1.9, NX = 3;
    const Y0 = 0.8, Y1 = 3.2, NY = 4;
    const Z0 = 0.6, Z1 = 1.8, NZ = 2;

    // Draw full outer box softly first
    drawBox(
      X0, X1, Y0, Y1, Z0, Z1,
      'rgba(116, 146, 232, 0.34)',
      'rgba(92, 122, 214, 0.42)',
      'rgba(70, 98, 192, 0.48)',
      'rgba(55, 76, 165, 0.85)',
      1.6
    );

    // Draw subdivision grid lines on the 3 visible outer faces
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.1;
    // Top face z = Z1
    for (let i = 1; i < NX; i++) {
      const xv = X0 + ((X1 - X0) * i) / NX;
      const a = proj(xv, Y0, Z1), b = proj(xv, Y1, Z1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let j = 1; j < NY; j++) {
      const yv = Y0 + ((Y1 - Y0) * j) / NY;
      const a = proj(X0, yv, Z1), b = proj(X1, yv, Z1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Front face x = X1
    for (let j = 1; j < NY; j++) {
      const yv = Y0 + ((Y1 - Y0) * j) / NY;
      const a = proj(X1, yv, Z0), b = proj(X1, yv, Z1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let k = 1; k < NZ; k++) {
      const zv = Z0 + ((Z1 - Z0) * k) / NZ;
      const a = proj(X1, Y0, zv), b = proj(X1, Y1, zv);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Right face y = Y1
    for (let i = 1; i < NX; i++) {
      const xv = X0 + ((X1 - X0) * i) / NX;
      const a = proj(xv, Y1, Z0), b = proj(xv, Y1, Z1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let k = 1; k < NZ; k++) {
      const zv = Z0 + ((Z1 - Z0) * k) / NZ;
      const a = proj(X0, Y1, zv), b = proj(X1, Y1, zv);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // Highlight one sub-box B_ijk (i=1, j=2, k=1 — top layer, nicely visible!)
    const dx = (X1 - X0) / NX;
    const dy = (Y1 - Y0) / NY;
    const dz = (Z1 - Z0) / NZ;
    const bx0 = X0 + 1 * dx, bx1 = bx0 + dx;
    const by0 = Y0 + 2 * dy, by1 = by0 + dy;
    const bz0 = Z0 + 1 * dz, bz1 = bz0 + dz;

    drawBox(
      bx0, bx1, by0, by1, bz0, bz1,
      'rgba(244, 134, 96, 0.92)',
      'rgba(222, 100, 66, 0.94)',
      'rgba(196, 78, 46, 0.96)',
      '#8f2d14',
      1.6
    );

    // Callout arrow to B_ijk
    const bTop = proj((bx0 + bx1) / 2, (by0 + by1) / 2, bz1);
    const lblPt = { x: bTop.x + 36, y: bTop.y - 54 };
    ctx.strokeStyle = '#8f2d14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lblPt.x - 4, lblPt.y + 4);
    ctx.quadraticCurveTo(bTop.x + 4, lblPt.y + 18, bTop.x + 2, bTop.y - 3);
    ctx.stroke();
    drawArrow2D(ctx, bTop.x + 4, bTop.y - 11, bTop.x + 1, bTop.y - 1, '#8f2d14', 1.5, 6);

    ctx.fillStyle = '#8f2d14';
    ctx.font = 'italic 700 17px "STIX Two Text", Georgia, serif';
    ctx.fillText('B', lblPt.x, lblPt.y + 3);
    ctx.font = 'italic 600 11.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('ijk', lblPt.x + 12, lblPt.y + 7);

    // Label T
    const tPos = proj(X1, Y0 + 0.55, Z0 + 0.35);
    ctx.fillStyle = '#1b1e68';
    ctx.font = 'italic 700 20px "STIX Two Text", Georgia, serif';
    ctx.fillText('T', tPos.x, tPos.y);
  }

  /* ========================================================================
     4) Slide 6: Interactive 3D Cylindrical Coordinates (r, θ, z)
     ======================================================================== */
  let currentCylDeg = 45;

  function renderCylindrical3D(canvas, deg) {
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

    const cx = w * 0.49;
    const cy = h * 0.72;
    const scale = 88;
    // Standard right-handed 3D view: x forward-left, y forward-right, z up
    const proj = (x, y, z) => ({
      x: cx - x * 0.62 * scale + y * 0.86 * scale,
      y: cy + x * 0.34 * scale + y * 0.22 * scale - z * 0.92 * scale
    });

    const pO = proj(0, 0, 0);
    const R = 1.0;
    const Zpt = 1.6;
    const theta = (deg * Math.PI) / 180;
    const px = R * Math.cos(theta);
    const py = R * Math.sin(theta);

    // Draw faint xy unit disk (projection R)
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const pt = proj(R * Math.cos(a), R * Math.sin(a), 0);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(51, 51, 179, 0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 51, 179, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Translucent cylinder shell r = 1 from z = 0 to z = 2.0 (matching Clase 24 solid!)
    ctx.strokeStyle = 'rgba(51, 51, 179, 0.26)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const bPt = proj(R * Math.cos(a), R * Math.sin(a), 0);
      const tPt = proj(R * Math.cos(a), R * Math.sin(a), 2.0);
      ctx.beginPath(); ctx.moveTo(bPt.x, bPt.y); ctx.lineTo(tPt.x, tPt.y); ctx.stroke();
    }

    // Top circle at z = 2.0 (cap of paraboloid z = r^2 + 1 at r = 1)
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const pt = proj(R * Math.cos(a), R * Math.sin(a), 2.0);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(68, 102, 224, 0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 51, 179, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner paraboloid bowl wire rings z = r^2 + 1
    [0.45, 0.75].forEach((rr) => {
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const pt = proj(rr * Math.cos(a), rr * Math.sin(a), rr * rr + 1);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(0, 119, 119, 0.30)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    });

    // Coordinate axes
    const axX = proj(1.65, 0, 0);
    const axY = proj(0, 1.75, 0);
    const axZ = proj(0, 0, 2.55);
    drawArrow2D(ctx, pO.x, pO.y, axX.x, axX.y, '#181a24', 1.6, 7);
    drawArrow2D(ctx, pO.x, pO.y, axY.x, axY.y, '#181a24', 1.6, 7);
    drawArrow2D(ctx, pO.x, pO.y, axZ.x, axZ.y, '#181a24', 1.6, 7);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', axX.x - 14, axX.y + 10);
    ctx.fillText('y', axY.x + 6, axY.y + 5);
    ctx.fillText('z', axZ.x - 15, axZ.y + 6);

    // Angle arc θ in xy-plane from +x axis to (px, py, 0)
    if (deg > 0) {
      const arcSteps = Math.max(12, Math.round(deg / 6));
      ctx.beginPath();
      for (let i = 0; i <= arcSteps; i++) {
        const a = (i / arcSteps) * theta;
        const pt = proj(0.46 * Math.cos(a), 0.46 * Math.sin(a), 0);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = '#007777';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      const midA = theta * 0.5;
      const thLbl = proj(0.64 * Math.cos(midA), 0.64 * Math.sin(midA), 0);
      ctx.fillStyle = '#007777';
      ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
      ctx.fillText('θ', thLbl.x - 4, thLbl.y + 5);
    }

    // Dashed x and y rectangular guides in xy-plane
    const pBase = proj(px, py, 0);
    const pOnX = proj(px, 0, 0);
    const pOnY = proj(0, py, 0);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#737991';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pOnX.x, pOnX.y); ctx.lineTo(pBase.x, pBase.y);
    ctx.moveTo(pOnY.x, pOnY.y); ctx.lineTo(pBase.x, pBase.y);
    ctx.stroke();
    ctx.restore();

    // Radial segment r in xy-plane
    drawArrow2D(ctx, pO.x, pO.y, pBase.x, pBase.y, '#b81d24', 2.4, 7);
    const rMid = proj(px * 0.52, py * 0.52, 0);
    ctx.fillStyle = '#b81d24';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('r', rMid.x + 6, rMid.y + 14);

    // Vertical elevation segment z from (px, py, 0) up to P = (px, py, Zpt)
    const pTop = proj(px, py, Zpt);
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pBase.x, pBase.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.stroke();

    ctx.fillStyle = '#b81d24';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('z', pTop.x + 8, (pBase.y + pTop.y) / 2 + 4);

    // Horizontal dashed guide from z-axis to P
    const pZAxis = proj(0, 0, Zpt);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(184, 29, 36, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pZAxis.x, pZAxis.y); ctx.lineTo(pTop.x, pTop.y);
    ctx.stroke();
    ctx.restore();

    // Point P dot & clean badge
    ctx.beginPath();
    ctx.arc(pTop.x, pTop.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#b81d24';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const lblX = pTop.x > w - 125 ? pTop.x - 108 : pTop.x + 10;
    const lblY = Math.max(24, pTop.y - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(lblX - 4, lblY - 14, 102, 20);
    ctx.fillStyle = '#9b181f';
    ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
    ctx.fillText('P = (r, θ, z)', lblX, lblY);

    // Top-left legend
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Cilindro r = 1  ·  Tapa z = r² + 1', 12, 20);
  }

  function formatAnglePi(deg) {
    const map = {
      0: '0', 30: '\\pi/6', 45: '\\pi/4', 60: '\\pi/3', 90: '\\pi/2',
      120: '2\\pi/3', 135: '3\\pi/4', 150: '5\\pi/6', 180: '\\pi',
      210: '7\\pi/6', 225: '5\\pi/4', 240: '4\\pi/3', 270: '3\\pi/2',
      300: '5\\pi/3', 315: '7\\pi/4', 330: '11\\pi/6', 360: '2\\pi'
    };
    return map[deg] || `${deg}^\\circ`;
  }

  function updateCylSlide(degVal) {
    currentCylDeg = Math.max(0, Math.min(360, Math.round(Number(degVal))));
    const slider = document.getElementById('cyl-theta-slider');
    if (slider && Number(slider.value) !== currentCylDeg) {
      slider.value = String(currentCylDeg);
    }
    const canvas = document.getElementById('cylindrical-3d');
    if (canvas) renderCylindrical3D(canvas, currentCylDeg);

    const rad = (currentCylDeg * Math.PI) / 180;
    const x = Math.cos(rad);
    const y = Math.sin(rad);
    const z = 1.6;
    const fmt = (v) => (Math.abs(v) < 1e-4 ? '0.00' : v.toFixed(2));

    const ptEl = document.getElementById('cyl-point-tex');
    if (ptEl && global.katex) {
      global.katex.render(
        `(x,y,z) = (${fmt(x)},\\; ${fmt(y)},\\; ${z.toFixed(2)}) \\quad\\text{con } r=1`,
        ptEl,
        { throwOnError: false }
      );
    }
    const statusEl = document.getElementById('cyl-theta-status');
    if (statusEl && global.katex) {
      global.katex.render(
        `\\theta = ${currentCylDeg}^\\circ = ${formatAnglePi(currentCylDeg)} \\implies (r,\\theta,z) = (1,\\, ${formatAnglePi(currentCylDeg)},\\, 1.6)`,
        statusEl,
        { throwOnError: false }
      );
    }
  }

  global.DeckSliders = [
    {
      id: 'polarR',
      elementId: 'polar-r-slider',
      label: 'Radio polar r (dA = r dr dθ)',
      min: 0.4,
      max: 2.0,
      step: 0.2,
      prefix: 'r = ',
      decimals: 1,
      autoAdvanceStep: 1,
      getValue: () => currentPolarR,
      formatValue: (v) => `r = ${Number(v).toFixed(1)} (factor ${(Number(v) + DR / 2).toFixed(2)}×)`,
      onChange: (val) => updatePolarSlide(val)
    },
    {
      id: 'cylTheta',
      elementId: 'cyl-theta-slider',
      label: 'Ángulo cilíndrico θ (grados)',
      min: 0,
      max: 360,
      step: 15,
      prefix: 'θ = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentCylDeg,
      formatValue: (v) => `θ = ${Math.round(Number(v))}°`,
      onChange: (val) => updateCylSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderPolarWedge2D,
    renderTripleBox3D,
    renderCylindrical3D
  };

  global.addEventListener('load', () => {
    const boxCanvas = document.getElementById('triple-box-3d');
    if (boxCanvas) renderTripleBox3D(boxCanvas);
  });
})(window);
