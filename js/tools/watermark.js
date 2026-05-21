'use strict';
// ── Watermark Tool ─────────────────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'watermark',
  name: 'Add Watermark',
  desc: 'Stamp text or image watermarks on every PDF page',
  category: 'edit',
  icon: '💧',
  color: '#0ea5e9',
  colorBg: 'rgba(14,165,233,0.12)',
  colorBorder: 'rgba(14,165,233,0.25)',
  colorGlow: 'rgba(14,165,233,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="wm-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="wm-input" accept=".pdf">
            <div class="drop-zone-icon">💧</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Your watermark will be applied to every page</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('wm-input').click()">Choose File</button>
          </div>
          <div id="wm-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="wm-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="wm-btn">💧 Apply Watermark</button>
            <button class="btn btn-secondary" id="wm-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="wm-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Applying Watermark…</div>
            <div class="progress-subtitle">Processing pages…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="wm-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">Watermark Applied!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">💧 Watermark Text</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Watermark Text</label>
                <input type="text" class="form-control" id="wm-text" value="CONFIDENTIAL" placeholder="e.g. CONFIDENTIAL">
              </div>
              <div class="form-group">
                <label class="form-label">Font Size: <span id="wm-size-val">60</span>pt</label>
                <input type="range" id="wm-size" min="20" max="150" value="60">
              </div>
              <div class="form-group">
                <label class="form-label">Opacity: <span id="wm-opacity-val">30%</span></label>
                <input type="range" id="wm-opacity" min="5" max="100" value="30">
              </div>
              <div class="form-group">
                <label class="form-label">Rotation: <span id="wm-rot-val">-45°</span></label>
                <input type="range" id="wm-rot" min="-90" max="90" value="-45">
              </div>
              <div class="form-group">
                <label class="form-label">Color</label>
                <div class="color-options" id="wm-colors">
                  <div class="color-swatch active" data-color="0,0,0" style="background:#000"></div>
                  <div class="color-swatch" data-color="239,68,68" style="background:#ef4444"></div>
                  <div class="color-swatch" data-color="99,102,241" style="background:#6366f1"></div>
                  <div class="color-swatch" data-color="16,185,129" style="background:#10b981"></div>
                  <div class="color-swatch" data-color="245,158,11" style="background:#f59e0b"></div>
                  <div class="color-swatch" data-color="139,92,246" style="background:#8b5cf6"></div>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Position</label>
                <div class="position-grid" id="wm-position">
                  <div class="pos-btn" data-pos="tl" title="Top Left">↖</div>
                  <div class="pos-btn" data-pos="tc" title="Top Center">↑</div>
                  <div class="pos-btn" data-pos="tr" title="Top Right">↗</div>
                  <div class="pos-btn" data-pos="ml" title="Middle Left">←</div>
                  <div class="pos-btn active" data-pos="mc" title="Center">⊙</div>
                  <div class="pos-btn" data-pos="mr" title="Middle Right">→</div>
                  <div class="pos-btn" data-pos="bl" title="Bottom Left">↙</div>
                  <div class="pos-btn" data-pos="bc" title="Bottom Center">↓</div>
                  <div class="pos-btn" data-pos="br" title="Bottom Right">↘</div>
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
    let wmColor = [0, 0, 0];
    let wmPosition = 'mc';

    // Sliders
    document.getElementById('wm-size').addEventListener('input', (e) => {
      document.getElementById('wm-size-val').textContent = e.target.value;
    });
    document.getElementById('wm-opacity').addEventListener('input', (e) => {
      document.getElementById('wm-opacity-val').textContent = e.target.value + '%';
    });
    document.getElementById('wm-rot').addEventListener('input', (e) => {
      document.getElementById('wm-rot-val').textContent = e.target.value + '°';
    });

    // Colors
    document.getElementById('wm-colors').addEventListener('click', (e) => {
      const swatch = e.target.closest('.color-swatch');
      if (!swatch) return;
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      wmColor = swatch.dataset.color.split(',').map(Number);
    });

    // Position grid
    document.getElementById('wm-position').addEventListener('click', (e) => {
      const btn = e.target.closest('.pos-btn');
      if (!btn) return;
      document.querySelectorAll('.pos-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      wmPosition = btn.dataset.pos;
    });

    const handleFile = (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF only', 'error'); return; }
      currentFile = file;
      document.getElementById('wm-drop').style.display = 'none';
      const info = document.getElementById('wm-file-info');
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
      document.getElementById('wm-actions').style.display = 'flex';
    };

    UI.setupDropZone(document.getElementById('wm-drop'), document.getElementById('wm-input'), (files) => handleFile(files[0]));

    document.getElementById('wm-clear-btn').addEventListener('click', () => {
      currentFile = null;
      document.getElementById('wm-drop').style.display = '';
      document.getElementById('wm-file-info').style.display = 'none';
      document.getElementById('wm-actions').style.display = 'none';
      document.getElementById('wm-download').classList.remove('visible');
      document.getElementById('wm-progress').classList.remove('visible');
    });

    document.getElementById('wm-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      const wmText = document.getElementById('wm-text').value.trim();
      if (!wmText) { UI.toast('Enter watermark text', 'warn'); return; }

      const fontSize = parseInt(document.getElementById('wm-size').value);
      const opacity = parseInt(document.getElementById('wm-opacity').value) / 100;
      const rotDeg = parseInt(document.getElementById('wm-rot').value);

      UI.showProgress('wm-progress', 'Applying Watermark…', 'Loading PDF…');
      document.getElementById('wm-actions').style.display = 'none';

      try {
        const { PDFDocument, rgb, degrees, StandardFonts } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const pages = pdfDoc.getPages();
        const [r, g, b] = wmColor.map(c => c / 255);

        const posCalc = (pos, pw, ph, tw, th) => {
          const pad = 40;
          const map = {
            tl: { x: pad, y: ph - th - pad },
            tc: { x: (pw - tw) / 2, y: ph - th - pad },
            tr: { x: pw - tw - pad, y: ph - th - pad },
            ml: { x: pad, y: (ph - th) / 2 },
            mc: { x: (pw - tw) / 2, y: (ph - th) / 2 },
            mr: { x: pw - tw - pad, y: (ph - th) / 2 },
            bl: { x: pad, y: pad },
            bc: { x: (pw - tw) / 2, y: pad },
            br: { x: pw - tw - pad, y: pad },
          };
          return map[pos] || map.mc;
        };

        pages.forEach((page, idx) => {
          const { width: pw, height: ph } = page.getSize();
          const tw = helveticaFont.widthOfTextAtSize(wmText, fontSize);
          const th = fontSize;
          const { x, y } = posCalc(wmPosition, pw, ph, tw, th);

          page.drawText(wmText, {
            x, y,
            size: fontSize,
            font: helveticaFont,
            color: rgb(r, g, b),
            opacity,
            rotate: degrees(rotDeg),
          });
          UI.updateProgress('wm-progress', ((idx + 1) / pages.length) * 90, `Processing page ${idx+1}/${pages.length}…`);
        });

        UI.updateProgress('wm-progress', 95, 'Saving…');
        const outBytes = await pdfDoc.save();
        UI.updateProgress('wm-progress', 100, 'Done!');

        setTimeout(() => {
          UI.hideProgress('wm-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'wm-download',
            icon: '💧',
            title: 'Watermark Applied!',
            meta: `"${wmText}" added to all ${pages.length} pages · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download Watermarked PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_watermarked.pdf`),
            onAnother: () => {
              currentFile = null;
              document.getElementById('wm-drop').style.display = '';
              document.getElementById('wm-file-info').style.display = 'none';
              document.getElementById('wm-actions').style.display = 'none';
              document.getElementById('wm-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('wm-progress');
        document.getElementById('wm-actions').style.display = 'flex';
        UI.toast(`Failed: ${err.message}`, 'error');
      }
    });
  }
});
