/*
  PERSONALISE YOUR WEBSITE HERE
  1. Change herName and yourName below.
  2. Add your photos to the images folder using the filenames listed in README.md.
  3. Add an MP3 named our-song.mp3 to the music folder if you want the music button.
*/
const PERSONAL_DETAILS = {
  herName: 'my favourite person',
  yourName: 'Lehi Daniel'
};

const setPersonalDetails = () => {
  document.querySelectorAll('[data-her-name]').forEach((el) => {
    el.textContent = PERSONAL_DETAILS.herName;
  });
  document.querySelectorAll('[data-your-name]').forEach((el) => {
    el.textContent = PERSONAL_DETAILS.yourName;
  });
  document.title = `Happy Birthday, ${PERSONAL_DETAILS.herName} ♡`;
};

const toast = (message) => {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => el.classList.remove('show'), 3000);
};

const setupReveals = () => {
  const revealEls = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('visible'));
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => observer.observe(el));
};

const setupReasons = () => {
  document.querySelectorAll('.reason-card').forEach((card) => {
    card.addEventListener('click', () => {
      const wasOpen = card.classList.contains('is-open');
      card.classList.toggle('is-open', !wasOpen);
      card.setAttribute('aria-expanded', String(!wasOpen));
    });
    card.setAttribute('aria-expanded', 'false');
  });
};

const createConfetti = () => {
  const symbols = ['♡', '✦', '✧', '♥', '❀'];
  for (let i = 0; i < 34; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-heart';
    piece.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.top = `${-10 - Math.random() * 25}px`;
    piece.style.fontSize = `${12 + Math.random() * 18}px`;
    piece.style.animationDelay = `${Math.random() * 0.55}s`;
    piece.style.animationDuration = `${1.7 + Math.random() * 1.2}s`;
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 3500);
  }
};

const setupWish = () => {
  const button = document.getElementById('wishButton');
  const flame = document.getElementById('candleFlame');
  const response = document.getElementById('wishResponse');
  if (!button || !flame || !response) return;
  button.addEventListener('click', () => {
    flame.classList.add('out');
    response.classList.add('show');
    response.textContent = 'Wish made. May every beautiful thing find its way to you. ♡';
    button.innerHTML = 'Wish sent to the stars <span>✦</span>';
    button.disabled = true;
    createConfetti();
  });
};

const setupMusic = () => {
  const audio = document.getElementById('ourSong');
  const button = document.getElementById('musicToggle');
  const label = document.getElementById('musicLabel');
  if (!audio || !button) return;
  button.addEventListener('click', async () => {
    if (audio.paused) {
      try {
        await audio.play();
        button.classList.add('playing');
        label.textContent = 'Pause our song';
        button.setAttribute('aria-label', 'Pause our song');
      } catch (error) {
        toast('Add your song as music/our-song.mp3, then this button will play it.');
      }
    } else {
      audio.pause();
      button.classList.remove('playing');
      label.textContent = 'Our song';
      button.setAttribute('aria-label', 'Play our song');
    }
  });
  audio.addEventListener('ended', () => {
    button.classList.remove('playing');
    label.textContent = 'Our song';
    button.setAttribute('aria-label', 'Play our song');
  });
};

const setupGallery = () => {
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightboxImage');
  const closeButton = document.getElementById('lightboxClose');
  document.querySelectorAll('.gallery-photo img').forEach((img) => {
    img.addEventListener('click', () => {
      if (!img.isConnected || !img.getAttribute('src')) return;
      lightboxImage.src = img.src;
      lightboxImage.alt = img.alt;
      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('locked');
    });
  });
  const close = () => {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('locked');
    lightboxImage.src = '';
  };
  closeButton.addEventListener('click', close);
  lightbox.addEventListener('click', (event) => { if (event.target === lightbox) close(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
};

const setupQrCode = () => {
  const qrContainer = document.getElementById('qrcode');
  const qrFallback = document.getElementById('qrFallback');
  const qrStatus = document.getElementById('qrStatus');
  const qrUrl = document.getElementById('qrUrl');
  const publishHint = document.getElementById('qrPublishHint');
  const downloadButton = document.getElementById('downloadQr');
  const copyButton = document.getElementById('copyLink');
  const currentUrl = window.location.href.split('#')[0];
  const isHttp = window.location.protocol === 'https:' || window.location.protocol === 'http:';
  const isLocalHost = ['localhost', '127.0.0.1', '0.0.0.0'].includes(window.location.hostname);
  const isPublished = isHttp && !isLocalHost;

  qrUrl.textContent = isPublished ? new URL(currentUrl).hostname : 'PUBLISH TO CREATE YOUR LIVE QR';
  if (publishHint) publishHint.classList.toggle('is-live', isPublished);

  if (!isPublished) {
    qrContainer.innerHTML = '';
    qrFallback.style.display = 'grid';
    downloadButton.disabled = true;
    qrStatus.textContent = 'This preview uses a local address. After publishing on GitHub Pages, the code will point to your live website.';
  } else if (typeof window.QRCode !== 'function') {
    qrStatus.textContent = 'The QR code library could not load. Check your internet connection and refresh this page.';
    downloadButton.disabled = true;
  } else {
    qrContainer.innerHTML = '';
    new QRCode(qrContainer, {
      text: currentUrl,
      width: 180,
      height: 180,
      colorDark: '#28172f',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.H
    });
    qrFallback.style.display = 'none';
    downloadButton.disabled = false;
    qrStatus.textContent = 'Your live website link is encoded in this QR code. Save it and share the surprise.';
  }

  downloadButton.addEventListener('click', () => {
    if (!isPublished) return;
    const canvas = qrContainer.querySelector('canvas');
    const image = qrContainer.querySelector('img');
    let dataUrl = '';
    if (canvas) dataUrl = canvas.toDataURL('image/png');
    else if (image) dataUrl = image.src;
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'birthday-surprise-qr.png';
    link.click();
  });

  copyButton.addEventListener('click', async () => {
    if (!isPublished) {
      toast('Publish on GitHub Pages first, then copy the live link to share it with her.');
      return;
    }
    try {
      await navigator.clipboard.writeText(currentUrl);
      toast('Your live birthday website link has been copied.');
    } catch (error) {
      toast('Copy the website address from your browser to share the surprise.');
    }
  });
};

const setupBackToTop = () => {
  const button = document.getElementById('backToTop');
  if (!button) return;
  const updateVisibility = () => {
    button.classList.toggle('visible', window.scrollY > 420);
  };
  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();
  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
};

document.addEventListener('DOMContentLoaded', () => {
  setPersonalDetails();
  setupReveals();
  setupReasons();
  setupWish();
  setupMusic();
  setupGallery();
  setupQrCode();
  setupBackToTop();
});
