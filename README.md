# RG Foods — Editable HTML Email Template Builder

A modular, production-ready React + TypeScript application that recreates the **RG Foods** export-marketing email reference structure as a no-code drag-and-drop HTML email builder, with persistent cloud image uploads, multi-theme customization, autosave/version history, and responsive table-based email HTML export.

## Architecture

| Module | Location | Responsibility |
| --- | --- | --- |
| Schema & Validation | `src/schema/` | Typed JSON block model, Zod schema validation, migrations, URL/HTML sanitizers |
| Theme Engine | `src/themes/` | Built-in presets (`RG Foods Reference`, `Corporate Export`, `Premium Minimal`, `Fresh & Natural`, `Festive Campaign`, `Custom Brand`), email-safe font stacks, contrast checks |
| Starter Templates | `src/templates/` | Default RG Foods 9-section reference layout + block factory & palette |
| Email Renderer | `src/emailRenderer/` | Table-based, inline-CSS responsive HTML generator, plain-text fallback, pre-export validator |
| Asset Manager | `src/assets/` | File validation, SVG sanitization, cloud upload API client, asset library metadata |
| Upload API Server | `server/` | Secure Node.js upload proxy with magic-byte validation, SVG sanitization, and adapters for **Supabase Storage**, **Cloudinary**, or **S3-compatible** object storage (AWS S3, Cloudflare R2, MinIO) |
| Persistence Layer | `src/persistence/` | Debounced autosave, crash-recovery drafts, undo/redo stack, version history snapshots, JSON import/export, optional Supabase REST sync |
| Database Migration | `supabase/migrations/001_init.sql` | PostgreSQL schema + public Storage bucket setup |
| Editor UI | `src/components/` | 3-panel visual editor with `@dnd-kit` drag-and-drop, inline text editing, desktop/mobile preview, asset library modal, version history modal, export & compatibility modal |

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables for persistent image hosting
cp .env.example .env
# Edit .env and set STORAGE_PROVIDER=supabase | cloudinary | s3 + provider credentials

# 3. Start the frontend editor (http://localhost:5173)
npm run dev

# 4. In a second terminal, start the secure cloud upload API (http://localhost:8787)
npm run dev:server
```

## Verification Commands

```bash
npm run typecheck   # TypeScript strict check
npm test            # Vitest unit & security tests
npm run build       # Production build to dist/
```

## Persistent Cloud Image Hosting

Every uploaded image is sent to `POST /api/assets/upload` on the backend server so **storage credentials are never exposed to the browser**. Temporary `blob:` and `data:` URLs are rejected by both the asset manager and the pre-export validator.

### Option A — Supabase Storage
1. Run `supabase/migrations/001_init.sql` in your Supabase SQL editor to create tables and the public `email-assets` bucket.
2. Set in `.env`:
   ```env
   STORAGE_PROVIDER=supabase
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_STORAGE_BUCKET=email-assets
   ```

### Option B — Cloudinary
```env
STORAGE_PROVIDER=cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_FOLDER=rg-foods-email-assets
```

### Option C — S3-Compatible (AWS S3, Cloudflare R2, Backblaze B2)
```env
STORAGE_PROVIDER=s3
S3_ENDPOINT=https://YOUR_ACCOUNT.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=email-assets
S3_ACCESS_KEY_ID=your-key
S3_SECRET_ACCESS_KEY=your-secret
S3_PUBLIC_BASE_URL=https://cdn.your-domain.com
```

## Non-Technical Staff Guide

1. **Edit text:** Click any heading, paragraph, card, button label, or signature field directly on the center email canvas and type. Press `Enter` (single-line) or click outside to apply.
2. **Replace images & QR codes:** Click any image slot (logo, header banner, WhatsApp QR, portrait, bottom promo banner) to open the **Asset Library**. Upload a file (requires configured cloud storage) or paste a verified public `https://` image URL.
3. **Manage sections:** Use the left **Sections** panel to drag-and-drop, move up/down, hide/show, lock/unlock, duplicate, or delete blocks. Use **Add Block** to insert new sections.
4. **Switch themes:** Open the **Themes** tab on the right to switch between preset brand palettes or build a **Custom Brand** palette and font pairing.
5. **Save & restore:** Edits autosave automatically. Use **Save** or **History** to create named version snapshots and restore earlier versions anytime. Use `Ctrl+Z` / `Ctrl+Y` for undo/redo.
6. **Preview & export:** Toggle **Desktop / Mobile** in the top toolbar, then click **Export** to inspect the rendered HTML preview, check validation warnings, copy the **Plain-Text Fallback**, or click **Copy / HTML** to export the standalone email file.

## Deployment Notes

- Build the static frontend with `npm run build` and deploy `dist/` to Vercel, Netlify, or Cloudflare Pages.
- Deploy `server/index.mjs` on any Node.js 20+ host (Render, Railway, Fly.io, Cloud Run) with your `.env` secrets and `CORS_ORIGIN` set to your frontend URL.
- Set `VITE_UPLOAD_API_URL` on the frontend build to point at your deployed upload API URL.

> **Email Client Note:** Rendered HTML uses conservative nested tables, inline CSS, and mobile stacking media queries for broad compatibility across Gmail, Outlook, and Apple Mail. Rendering varies slightly between clients, so always send a test email to target inboxes before launching a campaign.
