'use strict';
// ── Sign PDF Tool ──────────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'sign',
  name: 'Sign PDF',
  desc: 'Draw your signature and embed it into a PDF page',
  category: 'edit',
  icon: '✍️',
  color: '#f59e0b',
  colorBg: 'rgba(245,158,11,0.12)',
  colorBorder: 'rgba(245,158,11,0.25)',
  colorGlow: 'rgba(245,158,11,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="sign-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="sign-input" accept=".pdf">
            <div class="drop-zone-icon">✍️</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Then draw your signature below and place it on a page</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('sign-input').click()">Choose File</button>
          </div>
          <div id="sign-file-info" class="file-list mt-4" style="display:none"></div>

          <div id="sign-editor" style="display:none">
            <div class="divider"></div>
            <div style="font-size:15px;font-weight:700;color:var(--text-primary);margin-bottom:12px">Draw Your Signature</div>
            <div class="sig-canvas-wrap" id="sig-wrap">
              <canvas id="signature-canvas" width="600" height="200"></canvas>
              <div class="sig-canvas-placeholder" id="sig-placeholder">✍️ Draw your signature here</div>
            </div>
            <div class="flex gap-2 mt-4 items-center">
              <button class="btn btn-secondary btn-sm" id="sign-clear-sig-btn">Clear Signature</button>
              <div style="flex:1"></div>
              <div class="form-group" style="margin:0;flex-direction:row;align-items:center;gap:8px">
                <label class="form-label" style="white-space:nowrap;margin:0">Pen Color</label>
                <div class="color-options" id="sign-pen-colors">
                  <div class="color-swatch active" data-color="#1a1a1a" style="background:#1a1a1a"></div>
                  <div class="color-swatch" data-color="#1e40af" style="background:#1e40af"></div>
                  <div class="color-swatch" data-color="#7c3aed" style="background:#7c3aed"></div>
                  <div class="color-swatch" data-color="#be123c" style="background:#be123c"></div>
                </div>
              </div>
              <div class="form-group" style="margin:0;flex-direction:row;align-items:center;gap:8px">
                <label class="form-label" style="white-space:nowrap;margin:0">Pen Size</label>
                <input type="range" id="sign-pen-size" min="1" max="8" value="2.5" step="0.5" style="width:80px">
              </div>
            </div>
            <div class="divider"></div>
            <div style="font-size:15px;font-weight:700;color:var(--text-primary);margin-bottom:12px">Placement Options</div>
            <div class="form-group">
              <label class="form-label">Place on Page</label>
              <select class="form-control" id="sign-page">
                <option value="last" selected>Last page</option>
                <option value="first">First page</option>
                <option value="all">All pages</option>
                <option value="custom">Specific page…</option>
              </select>
            </div>
            <div id="sign-custom-page-wrap" style="display:none">
              <input type="number" class="form-control" id="sign-page-num" value="1" min="1" placeholder="Page number">
            </div>
            <div class="form-group">
              <label class="form-label">Position</label>
              <div class="position-grid" id="sign-pos-grid">
                <div class="pos-btn" data-pos="tl">↖</div>
                <div class="pos-btn" data-pos="tc">↑</div>
                <div class="pos-btn" data-pos="tr">↗</div>
                <div class="pos-btn" data-pos="ml">←</div>
                <div class="pos-btn" data-pos="mc">⊙</div>
                <div class="pos-btn" data-pos="mr">→</div>
                <div class="pos-btn" data-pos="bl">↙</div>
                <div class="pos-btn active" data-pos="bc">↓</div>
                <div class="pos-btn" data-pos="br">↘</div>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Signature Size: <span id="sign-size-val">200</span>px wide</label>
              <input type="range" id="sign-size" min="60" max="400" value="200">
            </div>
            <div class="tool-actions">
              <button class="btn btn-primary btn-lg" id="sign-apply-btn">✍️ Apply Signature</button>
              <button class="btn btn-secondary" id="sign-reset-btn">✕ Choose Different File</button>
            </div>
          </div>

          <div class="progress-section" id="sign-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Applying signature…</div>
            <div class="progress-subtitle">Embedding…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="sign-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">PDF Signed!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">💡 Tips</div>
            <div class="sidebar-panel-body">
              <div class="info-box info">
                <span class="info-box-icon">✍️</span>
                <div class="info-box-text">Use a mouse or touchscreen to draw a smooth signature. Use a larger pen size for bold signatures.</div>
              </div>
              <div class="info-box success">
                <span class="info-box-icon">🛡️</span>
                <div class="info-box-text">Your signature is never uploaded. Everything stays in your browser.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;
    let numPages = 1;
    let signatureCtx = null;
    let sigHelper = null;
    let signaturePos = 'bc';

    const drop = document.getElementById('sign-drop');
    const editor = document.getElementById('sign-editor');

    const handleFile = async (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF only', 'error'); return; }
      currentFile = file;
      drop.style.display = 'none';
      const info = document.getElementById('sign-file-info');
      info.style.display = 'flex';

      const bytes = await file.arrayBuffer();
      const arr = new Uint8Array(bytes);
      const pdf = await pdfjsLib.getDocument({ data: arr }).promise;
      numPages = pdf.numPages;

      // Populate page options
      const pageSelect = document.getElementById('sign-page');
      pageSelect.innerHTML = `
        <option value="last" ${numPages===1?'selected':''}>Last page (page ${numPages})</option>
        <option value="first">First page</option>
        <option value="all">All pages</option>
        <option value="custom">Specific page…</option>
      `;

      info.innerHTML = `
        <div class="file-item">
          <span class="file-item-icon">📄</span>
          <div class="file-item-info">
            <div class="file-item-name">${file.name}</div>
            <div class="file-item-meta">${UI.formatBytes(file.size)} · ${numPages} page${numPages!==1?'s':''}</div>
          </div>
        </div>
      `;
      editor.style.display = '';

      // Setup signature canvas
      const canvas = document.getElementById('signature-canvas');
      const placeholder = document.getElementById('sig-placeholder');
      sigHelper = UI.setupSignatureCanvas(canvas, placeholder);
    };

    UI.setupDropZone(drop, document.getElementById('sign-input'), (files) => handleFile(files[0]));

    // Page select
    document.getElementById('sign-page').addEventListener('change', (e) => {
      document.getElementById('sign-custom-page-wrap').style.display = e.target.value === 'custom' ? '' : 'none';
    });

    // Pen colors
    document.getElementById('sign-pen-colors').addEventListener('click', (e) => {
      const s = e.target.closest('.color-swatch');
      if (!s) return;
      document.querySelectorAll('#sign-pen-colors .color-swatch').forEach(sw => sw.classList.remove('active'));
      s.classList.add('active');
      const canvas = document.getElementById('signature-canvas');
      canvas.getContext('2d').strokeStyle = s.dataset.color;
    });

    document.getElementById('sign-pen-size').addEventListener('input', (e) => {
      const canvas = document.getElementById('signature-canvas');
      canvas.getContext('2d').lineWidth = parseFloat(e.target.value);
    });

    document.getElementById('sign-size').addEventListener('input', (e) => {
      document.getElementById('sign-size-val').textContent = e.target.value;
    });

    // Position grid
    document.getElementById('sign-pos-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.pos-btn');
      if (!btn) return;
      document.querySelectorAll('#sign-pos-grid .pos-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      signaturePos = btn.dataset.pos;
    });

    document.getElementById('sign-clear-sig-btn').addEventListener('click', () => sigHelper?.clear());

    document.getElementById('sign-reset-btn').addEventListener('click', () => {
      currentFile = null;
      drop.style.display = '';
      document.getElementById('sign-file-info').style.display = 'none';
      editor.style.display = 'none';
      document.getElementById('sign-download').classList.remove('visible');
      document.getElementById('sign-progress').classList.remove('visible');
      sigHelper?.clear();
    });

    document.getElementById('sign-apply-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      if (sigHelper?.isEmpty()) { UI.toast('Please draw your signature first', 'warn'); return; }

      const sigDataUrl = sigHelper.getDataURL();
      const pageMode = document.getElementById('sign-page').value;
      const customPageNum = parseInt(document.getElementById('sign-page-num').value) || 1;
      const sigWidth = parseInt(document.getElementById('sign-size').value);

      UI.showProgress('sign-progress', 'Applying signature…', 'Embedding…');
      editor.style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = pdfDoc.getPages();

        // Convert data URL to bytes
        const b64 = sigDataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const sigImg = await pdfDoc.embedPng(imgBytes);
        const sigAspect = sigImg.height / sigImg.width;
        const sigH = sigWidth * sigAspect;

        const calcPos = (pos, pw, ph) => {
          const pad = 30;
          const map = {
            tl: { x: pad, y: ph - sigH - pad },
            tc: { x: (pw - sigWidth) / 2, y: ph - sigH - pad },
            tr: { x: pw - sigWidth - pad, y: ph - sigH - pad },
            ml: { x: pad, y: (ph - sigH) / 2 },
            mc: { x: (pw - sigWidth) / 2, y: (ph - sigH) / 2 },
            mr: { x: pw - sigWidth - pad, y: (ph - sigH) / 2 },
            bl: { x: pad, y: pad },
            bc: { x: (pw - sigWidth) / 2, y: pad },
            br: { x: pw - sigWidth - pad, y: pad },
          };
          return map[pos] || map.bc;
        };

        let targetPages = [];
        if (pageMode === 'all') targetPages = pages.map((_, i) => i);
        else if (pageMode === 'first') targetPages = [0];
        else if (pageMode === 'last') targetPages = [pages.length - 1];
        else if (pageMode === 'custom') targetPages = [Math.min(customPageNum - 1, pages.length - 1)];

        targetPages.forEach((idx, i) => {
          const page = pages[idx];
          const { width: pw, height: ph } = page.getSize();
          const { x, y } = calcPos(signaturePos, pw, ph);
          page.drawImage(sigImg, { x, y, width: sigWidth, height: sigH });
          UI.updateProgress('sign-progress', ((i+1) / targetPages.length) * 88, `Signing page ${idx+1}…`);
        });

        UI.updateProgress('sign-progress', 95, 'Saving…');
        const outBytes = await pdfDoc.save();
        UI.updateProgress('sign-progress', 100, 'Done!');

        setTimeout(() => {
          UI.hideProgress('sign-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'sign-download',
            icon: '✍️',
            title: 'PDF Signed!',
            meta: `Signature placed on ${targetPages.length} page(s) · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download Signed PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_signed.pdf`),
            onAnother: () => {
              currentFile = null;
              drop.style.display = '';
              document.getElementById('sign-file-info').style.display = 'none';
              editor.style.display = 'none';
              document.getElementById('sign-download').classList.remove('visible');
              sigHelper?.clear();
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('sign-progress');
        editor.style.display = '';
        UI.toast(`Failed: ${err.message}`, 'error');
      }
    });
  }
});
