# ID Watermark

A minimalist, strictly local-only ID watermark generator for protecting identity documents (e-KTP, SIM, Passport, NPWP, etc.) before sharing them for verification.

**Live App:** [marsaariqi.github.io/id-watermark](https://marsaariqi.github.io/id-watermark/)

## Preview

<table>
  <tr>
    <td valign="top" width="72%">
      <img src="docs/preview-desktop.png" alt="ID Watermark desktop studio view with synthetic sample ID card" />
    </td>
    <td valign="top" width="28%">
      <img src="docs/preview-mobile.png" alt="ID Watermark mobile 3-tab studio view" />
    </td>
  </tr>
</table>

## Privacy Guarantees

- **100% Client-Side & Disposable:** Images stay strictly in browser memory. There is no backend, no analytics, no database, and no local storage persistence.
- **Zero External Network Requests:** Fonts and icons are bundled locally into the static app. Production builds enforce a strict Content Security Policy (`connect-src 'self'`).
- **Automatic EXIF Stripping:** Re-encoding through HTML5 `<canvas>` removes embedded camera details, GPS coordinates, and metadata on export.
- **Offline Ready (PWA):** Precaches the app and fonts via service worker so it continues working even without internet access.

## Features

- Upload via drag-and-drop, file picker, clipboard paste (`Ctrl+V`), or test with the built-in synthetic sample card.
- Non-destructive **Crop** and **Rotate 90°** tools before watermarking.
- Purpose presets (Bank / Fintech, Job Application, Rental / Property, Account KYC) with optional automatic today's date stamp.
- One-click **Sweet Spot** style presets (`Sweet Spot`, `Strong Grid`, `Clear Center`) plus customizable font, pattern (`Tiled`, `Band`, `Stamp`), ink (`Dark`, `White`, `Outlined`, `Red`), size, spread, angle, and opacity.
- **Compare** (press-and-hold) and draggable **Split** slider to verify ID readability before exporting.
- Export clean `JPG`, `PNG`, or `WebP` files or copy directly to clipboard.

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## GitHub Pages Deployment

The included workflow at `.github/workflows/deploy.yml` builds and deploys `dist/` automatically on pushes to `main`. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
