'use strict';
// ── Protect / Unlock PDF Tool ──────────────────────────────────────────────
window.PDFTools = window.PDFTools || [];
window.PDFTools.push({
  id: 'protect',
  name: 'Protect PDF',
  desc: 'Add a password to secure your PDF from unauthorized access',
  category: 'edit',
  icon: '🔒',
  color: '#ef4444',
  colorBg: 'rgba(239,68,68,0.12)',
  colorBorder: 'rgba(239,68,68,0.25)',
  colorGlow: 'rgba(239,68,68,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="protect-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="protect-input" accept=".pdf">
            <div class="drop-zone-icon">🔒</div>
            <div class="drop-zone-title">Drop your PDF here</div>
            <div class="drop-zone-subtitle">Your PDF will be protected with the password you set</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('protect-input').click()">Choose File</button>
          </div>
          <div id="protect-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="protect-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="protect-btn">🔒 Protect PDF</button>
            <button class="btn btn-secondary" id="protect-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="protect-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Encrypting PDF…</div>
            <div class="progress-subtitle">Applying password protection…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="protect-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">PDF Protected!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">🔐 Password Settings</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">Password</label>
                <input type="password" class="form-control" id="protect-pw" placeholder="Enter password">
              </div>
              <div class="form-group">
                <label class="form-label">Confirm Password</label>
                <input type="password" class="form-control" id="protect-pw2" placeholder="Confirm password">
              </div>
              <div id="protect-strength" style="height:6px;border-radius:99px;background:rgba(255,255,255,0.08);margin-top:4px;overflow:hidden">
                <div id="protect-strength-bar" style="height:100%;width:0%;transition:all 0.3s;border-radius:99px"></div>
              </div>
              <div id="protect-strength-label" class="text-sm text-muted mt-2"></div>
              <div class="info-box warn">
                <span class="info-box-icon">⚠️</span>
                <div class="info-box-text"><strong>Note:</strong> pdf-lib's password protection provides basic encryption. For maximum security, use a dedicated PDF application.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;

    // Password strength meter
    document.getElementById('protect-pw').addEventListener('input', (e) => {
      const pw = e.target.value;
      const bar = document.getElementById('protect-strength-bar');
      const label = document.getElementById('protect-strength-label');
      if (!pw) { bar.style.width = '0'; label.textContent = ''; return; }
      let score = 0;
      if (pw.length >= 8) score++;
      if (pw.length >= 12) score++;
      if (/[A-Z]/.test(pw)) score++;
      if (/[0-9]/.test(pw)) score++;
      if (/[^A-Za-z0-9]/.test(pw)) score++;
      const levels = [
        { w: '20%', c: '#ef4444', t: 'Too weak' },
        { w: '40%', c: '#f97316', t: 'Weak' },
        { w: '60%', c: '#f59e0b', t: 'Fair' },
        { w: '80%', c: '#84cc16', t: 'Good' },
        { w: '100%', c: '#10b981', t: 'Strong' },
      ];
      const lvl = levels[Math.min(score, 4)];
      bar.style.width = lvl.w;
      bar.style.background = lvl.c;
      label.textContent = lvl.t;
      label.style.color = lvl.c;
    });

    const handleFile = (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF only', 'error'); return; }
      currentFile = file;
      document.getElementById('protect-drop').style.display = 'none';
      const info = document.getElementById('protect-file-info');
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
      document.getElementById('protect-actions').style.display = 'flex';
    };

    UI.setupDropZone(document.getElementById('protect-drop'), document.getElementById('protect-input'), (files) => handleFile(files[0]));

    document.getElementById('protect-clear-btn').addEventListener('click', () => {
      currentFile = null;
      document.getElementById('protect-drop').style.display = '';
      document.getElementById('protect-file-info').style.display = 'none';
      document.getElementById('protect-actions').style.display = 'none';
      document.getElementById('protect-download').classList.remove('visible');
      document.getElementById('protect-progress').classList.remove('visible');
    });

    document.getElementById('protect-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      const pw = document.getElementById('protect-pw').value;
      const pw2 = document.getElementById('protect-pw2').value;
      if (!pw) { UI.toast('Enter a password', 'warn'); return; }
      if (pw !== pw2) { UI.toast('Passwords do not match', 'error'); return; }
      if (pw.length < 4) { UI.toast('Password must be at least 4 characters', 'warn'); return; }

      UI.showProgress('protect-progress', 'Encrypting PDF…', 'Applying password protection…');
      document.getElementById('protect-actions').style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        UI.updateProgress('protect-progress', 60, 'Saving with encryption…');
        // pdf-lib's encrypt support (user + owner password)
        const outBytes = await pdfDoc.save({
          userPassword: pw,
          ownerPassword: pw + '_owner',
          permissions: {
            printing: 'lowResolution',
            modifying: false,
            copying: false,
            annotating: false,
            fillingForms: false,
            contentAccessibility: true,
            documentAssembly: false,
          }
        });
        UI.updateProgress('protect-progress', 100, 'Done!');
        setTimeout(() => {
          UI.hideProgress('protect-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'protect-download',
            icon: '🔒',
            title: 'PDF Protected!',
            meta: `Password protected · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download Protected PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_protected.pdf`),
            onAnother: () => {
              currentFile = null;
              document.getElementById('protect-drop').style.display = '';
              document.getElementById('protect-file-info').style.display = 'none';
              document.getElementById('protect-actions').style.display = 'none';
              document.getElementById('protect-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('protect-progress');
        document.getElementById('protect-actions').style.display = 'flex';
        UI.toast(`Protection failed: ${err.message}`, 'error');
      }
    });
  }
});

// ── Unlock PDF Tool ──────────────────────────────────────────────────────
window.PDFTools.push({
  id: 'unlock',
  name: 'Unlock PDF',
  desc: 'Remove password protection from a PDF document',
  category: 'edit',
  icon: '🔓',
  color: '#10b981',
  colorBg: 'rgba(16,185,129,0.12)',
  colorBorder: 'rgba(16,185,129,0.25)',
  colorGlow: 'rgba(16,185,129,0.3)',
  accepts: '.pdf',
  multiple: false,

  render() {
    return `
      <div class="tool-workspace">
        <div class="tool-main">
          <div class="drop-zone" id="unlock-drop">
            <div class="drop-zone-bg"></div>
            <input type="file" id="unlock-input" accept=".pdf">
            <div class="drop-zone-icon">🔓</div>
            <div class="drop-zone-title">Drop a protected PDF here</div>
            <div class="drop-zone-subtitle">Enter the password to remove protection</div>
            <div class="drop-zone-formats"><span class="format-chip">PDF</span></div>
            <button class="btn btn-primary mt-4" onclick="document.getElementById('unlock-input').click()">Choose File</button>
          </div>
          <div id="unlock-file-info" class="file-list mt-4" style="display:none"></div>
          <div class="tool-actions" id="unlock-actions" style="display:none">
            <button class="btn btn-primary btn-lg" id="unlock-btn">🔓 Unlock PDF</button>
            <button class="btn btn-secondary" id="unlock-clear-btn">✕ Clear</button>
          </div>
          <div class="progress-section" id="unlock-progress">
            <div class="progress-spinner"></div>
            <div class="progress-title">Unlocking PDF…</div>
            <div class="progress-subtitle">Removing password protection…</div>
            <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:0%"></div></div>
            <div class="progress-pct">0%</div>
          </div>
          <div class="download-section" id="unlock-download">
            <div class="download-success-icon">✅</div>
            <div class="download-title">PDF Unlocked!</div>
            <div class="download-meta"></div>
            <div class="download-actions"></div>
          </div>
        </div>
        <div class="tool-sidebar">
          <div class="sidebar-panel">
            <div class="sidebar-panel-header">🔑 Password</div>
            <div class="sidebar-panel-body">
              <div class="form-group">
                <label class="form-label">PDF Password</label>
                <input type="password" class="form-control" id="unlock-pw" placeholder="Enter the PDF password">
              </div>
              <div class="info-box info">
                <span class="info-box-icon">ℹ️</span>
                <div class="info-box-text">You must know the existing password to unlock the PDF. This tool cannot crack unknown passwords.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    let currentFile = null;

    const handleFile = (file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { UI.toast('PDF only', 'error'); return; }
      currentFile = file;
      document.getElementById('unlock-drop').style.display = 'none';
      const info = document.getElementById('unlock-file-info');
      info.style.display = 'flex';
      info.innerHTML = `
        <div class="file-item">
          <span class="file-item-icon">🔒</span>
          <div class="file-item-info">
            <div class="file-item-name">${file.name}</div>
            <div class="file-item-meta">${UI.formatBytes(file.size)} · Protected</div>
          </div>
        </div>
      `;
      document.getElementById('unlock-actions').style.display = 'flex';
    };

    UI.setupDropZone(document.getElementById('unlock-drop'), document.getElementById('unlock-input'), (files) => handleFile(files[0]));

    document.getElementById('unlock-clear-btn').addEventListener('click', () => {
      currentFile = null;
      document.getElementById('unlock-drop').style.display = '';
      document.getElementById('unlock-file-info').style.display = 'none';
      document.getElementById('unlock-actions').style.display = 'none';
      document.getElementById('unlock-download').classList.remove('visible');
    });

    document.getElementById('unlock-btn').addEventListener('click', async () => {
      if (!currentFile) return;
      const pw = document.getElementById('unlock-pw').value;

      UI.showProgress('unlock-progress', 'Unlocking PDF…', 'Removing password…');
      document.getElementById('unlock-actions').style.display = 'none';
      try {
        const { PDFDocument } = PDFLib;
        const bytes = await currentFile.arrayBuffer();
        // Try loading with password (ignoreEncryption removes all encryption on save)
        const pdfDoc = await PDFDocument.load(bytes, {
          password: pw,
          ignoreEncryption: true
        });
        UI.updateProgress('unlock-progress', 70, 'Saving unlocked PDF…');
        const outBytes = await pdfDoc.save(); // saves without encryption
        UI.updateProgress('unlock-progress', 100, 'Done!');
        setTimeout(() => {
          UI.hideProgress('unlock-progress');
          const baseName = currentFile.name.replace(/\.pdf$/i, '');
          UI.showDownload({
            sectionId: 'unlock-download',
            icon: '🔓',
            title: 'PDF Unlocked!',
            meta: `Password removed · ${UI.formatBytes(outBytes.byteLength)}`,
            downloadLabel: 'Download Unlocked PDF',
            onDownload: () => UI.downloadBytes(outBytes, `${baseName}_unlocked.pdf`),
            onAnother: () => {
              currentFile = null;
              document.getElementById('unlock-drop').style.display = '';
              document.getElementById('unlock-file-info').style.display = 'none';
              document.getElementById('unlock-actions').style.display = 'none';
              document.getElementById('unlock-download').classList.remove('visible');
            }
          });
        }, 400);
      } catch (err) {
        UI.hideProgress('unlock-progress');
        document.getElementById('unlock-actions').style.display = 'flex';
        const msg = err.message.includes('password') || err.message.includes('Password') || err.message.includes('encrypt')
          ? 'Incorrect password or file is not encrypted'
          : err.message;
        UI.toast(`Unlock failed: ${msg}`, 'error');
      }
    });
  }
});
