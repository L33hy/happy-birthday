# A Little Universe of You — Password-protected Cloudflare Worker

This project uses Cloudflare Workers Builds and Workers Static Assets. It is the Worker-compatible version of the romantic birthday website. The server-side Worker authenticates visitors **before** serving HTML, CSS, JavaScript, photographs, music, or the favicon.

## Important: use the current Worker setup screen

The Cloudflare screen titled **“Set up your application — Configure your Worker project”** is correct for this version. The earlier Pages ZIP used a Pages Functions middleware and must not be deployed as a Worker without this conversion.

Keep using the existing GitHub repository:

`https://github.com/l33hy/happy-birthday`

## 1. Replace the repository files

Extract this ZIP. Copy the **contents** of the `happy-birthday-worker` folder into the root of your existing `happy-birthday` repository. Do not add an extra nested `happy-birthday-worker` folder.

The repository root should look like this:

```text
happy-birthday/
├── public/
│   ├── images/
│   ├── music/
│   ├── favicon.svg
│   ├── index.html
│   ├── script.js
│   └── styles.css
├── src/
│   └── index.js
├── wrangler.jsonc
└── README.md
```

Remove the old `functions/_middleware.js` Pages folder from the repository root if it is still there. This Worker version uses `src/index.js`; it does not use Pages Functions.

Commit and push the updated files to `main`.

## 2. Complete the Cloudflare Worker setup screen

Select the existing GitHub repository `L33hy/happy-birthday` and continue to **Set up your application**.

Use these settings:

| Setting | Value |
|---|---|
| Worker/project name | `birthday-surprise` |
| Production branch | `main` |
| Build command | `npm install` |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` (repository root) |
| Enable Preview builds | Off for now |

The build command installs the Wrangler CLI specified in `package.json`; no front-end compilation is needed. The Worker name is already set to `birthday-surprise` in `wrangler.jsonc`. Keep the dashboard name identical. The `wrangler.jsonc` file tells Wrangler to deploy `src/index.js` and serve the website files from `public/`. The `run_worker_first: true` setting ensures the Worker checks the visitor's session before any static file is served.

Select **Deploy**. If Cloudflare creates the Worker before the secrets are configured, it will show the “being prepared” screen (HTTP 503). That is expected and fail-closed.

## 3. Add the two runtime secrets

After deployment:

1. In Cloudflare, go to **Workers & Pages**.
2. Select the Worker `birthday-surprise`.
3. Open **Settings**.
4. Find **Variables and Secrets** and select **Add**.
5. Choose type **Secret** (not a plain text variable).
6. Add the following two runtime secrets:

| Secret name | Value |
|---|---|
| `SITE_PASSWORD` | Your own private passphrase, preferably 16+ characters. This is the password you will share with her. |
| `SESSION_SECRET` | A new random value of at least 32 characters. Generate it using the command below. |

Generate `SESSION_SECRET` in a VS Code terminal with Node.js installed:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Copy the result into the `SESSION_SECRET` secret field. Keep both values private. Never add them to GitHub, JavaScript, HTML, README files, screenshots, or a committed `.env` file.

Select **Deploy** to apply the runtime secrets to the Worker.

**Important:** Do not add these under **Build variables and secrets**. Those are for the build container, not the live Worker runtime. Add them under the Worker’s **Settings → Variables and Secrets**.

## 4. Test it

1. Open the Worker’s `workers.dev` URL.
2. You should see the romantic “A little secret awaits…” password screen.
3. Enter the password you set in `SITE_PASSWORD`.
4. Confirm the birthday site appears and its photos, navigation, QR section, music button, and colourful wish-star animation work.
5. Try a wrong password in a private/incognito window; the site should remain locked.
6. Click **LOCK THIS SURPRISE** to clear the login session and return to the password screen.

A successful login creates an HMAC-signed, HttpOnly, Secure, SameSite=Strict cookie that lasts 14 days. Changing `SITE_PASSWORD` invalidates previous sessions. The Worker fails closed if either secret is missing.


## 4. Reset a password that is not being accepted

Cloudflare does **not** let you read a Secret value after it has been saved. If the password is rejected, replace it with a new value you know. The dashboard can only show that the Secret exists, not reveal its contents.

The Cloudflare dashboard in your screenshots names the Worker `birthday-surprise`. The `wrangler.jsonc` in this package has been aligned to that exact name. Run these commands from the project folder that contains `wrangler.jsonc`:

1. Sign in to Wrangler if prompted:

```bash
npx wrangler login
```

2. Set a new password on the correct Worker:

```bash
npx wrangler secret put SITE_PASSWORD --name birthday-surprise
```

When Wrangler prompts for the value, type a new private passphrase (at least 16 characters). Do not put quotation marks around it, and avoid a leading or trailing space. The value is case-sensitive. Do not reuse a password that has appeared in a screenshot.

3. Rotate the session key as well, since part of its previous value appeared in a screenshot. Generate a new value:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Then set it on the same Worker:

```bash
npx wrangler secret put SESSION_SECRET --name birthday-surprise
```

Paste the newly generated random value when Wrangler prompts. Each `wrangler secret put` command creates and deploys a new Worker version immediately.

4. Confirm that both secret names exist (this lists names/types only, never their values):

```bash
npx wrangler secret list --name birthday-surprise
```

You should see `SITE_PASSWORD` and `SESSION_SECRET`, both with type `secret_text`.

Alternatively, in the Cloudflare dashboard open **Workers & Pages → birthday-surprise → Settings → Variables and Secrets**. Choose **Edit**, replace `SITE_PASSWORD` with a new value, and click **Deploy** in the edit panel. Do not look for the old password: Cloudflare intentionally hides saved secret values.

The login form includes an accessible eye button so the visitor can show or hide the password while typing. It does not reveal the saved server-side secret.

Common reasons for a rejected password include capitalization mismatch, an accidental leading/trailing space, a different value being entered during setup, setting the secret on a different Worker, or adding it under Build settings instead of runtime **Variables and Secrets**.

## 5. Turn off the old public GitHub Pages site

Do this only after the Cloudflare Worker is working:

1. Open `https://github.com/l33hy/happy-birthday`.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, disable/unpublish the old Pages source (choose **None** if the screen offers it).
4. Save the change.

The old URL `https://l33hy.github.io/happy-birthday/` must no longer serve the birthday website, otherwise it remains a public way around the new password screen. This does not delete the GitHub repository.

If the repository is public, its source files and committed photos remain browsable on GitHub. Change its visibility to **Private** if you want to hide those source files too, after confirming Cloudflare can access it.

## 6. Get your new QR code

After the Worker URL is live and GitHub Pages is unpublished:

1. Open the new `workers.dev` address.
2. Enter the password.
3. Scroll to the QR section.
4. Download the QR image.
5. Scan it with another phone to confirm it opens the protected Worker URL and displays the password gate.

Share the URL/QR and password separately. Do not put the password into the QR code or URL.

## Security notes

- Every request, including images, JavaScript, CSS, and the favicon, passes through the Worker because `run_worker_first` is enabled.
- Runtime secrets are stored by Cloudflare and are not present in the repository.
- The session cookie is signed server-side and marked HttpOnly, Secure, and SameSite=Strict.
- This is appropriate for a personal birthday surprise, but it is not a full account system. Anyone given the passphrase can share it.
