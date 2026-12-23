/* ==========================================================================
   MAT00225 (Clases 25 y 27) — Procedural 3D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive 3D Spherical Cone-Cap Solid varying φ_max
   3) Slide 5: Interactive 3D Circular Helix with live position r(t) & velocity r'(t)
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

  // Draws a crisp geometric arrow above a vector letter (no combining Unicode glyph boxes!)
  function drawVecText(ctx, letter, suffix, x, y, color, fontSize) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `italic 700 ${fontSize}px "STIX Two Text", Georgia, serif`;
    ctx.fillText(letter, x, y);
    const lw = ctx.measureText(letter).width;
    const ay = y - fontSize * 0.78;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, ay);
    ctx.lineTo(x + lw + 1, ay);
    ctx.lineTo(x + lw - 2.5, ay - 2.3);
    ctx.moveTo(x + lw + 1, ay);
    ctx.lineTo(x + lw - 2.5, ay + 2.3);
    ctx.stroke();
    if (suffix) {
      ctx.font = `600 ${fontSize}px "STIX Two Text", Georgia, serif`;
      ctx.fillText(suffix, x + lw + 2, y);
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
     2) Slide 3: Interactive 3D Spherical Cone-Cap Solid (Clase 25 pp. 9–12)
     ======================================================================== */
  let currentPhiDeg = 45;

  function renderSpherical3D(canvas, phiDeg) {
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
    const cy = h * 0.65;
    const sc = 138;
    const proj = (x, y, z) => ({
      x: cx - x * 0.60 * sc + y * 0.85 * sc,
      y: cy + x * 0.30 * sc + y * 0.22 * sc - z * 0.96 * sc,
      depth: x * 0.65 + y * 0.45 + z * 0.1
    });

    const phiMax = (phiDeg * Math.PI) / 180;
    const pO = proj(0, 0, 0);

    // Draw faint equatorial disk & upper sphere outline (rho = 1)
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const p = proj(Math.cos(a), Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(130, 140, 175, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Projected shadow in xy plane (radius = sin(phiMax))
    const rProj = Math.sin(phiMax);
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const p = proj(rProj * Math.cos(a), rProj * Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(230, 126, 34, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(211, 84, 0, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Axes
    const axX = proj(1.38, 0, 0);
    const axY = proj(0, 1.45, 0);
    const axZ = proj(0, 0, 1.32);
    drawArrow2D(ctx, pO.x, pO.y, axX.x, axX.y, '#181a24', 1.5, 6.5);
    drawArrow2D(ctx, pO.x, pO.y, axY.x, axY.y, '#181a24', 1.5, 6.5);
    drawArrow2D(ctx, pO.x, pO.y, axZ.x, axZ.y, '#181a24', 1.5, 6.5);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', axX.x - 14, axX.y + 10);
    ctx.fillText('y', axY.x + 6, axY.y + 5);
    ctx.fillText('z', axZ.x - 15, axZ.y + 6);

    // Build painter-sorted polygons for cone wall + spherical cap
    const Nth = 32;
    const Nph = 8;
    const polys = [];

    // Cone wall from origin (0,0,0) to rim at (sin(phiMax), cos(phiMax))
    if (phiDeg < 89) {
      for (let i = 0; i < Nth; i++) {
        const t0 = (i / Nth) * Math.PI * 2;
        const t1 = ((i + 1) / Nth) * Math.PI * 2;
        const p1 = proj(rProj * Math.cos(t0), rProj * Math.sin(t0), Math.cos(phiMax));
        const p2 = proj(rProj * Math.cos(t1), rProj * Math.sin(t1), Math.cos(phiMax));
        const tm = (t0 + t1) / 2;
        const light = 0.52 + 0.35 * Math.cos(tm - 0.8);
        const r = Math.round(74 * light + 26);
        const g = Math.round(52 * light + 24);
        const b = Math.round(166 * light + 48);
        polys.push({
          pts: [pO, p1, p2],
          depth: (pO.depth + p1.depth + p2.depth) / 3,
          fill: `rgba(${r},${g},${b},0.84)`,
          stroke: 'rgba(42, 32, 110, 0.22)'
        });
      }
    }

    // Spherical cap rho = 1, phi in [0, phiMax]
    for (let j = 0; j < Nph; j++) {
      const ph0 = (j / Nph) * phiMax;
      const ph1 = ((j + 1) / Nph) * phiMax;
      for (let i = 0; i < Nth; i++) {
        const t0 = (i / Nth) * Math.PI * 2;
        const t1 = ((i + 1) / Nth) * Math.PI * 2;
        const spPt = (ph, th) => proj(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph));
        const a = spPt(ph0, t0);
        const b = spPt(ph0, t1);
        const c = spPt(ph1, t1);
        const d = spPt(ph1, t0);
        const pm = (ph0 + ph1) / 2;
        const tm = (t0 + t1) / 2;
        const nx = Math.sin(pm) * Math.cos(tm);
        const ny = Math.sin(pm) * Math.sin(tm);
        const nz = Math.cos(pm);
        const shade = Math.max(0.25, Math.min(1, 0.45 + 0.35 * ny + 0.45 * nz - 0.15 * nx));
        const rr = Math.round(78 + 70 * shade);
        const gg = Math.round(68 + 64 * shade);
        const bb = Math.round(182 + 64 * shade);
        polys.push({
          pts: [a, b, c, d],
          depth: (a.depth + b.depth + c.depth + d.depth) / 4,
          fill: `rgba(${rr},${gg},${bb},0.88)`,
          stroke: 'rgba(38, 34, 110, 0.18)'
        });
      }
    }

    polys.sort((p, q) => p.depth - q.depth);
    polys.forEach((poly) => {
      ctx.beginPath();
      ctx.moveTo(poly.pts[0].x, poly.pts[0].y);
      for (let k = 1; k < poly.pts.length; k++) ctx.lineTo(poly.pts[k].x, poly.pts[k].y);
      ctx.closePath();
      ctx.fillStyle = poly.fill;
      ctx.fill();
      ctx.strokeStyle = poly.stroke;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    });

    // Rim highlight ring in orange
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const p = proj(rProj * Math.cos(a), rProj * Math.sin(a), Math.cos(phiMax));
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Highlight ray along y-z plane (theta = pi/2) to show angle phi from +z clearly!
    const pZTop = proj(0, 0, 1.24);
    const pRimY = proj(0, Math.sin(phiMax) * 1.18, Math.cos(phiMax) * 1.18);
    drawArrow2D(ctx, pO.x, pO.y, pZTop.x, pZTop.y, '#d97706', 2.4, 7.5);
    drawArrow2D(ctx, pO.x, pO.y, pRimY.x, pRimY.y, '#d97706', 2.4, 7.5);

    // Phi arc in yz plane
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const ph = (i / 20) * phiMax;
      const pt = proj(0, 0.56 * Math.sin(ph), 0.56 * Math.cos(ph));
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const pPhiLbl = proj(0, 0.72 * Math.sin(phiMax * 0.55), 0.72 * Math.cos(phiMax * 0.55));
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(pPhiLbl.x - 4, pPhiLbl.y - 14, 58, 19);
    ctx.fillStyle = '#b81d24';
    ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
    ctx.fillText(`φ = ${phiDeg}°`, pPhiLbl.x, pPhiLbl.y);

    // Top-left label
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Esfera ρ ≤ 1  ·  Sombra en xy (θ ∈ [0, 2π))', 12, 20);
  }

  function formatPhiTex(deg) {
    const map = {
      15: '\\pi/12', 30: '\\pi/6', 45: '\\pi/4', 60: '\\pi/3', 75: '5\\pi/12', 90: '\\pi/2'
    };
    return map[deg] || `${deg}^\\circ`;
  }

  function updateSphericalSlide(degVal) {
    currentPhiDeg = Math.max(15, Math.min(90, Math.round(Number(degVal))));
    const slider = document.getElementById('sph-phi-slider');
    if (slider && Number(slider.value) !== currentPhiDeg) {
      slider.value = String(currentPhiDeg);
    }
    const canvas = document.getElementById('spherical-3d');
    if (canvas) renderSpherical3D(canvas, currentPhiDeg);

    const rad = (currentPhiDeg * Math.PI) / 180;
    const phiTex = formatPhiTex(currentPhiDeg);
    const volNum = (2 * Math.PI / 3) * (1 - Math.cos(rad));
    let exactTex = volNum.toFixed(3);
    let cue = `Cono de abertura $\\varphi = ${phiTex}$ dentro de la esfera $\\rho \\le 1$.`;

    if (currentPhiDeg === 30) {
      exactTex = '\\frac{\\pi}{3}(2-\\sqrt{3})';
      cue = 'Cono angosto z = √3·√(x²+y²) (φ = π/6).';
    } else if (currentPhiDeg === 45) {
      exactTex = '\\frac{\\pi}{3}(2-\\sqrt{2})';
      cue = 'Cono z = √(x²+y²) exacto de Clase 25 (φ = π/4).';
    } else if (currentPhiDeg === 60) {
      exactTex = '\\frac{\\pi}{3}';
      cue = 'Cono abierto z = √(x²+y²)/√3 (φ = π/3).';
    } else if (currentPhiDeg === 90) {
      exactTex = '\\frac{2\\pi}{3}';
      cue = 'Hemisferio superior completo z ≥ 0 (φ = π/2).';
    } else {
      cue = `Sólido esférico con φ ∈ [0, ${currentPhiDeg}°] (V ≈ ${volNum.toFixed(2)}).`;
    }

    const formulaEl = document.getElementById('sph-formula-tex');
    if (formulaEl && global.katex) {
      global.katex.render(
        `\\displaystyle V(T) = \\int_0^{${phiTex}}\\!\\int_0^{2\\pi}\\!\\int_0^1 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\theta\\,d\\varphi = {\\color{#b81d24}${exactTex}}`,
        formulaEl,
        { throwOnError: false }
      );
    }
    const cueEl = document.getElementById('sph-cue-text');
    if (cueEl) cueEl.textContent = cue;

    const statusEl = document.getElementById('sph-phi-status');
    if (statusEl && global.katex) {
      global.katex.render(
        `\\varphi \\in [0,\\, ${phiTex}] \\implies V = ${exactTex}`,
        statusEl,
        { throwOnError: false }
      );
    }
  }

  /* ========================================================================
     3) Slide 5: Interactive 3D Helix r(t) = (cos t, sin t, t/2) & r'(t)
     ======================================================================== */
  let currentCurveDeg = 60;

  function renderHelix3D(canvas, deg) {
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
    const cy = h * 0.78;
    const sc = 78;
    const proj = (x, y, z) => ({
      x: cx - x * 0.62 * sc + y * 0.86 * sc,
      y: cy + x * 0.34 * sc + y * 0.22 * sc - z * 0.78 * sc
    });

    const pO = proj(0, 0, 0);
    const tVal = (deg * Math.PI) / 180;

    // Base unit circle projection on xy
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const p = proj(Math.cos(a), Math.sin(a), 0);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(51, 51, 179, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 51, 179, 0.32)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Axes
    const axX = proj(1.65, 0, 0);
    const axY = proj(0, 1.72, 0);
    const axZ = proj(0, 0, 3.6);
    drawArrow2D(ctx, pO.x, pO.y, axX.x, axX.y, '#181a24', 1.5, 6.5);
    drawArrow2D(ctx, pO.x, pO.y, axY.x, axY.y, '#181a24', 1.5, 6.5);
    drawArrow2D(ctx, pO.x, pO.y, axZ.x, axZ.y, '#181a24', 1.5, 6.5);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', axX.x - 14, axX.y + 10);
    ctx.fillText('y', axY.x + 6, axY.y + 5);
    ctx.fillText('z', axZ.x - 15, axZ.y + 6);

    // Full helix curve faint + traversed curve bold
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const u = (i / 120) * Math.PI * 2;
      const p = proj(Math.cos(u), Math.sin(u), u * 0.5);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = 'rgba(20, 22, 31, 0.28)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    if (tVal > 0.01) {
      const steps = Math.max(8, Math.round(deg / 3));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * tVal;
        const p = proj(Math.cos(u), Math.sin(u), u * 0.5);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = '#14161f';
      ctx.lineWidth = 3.0;
      ctx.stroke();
    }

    // Current point P = r(t)
    const rx = Math.cos(tVal);
    const ry = Math.sin(tVal);
    const rz = tVal * 0.5;
    const pPt = proj(rx, ry, rz);
    const pBase = proj(rx, ry, 0);

    // Vertical drop guide to xy circle
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#737991';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pBase.x, pBase.y); ctx.lineTo(pPt.x, pPt.y);
    ctx.stroke();
    ctx.restore();

    // Position vector r(t) from origin to P (indigo)
    drawArrow2D(ctx, pO.x, pO.y, pPt.x, pPt.y, '#3333b3', 2.4, 8);

    // Velocity vector r'(t) = (-sin t, cos t, 0.5) attached at P (scaled 0.72 for clean view)
    const vx = -Math.sin(tVal);
    const vy = Math.cos(tVal);
    const vz = 0.5;
    const pVelEnd = proj(rx + vx * 0.72, ry + vy * 0.72, rz + vz * 0.72);
    drawArrow2D(ctx, pPt.x, pPt.y, pVelEnd.x, pVelEnd.y, '#b81d24', 2.8, 8.5);

    // Particle dot
    ctx.beginPath();
    ctx.arc(pPt.x, pPt.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#007777';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Crisp vector labels (no Unicode combining arrow!)
    const midPos = proj(rx * 0.45, ry * 0.45, rz * 0.45);
    drawVecText(ctx, 'r', '(t)', midPos.x - 28, midPos.y + 4, '#3333b3', 14);
    const vLblX = Math.max(12, Math.min(w - 58, pVelEnd.x + 6));
    const vLblY = Math.max(24, Math.min(h - 16, pVelEnd.y - 4));
    drawVecText(ctx, 'r', "'(t)", vLblX, vLblY, '#b81d24', 14.5);

    // Legend top-left
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Azul: posición  ·  Rojo: velocidad tangente', 12, 20);
  }

  function formatAnglePi(deg) {
    const map = {
      0: '0', 30: '\\pi/6', 60: '\\pi/3', 90: '\\pi/2',
      120: '2\\pi/3', 150: '5\\pi/6', 180: '\\pi',
      210: '7\\pi/6', 240: '4\\pi/3', 270: '3\\pi/2',
      300: '5\\pi/3', 330: '11\\pi/6', 360: '2\\pi'
    };
    return map[deg] || `${deg}^\\circ`;
  }

  function updateHelixSlide(degVal) {
    currentCurveDeg = Math.max(0, Math.min(360, Math.round(Number(degVal))));
    const slider = document.getElementById('curve-t-slider');
    if (slider && Number(slider.value) !== currentCurveDeg) {
      slider.value = String(currentCurveDeg);
    }
    const canvas = document.getElementById('helix-3d');
    if (canvas) renderHelix3D(canvas, currentCurveDeg);

    const t = (currentCurveDeg * Math.PI) / 180;
    const fmt = (v) => (Math.abs(v) < 1e-4 ? '0.00' : v.toFixed(2));
    const rx = Math.cos(t), ry = Math.sin(t), rz = t * 0.5;
    const vx = -Math.sin(t), vy = Math.cos(t), vz = 0.5;

    const vecEl = document.getElementById('helix-vec-tex');
    if (vecEl && global.katex) {
      global.katex.render(
        `\\begin{aligned}` +
        `{\\color{#3333b3}\\vec{r}(t)} &= (${fmt(rx)},\\; ${fmt(ry)},\\; ${fmt(rz)}) \\\\[3pt]` +
        `{\\color{#b81d24}\\vec{r}^{\\,\\prime}(t)} &= (${fmt(vx)},\\; ${fmt(vy)},\\; ${fmt(vz)})` +
        `\\end{aligned}`,
        vecEl,
        { throwOnError: false }
      );
    }
    const statusEl = document.getElementById('curve-t-status');
    if (statusEl && global.katex) {
      global.katex.render(
        `t = ${formatAnglePi(currentCurveDeg)} \\;\\;(${currentCurveDeg}^\\circ) \\implies \\vec{r}^{\\,\\prime}(t) \\neq \\vec{0}`,
        statusEl,
        { throwOnError: false }
      );
    }
  }

  global.DeckSliders = [
    {
      id: 'sphPhi',
      elementId: 'sph-phi-slider',
      label: 'Abertura esférica φ desde eje +z',
      min: 15,
      max: 90,
      step: 15,
      prefix: 'φ = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentPhiDeg,
      formatValue: (v) => `φ = ${Math.round(Number(v))}°`,
      onChange: (val) => updateSphericalSlide(val)
    },
    {
      id: 'curveT',
      elementId: 'curve-t-slider',
      label: 'Parámetro t sobre la hélice 3D',
      min: 0,
      max: 360,
      step: 30,
      prefix: 't = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentCurveDeg,
      formatValue: (v) => `t = ${Math.round(Number(v))}°`,
      onChange: (val) => updateHelixSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderSpherical3D,
    renderHelix3D
  };
})(window);
