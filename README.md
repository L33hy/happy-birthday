# A Little Universe of You — Birthday Website

A romantic, responsive birthday website built with plain HTML, CSS and JavaScript. It is ready for GitHub Pages and does not need npm, a build command or a framework.

## 1. Personalise the page

Open `script.js` and edit the two values near the top:

```js
const PERSONAL_DETAILS = {
  herName: 'Her Name',
  yourName: 'Your Name'
};
```

You can also edit the birthday letter, reasons, timeline and captions directly in `index.html` using any code editor.

## 2. Add your photographs

Copy your photos into the `images` folder and use these filenames (or update the matching `src` values in `index.html`):

| Filename | Where it appears |
| --- | --- |
| `hero.jpg` | Main portrait in the opening section |
| `moment-01.jpg` | Gallery — the beginning |
| `moment-02.jpg` | Gallery — your smile |
| `moment-03.jpg` | Gallery — little things |
| `moment-04.jpg` | Gallery — adventures |
| `moment-05.jpg` | Gallery — always and again |

JPG, PNG or WebP images work. For the cleanest look, use portrait images for the hero and first gallery image, and landscape or square images for the other gallery spaces. The placeholders remain visible until you add photos.

## 3. Add a song (optional)

Put an MP3 file in the `music` folder and name it `our-song.mp3`. The “Our song” button will play it after the visitor taps the button. Browsers do not allow reliable autoplay, so the music starts only after a tap.

## 4. Preview locally

Open `index.html` in your browser. The QR code in a local preview points to the local address, so it will not be useful on another phone. The QR code is intentionally not generated for a local preview, because that address will not open on her phone. Once hosted on GitHub Pages, it automatically encodes the live website URL. The page also includes a matching romantic favicon, a fixed glass-effect header, a floating back-to-top arrow, and creator credit for Lehi Daniel.

## 5. Publish with GitHub Pages

1. Sign in to GitHub and create a new **public** repository, for example `birthday-surprise`.
2. Upload all the files and folders from this project. Make sure `index.html` is in the repository's root (not inside another nested folder).
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)` folder, then click **Save**.
6. Wait for GitHub Pages to publish the site and open the website link shown on the Pages settings screen.
7. Refresh the live website. Its QR code will now encode the live GitHub Pages URL. Click **DOWNLOAD QR CODE** to save the QR image and print it or add it to a birthday card. The footer keeps the **BACK TO THE STARS** link, and a floating arrow appears at the lower-right after scrolling down.

Your address will look similar to `https://YOUR-USERNAME.github.io/birthday-surprise/`.

## Notes

- The QR image is generated in the browser using a small QR-code library loaded from a CDN, and encodes the current website address.
- The Google Fonts and QR-code library need an internet connection.
- Update the page and upload the changed files to GitHub whenever you want to make edits.
