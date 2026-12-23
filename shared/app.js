/* ==========================================================================
   MAT00225 — Presentation Engine + PeerJS QR Remote Host (GitHub Pages Ready)
   ========================================================================== */

(function () {
  'use strict';

  const SLIDE_W = 1280;
  const SLIDE_H = 720;
  const PEER_PREFIX = 'larp-pres-';
  const APP_SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;

  const deckStage = document.getElementById('deck-stage');
  const viewport = document.getElementById('viewport');
  const progressFill = document.getElementById('progress-fill');
  const hud = document.getElementById('hud');
  const hudCounter = document.getElementById('hud-counter');
  const hudRemoteDot = document.getElementById('hud-remote-dot');
  const laserDot = document.getElementById('laser-dot');
  const blackoutOverlay = document.getElementById('blackout-overlay');

  // Modals
  const remoteModal = document.getElementById('remote-modal');
  const qrBox = document.getElementById('qr-box');
  const roomCodeDisplay = document.getElementById('room-code-display');
  const remoteUrlInput = document.getElementById('remote-url-input');
  const remoteStatusBox = document.getElementById('remote-status-box');
  const overviewModal = document.getElementById('overview-modal');
  const overviewGrid = document.getElementById('overview-grid');

  // Interactive sliders (Slide 9 level curves + Slide 11 delta-epsilon limit)
  const cSlider = document.getElementById('c-slider');
  const cStatus = document.getElementById('c-status');
  const canvasCover = document.getElementById('cover-paraboloid');
  const canvasSurf3D = document.getElementById('level-surface-3d');
  const canvasCont2D = document.getElementById('level-contours-2d');

  const deltaSlider = document.getElementById('delta-slider');
  const deltaStatus = document.getElementById('delta-status');

  // State
  let currentSlide = 0;
  let currentStep = 0;
  let isBlackout = false;
  let currentLevelC = 3;
  let currentLimitDelta = 0.9;
  let hudIdleTimer = null;

  // PeerJS Host state
  let roomCode = null;
  let peer = null;
  let peerReady = false;
  const activeConns = new Set();

  /* ------------------------------------------------------------------------
     Responsive Stage Scaling (exact 1280x720 fit inside any screen/projector)
     ------------------------------------------------------------------------ */
  function scaleStage() {
    const scaleX = window.innerWidth / SLIDE_W;
    const scaleY = window.innerHeight / SLIDE_H;
    const scale = Math.min(scaleX, scaleY);
    deckStage.style.transform = `scale(${scale})`;
  }

  window.addEventListener('resize', scaleStage);
  scaleStage();

  /* ------------------------------------------------------------------------
     Step / Fragment Helpers
     ------------------------------------------------------------------------ */
  function getMaxStep(slideIdx) {
    const stepEls = slides[slideIdx].querySelectorAll('[data-step]');
    let max = 0;
    stepEls.forEach((el) => {
      const n = parseInt(el.dataset.step, 10);
      if (!Number.isNaN(n) && n > max) max = n;
    });
    return max;
  }

  function applyStepVisibility(slideIdx, step) {
    slides[slideIdx].dataset.currentStep = String(step);
    const stepEls = slides[slideIdx].querySelectorAll('[data-step]');
    stepEls.forEach((el) => {
      const n = parseInt(el.dataset.step, 10);
      if (n <= step) {
        el.classList.add('revealed');
      } else {
        el.classList.remove('revealed');
      }
    });
  }

  function updateUI() {
    slides.forEach((slide, idx) => {
      if (idx === currentSlide) {
        slide.classList.add('active');
      } else {
        slide.classList.remove('active');
      }
    });

    const maxStep = getMaxStep(currentSlide);
    currentStep = Math.max(0, Math.min(currentStep, maxStep));
    applyStepVisibility(currentSlide, currentStep);

    // Update HUD counter & bottom progress bar
    const stepLabel = maxStep > 0 ? ` · Paso ${currentStep}/${maxStep}` : '';
    hudCounter.textContent = `${currentSlide + 1} / ${totalSlides}${stepLabel}`;

    const slideFrac = maxStep > 0 ? currentStep / maxStep : 1;
    const totalProgress = ((currentSlide + slideFrac) / totalSlides) * 100;
    progressFill.style.width = `${Math.min(100, Math.max(4, totalProgress))}%`;

    // Persist hash cleanly for reload convenience
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', `#slide-${currentSlide + 1}`);
    }

    // Re-render interactive diagrams when visiting a slide that hosts a slider
    if (cSlider && slides[currentSlide].contains(cSlider)) {
      updateLevelDiagrams(currentLevelC, true);
    }
    if (deltaSlider && slides[currentSlide].contains(deltaSlider)) {
      updateLimitDiagram(currentLimitDelta, true);
    }
    if (Array.isArray(window.DeckSliders)) {
      window.DeckSliders.forEach((cfg) => {
        const el = document.getElementById(cfg.elementId);
        if (el && slides[currentSlide].contains(el) && typeof cfg.onChange === 'function') {
          cfg.onChange(cfg.getValue(), true);
        }
      });
    }

    // Broadcast updated state to connected phones
    broadcastState();
  }

  /* ------------------------------------------------------------------------
     Navigation Actions
     ------------------------------------------------------------------------ */
  function next() {
    if (isBlackout) {
      setBlackout(false);
      return;
    }
    const maxStep = getMaxStep(currentSlide);
    if (currentStep < maxStep) {
      currentStep++;
      updateUI();
    } else if (currentSlide < totalSlides - 1) {
      currentSlide++;
      currentStep = 0;
      updateUI();
    }
  }

  function prev() {
    if (isBlackout) {
      setBlackout(false);
      return;
    }
    if (currentStep > 0) {
      currentStep--;
      updateUI();
    } else if (currentSlide > 0) {
      currentSlide--;
      currentStep = getMaxStep(currentSlide);
      updateUI();
    }
  }

  function nextSlideOnly() {
    if (currentSlide < totalSlides - 1) {
      currentSlide++;
      currentStep = 0;
      updateUI();
    }
  }

  function prevSlideOnly() {
    if (currentSlide > 0) {
      currentSlide--;
      currentStep = 0;
      updateUI();
    }
  }

  function goToSlide(idx, revealAll = false) {
    if (idx < 0 || idx >= totalSlides) return;
    currentSlide = idx;
    currentStep = revealAll ? getMaxStep(idx) : 0;
    setBlackout(false);
    closeOverview();
    updateUI();
  }

  function setBlackout(val) {
    isBlackout = Boolean(val);
    blackoutOverlay.classList.toggle('active', isBlackout);
    broadcastState();
  }

  /* ------------------------------------------------------------------------
     Interactive Level Curves (Slide 9)
     ------------------------------------------------------------------------ */
  function formatC(val) {
    const n = Number(val);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function updateLevelDiagrams(cVal, fromRemote = false) {
    currentLevelC = Number(cVal);
    if (cSlider && Number(cSlider.value) !== currentLevelC) {
      cSlider.value = String(currentLevelC);
    }

    if (window.MathDiagrams) {
      if (canvasSurf3D && typeof window.MathDiagrams.renderLevelSurface3D === 'function') {
        window.MathDiagrams.renderLevelSurface3D(canvasSurf3D, currentLevelC);
      }
      if (canvasCont2D && typeof window.MathDiagrams.renderLevelContours2D === 'function') {
        window.MathDiagrams.renderLevelContours2D(canvasCont2D, currentLevelC);
      }
    }

    if (cStatus) {
      const cStr = formatC(currentLevelC);
      let tex = '';
      if (currentLevelC < 0) {
        tex = `c = ${cStr} \\implies L_{${cStr}}(f) = \\emptyset \\text{ (vacío)}`;
      } else if (currentLevelC === 0) {
        tex = `c = 0 \\implies L_{0}(f) = \\{(0,0)\\} \\text{ (un punto)}`;
      } else {
        const rad = Math.sqrt(currentLevelC).toFixed(2);
        tex = `c = ${cStr} \\implies x^2 + y^2 = ${cStr} \\; (r \\approx ${rad})`;
      }

      if (window.katex) {
        window.katex.render(tex, cStatus, { throwOnError: false });
      } else {
        cStatus.textContent = `c = ${cStr}`;
      }
    }

    if (!fromRemote) {
      broadcastState();
    }
  }

  if (cSlider) {
    cSlider.addEventListener('input', (e) => {
      updateLevelDiagrams(parseFloat(e.target.value), false);
    });
  }

  /* ------------------------------------------------------------------------
     Interactive Delta-Epsilon Limit Construction (Slide 11)
     ------------------------------------------------------------------------ */
  function updateLimitDiagram(deltaVal, fromRemote = false) {
    currentLimitDelta = Math.max(0.05, Math.min(1.0, Number(deltaVal)));
    if (deltaSlider && Math.abs(Number(deltaSlider.value) - currentLimitDelta) > 1e-6) {
      deltaSlider.value = currentLimitDelta.toFixed(2);
    }

    // Smoothly map delta in [0.05, 1.00] -> circle radius R in [11, 68] & interval half-height H in [11, 74]
    const t = (currentLimitDelta - 0.05) / 0.95;
    const R = 11 + t * 57;
    const H = 11 + t * 63;
    const cx = 200;
    const cy = 148;
    const lineY = 148;

    const circleEl = document.getElementById('lim-delta-circle');
    const radiusEl = document.getElementById('lim-delta-radius');
    const deltaLbl = document.getElementById('lim-delta-label');
    const epsBand = document.getElementById('lim-eps-band');
    const tickPlus = document.getElementById('lim-tick-plus');
    const tickMinus = document.getElementById('lim-tick-minus');
    const lblPlus = document.getElementById('lim-lbl-plus');
    const lblMinus = document.getElementById('lim-lbl-minus');

    if (circleEl) {
      circleEl.setAttribute('r', R.toFixed(1));
    }
    if (radiusEl) {
      const rx = cx - R * 0.5;
      const ry = cy - R * 0.866;
      radiusEl.setAttribute('x2', rx.toFixed(1));
      radiusEl.setAttribute('y2', ry.toFixed(1));
      radiusEl.style.opacity = R >= 19 ? '1' : '0';
    }
    if (deltaLbl) {
      const lx = cx - R * 0.14;
      const ly = cy - R * 0.52;
      deltaLbl.setAttribute('x', lx.toFixed(1));
      deltaLbl.setAttribute('y', ly.toFixed(1));
      deltaLbl.style.opacity = R >= 26 ? '1' : '0';
    }
    if (epsBand) {
      epsBand.setAttribute('y', (lineY - H).toFixed(1));
      epsBand.setAttribute('height', (2 * H).toFixed(1));
    }
    const showEpsTicks = H >= 24 ? '1' : '0';
    if (tickPlus) {
      tickPlus.setAttribute('y1', (lineY - H).toFixed(1));
      tickPlus.setAttribute('y2', (lineY - H).toFixed(1));
      tickPlus.style.opacity = showEpsTicks;
    }
    if (tickMinus) {
      tickMinus.setAttribute('y1', (lineY + H).toFixed(1));
      tickMinus.setAttribute('y2', (lineY + H).toFixed(1));
      tickMinus.style.opacity = showEpsTicks;
    }
    if (lblPlus) {
      lblPlus.setAttribute('y', (lineY - H + 5).toFixed(1));
      lblPlus.style.opacity = showEpsTicks;
    }
    if (lblMinus) {
      lblMinus.setAttribute('y', (lineY + H + 5).toFixed(1));
      lblMinus.style.opacity = showEpsTicks;
    }

    if (deltaStatus) {
      const dStr = currentLimitDelta.toFixed(2);
      let tex = '';
      if (currentLimitDelta <= 0.16) {
        tex = `\\delta = ${dStr} \\to 0 \\implies f(x,y) \\to L`;
      } else if (currentLimitDelta <= 0.50) {
        tex = `\\delta = ${dStr} \\implies \\text{entorno } [L-\\varepsilon, L+\\varepsilon] \\text{ se estrecha}`;
      } else {
        tex = `\\delta = ${dStr} \\implies f(x,y) \\in [L-\\varepsilon,\\, L+\\varepsilon]`;
      }
      if (window.katex) {
        window.katex.render(tex, deltaStatus, { throwOnError: false });
      } else {
        deltaStatus.textContent = `δ = ${dStr}`;
      }
    }

    if (!fromRemote) {
      broadcastState();
    }
  }

  if (deltaSlider) {
    deltaSlider.addEventListener('input', (e) => {
      updateLimitDiagram(parseFloat(e.target.value), false);
    });
  }

  /* ------------------------------------------------------------------------
     Virtual Laser Pointer (controlled from Phone Remote)
     ------------------------------------------------------------------------ */
  let laserHideTimer = null;

  function updateLaser(xNorm, yNorm, active) {
    clearTimeout(laserHideTimer);
    if (!active) {
      laserDot.classList.remove('active');
      return;
    }
    const px = Math.max(0, Math.min(1, xNorm)) * SLIDE_W;
    const py = Math.max(0, Math.min(1, yNorm)) * SLIDE_H;
    laserDot.style.left = `${px}px`;
    laserDot.style.top = `${py}px`;
    laserDot.classList.add('active');
    laserHideTimer = setTimeout(() => laserDot.classList.remove('active'), 3500);
  }

  /* ------------------------------------------------------------------------
     Overview Grid
     ------------------------------------------------------------------------ */
  function openOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((slide, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'overview-card' + (idx === currentSlide ? ' current' : '');
      const title = slide.dataset.title || `Diapositiva ${idx + 1}`;
      const notes = slide.dataset.notes || '';
      const steps = getMaxStep(idx);
      card.innerHTML = `
        <div class="overview-card-top">
          <span>${idx + 1}. ${escapeHtml(title)}</span>
          <span style="opacity:0.65;font-weight:600">${steps > 0 ? steps + ' clics' : 'Portada'}</span>
        </div>
        <div class="overview-card-body">${escapeHtml(notes.slice(0, 120))}${notes.length > 120 ? '…' : ''}</div>
      `;
      card.addEventListener('click', () => goToSlide(idx, false));
      overviewGrid.appendChild(card);
    });
    overviewModal.classList.add('open');
  }

  function closeOverview() {
    overviewModal.classList.remove('open');
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------------------
     PeerJS Host & QR Code Modal (Opción A — Static GitHub Pages)
     ------------------------------------------------------------------------ */
  function generateRoomCode() {
    const storageKey = 'pres_room_code_' + window.location.pathname;
    const saved = sessionStorage.getItem(storageKey);
    if (saved && /^[A-Z0-9]{4}$/.test(saved)) return saved;
    const alphabet = 'BCDFGHJKMNPQRSTVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    sessionStorage.setItem(storageKey, code);
    return code;
  }

  function getRemoteUrl(code) {
    try {
      const base = APP_SCRIPT_SRC || window.location.href;
      const url = new URL('remote.html', base);
      url.searchParams.set('room', code);
      return url.toString();
    } catch (_) {
      return `../shared/remote.html?room=${code}`;
    }
  }

  function renderQRCode(text) {
    if (typeof window.qrcode !== 'function') {
      qrBox.innerHTML = '<div style="padding:16px;color:#666;font-size:13px;">No se pudo cargar la librería QR (revisa conexión a internet).</div>';
      return;
    }
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    qrBox.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  }

  function updateRemoteStatusUI() {
    const count = activeConns.size;
    if (count > 0) {
      hudRemoteDot.className = 'status-dot connected';
      remoteStatusBox.className = 'remote-status-box ok';
      remoteStatusBox.innerHTML = `<strong>✓ Teléfono conectado</strong> (${count} dispositivo${count > 1 ? 's' : ''}). Ya puedes cerrar esta ventana y controlar la presentación desde tu celular.`;
      return;
    }

    if (window.location.protocol === 'file:') {
      hudRemoteDot.className = 'status-dot offline';
      remoteStatusBox.className = 'remote-status-box warn';
      remoteStatusBox.innerHTML = `<strong>Modo archivo local (file://):</strong> para escanear el QR desde tu teléfono, sube esta carpeta a <strong>GitHub Pages</strong> (gratis, 2 min) o sírvela en tu Wi-Fi local. Revisa <code>README.md</code>.`;
      return;
    }

    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';

    if (peerReady) {
      hudRemoteDot.className = 'status-dot';
      remoteStatusBox.className = isLocalhost ? 'remote-status-box warn' : 'remote-status-box';
      remoteStatusBox.innerHTML = isLocalhost
        ? `<strong>Sala lista (${roomCode})</strong>, pero abriste en <code>localhost</code>. Para conectar tu teléfono, súbelo a <strong>GitHub Pages</strong> o abre esta página usando la IP local de tu laptop.`
        : `<strong>Sala lista (${roomCode}).</strong> Escanea el QR con la cámara de tu teléfono o abre <code>remote.html</code> e ingresa el código.`;
    } else {
      hudRemoteDot.className = 'status-dot offline';
      remoteStatusBox.className = 'remote-status-box';
      remoteStatusBox.textContent = 'Conectando con el servidor de señalización WebRTC (PeerJS)…';
    }
  }

  function getActiveSliderState(slideEl) {
    if (cSlider && slideEl.contains(cSlider)) {
      return {
        id: 'levelC',
        label: 'Plano de corte interactivo z = c',
        min: -1,
        max: 5,
        step: 0.5,
        value: currentLevelC,
        valueText: `c = ${formatC(currentLevelC)}`
      };
    }
    if (deltaSlider && slideEl.contains(deltaSlider)) {
      return {
        id: 'limitDelta',
        label: 'Entorno circular del límite (Radio δ)',
        min: 0.05,
        max: 1.0,
        step: 0.05,
        value: Number(currentLimitDelta.toFixed(2)),
        valueText: `δ = ${currentLimitDelta.toFixed(2)}`,
        prefix: 'δ = ',
        decimals: 2
      };
    }
    if (Array.isArray(window.DeckSliders)) {
      for (const cfg of window.DeckSliders) {
        const el = document.getElementById(cfg.elementId);
        if (el && slideEl.contains(el)) {
          const val = Number(cfg.getValue());
          return {
            id: cfg.id,
            label: cfg.label,
            min: cfg.min,
            max: cfg.max,
            step: cfg.step,
            value: val,
            valueText: typeof cfg.formatValue === 'function' ? cfg.formatValue(val) : String(val),
            prefix: cfg.prefix || '',
            suffix: cfg.suffix || '',
            decimals: typeof cfg.decimals === 'number' ? cfg.decimals : null
          };
        }
      }
    }
    return null;
  }

  function buildStatePacket() {
    const slideEl = slides[currentSlide];
    const nextEl = slides[currentSlide + 1];
    const sliderState = getActiveSliderState(slideEl);
    return {
      type: 'state',
      deckTitle: document.title || 'Presentación',
      slide: currentSlide,
      totalSlides,
      step: currentStep,
      totalSteps: getMaxStep(currentSlide),
      title: slideEl.dataset.title || `Diapositiva ${currentSlide + 1}`,
      nextTitle: nextEl ? (nextEl.dataset.title || `Diapositiva ${currentSlide + 2}`) : 'Fin de la presentación',
      notes: slideEl.dataset.notes || '',
      blackout: isBlackout,
      hasLevelSlider: Boolean(sliderState),
      slider: sliderState,
      levelC: currentLevelC,
      slidesList: slides.map((s, i) => ({
        index: i,
        title: s.dataset.title || `Diapositiva ${i + 1}`,
        steps: getMaxStep(i)
      }))
    };
  }

  function broadcastState() {
    if (activeConns.size === 0) return;
    const packet = buildStatePacket();
    activeConns.forEach((conn) => {
      if (conn.open) {
        try { conn.send(packet); } catch (_) {}
      }
    });
  }

  function handleRemoteCommand(msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.type) {
      case 'next':
        next();
        break;
      case 'prev':
        prev();
        break;
      case 'nextSlide':
        nextSlideOnly();
        break;
      case 'prevSlide':
        prevSlideOnly();
        break;
      case 'goto':
        goToSlide(Number(msg.slide), Boolean(msg.revealAll));
        break;
      case 'toggleBlackout':
        setBlackout(!isBlackout);
        break;
      case 'setLevelC':
        updateLevelDiagrams(Number(msg.value), true);
        broadcastState();
        break;
      case 'setSlider':
        if (msg.id === 'levelC') {
          updateLevelDiagrams(Number(msg.value), true);
        } else if (msg.id === 'limitDelta') {
          if (deltaSlider && slides[currentSlide].contains(deltaSlider) && currentStep < 1) {
            currentStep = 1;
            applyStepVisibility(currentSlide, currentStep);
            const maxStep = getMaxStep(currentSlide);
            hudCounter.textContent = `${currentSlide + 1} / ${totalSlides} · Paso ${currentStep}/${maxStep}`;
          }
          updateLimitDiagram(Number(msg.value), true);
        } else if (Array.isArray(window.DeckSliders)) {
          const cfg = window.DeckSliders.find((s) => s.id === msg.id);
          if (cfg) {
            const el = document.getElementById(cfg.elementId);
            if (el && slides[currentSlide].contains(el) && cfg.autoAdvanceStep && currentStep < cfg.autoAdvanceStep) {
              currentStep = cfg.autoAdvanceStep;
              applyStepVisibility(currentSlide, currentStep);
              const maxStep = getMaxStep(currentSlide);
              hudCounter.textContent = `${currentSlide + 1} / ${totalSlides} · Paso ${currentStep}/${maxStep}`;
            }
            if (typeof cfg.onChange === 'function') {
              cfg.onChange(Number(msg.value), true);
            }
          }
        }
        broadcastState();
        break;
      case 'laser':
        updateLaser(Number(msg.x), Number(msg.y), Boolean(msg.active));
        break;
      case 'requestState':
        broadcastState();
        break;
      default:
        break;
    }
  }

  function initPeerHost() {
    if (peer) return;
    roomCode = generateRoomCode();
    roomCodeDisplay.textContent = roomCode;
    const remoteUrl = getRemoteUrl(roomCode);
    remoteUrlInput.value = remoteUrl;
    renderQRCode(remoteUrl);
    updateRemoteStatusUI();

    if (typeof window.Peer !== 'function') {
      remoteStatusBox.className = 'remote-status-box warn';
      remoteStatusBox.textContent = 'No se pudo cargar PeerJS (verifica tu conexión a internet para usar el control remoto por QR).';
      return;
    }

    const peerId = PEER_PREFIX + roomCode.toLowerCase();
    peer = new window.Peer(peerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    peer.on('open', () => {
      peerReady = true;
      updateRemoteStatusUI();
    });

    peer.on('connection', (conn) => {
      conn.on('open', () => {
        activeConns.add(conn);
        updateRemoteStatusUI();
        conn.send(buildStatePacket());
        // Auto-close QR modal smoothly once phone connects
        if (remoteModal.classList.contains('open')) {
          setTimeout(() => remoteModal.classList.remove('open'), 950);
        }
      });

      conn.on('data', handleRemoteCommand);

      conn.on('close', () => {
        activeConns.delete(conn);
        updateLaser(0, 0, false);
        updateRemoteStatusUI();
      });

      conn.on('error', () => {
        activeConns.delete(conn);
        updateRemoteStatusUI();
      });
    });

    peer.on('error', (err) => {
      if (err && err.type === 'unavailable-id') {
        // Collision: regenerate room code and retry cleanly
        sessionStorage.removeItem('pres_room_code_' + window.location.pathname);
        peer.destroy();
        peer = null;
        peerReady = false;
        initPeerHost();
        return;
      }
      remoteStatusBox.className = 'remote-status-box warn';
      remoteStatusBox.textContent = `Aviso de conexión WebRTC (${err.type || 'red'}). Verifica tu internet o recarga la página.`;
    });
  }

  function openRemoteModal() {
    initPeerHost();
    remoteModal.classList.add('open');
  }

  function closeRemoteModal() {
    remoteModal.classList.remove('open');
  }

  /* ------------------------------------------------------------------------
     Event Listeners (Click, Keyboard, Touch, HUD Buttons)
     ------------------------------------------------------------------------ */
  viewport.addEventListener('click', (e) => {
    if (remoteModal.classList.contains('open') || overviewModal.classList.contains('open')) return;
    if (e.target.closest('[data-no-advance="true"], button, input, a, label')) return;
    next();
  });

  blackoutOverlay.addEventListener('click', () => setBlackout(false));

  document.getElementById('btn-prev').addEventListener('click', (e) => { e.stopPropagation(); prev(); });
  document.getElementById('btn-next').addEventListener('click', (e) => { e.stopPropagation(); next(); });
  document.getElementById('btn-remote').addEventListener('click', (e) => { e.stopPropagation(); openRemoteModal(); });
  document.getElementById('btn-close-modal').addEventListener('click', closeRemoteModal);
  remoteModal.addEventListener('click', (e) => { if (e.target === remoteModal) closeRemoteModal(); });

  document.getElementById('btn-overview').addEventListener('click', (e) => { e.stopPropagation(); openOverview(); });
  document.getElementById('btn-close-overview').addEventListener('click', closeOverview);
  document.getElementById('btn-blackout').addEventListener('click', (e) => { e.stopPropagation(); setBlackout(!isBlackout); });

  document.getElementById('btn-fullscreen').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFullscreen();
  });

  document.getElementById('btn-copy-url').addEventListener('click', () => {
    remoteUrlInput.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(remoteUrlInput.value).then(() => {
        const btn = document.getElementById('btn-copy-url');
        btn.textContent = '¡Copiado!';
        setTimeout(() => { btn.textContent = 'Copiar'; }, 1600);
      });
    } else {
      document.execCommand('copy');
    }
  });

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen && document.exitFullscreen();
    }
  }

  // Keyboard controls
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    switch (e.key) {
      case 'ArrowRight':
      case ' ':
      case 'Enter':
      case 'PageDown':
        e.preventDefault();
        if (!remoteModal.classList.contains('open') && !overviewModal.classList.contains('open')) next();
        break;
      case 'ArrowLeft':
      case 'Backspace':
      case 'PageUp':
        e.preventDefault();
        if (!remoteModal.classList.contains('open') && !overviewModal.classList.contains('open')) prev();
        break;
      case 'r':
      case 'R':
        e.preventDefault();
        remoteModal.classList.contains('open') ? closeRemoteModal() : openRemoteModal();
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'b':
      case 'B':
      case '.':
        e.preventDefault();
        setBlackout(!isBlackout);
        break;
      case 'o':
      case 'O':
      case 'g':
      case 'G':
        e.preventDefault();
        overviewModal.classList.contains('open') ? closeOverview() : openOverview();
        break;
      case 'Escape':
        closeRemoteModal();
        closeOverview();
        if (isBlackout) setBlackout(false);
        break;
      case 'Home':
        goToSlide(0, false);
        break;
      case 'End':
        goToSlide(totalSlides - 1, true);
        break;
      default:
        break;
    }
  });

  // Auto-dim HUD after mouse inactivity so projection stays clean
  function bumpHudActivity() {
    hud.classList.remove('idle');
    clearTimeout(hudIdleTimer);
    hudIdleTimer = setTimeout(() => hud.classList.add('idle'), 3200);
  }
  document.addEventListener('mousemove', bumpHudActivity);
  bumpHudActivity();

  /* ------------------------------------------------------------------------
     Initialize KaTeX, Procedural Diagrams, Hash & Initial State
     ------------------------------------------------------------------------ */
  function bootstrap() {
    // Render KaTeX math across the whole deck
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(document.getElementById('deck-stage'), {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }

    // Render procedural diagrams if present in this deck
    if (window.MathDiagrams && canvasCover && typeof window.MathDiagrams.renderCoverParaboloid === 'function') {
      window.MathDiagrams.renderCoverParaboloid(canvasCover);
    }
    if (cSlider) {
      updateLevelDiagrams(currentLevelC, true);
    }
    if (deltaSlider) {
      updateLimitDiagram(currentLimitDelta, true);
    }
    if (Array.isArray(window.DeckSliders)) {
      window.DeckSliders.forEach((cfg) => {
        const el = document.getElementById(cfg.elementId);
        if (el) {
          el.addEventListener('input', (e) => {
            if (typeof cfg.onChange === 'function') {
              cfg.onChange(parseFloat(e.target.value), false);
            }
            broadcastState();
          });
          if (typeof cfg.onChange === 'function') {
            cfg.onChange(cfg.getValue(), true);
          }
        }
      });
    }

    // Restore slide from URL hash if present
    const m = window.location.hash.match(/^#slide-(\d+)$/);
    if (m) {
      const idx = parseInt(m[1], 10) - 1;
      if (idx >= 0 && idx < totalSlides) currentSlide = idx;
    }

    updateUI();

    // Auto-start PeerJS host silently if running over HTTP(S) so phone can connect immediately
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      initPeerHost();
    }
  }

  window.addEventListener('load', bootstrap);
})();
