/* ==========================================================================
   MAT00225 (Clases 10 y 11) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive Gradient vs. Unit Vector Angle theta in [0°, 180°]
      with phone-synced slider showing max growth / level curve / max decay
   3) Slide 5: 3D Implicit Sphere S: F(x,y,z) = 0 with rose tangent plane
      and perpendicular crimson gradient vector nabla F(a,b,c) (Clase 10 p. 13)
   4) Slide 8: Interactive Chain-Rule Tree Diagram (Cases 1, 2, 3) synced
      with phone slider (Clase 11 pp. 17–19)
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
     2) Slide 3: Interactive Gradient vs. Unit Vector Direction (Clase 10 pp. 4–7)
     ======================================================================== */
  let currentGradTheta = 45;

  function renderGradDirection2D(canvas, thetaDeg) {
    if (!canvas) return 0;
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

    // Subtle concentric contour arcs around a mountain peak at top-right to evoke terrain!
    const peakX = 435;
    const peakY = 58;
    ctx.save();
    [70, 125, 185, 250, 320, 395].forEach((radC, idx) => {
      ctx.beginPath();
      ctx.arc(peakX, peakY, radC, 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(51, 51, 179, ${0.14 - idx * 0.015})`;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(51, 51, 179, 0.52)';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Cima (mayor z)', peakX - 64, peakY - 12);
    ctx.beginPath();
    ctx.arc(peakX, peakY, 4, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(51, 51, 179, 0.55)';
    ctx.fill();
    ctx.restore();

    // Base point (a, b)
    const cx = 215;
    const cy = 205;

    // Gradient angle points directly toward the peak (~33.5 deg above +x)
    const gradAng = Math.atan2(cy - peakY, peakX - cx); // positive CCW angle in math coords
    const gradLen = 175;
    const unitLen = 112;

    // Draw tangent line to level curve (perpendicular to gradient)
    const perpAng = gradAng + Math.PI / 2;
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(0, 119, 119, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 115 * Math.cos(perpAng), cy + 115 * Math.sin(perpAng));
    ctx.lineTo(cx + 115 * Math.cos(perpAng), cy - 115 * Math.sin(perpAng));
    ctx.stroke();
    ctx.restore();

    // Unit circle dashed guide around (a, b)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(90, 96, 125, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, unitLen, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Unit vector v rotated CW by thetaDeg relative to gradient (so theta=0 aligns, theta=180 opposes)
    const thetaRad = (thetaDeg * Math.PI) / 180;
    const cosVal = Math.cos(thetaRad);
    const vAng = gradAng - thetaRad;

    const gx = cx + gradLen * Math.cos(gradAng);
    const gy = cy - gradLen * Math.sin(gradAng);
    const vx = cx + unitLen * Math.cos(vAng);
    const vy = cy - unitLen * Math.sin(vAng);

    // Highlight projection of v onto gradient direction (representing cos theta)
    const projLen = unitLen * cosVal;
    const px = cx + projLen * Math.cos(gradAng);
    const py = cy - projLen * Math.sin(gradAng);

    if (thetaDeg > 0 && thetaDeg < 180) {
      // Shaded angle sector between grad and v
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 40, -gradAng, -vAng, false);
      ctx.closePath();
      ctx.fillStyle = 'rgba(184, 29, 36, 0.12)';
      ctx.fill();
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, -gradAng, -vAng, false);
      ctx.stroke();

      // Label theta inside/near arc
      const midAng = gradAng - thetaRad / 2;
      ctx.fillStyle = '#8f171d';
      ctx.font = 'italic 700 16px "STIX Two Text", Georgia, serif';
      ctx.fillText('θ', cx + 52 * Math.cos(midAng) - 5, cy - 52 * Math.sin(midAng) + 5);

      // Dashed perpendicular drop from v tip onto gradient line
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(51, 51, 179, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
    }

    // Draw gradient vector ∇f(a,b) in deep indigo/black
    drawArrow2D(ctx, cx, cy, gx, gy, '#1d2466', 3.0, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(gx - 22, gy - 26, 76, 22);
    ctx.fillStyle = '#1d2466';
    ctx.font = 'bold 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('∇f(a, b)', gx - 18, gy - 10);

    // Draw unit vector v in dynamic color (emerald at 0°, teal at 90°, crimson at 180°/else)
    const vColor = thetaDeg === 0 ? '#167a44' : (thetaDeg === 90 ? '#007777' : '#b81d24');
    drawArrow2D(ctx, cx, cy, vx, vy, vColor, 3.2, 11);

    // Place v symbol cleanly clear of both arrows
    const vLblOff = thetaDeg === 0 ? -18 : 18;
    const vLx = cx + (unitLen * 0.62) * Math.cos(vAng) + vLblOff * Math.sin(vAng);
    const vLy = cy - (unitLen * 0.62) * Math.sin(vAng) + vLblOff * Math.cos(vAng);
    drawVecSymbol(ctx, vLx - 4, vLy + 5, vColor, 18);

    // Origin dot (a,b)
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, 2 * Math.PI);
    ctx.fillStyle = '#14161f';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 600 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('(a, b)', cx - 44, cy + 20);

    // Vertical cos(theta) gauge on the far left for instant intuition
    const barX = 34;
    const barTop = 58;
    const barH = 220;
    const barMid = barTop + barH / 2;

    ctx.fillStyle = '#f2f4fb';
    ctx.strokeStyle = '#cfd4ea';
    ctx.lineWidth = 1.2;
    ctx.fillRect(barX - 9, barTop, 18, barH);
    ctx.strokeRect(barX - 9, barTop, 18, barH);

    // Zero tick
    ctx.strokeStyle = '#555b75';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(barX - 13, barMid);
    ctx.lineTo(barX + 13, barMid);
    ctx.stroke();

    // Filled cos(theta) bar
    const fillH = -(cosVal * (barH / 2 - 4));
    ctx.fillStyle = cosVal > 0.05 ? '#168a4a' : (cosVal < -0.05 ? '#c81d25' : '#007777');
    if (Math.abs(cosVal) > 0.02) {
      ctx.fillRect(barX - 6, barMid, 12, fillH);
    } else {
      ctx.fillRect(barX - 7, barMid - 2, 14, 4);
    }

    ctx.fillStyle = '#167a44';
    ctx.font = 'bold 12px "Source Sans 3", sans-serif';
    ctx.fillText('+‖∇f‖', barX - 18, barTop - 10);
    ctx.fillStyle = '#b81d24';
    ctx.fillText('−‖∇f‖', barX - 18, barTop + barH + 17);
    ctx.fillStyle = '#474d66';
    ctx.fillText('0', barX + 17, barMid + 4);

    return cosVal;
  }

  function updateGradSlide(deg) {
    currentGradTheta = Math.max(0, Math.min(180, Math.round(Number(deg))));
    const slider = document.getElementById('grad-theta-slider');
    if (slider && Number(slider.value) !== currentGradTheta) {
      slider.value = String(currentGradTheta);
    }
    const canvas = document.getElementById('grad-dir-2d');
    const cosVal = canvas ? renderGradDirection2D(canvas, currentGradTheta) : Math.cos((currentGradTheta * Math.PI) / 180);

    const statusEl = document.getElementById('grad-theta-status');
    const pillEl = document.getElementById('grad-theta-pill');

    if (statusEl) {
      const cStr = Math.abs(cosVal) < 1e-4 ? '0' : cosVal.toFixed(2);
      const tex = `\\theta = ${currentGradTheta}^\\circ \\implies \\cos\\theta = ${cStr}`;
      if (global.katex) {
        global.katex.render(tex, statusEl, { throwOnError: false });
      } else {
        statusEl.textContent = `θ = ${currentGradTheta}°, cos θ = ${cStr}`;
      }
    }

    if (pillEl) {
      if (currentGradTheta === 0) {
        pillEl.className = 'status-pill-inline is-ok';
        pillEl.textContent = '▲ Máximo crecimiento (+‖∇f‖)';
      } else if (currentGradTheta === 180) {
        pillEl.className = 'status-pill-inline is-bad';
        pillEl.textContent = '▼ Máximo decrecimiento (−‖∇f‖)';
      } else if (currentGradTheta === 90) {
        pillEl.className = 'status-pill-inline';
        pillEl.style.background = '#e5f5f5';
        pillEl.style.color = '#006666';
        pillEl.style.border = '1px solid #9fd4d4';
        pillEl.textContent = '● Sin cambio (curva de nivel)';
      } else if (cosVal > 0) {
        pillEl.className = 'status-pill-inline is-ok';
        pillEl.style.background = '';
        pillEl.style.color = '';
        pillEl.style.border = '';
        pillEl.textContent = '↗ Sube (crecimiento parcial)';
      } else {
        pillEl.className = 'status-pill-inline is-bad';
        pillEl.style.background = '';
        pillEl.style.color = '';
        pillEl.style.border = '';
        pillEl.textContent = '↘ Baja (decrecimiento parcial)';
      }
    }
  }

  /* ========================================================================
     3) Slide 5: 3D Implicit Sphere S: F(x,y,z)=0 + Tangent Plane + ∇F (Clase 10 p. 13)
     ======================================================================== */
  function renderImplicitSphere3D(canvas) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 470;
    const h = 395;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Coordinate origin in lower-center (matching exact Clase 10 p. 13 perspective!)
    const ox = 205;
    const oy = 310;

    // Draw x, y, z axes
    drawArrow2D(ctx, ox - 115, oy - 36, ox + 178, oy + 54, '#181a24', 1.9, 8); // x
    drawArrow2D(ctx, ox - 102, oy + 48, ox + 148, oy - 72, '#181a24', 1.9, 8); // y
    drawArrow2D(ctx, ox, oy + 12, ox, 26, '#181a24', 2.0, 9);                  // z

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 18px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', ox + 185, oy + 62);
    ctx.fillText('y', ox + 154, oy - 72);
    ctx.fillText('z', ox - 5, 19);

    // Shaded 3D sphere centered on z-axis at (ox, 170)
    const sx = ox;
    const sy = 168;
    const sr = 76;

    const grad = ctx.createRadialGradient(sx - 26, sy - 26, 8, sx, sy, sr);
    grad.addColorStop(0.0, '#f3f4f8');
    grad.addColorStop(0.45, '#9ea3b2');
    grad.addColorStop(0.85, '#4c5060');
    grad.addColorStop(1.0, '#2a2d3a');

    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, 2 * Math.PI);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#252836';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Label S: F(x, y, z) = 0
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 600 18px "STIX Two Text", Georgia, serif';
    ctx.fillText('S : F(x, y, z) = 0', 30, 74);

    // Translucent rose vertical tangent plane touching right-front of sphere (matching Clase 10 p. 13!)
    const tx = sx + sr - 1;
    const ty = sy + 8;

    const pPlane = [
      { x: tx - 82, y: ty - 38 },
      { x: tx + 86, y: ty - 118 },
      { x: tx + 86, y: ty + 52 },
      { x: tx - 82, y: ty + 132 }
    ];

    ctx.beginPath();
    ctx.moveTo(pPlane[0].x, pPlane[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pPlane[i].x, pPlane[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(218, 128, 138, 0.34)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 44, 56, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Dashed vertical drop from (a,b,c) to xy-plane
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#2c3042';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx, oy + 22);
    ctx.lineTo(ox + 48, oy + 14);
    ctx.stroke();
    ctx.restore();

    // Crimson perpendicular gradient arrow ∇F(a,b,c) pointing outward from (a,b,c)
    drawArrow2D(ctx, tx, ty, tx + 96, ty + 6, '#c81d25', 2.8, 10);

    // Label ∇F(a, b, c)
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(tx + 96, ty - 8, 86, 22);
    ctx.fillStyle = '#b81d24';
    ctx.font = 'bold 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('∇F(a, b, c)', tx + 100, ty + 9);

    // Right-angle symbol between tangent plane edge and ∇F
    ctx.strokeStyle = '#9a1b22';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tx + 12, ty + 1);
    ctx.lineTo(tx + 12, ty - 11);
    ctx.lineTo(tx, ty - 12);
    ctx.stroke();

    // Tangent point (a, b, c)
    ctx.beginPath();
    ctx.arc(tx, ty, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Clean pill for (a, b, c)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.fillRect(tx - 24, ty - 34, 54, 21);
    ctx.strokeRect(tx - 24, ty - 34, 54, 21);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 600 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('(a, b, c)', tx - 20, ty - 19);

    // Label Π on upper-right corner of tangent plane
    ctx.fillStyle = '#8a2230';
    ctx.font = '700 18px "STIX Two Text", Georgia, serif';
    ctx.fillText('Π', pPlane[1].x - 24, pPlane[1].y + 28);
  }

  /* ========================================================================
     4) Slide 8: Interactive Chain-Rule Tree Diagram (Cases 1, 2, 3 — Clase 11)
     ======================================================================== */
  let currentTreeCase = 1;

  const TREE_CASES = {
    1: {
      badge: 'Caso 1: f : ℝ² → ℝ²  y  g : ℝ² → ℝ',
      inter: ['f₁', 'f₂'],
      indep: ['x', 'y'],
      texLines: [
        '\\displaystyle \\frac{\\partial F}{\\partial x} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial x} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial x}',
        '\\displaystyle \\frac{\\partial F}{\\partial y} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial y} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial y}'
      ],
      note: '2 variables intermedias × 2 independientes → 2 caminos por cada parcial.'
    },
    2: {
      badge: 'Caso 2: f : ℝ³ → ℝ³  y  g : ℝ³ → ℝ',
      inter: ['f₁', 'f₂', 'f₃'],
      indep: ['x', 'y', 'z'],
      texLines: [
        '\\displaystyle \\frac{\\partial F}{\\partial x} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial x} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial x} + \\frac{\\partial g}{\\partial f_3}\\frac{\\partial f_3}{\\partial x}',
        '\\displaystyle \\frac{\\partial F}{\\partial y} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial y} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial y} + \\frac{\\partial g}{\\partial f_3}\\frac{\\partial f_3}{\\partial y}',
        '\\displaystyle \\frac{\\partial F}{\\partial z} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial z} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial z} + \\frac{\\partial g}{\\partial f_3}\\frac{\\partial f_3}{\\partial z}'
      ],
      note: '3 variables intermedias × 3 independientes → 3 caminos por cada parcial.'
    },
    3: {
      badge: 'Caso 3: f : ℝ² → ℝ³  y  g : ℝ³ → ℝ',
      inter: ['f₁', 'f₂', 'f₃'],
      indep: ['x', 'y'],
      texLines: [
        '\\displaystyle \\frac{\\partial F}{\\partial x} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial x} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial x} + \\frac{\\partial g}{\\partial f_3}\\frac{\\partial f_3}{\\partial x}',
        '\\displaystyle \\frac{\\partial F}{\\partial y} = \\frac{\\partial g}{\\partial f_1}\\frac{\\partial f_1}{\\partial y} + \\frac{\\partial g}{\\partial f_2}\\frac{\\partial f_2}{\\partial y} + \\frac{\\partial g}{\\partial f_3}\\frac{\\partial f_3}{\\partial y}'
      ],
      note: 'Dimensiones mixtas (3 intermedias, 2 independientes) → 3 caminos para ∂F/∂x y 3 para ∂F/∂y.'
    }
  };

  function renderChainTree2D(canvas, caseNum) {
    if (!canvas) return;
    const cfg = TREE_CASES[caseNum] || TREE_CASES[1];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 470;
    const h = 286;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const rootX = 76;
    const rootY = h / 2;
    const midX = 240;
    const leafX = 408;

    const m = cfg.inter.length;
    const n = cfg.indep.length;
    const leafColors = { x: '#3333b3', y: '#007777', z: '#b81d24' };

    // Compute vertical coordinates for intermediate nodes
    const midSpan = m === 2 ? 124 : 182;
    const midYs = [];
    for (let i = 0; i < m; i++) {
      midYs.push(rootY - midSpan / 2 + (midSpan * i) / (m - 1));
    }

    // Draw edges from root to intermediate nodes
    midYs.forEach((my) => {
      drawArrow2D(ctx, rootX + 46, rootY, midX - 24, my, '#3a3f5c', 2.0, 8);
    });

    // Draw edges & leaf nodes for each intermediate branch
    const subSpan = m === 2 ? 64 : (n === 3 ? 52 : 44);
    midYs.forEach((my) => {
      for (let j = 0; j < n; j++) {
        const varName = cfg.indep[j];
        const col = leafColors[varName] || '#181a24';
        const ly = my - subSpan / 2 + (subSpan * j) / (n - 1);
        drawArrow2D(ctx, midX + 24, my, leafX - 20, ly, col, 1.9, 7.5);

        // Leaf pill
        ctx.beginPath();
        ctx.arc(leafX, ly, 14, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.font = 'italic 700 16px "STIX Two Text", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(varName, leafX, ly + 5);
        ctx.textAlign = 'left';
      }
    });

    // Draw intermediate node pills f1, f2 (, f3)
    midYs.forEach((my, idx) => {
      ctx.beginPath();
      ctx.arc(midX, my, 20, 0, 2 * Math.PI);
      ctx.fillStyle = '#f0f1fc';
      ctx.fill();
      ctx.strokeStyle = '#3333b3';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#181c4a';
      ctx.font = 'italic 700 18px "STIX Two Text", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.inter[idx], midX, my + 6);
      ctx.textAlign = 'left';
    });

    // Draw root box F = g ∘ f
    ctx.fillStyle = '#dadaf2';
    ctx.strokeStyle = '#3333b3';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(14, rootY - 24, 108, 48, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14162b';
    ctx.font = 'italic 700 18px "STIX Two Text", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('F = g ∘ f', 68, rootY + 6);
    ctx.textAlign = 'left';
  }

  function updateTreeSlide(caseNum) {
    currentTreeCase = Math.max(1, Math.min(3, Math.round(Number(caseNum))));
    const cfg = TREE_CASES[currentTreeCase];

    const slider = document.getElementById('tree-case-slider');
    if (slider && Number(slider.value) !== currentTreeCase) {
      slider.value = String(currentTreeCase);
    }

    const canvas = document.getElementById('chain-tree-2d');
    if (canvas) renderChainTree2D(canvas, currentTreeCase);

    const badgeEl = document.getElementById('tree-case-badge');
    if (badgeEl) badgeEl.textContent = cfg.badge;

    const noteEl = document.getElementById('tree-case-note');
    if (noteEl) noteEl.textContent = cfg.note;

    const formulasEl = document.getElementById('tree-case-formulas');
    if (formulasEl) {
      formulasEl.innerHTML = '';
      cfg.texLines.forEach((tex) => {
        const row = document.createElement('div');
        row.style.textAlign = 'center';
        row.style.fontSize = currentTreeCase === 2 ? '15.2px' : '16.5px';
        if (global.katex) {
          global.katex.render(tex, row, { throwOnError: false });
        } else {
          row.textContent = tex;
        }
        formulasEl.appendChild(row);
      });
    }

    const statusEl = document.getElementById('tree-case-status');
    if (statusEl) {
      statusEl.textContent = cfg.badge;
    }
  }

  global.addEventListener('load', () => {
    renderImplicitSphere3D(document.getElementById('implicit-sphere-3d'));
  });

  // Register interactive phone-synced sliders with shared/app.js
  global.DeckSliders = [
    {
      id: 'gradTheta',
      elementId: 'grad-theta-slider',
      label: 'Ángulo θ entre ∇f y dirección unitaria',
      min: 0,
      max: 180,
      step: 15,
      prefix: 'θ = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentGradTheta,
      formatValue: (v) => `θ = ${Math.round(Number(v))}°`,
      onChange: (val) => updateGradSlide(val)
    },
    {
      id: 'treeCase',
      elementId: 'tree-case-slider',
      label: 'Diagrama de árbol (Caso 1, 2 o 3)',
      min: 1,
      max: 3,
      step: 1,
      prefix: 'Caso ',
      decimals: 0,
      autoAdvanceStep: 2,
      getValue: () => currentTreeCase,
      formatValue: (v) => {
        const c = Math.round(Number(v));
        return c === 1 ? 'Caso 1 (ℝ²→ℝ²→ℝ)' : (c === 2 ? 'Caso 2 (ℝ³→ℝ³→ℝ)' : 'Caso 3 (ℝ²→ℝ³→ℝ)');
      },
      onChange: (val) => updateTreeSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderGradDirection2D,
    renderImplicitSphere3D,
    renderChainTree2D
  };
})(window);
