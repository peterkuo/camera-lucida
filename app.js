'use strict';

(() => {
  const el = id => document.getElementById(id);
  const langKey = 'camera-lucida.language';
  const prefsKey = 'camera-lucida.prefs';
  const SHARE_URL = 'https://peterkuo.github.io/camera-lucida/';
  const MAX_IMAGE_DIM = 1400;
  const MAX_EDGE_DIM = 720;
  const SCHEMA_VERSION = 1;

  const DEFAULT_PREFS = {
    schemaVersion: SCHEMA_VERSION,
    preset: 'still-life',
    opacity: 60,
    scale: 100,
    rotate: 0,
    offsetX: 0,
    offsetY: 0,
    flipH: false,
    edgeOn: false,
    threshold: 48,
    inkMode: 'dark',
    keepAwake: true,
    guideGrid: true,
    paperTone: 'warm',
    facingMode: 'environment'
  };

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch {}
  }

  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch {}
  }

  function loadPrefs() {
    const raw = safeGet(prefsKey);
    if (!raw) return { ...DEFAULT_PREFS };
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PREFS };
      const clamp = (v, min, max, fallback) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
      };
      const validPresets = new Set(LucidaPresets.list.map(p => p.id));
      const validInk = new Set(['dark', 'light', 'paper']);
      const validPaper = new Set(['light', 'warm', 'dark']);
      return {
        schemaVersion: SCHEMA_VERSION,
        preset: validPresets.has(parsed.preset) ? parsed.preset : DEFAULT_PREFS.preset,
        opacity: clamp(parsed.opacity, 0, 100, DEFAULT_PREFS.opacity),
        scale: clamp(parsed.scale, 25, 300, DEFAULT_PREFS.scale),
        rotate: clamp(parsed.rotate, -180, 180, DEFAULT_PREFS.rotate),
        offsetX: clamp(parsed.offsetX, -4000, 4000, 0),
        offsetY: clamp(parsed.offsetY, -4000, 4000, 0),
        flipH: Boolean(parsed.flipH),
        edgeOn: Boolean(parsed.edgeOn),
        threshold: clamp(parsed.threshold, 10, 180, DEFAULT_PREFS.threshold),
        inkMode: validInk.has(parsed.inkMode) ? parsed.inkMode : DEFAULT_PREFS.inkMode,
        keepAwake: parsed.keepAwake !== false,
        guideGrid: parsed.guideGrid !== false,
        paperTone: validPaper.has(parsed.paperTone) ? parsed.paperTone : DEFAULT_PREFS.paperTone,
        facingMode: parsed.facingMode === 'user' ? 'user' : 'environment'
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs() {
    prefs.offsetX = Math.round(offsetX);
    prefs.offsetY = Math.round(offsetY);
    safeSet(prefsKey, JSON.stringify(prefs));
  }

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (!choice) choice = matchLanguage(safeGet(langKey));
  let prefs = loadPrefs();
  let locked = false;
  let peeking = false;
  let offsetX = prefs.offsetX;
  let offsetY = prefs.offsetY;
  let resetConfirmTimer = null;
  let resetConfirmPending = false;
  let cameraStream = null;
  let cameraActive = false;
  let cameraMessageKey = 'cameraReady';
  let wakeLock = null;
  let toastTimer = null;
  let renderPending = false;
  let customPhotoLoaded = false;

  // Source image & cached Sobel canvases
  let sourceCanvas = null;
  let edgeSourceCanvas = null;
  let edgeCanvas = null;
  let edgeMapCache = null;
  let edgePixelBuffer = null;

  const language = el('language');
  const dialog = el('helpDialog');
  const viewport = el('viewport');
  const stage = el('stage');
  const stageCtx = stage.getContext('2d');
  const video = el('cameraFeed');

  // Expose guard for site.js update handler
  window.lucidaCanApplyUpdate = () => !cameraActive && !locked && !customPhotoLoaded;

  function activeLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function tr(key) {
    const code = activeLang();
    return (messages[code] && messages[code][key]) || messages.en[key] || key;
  }

  function showToast(text) {
    const node = el('toast');
    node.textContent = text;
    node.hidden = false;
    if (typeof node.showPopover === 'function') {
      try {
        if (node.matches(':popover-open')) node.hidePopover();
        node.showPopover();
      } catch {}
    }
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (typeof node.hidePopover === 'function') {
        try {
          if (node.matches(':popover-open')) node.hidePopover();
        } catch {}
      }
      node.hidden = true;
    }, 1800);
  }

  // Safely render **bold** spans without innerHTML string concatenation
  function fillRichText(node, text) {
    const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
    node.replaceChildren();
    for (const part of parts) {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        node.append(strong);
      } else if (part) {
        node.append(part);
      }
    }
  }

  function updateStatusPill() {
    el('statusBadge').textContent = tr(cameraActive ? 'cameraActive' : cameraMessageKey);
  }

  function translate() {
    const code = activeLang();
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.appTitle;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    el('version').textContent = (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';

    for (const id of ['language', 'help', 'close']) {
      el(id).setAttribute('aria-label', t[id] || messages.en[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.dataset.text;
      if (t[k] || messages.en[k]) node.textContent = t[k] || messages.en[k];
    }
    for (const node of document.querySelectorAll('[data-rich]')) {
      const k = node.dataset.rich;
      fillRichText(node, t[k] || messages.en[k]);
    }

    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
      const params = new URLSearchParams({ app: 'camera-lucida', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }

    el('cameraBtn').querySelector('span').textContent = tr(cameraActive ? 'cameraOff' : 'camera');
    if (resetConfirmPending) clearResetConfirm();
    updateStatusPill();
    updatePresetLabels();
  }

  // Language menu init
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }
  language.onchange = () => {
    choice = matchLanguage(language.value);
    if (choice) safeSet(langKey, choice);
    else safeRemove(langKey);
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => {
    if (!choice) translate();
  });

  // Preset label map
  const PRESET_LABELS = {
    'still-life': 'presetStillLife',
    'vase': 'presetVase',
    'archway': 'presetArchway',
    'portrait': 'presetPortrait',
    'grid': 'presetGrid'
  };

  function buildPresetCards() {
    const grid = el('presetGrid');
    grid.replaceChildren();
    for (const item of LucidaPresets.list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-card';
      btn.dataset.preset = item.id;
      const thumb = LucidaPresets.renderPreset(item.id);
      thumb.className = 'preset-thumb';
      const label = document.createElement('span');
      label.textContent = tr(PRESET_LABELS[item.id]);
      btn.append(thumb, label);
      btn.onclick = () => {
        customPhotoLoaded = false;
        prefs.preset = item.id;
        savePrefs();
        loadSourceCanvas(LucidaPresets.renderPreset(item.id), true);
        el('imageSheet').hidden = true;
        el('imageBtn').setAttribute('aria-expanded', 'false');
        syncControls();
      };
      grid.append(btn);
    }
  }

  function updatePresetLabels() {
    for (const btn of document.querySelectorAll('.preset-card')) {
      const id = btn.dataset.preset;
      const label = btn.querySelector('span');
      if (label && PRESET_LABELS[id]) label.textContent = tr(PRESET_LABELS[id]);
      btn.classList.toggle('is-active', !customPhotoLoaded && prefs.preset === id);
    }
  }

  // Edge processing pipeline
  function rebuildEdgeMap() {
    if (!sourceCanvas) {
      edgeMapCache = null;
      edgeCanvas = null;
      return;
    }
    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    const ratio = Math.min(1, MAX_EDGE_DIM / Math.max(sw, sh));
    const ew = Math.max(2, Math.round(sw * ratio));
    const eh = Math.max(2, Math.round(sh * ratio));
    if (!edgeSourceCanvas) edgeSourceCanvas = document.createElement('canvas');
    edgeSourceCanvas.width = ew;
    edgeSourceCanvas.height = eh;
    const ectx = edgeSourceCanvas.getContext('2d', { willReadFrequently: true });
    ectx.drawImage(sourceCanvas, 0, 0, ew, eh);
    const data = ectx.getImageData(0, 0, ew, eh);
    edgeMapCache = SobelEdge.computeEdgeMap(data.data, ew, eh);
    edgePixelBuffer = new Uint8ClampedArray(ew * eh * 4);
    if (!edgeCanvas) edgeCanvas = document.createElement('canvas');
    edgeCanvas.width = ew;
    edgeCanvas.height = eh;
    paintEdgeCanvas();
  }

  function paintEdgeCanvas() {
    if (!edgeMapCache || !edgeCanvas) return;
    const ctx = edgeCanvas.getContext('2d');
    const out = SobelEdge.renderEdgePixels(edgeMapCache, prefs.threshold, prefs.inkMode, edgePixelBuffer);
    const imgData = new ImageData(out, edgeMapCache.width, edgeMapCache.height);
    ctx.putImageData(imgData, 0, 0);
  }

  function loadSourceCanvas(canvas, resetTransform) {
    sourceCanvas = canvas;
    edgeMapCache = null;
    if (resetTransform) {
      offsetX = 0;
      offsetY = 0;
      prefs.scale = 100;
      prefs.rotate = 0;
      prefs.flipH = false;
      savePrefs();
    }
    if (prefs.edgeOn) rebuildEdgeMap();
    updatePresetLabels();
    scheduleRender();
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast(tr('imageErr'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const ratio = Math.min(1, MAX_IMAGE_DIM / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
        const h = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        customPhotoLoaded = true;
        loadSourceCanvas(c, true);
        el('imageSheet').hidden = true;
        el('imageBtn').setAttribute('aria-expanded', 'false');
        syncControls();
      } catch {
        showToast(tr('imageErr'));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast(tr('imageErr'));
    };
    img.setAttribute('src', url);
  }

  // Rendering the optical tracing stage
  function drawPaperBackdrop(ctx, w, h) {
    if (prefs.paperTone === 'dark') {
      ctx.fillStyle = '#20221f';
      ctx.fillRect(0, 0, w, h);
    } else if (prefs.paperTone === 'light') {
      ctx.fillStyle = '#f8f8f5';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#efe9dc';
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle matte grid dots to give spatial scale on paper preview
    const step = 36;
    ctx.fillStyle = prefs.paperTone === 'dark' ? 'rgba(242,239,232,0.08)' : 'rgba(56,52,44,0.1)';
    for (let y = (h % step) * 0.5; y < h; y += step) {
      for (let x = (w % step) * 0.5; x < w; x += step) {
        ctx.fillRect(Math.round(x), Math.round(y), 1.5, 1.5);
      }
    }
  }

  function render() {
    renderPending = false;
    const rect = viewport.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (stage.width !== Math.round(w * dpr) || stage.height !== Math.round(h * dpr)) {
      stage.width = Math.round(w * dpr);
      stage.height = Math.round(h * dpr);
    }
    stageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stageCtx.clearRect(0, 0, w, h);

    if (!cameraActive) drawPaperBackdrop(stageCtx, w, h);

    // Fixed optical stage reference frame so locking/unlocking never shifts or rescales the trace
    const safeTop = 74;
    const safeBot = 148;
    const availW = Math.max(100, w - 32);
    const availH = Math.max(100, h - safeTop - safeBot);
    const baseCenterX = w * 0.5;
    const baseCenterY = safeTop + availH * 0.5;

    const drawTarget = prefs.edgeOn && edgeCanvas ? edgeCanvas : sourceCanvas;
    if (drawTarget && !peeking && prefs.opacity > 0) {
      const baseScale = Math.min(availW / drawTarget.width, availH / drawTarget.height);
      const drawW = drawTarget.width * baseScale;
      const drawH = drawTarget.height * baseScale;
      const centerX = baseCenterX + offsetX;
      const centerY = baseCenterY + offsetY;

      stageCtx.save();
      stageCtx.globalAlpha = prefs.opacity / 100;
      stageCtx.translate(centerX, centerY);
      stageCtx.rotate((prefs.rotate * Math.PI) / 180);
      const s = prefs.scale / 100;
      stageCtx.scale(prefs.flipH ? -s : s, s);
      stageCtx.drawImage(drawTarget, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      stageCtx.restore();
    }

    if (prefs.guideGrid) {
      const cx = baseCenterX;
      const cy = baseCenterY;
      stageCtx.save();
      stageCtx.strokeStyle = !cameraActive && prefs.paperTone !== 'dark'
        ? 'rgba(120, 92, 48, 0.35)'
        : 'rgba(200, 155, 82, 0.45)';
      stageCtx.lineWidth = 1;
      stageCtx.beginPath();
      stageCtx.moveTo(cx - 18, cy);
      stageCtx.lineTo(cx + 18, cy);
      stageCtx.moveTo(cx, cy - 18);
      stageCtx.lineTo(cx, cy + 18);
      stageCtx.stroke();
      stageCtx.restore();
    }
  }

  function scheduleRender() {
    if (!renderPending) {
      renderPending = true;
      requestAnimationFrame(render);
    }
  }

  // Camera control (graceful fallback on HTTP / denied / missing camera)
  function stopCamera() {
    if (cameraStream) {
      for (const track of cameraStream.getTracks()) track.stop();
      cameraStream = null;
    }
    video.srcObject = null;
    video.hidden = true;
    cameraActive = false;
    cameraMessageKey = 'cameraReady';
    el('cameraBtn').classList.remove('is-active');
    el('cameraBtn').classList.add('is-primary-cue');
    el('cameraBtn').setAttribute('aria-pressed', 'false');
    el('cameraBtn').querySelector('span').textContent = tr('camera');
    updateStatusPill();
    scheduleRender();
  }

  async function startCamera() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      cameraMessageKey = location.protocol === 'https:' ? 'cameraErr' : 'cameraHttp';
      updateStatusPill();
      showToast(tr(cameraMessageKey));
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: prefs.facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      cameraStream = stream;
      video.srcObject = stream;
      video.hidden = false;
      await video.play().catch(() => {});
      cameraActive = true;
      el('cameraBtn').classList.add('is-active');
      el('cameraBtn').classList.remove('is-primary-cue');
      el('cameraBtn').setAttribute('aria-pressed', 'true');
      el('cameraBtn').querySelector('span').textContent = tr('cameraOff');
      updateStatusPill();
      scheduleRender();
    } catch {
      cameraActive = false;
      cameraMessageKey = location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost'
        ? 'cameraErr' : 'cameraHttp';
      updateStatusPill();
      showToast(tr(cameraMessageKey));
    }
  }

  // Wake Lock (never uses silent audio)
  async function syncWakeLock() {
    if (!('wakeLock' in navigator)) return;
    if (prefs.keepAwake && document.visibilityState === 'visible') {
      if (!wakeLock) {
        try {
          wakeLock = await navigator.wakeLock.request('screen');
          wakeLock.addEventListener('release', () => { wakeLock = null; }, { once: true });
        } catch {}
      }
    } else if (wakeLock) {
      try { await wakeLock.release(); } catch {}
      wakeLock = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncWakeLock();
  });

  // Sync UI state from prefs
  function syncControls() {
    document.body.dataset.paper = prefs.paperTone;
    el('opacityRange').value = String(prefs.opacity);
    el('opacityValue').textContent = prefs.opacity + '%';
    el('scaleRange').value = String(prefs.scale);
    el('scaleValue').textContent = prefs.scale + '%';
    el('rotateRange').value = String(prefs.rotate);
    el('rotateValue').textContent = prefs.rotate + '°';
    el('thresholdRange').value = String(prefs.threshold);
    el('thresholdValue').textContent = String(prefs.threshold);
    el('cameraBtn').classList.toggle('is-primary-cue', !cameraActive);
    el('edgeBtn').setAttribute('aria-pressed', String(prefs.edgeOn));
    el('edgeBtn').classList.toggle('is-active', prefs.edgeOn);
    el('flipBtn').setAttribute('aria-pressed', String(prefs.flipH));
    el('switchCamBtn').setAttribute('aria-pressed', String(prefs.facingMode === 'user'));
    el('keepAwakeToggle').checked = prefs.keepAwake;
    el('guideGridToggle').checked = prefs.guideGrid;

    for (const btn of document.querySelectorAll('[data-ink]')) {
      const on = btn.dataset.ink === prefs.inkMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    for (const btn of document.querySelectorAll('[data-paper-btn]')) {
      const on = btn.dataset.paperBtn === prefs.paperTone;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    updatePresetLabels();
  }

  function closeSheets() {
    el('imageSheet').hidden = true;
    el('edgeSheet').hidden = true;
    el('adjustSheet').hidden = true;
    el('imageBtn').setAttribute('aria-expanded', 'false');
    el('edgeBtn').setAttribute('aria-expanded', 'false');
    el('adjustBtn').setAttribute('aria-expanded', 'false');
  }

  function setLocked(state) {
    locked = state;
    if (!locked) {
      peeking = false;
      el('peekBtn').setAttribute('aria-pressed', 'false');
    }
    el('dock').hidden = locked;
    el('lockBar').hidden = !locked;
    el('peekBtn').hidden = !locked;
    el('unlockBtn').hidden = !locked;
    el('lockBtn').classList.toggle('is-active', locked);
    el('lockBtn').setAttribute('aria-pressed', String(locked));
    viewport.classList.toggle('is-locked', locked);
    if (locked) closeSheets();
    showToast(tr(locked ? 'lockedToast' : 'unlockedToast'));
    scheduleRender();
  }

  function resetView() {
    offsetX = 0;
    offsetY = 0;
    prefs.scale = 100;
    prefs.rotate = 0;
    prefs.flipH = false;
    savePrefs();
    syncControls();
    scheduleRender();
  }

  function clearResetConfirm() {
    resetConfirmPending = false;
    if (resetConfirmTimer) {
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
    }
    const btn = el('resetAllBtn');
    if (btn) {
      btn.classList.remove('is-danger-confirm');
      btn.textContent = tr('resetAll');
    }
  }

  function resetAll() {
    clearResetConfirm();
    prefs = { ...DEFAULT_PREFS };
    offsetX = 0;
    offsetY = 0;
    locked = false;
    peeking = false;
    customPhotoLoaded = false;
    safeRemove(prefsKey);
    el('dock').hidden = false;
    el('lockBar').hidden = true;
    el('peekBtn').hidden = true;
    el('peekBtn').setAttribute('aria-pressed', 'false');
    el('unlockBtn').hidden = true;
    el('lockBtn').classList.remove('is-active');
    el('lockBtn').setAttribute('aria-pressed', 'false');
    viewport.classList.remove('is-locked');
    el('errorBanner').hidden = true;
    closeSheets();
    loadSourceCanvas(LucidaPresets.renderPreset(prefs.preset), false);
    syncControls();
    syncWakeLock();
    showToast(tr('resetDone'));
  }

  // Gesture handling: pan + pinch zoom + two-finger rotate
  const pointers = new Map();
  let dragStart = null;
  let pinchStart = null;

  function pinchGeometry() {
    const [a, b] = [...pointers.values()];
    return {
      dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      cx: (a.x + b.x) * 0.5,
      cy: (a.y + b.y) * 0.5
    };
  }

  viewport.addEventListener('pointerdown', e => {
    if (locked || e.button > 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    viewport.setPointerCapture?.(e.pointerId);
    if (pointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY, ox: offsetX, oy: offsetY };
      pinchStart = null;
      viewport.classList.add('is-dragging');
    } else if (pointers.size === 2) {
      const g = pinchGeometry();
      pinchStart = { dist: g.dist, angle: g.angle, scale: prefs.scale, rotate: prefs.rotate, cx: g.cx, cy: g.cy, ox: offsetX, oy: offsetY };
      dragStart = null;
    }
  });

  viewport.addEventListener('pointermove', e => {
    if (locked || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1 && dragStart) {
      offsetX = dragStart.ox + (e.clientX - dragStart.x);
      offsetY = dragStart.oy + (e.clientY - dragStart.y);
      scheduleRender();
    } else if (pointers.size === 2 && pinchStart) {
      const g = pinchGeometry();
      prefs.scale = Math.round(Math.max(25, Math.min(300, pinchStart.scale * (g.dist / pinchStart.dist))));
      let deg = pinchStart.rotate + ((g.angle - pinchStart.angle) * 180) / Math.PI;
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      prefs.rotate = Math.round(deg);
      offsetX = pinchStart.ox + (g.cx - pinchStart.cx);
      offsetY = pinchStart.oy + (g.cy - pinchStart.cy);
      syncControls();
      scheduleRender();
    }
  });

  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (pointers.size === 0) {
      dragStart = null;
      viewport.classList.remove('is-dragging');
      savePrefs();
    } else if (pointers.size === 1) {
      const [remain] = [...pointers.values()];
      dragStart = { x: remain.x, y: remain.y, ox: offsetX, oy: offsetY };
    }
  }
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);

  viewport.addEventListener('wheel', e => {
    if (locked) return;
    e.preventDefault();
    if (e.shiftKey) {
      let next = prefs.rotate + Math.sign(e.deltaY) * 2;
      if (next > 180) next -= 360;
      if (next < -180) next += 360;
      prefs.rotate = next;
    } else {
      const delta = e.deltaY < 0 ? 5 : -5;
      prefs.scale = Math.max(25, Math.min(300, prefs.scale + delta));
    }
    syncControls();
    savePrefs();
    scheduleRender();
  }, { passive: false });

  // Local drag-and-drop image loading
  viewport.addEventListener('dragover', e => {
    e.preventDefault();
    if (!locked) el('dropOverlay').hidden = false;
  });
  viewport.addEventListener('dragleave', () => {
    el('dropOverlay').hidden = true;
  });
  viewport.addEventListener('drop', e => {
    e.preventDefault();
    el('dropOverlay').hidden = true;
    if (locked) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) loadImageFile(file);
  });

  // Wire toolbar and controls
  el('cameraBtn').onclick = () => {
    if (cameraActive) stopCamera();
    else startCamera();
  };

  el('imageBtn').onclick = () => {
    const opening = el('imageSheet').hidden;
    closeSheets();
    el('imageSheet').hidden = !opening;
    el('imageBtn').setAttribute('aria-expanded', String(opening));
  };

  el('adjustBtn').onclick = () => {
    const opening = el('adjustSheet').hidden;
    closeSheets();
    el('adjustSheet').hidden = !opening;
    el('adjustBtn').setAttribute('aria-expanded', String(opening));
  };

  el('edgeBtn').onclick = () => {
    if (!prefs.edgeOn) {
      prefs.edgeOn = true;
      if (!edgeMapCache) rebuildEdgeMap();
      closeSheets();
      el('edgeSheet').hidden = false;
      el('edgeBtn').setAttribute('aria-expanded', 'true');
      savePrefs();
      syncControls();
      showToast(tr('edgeOn'));
      scheduleRender();
    } else if (el('edgeSheet').hidden) {
      closeSheets();
      el('edgeSheet').hidden = false;
      el('edgeBtn').setAttribute('aria-expanded', 'true');
    } else {
      prefs.edgeOn = false;
      closeSheets();
      savePrefs();
      syncControls();
      showToast(tr('edgeOff'));
      scheduleRender();
    }
  };

  el('lockBtn').onclick = () => setLocked(!locked);
  el('unlockBtn').onclick = () => setLocked(false);

  // Hold-to-peek original paper while locked (without unlocking or shifting)
  function startPeek(e) {
    if (!locked) return;
    if (e && e.type === 'pointerdown' && e.button > 0) return;
    peeking = true;
    el('peekBtn').setAttribute('aria-pressed', 'true');
    scheduleRender();
  }

  function endPeek() {
    if (!peeking) return;
    peeking = false;
    el('peekBtn').setAttribute('aria-pressed', 'false');
    scheduleRender();
  }

  el('peekBtn').addEventListener('pointerdown', startPeek);
  el('peekBtn').addEventListener('pointerup', endPeek);
  el('peekBtn').addEventListener('pointercancel', endPeek);
  el('peekBtn').addEventListener('pointerleave', endPeek);
  el('peekBtn').addEventListener('blur', endPeek);
  el('peekBtn').addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      startPeek();
    }
  });
  el('peekBtn').addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') endPeek();
  });

  el('pickImageBtn').onclick = () => el('fileInput').click();
  el('fileInput').onchange = e => {
    const file = e.target.files?.[0];
    if (file) loadImageFile(file);
    e.target.value = '';
  };

  el('opacityRange').oninput = e => {
    prefs.opacity = Number(e.target.value);
    el('opacityValue').textContent = prefs.opacity + '%';
    savePrefs();
    scheduleRender();
  };

  el('scaleRange').oninput = e => {
    prefs.scale = Number(e.target.value);
    el('scaleValue').textContent = prefs.scale + '%';
    savePrefs();
    scheduleRender();
  };

  el('rotateRange').oninput = e => {
    prefs.rotate = Number(e.target.value);
    el('rotateValue').textContent = prefs.rotate + '°';
    savePrefs();
    scheduleRender();
  };

  el('thresholdRange').oninput = e => {
    prefs.threshold = Number(e.target.value);
    el('thresholdValue').textContent = String(prefs.threshold);
    if (!prefs.edgeOn) {
      prefs.edgeOn = true;
      el('edgeBtn').setAttribute('aria-pressed', 'true');
      el('edgeBtn').classList.add('is-active');
    }
    if (!edgeMapCache) rebuildEdgeMap();
    else paintEdgeCanvas();
    savePrefs();
    scheduleRender();
  };

  for (const btn of document.querySelectorAll('[data-ink]')) {
    btn.onclick = () => {
      prefs.inkMode = btn.dataset.ink;
      if (!prefs.edgeOn) prefs.edgeOn = true;
      if (!edgeMapCache) rebuildEdgeMap();
      else paintEdgeCanvas();
      savePrefs();
      syncControls();
      scheduleRender();
    };
  }

  el('flipBtn').onclick = () => {
    prefs.flipH = !prefs.flipH;
    savePrefs();
    syncControls();
    scheduleRender();
  };

  el('resetViewBtn').onclick = resetView;

  // Help dialog & preferences
  el('help').onclick = () => dialog.showModal();
  el('keepAwakeToggle').onchange = e => {
    prefs.keepAwake = e.target.checked;
    savePrefs();
    syncWakeLock();
  };
  el('guideGridToggle').onchange = e => {
    prefs.guideGrid = e.target.checked;
    savePrefs();
    scheduleRender();
  };
  for (const btn of document.querySelectorAll('[data-paper-btn]')) {
    btn.onclick = () => {
      prefs.paperTone = btn.dataset.paperBtn;
      savePrefs();
      syncControls();
      scheduleRender();
    };
  }
  el('switchCamBtn').onclick = () => {
    prefs.facingMode = prefs.facingMode === 'environment' ? 'user' : 'environment';
    savePrefs();
    el('switchCamBtn').setAttribute('aria-pressed', String(prefs.facingMode === 'user'));
    if (cameraActive) startCamera();
    else showToast(tr('switchCam') + ' · ' + tr(prefs.facingMode === 'user' ? 'camFront' : 'camRear'));
  };
  el('resetAllBtn').onclick = () => {
    if (!resetConfirmPending) {
      resetConfirmPending = true;
      const btn = el('resetAllBtn');
      btn.classList.add('is-danger-confirm');
      btn.textContent = tr('resetAllConfirm');
      if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
      resetConfirmTimer = setTimeout(clearResetConfirm, 4000);
      return;
    }
    resetAll();
    dialog.close();
  };
  dialog.addEventListener('close', clearResetConfirm);
  el('errorResetBtn').onclick = resetAll;

  // R053 share action inside Help dialog header
  el('shareBtn').onclick = async () => {
    const shareData = { title: tr('appTitle'), url: SHARE_URL };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(SHARE_URL);
        showToast(tr('linkCopied'));
        return;
      } catch {}
    }
    el('shareUrl').textContent = SHARE_URL;
    el('shareFallback').hidden = false;
  };

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (dialog.open) return;
    const tag = e.target && e.target.tagName;
    const isRange = tag === 'INPUT' && e.target.type === 'range';
    const isTextLike = tag === 'TEXTAREA' || tag === 'SELECT' ||
      (tag === 'INPUT' && !['range', 'checkbox', 'button'].includes(e.target.type));
    if (isTextLike) return;
    if (e.key === '?' || (e.shiftKey && e.key === '/')) {
      e.preventDefault();
      dialog.showModal();
      return;
    }
    if (e.key === 'Escape') {
      closeSheets();
      return;
    }
    if (e.key.toLowerCase() === 'l') {
      setLocked(!locked);
      return;
    }
    if (locked) return;
    if (e.key.toLowerCase() === 'e') {
      el('edgeBtn').click();
    } else if (e.key.toLowerCase() === 'r') {
      resetView();
    } else if (isRange) {
      return;
    } else if (e.key === 'ArrowLeft') {
      offsetX -= e.shiftKey ? 20 : 6;
      savePrefs();
      scheduleRender();
    } else if (e.key === 'ArrowRight') {
      offsetX += e.shiftKey ? 20 : 6;
      savePrefs();
      scheduleRender();
    } else if (e.key === 'ArrowUp') {
      offsetY -= e.shiftKey ? 20 : 6;
      savePrefs();
      scheduleRender();
    } else if (e.key === 'ArrowDown') {
      offsetY += e.shiftKey ? 20 : 6;
      savePrefs();
      scheduleRender();
    } else if (e.key === '+' || e.key === '=') {
      prefs.scale = Math.min(300, prefs.scale + 5);
      syncControls();
      savePrefs();
      scheduleRender();
    } else if (e.key === '-') {
      prefs.scale = Math.max(25, prefs.scale - 5);
      syncControls();
      savePrefs();
      scheduleRender();
    } else if (e.key === '[') {
      prefs.rotate = Math.max(-180, prefs.rotate - 2);
      syncControls();
      savePrefs();
      scheduleRender();
    } else if (e.key === ']') {
      prefs.rotate = Math.min(180, prefs.rotate + 2);
      syncControls();
      savePrefs();
      scheduleRender();
    }
  });

  window.addEventListener('resize', scheduleRender);
  window.addEventListener('pagehide', stopCamera);

  // Global error escape hatch
  window.addEventListener('error', () => {
    el('errorBanner').hidden = false;
  });
  window.addEventListener('unhandledrejection', () => {
    el('errorBanner').hidden = false;
  });

  // Boot
  buildPresetCards();
  translate();
  loadSourceCanvas(LucidaPresets.renderPreset(prefs.preset), false);
  syncControls();
  syncWakeLock();
})();
