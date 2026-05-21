'use strict';
// ── Merge PDF Tool ─────────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'merge',
  name: 'Merge PDF',
  desc: 'Combine multiple PDF files into one document',
  category: 'organize',
  icon: '🔗',
  color: '#ef4444',
  colorBg: 'rgba(239,68,68,0.12)',
  colorBorder: 'rgba(239,68,68,0.25)',
  colorGlow: 'rgba(239,68,68,0.3)',
  accepts: '.pdf',
  multiple: true,
  badge: 'Multiple Files',

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="merge-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="merge-input" accept=".pdf" multiple>
            <div class="drop-zone-icon">🔗</div>
            <div class="drop-zone-title">Drop PDF files here</div>
            <div class="drop-zone-subtitle">Select two or more PDF files to merge them into one</div>
            <div class="drop-zone-formats">
              <span class="format-chip">PDF</span>
            </div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('merge-input').click()">
              Choose Files
            </button>
          </div>
          <div id="merge-file-list" class="file-list mt-4" style="display:none"></div>
          <div class="add-more-btn mt-2" id="merge-add-more" style="display:none">
            <input type="file" id="merge-add-input" accept=".pdf" multiple>
            ＋ Add more PDF files
          </div>
          <div class="tool-actions" id="merge-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="merge-btn">🔗 Merge PDFs</button>
            <button class="btn btn-secondary" id="merge-clear-btn">✕ Clear All</button>
          </div>
          <div class="progress-section" id="merge-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Merging PDFs…</div>
            <div class="progress-subtitle">Combining your files</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="merge-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">PDFs Merged Successfully!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">⚙️ Options</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Output Filename</label>
                <input type="text" class="form-control" id="merge-filename" value="merged" placeholder="merged">
              </div>
              <div class="info-box info">
                <span class="info-box-icon">ℹ️</span>
                <div class="info-box-text">
                  <strong>Drag to reorder</strong> — files will be merged in the order shown.
                </div>
              </div>
            </div>
          </div>
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">🔒 Privacy</div>
            <div class="sidebar-panel-body">
              <div class="info-box success">
                <span class="info-box-icon">🛡️</span>
                <div class="info-box-text">Your files never leave your device. All processing is done locally in your browser.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    const files = [];
    const drop = document.getElementById('merge-drop');
    const input = document.getElementById('merge-input');
    const fileList = document.getElementById('merge-file-list');
    const addMore = document.getElementById('merge-add-more');
    const addInput = document.getElementById('merge-add-input');
    const actions = document.getElementById('merge-actions');

    const renderList = () => {
      if (!files.length) {
        fileList.style.display = 'none';
        addMore.style.display = 'none';
        actions.style.display = 'none';
        return;
      }
      fileList.style.display = 'flex';
      addMore.style.display = 'flex';
      actions.style.display = 'flex';
      fileList.innerHTML = '';
      files.forEach((f, i) => {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.draggable = true;
        item.dataset.index = i;
        item.innerHTML = `
          <span class="drag-handle">⠿</span>
          <span class="file-item-icon">📄</span>
          <div class="file-item-info">
            <div class="file-item-name">${f.name}</div>
            <div class="file-item-meta">${UI.formatBytes(f.size)}</div>
          </div>
          <div class="file-item-actions">
            <button class="btn btn-sm btn-danger btn-icon-sm" data-remove="${i}" title="Remove">✕</button>
          </div>
        `;
        fileList.appendChild(item);
      });
      UI.makeSortable(fileList, (newOrder) => {
        const order = newOrder.map(el => parseInt(el.dataset.index));
        const reordered = order.map(i => files[i]);
        files.length = 0;
        files.push(...reordered);
        files.forEach((_, idx) => fileList.children[idx].dataset.index = idx);
      });
      fileList.querySelectorAll('[data-remove]').forEach(btn => {
        btn.addEventListener('click', () => {
          files.splice(parseInt(btn.dataset.remove), 1);
          renderList();
        });
      });
    };

    const addFiles = (newFiles) => {
      const pdfs = newFiles.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
      if (!pdfs.length) { UI.toast('Please select PDF files only', 'error'); return; }
      files.push(...pdfs);
      renderList();
      if (files.length >= 2) drop.style.display = 'none';
    };

    UI.setupDropZone(drop, input, addFiles, { multiple: true, accept: '.pdf' });
    addInput.addEventListener('change', () => addFiles(Array.from(addInput.files)));

    document.getElementById('merge-clear-btn').addEventListener('click', () => {
      files.length = 0;
      drop.style.display = '';
      renderList();
      document.getElementById('merge-download').classList.remove('visible');
      document.getElementById('merge-progress').classList.remove('visible');
    });

    document.getElementById('merge-btn').addEventListener('click', async () => {
      if (files.length < 2) { UI.toast('Add at least 2 PDF files to merge', 'warn'); return; }
      UI.showProgress('merge-progress', 'Merging PDFs…', 'Loading files…');
      actions.style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const merged = await PDFDocument.create();
        let totalPages = 0;
        for (let i = 0; i < files.length; i++) {
          UI.updateProgress('merge-progress', ((i / files.length) * 85), `Processing ${files[i].name}…`);
          const bytes = await files[i].arrayBuffer();
          const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
          const pages = await merged.copyPages(src, src.getPageIndices());
          pages.forEach(p => merged.addPage(p));
          totalPages += pages.length;
        }
        UI.updateProgress('merge-progress', 95, 'Saving…');
        const outBytes = await merged.save();
        UI.updateProgress('merge-progress', 100, 'Done!');
        setTimeout(() => {
          UI.hideProgress('merge-progress');
          const filename = (document.getElementById('merge-filename').value || 'merged') + '.pdf';
          UI.showDownload({
            sectionId: 'merge-download',
            icon: '🔗',
            title: 'PDFs Merged Successfully!',
            meta: `${files.length} files · ${totalPages} pages · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download Merged PDF',
            onDownload: () => UI.downloadBytes(outBytes, filename),
            onAnother: () => {
              files.length = 0;
              drop.style.display = '';
              renderList();
              document.getElementById('merge-download').classList.remove('visible');
            }
          });
        }, 500);
      } catch (err) {
        UI.hideProgress('merge-progress');
        actions.style.display = 'flex';
        UI.toast(`Merge failed: ${err.message}`, 'error');
      }
    });
  }
});
