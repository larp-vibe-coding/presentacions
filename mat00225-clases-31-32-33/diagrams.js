/* ==========================================================================
   MAT00225 (Clases 31, 32 y 33) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive Path Independence in Conservative Field F = (x, y)
   3) Slide 5: Interactive Green's Theorem Subdivision & Internal Cancellation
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
     2) Slide 3: Interactive Path Independence in Conservative Field F = (x,y)
     ======================================================================== */
  let currentBendK = 1.2;

  function computePathLength(k) {
    // Path r(u) = (-1 + 3u, k * sin(pi * u)), u in [0, 1]
    const N = 80;
    let len = 0;
    let prevX = -1, prevY = 0;
    for (let i = 1; i <= N; i++) {
      const u = i / N;
      const x = -1 + 3 * u;
      const y = k * Math.sin(Math.PI * u);
      len += Math.hypot(x - prevX, y - prevY);
      prevX = x; prevY = y;
    }
    return len;
  }

  function renderPathIndep2D(canvas, k) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 480;
    const h = 325;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Coordinate origin slightly left so A=(-1,0) and B=(2,0) sit nicely centered
    const ox = 186;
    const oy = h / 2 + 6;
    const sc = 78;
    const toPx = (x, y) => ({ x: ox + x * sc, y: oy - y * sc });

    // Potential level circles f(x,y) = (x^2+y^2)/2 = const (0.5 at A, 2.0 at B)
    ctx.save();
    ctx.setLineDash([4, 4]);
    [1.0, 2.0].forEach((rad, idx) => {
      ctx.beginPath();
      ctx.arc(ox, oy, rad * sc, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 0 ? 'rgba(0, 119, 119, 0.35)' : 'rgba(51, 51, 179, 0.35)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });
    ctx.restore();

    // Conservative radial vector field F = (x, y)
    for (let gx = -2.0; gx <= 3.0; gx += 0.625) {
      for (let gy = -1.75; gy <= 1.75; gy += 0.625) {
        const mag = Math.hypot(gx, gy);
        if (mag < 0.25) continue;
        const p = toPx(gx, gy);
        const lenPx = Math.min(20, 6 + mag * 5.2);
        const ux = gx / mag, uy = gy / mag;
        drawArrow2D(ctx, p.x - ux * lenPx * 0.4, p.y + uy * lenPx * 0.4, p.x + ux * lenPx * 0.6, p.y - uy * lenPx * 0.6, 'rgba(65, 92, 188, 0.36)', 1.4, 4.8);
      }
    }

    // Axes (y-axis ends cleanly below top legend banner)
    drawArrow2D(ctx, 20, oy, w - 18, oy, '#9096ad', 1.2, 6);
    drawArrow2D(ctx, ox, h - 14, ox, 38, '#9096ad', 1.2, 6);
    ctx.fillStyle = '#4a5068';
    ctx.font = 'italic 700 14px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', w - 13, oy + 5);
    ctx.fillText('y', ox + 8, 46);

    // Reference straight path ζ (dashed teal)
    const pA = toPx(-1, 0);
    const pB = toPx(2, 0);
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#007777';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
    ctx.restore();

    // Live deformable path γ_k: x = -1 + 3u, y = k * sin(pi * u)
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const p = toPx(-1 + 3 * u, k * Math.sin(Math.PI * u));
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Direction arrowhead at midpoint u = 0.5
    const pMid1 = toPx(-1 + 3 * 0.46, k * Math.sin(Math.PI * 0.46));
    const pMid2 = toPx(-1 + 3 * 0.54, k * Math.sin(Math.PI * 0.54));
    drawArrow2D(ctx, pMid1.x, pMid1.y, pMid2.x, pMid2.y, '#b81d24', 3.2, 9.5);

    // Label γ near curve peak
    const pLbl = toPx(0.5, k + (k >= 0 ? 0.24 : -0.32));
    ctx.fillStyle = '#b81d24';
    ctx.font = 'italic 700 18px "STIX Two Text", Georgia, serif';
    ctx.fillText('γ', pLbl.x - 5, Math.max(38, Math.min(h - 14, pLbl.y)));

    // Endpoints A and B
    [
      { pt: pA, name: 'A(−1,0)', sub: 'f(A)=0.5', dx: -32, dy: 24 },
      { pt: pB, name: 'B(2,0)', sub: 'f(B)=2.0', dx: -16, dy: 24 }
    ].forEach((e) => {
      ctx.beginPath();
      ctx.arc(e.pt.x, e.pt.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#7c2d12';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(e.pt.x + e.dx - 4, e.pt.y + e.dy - 14, 72, 31);
      ctx.fillStyle = '#7c2d12';
      ctx.font = 'bold 12.5px "Source Sans 3", sans-serif';
      ctx.fillText(e.name, e.pt.x + e.dx, e.pt.y + e.dy - 1);
      ctx.fillStyle = '#3333b3';
      ctx.font = '600 11.5px "Source Sans 3", sans-serif';
      ctx.fillText(e.sub, e.pt.x + e.dx, e.pt.y + e.dy + 13);
    });

    // Top-left caption
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(10, 8, 255, 22);
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Círculos punteados: curvas de nivel de f', 15, 23);
  }

  function updatePathSlide(kVal) {
    currentBendK = Math.max(-1.6, Math.min(1.6, Number(kVal)));
    const slider = document.getElementById('path-bend-slider');
    if (slider && Math.abs(Number(slider.value) - currentBendK) > 1e-6) {
      slider.value = currentBendK.toFixed(1);
    }
    const canvas = document.getElementById('path-indep-2d');
    if (canvas) renderPathIndep2D(canvas, currentBendK);

    const len = computePathLength(currentBendK);
    const signStr = currentBendK > 0.01 ? `+${currentBendK.toFixed(1)}` : currentBendK.toFixed(1);

    const texEl = document.getElementById('path-work-tex');
    if (texEl && global.katex) {
      global.katex.render(
        `\\begin{aligned}` +
        `\\ell(\\gamma) &= ${len.toFixed(2)} \\;\\text{(varía con } k\\text{)} \\\\[3pt]` +
        `\\int_\\gamma \\vec{F}\\cdot d\\vec{r} &= f(2,0) - f(-1,0) = 2.0 - 0.5 = {\\color{#007777}\\mathbf{1.50}}` +
        `\\end{aligned}`,
        texEl,
        { throwOnError: false }
      );
    }
    const statusEl = document.getElementById('path-bend-status');
    if (statusEl && global.katex) {
      global.katex.render(
        `k = ${signStr} \\implies \\ell(\\gamma) = ${len.toFixed(2)},\\;\\; W = 1.50`,
        statusEl,
        { throwOnError: false }
      );
    }
  }

  /* ========================================================================
     3) Slide 5: Interactive Green's Theorem Subdivision (Clase 32 pp. 6–15)
     ======================================================================== */
  let currentGreenStage = 1; // 1 = whole R, 2 = 2 halves, 3 = 4 quadrants, 4 = 4x3 fine cells

  function renderGreenGrid2D(canvas, stage) {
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

    // Draw clean rounded-rectangle / stadium domain R so subdivisions and cancelling arrows align cleanly!
    const x0 = 72, y0 = 54, rw = 330, rh = 216;
    const x1 = x0 + rw, y1 = y0 + rh;

    const drawCCWLoopInBox = (bx, by, bw, bh, inset, color, lw) => {
      const l = bx + inset, r = bx + bw - inset;
      const t = by + inset, b = by + bh - inset;
      const mx = (l + r) / 2, my = (t + b) / 2;
      // Bottom: left -> right
      drawArrow2D(ctx, l + 4, b, mx + 6, b, color, lw, 6.5);
      // Right: bottom -> top
      drawArrow2D(ctx, r, b - 4, r, my - 6, color, lw, 6.5);
      // Top: right -> left
      drawArrow2D(ctx, r - 4, t, mx - 6, t, color, lw, 6.5);
      // Left: top -> bottom
      drawArrow2D(ctx, l, t + 4, l, my + 6, color, lw, 6.5);
    };

    // Base fill of region R
    ctx.fillStyle = 'rgba(220, 92, 92, 0.17)';
    ctx.fillRect(x0, y0, rw, rh);

    if (stage === 1) {
      // Whole outer boundary C in crimson CCW
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 3.2;
      ctx.strokeRect(x0, y0, rw, rh);
      drawCCWLoopInBox(x0, y0, rw, rh, 0, '#b81d24', 3.2);

      ctx.fillStyle = '#b81d24';
      ctx.font = 'italic 700 32px "STIX Two Text", Georgia, serif';
      ctx.fillText('R', x0 + rw / 2 - 12, y0 + rh / 2 + 10);
      ctx.font = 'italic 700 20px "STIX Two Text", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Borde C (orientado antihorario)', x0 + rw / 2, y1 + 26);
      ctx.textAlign = 'left';
    } else if (stage === 2) {
      // Split vertically at xm into R1 (teal) & R2 (amber)
      const xm = x0 + rw / 2;
      ctx.fillStyle = 'rgba(0, 119, 119, 0.14)';
      ctx.fillRect(x0, y0, rw / 2, rh);
      ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
      ctx.fillRect(xm, y0, rw / 2, rh);

      // Outer border
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 2.8;
      ctx.strokeRect(x0, y0, rw, rh);

      // Dividing vertical line
      ctx.strokeStyle = '#363c59';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(xm, y0); ctx.lineTo(xm, y1); ctx.stroke();

      // Opposite arrows along the internal cut!
      drawArrow2D(ctx, xm - 8, y0 + rh * 0.72, xm - 8, y0 + rh * 0.28, '#007777', 2.8, 8);
      drawArrow2D(ctx, xm + 8, y0 + rh * 0.28, xm + 8, y0 + rh * 0.72, '#d97706', 2.8, 8);

      // Outer arrows for C1 and C2
      drawArrow2D(ctx, x0, y0 + 40, x0, y0 + rh * 0.62, '#007777', 2.8, 8);
      drawArrow2D(ctx, x1, y1 - 40, x1, y0 + rh * 0.38, '#d97706', 2.8, 8);
      drawArrow2D(ctx, x0 + 35, y1, xm - 25, y1, '#007777', 2.8, 8);
      drawArrow2D(ctx, xm + 35, y1, x1 - 25, y1, '#d97706', 2.8, 8);
      drawArrow2D(ctx, xm - 25, y0, x0 + 35, y0, '#007777', 2.8, 8);
      drawArrow2D(ctx, x1 - 25, y0, xm + 35, y0, '#d97706', 2.8, 8);

      ctx.fillStyle = '#006666';
      ctx.font = 'italic 700 24px "STIX Two Text", Georgia, serif';
      ctx.fillText('R₁', x0 + 58, y0 + rh / 2 + 8);
      ctx.fillStyle = '#b45309';
      ctx.fillText('R₂', xm + 78, y0 + rh / 2 + 8);

      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.fillRect(xm - 76, y1 + 10, 152, 22);
      ctx.fillStyle = '#3333b3';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('¡El corte central se cancela!', xm, y1 + 25);
      ctx.textAlign = 'left';
    } else if (stage === 3) {
      // 4 quadrants R1..R4
      const xm = x0 + rw / 2, ym = y0 + rh / 2;
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x0, y0, rw, rh);
      ctx.strokeStyle = '#525770';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xm, y0); ctx.lineTo(xm, y1);
      ctx.moveTo(x0, ym); ctx.lineTo(x1, ym);
      ctx.stroke();

      // Opposite arrow pairs on all 4 internal half-edges
      drawArrow2D(ctx, xm - 7, ym - 16, xm - 7, y0 + 22, '#3333b3', 2.2, 6.5);
      drawArrow2D(ctx, xm + 7, y0 + 22, xm + 7, ym - 16, '#3333b3', 2.2, 6.5);
      drawArrow2D(ctx, xm - 7, y1 - 22, xm - 7, ym + 16, '#3333b3', 2.2, 6.5);
      drawArrow2D(ctx, xm + 7, ym + 16, xm + 7, y1 - 22, '#3333b3', 2.2, 6.5);

      drawArrow2D(ctx, x0 + 26, ym - 7, xm - 24, ym - 7, '#007777', 2.2, 6.5);
      drawArrow2D(ctx, xm - 24, ym + 7, x0 + 26, ym + 7, '#007777', 2.2, 6.5);
      drawArrow2D(ctx, xm + 24, ym - 7, x1 - 26, ym - 7, '#007777', 2.2, 6.5);
      drawArrow2D(ctx, x1 - 26, ym + 7, xm + 24, ym + 7, '#007777', 2.2, 6.5);

      // Outer CCW arrows
      drawCCWLoopInBox(x0, y0, rw, rh, 0, '#b81d24', 2.8);

      ctx.fillStyle = '#9b181f';
      ctx.font = 'italic 700 20px "STIX Two Text", Georgia, serif';
      ctx.fillText('R₂', x0 + 62, y0 + 52);
      ctx.fillText('R₃', xm + 70, y0 + 52);
      ctx.fillText('R₁', x0 + 62, ym + 62);
      ctx.fillText('R₄', xm + 70, ym + 62);

      ctx.fillStyle = '#3333b3';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Todos los cortes internos se anulan por pares', x0 + rw / 2, y1 + 26);
      ctx.textAlign = 'left';
    } else {
      // Fine 6x4 mesh of micro-cells with tiny CCW spin arcs!
      const nx = 6, ny = 4;
      const cw = rw / nx, ch = rh / ny;
      ctx.strokeStyle = 'rgba(184, 29, 36, 0.45)';
      ctx.lineWidth = 1.1;
      for (let i = 1; i < nx; i++) {
        ctx.beginPath(); ctx.moveTo(x0 + i * cw, y0); ctx.lineTo(x0 + i * cw, y1); ctx.stroke();
      }
      for (let j = 1; j < ny; j++) {
        ctx.beginPath(); ctx.moveTo(x0, y0 + j * ch); ctx.lineTo(x1, y0 + j * ch); ctx.stroke();
      }

      // Highlight one sample micro-cell R_k
      const hi = 3, hj = 1;
      ctx.fillStyle = 'rgba(51, 51, 179, 0.24)';
      ctx.fillRect(x0 + hi * cw, y0 + hj * ch, cw, ch);
      ctx.strokeStyle = '#3333b3';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(x0 + hi * cw, y0 + hj * ch, cw, ch);

      // Tiny CCW swirl inside every cell
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
          const cx = x0 + (i + 0.5) * cw;
          const cy = y0 + (j + 0.5) * ch;
          const isHi = i === hi && j === hj;
          const col = isHi ? '#1b1e68' : 'rgba(92, 42, 42, 0.65)';
          const aStart = 0.25;
          const aEnd = -Math.PI * 1.35;
          ctx.beginPath();
          ctx.arc(cx, cy, 10.5, aStart, aEnd, true);
          ctx.strokeStyle = col;
          ctx.lineWidth = isHi ? 2.0 : 1.3;
          ctx.stroke();
          // Arrowhead pointing strictly CCW along tangent (sin a, -cos a) at aEnd
          const ex = cx + 10.5 * Math.cos(aEnd);
          const ey = cy + 10.5 * Math.sin(aEnd);
          const tx = Math.sin(aEnd);
          const ty = -Math.cos(aEnd);
          drawArrow2D(ctx, ex - tx * 3, ey - ty * 3, ex + tx * 2.5, ey + ty * 2.5, col, isHi ? 2.0 : 1.3, 4.8);
        }
      }

      // Bold outer boundary C surviving!
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 3.2;
      ctx.strokeRect(x0, y0, rw, rh);
      drawCCWLoopInBox(x0, y0, rw, rh, 0, '#b81d24', 3.2);

      ctx.fillStyle = '#1b1e68';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Suma de n micro-rotaciones → ∬ (∂F₂/∂x − ∂F₁/∂y) dA', x0 + rw / 2, y1 + 26);
      ctx.textAlign = 'left';
    }

    // Top-left subtitle
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Todas las subregiones orientadas antihorario', 12, 22);
  }

  function updateGreenSlide(stageVal) {
    currentGreenStage = Math.max(1, Math.min(4, Math.round(Number(stageVal))));
    const slider = document.getElementById('green-subdiv-slider');
    if (slider && Number(slider.value) !== currentGreenStage) {
      slider.value = String(currentGreenStage);
    }
    const canvas = document.getElementById('green-grid-2d');
    if (canvas) renderGreenGrid2D(canvas, currentGreenStage);

    const titleEl = document.getElementById('green-step-title');
    const descEl = document.getElementById('green-step-desc');
    const statusEl = document.getElementById('green-subdiv-status');

    const info = {
      1: {
        title: 'Etapa 1 · Frontera original C',
        desc: 'Recorremos la curva cerrada C en sentido antihorario dejando la región R a la izquierda.',
        status: '1 · Región R completa (borde C)'
      },
      2: {
        title: 'Etapa 2 · División en 2 piezas (R₁ y R₂)',
        desc: 'El corte vertical se recorre hacia arriba por C₁ y hacia abajo por C₂: ¡se cancelan y solo sobrevive C!',
        status: '2 · 2 piezas (corte central se anula)'
      },
      3: {
        title: 'Etapa 3 · División en 4 piezas (R₁…R₄)',
        desc: 'Cada borde interno compartido se recorre dos veces en direcciones opuestas: la suma sigue igualando a ∮_C F·dr.',
        status: '3 · 4 piezas (cortes se anulan)'
      },
      4: {
        title: 'Etapa 4 · Límite n → ∞ (micro-rotaciones)',
        desc: 'Cada celda R_k aporta la rotación local (∂F₂/∂x − ∂F₁/∂y)·ΔA_k. Al sumar todas obtenemos la integral doble!',
        status: '4 · Malla fina → Integral doble'
      }
    }[currentGreenStage];

    if (titleEl) titleEl.textContent = info.title;
    if (descEl) descEl.textContent = info.desc;
    if (statusEl) statusEl.textContent = info.status;
  }

  global.DeckSliders = [
    {
      id: 'pathBend',
      elementId: 'path-bend-slider',
      label: 'Curvatura k de la trayectoria γ entre A y B',
      min: -1.6,
      max: 1.6,
      step: 0.4,
      prefix: 'k = ',
      decimals: 1,
      autoAdvanceStep: 1,
      getValue: () => currentBendK,
      formatValue: (v) => `k = ${Number(v).toFixed(1)} (W = 1.50)`,
      onChange: (val) => updatePathSlide(val)
    },
    {
      id: 'greenStage',
      elementId: 'green-subdiv-slider',
      label: 'Construcción de Green (1: R | 2: 2p | 3: 4p | 4: malla)',
      min: 1,
      max: 4,
      step: 1,
      prefix: 'Etapa ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentGreenStage,
      formatValue: (v) => {
        const n = Math.round(Number(v));
        return n === 1 ? '1 · Borde C' : n === 2 ? '2 · 2 piezas' : n === 3 ? '3 · 4 piezas' : '4 · Malla n → ∞';
      },
      onChange: (val) => updateGreenSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderPathIndep2D,
    renderGreenGrid2D
  };
})(window);
