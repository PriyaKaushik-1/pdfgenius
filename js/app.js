'use strict';
// =====================================================
//   PDFGenius — Main App
// =====================================================

// Configure PDF.js worker
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const App = (() => {
  // ── Tool Registry ───────────────────────────────────
  const tools = window.PDFTools || [];

  const CATEGORIES = {
    'to-pdf':   { label: 'Convert to PDF',   color: '#f59e0b', emoji: '📄' },
    'from-pdf': { label: 'Convert from PDF', color: '#6366f1', emoji: '📤' },
    'organize': { label: 'Organize',         color: '#10b981', emoji: '🗂️' },
    'edit':     { label: 'Edit PDF',         color: '#ec4899', emoji: '✏️' },
  };

  let currentCategory = 'all';
  let currentTool = null;

  // ── Navbar ──────────────────────────────────────────
  function buildNavDropdowns() {
    document.querySelectorAll('.nav-dropdown-menu').forEach(menu => {
      const cat = menu.dataset.category;
      const catTools = tools.filter(t => t.category === cat);
      menu.innerHTML = catTools.map(t => `
        <div class="nav-dropdown-item" data-nav-tool="${t.id}">
          <div class="nd-icon" style="background:${t.colorBg};">${t.icon}</div>
          <span>${t.name}</span>
        </div>
      `).join('');
    });

    document.addEventListener('click', (e) => {
      const item = e.target.closest('[data-nav-tool]');
      if (item) navigate(item.dataset.navTool);
    });
  }

  function buildMobileMenu() {
    const inner = document.getElementById('mobile-menu-inner');
    const allCats = Object.entries(CATEGORIES);
    inner.innerHTML = allCats.map(([key, cat]) => {
      const catTools = tools.filter(t => t.category === key);
      return `
        <div class="mobile-section-header">${cat.emoji} ${cat.label}</div>
        ${catTools.map(t => `
          <div class="mobile-tool-link" data-mobile-tool="${t.id}">
            <span>${t.icon}</span>
            <span>${t.name}</span>
          </div>
        `).join('')}
      `;
    }).join('');

    inner.addEventListener('click', (e) => {
      const item = e.target.closest('[data-mobile-tool]');
      if (item) {
        navigate(item.dataset.mobileTool);
        closeMobileMenu();
      }
    });
  }

  function closeMobileMenu() {
    document.getElementById('mobile-menu').classList.remove('open');
  }

  // ── Search ──────────────────────────────────────────
  function setupSearch() {
    const input = document.getElementById('hero-search');
    const wrap = input?.closest('.hero-search-wrap');
    if (!input || !wrap) return;

    let resultsEl = null;

    input.addEventListener('input', () => {
      const query = input.value.toLowerCase().trim();
      if (resultsEl) resultsEl.remove();
      if (!query) return;

      const matches = tools.filter(t =>
        t.name.toLowerCase().includes(query) ||
        t.desc.toLowerCase().includes(query) ||
        t.category.includes(query)
      );

      resultsEl = document.createElement('div');
      resultsEl.className = 'search-results';
      resultsEl.innerHTML = matches.length
        ? matches.map(t => `
            <div class="search-result-item" data-search-tool="${t.id}">
              <span class="search-result-icon">${t.icon}</span>
              <div class="search-result-info">
                <div class="search-result-name">${t.name}</div>
                <div class="search-result-desc">${t.desc}</div>
              </div>
            </div>
          `).join('')
        : `<div class="search-no-results">No tools found for "${input.value}"</div>`;

      wrap.style.position = 'relative';
      wrap.appendChild(resultsEl);

      resultsEl.addEventListener('click', (e) => {
        const item = e.target.closest('[data-search-tool]');
        if (item) {
          navigate(item.dataset.searchTool);
          input.value = '';
          resultsEl.remove();
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target) && resultsEl) {
        resultsEl.remove();
        resultsEl = null;
      }
    });

    const searchBtn = document.querySelector('.hero-search-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        const query = input.value.trim();
        if (!query) return;
        const first = tools.find(t =>
          t.name.toLowerCase().includes(query.toLowerCase()) ||
          t.desc.toLowerCase().includes(query.toLowerCase())
        );
        if (first) navigate(first.id);
        else UI.toast(`No tools found for "${query}"`, 'info');
      });
    }
  }

  // ── Home View ───────────────────────────────────────
  function renderHome() {
    currentTool = null;
    document.title = 'PDFGenius — All Your PDF Tools in One Place';

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <!-- ═══ HERO ═══ -->
      <section class="hero">
        <div class="hero-aurora">
          <div class="hero-aurora-orb orb-1"></div>
          <div class="hero-aurora-orb orb-2"></div>
          <div class="hero-aurora-orb orb-3"></div>
        </div>
        <div class="hero-grid"></div>

        <div class="hero-badge">
          <span class="hero-badge-dot"></span>
          20+ Free PDF Tools — No sign-up required
        </div>

        <h1 class="hero-title">
          Every PDF tool<br>
          <span class="hero-title-grad">you'll ever need</span>
        </h1>

        <p class="hero-subtitle">
          Merge, split, compress, convert, sign, and protect PDFs.<br>
          All processing happens in your browser — your files never leave your device.
        </p>

        <div class="hero-search-wrap">
          <span class="hero-search-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
          </span>
          <input class="hero-search" id="hero-search" type="text" placeholder="Search for a tool…" autocomplete="off">
          <button class="hero-search-btn">Search</button>
        </div>

        <div class="hero-stats">
          <div class="hero-stat">
            <div class="hero-stat-value">20+</div>
            <div class="hero-stat-label">PDF Tools</div>
          </div>
          <div class="hero-stat-divider"></div>
          <div class="hero-stat">
            <div class="hero-stat-value">100%</div>
            <div class="hero-stat-label">Free</div>
          </div>
          <div class="hero-stat-divider"></div>
          <div class="hero-stat">
            <div class="hero-stat-value">0</div>
            <div class="hero-stat-label">Uploads to Server</div>
          </div>
          <div class="hero-stat-divider"></div>
          <div class="hero-stat">
            <div class="hero-stat-value">∞</div>
            <div class="hero-stat-label">File Size</div>
          </div>
        </div>
      </section>

      <!-- ═══ TOOLS ═══ -->
      <section class="tools-section">
        <!-- Category tabs -->
        <div class="category-tabs" id="category-tabs">
          <button class="cat-tab active" data-cat="all">
            <span class="cat-tab-dot"></span>
            All Tools
          </button>
          ${Object.entries(CATEGORIES).map(([key, cat]) => `
            <button class="cat-tab" data-cat="${key}" style="--cat-color:${cat.color}">
              ${cat.emoji} ${cat.label}
            </button>
          `).join('')}
        </div>

        <!-- Tools grid (rendered per category) -->
        <div id="tools-grid-container"></div>
      </section>

      <!-- ═══ FEATURES ═══ -->
      <section class="features-section">
        <div class="features-inner">
          <div class="section-heading text-center">
            <h2>Why choose PDFGenius?</h2>
            <p>Built for privacy, speed, and simplicity.</p>
          </div>
          <div class="features-grid">
            ${[
              { icon: '🛡️', title: '100% Private', desc: 'Your files are processed entirely in your browser. Nothing is ever uploaded to any server.' },
              { icon: '⚡', title: 'Lightning Fast', desc: 'No uploads, no downloads waiting. Processing happens locally using cutting-edge browser APIs.' },
              { icon: '🆓', title: 'Completely Free', desc: 'All 20+ tools are free to use, forever. No subscriptions, no limits, no credit card.' },
              { icon: '📱', title: 'Works Everywhere', desc: 'Fully responsive design works on desktop, tablet, and mobile. Any modern browser.' },
              { icon: '🔧', title: '20+ Powerful Tools', desc: 'From basic merge/split to advanced watermarking, signing, and password protection.' },
              { icon: '🌐', title: 'Works Offline', desc: 'Once the page is loaded, most tools work without internet. Your productivity, offline.' },
            ].map(f => `
              <div class="feature-card">
                <div class="feature-icon">${f.icon}</div>
                <div class="feature-title">${f.title}</div>
                <div class="feature-desc">${f.desc}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;

    renderToolGrid('all');
    setupCategoryTabs();
    setupSearch();
    setupFooterLinks();
  }

  function renderToolGrid(category) {
    currentCategory = category;
    const container = document.getElementById('tools-grid-container');
    if (!container) return;

    if (category === 'all') {
      // Show all categories grouped
      container.innerHTML = Object.entries(CATEGORIES).map(([key, cat]) => {
        const catTools = tools.filter(t => t.category === key);
        return `
          <div class="category-group">
            <div class="section-header">
              <div class="section-title">
                <div class="section-title-bar" style="background:${cat.color}"></div>
                ${cat.emoji} ${cat.label}
              </div>
            </div>
            <div class="tools-grid">
              ${catTools.map(t => renderToolCard(t)).join('')}
            </div>
          </div>
        `;
      }).join('');
    } else {
      const filtered = tools.filter(t => t.category === category);
      const cat = CATEGORIES[category];
      container.innerHTML = `
        <div class="tools-grid">
          ${filtered.map(t => renderToolCard(t)).join('')}
        </div>
      `;
    }

    // Wire up card clicks
    container.querySelectorAll('[data-tool-id]').forEach(card => {
      card.addEventListener('click', () => navigate(card.dataset.toolId));
    });
  }

  function renderToolCard(tool) {
    return `
      <div class="tool-card" data-tool-id="${tool.id}"
           style="--card-color:${tool.color};--card-color-bg:${tool.colorBg};--card-color-border:${tool.colorBorder};--card-color-glow:${tool.colorGlow}">
        <div class="tool-card-icon-wrap">${tool.icon}</div>
        <div class="tool-card-name">${tool.name}</div>
        <div class="tool-card-desc">${tool.desc}</div>
        <div class="tool-card-arrow">→</div>
      </div>
    `;
  }

  function setupCategoryTabs() {
    document.getElementById('category-tabs')?.addEventListener('click', (e) => {
      const tab = e.target.closest('.cat-tab');
      if (!tab) return;
      document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderToolGrid(tab.dataset.cat);
    });
  }

  // ── Tool View ───────────────────────────────────────
  function navigate(toolId) {
    const tool = tools.find(t => t.id === toolId);
    if (!tool) { UI.toast(`Tool "${toolId}" not found`, 'error'); return; }

    currentTool = tool;
    window.location.hash = toolId;
    document.title = `${tool.name} — PDFGenius`;

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="tool-view">
        <button class="back-btn" id="back-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          All Tools
        </button>

        <div class="tool-header">
          <div class="tool-header-icon"
               style="background:${tool.colorBg};border:1px solid ${tool.colorBorder};box-shadow:0 0 30px ${tool.colorGlow}">
            <span style="font-size:36px">${tool.icon}</span>
          </div>
          <div class="tool-header-text">
            <h1>${tool.name}</h1>
            <p>${tool.desc}</p>
            <div class="tool-header-badges">
              <span class="badge-pill">🛡️ Browser-only</span>
              <span class="badge-pill">🆓 Free</span>
              ${tool.multiple ? '<span class="badge-pill">📁 Multiple files</span>' : '<span class="badge-pill">📄 Single file</span>'}
            </div>
          </div>
        </div>

        ${tool.render()}
      </div>
    `;

    document.getElementById('back-btn').addEventListener('click', goHome);
    tool.init?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goHome() {
    window.location.hash = '';
    renderHome();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Footer links ────────────────────────────────────
  function setupFooterLinks() {
    document.getElementById('footer').querySelectorAll('[data-tool]').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(a.dataset.tool);
      });
    });
  }

  // ── Navbar scroll effect ────────────────────────────
  function setupNavbarScroll() {
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  // ── Mobile menu ─────────────────────────────────────
  function setupMobileMenu() {
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      document.getElementById('mobile-menu').classList.toggle('open');
    });
    // Close on outside click
    document.addEventListener('click', (e) => {
      const navbar = document.getElementById('navbar');
      if (!navbar.contains(e.target)) closeMobileMenu();
    });
  }

  // ── Nav CTA buttons ─────────────────────────────────
  function setupNavButtons() {
    document.getElementById('nav-logo-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      goHome();
    });
    document.getElementById('all-tools-nav-btn')?.addEventListener('click', () => {
      goHome();
      setTimeout(() => {
        document.querySelector('.tools-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });
    document.getElementById('nav-cta-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      goHome();
    });
  }

  // ── Hash routing ────────────────────────────────────
  function handleHash() {
    const hash = window.location.hash.replace('#', '').trim();
    if (hash) {
      const tool = tools.find(t => t.id === hash);
      if (tool) { navigate(hash); return; }
    }
    renderHome();
  }

  // ── Init ────────────────────────────────────────────
  function init() {
    buildNavDropdowns();
    buildMobileMenu();
    setupNavbarScroll();
    setupMobileMenu();
    setupNavButtons();
    handleHash();

    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.replace('#', '').trim();
      if (!hash) renderHome();
      else {
        const tool = tools.find(t => t.id === hash);
        if (tool && tool !== currentTool) navigate(hash);
      }
    });

    // Animate stats counter
    setTimeout(() => animateCounters(), 300);
  }

  function animateCounters() {
    document.querySelectorAll('.hero-stat-value').forEach(el => {
      el.style.animation = 'count-up 0.6s ease backwards';
    });
  }

  return { init, navigate, goHome };
})();

// Bootstrap
document.addEventListener('DOMContentLoaded', () => App.init());
