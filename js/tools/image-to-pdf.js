'use strict';
// ── Image to PDF Tool ──────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'image-to-pdf',
  name: 'Image to PDF',
  desc: 'Convert JPG, PNG, WebP images into a PDF document',
  category: 'to-pdf',
  icon: '🖼️',
  color: '#f59e0b',
  colorBg: 'rgba(245,158,11,0.12)',
  colorBorder: 'rgba(245,158,11,0.25)',
  colorGlow: 'rgba(245,158,11,0.3)',
  accepts: 'image/*',
  multiple: true,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="img2pdf-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="img2pdf-input" accept="image/*" multiple>
            <div class="drop-zone-icon">🖼️</div>
            <div class="drop-zone-title">Drop images here</div>
            <div class="drop-zone-subtitle">Each image becomes one PDF page. Drag to reorder.</div>
            <div class="drop-zone-formats">
              <span class="format-chip">JPG</span>
              <span class="format-chip">PNG</span>
              <span class="format-chip">WebP</span>
              <span class="format-chip">GIF</span>
            </div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('img2pdf-input').click()">Choose Images</button>
          </div>
          <div id="img2pdf-preview" class="file-list mt-4" style="display:none"></div>
          <div class="add-more-btn mt-2" id="img2pdf-add-more" style="display:none">
            <input type="file" id="img2pdf-add-input" accept="image/*" multiple>
            ＋ Add more images
          </div>
          <div class="tool-actions" id="img2pdf-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="img2pdf-btn">🖼️ Convert to PDF</button>
            <button class="btn btn-secondary" id="img2pdf-clear-btn">✕ Clear All</button>
          </div>
          <div class="progress-section" id="img2pdf-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Converting images…</div>
            <div class="progress-subtitle">Embedding images into PDF…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="img2pdf-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">PDF Created!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Page Settings</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Page Size</label>
                <select class="form-control" id="img2pdf-pagesize">
                  <option value="fit">Fit to image (auto)</option>
                  <option value="a4">A4 (210×297 mm)</option>
                  <option value="letter">Letter (8.5×11 in)</option>
                  <option value="a3">A3 (297×420 mm)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Orientation</label>
                <select class="form-control" id="img2pdf-orient">
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                  <option value="auto">Auto (match image)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Margin</label>
                <select class="form-control" id="img2pdf-margin">
                  <option value="0">No margin</option>
                  <option value="20" selected>Small (20px)</option>
                  <option value="40">Medium (40px)</option>
                  <option value="80">Large (80px)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Output Filename</label>
                <input type="text" class="form-control" id="img2pdf-filename" value="images" placeholder="images">
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    const files = [];
    const drop = document.getElementById('img2pdf-drop');
    const input = document.getElementById('img2pdf-input');
    const addInput = document.getElementById('img2pdf-add-input');
    const preview = document.getElementById('img2pdf-preview');
    const addMore = document.getElementById('img2pdf-add-more');
    const actions = document.getElementById('img2pdf-actions');

    const PAGE_SIZES = {
      a4:     { width: 595.28, height: 841.89 },
      letter: { width: 612,    height: 792    },
      a3:     { width: 841.89, height: 1190.55 },
    };

    const renderPreview = () => {
      if (!files.length) {
        preview.style.display = 'none';
        addMore.style.display = 'none';
        actions.style.display = 'none';
        return;
      }
      preview.style.display = 'flex';
      addMore.style.display = 'flex';
      actions.style.display = 'flex';
      preview.innerHTML = '';
      files.forEach((f, i) => {
        const url = URL.createObjectURL(f);
        const item = document.createElement('div');
        item.className = 'file-item';
        item.draggable = true;
        item.dataset.index = i;
        item.innerHTML = `
          <span class="drag-handle">⠿</span>
          <img src="${url}" style="width:40px;height:40px;object-fit:cover;border-radius:6px;flex-shrink:0" alt="">
          <div class="file-item-info">
            <div class="file-item-name">${f.name}</div>
            <div class="file-item-meta">${UI.formatBytes(f.size)}</div>
          </div>
          <div class="file-item-actions">
            <button class="btn btn-sm btn-danger btn-icon-sm" data-remove="${i}">✕</button>
          </div>
        `;
        preview.appendChild(item);
      });
      UI.makeSortable(preview, (newOrder) => {
        const order = newOrder.map(el => parseInt(el.dataset.index));
        const reordered = order.map(i => files[i]);
        files.length = 0; files.push(...reordered);
        files.forEach((_, idx) => preview.children[idx].dataset.index = idx);
      });
      preview.querySelectorAll('[data-remove]').forEach(btn => {
        btn.addEventListener('click', () => {
          files.splice(parseInt(btn.dataset.remove), 1);
          renderPreview();
        });
      });
    };

    const addFiles = (newFiles) => {
      const imgs = newFiles.filter(f => f.type.startsWith('image/'));
      if (!imgs.length) { UI.toast('Please select image files', 'error'); return; }
      files.push(...imgs);
      renderPreview();
      if (files.length) drop.style.display = 'none';
    };

    UI.setupDropZone(drop, input, addFiles, { multiple: true, accept: 'image/*' });
    addInput.addEventListener('change', () => addFiles(Array.from(addInput.files)));

    document.getElementById('img2pdf-clear-btn').addEventListener('click', () => {
      files.length = 0;
      drop.style.display = '';
      renderPreview();
      document.getElementById('img2pdf-download').classList.remove('visible');
      document.getElementById('img2pdf-progress').classList.remove('visible');
    });

    const loadImage = (file) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });

    document.getElementById('img2pdf-btn').addEventListener('click', async () => {
      if (!files.length) return;
      const pageSize = document.getElementById('img2pdf-pagesize').value;
      const orient = document.getElementById('img2pdf-orient').value;
      const margin = parseInt(document.getElementById('img2pdf-margin').value);
      const filename = (document.getElementById('img2pdf-filename').value || 'images') + '.pdf';

      UI.showProgress('img2pdf-progress', 'Converting images…', 'Loading images…');
      actions.style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const pdf = await PDFDocument.create();

        for (let i = 0; i < files.length; i++) {
          UI.updateProgress('img2pdf-progress', (i / files.length) * 88, `Embedding image ${i+1}/${files.length}…`);
          const file = files[i];
          const imgBytes = await file.arrayBuffer();
          let embeddedImg;
          if (file.type === 'image/png') {
            embeddedImg = await pdf.embedPng(imgBytes);
          } else {
            // Convert to JPEG via canvas for all non-PNG types
            const img = await loadImage(file);
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            canvas.getContext('2d').drawImage(img, 0, 0);
            const jpegData = canvas.toDataURL('image/jpeg', 0.92);
            const b64 = jpegData.split(',')[1];
            const jpegBytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
            embeddedImg = await pdf.embedJpg(jpegBytes);
          }

          let pw = embeddedImg.width;
          let ph = embeddedImg.height;

          if (pageSize !== 'fit') {
            const ps = PAGE_SIZES[pageSize];
            let W = ps.width - margin * 2, H = ps.height - margin * 2;
            if (orient === 'landscape' || (orient === 'auto' && pw > ph)) { [W, H] = [H, W]; }
            const scale = Math.min(W / embeddedImg.width, H / embeddedImg.height);
            pw = embeddedImg.width * scale;
            ph = embeddedImg.height * scale;
            const pageW = ps.width, pageH = (orient === 'landscape' || (orient==='auto'&&embeddedImg.width>embeddedImg.height)) ? ps.width : ps.height;
            const page = pdf.addPage([pageW, pageH === ps.width ? ps.width : ps.height]);
            const realPageH = page.getHeight();
            const realPageW = page.getWidth();
            const x = (realPageW - pw) / 2;
            const y = (realPageH - ph) / 2;
            page.drawImage(embeddedImg, { x, y, width: pw, height: ph });
          } else {
            const page = pdf.addPage([embeddedImg.width, embeddedImg.height]);
            page.drawImage(embeddedImg, { x: 0, y: 0, width: embeddedImg.width, height: embeddedImg.height });
          }
        }

        UI.updateProgress('img2pdf-progress', 95, 'Saving PDF…');
        const outBytes = await pdf.save();
        UI.updateProgress('img2pdf-progress', 100, 'Done!');
        setTimeout(() => {
          UI.hideProgress('img2pdf-progress');
          UI.showDownload({
            sectionId: 'img2pdf-download',
            icon: '📄',
            title: `PDF Created! (${files.length} pages)`,
            meta: `${files.length} images → PDF · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download PDF',
            onDownload: () => UI.downloadBytes(outBytes, filename),
            onAnother: () => {
              files.length = 0;
              drop.style.display = '';
              renderPreview();
              document.getElementById('img2pdf-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('img2pdf-progress');
        actions.style.display = 'flex';
        UI.toast(`Failed: ${err.message}`, 'error');
      }
    });
  }
});
