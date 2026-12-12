# A Little Universe of You — Private Birthday Website

This is the existing romantic birthday website, now protected by a server-side password gate for Cloudflare Pages. The birthday experience, gallery placeholders, music button, QR generator, fixed header, wish-star animation, back-to-top arrow, creator credit, and “BACK TO THE STARS” footer link are preserved.

## Important: where the site must be hosted

The password protection uses a Cloudflare Pages Function in `functions/_middleware.js`. It runs before the site files are served, including images, CSS, and JavaScript. **This cannot be made secure on GitHub Pages alone**, because GitHub Pages serves static files and cannot run this server-side authentication middleware.

Keep GitHub as the code repository, but deploy the protected website through Cloudflare Pages. Cloudflare Pages supports private GitHub repositories and runs the middleware before static content is served.

## 1. Keep your existing GitHub repository

Use the existing repository:

`https://github.com/l33hy/happy-birthday`

Copy the contents of this project into the root of that repository, keeping the `functions` folder at the same level as `index.html`:

```text
happy-birthday/
├── functions/
│   └── _middleware.js
├── images/
├── music/
├── favicon.svg
├── index.html
├── script.js
├── styles.css
└── README.md
```

Commit and push the changes to the `main` branch. Do not put the `functions` folder inside another folder such as `dist`, `public`, or `for-her-birthday`.

## 2. Create a Cloudflare account

1. Open https://dash.cloudflare.com/ and create a free account or sign in.
2. Open **Workers & Pages** from the dashboard.
3. Choose **Create application** and continue to **Pages**.
4. Choose **Import an existing Git repository**.
5. Connect GitHub when prompted and authorize Cloudflare to access the `l33hy/happy-birthday` repository.
6. Select the `happy-birthday` repository and choose **Begin setup**.

## 3. Configure the Cloudflare Pages deployment

Use these settings:

| Setting | Value |
|---|---|
| Project name | `lehi-birthday-surprise` (or another available name) |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `exit 0` |
| Build output directory | `.` |
| Root directory | `/` (the repository root) |

The project is plain HTML/CSS/JavaScript and does not need a build step. The `functions` folder must be at the repository root so Pages detects `_middleware.js` and runs it in front of the static site.

Click **Save and Deploy**. A first deployment may show a private “being prepared” message until you add the secrets below. That is intentional: the middleware fails closed and will not show the birthday site without both secrets.

## 4. Set the password and session secret (important)

In Cloudflare:

1. Open **Workers & Pages** and select your new Pages project.
2. Open **Settings → Variables and Secrets**.
3. Under the **Production** environment, choose **Add** and select the **Secret** type (not a plain text variable).
4. Add these two secrets:

| Secret name | What to enter |
|---|---|
| `SITE_PASSWORD` | A unique passphrase that you choose and privately share with her. Use at least 16 characters. |
| `SESSION_SECRET` | A newly generated random secret (at least 32 characters; use the command below). |

Generate `SESSION_SECRET` in a terminal where Node.js is installed:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Copy the output and paste it as the value of `SESSION_SECRET`. Keep it private. Do not put either secret in `script.js`, `index.html`, GitHub, a README, or a committed `.env` file.

5. Save the secrets.
6. Go to **Deployments** and retry/redeploy the latest production deployment, or push a new commit to `main` to trigger a deployment that uses the secrets.

The password itself is never included in the downloaded website code. Successful login creates a signed, HttpOnly, SameSite=Strict session cookie that lasts 14 days. Changing `SITE_PASSWORD` invalidates previous sessions after the next request.

If you use Cloudflare preview deployments and want to test them, add the same two secrets to the **Preview** environment too. Otherwise leave preview URLs unused; production will remain protected.

## 5. Test the protected website

1. Open the Cloudflare project overview and copy its `*.pages.dev` production URL.
2. Open the URL in a private/incognito browser window.
3. You should first see the romantic password screen.
4. Enter the password you configured in `SITE_PASSWORD`.
5. Confirm the birthday website opens and that photos, music, navigation, the wish-star burst, and the QR section still work.
6. Scroll to the bottom and use **LOCK THIS SURPRISE** to end the session. The password screen should appear again.
7. Test the QR code after logging in. The QR generator encodes the current protected Cloudflare Pages URL, not the old GitHub Pages address.

The session lasts 14 days on that browser/device. She can bookmark the protected URL; she will not normally need to sign in again until the session expires or the password is changed.

## 6. Turn off the old public GitHub Pages website

Do this only after the Cloudflare site is working. The old address `https://l33hy.github.io/happy-birthday/` is still a public route and would bypass the new password screen if it remains published.

1. Open `https://github.com/l33hy/happy-birthday`.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch** if necessary.
4. Set the publishing branch to **None**.
5. Click **Save**.

This removes the public GitHub Pages deployment but keeps your repository and source code. GitHub documents this as deleting the Pages site by changing the source to `None`.

### Optional privacy improvement

If the GitHub repository is public, people can still browse its source files and any photos committed to it, even though the deployed Cloudflare site is password protected. If you want to keep the source and uploaded photographs private too, change the GitHub repository visibility to **Private** after confirming Cloudflare has access. Cloudflare Pages supports private GitHub repositories. Do not rely on the website password to hide files in a public source repository.

## 7. Get the new QR code

The old QR code points to the old GitHub Pages URL. After Cloudflare Pages is live and the GitHub Pages deployment is disabled:

1. Open the new Cloudflare `*.pages.dev` URL.
2. Enter the password.
3. Scroll to the QR section.
4. Click **DOWNLOAD QR CODE**.
5. Scan the downloaded QR code with a second phone to verify that it opens the password screen.

Share the Cloudflare URL and the password with her separately. Do not put the password inside the QR code or append it to the URL.

## Security notes

- The middleware protects the page and its static assets at the Cloudflare Pages hostname. It uses an HMAC-signed session cookie marked `HttpOnly` and `SameSite=Strict`; HTTPS is used by the production `pages.dev` hostname.
- Use a strong, unique passphrase and share it privately. Do not reuse an email, banking, or other account password.
- The GitHub Pages URL must be unpublished; otherwise the original public copy remains accessible without the password.
- A public GitHub repository still exposes the source and files committed to it. Make the repository private if the photographs/source should not be publicly browsable.
- This is password-gated access for a personal surprise, not a high-security identity system. Anyone who receives the password can share it, and a visitor who has the password can access the site for the session duration.
