# Cluer Link Page

Static link-tree website for **Cluer** (Collie, `he/him`, working in IT).  
Built with plain HyperText Markup Language (HTML), Cascading Style Sheets (CSS), and JavaScript (JS). Hosted on Cloudflare Workers Static Assets with automatic deployments from GitHub (`main`).

## Prerequisites

- Node.js 22 or newer (for running local tests and Wrangler CLI)
- Git access to `https://github.com/nathan-sharp/cluer.git`

## Replace Placeholder Artwork

1. Save Cluer's final avatar image to `public/assets/` (for example, `avatar.webp` or `avatar.png`).
2. Save Cluer's final banner image to `public/assets/` (for example, `banner.webp` or `banner.png`).
3. Update the `src` attributes on `.banner-image` and `.avatar-image` in `public/index.html`.
4. Update the `og:image` meta tag in `public/index.html` if the avatar file name changes.

## Replace Placeholder Social Links

1. Open `public/index.html`.
2. Locate each `<a class="link-button" ...>` inside `<nav class="links-nav">`.
3. Replace the placeholder `href` URL with Cluer's profile URL.
4. Update the `.link-subtitle` text with Cluer's handle.
5. Remove the `data-placeholder="true"` attribute from each live link so clicks navigate directly.

## Local Verification

1. Run the test suite:
   ```sh
   npm test
   ```
2. Preview locally with Wrangler when needed:
   ```sh
   npx wrangler dev
   ```

## Automatic Cloudflare Workers Deployment

Cloudflare Workers Builds watches the `main` branch of `nathan-sharp/cluer`. Every commit pushed to `main` triggers `npx wrangler deploy` and publishes updated files from `public/` to the `cluer` Worker.
