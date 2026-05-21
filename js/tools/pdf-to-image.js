'use strict';
// ── PDF to Image Tool ──────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'pdf-to-image',
  name: 'PDF to Image',
  desc: 'Convert each PDF page into a high-quality PNG or JPG image',
  category: 'from-pdf',
  icon: '📸',
  color: '#6366f1',
  colorBg: 'rgba(99,102,241,0.12)',
  colorBorder: 'rgba(99,102,241,0.25)',
  colorGlow: 'rgba(99,102,241,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="pdf2img-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="pdf2img-input" accept=".pdf">
            <div class="drop-zone-icon">📸</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Each page will be exported as a separate image</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('pdf2img-input').click()">Choose PDF</button>
          </div>
          <div id="pdf2img-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="pdf2img-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="pdf2img-btn">📸 Convert to Images</button>
            <button class="btn btn-secondary" id="pdf2img-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="pdf2img-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Converting PDF…</div>
            <div class="progress-subtitle">Rendering pages…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="pdf2img-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">Images Exported!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Options</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Image Format</label>
                <select class="form-control" id="pdf2img-format">
                  <option value="png">PNG (lossless)</option>
                  <option value="jpeg">JPG (smaller size)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Resolution: <span id="pdf2img-dpi-val">150 DPI</span></label>
                <input type="range" id="pdf2img-dpi" min="72" max="300" step="12" value="150">
              </div>
              <div class="form-group" id="pdf2img-quality-group" style="display:none">
                <label class="form-label">JPEG Quality: <span id="pdf2img-quality-val">0.92</span></label>
                <input type="range" id="pdf2img-quality" min="0.5" max="1.0" step="0.05" value="0.92">
              </div>
              <div class="form-group">
                <label class="form-label">Pages</label>
                <select class="form-control" id="pdf2img-pages">
                  <option value="all">All pages</option>
                  <option value="range">Custom range</option>
                </select>
              </div>
              <div id="pdf2img-range-wrap" style="display:none">
                <input type="text" class="form-control" id="pdf2img-range" placeholder="e.g. 1-3, 5">
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;

    document.getElementById('pdf2img-format').addEventListener('change', (e) => {
      document.getElementById('pdf2img-quality-group').style.display = e.target.value === 'jpeg' ? '' : 'none';
    });
    document.getElementById('pdf2img-dpi').addEventListener('input', (e) => {
      document.getElementById('pdf2img-dpi-val').textContent = e.target.value + ' DPI';
    });
    document.getElementById('pdf2img-quality').addEventListener('input', (e) => {
      document.getElementById('pdf2img-quality-val').textContent = parseFloat(e.target.value).toFixed(2);
    });
    document.getElementById('pdf2img-pages').addEventListener('change', (e) => {
      document.getElementById('pdf2img-range-wrap').style.display = e.target.value === 'range' ? '' : 'none';
    });

    const handleFile = async (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF files only', 'error'); return; }
      currentFile = file;
      document.getElementById('pdf2img-drop').style.display = 'none';
      const info = document.getElementById('pdf2img-file-info');
      info.style.display = 'flex';
      const bytes = await file.arrayBuffer();
      const arr = new Uint8Array(bytes);
      const pdf = await pdfjsLib.getDocument({ data: arr }).promise;
      info.innerHTML = `
        <div class="file-item">
          <span class="file-item-icon">📄</span>
          <div class="file-item-info">
            <div class="file-item-name">${file.name}</div>
            <div class="file-item-meta">${UI.formatBytes(file.size)} · ${pdf.numPages} pages</div>
          </div>
        </div>
      `;
      document.getElementById('pdf2img-actions').style.display = 'flex';
    };

    UI.setupDropZone(
      document.getElementById('pdf2img-drop'),
      document.getElementById('pdf2img-input'),
      (files) => handleFile(files[0]),
      { accept: '.pdf' }
    );

    document.getElementById('pdf2img-clear-btn').addEventListener('click', () => {
      currentFile = null;
      document.getElementById('pdf2img-drop').style.display = '';
      document.getElementById('pdf2img-file-info').style.display = 'none';
      document.getElementById('pdf2img-actions').style.display = 'none';
      document.getElementById('pdf2img-download').classList.remove('visible');
      document.getElementById('pdf2img-progress').classList.remove('visible');
    });

    document.getElementById('pdf2img-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      const format = document.getElementById('pdf2img-format').value;
      const dpi = parseInt(document.getElementById('pdf2img-dpi').value);
      const quality = parseFloat(document.getElementById('pdf2img-quality').value);
      const scale = dpi / 96;
      const pagesMode = document.getElementById('pdf2img-pages').value;

      UI.showProgress('pdf2img-progress', 'Rendering pages…', 'Loading PDF…');
      document.getElementById('pdf2img-actions').style.display = 'none';

      try {
        const bytes = await currentFile.arrayBuffer();
        const arr = new Uint8Array(bytes);
        const pdfDoc = await pdfjsLib.getDocument({ data: arr }).promise;
        const numPages = pdfDoc.numPages;

        let pageNums = Array.from({ length: numPages }, (_, i) => i + 1);
        if (pagesMode === 'range') {
          const rangeStr = document.getElementById('pdf2img-range').value;
          const parsed = [];
          rangeStr.split(',').forEach(p => {
            p = p.trim();
            if (p.includes('-')) {
              const [s, e] = p.split('-').map(n => parseInt(n));
              for (let i = s; i <= Math.min(e, numPages); i++) parsed.push(i);
            } else {
              const n = parseInt(p);
              if (n >= 1 && n <= numPages) parsed.push(n);
            }
          });
          if (parsed.length) pageNums = [...new Set(parsed)].sort((a, b) => a - b);
        }

        const JSZipInst = new JSZip();
        const baseName = currentFile.name.replace(/\.pdf$/i, '');
        const ext = format === 'jpeg' ? 'jpg' : 'png';
        const mimeType = format === 'jpeg' ? `image/jpeg` : 'image/png';

        for (let idx = 0; idx < pageNums.length; idx++) {
          const pageNum = pageNums[idx];
          UI.updateProgress('pdf2img-progress', (idx / pageNums.length) * 90, `Rendering page ${pageNum}/${numPages}…`);
          const page = await pdfDoc.getPage(pageNum);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          const dataUrl = format === 'jpeg'
            ? canvas.toDataURL('image/jpeg', quality)
            : canvas.toDataURL('image/png');
          const b64 = dataUrl.split(',')[1];
          const imgBytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          JSZipInst.file(`${baseName}_page${String(pageNum).padStart(3,'0')}.${ext}`, imgBytes);
        }

        UI.updateProgress('pdf2img-progress', 95, 'Creating ZIP…');
        const zip = await JSZipInst.generateAsync({ type: 'blob', compression: 'DEFLATE' });
        UI.updateProgress('pdf2img-progress', 100, 'Done!');

        setTimeout(() => {
          UI.hideProgress('pdf2img-progress');
          UI.showDownload({
            sectionId: 'pdf2img-download',
            icon: '📸',
            title: `${pageNums.length} Images Exported!`,
            meta: `${pageNums.length} ${format.toUpperCase()} files at ${dpi} DPI · ${UI.formatBytes(zip.size)}`,
            downloadLabel: `Download Images (ZIP)`,
            onDownload: () => UI.downloadBlob(zip, `${baseName}_images.zip`),
            onAnother: () => {
              currentFile = null;
              document.getElementById('pdf2img-drop').style.display = '';
              document.getElementById('pdf2img-file-info').style.display = 'none';
              document.getElementById('pdf2img-actions').style.display = 'none';
              document.getElementById('pdf2img-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('pdf2img-progress');
        document.getElementById('pdf2img-actions').style.display = 'flex';
        UI.toast(`Conversion failed: ${err.message}`, 'error');
      }
    });
  }
});
