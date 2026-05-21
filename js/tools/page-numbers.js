'use strict';
// ── Page Numbers Tool ──────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'page-numbers',
  name: 'Page Numbers',
  desc: 'Add automatically numbered page labels to your PDF',
  category: 'edit',
  icon: '#️⃣',
  color: '#14b8a6',
  colorBg: 'rgba(20,184,166,0.12)',
  colorBorder: 'rgba(20,184,166,0.25)',
  colorGlow: 'rgba(20,184,166,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="pn-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="pn-input" accept=".pdf">
            <div class="drop-zone-icon">#️⃣</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Page numbers will be added to every page</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('pn-input').click()">Choose File</button>
          </div>
          <div id="pn-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="pn-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="pn-btn">#️⃣ Add Page Numbers</button>
            <button class="btn btn-secondary" id="pn-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="pn-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Adding page numbers…</div>
            <div class="progress-subtitle">Processing pages…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="pn-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">Page Numbers Added!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Number Settings</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Position</label>
                <select class="form-control" id="pn-position">
                  <option value="bottom-center" selected>Bottom Center</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="top-center">Top Center</option>
                  <option value="top-left">Top Left</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Format</label>
                <select class="form-control" id="pn-format">
                  <option value="n">1, 2, 3…</option>
                  <option value="page-n">Page 1, Page 2…</option>
                  <option value="n-of-total">1 of 10, 2 of 10…</option>
                  <option value="dash-n-dash">- 1 -, - 2 -…</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Start Numbering At</label>
                <input type="number" class="form-control" id="pn-start" value="1" min="1">
              </div>
              <div class="form-group">
                <label class="form-label">Font Size: <span id="pn-size-val">11</span>pt</label>
                <input type="range" id="pn-size" min="7" max="20" value="11">
              </div>
              <div class="form-group">
                <label class="form-label">Margin from edge: <span id="pn-margin-val">20</span>px</label>
                <input type="range" id="pn-margin" min="10" max="60" value="20">
              </div>
              <div class="form-group">
                <label class="form-label">Color</label>
                <div class="color-options" id="pn-colors">
                  <div class="color-swatch active" data-color="0,0,0" style="background:#000"></div>
                  <div class="color-swatch" data-color="100,100,100" style="background:#646464"></div>
                  <div class="color-swatch" data-color="239,68,68" style="background:#ef4444"></div>
                  <div class="color-swatch" data-color="99,102,241" style="background:#6366f1"></div>
                  <div class="color-swatch" data-color="20,184,166" style="background:#14b8a6"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;
    let pnColor = [0, 0, 0];

    document.getElementById('pn-size').addEventListener('input', (e) => {
      document.getElementById('pn-size-val').textContent = e.target.value;
    });
    document.getElementById('pn-margin').addEventListener('input', (e) => {
      document.getElementById('pn-margin-val').textContent = e.target.value;
    });
    document.getElementById('pn-colors').addEventListener('click', (e) => {
      const s = e.target.closest('.color-swatch');
      if (!s) return;
      document.querySelectorAll('#pn-colors .color-swatch').forEach(sw => sw.classList.remove('active'));
      s.classList.add('active');
      pnColor = s.dataset.color.split(',').map(Number);
    });

    const handleFile = (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF only', 'error'); return; }
      currentFile = file;
      document.getElementById('pn-drop').style.display = 'none';
      const info = document.getElementById('pn-file-info');
      info.style.display = 'flex';
      info.innerHTML = `
        <div class="file-item">
          <span class="file-item-icon">📄</span>
          <div class="file-item-info">
            <div class="file-item-name">${file.name}</div>
            <div class="file-item-meta">${UI.formatBytes(file.size)}</div>
          </div>
        </div>
      `;
      document.getElementById('pn-actions').style.display = 'flex';
    };

    UI.setupDropZone(document.getElementById('pn-drop'), document.getElementById('pn-input'), (files) => handleFile(files[0]));

    document.getElementById('pn-clear-btn').addEventListener('click', () => {
      currentFile = null;
      document.getElementById('pn-drop').style.display = '';
      document.getElementById('pn-file-info').style.display = 'none';
      document.getElementById('pn-actions').style.display = 'none';
      document.getElementById('pn-download').classList.remove('visible');
      document.getElementById('pn-progress').classList.remove('visible');
    });

    document.getElementById('pn-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      const position = document.getElementById('pn-position').value;
      const format = document.getElementById('pn-format').value;
      const startNum = parseInt(document.getElementById('pn-start').value) || 1;
      const fontSize = parseInt(document.getElementById('pn-size').value);
      const margin = parseInt(document.getElementById('pn-margin').value);

      UI.showProgress('pn-progress', 'Adding page numbers…', 'Loading PDF…');
      document.getElementById('pn-actions').style.display = 'none';

      try {
        const { PDFDocument, rgb, StandardFonts } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const pages = pdfDoc.getPages();
        const total = pages.length;
        const [r, g, b] = pnColor.map(c => c / 255);

        const getLabel = (idx) => {
          const n = idx + startNum;
          switch (format) {
            case 'page-n':     return `Page ${n}`;
            case 'n-of-total': return `${n} of ${total + startNum - 1}`;
            case 'dash-n-dash':return `- ${n} -`;
            default:           return `${n}`;
          }
        };

        pages.forEach((page, idx) => {
          const { width: pw, height: ph } = page.getSize();
          const label = getLabel(idx);
          const tw = font.widthOfTextAtSize(label, fontSize);
          const th = font.heightAtSize(fontSize);

          let x, y;
          const [vert, horiz] = position.split('-');
          y = vert === 'bottom' ? margin : ph - margin - th;
          if (horiz === 'center') x = (pw - tw) / 2;
          else if (horiz === 'left') x = margin;
          else x = pw - tw - margin;

          page.drawText(label, { x, y, size: fontSize, font, color: rgb(r, g, b) });
          UI.updateProgress('pn-progress', ((idx + 1) / total) * 90, `Page ${idx+1}/${total}…`);
        });

        UI.updateProgress('pn-progress', 95, 'Saving…');
        const outBytes = await pdfDoc.save();
        UI.updateProgress('pn-progress', 100, 'Done!');

        setTimeout(() => {
          UI.hideProgress('pn-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'pn-download',
            icon: '#️⃣',
            title: 'Page Numbers Added!',
            meta: `${total} pages numbered · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_numbered.pdf`),
            onAnother: () => {
              currentFile = null;
              document.getElementById('pn-drop').style.display = '';
              document.getElementById('pn-file-info').style.display = 'none';
              document.getElementById('pn-actions').style.display = 'none';
              document.getElementById('pn-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('pn-progress');
        document.getElementById('pn-actions').style.display = 'flex';
        UI.toast(`Failed: ${err.message}`, 'error');
      }
    });
  }
});
