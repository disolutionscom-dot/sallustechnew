# SallusTech — full site package

7-page static site + PDF OCR Reader tool. Ready for GitHub Pages.

## Structure (keep exactly like this)

```
index.html  tools.html  services.html  apps.html
portfolio.html  about.html  contact.html
.nojekyll
assets/css/main.css      ← ALL styling (required!)
assets/js/main.js        ← nav, animations, contact button (required!)
assets/lottie/spark.json ← hero animation
tools/pdf-ocr/index.html ← new OCR tool (self-contained)
```

## How to upload

1. Open your repo → **Add file → Upload files**
2. Drag the ENTIRE contents of this folder (including the `assets` and
   `tools` folders — keep folder structure!)
3. Commit.

## IMPORTANT — your 6 existing tools

Copy these folders from your OLD repo into `tools/` here, each with its files:

```
tools/pdf-studio/     tools/image-studio/   tools/email-crafter/
tools/file-share/     tools/universal-tv/   tools/grade-converter/
```

Without them, the tool links on the site will 404.

## Enable GitHub Pages

Repo → Settings → Pages → Source: **Deploy from a branch** →
Branch: `main`, folder: `/ (root)` → Save.

Site will appear at:
https://disolutionscom-dot.github.io/sallustechnew/
(or your custom domain sallustech.store if you point it in Settings → Pages →
Custom domain).

## Custom domain (sallustech.store)

If this new repo should serve sallustech.store:
1. Settings → Pages → Custom domain → `sallustech.store` → Save
   (this creates a CNAME file automatically)
2. Keep your DNS A/CNAME records as they were for GitHub Pages.

## Later: card checkout

Open `apps.html`, search for `PAYMENT LINK SLOT`, and add e.g.
`<a class="btn btn--gold" href="https://buy.stripe.com/XXXX">Pay & order</a>`
