const COOKIE_NAME = 'birthday_session';
const SESSION_SECONDS = 60 * 60 * 24 * 14; // 14 days
const encoder = new TextEncoder();

function base64UrlEncode(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function constantTimeEqual(left, right) {
  const a = encoder.encode(String(left));
  const b = encoder.encode(String(right));
  let difference = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    difference |= (a[i] || 0) ^ (b[i] || 0);
  }
  return difference === 0;
}

async function signSession(expiresAt, env) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  // Including the password invalidates existing sessions when SITE_PASSWORD changes.
  const message = `birthday-session:v1:${expiresAt}:${env.SITE_PASSWORD}`;
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return base64UrlEncode(new Uint8Array(signature));
}

// A signed, short-lived form token protects the login POST from cross-site requests.
// Unlike a strict Origin equality check, this works across Cloudflare host aliases.
async function createCsrfToken(env) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const nonce = base64UrlEncode(crypto.getRandomValues(new Uint8Array(24)));
  const payload = `${issuedAt}.${nonce}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`birthday-csrf:v1:${payload}`));
  return `${payload}.${base64UrlEncode(new Uint8Array(signature))}`;
}

async function verifyCsrfToken(token, env) {
  if (typeof token !== 'string' || token.length > 256) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [issuedAtText, nonce, suppliedSignature] = parts;
  if (!/^\d{10}$/.test(issuedAtText) || !/^[A-Za-z0-9_-]{32}$/.test(nonce)) return false;
  if (!/^[A-Za-z0-9_-]{43}$/.test(suppliedSignature)) return false;

  const issuedAt = Number(issuedAtText);
  const now = Math.floor(Date.now() / 1000);
  const maxAgeSeconds = 20 * 60;
  if (!Number.isSafeInteger(issuedAt) || issuedAt > now + 60 || now - issuedAt > maxAgeSeconds) return false;

  const payload = `${issuedAtText}.${nonce}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expected = await crypto.subtle.sign('HMAC', key, encoder.encode(`birthday-csrf:v1:${payload}`));
  return constantTimeEqual(suppliedSignature, base64UrlEncode(new Uint8Array(expected)));
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get('Cookie') || '';
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (key === name) return part.slice(separator + 1).trim();
  }
  return '';
}

async function hasValidSession(request, env) {
  const token = getCookie(request, COOKIE_NAME);
  if (!token || !token.includes('.')) return false;

  const [expiryText, suppliedSignature] = token.split('.', 2);
  const expiresAt = Number(expiryText);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now || expiresAt > now + SESSION_SECONDS + 60) {
    return false;
  }

  const expectedSignature = await signSession(expiresAt, env);
  return constantTimeEqual(suppliedSignature, expectedSignature);
}

function cookieToClear() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

function loginResponse(page, status = 200, extraHeaders = {}) {
  const nonce = page.nonce;
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, private, max-age=0',
    'Pragma': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
    ...extraHeaders
  });
  return new Response(page.html, { status, headers });
}

