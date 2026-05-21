/* =====================================================
   PDFGenius — UI Utilities (ui.js)
   ===================================================== */

'use strict';

window.UI = (() => {
  /* ── Toast System ─────────────────────────────── */
  const toastContainer = () => document.getElementById('toast-container');

  function toast(message, type = 'info', title = '', duration = 4000) {
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warn: '⚠️' };
    const titles = { success: 'Success', error: 'Error', info: 'Info', warn: 'Warning' };
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <div class="toast-body">
        <div class="toast-title">${title || titles[type]}</div>
        <div class="toast-msg">${message}</div>
      </div>
      <button class="toast-close" aria-label="Close">×</button>
    `;
    const closeBtn = el.querySelector('.toast-close');
    const dismiss = () => {
      el.classList.add('exiting');
      setTimeout(() => el.remove(), 350);
    };
    closeBtn.addEventListener('click', dismiss);
    toastContainer().appendChild(el);
    if (duration > 0) setTimeout(dismiss, duration);
    return { dismiss };
  }

  /* ── Modal System ─────────────────────────────── */
  function modal(content, options = {}) {
    const overlay = document.getElementById('modal-overlay');
    const inner = document.getElementById('modal-inner');
    const closeBtn = document.getElementById('modal-close-btn');
    inner.innerHTML = typeof content === 'string' ? content : '';
    if (content instanceof HTMLElement) inner.appendChild(content);
    overlay.style.display = 'flex';
    const close = () => { overlay.style.display = 'none'; options.onClose?.(); };
    closeBtn.onclick = close;
    overlay.onclick = (e) => { if (e.target === overlay) close(); };
    return { close };
  }

  /* ── Progress Bar ─────────────────────────────── */
  function showProgress(sectionId, title = 'Processing…', subtitle = 'Please wait') {
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.classList.add('visible');
    const t = section.querySelector('.progress-title');
    const s = section.querySelector('.progress-subtitle');
    const bar = section.querySelector('.progress-bar-fill');
    const pct = section.querySelector('.progress-pct');
    if (t) t.textContent = title;
    if (s) s.textContent = subtitle;
    if (bar) bar.style.width = '0%';
    if (pct) pct.textContent = '0%';
  }

  function updateProgress(sectionId, percent, message = '') {
    const section = document.getElementById(sectionId);
    if (!section) return;
    const bar = section.querySelector('.progress-bar-fill');
    const pct = section.querySelector('.progress-pct');
    const sub = section.querySelector('.progress-subtitle');
    if (bar) bar.style.width = `${Math.min(100, percent)}%`;
    if (pct) pct.textContent = `${Math.round(percent)}%`;
    if (message && sub) sub.textContent = message;
  }

  function hideProgress(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) section.classList.remove('visible');
  }

  /* ── Download helpers ─────────────────────────── */
  function downloadBytes(bytes, filename) {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }

  function getFileIcon(name) {
    const ext = name.split('.').pop().toLowerCase();
    const icons = {
      pdf: '📄', jpg: '🖼️', jpeg: '🖼️', png: '🖼️', webp: '🖼️', gif: '🖼️',
      doc: '📝', docx: '📝', xls: '📊', xlsx: '📊', ppt: '📑', pptx: '📑',
      txt: '📃', html: '🌐', zip: '🗜️',
    };
    return icons[ext] || '📁';
  }

  /* ── Drop Zone ────────────────────────────────── */
  function setupDropZone(zoneEl, inputEl, onFiles, { multiple = false, accept = '.pdf' } = {}) {
    const handleFiles = (files) => {
      const arr = Array.from(files);
      if (!arr.length) return;
      onFiles(arr);
    };

    zoneEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      zoneEl.classList.add('dragover');
    });
    zoneEl.addEventListener('dragleave', (e) => {
      if (!zoneEl.contains(e.relatedTarget)) zoneEl.classList.remove('dragover');
    });
    zoneEl.addEventListener('drop', (e) => {
      e.preventDefault();
      zoneEl.classList.remove('dragover');
      handleFiles(e.dataTransfer.files);
    });

    if (inputEl) {
      inputEl.multiple = multiple;
      inputEl.accept = accept;
      inputEl.addEventListener('change', () => handleFiles(inputEl.files));
    }
  }

  /* ── PDF.js Renderer ─────────────────────────── */
  async function renderPdfPage(pdfDoc, pageNum, scale = 1.0) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
    return canvas;
  }

  async function renderThumbnails(pdfBytes, container, { onSelect, selectable = true, onRotate } = {}) {
    container.innerHTML = '<div style="padding:20px;color:var(--text-muted);text-align:center">Loading pages…</div>';
    const typedArray = new Uint8Array(pdfBytes);
    const pdfDoc = await pdfjsLib.getDocument({ data: typedArray }).promise;
    const numPages = pdfDoc.numPages;
    container.innerHTML = '';
    container.className = 'thumb-grid';

    const selectedPages = new Set();
    const rotations = new Map();

    for (let i = 1; i <= numPages; i++) {
      const canvas = await renderPdfPage(pdfDoc, i, 0.4);
      const item = document.createElement('div');
      item.className = 'thumb-item';
      item.dataset.page = i;

      const wrap = document.createElement('div');
      wrap.className = 'thumb-canvas-wrap';
      wrap.appendChild(canvas);

      const badge = document.createElement('div');
      badge.className = 'thumb-selected-badge';
      badge.textContent = '✓';
      wrap.appendChild(badge);

      const rotateBadge = document.createElement('div');
      rotateBadge.className = 'rotate-angle hidden';
      rotateBadge.id = `rot-badge-${i}`;
      wrap.appendChild(rotateBadge);

      const pageNum = document.createElement('div');
      pageNum.className = 'thumb-page-num';
      pageNum.textContent = `Page ${i}`;

      const actions = document.createElement('div');
      actions.className = 'thumb-actions gap-2';

      if (onRotate) {
        const rotBtn = document.createElement('button');
        rotBtn.className = 'btn btn-sm btn-secondary btn-icon-sm';
        rotBtn.title = 'Rotate 90°';
        rotBtn.innerHTML = '↻';
        rotBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const current = rotations.get(i) || 0;
          const next = (current + 90) % 360;
          rotations.set(i, next);
          canvas.style.transform = `rotate(${next}deg)`;
          canvas.style.transition = 'transform 0.3s ease';
          rotateBadge.textContent = `${next}°`;
          rotateBadge.classList.toggle('hidden', next === 0);
          onRotate(i, next);
        });
        actions.appendChild(rotBtn);
      }

      item.appendChild(wrap);
      item.appendChild(pageNum);
      if (onRotate) item.appendChild(actions);

      if (selectable) {
        item.addEventListener('click', () => {
          if (selectedPages.has(i)) {
            selectedPages.delete(i);
            item.classList.remove('selected');
          } else {
            selectedPages.add(i);
            item.classList.add('selected');
          }
          onSelect?.(Array.from(selectedPages).sort((a, b) => a - b));
        });
      }

      container.appendChild(item);
    }
    return { numPages, selectedPages, rotations };
  }

  /* ── Show/hide tool sections ──────────────────── */
  function showSection(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('visible'); el.style.display = ''; }
  }
  function hideSection(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('visible'); }
  }

  /* ── Show download section ────────────────────── */
  function showDownload(opts = {}) {
    const { sectionId = 'download-section', icon = '✅', title = 'Done!', meta = '', onDownload, onAnother, downloadLabel = 'Download' } = opts;
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.querySelector('.download-success-icon').textContent = icon;
    section.querySelector('.download-title').textContent = title;
    section.querySelector('.download-meta').textContent = meta;
    const actions = section.querySelector('.download-actions');
    actions.innerHTML = '';

    if (onDownload) {
      const dlBtn = document.createElement('button');
      dlBtn.className = 'btn btn-success btn-lg';
      dlBtn.innerHTML = `⬇️ ${downloadLabel}`;
      dlBtn.addEventListener('click', onDownload);
      actions.appendChild(dlBtn);
    }
    if (onAnother) {
      const againBtn = document.createElement('button');
      againBtn.className = 'btn btn-secondary';
      againBtn.textContent = 'Process Another File';
      againBtn.addEventListener('click', onAnother);
      actions.appendChild(againBtn);
    }
    section.classList.add('visible');
  }

  /* ── Ripple effect on buttons ─────────────────── */
  function addRipple(btn) {
    btn.classList.add('ripple-btn');
    btn.addEventListener('click', (e) => {
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      wave.style.cssText = `
        width: ${size}px; height: ${size}px;
        left: ${e.clientX - rect.left - size / 2}px;
        top: ${e.clientY - rect.top - size / 2}px;
      `;
      btn.appendChild(wave);
      wave.addEventListener('animationend', () => wave.remove());
    });
  }

  /* ── Signature canvas helper ──────────────────── */
  function setupSignatureCanvas(canvasEl, placeholderEl) {
    const ctx = canvasEl.getContext('2d');
    let drawing = false;
    let lastX = 0, lastY = 0;
    let hasDrawn = false;

    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const getPos = (e) => {
      const rect = canvasEl.getBoundingClientRect();
      const scaleX = canvasEl.width / rect.width;
      const scaleY = canvasEl.height / rect.height;
      if (e.touches) {
        return [
          (e.touches[0].clientX - rect.left) * scaleX,
          (e.touches[0].clientY - rect.top) * scaleY
        ];
      }
      return [(e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY];
    };

    const start = (e) => {
      e.preventDefault();
      drawing = true;
      [lastX, lastY] = getPos(e);
      if (!hasDrawn && placeholderEl) placeholderEl.style.opacity = '0';
      hasDrawn = true;
    };
    const move = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const [x, y] = getPos(e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      [lastX, lastY] = [x, y];
    };
    const stop = () => { drawing = false; };

    canvasEl.addEventListener('mousedown', start);
    canvasEl.addEventListener('mousemove', move);
    canvasEl.addEventListener('mouseup', stop);
    canvasEl.addEventListener('mouseleave', stop);
    canvasEl.addEventListener('touchstart', start, { passive: false });
    canvasEl.addEventListener('touchmove', move, { passive: false });
    canvasEl.addEventListener('touchend', stop);

    return {
      clear() {
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
        hasDrawn = false;
        if (placeholderEl) placeholderEl.style.opacity = '1';
      },
      isEmpty() { return !hasDrawn; },
      getDataURL() { return canvasEl.toDataURL('image/png'); }
    };
  }

  /* ── Drag-to-reorder list ─────────────────────── */
  function makeSortable(listEl, onChange) {
    let dragSrc = null;

    listEl.querySelectorAll('[draggable]').forEach(item => {
      item.addEventListener('dragstart', (e) => {
        dragSrc = item;
        item.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
        listEl.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (item !== dragSrc) item.classList.add('drag-over');
      });
      item.addEventListener('dragleave', () => item.classList.remove('drag-over'));
      item.addEventListener('drop', (e) => {
        e.preventDefault();
        item.classList.remove('drag-over');
        if (dragSrc && dragSrc !== item) {
          const items = Array.from(listEl.children);
          const srcIdx = items.indexOf(dragSrc);
          const dstIdx = items.indexOf(item);
          if (srcIdx < dstIdx) listEl.insertBefore(dragSrc, item.nextSibling);
          else listEl.insertBefore(dragSrc, item);
          onChange?.(Array.from(listEl.children));
        }
      });
    });
  }

  /* ── Expose ───────────────────────────────────── */
  return {
    toast, modal,
    showProgress, updateProgress, hideProgress,
    downloadBytes, downloadBlob, formatBytes, getFileIcon,
    setupDropZone, renderPdfPage, renderThumbnails,
    showSection, hideSection, showDownload,
    addRipple, setupSignatureCanvas, makeSortable,
  };
})();
