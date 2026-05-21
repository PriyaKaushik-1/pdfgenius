'use strict';
// ── Rotate PDF Tool ────────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'rotate',
  name: 'Rotate PDF',
  desc: 'Rotate individual or all pages in your PDF',
  category: 'organize',
  icon: '🔄',
  color: '#84cc16',
  colorBg: 'rgba(132,204,22,0.12)',
  colorBorder: 'rgba(132,204,22,0.25)',
  colorGlow: 'rgba(132,204,22,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="rotate-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="rotate-input" accept=".pdf">
            <div class="drop-zone-icon">🔄</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Click pages below to select, then choose rotation</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('rotate-input').click()">Choose File</button>
          </div>
          <div id="rotate-thumb-section" style="display:none">
            <div class="flex items-center justify-between mt-4" style="margin-bottom:16px">
              <div>
                <div style="font-size:15px;font-weight:700;color:var(--text-primary)">Select pages to rotate</div>
                <div class="text-sm text-muted mt-2">Click thumbnails to select, or use the controls below</div>
              </div>
              <div class="flex gap-2">
                <button class="btn btn-secondary btn-sm" id="rotate-select-all">Select All</button>
                <button class="btn btn-ghost btn-sm" id="rotate-deselect-all">Deselect</button>
              </div>
            </div>
            <div id="rotate-thumbs"></div>
            <div class="tool-actions" style="margin-top:20px">
              <button class="btn btn-secondary" id="rotate-ccw-btn">↺ Rotate 90° Left</button>
              <button class="btn btn-secondary" id="rotate-cw-btn">↻ Rotate 90° Right</button>
              <button class="btn btn-secondary" id="rotate-180-btn">↕ Rotate 180°</button>
              <div style="flex:1"></div>
              <button class="btn btn-primary btn-lg" id="rotate-apply-btn">🔄 Apply & Download</button>
            </div>
          </div>
          <div class="progress-section" id="rotate-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Rotating pages…</div>
            <div class="progress-subtitle">Applying rotations…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="rotate-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">Pages Rotated!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Options</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Quick Rotate All Pages</label>
                <div style="display:flex;flex-direction:column;gap:8px">
                  <button class="btn btn-secondary btn-sm w-full" id="rotate-all-90cw">↻ All 90° Clockwise</button>
                  <button class="btn btn-secondary btn-sm w-full" id="rotate-all-90ccw">↺ All 90° Counter-CW</button>
                  <button class="btn btn-secondary btn-sm w-full" id="rotate-all-180">↕ All 180°</button>
                </div>
              </div>
              <div class="info-box info">
                <span class="info-box-icon">💡</span>
                <div class="info-box-text">Click page thumbnails to select specific pages, or use "Select All" to rotate every page.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;
    const pageRotations = new Map(); // pageNum (1-indexed) → degrees
    let selectedPages = new Set();
    let numPages = 0;

    const drop = document.getElementById('rotate-drop');
    const input = document.getElementById('rotate-input');
    const thumbSection = document.getElementById('rotate-thumb-section');
    const thumbsContainer = document.getElementById('rotate-thumbs');

    const updateThumbRotation = (pageNum, deg) => {
      const canvas = thumbsContainer.querySelector(`[data-page="${pageNum}"] canvas`);
      if (canvas) {
        canvas.style.transform = `rotate(${deg}deg)`;
        canvas.style.transition = 'transform 0.4s ease';
      }
      const badge = document.getElementById(`rot-badge-${pageNum}`);
      if (badge) {
        badge.textContent = `${deg}°`;
        badge.classList.toggle('hidden', deg === 0);
      }
    };

    const applyRotation = (angle) => {
      const targets = selectedPages.size > 0 ? [...selectedPages] : Array.from({length: numPages}, (_,i) => i+1);
      if (!targets.length) { UI.toast('Select at least one page', 'warn'); return; }
      targets.forEach(p => {
        const current = pageRotations.get(p) || 0;
        const next = ((current + angle) % 360 + 360) % 360;
        pageRotations.set(p, next);
        updateThumbRotation(p, next);
      });
      UI.toast(`Rotated ${targets.length} page(s) by ${angle > 0 ? angle : 360+angle}°`, 'info', '', 2000);
    };

    const handleFile = async (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF files only', 'error'); return; }
      currentFile = file;
      drop.style.display = 'none';
      thumbSection.style.display = '';
      thumbsContainer.innerHTML = '<div style="padding:20px;color:var(--text-muted)">Loading thumbnails…</div>';

      const bytes = await file.arrayBuffer();
      const arr = new Uint8Array(bytes);
      const pdfDoc = await pdfjsLib.getDocument({ data: arr }).promise;
      numPages = pdfDoc.numPages;
      thumbsContainer.innerHTML = '';
      thumbsContainer.className = 'thumb-grid';

      for (let i = 1; i <= numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale: 0.35 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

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

        const rotBadge = document.createElement('div');
        rotBadge.className = 'rotate-angle hidden';
        rotBadge.id = `rot-badge-${i}`;
        wrap.appendChild(rotBadge);

        const pn = document.createElement('div');
        pn.className = 'thumb-page-num';
        pn.textContent = `Page ${i}`;

        item.appendChild(wrap);
        item.appendChild(pn);

        item.addEventListener('click', () => {
          if (selectedPages.has(i)) { selectedPages.delete(i); item.classList.remove('selected'); }
          else { selectedPages.add(i); item.classList.add('selected'); }
        });

        thumbsContainer.appendChild(item);
      }
    };

    UI.setupDropZone(drop, input, (files) => handleFile(files[0]), { accept: '.pdf' });

    // Select all / deselect
    document.getElementById('rotate-select-all').addEventListener('click', () => {
      for (let i = 1; i <= numPages; i++) {
        selectedPages.add(i);
        thumbsContainer.querySelector(`[data-page="${i}"]`)?.classList.add('selected');
      }
    });
    document.getElementById('rotate-deselect-all').addEventListener('click', () => {
      selectedPages.clear();
      thumbsContainer.querySelectorAll('.thumb-item').forEach(el => el.classList.remove('selected'));
    });

    // Rotation buttons
    document.getElementById('rotate-cw-btn').addEventListener('click', () => applyRotation(90));
    document.getElementById('rotate-ccw-btn').addEventListener('click', () => applyRotation(-90));
    document.getElementById('rotate-180-btn').addEventListener('click', () => applyRotation(180));
    document.getElementById('rotate-all-90cw').addEventListener('click', () => { selectedPages.clear(); thumbsContainer.querySelectorAll('.thumb-item').forEach(el => el.classList.remove('selected')); applyRotation(90); });
    document.getElementById('rotate-all-90ccw').addEventListener('click', () => { selectedPages.clear(); thumbsContainer.querySelectorAll('.thumb-item').forEach(el => el.classList.remove('selected')); applyRotation(-90); });
    document.getElementById('rotate-all-180').addEventListener('click', () => { selectedPages.clear(); thumbsContainer.querySelectorAll('.thumb-item').forEach(el => el.classList.remove('selected')); applyRotation(180); });

    document.getElementById('rotate-apply-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      UI.showProgress('rotate-progress', 'Applying rotations…', 'Processing…');
      thumbSection.style.display = 'none';
      try {
        const { PDFDocument, degrees } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = pdfDoc.getPages();
        pages.forEach((page, idx) => {
          const pageNum = idx + 1;
          const rot = pageRotations.get(pageNum) || 0;
          if (rot !== 0) {
            const current = page.getRotation().angle;
            page.setRotation(degrees((current + rot) % 360));
          }
        });
        UI.updateProgress('rotate-progress', 90, 'Saving…');
        const outBytes = await pdfDoc.save();
        UI.updateProgress('rotate-progress', 100, 'Done!');
        setTimeout(() => {
          UI.hideProgress('rotate-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'rotate-download',
            icon: '🔄',
            title: 'PDF Rotated!',
            meta: `${pages.length} pages processed · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download Rotated PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_rotated.pdf`),
            onAnother: () => {
              currentFile = null;
              pageRotations.clear();
              selectedPages.clear();
              numPages = 0;
              drop.style.display = '';
              thumbSection.style.display = 'none';
              document.getElementById('rotate-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('rotate-progress');
        thumbSection.style.display = '';
        UI.toast(`Failed: ${err.message}`, 'error');
      }
    });
  }
});
