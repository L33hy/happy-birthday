# Login page scrolling fix

The password-gate page now permits vertical scrolling on short screens and mobile devices. The login panel remains centered when there is enough room, but can extend beyond the viewport without clipping when the screen is shorter than the content.

## Apply the fix

Replace the existing project files with this package, commit and push to `main`, then allow the Cloudflare Worker Git deployment to complete. The change is in `src/index.js`, inside the inline CSS returned by `loginPage()`; it does not change password or session handling, so your existing runtime secrets remain unchanged.
