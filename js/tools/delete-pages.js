'use strict';
// ── Delete Pages Tool ──────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'delete-pages',
  name: 'Delete Pages',
  desc: 'Remove specific pages from your PDF document',
  category: 'organize',
  icon: '🗑️',
  color: '#ec4899',
  colorBg: 'rgba(236,72,153,0.12)',
  colorBorder: 'rgba(236,72,153,0.25)',
  colorGlow: 'rgba(236,72,153,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="dp-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="dp-input" accept=".pdf">
            <div class="drop-zone-icon">🗑️</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Click pages to mark them for deletion, then apply</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('dp-input').click()">Choose File</button>
          </div>
          <div id="dp-thumb-section" style="display:none">
            <div class="flex items-center justify-between mt-4" style="margin-bottom:12px">
              <div>
                <div style="font-size:15px;font-weight:700;color:var(--text-primary)">
                  Select pages to delete
                  <span id="dp-selected-count" style="margin-left:8px;font-size:13px;color:var(--danger)"></span>
                </div>
                <div class="text-sm text-muted mt-2">Click thumbnails to mark for deletion (red = will be deleted)</div>
              </div>
              <div class="flex gap-2">
                <button class="btn btn-secondary btn-sm" id="dp-clear-sel-btn">Deselect All</button>
              </div>
            </div>
            <div id="dp-thumbs" class="thumb-grid"></div>
            <div class="tool-actions" style="margin-top:20px">
              <button class="btn btn-danger btn-lg" id="dp-apply-btn">🗑️ Delete Selected Pages</button>
              <button class="btn btn-secondary" id="dp-reset-btn">✕ Choose Different File</button>
            </div>
          </div>
          <div class="progress-section" id="dp-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Deleting pages…</div>
            <div class="progress-subtitle">Processing document…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="dp-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">Pages Deleted!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Quick Select</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Delete by Range</label>
                <input type="text" class="form-control" id="dp-range-input" placeholder="e.g. 1, 3-5, 7">
                <button class="btn btn-secondary btn-sm w-full mt-2" id="dp-range-btn">Select Range</button>
              </div>
              <div class="divider"></div>
              <div class="form-group">
                <button class="btn btn-ghost btn-sm w-full" id="dp-select-odd">Select Odd Pages</button>
                <button class="btn btn-ghost btn-sm w-full" id="dp-select-even">Select Even Pages</button>
              </div>
              <div class="info-box warn">
                <span class="info-box-icon">⚠️</span>
                <div class="info-box-text">You must keep at least 1 page. Deletion is permanent once saved.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;
    let numPages = 0;
    let toDelete = new Set();

    const drop = document.getElementById('dp-drop');
    const input = document.getElementById('dp-input');
    const thumbSection = document.getElementById('dp-thumb-section');
    const thumbsContainer = document.getElementById('dp-thumbs');

    const updateCount = () => {
      const count = toDelete.size;
      document.getElementById('dp-selected-count').textContent = count > 0 ? `(${count} marked for deletion)` : '';
    };

    const togglePage = (pageNum) => {
      const item = thumbsContainer.querySelector(`[data-page="${pageNum}"]`);
      if (toDelete.has(pageNum)) {
        toDelete.delete(pageNum);
        item?.classList.remove('selected');
        if (item) item.querySelector('.thumb-canvas-wrap').style.outline = '';
        if (item) item.querySelector('.thumb-canvas-wrap').style.borderColor = '';
      } else {
        toDelete.add(pageNum);
        item?.classList.add('selected');
        if (item) item.querySelector('.thumb-canvas-wrap').style.outline = '2px solid var(--danger)';
        if (item) item.querySelector('.thumb-canvas-wrap').style.borderColor = 'var(--danger)';
      }
      updateCount();
    };

    const handleFile = async (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF only', 'error'); return; }
      currentFile = file;
      toDelete.clear();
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
        const viewport = page.getViewport({ scale: 0.33 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

        const item = document.createElement('div');
        item.className = 'thumb-item';
        item.dataset.page = i;

        const wrap = document.createElement('div');
        wrap.className = 'thumb-canvas-wrap';
        wrap.appendChild(canvas);

        const badge = document.createElement('div');
        badge.className = 'thumb-selected-badge';
        badge.style.cssText = 'background:var(--danger)';
        badge.textContent = '🗑';
        wrap.appendChild(badge);

        const pn = document.createElement('div');
        pn.className = 'thumb-page-num';
        pn.textContent = `Page ${i}`;

        item.appendChild(wrap);
        item.appendChild(pn);

        item.addEventListener('click', () => togglePage(i));
        thumbsContainer.appendChild(item);
      }
    };

    UI.setupDropZone(drop, input, (files) => handleFile(files[0]));

    document.getElementById('dp-clear-sel-btn').addEventListener('click', () => {
      toDelete.forEach(p => {
        const item = thumbsContainer.querySelector(`[data-page="${p}"]`);
        item?.classList.remove('selected');
        if (item) { item.querySelector('.thumb-canvas-wrap').style.outline = ''; item.querySelector('.thumb-canvas-wrap').style.borderColor = ''; }
      });
      toDelete.clear();
      updateCount();
    });

    document.getElementById('dp-range-btn').addEventListener('click', () => {
      const str = document.getElementById('dp-range-input').value;
      str.split(',').forEach(p => {
        p = p.trim();
        if (p.includes('-')) {
          const [s, e] = p.split('-').map(n => parseInt(n));
          for (let i = s; i <= Math.min(e, numPages); i++) togglePage(i);
        } else {
          const n = parseInt(p);
          if (n >= 1 && n <= numPages) togglePage(n);
        }
      });
    });

    document.getElementById('dp-select-odd').addEventListener('click', () => {
      for (let i = 1; i <= numPages; i += 2) if (!toDelete.has(i)) togglePage(i);
    });
    document.getElementById('dp-select-even').addEventListener('click', () => {
      for (let i = 2; i <= numPages; i += 2) if (!toDelete.has(i)) togglePage(i);
    });

    document.getElementById('dp-reset-btn').addEventListener('click', () => {
      currentFile = null;
      toDelete.clear();
      numPages = 0;
      drop.style.display = '';
      thumbSection.style.display = 'none';
      document.getElementById('dp-download').classList.remove('visible');
      document.getElementById('dp-progress').classList.remove('visible');
    });

    document.getElementById('dp-apply-btn').addEventListener('click', async () => {
      if (!currentFile || !toDelete.size) { UI.toast('Select at least one page to delete', 'warn'); return; }
      if (toDelete.size >= numPages) { UI.toast('Cannot delete all pages', 'error'); return; }

      UI.showProgress('dp-progress', 'Deleting pages…', 'Processing…');
      thumbSection.style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const keepPages = [];
        for (let i = 0; i < src.getPageCount(); i++) {
          if (!toDelete.has(i + 1)) keepPages.push(i);
        }
        const newDoc = await PDFDocument.create();
        const copied = await newDoc.copyPages(src, keepPages);
        copied.forEach(p => newDoc.addPage(p));
        UI.updateProgress('dp-progress', 90, 'Saving…');
        const outBytes = await newDoc.save();
        UI.updateProgress('dp-progress', 100, 'Done!');

        setTimeout(() => {
          UI.hideProgress('dp-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'dp-download',
            icon: '🗑️',
            title: `${toDelete.size} Pages Deleted!`,
            meta: `${numPages - toDelete.size} pages remaining · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_edited.pdf`),
            onAnother: () => {
              currentFile = null;
              toDelete.clear();
              numPages = 0;
              drop.style.display = '';
              thumbSection.style.display = 'none';
              document.getElementById('dp-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('dp-progress');
        thumbSection.style.display = '';
        UI.toast(`Failed: ${err.message}`, 'error');
      }
    });
  }
});
