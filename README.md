# PDFGenius ⚡

> **All your PDF tools in one place — 100% free, private, browser-based**

A fully-featured PDF toolkit built with pure HTML/CSS/JavaScript. All processing happens **client-side in your browser** — no files are ever uploaded to any server.

🔗 **Live Demo:** [pdfgenius.vercel.app](https://pdfgenius.vercel.app)

---

## ✨ Features

### Convert To PDF
- 🖼️ **Image to PDF** — JPG, PNG, WebP → PDF with page size/margin controls
- 🌐 **HTML to PDF** — Convert web content to PDF

### Convert From PDF
- 📸 **PDF to Image** — Export pages as PNG/JPG at configurable DPI (up to 300 DPI)

### Organize PDF
- 🔗 **Merge PDF** — Combine multiple PDFs with drag-to-reorder
- ✂️ **Split PDF** — Split all pages (ZIP) or extract custom ranges
- 🗜️ **Compress PDF** — Re-render at lower quality to reduce file size
- 🔄 **Rotate PDF** — Interactive thumbnail grid, per-page or bulk rotation
- 🗑️ **Delete Pages** — Click thumbnails to mark pages for deletion

### Edit PDF
- 💧 **Add Watermark** — Text with color, opacity, rotation, and 9-position placement
- #️⃣ **Page Numbers** — 5 number formats, 6 positions, custom start number
- ✍️ **Sign PDF** — Canvas signature drawing with pen size/color controls
- 🔒 **Protect PDF** — Password protect with strength meter
- 🔓 **Unlock PDF** — Remove password protection

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Core | HTML5, Vanilla CSS, JavaScript (ES6+) |
| PDF Manipulation | [pdf-lib](https://github.com/Hopding/pdf-lib) v1.17.1 |
| PDF Rendering | [PDF.js](https://mozilla.github.io/pdf.js/) v3.11 |
| ZIP Compression | [JSZip](https://stuk.github.io/jszip/) v3.10 |
| Fonts | Inter (Google Fonts) |
| Hosting | Vercel (Edge CDN, HTTPS, auto-deploy) |

---

## 🚀 Deploy Your Own

### One-Click Vercel Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/pdfgenius)

### Manual Deploy

```bash
# Clone the repo
git clone https://github.com/yourusername/pdfgenius.git
cd pdfgenius

# Deploy to Vercel
npx vercel --prod
```

### Run Locally

```bash
# Using Node.js serve
npx serve . --listen 3000

# Then open http://localhost:3000
```

---

## 📁 Project Structure

```
pdfgenius/
├── index.html              # Main SPA shell
├── css/
│   ├── main.css            # Design system (glassmorphism, dark mode)
│   └── animations.css      # Keyframe animations (aurora, transitions)
├── js/
│   ├── app.js              # SPA routing, tool registry, home page renderer
│   ├── ui.js               # UI utilities (toast, modal, drag-drop, progress)
│   └── tools/
│       ├── merge.js        # Merge PDFs
│       ├── split.js        # Split PDF
│       ├── compress.js     # Compress PDF
│       ├── rotate.js       # Rotate pages
│       ├── image-to-pdf.js # Images → PDF
│       ├── pdf-to-image.js # PDF → Images
│       ├── watermark.js    # Add watermark
│       ├── page-numbers.js # Add page numbers
│       ├── delete-pages.js # Delete pages
│       ├── sign.js         # Sign PDF
│       └── protect.js      # Protect/Unlock PDF
├── vercel.json             # Vercel deployment config
└── .gitignore
```

---

## 🔒 Privacy

- ✅ All PDF processing runs in your browser using WebAssembly and JavaScript
- ✅ No files are ever uploaded to any server
- ✅ No analytics, no tracking, no accounts required
- ✅ Works offline once the page is loaded

---

## 📄 License

MIT License — Free to use, modify, and distribute.
