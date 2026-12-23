# SLANGIFY Admin Moderation Site

SLANGIFY now ships with two separate web applications sharing one Cloud Firestore database:

- **Public Dictionary**: `/` (`index.html`) — Browse, search, learn, and submit new slang words or accuracy reports.
- **Standalone Admin Moderation Portal**: `/admin.html` (`src/admin/`) — Dedicated site for reviewing submissions, resolving reports, editing/unpublishing approved community words, and granting moderator access.

## Opening the Admin Site Right Now

Visit `/admin.html` on this same app URL and click **Continue with Google**.

- **Owner account**: `sommakara684@gmail.com` (verified Google Sign-In required).
- **Adding more moderators**: Have the person open `/admin.html`, sign in with Google, copy the Firebase UID shown on the access screen, and add it under the **Admins** tab.

## Hosting the Admin Site on Its Own Separate Domain

Because `admin.html` is already a standalone Vite Rollup entry (`dist/admin.html`), you can also deploy it independently (for example on Firebase Hosting, Vercel, or Netlify as `admin.yourdomain.com`):

1. Run `npm run build` and deploy `dist/admin.html` (renamed to `index.html` on the admin domain) plus the `assets/` folder.
2. Add your new admin domain under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In pop-ups work on that domain.
3. Update the "Public site" link inside `src/admin/AdminApp.tsx` if your public site lives on a different origin.

## Shared Database Details

- **Firestore database ID**: `ai-studio-slangify-376c6f76-16f5-43cd-9d42-5832c0313cfd`
- **Collections**: `/submissions`, `/reports`, `/publishedWords`, `/admins`
- **Security rules**: `/firestore.rules` (always review and harden before sharing broadly).
