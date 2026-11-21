# AlbaSpace Cloudflare R2 deployment

The private GitHub repository is deployed to R2 and served by the `albaspace-static` Worker.

## GitHub repository secrets

In GitHub: Settings → Secrets and variables → Actions → New repository secret.

Create these four secrets:

- `CF_ACCOUNT_ID`: Cloudflare account ID.
- `CF_API_TOKEN`: Cloudflare API token with **Workers Scripts: Edit** for this account.
- `R2_ACCESS_KEY_ID`: R2 API token access key with Object Read & Write for bucket `albaspace-site`.
- `R2_SECRET_ACCESS_KEY`: matching R2 secret.

## Initial upload

After adding secrets, go to Actions → **Deploy AlbaSpace to Cloudflare R2 + Worker** → Run workflow (main).
The first sync uploads the repository's static files (currently about 2.9 GB) and may take a while.
Later pushes to main sync only changed files and deploy the Worker.

## Preview

Preview hostname is `https://preview.albaspace.com.tr`. It is connected to the `albaspace-static` Worker. It will show the site once R2 upload completes.

## Production cutover

Do not attach `albaspace.com.tr` and `www.albaspace.com.tr` to the Worker or remove existing GitHub Pages DNS records until the preview has been checked. Then switch both domains to the Worker custom domains in Cloudflare DNS/Workers.
