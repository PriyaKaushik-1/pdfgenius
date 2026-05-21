'use strict';
// ── Split PDF Tool ─────────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'split',
  name: 'Split PDF',
  desc: 'Split a PDF into individual pages or custom ranges',
  category: 'organize',
  icon: '✂️',
  color: '#f97316',
  colorBg: 'rgba(249,115,22,0.12)',
  colorBorder: 'rgba(249,115,22,0.25)',
  colorGlow: 'rgba(249,115,22,0.3)',
  accepts: '.pdf',
  multiple: false,
  badge: 'Single File',

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="split-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="split-input" accept=".pdf">
            <div class="drop-zone-icon">✂️</div>
            <div class="drop-zone-title">Drop a PDF file here</div>
            <div class="drop-zone-subtitle">Split your PDF into individual pages or custom ranges</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('split-input').click()">Choose File</button>
          </div>
          <div id="split-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="split-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="split-btn">✂️ Split PDF</button>
            <button class="btn btn-secondary" id="split-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="split-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Splitting PDF…</div>
            <div class="progress-subtitle">Extracting pages…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="split-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">PDF Split!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Split Mode</div>
            <div class="sidebar-panel-body">
              <div class="option-tabs">
                <button class="option-tab active" data-mode="all">All Pages</button>
                <button class="option-tab" data-mode="range">Custom Range</button>
              </div>
              <div id="split-range-opts" style="display:none">
                <div class="form-group">
                  <label class="form-label">Page Ranges</label>
                  <input type="text" class="form-control" id="split-ranges" placeholder="e.g. 1-3, 5, 7-9">
                  <div class="text-sm text-muted mt-2">Use commas for separate groups, hyphens for ranges</div>
                </div>
                <label class="check-item">
                  <input type="checkbox" id="split-separate"> Extract as separate files
                </label>
              </div>
              <div class="form-group">
                <label class="form-label">Output Prefix</label>
                <input type="text" class="form-control" id="split-prefix" value="page" placeholder="page">
              </div>
            </div>
          </div>
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">ℹ️ Info</div>
            <div class="sidebar-panel-body">
              <div class="info-box info">
                <span class="info-box-icon">📄</span>
                <div class="info-box-text" id="split-page-info">Load a PDF to see page count.</div>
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
    let splitMode = 'all';

    const drop = document.getElementById('split-drop');
    const input = document.getElementById('split-input');
    const fileInfo = document.getElementById('split-file-info');
    const actions = document.getElementById('split-actions');

    // Mode tabs
    document.querySelectorAll('.option-tab[data-mode]').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.option-tab[data-mode]').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        splitMode = tab.dataset.mode;
        document.getElementById('split-range-opts').style.display = splitMode === 'range' ? '' : 'none';
      });
    });

    const handleFile = async (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('Please select a PDF file', 'error'); return; }
      currentFile = file;
      drop.style.display = 'none';
      fileInfo.style.display = 'flex';
      fileInfo.innerHTML = `
        <div class="file-item">
          <span class="file-item-icon">📄</span>
          <div class="file-item-info">
            <div class="file-item-name">${file.name}</div>
            <div class="file-item-meta">${UI.formatBytes(file.size)}</div>
          </div>
        </div>
      `;
      actions.style.display = 'flex';
      // Count pages
      try {
        const bytes = await file.arrayBuffer();
        const arr = new Uint8Array(bytes);
        const pdf = await pdfjsLib.getDocument({ data: arr }).promise;
        numPages = pdf.numPages;
        document.getElementById('split-page-info').innerHTML = `<strong>${numPages} pages</strong> in this PDF.`;
      } catch { numPages = 0; }
    };

    UI.setupDropZone(drop, input, (files) => handleFile(files[0]), { accept: '.pdf' });

    document.getElementById('split-clear-btn').addEventListener('click', () => {
      currentFile = null;
      drop.style.display = '';
      fileInfo.style.display = 'none';
      actions.style.display = 'none';
      document.getElementById('split-download').classList.remove('visible');
      document.getElementById('split-progress').classList.remove('visible');
    });

    document.getElementById('split-btn').addEventListener('click', async () => {
      if (!currentFile) return;

      const parseRanges = (str, max) => {
        const parts = [];
        str.split(',').forEach(part => {
          part = part.trim();
          if (part.includes('-')) {
            const [s, e] = part.split('-').map(n => parseInt(n.trim()));
            if (!isNaN(s) && !isNaN(e)) {
              for (let i = Math.max(1,s); i <= Math.min(max,e); i++) parts.push(i);
            }
          } else {
            const n = parseInt(part);
            if (!isNaN(n) && n >= 1 && n <= max) parts.push(n);
          }
        });
        return [...new Set(parts)].sort((a,b) => a-b);
      };

      UI.showProgress('split-progress', 'Splitting PDF…', 'Loading document…');
      actions.style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const total = src.getPageCount();
        const prefix = document.getElementById('split-prefix').value || 'page';

        if (splitMode === 'all') {
          // All pages → ZIP
          const JSZipInst = new JSZip();
          for (let i = 0; i < total; i++) {
            UI.updateProgress('split-progress', (i / total * 90), `Extracting page ${i+1}/${total}…`);
            const newDoc = await PDFDocument.create();
            const [page] = await newDoc.copyPages(src, [i]);
            newDoc.addPage(page);
            const pageBytes = await newDoc.save();
            JSZipInst.file(`${prefix}_${String(i+1).padStart(3,'0')}.pdf`, pageBytes);
          }
          UI.updateProgress('split-progress', 95, 'Compressing…');
          const zip = await JSZipInst.generateAsync({ type: 'blob', compression: 'DEFLATE' });
          UI.updateProgress('split-progress', 100, 'Done!');
          setTimeout(() => {
            UI.hideProgress('split-progress');
            UI.showDownload({
              sectionId: 'split-download',
              icon: '✂️',
              title: `Split into ${total} pages!`,
              meta: `Downloaded as ZIP archive · ${UI.formatBytes(zip.size)}`,
              downloadLabel: 'Download ZIP',
              onDownload: () => UI.downloadBlob(zip, `${prefix}_split.zip`),
              onAnother: () => {
                currentFile = null;
                drop.style.display = '';
                fileInfo.style.display = 'none';
                actions.style.display = 'none';
                document.getElementById('split-download').classList.remove('visible');
              }
            });
          }, 400);
        } else {
          // Custom range
          const rangeStr = document.getElementById('split-ranges').value;
          if (!rangeStr.trim()) { UI.toast('Enter page ranges', 'warn'); actions.style.display='flex'; UI.hideProgress('split-progress'); return; }
          const pages = parseRanges(rangeStr, total);
          if (!pages.length) { UI.toast('No valid pages in range', 'error'); actions.style.display='flex'; UI.hideProgress('split-progress'); return; }
          UI.updateProgress('split-progress', 50, 'Building PDF…');
          const newDoc = await PDFDocument.create();
          const copied = await newDoc.copyPages(src, pages.map(p => p-1));
          copied.forEach(p => newDoc.addPage(p));
          const outBytes = await newDoc.save();
          UI.updateProgress('split-progress', 100, 'Done!');
          setTimeout(() => {
            UI.hideProgress('split-progress');
            UI.showDownload({
              sectionId: 'split-download',
              icon: '✂️',
              title: 'Pages Extracted!',
              meta: `${pages.length} pages · ${UI.formatBytes(outBytes.byteLength)}`,
              downloadLabel: 'Download PDF',
              onDownload: () => UI.downloadBytes(outBytes, `${prefix}_extracted.pdf`),
              onAnother: () => {
                currentFile = null;
                drop.style.display = '';
                fileInfo.style.display = 'none';
                actions.style.display = 'none';
                document.getElementById('split-download').classList.remove('visible');
              }
            });
          }, 400);
        }
      } catch (err) {
        UI.hideProgress('split-progress');
        actions.style.display = 'flex';
        UI.toast(`Split failed: ${err.message}`, 'error');
      }
    });
  }
});
