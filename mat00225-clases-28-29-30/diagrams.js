/* ==========================================================================
   MAT00225 (Clases 28, 29 y 30) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive 2D Vector Field Gallery (Rotational / Expansion / Compression)
   3) Slide 6: Interactive 2D Line Integral Work F·r'(t) around unit circle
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
     2) Slide 3: Interactive 2D Vector Field Gallery (Clase 29)
     ======================================================================== */
  let currentFieldMode = 1; // 1 = rotational (-y,x), 2 = expansion (x,y), 3 = compression (-x,-y)

  function renderVectorField2D(canvas, mode) {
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

    const cx = w / 2;
    const cy = h / 2;
    const sc = 44; // [-3.5, 3.5]

    // Axes
    drawArrow2D(ctx, 26, cy, w - 22, cy, '#9aa1b8', 1.3, 6);
    drawArrow2D(ctx, cx, h - 20, cx, 22, '#9aa1b8', 1.3, 6);
    ctx.fillStyle = '#4a5068';
    ctx.font = 'italic 700 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', w - 16, cy + 5);
    ctx.fillText('y', cx + 7, 25);

    const fieldFn = (x, y) => {
      if (mode === 1) return { fx: -y, fy: x };
      if (mode === 2) return { fx: x, fy: y };
      return { fx: -x, fy: -y };
    };

    const accent = mode === 1 ? '#3333b3' : mode === 2 ? '#007777' : '#b81d24';

    // Grid of arrows
    for (let gx = -3; gx <= 3; gx += 0.75) {
      for (let gy = -2.25; gy <= 2.25; gy += 0.75) {
        if (Math.hypot(gx, gy) < 0.35) continue;
        const { fx, fy } = fieldFn(gx, gy);
        const mag = Math.hypot(fx, fy);
        const lenPx = Math.min(26, 7 + mag * 5.2);
        const ux = fx / mag;
        const uy = fy / mag;
        const px = cx + gx * sc;
        const py = cy - gy * sc;
        const x1 = px - ux * lenPx * 0.42;
        const y1 = py + uy * lenPx * 0.42;
        const x2 = px + ux * lenPx * 0.58;
        const y2 = py - uy * lenPx * 0.58;
        drawArrow2D(ctx, x1, y1, x2, y2, accent, 1.75, 5.5);
      }
    }

    // Center diagnostic probe circle (visual cue of spin vs. expansion/compression)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = mode === 1 ? 'rgba(51,51,179,0.12)' : mode === 2 ? 'rgba(0,119,119,0.12)' : 'rgba(184,29,36,0.12)';
    ctx.fill();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    if (mode === 1) {
      // Curved spin arc around center
      ctx.beginPath();
      ctx.arc(cx, cy, 20, -Math.PI * 0.15, -Math.PI * 1.45, true);
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      const tipA = -Math.PI * 1.45;
      drawArrow2D(
        ctx,
        cx + 20 * Math.cos(tipA + 0.12),
        cy + 20 * Math.sin(tipA + 0.12),
        cx + 20 * Math.cos(tipA),
        cy + 20 * Math.sin(tipA),
        '#b81d24',
        2.4,
        6.5
      );
    } else {
      // 4 radial arrows out or in
      [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((a) => {
        const rIn = 10, rOut = 27;
        const xIn = cx + rIn * Math.cos(a), yIn = cy - rIn * Math.sin(a);
        const xOut = cx + rOut * Math.cos(a), yOut = cy - rOut * Math.sin(a);
        if (mode === 2) drawArrow2D(ctx, xIn, yIn, xOut, yOut, '#007777', 2.2, 6);
        else drawArrow2D(ctx, xOut, yOut, xIn, yIn, '#b81d24', 2.2, 6);
      });
    }

    // Top-left caption badge
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(10, 8, 220, 22);
    ctx.fillStyle = accent;
    ctx.font = 'bold 13px "Source Sans 3", sans-serif';
    const caption =
      mode === 1 ? 'Giro puro · rot(F) = (0, 0, 2)'
      : mode === 2 ? 'Expansión · div(F) = +2 > 0'
      : 'Compresión · div(F) = −2 < 0';
    ctx.fillText(caption, 16, 23);
  }

  function updateFieldSlide(modeVal) {
    currentFieldMode = Math.max(1, Math.min(3, Math.round(Number(modeVal))));
    const slider = document.getElementById('field-mode-slider');
    if (slider && Number(slider.value) !== currentFieldMode) {
      slider.value = String(currentFieldMode);
    }
    const canvas = document.getElementById('vector-field-2d');
    if (canvas) renderVectorField2D(canvas, currentFieldMode);

    const titleEl = document.getElementById('vf-title');
    const texEl = document.getElementById('vf-formula-tex');
    const curlEl = document.getElementById('vf-curl-pill');
    const divEl = document.getElementById('vf-div-pill');
    const statusEl = document.getElementById('field-mode-status');

    if (currentFieldMode === 1) {
      if (titleEl) titleEl.textContent = 'Campo rotacional (remolino antihorario)';
      if (texEl && global.katex) {
        global.katex.render(
          '\\vec{F}(x,y) = (-y,\\, x) \\implies \\nabla\\times\\vec{F} = (0,0,2),\\;\\; \\nabla\\cdot\\vec{F} = 0',
          texEl,
          { throwOnError: false }
        );
      }
      if (curlEl) { curlEl.className = 'status-pill-inline is-bad'; curlEl.textContent = 'rot ≠ 0 (gira)'; }
      if (divEl) { divEl.className = 'status-pill-inline is-ok'; divEl.textContent = 'div = 0 (incompresible)'; }
      if (statusEl) statusEl.textContent = '1 · Rotacional: F = (−y, x)';
    } else if (currentFieldMode === 2) {
      if (titleEl) titleEl.textContent = 'Campo radial expansivo (fuente)';
      if (texEl && global.katex) {
        global.katex.render(
          '\\vec{F}(x,y) = (x,\\, y) \\implies \\nabla\\times\\vec{F} = \\vec{0},\\;\\; \\nabla\\cdot\\vec{F} = +2',
          texEl,
          { throwOnError: false }
        );
      }
      if (curlEl) { curlEl.className = 'status-pill-inline is-ok'; curlEl.textContent = 'rot = 0 (irrotacional)'; }
      if (divEl) { divEl.className = 'status-pill-inline is-ok'; divEl.textContent = 'div = +2 (expansión)'; }
      if (statusEl) statusEl.textContent = '2 · Expansivo: F = (x, y)';
    } else {
      if (titleEl) titleEl.textContent = 'Campo radial compresivo (sumidero)';
      if (texEl && global.katex) {
        global.katex.render(
          '\\vec{F}(x,y) = (-x,\\, -y) \\implies \\nabla\\times\\vec{F} = \\vec{0},\\;\\; \\nabla\\cdot\\vec{F} = -2',
          texEl,
          { throwOnError: false }
        );
      }
      if (curlEl) { curlEl.className = 'status-pill-inline is-ok'; curlEl.textContent = 'rot = 0 (irrotacional)'; }
      if (divEl) { divEl.className = 'status-pill-inline is-bad'; divEl.textContent = 'div = −2 (compresión)'; }
      if (statusEl) statusEl.textContent = '3 · Compresivo: F = (−x, −y)';
    }
  }

  /* ========================================================================
     3) Slide 6: Interactive Line Integral Work F·r'(t) (Clase 30)
     ======================================================================== */
  let currentWorkDeg = 120;

  function renderWorkLine2D(canvas, deg) {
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

    const cx = w / 2;
    const cy = h / 2 + 12;
    const R = 98;
    const t = (deg * Math.PI) / 180;

    // Uniform horizontal field F = (1, 0) in background
    for (let x = 44; x <= w - 44; x += 68) {
      for (let y = 50; y <= h - 26; y += 54) {
        drawArrow2D(ctx, x - 14, y, x + 22, y, 'rgba(72, 118, 210, 0.34)', 1.6, 5.5);
      }
    }

    // Axes (y-axis ends cleanly below top legend banner)
    drawArrow2D(ctx, 30, cy, w - 24, cy, '#9096ad', 1.2, 6);
    drawArrow2D(ctx, cx, h - 14, cx, 38, '#9096ad', 1.2, 6);
    ctx.fillStyle = '#4a5068';
    ctx.font = 'italic 700 14.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', w - 18, cy + 5);
    ctx.fillText('y', cx + 8, 46);

    // Full unit circle faint
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(24, 26, 36, 0.25)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Traversed arc colored by sign: top half (0..pi) red (against F), bottom half (pi..2pi) teal (with F)
    if (deg > 0) {
      const topEnd = Math.min(t, Math.PI);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, -topEnd, true);
      ctx.strokeStyle = '#b81d24';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      if (t > Math.PI) {
        ctx.beginPath();
        ctx.arc(cx, cy, R, -Math.PI, -t, true);
        ctx.strokeStyle = '#007777';
        ctx.lineWidth = 4.2;
        ctx.stroke();
      }
    }

    // Start point A = (1, 0)
    ctx.beginPath();
    ctx.arc(cx + R, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#181a24';
    ctx.fill();
    ctx.fillStyle = '#181a24';
    ctx.font = 'bold 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('t = 0', cx + R + 8, cy + 16);

    // Current particle position P = (cos t, sin t)
    const px = cx + R * Math.cos(t);
    const py = cy - R * Math.sin(t);

    // Local field vector F = (1, 0) attached at P (indigo)
    const vecLen = 62;
    drawArrow2D(ctx, px, py, px + vecLen, py, '#3333b3', 2.8, 8);

    // Local velocity vector r'(t) = (-sin t, cos t) attached at P
    const vx = -Math.sin(t);
    const vy = Math.cos(t);
    const dot = -Math.sin(t); // F · r'(t)
    const velCol = dot > 0.05 ? '#007777' : dot < -0.05 ? '#b81d24' : '#525770';
    drawArrow2D(ctx, px, py, px + vx * vecLen, py - vy * vecLen, velCol, 2.8, 8);

    // Particle marker
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = velCol;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Crisp vector labels (no Unicode combining arrow!)
    const fLblX = Math.min(w - 28, px + vecLen + 5);
    const fLblY = py + 5;
    drawVecText(ctx, 'F', '', fLblX, fLblY, '#3333b3', 14.5);

    const vLblX = Math.max(14, Math.min(w - 50, px + vx * vecLen + (vx >= 0 ? 6 : -34)));
    const vLblY = Math.max(28, Math.min(h - 14, py - vy * vecLen + (vy >= 0 ? -6 : 16)));
    drawVecText(ctx, 'r', "'(t)", vLblX, vLblY, velCol, 14);

    // Top-left legend
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(10, 8, 255, 22);
    ctx.fillStyle = '#363c59';
    ctx.font = '600 12.5px "Source Sans 3", sans-serif';
    ctx.fillText('Rojo: contra F (dW < 0) · Verde: a favor (dW > 0)', 15, 23);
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

  function updateWorkSlide(degVal) {
    currentWorkDeg = Math.max(0, Math.min(360, Math.round(Number(degVal))));
    const slider = document.getElementById('work-t-slider');
    if (slider && Number(slider.value) !== currentWorkDeg) {
      slider.value = String(currentWorkDeg);
    }
    const canvas = document.getElementById('work-line-2d');
    if (canvas) renderWorkLine2D(canvas, currentWorkDeg);

    const t = (currentWorkDeg * Math.PI) / 180;
    const dot = -Math.sin(t);
    const work = Math.cos(t) - 1;
    const fmt = (v) => (Math.abs(v) < 1e-4 ? '0.00' : v.toFixed(2));

    const calcEl = document.getElementById('work-calc-tex');
    if (calcEl && global.katex) {
      global.katex.render(
        `\\begin{aligned}` +
        `\\vec{F}\\cdot\\vec{r}^{\\,\\prime}(t) &= ${fmt(dot)} \\\\[3pt]` +
        `W(t) &= \\int_0^t (-\\sin u)\\,du = \\cos t - 1 = {\\color{#3333b3}${fmt(work)}}` +
        `\\end{aligned}`,
        calcEl,
        { throwOnError: false }
      );
    }

    const pillEl = document.getElementById('work-sign-pill');
    if (pillEl) {
      if (currentWorkDeg === 360) {
        pillEl.className = 'status-pill-inline is-ok';
        pillEl.textContent = 'Vuelta cerrada: W(2π) = 0';
      } else if (dot > 0.05) {
        pillEl.className = 'status-pill-inline is-ok';
        pillEl.textContent = 'A favor del campo (dW > 0)';
      } else if (dot < -0.05) {
        pillEl.className = 'status-pill-inline is-bad';
        pillEl.textContent = 'En contra del campo (dW < 0)';
      } else {
        pillEl.className = 'status-pill-inline is-warn';
        pillEl.textContent = 'Perpendicular al campo (dW = 0)';
      }
    }

    const statusEl = document.getElementById('work-t-status');
    if (statusEl && global.katex) {
      global.katex.render(
        `t = ${formatAnglePi(currentWorkDeg)} \\implies W(t) = ${fmt(work)}`,
        statusEl,
        { throwOnError: false }
      );
    }
  }

  global.DeckSliders = [
    {
      id: 'fieldMode',
      elementId: 'field-mode-slider',
      label: 'Tipo de campo (1: Rotacional | 2: Expansión | 3: Compresión)',
      min: 1,
      max: 3,
      step: 1,
      prefix: 'Campo ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentFieldMode,
      formatValue: (v) => {
        const n = Math.round(Number(v));
        return n === 1 ? '1 · Rotacional (−y, x)' : n === 2 ? '2 · Expansivo (x, y)' : '3 · Compresivo (−x, −y)';
      },
      onChange: (val) => updateFieldSlide(val)
    },
    {
      id: 'workT',
      elementId: 'work-t-slider',
      label: 'Posición angular t sobre el círculo unitario',
      min: 0,
      max: 360,
      step: 30,
      prefix: 't = ',
      suffix: '°',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentWorkDeg,
      formatValue: (v) => `t = ${Math.round(Number(v))}°`,
      onChange: (val) => updateWorkSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderVectorField2D,
    renderWorkLine2D
  };
})(window);
