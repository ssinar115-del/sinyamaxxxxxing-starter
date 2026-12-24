# sinyamaxxxxxing — AI Fashion Studio

A runnable interactive starter with:
- Bright blue fashion-design workspace.
- Smart clipboard entries with text and multiple image attachments.
- Browser-persistent asset library (IndexedDB): view, rename, add to canvas, delete.
- Canvas layers: upload, drag, resize, rotate, lock/unlock, reorder and zoom.
- Local projects saving canvas layer settings.
- OpenAI BYOK connection: key held in session memory and sent to the backend per request; not written to localStorage, database or logs in this sample.
- AI garment/fabric analysis, image enhancement as a new asset, and four-view outfit image generation from front/back references.

## Run locally

Requirements: Node.js 22+.

```bash
npm install
npm start
```

Open http://localhost:3000.

## OpenAI BYOK

Each user must have their own OpenAI API key and API billing. ChatGPT subscription and API billing are separate. Enter the key in Settings. The sample backend receives it in `x-user-openai-key`, uses it for the request, and does not persist or log it. Deploy only behind HTTPS. Add authentication, per-user rate limits, CSRF/origin checks, request-size limits, abuse monitoring and a secure secrets-handling review before public launch.

## Important capability boundaries

- The outfit generator makes four separate AI images (front/right/back/left) from the two references. The slider switches among those images. This is a **four-angle turntable preview, not a true geometric 3D garment/mannequin model**. It does not create a GLB/USDZ mesh, cloth simulation, UV texture mapping, or continuous physically correct 360° rotation. Those require a dedicated 3D reconstruction/garment simulation pipeline and validation.
- Background removal is not yet exposed as a separate control. Image enhancement and reference-based editing are implemented through the Image API.
- The provided mannequin template choice is currently a workflow placeholder. Custom template upload is selected as a reference but not yet applied as a rigged 3D avatar.
- Image generation can alter fine print details despite careful prompts. Always compare generated outputs with originals before publishing.
- Local IndexedDB storage is persistent in the current browser/device, but is not cross-device cloud storage and can be cleared by browser data cleanup.
- Supabase SQL schema is supplied as a production persistence starting point, but Supabase Auth, Storage and sync are not wired into this starter.
- No production user sign-in, billing, deployment, or external security audit is included.

## Production setup checklist

1. Deploy the Node server on a host with HTTPS.
2. Add Supabase Auth and enforce user-scoped RLS for projects, assets and clipboards; create a private `fashion-assets` bucket.
3. Wire browser uploads to private Supabase Storage and store metadata in the supplied tables.
4. Add account-level limits and request quotas. BYOK does not remove the need to protect your own backend from abuse.
5. For a stronger key-handling model, exchange a user-entered key for a short-lived server-side encrypted session secret; do not store raw API keys.
6. Add image retention/deletion controls and a backup strategy.
7. Test real keys, billing, large uploads, mobile layouts, generated images, and concurrent user isolation before launch.

## API endpoints

- `POST /api/test-key`
- `POST /api/analyze` (multipart `image`)
- `POST /api/edit` (multipart `image`, optional `prompt`)
- `POST /api/four-views` (multipart `front`, `back`, optional `prompt`)

The OpenAI image model slug is configured in `server.mjs`; update it if your project does not have access to the selected model. Image API access and billing are required.
