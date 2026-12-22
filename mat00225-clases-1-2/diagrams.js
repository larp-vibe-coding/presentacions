/* ==========================================================================
   MAT00225 — Procedural 3D & 2D Mathematical Diagrams (Canvas)
   1) Cover Paraboloid Mesh (MATLAB Parula style, matching MAT00225 PDF cover)
   2) Interactive Level Surface z = x^2 + y^2 cut by plane z = c + 2D Contours
   ========================================================================== */

(function (global) {
  'use strict';

  // Parula-inspired colormap matching MATLAB surf() in MAT00225 cover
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

  // Isometric-like 3D projection matching MATLAB default view(-37.5, 30)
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
      const sx = cx + x1 * scale;
      const sy = cy - (z * cp - y1 * sp) * scale;
      const depth = y1 * cp + z * sp;
      return { x: sx, y: sy, depth };
    };
  }

  /**
   * 1) Cover Paraboloid Mesh: z = x^2 + y^2 on [-1, 1] x [-1, 1]
   */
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

    // Subtle back grid box
    ctx.strokeStyle = '#e5e7ef';
    ctx.lineWidth = 1;
    const ticks = [-1, -0.5, 0, 0.5, 1];
    ticks.forEach((v) => {
      // floor grid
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

    // Build quads for z = x^2 + y^2 (scaled vertically for proportion)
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

    // Painter's algorithm: far to near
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

    // Axis labels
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

  /**
   * 2) Interactive 3D Paraboloid f(x,y) = x^2 + y^2 sliced by plane z = c
   *    Matches Clase 2 page 20 (purple translucent paraboloid + cyan plane z = c)
   */
  function renderLevelSurface3D(canvas, cVal) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 440;
    const h = 340;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createProjector(w * 0.5, h * 0.78, 42, -32, 20);
    const zScale = 0.78;
    const zMax = 5.2;
    const rMax = Math.sqrt(zMax);

    // Coordinate Axes (x red, y green, z blue — matching GeoGebra plot in Clase 2 p.20)
    function drawAxis(pA, pB, color, label, labelPos) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = 'bold 14px "Source Sans 3", sans-serif';
      ctx.fillText(label, labelPos.x, labelPos.y);
    }

    drawAxis(project(-3.0, 0, 0), project(3.1, 0, 0), '#c62828', 'x', project(3.25, 0, 0));
    drawAxis(project(0, -3.0, 0), project(0, 3.1, 0), '#2e7d32', 'y', project(0, 3.25, 0));
    drawAxis(project(0, 0, -1.2 * zScale), project(0, 0, 5.8 * zScale), '#283593', 'z', project(0.15, 0, 5.75 * zScale));

    // Helper: draw translucent cutting plane z = c
    function drawPlane(zLevel, alpha) {
      const s = 2.65;
      const p1 = project(-s, -s, zLevel * zScale);
      const p2 = project(s, -s, zLevel * zScale);
      const p3 = project(s, s, zLevel * zScale);
      const p4 = project(-s, s, zLevel * zScale);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fillStyle = `rgba(100, 210, 224, ${alpha})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 145, 165, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Draw lower plane if c < 0 (completely below paraboloid)
    if (cVal < 0) {
      drawPlane(cVal, 0.36);
    }

    // Build paraboloid radial patches (back half, then plane, then front half)
    const rings = 14;
    const segs = 32;
    const patches = [];
    for (let ir = 0; ir < rings; ir++) {
      const r0 = (rMax * ir) / rings;
      const r1 = (rMax * (ir + 1)) / rings;
      const z0 = r0 * r0 * zScale;
      const z1 = r1 * r1 * zScale;
      for (let is = 0; is < segs; is++) {
        const a0 = (2 * Math.PI * is) / segs;
        const a1 = (2 * Math.PI * (is + 1)) / segs;
        const p00 = project(r0 * Math.cos(a0), r0 * Math.sin(a0), z0);
        const p10 = project(r1 * Math.cos(a0), r1 * Math.sin(a0), z1);
        const p11 = project(r1 * Math.cos(a1), r1 * Math.sin(a1), z1);
        const p01 = project(r0 * Math.cos(a1), r0 * Math.sin(a1), z0);
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        const zMid = (r0 * r0 + r1 * r1) / 2;
        patches.push({ pts: [p00, p10, p11, p01], depth, zMid });
      }
    }

    patches.sort((a, b) => a.depth - b.depth);

    // Draw patches below the plane first, then the plane, then patches above
    const drawPatch = (q) => {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(130, 82, 152, 0.42)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 36, 94, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };

    patches.filter((q) => q.zMid <= cVal).forEach(drawPatch);

    if (cVal >= 0) {
      drawPlane(cVal, 0.34);
    }

    patches.filter((q) => q.zMid > cVal).forEach(drawPatch);

    // Draw intersection curve z = c on the paraboloid
    if (cVal > 0.001) {
      const rc = Math.sqrt(cVal);
      const pts = [];
      const steps = 64;
      for (let k = 0; k <= steps; k++) {
        const ang = (2 * Math.PI * k) / steps;
        pts.push(project(rc * Math.cos(ang), rc * Math.sin(ang), cVal * zScale));
      }
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
      ctx.strokeStyle = '#111122';
      ctx.lineWidth = 3.0;
      ctx.stroke();
    } else if (Math.abs(cVal) <= 0.001) {
      const origin = project(0, 0, 0);
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#b81d24';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Label plane z = c
    const pLabel = project(2.55, -2.35, cVal * zScale);
    ctx.fillStyle = '#006978';
    ctx.font = 'bold 14px "Source Sans 3", sans-serif';
    ctx.fillText(`z = ${Number(cVal).toFixed(1).replace('.0', '')}`, pLabel.x - 16, pLabel.y - 6);

    // Label surface
    const sLabel = project(-1.4, 1.2, 4.9 * zScale);
    ctx.fillStyle = '#5c2a75';
    ctx.font = 'italic bold 15px "Source Sans 3", sans-serif';
    ctx.fillText('z = x² + y²', sLabel.x - 36, sLabel.y);
  }

  /**
   * 3) Synchronized 2D Contour Plot in R^2 for f(x,y) = x^2 + y^2
   */
  function renderLevelContours2D(canvas, cVal) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 340;
    const h = 340;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const unit = 56; // 1 unit = 56px -> radius sqrt(5) ~ 2.24 -> 125px

    // Subtle grid
    ctx.strokeStyle = '#eceef7';
    ctx.lineWidth = 1;
    for (let g = -2; g <= 2; g++) {
      ctx.beginPath(); ctx.moveTo(cx + g * unit, 22); ctx.lineTo(cx + g * unit, h - 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, cy + g * unit); ctx.lineTo(w - 22, cy + g * unit); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, cy); ctx.lineTo(w - 18, cy);
    ctx.moveTo(cx, h - 22); ctx.lineTo(cx, 18);
    ctx.stroke();

    // Arrowheads
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.moveTo(w - 14, cy); ctx.lineTo(w - 23, cy - 4); ctx.lineTo(w - 23, cy + 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, 14); ctx.lineTo(cx - 4, 23); ctx.lineTo(cx + 4, 23); ctx.fill();

    ctx.font = 'italic 16px "Source Sans 3", sans-serif';
    ctx.fillText('x', w - 20, cy + 18);
    ctx.fillText('y', cx + 10, 24);

    // Reference level curves c = 1, 2, 3, 4
    [1, 2, 3, 4].forEach((lv) => {
      const r = Math.sqrt(lv) * unit;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(51, 51, 179, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small c label at 45 deg
      const lx = cx + r * Math.cos(-Math.PI / 4);
      const ly = cy + r * Math.sin(-Math.PI / 4);
      ctx.fillStyle = '#7579a8';
      ctx.font = '12px "Source Sans 3", sans-serif';
      ctx.fillText(`c=${lv}`, lx + 3, ly - 2);
    });

    // Active level set L_c(f)
    if (cVal > 0.001) {
      const r = Math.sqrt(cVal) * unit;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(51, 51, 179, 0.08)';
      ctx.fill();
      ctx.strokeStyle = '#3333b3';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Draw radius segment
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r, cy);
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#b81d24';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.fillText(`r = √${Number(cVal).toFixed(1).replace('.0', '')}`, cx + r * 0.42, cy - 7);
    } else if (Math.abs(cVal) <= 0.001) {
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#b81d24';
      ctx.fill();
      ctx.fillStyle = '#b81d24';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.fillText('(0, 0)', cx + 10, cy - 8);
    } else {
      // Empty set message (opaque background so axis line doesn't cut through text)
      ctx.fillStyle = '#fef2f2';
      ctx.fillRect(cx - 98, cy - 22, 196, 44);
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 98, cy - 22, 196, 44);
      ctx.fillStyle = '#b81d24';
      ctx.font = 'bold 16px "Source Sans 3", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('L_c(f) = ∅ (vacío)', cx, cy + 6);
      ctx.textAlign = 'left';
    }
  }

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderLevelSurface3D,
    renderLevelContours2D
  };
})(window);
