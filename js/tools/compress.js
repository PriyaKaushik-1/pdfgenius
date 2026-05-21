'use strict';
// ── Compress PDF Tool ──────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'compress',
  name: 'Compress PDF',
  desc: 'Reduce PDF file size while preserving quality',
  category: 'organize',
  icon: '🗜️',
  color: '#06b6d4',
  colorBg: 'rgba(6,182,212,0.12)',
  colorBorder: 'rgba(6,182,212,0.25)',
  colorGlow: 'rgba(6,182,212,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="compress-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="compress-input" accept=".pdf">
            <div class="drop-zone-icon">🗜️</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">We'll re-optimize it to reduce file size</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('compress-input').click()">Choose File</button>
          </div>
          <div id="compress-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="compress-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="compress-btn">🗜️ Compress PDF</button>
            <button class="btn btn-secondary" id="compress-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="compress-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Compressing…</div>
            <div class="progress-subtitle">Re-rendering pages at optimized quality…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="compress-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">Compressed!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Compression Level</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Quality Preset</label>
                <select class="form-control" id="compress-preset">
                  <option value="high">High Quality (slight compression)</option>
                  <option value="medium" selected>Balanced (recommended)</option>
                  <option value="low">Maximum Compression</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Image Scale: <span id="compress-scale-val">72%</span></label>
                <input type="range" id="compress-scale" min="30" max="100" value="72">
              </div>
              <div class="form-group">
                <label class="form-label">Image Quality: <span id="compress-quality-val">0.75</span></label>
                <input type="range" id="compress-quality" min="0.3" max="1.0" step="0.05" value="0.75">
              </div>
              <div class="info-box warn">
                <span class="info-box-icon">⚠️</span>
                <div class="info-box-text">Compression re-renders pages as images. Text-only PDFs may not compress significantly.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;

    // Preset configs
    const presets = {
      high:   { scale: 0.85, quality: 0.88 },
      medium: { scale: 0.72, quality: 0.75 },
      low:    { scale: 0.50, quality: 0.55 },
    };

    // Preset → sliders
    document.getElementById('compress-preset').addEventListener('change', (e) => {
      const p = presets[e.target.value];
      document.getElementById('compress-scale').value = Math.round(p.scale * 100);
      document.getElementById('compress-scale-val').textContent = Math.round(p.scale * 100) + '%';
      document.getElementById('compress-quality').value = p.quality;
      document.getElementById('compress-quality-val').textContent = p.quality.toFixed(2);
    });
    document.getElementById('compress-scale').addEventListener('input', (e) => {
      document.getElementById('compress-scale-val').textContent = e.target.value + '%';
    });
    document.getElementById('compress-quality').addEventListener('input', (e) => {
      document.getElementById('compress-quality-val').textContent = parseFloat(e.target.value).toFixed(2);
    });

    const handleFile = (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF files only', 'error'); return; }
      currentFile = file;
      document.getElementById('compress-drop').style.display = 'none';
      const info = document.getElementById('compress-file-info');
      info.style.display = 'flex';
      info.innerHTML = `
        <div class="file-item">
          <span class="file-item-icon">📄</span>
          <div class="file-item-info">
            <div class="file-item-name">${file.name}</div>
            <div class="file-item-meta">${UI.formatBytes(file.size)} · Original size</div>
          </div>
        </div>
      `;
      document.getElementById('compress-actions').style.display = 'flex';
    };

    UI.setupDropZone(
      document.getElementById('compress-drop'),
      document.getElementById('compress-input'),
      (files) => handleFile(files[0]),
      { accept: '.pdf' }
    );

    document.getElementById('compress-clear-btn').addEventListener('click', () => {
      currentFile = null;
      document.getElementById('compress-drop').style.display = '';
      document.getElementById('compress-file-info').style.display = 'none';
      document.getElementById('compress-actions').style.display = 'none';
      document.getElementById('compress-download').classList.remove('visible');
      document.getElementById('compress-progress').classList.remove('visible');
    });

    document.getElementById('compress-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      const scale = parseInt(document.getElementById('compress-scale').value) / 100;
      const quality = parseFloat(document.getElementById('compress-quality').value);
      const origSize = currentFile.size;

      UI.showProgress('compress-progress', 'Compressing PDF…', 'Loading document…');
      document.getElementById('compress-actions').style.display = 'none';

      try {
        const { PDFDocument } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const arr = new Uint8Array(bytes);

        // Render each page via PDF.js → canvas → embed as JPEG into new PDF
        const pdfView = await pdfjsLib.getDocument({ data: arr }).promise;
        const numPages = pdfView.numPages;
        const newPdf = await PDFDocument.create();

        for (let i = 1; i <= numPages; i++) {
          UI.updateProgress('compress-progress', ((i-1)/numPages)*88, `Optimizing page ${i}/${numPages}…`);
          const page = await pdfView.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;
          const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
          const base64 = jpegDataUrl.split(',')[1];
          const imgBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
          const jpgImage = await newPdf.embedJpg(imgBytes);
          const newPage = newPdf.addPage([jpgImage.width, jpgImage.height]);
          newPage.drawImage(jpgImage, { x:0, y:0, width: jpgImage.width, height: jpgImage.height });
        }

        UI.updateProgress('compress-progress', 95, 'Saving…');
        const outBytes = await newPdf.save();
        const newSize = outBytes.byteLength;
        const reduction = Math.round((1 - newSize/origSize) * 100);
        UI.updateProgress('compress-progress', 100, 'Done!');

        setTimeout(() => {
          UI.hideProgress('compress-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'compress-download',
            icon: '🗜️',
            title: reduction > 0 ? `Reduced by ${reduction}%!` : 'PDF Optimized',
            meta: `${UI.formatBytes(origSize)} → ${UI.formatBytes(newSize)}${reduction > 0 ? ` (saved ${reduction}%)` : ''}`,
            downloadLabel: 'Download Compressed PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_compressed.pdf`),
            onAnother: () => {
              currentFile = null;
              document.getElementById('compress-drop').style.display = '';
              document.getElementById('compress-file-info').style.display = 'none';
              document.getElementById('compress-actions').style.display = 'none';
              document.getElementById('compress-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('compress-progress');
        document.getElementById('compress-actions').style.display = 'flex';
        UI.toast(`Compression failed: ${err.message}`, 'error');
      }
    });
  }
});
