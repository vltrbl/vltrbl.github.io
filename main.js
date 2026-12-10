(() => {
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgress');
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.navLink))
    .filter(Boolean);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Smooth interpolated scroll progress bar pinned below navbar
  let currentProgress = 0;
  let targetProgress = 0;
  let rafId = null;

  function computeTargetProgress() {
    const doc = document.documentElement;
    const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 0);
    targetProgress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    }
  }

  function renderProgress() {
    if (reducedMotion) {
      currentProgress = targetProgress;
    } else {
      currentProgress += (targetProgress - currentProgress) * 0.16;
      if (Math.abs(targetProgress - currentProgress) < 0.0008) {
        currentProgress = targetProgress;
      }
    }

    if (progressBar) {
      progressBar.style.transform = `scaleX(${currentProgress.toFixed(4)})`;
    }

    if (currentProgress !== targetProgress) {
      rafId = requestAnimationFrame(renderProgress);
    } else {
      rafId = null;
    }
  }

  function onScrollOrResize() {
    computeTargetProgress();
    if (!rafId) {
      rafId = requestAnimationFrame(renderProgress);
    }
  }

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  onScrollOrResize();

  // Mobile menu toggle
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const open = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
        navMenu.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.focus();
      }
    });
  }

  // Scrollspy for active navbar link (home page)
  function setActiveLink(id) {
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.navLink === id);
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveLink(entry.target.id);
          }
        });
      },
      { rootMargin: '-38% 0px -52% 0px', threshold: 0 }
    );
    sections.forEach((sec) => spyObserver.observe(sec));
  }

  // Smooth scroll-reveal animations
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Booking form wiring (shared across index.html and booking.html)
  const bookingForm = document.getElementById('bookingForm');
  const bookingCard = document.getElementById('bookingCard');
  const bookingTypeSelect = document.getElementById('bookingTypeSelect');
  const preferredDateInput = document.getElementById('preferredDate');
  const formSourceUrl = document.getElementById('formSourceUrl');
  const formNextUrl = document.getElementById('formNextUrl');
  const bookingBanner = document.getElementById('bookingBanner');
  const mailtoFallback = document.getElementById('mailtoFallback');

  const optionMap = {
    first: 'First consultation (45–50 min — €30, or free with 2nd session)',
    single: 'Single session (50 min — €30)',
    reduced: 'Reduced-rate spot inquiry',
    question: 'General question before booking'
  };

  if (preferredDateInput) {
    preferredDateInput.min = new Date().toISOString().split('T')[0];
  }

  const params = new URLSearchParams(window.location.search);
  const selectedParam = params.get('option');

  if (bookingTypeSelect && selectedParam && optionMap[selectedParam]) {
    bookingTypeSelect.value = optionMap[selectedParam];
    if (bookingCard) {
      bookingCard.classList.add('is-highlighted');
      setTimeout(() => bookingCard.classList.remove('is-highlighted'), 1600);
    }
  }

  const isHttp = window.location.protocol.startsWith('http');
  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

  if (formSourceUrl && isHttp) {
    formSourceUrl.value = window.location.origin + window.location.pathname;
  }

  if (formNextUrl && isHttp && !isLocalHost) {
    const returnUrl = new URL(window.location.href);
    returnUrl.searchParams.set('booked', '1');
    if (document.getElementById('contact')) {
      returnUrl.hash = 'contact';
    }
    formNextUrl.value = returnUrl.toString();
  } else if (formNextUrl) {
    formNextUrl.removeAttribute('name');
  }

  if (bookingBanner && params.get('booked') === '1') {
    bookingBanner.hidden = false;
  }

  function buildMailtoHref() {
    if (!bookingForm) return 'mailto:Mykyta.melnik.work@gmail.com';
    const data = new FormData(bookingForm);
    const lines = [
      `Booking option: ${data.get('booking_type') || ''}`,
      `Name: ${data.get('name') || ''}`,
      `Email: ${data.get('email') || ''}`,
      `Phone / Messenger: ${data.get('phone') || '-'}`,
      `Language: ${data.get('language') || ''}`,
      `Preferred day: ${data.get('preferred_day') || ''}`,
      `Preferred time: ${data.get('preferred_time') || ''}`,
      `Preferred date: ${data.get('preferred_date') || '-'}`,
      `Main topic: ${data.get('topic') || '-'}`,
      '',
      'Message:',
      `${data.get('message') || ''}`
    ];
    const subject = encodeURIComponent(`Consultation Booking: ${data.get('booking_type') || 'Request'}`);
    const body = encodeURIComponent(lines.join('\n'));
    return `mailto:Mykyta.melnik.work@gmail.com?subject=${subject}&body=${body}`;
  }

  if (mailtoFallback && bookingForm) {
    mailtoFallback.addEventListener('click', () => {
      mailtoFallback.href = buildMailtoHref();
    });
  }

  if (bookingForm && window.location.protocol === 'file:') {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (mailtoFallback) {
        mailtoFallback.href = buildMailtoHref();
      }
      if (bookingBanner) {
        bookingBanner.classList.add('booking-banner--warn');
        bookingBanner.innerHTML =
          '<strong>Opened from a local file (file://).</strong> FormSubmit requires an <code>http://</code> or <code>https://</code> server (such as GitHub Pages or a local dev server). You can click <strong>Or send via email app</strong> below to send your booking details right now.';
        bookingBanner.hidden = false;
        bookingBanner.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    });
  }
})();
