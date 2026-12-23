/* ==========================================================================
   MAT00225 (Clases 19, 20 y 21) — Procedural 3D & 2D Mathematical Diagrams
   1) Slide 1: Cover Paraboloid Mesh (MATLAB Parula style)
   2) Slide 3: Interactive Integration-Order Comparator on Triangle D
      (Tipo I dy dx: 2 integrals vs. Tipo II dx dy: 1 integral — Clase 19 pp. 9-11)
   3) Slide 5: Interactive Jacobian Area-Scaling Morph from unit square D_hat
      to parallelogram D via T(u,v) = (2u, u+v) (Clase 20 pp. 7-11)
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
     2) Slide 3: Interactive Integration Order on Triangle D (Clase 19 pp. 9–11)
     ======================================================================== */
  let currentOrderMode = 1; // 1 = Tipo I (dy dx, 2 integrals), 2 = Tipo II (dx dy, 1 integral)

  function renderOrderRegion2D(canvas, mode) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 450;
    const h = 325;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = 248;
    const unit = 148; // (-1,1) -> (cx-148, cy-148), (1,1) -> (cx+148, cy-148)

    const pO = { x: cx, y: cy };
    const pL = { x: cx - unit, y: cy - unit };
    const pR = { x: cx + unit, y: cy - unit };
    const pT = { x: cx, y: cy - unit };

    // Fill triangle D (or split D1 / D2)
    if (mode === 1) {
      // D1 (left) soft amber, D2 (right) soft lavender
      ctx.beginPath();
      ctx.moveTo(pO.x, pO.y); ctx.lineTo(pL.x, pL.y); ctx.lineTo(pT.x, pT.y); ctx.closePath();
      ctx.fillStyle = 'rgba(246, 212, 118, 0.42)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pO.x, pO.y); ctx.lineTo(pT.x, pT.y); ctx.lineTo(pR.x, pR.y); ctx.closePath();
      ctx.fillStyle = 'rgba(148, 168, 240, 0.34)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pO.x, pO.y); ctx.lineTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.closePath();
      ctx.fillStyle = 'rgba(134, 216, 186, 0.36)';
      ctx.fill();
    }

    // Dashed vertical guides at x = -1, x = 1
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#6c728a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y); ctx.lineTo(pL.x, cy);
    ctx.moveTo(pR.x, pR.y); ctx.lineTo(pR.x, cy);
    ctx.stroke();
    ctx.restore();

    // Axes
    drawArrow2D(ctx, 28, cy, w - 24, cy, '#181a24', 1.7, 7);
    drawArrow2D(ctx, w - 24, cy, 28, cy, '#181a24', 1.7, 7);
    drawArrow2D(ctx, cx, h - 18, cx, 32, '#181a24', 1.7, 7);
    drawArrow2D(ctx, cx, 32, cx, h - 18, '#181a24', 1.7, 7);

    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 16px "STIX Two Text", Georgia, serif';
    ctx.fillText('x', w - 18, cy + 5);
    ctx.fillText('y', cx - 5, 22);
    ctx.font = '600 15px "STIX Two Text", Georgia, serif';
    ctx.fillText('−1', pL.x - 10, cy + 20);
    ctx.fillText('1', pR.x - 4, cy + 20);
    ctx.fillText('1', cx - 16, pT.y - 6);

    if (mode === 1) {
      // Vertical sweep arrows in D1 & D2
      [-0.72, -0.45, -0.22].forEach((u) => {
        const x = cx + u * unit;
        const yBot = cy - Math.abs(u) * unit;
        drawArrow2D(ctx, x, yBot - 3, x, pT.y + 4, '#b81d24', 1.8, 6.5);
      });
      [0.22, 0.45, 0.72].forEach((u) => {
        const x = cx + u * unit;
        const yBot = cy - Math.abs(u) * unit;
        drawArrow2D(ctx, x, yBot - 3, x, pT.y + 4, '#6d28d9', 1.8, 6.5);
      });

      // Colored borders matching Clase 19 p. 10
      ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();

      ctx.strokeStyle = '#b81d24'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pO.x, pO.y); ctx.stroke();

      ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(pO.x, pO.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();

      // Split divider x = 0
      ctx.strokeStyle = '#14161f'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(pO.x, pO.y); ctx.lineTo(pT.x, pT.y); ctx.stroke();

      ctx.font = 'bold 16px "STIX Two Text", Georgia, serif';
      ctx.fillStyle = '#2b6cb0';
      ctx.fillText('y = 1', cx - 88, pT.y - 10);
      ctx.fillText('y = 1', cx + 48, pT.y - 10);
      ctx.fillStyle = '#b81d24';
      ctx.fillText('y = −x', cx - 126, cy - 36);
      ctx.fillStyle = '#7e22ce';
      ctx.fillText('y = x', cx + 76, cy - 36);

      ctx.fillStyle = '#14161f';
      ctx.font = 'italic 700 20px "STIX Two Text", Georgia, serif';
      ctx.fillText('D₁', cx - 64, pT.y + 34);
      ctx.fillText('D₂', cx + 42, pT.y + 34);
    } else {
      // Horizontal sweep arrows across unified D
      [0.25, 0.50, 0.75, 0.92].forEach((v) => {
        const y = cy - v * unit;
        const xL = cx - v * unit;
        const xR = cx + v * unit;
        drawArrow2D(ctx, xL + 4, y, xR - 4, y, '#007777', 2.0, 7);
      });

      // Colored left/right borders matching Clase 19 p. 11
      ctx.strokeStyle = '#14161f'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();

      ctx.strokeStyle = '#b81d24'; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pO.x, pO.y); ctx.stroke();

      ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(pO.x, pO.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();

      ctx.font = 'bold 16px "STIX Two Text", Georgia, serif';
      ctx.fillStyle = '#b81d24';
      ctx.fillText('x = −y', cx - 132, cy - 36);
      ctx.fillStyle = '#2b6cb0';
      ctx.fillText('x = y', cx + 76, cy - 36);

      ctx.fillStyle = '#0a4f4f';
      ctx.font = 'italic 700 20px "STIX Two Text", Georgia, serif';
      ctx.fillText('D', cx + 14, pT.y + 36);
      ctx.font = 'bold 14px "Source Sans 3", sans-serif';
      ctx.fillText('1 sola pieza', cx + 38, pT.y - 12);
    }
  }

  function updateOrderSlide(modeVal) {
    currentOrderMode = Number(modeVal) >= 2 ? 2 : 1;
    const slider = document.getElementById('order-mode-slider');
    if (slider && Number(slider.value) !== currentOrderMode) {
      slider.value = String(currentOrderMode);
    }

    const canvas = document.getElementById('order-region-2d');
    if (canvas) renderOrderRegion2D(canvas, currentOrderMode);

    const texEl = document.getElementById('order-formula-tex');
    const titleEl = document.getElementById('order-mode-title');
    const pillEl = document.getElementById('order-mode-pill');
    const statusEl = document.getElementById('order-mode-status');

    if (currentOrderMode === 1) {
      if (titleEl) titleEl.textContent = 'Orden dy dx (Tipo I) — obliga a partir D = D₁ ∪ D₂';
      if (texEl && global.katex) {
        global.katex.render(
          '\\displaystyle \\iint_D f\\,dA = \\int_{-1}^0\\!\\int_{{\\color{#b81d24}-x}}^{{\\color{#2b6cb0}1}} f\\,dy\\,dx + \\int_0^1\\!\\int_{{\\color{#7e22ce}x}}^{{\\color{#2b6cb0}1}} f\\,dy\\,dx',
          texEl,
          { throwOnError: false }
        );
      }
      if (pillEl) {
        pillEl.className = 'status-pill-inline is-bad';
        pillEl.textContent = '2 integrales (más largo)';
      }
      if (statusEl) statusEl.textContent = 'Tipo I (dy dx) → 2 integrales';
    } else {
      if (titleEl) titleEl.textContent = 'Orden dx dy (Tipo II) — ¡una sola región continua!';
      if (texEl && global.katex) {
        global.katex.render(
          '\\displaystyle \\iint_D f\\,dA = \\int_0^1\\!\\int_{{\\color{#b81d24}-y}}^{{\\color{#2b6cb0}y}} f(x,y)\\,dx\\,dy',
          texEl,
          { throwOnError: false }
        );
      }
      if (pillEl) {
        pillEl.className = 'status-pill-inline is-ok';
        pillEl.textContent = '✓ 1 sola integral (óptimo)';
      }
      if (statusEl) statusEl.textContent = 'Tipo II (dx dy) → ¡1 sola integral!';
    }
  }

  /* ========================================================================
     3) Slide 5: Interactive Jacobian Area-Scaling Morph (Clase 20 pp. 7–11)
        Interpolates T_t(u,v) = ((1+t)u, v + t*u) from D_hat [0,1]^2 to D
     ======================================================================== */
  let currentMorphT = 0.0;

  function renderJacobianMorph2D(canvas, t) {
    if (!canvas) return 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 480;
    const h = 345;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const ox = 84;
    const oy = 290;
    const unit = 122; // 2 units = 244px
    const toPx = (x, y) => ({ x: ox + x * unit, y: oy - y * unit });

    // Background fine grid
    ctx.strokeStyle = '#eceef7';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 2.4; g += 0.25) {
      const a = toPx(g, -0.2);
      const b = toPx(g, 2.25);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = toPx(-0.3, g);
      const d = toPx(2.45, g);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }

    // Axes
    drawArrow2D(ctx, ox - 32, oy, ox + 2.45 * unit, oy, '#181a24', 1.7, 7);
    drawArrow2D(ctx, ox, oy + 26, ox, oy - 2.22 * unit, '#181a24', 1.7, 7);
    ctx.fillStyle = '#14161f';
    ctx.font = 'italic 700 15.5px "STIX Two Text", Georgia, serif';
    ctx.fillText('x / u', ox + 2.48 * unit, oy + 5);
    ctx.fillText('y / v', ox - 14, oy - 2.26 * unit);
    ctx.font = '600 13.5px "STIX Two Text", Georgia, serif';
    [1, 2].forEach((k) => {
      const px = toPx(k, 0);
      const py = toPx(0, k);
      ctx.fillText(String(k), px.x - 4, oy + 18);
      ctx.fillText(String(k), ox - 16, py.y + 5);
    });
    ctx.fillText('0', ox - 14, oy + 16);

    // Ghost reference: original unit square D_hat in dashed crimson (Area = 1)
    const sq = [toPx(0, 0), toPx(1, 0), toPx(1, 1), toPx(0, 1)];
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(sq[0].x, sq[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(sq[i].x, sq[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(184, 29, 36, 0.12)';
    ctx.fill();
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();

    // Ghost target: parallelogram D in faint indigo outline
    const pg = [toPx(0, 0), toPx(2, 1), toPx(2, 2), toPx(0, 1)];
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pg[0].x, pg[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pg[i].x, pg[i].y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(51, 51, 179, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Live morphed region T_t([0,1]^2) where x = (1+t)u, y = v + t*u -> det = 1 + t!
    const mapPt = (u, v) => toPx((1 + t) * u, v + t * u);
    const cur = [mapPt(0, 0), mapPt(1, 0), mapPt(1, 1), mapPt(0, 1)];

    ctx.beginPath();
    ctx.moveTo(cur[0].x, cur[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(cur[i].x, cur[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(72, 72, 196, 0.34)';
    ctx.fill();
    ctx.strokeStyle = '#2d2da8';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Internal morphed 4x4 grid cells so stretching is visually obvious!
    ctx.strokeStyle = 'rgba(45, 45, 168, 0.34)';
    ctx.lineWidth = 1.1;
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      const a = mapPt(f, 0);
      const b = mapPt(f, 1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = mapPt(0, f);
      const d = mapPt(1, f);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }

    // Clean labels
    const center = mapPt(0.5, 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(center.x - 42, center.y - 13, 84, 24);
    ctx.fillStyle = '#1e2068';
    ctx.font = 'bold 14.5px "Source Sans 3", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Área = ${(1 + t).toFixed(2)}`, center.x, center.y + 4);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#b81d24';
    ctx.font = 'bold 13px "Source Sans 3", sans-serif';
    const dPre = 'Cuadrado ';
    ctx.fillText(dPre, ox + 8, oy - 8);
    const dX = ox + 8 + ctx.measureText(dPre).width;
    ctx.fillText('D', dX, oy - 8);
    const dW = ctx.measureText('D').width;
    ctx.strokeStyle = '#b81d24';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dX + 1, oy - 19);
    ctx.lineTo(dX + dW / 2, oy - 23);
    ctx.lineTo(dX + dW - 1, oy - 19);
    ctx.stroke();
    ctx.fillText(' (Área = 1)', dX + dW, oy - 8);

    if (t >= 0.85) {
      ctx.fillStyle = '#2d2da8';
      ctx.font = 'bold 13.5px "Source Sans 3", sans-serif';
      ctx.fillText('Romboide D (Área = 2)', ox + 1.38 * unit, oy - 2.02 * unit);
    }

    return 1 + t;
  }

  function updateMorphSlide(tVal) {
    currentMorphT = Math.max(0, Math.min(1, Number(tVal)));
    const slider = document.getElementById('jacobian-t-slider');
    if (slider && Math.abs(Number(slider.value) - currentMorphT) > 1e-6) {
      slider.value = currentMorphT.toFixed(2);
    }

    const canvas = document.getElementById('jacobian-morph-2d');
    const area = canvas ? renderJacobianMorph2D(canvas, currentMorphT) : 1 + currentMorphT;

    const statusEl = document.getElementById('jacobian-t-status');
    if (statusEl) {
      const tex = currentMorphT >= 0.99
        ? `T(u,v)=(2u, u+v) \\implies A(D) = |\\det J_T|\\cdot A(\\widehat{D}) = 2\\cdot 1 = 2`
        : `t = ${currentMorphT.toFixed(2)} \\implies \\text{factor de área} = ${area.toFixed(2)}`;
      if (global.katex) global.katex.render(tex, statusEl, { throwOnError: false });
      else statusEl.textContent = `t = ${currentMorphT.toFixed(2)}, Área = ${area.toFixed(2)}`;
    }
  }

  global.DeckSliders = [
    {
      id: 'orderMode',
      elementId: 'order-mode-slider',
      label: 'Orden de integración (1: Tipo I | 2: Tipo II)',
      min: 1,
      max: 2,
      step: 1,
      prefix: 'Tipo ',
      decimals: 0,
      autoAdvanceStep: 1,
      getValue: () => currentOrderMode,
      formatValue: (v) => (Number(v) >= 2 ? 'Tipo II (dx dy · 1 integral)' : 'Tipo I (dy dx · 2 integrales)'),
      onChange: (val) => updateOrderSlide(val)
    },
    {
      id: 'jacMorph',
      elementId: 'jacobian-t-slider',
      label: 'Deformación T(u,v): cuadrado → romboide',
      min: 0.0,
      max: 1.0,
      step: 0.1,
      prefix: 't = ',
      decimals: 1,
      autoAdvanceStep: 1,
      getValue: () => currentMorphT,
      formatValue: (v) => (Number(v) >= 0.99 ? 't = 1.0 (D: Área = 2)' : `t = ${Number(v).toFixed(1)} (Área = ${(1 + Number(v)).toFixed(1)})`),
      onChange: (val) => updateMorphSlide(val)
    }
  ];

  global.MathDiagrams = {
    renderCoverParaboloid,
    renderOrderRegion2D,
    renderJacobianMorph2D
  };
})(window);
