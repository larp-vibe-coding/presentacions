/* ==========================================================================
   MAT00225 (Clases 4, 5 y 6) — Procedural 3D Mathematical Diagrams (Canvas)
   1) Cover Paraboloid Mesh (MATLAB Parula style, matching MAT00225 cover)
   2) Slide 8: Interactive 3D Continuity Surface z = (x*y^2)/(x^2 + y^2)
      with phone-synced slider for point value f(0,0) = k
   3) Slide 12: Interactive 3D Directional Derivative Surface z = f(x,y)
      with phone-synced slider for step t -> 0 (secant line -> tangent line)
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

  // MATLAB-style projector for cover paraboloid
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
  // Matches exact camera angle of Clases 5 & 6 Beamer figures!
  function createOctantProjector(cx, cy, scale, azDeg, elDeg) {
    const az = (azDeg * Math.PI) / 180;
    const el = (elDeg * Math.PI) / 180;
    const caz = Math.cos(az);
    const saz = Math.sin(az);
    const cel = Math.cos(el);
    const sel = Math.sin(el);

    return function project(x, y, z) {
      const u = -x * saz + y * caz;       // screen right
      const v = x * caz + y * saz;        // toward viewer (down on screen)
      const sx = cx + u * scale;
      const sy = cy + (v * sel - z * cel) * scale;
      const depth = v * cel + z * sel;    // larger = closer to viewer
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

  /* ========================================================================
     1) Cover Paraboloid Mesh: z = x^2 + y^2 on [-1, 1] x [-1, 1]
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
     2) Slide 8: Interactive 3D Continuity Surface z = (x*y^2)/(x^2 + y^2)
     ======================================================================== */
  let currentContK = 0.40;

  function renderContinuitySurface3D(canvas, kVal) {
    if (!canvas) return;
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

    const project = createOctantProjector(w * 0.50, h * 0.54, 126, 40, 23);
    const zScale = 1.05;
    const f = (x, y) => {
      const r2 = x * x + y * y;
      return r2 < 1e-6 ? 0 : (x * y * y) / r2;
    };

    // Soft reference xy-plane z = 0
    const s = 1.38;
    const pl = [
      project(-s, -s, 0),
      project(s, -s, 0),
      project(s, s, 0),
      project(-s, s, 0)
    ];
    ctx.beginPath();
    ctx.moveTo(pl[0].x, pl[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pl[i].x, pl[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(218, 222, 234, 0.42)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(155, 162, 185, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Negative z axis (dashed below plane)
    const zBot = project(0, 0, -0.82 * zScale);
    const origin = project(0, 0, 0);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#333645';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(zBot.x, zBot.y);
    ctx.lineTo(origin.x, origin.y);
    ctx.stroke();
    ctx.restore();

    // Build surface quads for z = xy^2 / (x^2 + y^2)
    const N = 22;
    const lim = 1.25;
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

    // Draw surface patches (purple translucent, lighter/darker by height)
    quads.forEach((q) => {
      const shade = Math.max(0, Math.min(1, (q.zAvg + 0.55) / 1.10));
      const r = Math.round(115 + shade * 68);
      const g = Math.round(74 + shade * 64);
      const b = Math.round(145 + shade * 52);
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.62)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 34, 86, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    });

    // Coordinate axes (+x, +y, +z)
    const xNeg = project(-1.42, 0, 0);
    const xPos = project(1.52, 0, 0);
    const yNeg = project(0, -1.42, 0);
    const yPos = project(0, 1.52, 0);
    const zTop = project(0, 0, 0.98 * zScale);

    drawArrow2D(ctx, xNeg.x, xNeg.y, xPos.x, xPos.y, '#181a24', 1.8, 8);
    drawArrow2D(ctx, yNeg.x, yNeg.y, yPos.x, yPos.y, '#181a24', 1.8, 8);
    drawArrow2D(ctx, origin.x, origin.y, zTop.x, zTop.y, '#181a24', 1.9, 8);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 600 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', xPos.x - 14, xPos.y + 16);
    ctx.fillText('y', yPos.x + 8, yPos.y + 12);
    ctx.fillText('z', zTop.x + 9, zTop.y + 6);

    // Origin hole vs. plugged point f(0,0) = k
    const isContinuous = Math.abs(kVal) < 0.015;
    const ptK = project(0, 0, kVal * zScale);

    if (isContinuous) {
      // Soft emerald glow showing continuity at (0,0,0)
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 13, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(22, 138, 74, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 6.8, 0, 2 * Math.PI);
      ctx.fillStyle = '#168a4a';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label badge
      ctx.fillStyle = '#116837';
      ctx.font = 'bold 14px "Source Sans 3", sans-serif';
      ctx.fillText('f(0,0) = 0 = L  ✓', origin.x + 14, origin.y - 12);
    } else {
      // Hollow hole at surface limit (0,0,0)
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#3333b3';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Dashed vertical displacement stem
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(ptK.x, ptK.y);
      ctx.stroke();
      ctx.restore();

      // Displaced point (0, 0, k)
      ctx.beginPath();
      ctx.arc(ptK.x, ptK.y, 11, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(184, 29, 36, 0.18)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ptK.x, ptK.y, 6.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#b81d24';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Clean floating labels
      ctx.fillStyle = '#3333b3';
      ctx.font = 'bold 13px "Source Sans 3", sans-serif';
      ctx.fillText('L = 0 (agujero)', origin.x + 12, origin.y + 15);

      ctx.fillStyle = '#b81d24';
      ctx.font = 'bold 14px "Source Sans 3", sans-serif';
      ctx.fillText(`f(0,0) = ${kVal.toFixed(2)}`, ptK.x + 13, ptK.y + 4);
    }
  }

  function updateContinuitySlide(kVal) {
    currentContK = Math.max(-0.5, Math.min(0.5, Number(kVal)));
    if (Math.abs(currentContK) < 0.015) currentContK = 0;

    const slider = document.getElementById('cont-k-slider');
    if (slider && Math.abs(Number(slider.value) - currentContK) > 1e-6) {
      slider.value = currentContK.toFixed(2);
    }

    const canvas = document.getElementById('continuity-surface-3d');
    if (canvas) {
      renderContinuitySurface3D(canvas, currentContK);
    }

    const statusEl = document.getElementById('cont-k-status');
    const pillEl = document.getElementById('cont-k-pill');
    const isOk = Math.abs(currentContK) < 0.015;

    if (statusEl) {
      const kStr = currentContK.toFixed(2);
      const tex = isOk
        ? `f(0,0) = 0 = \\lim_{(x,y)\\to(0,0)} f(x,y)`
        : `f(0,0) = ${kStr} \\neq 0 = \\lim_{(x,y)\\to(0,0)} f(x,y)`;
      if (global.katex) {
        global.katex.render(tex, statusEl, { throwOnError: false });
      } else {
        statusEl.textContent = `f(0,0) = ${kStr}`;
      }
    }

    if (pillEl) {
      pillEl.className = 'status-pill-inline ' + (isOk ? 'is-ok' : 'is-bad');
      pillEl.textContent = isOk ? '✓ Continua en (0,0)' : '✗ Discontinua (salto)';
    }
  }

  /* ========================================================================
     3) Slide 12: Interactive 3D Directional Derivative Surface z = f(x,y)
        Matches Clase 6 pp. 3-6 (warm bump surface + moving secant -> tangent)
     ======================================================================== */
  let currentDirT = 0.85;

  function renderDirectionalSurface3D(canvas, tVal) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 620;
    const h = 360;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = createOctantProjector(w * 0.48, h * 0.69, 114, 42, 22);
    const zScale = 1.05;

    // Smooth bump surface matching Clase 6 pp. 3-6
    const xc = 0.12;
    const yc = -0.18;
    const f = (x, y) => {
      const dx = x - xc;
      const dy = y - yc;
      return 0.25 + 1.18 * Math.exp(-0.85 * (dx * dx + dy * dy));
    };

    // Unit direction vector v = (-0.5, sqrt(3)/2), projects cleanly to screen-right
    const vx = -0.5;
    const vy = Math.sqrt(3) / 2;
    const x0 = 0.0;
    const y0 = 0.0;
    const z0 = f(x0, y0);

    // Exact directional derivative at (x0, y0)
    const exp0 = Math.exp(-0.85 * ((x0 - xc) * (x0 - xc) + (y0 - yc) * (y0 - yc)));
    const dfdx0 = 1.18 * exp0 * (-1.7 * (x0 - xc));
    const dfdy0 = 1.18 * exp0 * (-1.7 * (y0 - yc));
    const dirDeriv = dfdx0 * vx + dfdy0 * vy;

    // 1) Dashed base grid on xy-plane z = 0
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(130, 138, 162, 0.42)';
    ctx.lineWidth = 1;
    const gridVals = [-1.5, -1.0, -0.5, 0.5, 1.0, 1.5];
    gridVals.forEach((v) => {
      const a1 = project(v, -1.65, 0);
      const a2 = project(v, 1.65, 0);
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
      const b1 = project(-1.65, v, 0);
      const b2 = project(1.65, v, 0);
      ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
    });
    ctx.restore();

    // 2) Lower z-axis & negative xy axes under surface
    const origin = project(0, 0, 0);
    const zBot = project(0, 0, -0.55 * zScale);
    const xNeg = project(-1.55, 0, 0);
    const yNeg = project(0, -1.55, 0);
    const xPos = project(1.82, 0, 0);
    const yPos = project(0, 1.82, 0);

    ctx.strokeStyle = '#2a2d3d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(zBot.x, zBot.y);
    ctx.lineTo(origin.x, origin.y);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#2a2d3d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(xNeg.x, xNeg.y); ctx.lineTo(origin.x, origin.y);
    ctx.moveTo(yNeg.x, yNeg.y); ctx.lineTo(origin.x, origin.y);
    ctx.stroke();
    ctx.restore();

    // 3) Warm peach/beige translucent surface mesh
    const N = 18;
    const lim = 1.55;
    const quads = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const ax0 = -lim + (2 * lim * i) / N;
        const ax1 = -lim + (2 * lim * (i + 1)) / N;
        const ay0 = -lim + (2 * lim * j) / N;
        const ay1 = -lim + (2 * lim * (j + 1)) / N;
        const za = f(ax0, ay0);
        const zb = f(ax1, ay0);
        const zc = f(ax1, ay1);
        const zd = f(ax0, ay1);
        const p00 = project(ax0, ay0, za * zScale);
        const p10 = project(ax1, ay0, zb * zScale);
        const p11 = project(ax1, ay1, zc * zScale);
        const p01 = project(ax0, ay1, zd * zScale);
        const zAvg = (za + zb + zc + zd) / 4;
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        quads.push({ pts: [p00, p10, p11, p01], zAvg, depth });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);
    quads.forEach((q) => {
      const shade = Math.max(0, Math.min(1, (q.zAvg - 0.25) / 1.18));
      const r = Math.round(236 - shade * 30);
      const g = Math.round(206 - shade * 46);
      const b = Math.round(182 - shade * 46);
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.62)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 75, 58, 0.20)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    });

    // 4) Slice curve on the surface along direction v: s -> (s*vx, s*vy, f(s*vx, s*vy))
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(82, 48, 36, 0.68)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const sParam = -1.15 + (2.60 * k) / 40;
      const sp = project(x0 + sParam * vx, y0 + sParam * vy, f(x0 + sParam * vx, y0 + sParam * vy) * zScale);
      if (k === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();
    ctx.restore();

    // 5) Positive axes (+x, +y, +z) clearly visible
    drawArrow2D(ctx, origin.x, origin.y, xPos.x, xPos.y, '#181a24', 2.0, 9);
    drawArrow2D(ctx, origin.x, origin.y, yPos.x, yPos.y, '#181a24', 2.0, 9);
    const zTop = project(0, 0, 1.88 * zScale);
    drawArrow2D(ctx, origin.x, origin.y, zTop.x, zTop.y, '#181a24', 2.0, 9);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', xPos.x - 14, xPos.y + 16);
    ctx.fillText('y', yPos.x + 8, yPos.y + 12);
    ctx.fillText('z', zTop.x + 10, zTop.y + 6);

    // 6) Base point (x,y) -> vertical rod -> surface point (x,y,f(x,y))
    const pBase = project(x0, y0, 0);
    const pSurf0 = project(x0, y0, z0 * zScale);

    ctx.strokeStyle = '#5c4640';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(pBase.x, pBase.y);
    ctx.lineTo(pSurf0.x, pSurf0.y);
    ctx.stroke();

    // Blue base dot (x,y)
    ctx.beginPath();
    ctx.arc(pBase.x, pBase.y, 5.8, 0, 2 * Math.PI);
    ctx.fillStyle = '#2957a8';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Clean pill behind (x,y) label
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.fillRect(pBase.x - 24, pBase.y + 11, 46, 20);
    ctx.fillStyle = '#1d2238';
    ctx.font = 'italic 600 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('(x, y)', pBase.x - 19, pBase.y + 26);

    // 7) Moving second point (x + t v1, y + t v2) and Secant / Tangent Line
    const isTangent = tVal <= 0.02;
    let slope = dirDeriv;

    if (!isTangent) {
      const xt = x0 + tVal * vx;
      const yt = y0 + tVal * vy;
      const zt = f(xt, yt);
      slope = (zt - z0) / tVal;

      const pBaseT = project(xt, yt, 0);
      const pSurfT = project(xt, yt, zt * zScale);

      // Dashed vector arrow along v on xy-plane
      ctx.save();
      ctx.setLineDash([6, 4]);
      drawArrow2D(ctx, pBase.x, pBase.y, pBaseT.x, pBaseT.y, '#1a2f66', 2.4, 9);
      ctx.restore();

      // Label t*v below arrow if t is wide enough
      if (tVal >= 0.35) {
        const midX = (pBase.x + pBaseT.x) / 2;
        const midY = (pBase.y + pBaseT.y) / 2;
        ctx.fillStyle = '#1f3675';
        ctx.font = 'italic 700 14.5px "STIX Two Text", Georgia, serif';
        ctx.fillText('t', midX - 9, midY + 19);
        drawVecSymbol(ctx, midX - 1, midY + 19, '#1f3675', 14.5);
      }

      // Vertical rod at (x+tv1, y+tv2)
      ctx.strokeStyle = '#6c3832';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pBaseT.x, pBaseT.y);
      ctx.lineTo(pSurfT.x, pSurfT.y);
      ctx.stroke();

      // Blue dot at (x + t v1, y + t v2)
      ctx.beginPath();
      ctx.arc(pBaseT.x, pBaseT.y, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#2957a8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Label (x + tv1, y + tv2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillRect(pBaseT.x - 4, pBaseT.y + 9, 118, 20);
      ctx.fillStyle = '#182240';
      ctx.font = 'italic 600 13.5px "STIX Two Text", Georgia, serif';
      ctx.fillText('(x+tv₁, y+tv₂)', pBaseT.x, pBaseT.y + 23);

      // Extended red SECANT line through pSurf0 and pSurfT
      const sMin = -0.95;
      const sMax = Math.max(1.45, tVal + 0.65);
      const lA = project(x0 + sMin * vx, y0 + sMin * vy, (z0 + slope * sMin) * zScale);
      const lB = project(x0 + sMax * vx, y0 + sMax * vy, (z0 + slope * sMax) * zScale);
      ctx.strokeStyle = '#c81d25';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lA.x, lA.y);
      ctx.lineTo(lB.x, lB.y);
      ctx.stroke();

      // Red dot on surface at second point
      ctx.beginPath();
      ctx.arc(pSurfT.x, pSurfT.y, 5.6, 0, 2 * Math.PI);
      ctx.fillStyle = '#c81d25';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      // Exact red TANGENT line (glowing softly to emphasize limit t -> 0!)
      const sMin = -1.25;
      const sMax = 1.55;
      const lA = project(x0 + sMin * vx, y0 + sMin * vy, (z0 + dirDeriv * sMin) * zScale);
      const lB = project(x0 + sMax * vx, y0 + sMax * vy, (z0 + dirDeriv * sMax) * zScale);

      ctx.strokeStyle = 'rgba(200, 29, 37, 0.22)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lA.x, lA.y);
      ctx.lineTo(lB.x, lB.y);
      ctx.stroke();

      ctx.strokeStyle = '#c81d25';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(lA.x, lA.y);
      ctx.lineTo(lB.x, lB.y);
      ctx.stroke();

      // Tangent label clearly above the red tangent line (no overlap)
      const lblX = lB.x - 196;
      const lblY = lB.y - 30;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillRect(lblX - 6, lblY - 16, 198, 22);
      ctx.fillStyle = '#a3151b';
      ctx.font = 'bold 14px "Source Sans 3", sans-serif';
      const prefixTxt = 'Recta tangente en dirección ';
      ctx.fillText(prefixTxt, lblX, lblY);
      const pw = ctx.measureText(prefixTxt).width;
      drawVecSymbol(ctx, lblX + pw + 1, lblY, '#a3151b', 15);
    }

    // 8) Red anchor dot at (x, y, f(x, y))
    ctx.beginPath();
    ctx.arc(pSurf0.x, pSurf0.y, 6.2, 0, 2 * Math.PI);
    ctx.fillStyle = '#c81d25';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#181a24';
    ctx.font = 'italic 600 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('(x, y, f(x, y))', pSurf0.x + 12, pSurf0.y - 11);

    return slope;
  }

  function updateDirectionalSlide(tVal) {
    currentDirT = Math.max(0.0, Math.min(1.0, Number(tVal)));
    if (currentDirT < 0.025) currentDirT = 0;

    const slider = document.getElementById('dir-t-slider');
    if (slider && Math.abs(Number(slider.value) - currentDirT) > 1e-6) {
      slider.value = currentDirT.toFixed(2);
    }

    const canvas = document.getElementById('directional-surface-3d');
    const slope = canvas ? renderDirectionalSurface3D(canvas, currentDirT) : -0.41;

    const statusEl = document.getElementById('dir-t-status');
    const isTangent = currentDirT <= 0.02;
    if (statusEl) {
      const mStr = typeof slope === 'number' ? slope.toFixed(2) : '-0.41';
      const tex = isTangent
        ? `t \\to 0 \\implies \\text{Tangente: } \\tfrac{\\partial f}{\\partial \\vec{v}}(x,y) \\approx ${mStr}`
        : `t = ${currentDirT.toFixed(2)} \\implies \\text{Secante (pendiente } \\approx ${mStr}\\text{)}`;
      if (global.katex) {
        global.katex.render(tex, statusEl, { throwOnError: false });
      } else {
        statusEl.textContent = `t = ${currentDirT.toFixed(2)}`;
      }
    }
  }

  // Register interactive sliders for bidirectional phone remote sync (shared/app.js)
  global.DeckSliders = [
    {
      id: 'contK',
      elementId: 'cont-k-slider',
      label: 'Valor puntual f(0,0) = k',
      min: -0.5,
      max: 0.5,
      step: 0.05,
      prefix: 'k = ',
      decimals: 2,
      autoAdvanceStep: 1,
      getValue: () => currentContK,
      formatValue: (v) => (Math.abs(v) < 0.015 ? 'k = 0.00 (Continua ✓)' : `k = ${Number(v).toFixed(2)}`),
      onChange: (val) => updateContinuitySlide(val)
    },
    {
      id: 'dirT',
      elementId: 'dir-t-slider',
      label: 'Derivada direccional (Paso t → 0)',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      prefix: 't = ',
      decimals: 2,
      autoAdvanceStep: 1,
      getValue: () => currentDirT,
      formatValue: (v) => (Number(v) <= 0.02 ? 't → 0 (Tangente)' : `t = ${Number(v).toFixed(2)}`),
      onChange: (val) => updateDirectionalSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderContinuitySurface3D,
    renderDirectionalSurface3D
  };
})(window);
