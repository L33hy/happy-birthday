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

const createWishStars = (button) => {
  const symbols = ['✦', '✧', '★', '✩', '✷', '✹', '✴', '⋆', '❋', '✨', '✵', '♡'];
  const colours = [
    '#ffd166', '#ff8fab', '#c8a2ff', '#8bd3ff', '#a7f3d0',
    '#ffb86b', '#f7a8d8', '#fff1a8', '#b8c0ff', '#ffffff',
    '#ff79c6', '#9be7ff', '#c3f584', '#e6a8ff'
  ];
  const bounds = button.getBoundingClientRect();
  const originX = bounds.left + bounds.width / 2;
  const originY = bounds.top + bounds.height / 2;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const count = reducedMotion ? 42 : 112;
  const maxDistance = Math.min(Math.max(window.innerWidth * 0.58, 220), 520);

  // Use the Web Animations API so the effect is not lost when a browser
  // applies a CSS reduced-motion override to stylesheet keyframes.
  for (let i = 0; i < count; i += 1) {
    const star = document.createElement('span');
    const angle = (Math.PI * 2 * i / count) + (Math.random() - 0.5) * 0.22;
    const distance = reducedMotion ? 24 + Math.random() * 48 : 75 + Math.random() * maxDistance;
    const driftX = Math.cos(angle) * distance;
    const driftY = Math.sin(angle) * distance;
    const spin = Math.random() * 680 - 340;
    const duration = reducedMotion ? 1500 : 4300 + Math.random() * 1900;
    const delay = reducedMotion ? Math.random() * 120 : Math.random() * 650;

    star.className = 'wish-star';
    star.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    star.style.left = `${originX}px`;
    star.style.top = `${originY}px`;
    star.style.color = colours[Math.floor(Math.random() * colours.length)];
    star.style.fontSize = `${12 + Math.random() * 23}px`;
    star.style.textShadow = '0 0 8px currentColor, 0 0 18px currentColor, 0 0 30px currentColor';
    document.body.appendChild(star);

    const animation = star.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.12) rotate(0deg)', filter: 'blur(1.5px)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1.18) rotate(35deg)', filter: 'blur(0px)', offset: 0.14 },
      { opacity: 0.96, transform: `translate(calc(-50% + ${driftX * 0.58}px), calc(-50% + ${driftY * 0.58}px)) scale(.9) rotate(${spin * 0.55}deg)`, offset: 0.64 },
      { opacity: 0, transform: `translate(calc(-50% + ${driftX}px), calc(-50% + ${driftY}px)) scale(.22) rotate(${spin}deg)`, filter: 'blur(1px)' }
    ], {
      duration,
      delay,
      easing: 'cubic-bezier(.16,.72,.24,1)',
      fill: 'forwards'
    });

    window.setTimeout(() => {
      animation.cancel();
      star.remove();
    }, duration + delay + 250);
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
    document.querySelector('.wish-section')?.classList.add('is-wished');
    createWishStars(button);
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