function loginPage({ error = '', missingConfiguration = false, csrfToken = '' } = {}) {
  const nonce = base64UrlEncode(crypto.getRandomValues(new Uint8Array(18)));
  const message = missingConfiguration
    ? 'This private birthday page is being prepared. Please try again soon.'
    : error;
  const form = missingConfiguration ? '' : `
    <form action="/_auth/login" method="post" class="login-form">
      <input type="hidden" name="csrf" value="${csrfToken}" />
      <label for="password">Your secret password</label>
      <div class="input-wrap">
        <input id="password" name="password" type="password" autocomplete="current-password"
          placeholder="Enter your special password" required maxlength="256" autofocus
          autocapitalize="none" spellcheck="false" />
        <button class="password-toggle" id="toggle-password" type="button"
          aria-label="Show password" aria-pressed="false" title="Show password">
          <svg data-eye viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <svg data-eye-off viewBox="0 0 24 24" aria-hidden="true" hidden>
            <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
            <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8" />
          </svg>
        </button>
      </div>
      <button type="submit">Unlock my surprise <span aria-hidden="true">♡</span></button>
    </form>`;
  const messageBlock = message ? `<p class="message" role="alert">${message}</p>` : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#21152a" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ctext y='.9em' font-size='56'%3E%F0%9F%92%97%3C/text%3E%3C/svg%3E" />
  <title>A little secret awaits ♡</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&family=Great+Vibes&display=swap');
    *{box-sizing:border-box}html{min-height:100%;background:#21152a;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:max(28px,env(safe-area-inset-top)) 18px max(28px,env(safe-area-inset-bottom));color:#fff7f0;font-family:'DM Sans',Arial,sans-serif;overflow:visible;overscroll-behavior-y:auto;background:radial-gradient(ellipse at 18% 14%,rgba(173,102,139,.26),transparent 34%),radial-gradient(ellipse at 82% 83%,rgba(206,160,116,.16),transparent 32%),linear-gradient(135deg,#1c1425,#38233e 54%,#4b2c45)}@supports(min-height:100dvh){body{min-height:100dvh}}
    body:before,body:after{content:'✦';position:fixed;color:rgba(255,226,231,.34);font-size:22px;animation:twinkle 3.4s ease-in-out infinite}body:before{top:13%;left:13%}body:after{right:14%;bottom:14%;font-size:30px;animation-delay:1.2s}
    .orb{position:fixed;width:320px;height:320px;border-radius:50%;filter:blur(2px);border:1px solid rgba(255,225,232,.12);box-shadow:0 0 90px rgba(222,157,183,.08),inset 0 0 70px rgba(222,157,183,.06);pointer-events:none}.orb.one{top:-190px;right:-110px}.orb.two{bottom:-225px;left:-140px;width:430px;height:430px}
    .panel{position:relative;width:min(100%,460px);margin:0 auto;padding:clamp(30px,7vw,56px) clamp(24px,7vw,58px) 38px;text-align:center;border:1px solid rgba(255,235,232,.24);border-radius:6px;background:linear-gradient(145deg,rgba(255,255,255,.105),rgba(255,255,255,.035));box-shadow:0 30px 100px rgba(8,4,14,.35),inset 0 1px 0 rgba(255,255,255,.12);backdrop-filter:blur(18px);animation:arrive 1.15s cubic-bezier(.2,.75,.2,1) both}
    .seal{width:58px;height:58px;margin:0 auto 22px;display:grid;place-items:center;border:1px solid rgba(239,190,203,.68);border-radius:50%;color:#f2bfd0;font:32px 'Cormorant Garamond',Georgia,serif;box-shadow:0 0 30px rgba(226,158,187,.15)}
    .eyebrow{margin:0 0 14px;color:#e9bac9;font-size:9px;font-weight:600;letter-spacing:.25em;text-transform:uppercase}.headline{margin:0;color:#fff5ef;font:500 clamp(42px,10vw,57px)/.98 'Cormorant Garamond',Georgia,serif;letter-spacing:-.025em}.headline em{color:#f1bfd0;font-weight:500}.sub{max-width:310px;margin:18px auto 26px;color:rgba(255,241,235,.76);font:italic 19px/1.5 'Cormorant Garamond',Georgia,serif}.login-form{text-align:left}.login-form label{display:block;margin:0 0 9px;color:#f4dbe2;font-size:10px;letter-spacing:.13em;text-transform:uppercase}.input-wrap{position:relative}.input-wrap input{width:100%;height:52px;padding:0 46px 0 16px;border:1px solid rgba(245,216,226,.35);border-radius:3px;outline:none;background:rgba(20,12,27,.32);color:#fff8f2;font:14px 'DM Sans',Arial,sans-serif;transition:border-color .25s,box-shadow .25s}.input-wrap input::placeholder{color:rgba(255,239,239,.43)}.input-wrap input:focus{border-color:#e8b6c8;box-shadow:0 0 0 3px rgba(232,182,200,.12)}.password-toggle{position:absolute;top:50%;right:9px;transform:translateY(-50%);width:36px;height:36px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:transparent;color:#e7b2c4;cursor:pointer;transition:background .2s,color .2s}.password-toggle:hover{background:rgba(232,182,200,.12);color:#ffe2ec}.password-toggle:focus-visible{outline:2px solid #e8b6c8;outline-offset:2px}.password-toggle svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.password-toggle svg[hidden]{display:none}
    .login-form button[type="submit"]{width:100%;height:52px;margin-top:14px;border:0;border-radius:3px;background:linear-gradient(105deg,#e9c19b,#e3aebe 52%,#cc91a8);color:#38233e;font:600 10px 'DM Sans',Arial,sans-serif;letter-spacing:.15em;text-transform:uppercase;cursor:pointer;box-shadow:0 10px 26px rgba(8,4,14,.2);transition:transform .25s,filter .25s,box-shadow .25s}.login-form button[type="submit"]:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 14px 30px rgba(8,4,14,.28)}.login-form button[type="submit"] span{margin-left:7px;font-size:16px}.message{margin:16px 0 0;color:#ffd3db;font-size:12px;line-height:1.6}.credit{margin:30px 0 0;color:rgba(255,236,231,.47);font-size:8px;letter-spacing:.18em;text-transform:uppercase}.credit b{color:#e8b6c8;font-weight:600}.whisper{margin:12px 0 0;color:rgba(255,236,231,.52);font:italic 18px 'Great Vibes',cursive}
    @keyframes arrive{from{opacity:0;transform:translateY(20px) scale(.985);filter:blur(5px)}to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}@keyframes twinkle{0%,100%{opacity:.25;transform:scale(.85) rotate(0)}50%{opacity:.95;transform:scale(1.18) rotate(18deg)}}
    @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
  </style>
</head>
<body>
  <div class="orb one" aria-hidden="true"></div><div class="orb two" aria-hidden="true"></div>
  <main class="panel">
    <div class="seal" aria-hidden="true">♡</div>
    <p class="eyebrow">A PRIVATE BIRTHDAY SURPRISE</p>
    <h1 class="headline">A little secret<br /><em>awaits you...</em></h1>
    <p class="sub">Some beautiful things are meant for just one person. This little universe was made especially for you.</p>
    ${form}
    ${messageBlock}
    <p class="credit">Thoughtfully created by <b>Lehi Daniel</b></p>
    <p class="whisper">A universe of love is waiting...</p>
  </main>
  <script nonce="${nonce}">
    (() => {
      const passwordInput = document.getElementById('password');
      const toggleButton = document.getElementById('toggle-password');
      if (!passwordInput || !toggleButton) return;
      const eyeIcon = toggleButton.querySelector('[data-eye]');
      const eyeOffIcon = toggleButton.querySelector('[data-eye-off]');
      toggleButton.addEventListener('click', () => {
        const shouldReveal = passwordInput.type === 'password';
        passwordInput.type = shouldReveal ? 'text' : 'password';
        toggleButton.setAttribute('aria-pressed', String(shouldReveal));
        toggleButton.setAttribute('aria-label', shouldReveal ? 'Hide password' : 'Show password');
        toggleButton.title = shouldReveal ? 'Hide password' : 'Show password';
        eyeIcon.hidden = shouldReveal;
        eyeOffIcon.hidden = !shouldReveal;
        passwordInput.focus({ preventScroll: true });
      });
    })();
  </script>
</body>
</html>`;
  return { html, nonce };
}

function redirect(location, headers = {}) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, ...headers }
  });
}

function withPrivateHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('Pragma', 'no-cache');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Fail closed: do not serve any page or static file until both secrets exist.
    if (!env.SITE_PASSWORD || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
      return loginResponse(loginPage({ missingConfiguration: true }), 503);
    }

    if (url.pathname === '/_auth/logout') {
      return redirect('/', {
        'Set-Cookie': cookieToClear(),
        'Cache-Control': 'no-store'
      });
    }

    if (url.pathname === '/_auth/login' && request.method === 'POST') {
      let submittedPassword = '';
      let submittedCsrf = '';
      try {
        const contentLength = Number(request.headers.get('Content-Length') || '0');
        if (contentLength > 4096) {
          return loginResponse(loginPage({
            error: 'Please enter your password and try again.',
            csrfToken: await createCsrfToken(env)
          }), 413);
        }
        const form = await request.formData();
        const value = form.get('password');
        const csrfValue = form.get('csrf');
        if (typeof value === 'string' && value.length <= 256) submittedPassword = value;
        if (typeof csrfValue === 'string') submittedCsrf = csrfValue;
      } catch {
        return loginResponse(loginPage({
          error: 'Please refresh the page and try again.',
          csrfToken: await createCsrfToken(env)
        }), 400);
      }

      // Do not compare Origin to request.url: Cloudflare host aliases can make those
      // values differ even for a legitimate same-site form submission. The signed,
      // time-limited CSRF token below verifies that the form came from our login page.
      if (!(await verifyCsrfToken(submittedCsrf, env))) {
        return loginResponse(loginPage({
          error: 'That request could not be verified. Please refresh and try again.',
          csrfToken: await createCsrfToken(env)
        }), 403);
      }

      if (!constantTimeEqual(submittedPassword, env.SITE_PASSWORD)) {
        return loginResponse(loginPage({
          error: 'That is not quite right, lovely. Please try again. ♡',
          csrfToken: await createCsrfToken(env)
        }), 401, {
          'Set-Cookie': cookieToClear()
        });
      }

      const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
      const signature = await signSession(expiresAt, env);
      const cookieValue = `${expiresAt}.${signature}`;
      return redirect('/', {
        'Set-Cookie': `${COOKIE_NAME}=${cookieValue}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`,
        'Cache-Control': 'no-store'
      });
    }

    if (url.pathname.startsWith('/_auth/')) {
      return loginResponse(loginPage({ error: 'That link is not available. Please try again.' }), 404);
    }

    const token = getCookie(request, COOKIE_NAME);
    let authenticated = false;
    if (token && token.includes('.')) {
      const [expiryText, suppliedSignature] = token.split('.', 2);
      const expiresAt = Number(expiryText);
      const now = Math.floor(Date.now() / 1000);
      if (Number.isSafeInteger(expiresAt) && expiresAt > now && expiresAt <= now + SESSION_SECONDS + 60) {
        const expectedSignature = await signSession(expiresAt, env);
        authenticated = constantTimeEqual(suppliedSignature, expectedSignature);
      }
    }

    if (!authenticated) {
      return loginResponse(loginPage({ csrfToken: await createCsrfToken(env) }), 200, { 'Set-Cookie': cookieToClear() });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' }
      });
    }

    if (!env.ASSETS) {
      return new Response('Static asset binding is missing. Check wrangler.jsonc.', {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    // Cloudflare Workers Static Assets are protected because run_worker_first is true.
    // Map the site root to the static index document explicitly.
    if (url.pathname === '/') url.pathname = '/index.html';
    const assetRequest = new Request(url.toString(), request);
    const assetResponse = await env.ASSETS.fetch(assetRequest);
    return withPrivateHeaders(assetResponse);
  }
};
