// ---------------------------------------------------------------
// Cal.com embed — carga diferida real (no pedir el iframe hasta viewport)
// ---------------------------------------------------------------
(function () {
  const frame = document.getElementById('calEmbedFrame');
  if (!frame) return;
  if (!('IntersectionObserver' in window)) { frame.src = frame.dataset.src; return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        frame.src = frame.dataset.src;
        io.disconnect();
      }
    });
  }, { rootMargin: '200px' });
  io.observe(frame);
})();

// ---------------------------------------------------------------
// Hero video — el póster WebP es el LCP; el vídeo solo se carga tras
// el evento load, y nunca si el usuario prefiere movimiento reducido
// o tiene el ahorro de datos activado.
// ---------------------------------------------------------------
(function () {
  const video = document.getElementById('heroVideo');
  if (!video) return;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (prefersReducedMotion || saveData) return;
  window.addEventListener('load', () => {
    const source = video.querySelector('source[data-src]');
    if (!source) return;
    source.src = source.dataset.src;
    video.load();
    video.addEventListener('canplay', () => {
      video.hidden = false;
      video.play().catch(() => {});
    }, { once: true });
  });
})();

// ---------------------------------------------------------------
// Header scroll progress + mobile menu
// ---------------------------------------------------------------
const scrollProgress = document.getElementById('scrollProgress');
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');

function updateScrollProgress() {
  const doc = document.documentElement;
  const scrolled = doc.scrollTop;
  const height = doc.scrollHeight - doc.clientHeight;
  const pct = height > 0 ? (scrolled / height) * 100 : 0;
  if (scrollProgress) scrollProgress.style.width = pct + '%';
}

if (navToggle && mobileMenu) {
  navToggle.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      mobileMenu.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// ---------------------------------------------------------------
// Selector de idioma (dropdown único, escritorio y móvil)
// ---------------------------------------------------------------
const langDropdown = document.getElementById('langDropdown');
const langDropdownToggle = document.getElementById('langDropdownToggle');
const langDropdownMenu = document.getElementById('langDropdownMenu');

if (langDropdown && langDropdownToggle && langDropdownMenu) {
  function closeLangDropdown() {
    langDropdown.classList.remove('is-open');
    langDropdownToggle.setAttribute('aria-expanded', 'false');
    langDropdownMenu.hidden = true;
  }
  function openLangDropdown() {
    langDropdown.classList.add('is-open');
    langDropdownToggle.setAttribute('aria-expanded', 'true');
    langDropdownMenu.hidden = false;
  }
  langDropdownToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (langDropdown.classList.contains('is-open')) closeLangDropdown();
    else openLangDropdown();
  });
  document.addEventListener('click', (e) => {
    if (!langDropdown.contains(e.target)) closeLangDropdown();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLangDropdown();
  });
}

// ---------------------------------------------------------------
// Recordar el idioma elegido para que las próximas visitas
// aterricen directamente en él (ver /assets/js/lang-redirect.js)
// ---------------------------------------------------------------
(function () {
  function setLangCookie(lang) {
    document.cookie = 'builders_lang=' + lang + '; path=/; max-age=' + (60 * 60 * 24 * 365) + '; SameSite=Lax';
  }
  document.querySelectorAll('.lang-dropdown-menu a, .footer-langs a').forEach((a) => {
    a.addEventListener('click', () => {
      const m = (a.getAttribute('href') || '').match(/^\/(en|de|nl|sv|fr|ru|uk)(\/|$)/);
      setLangCookie(m ? m[1] : 'es');
    });
  });
})();

// ---------------------------------------------------------------
// Vídeo del hero — respeta prefers-reduced-motion
// ---------------------------------------------------------------
(function () {
  const heroVideo = document.getElementById('heroVideo');
  if (!heroVideo) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) {
    heroVideo.pause();
    heroVideo.removeAttribute('autoplay');
  }
})();

// ---------------------------------------------------------------
// Línea de Obra — fill on scroll + active node
// ---------------------------------------------------------------
const lineaObra = document.getElementById('lineaObra');
const lineaNodes = lineaObra ? Array.from(lineaObra.querySelectorAll('.linea-obra-node')) : [];
const lineaTargets = lineaNodes
  .map(node => document.getElementById(node.dataset.target))
  .filter(Boolean);

function updateLineaObra() {
  if (!lineaObra) return;
  const doc = document.documentElement;
  const scrolled = doc.scrollTop;
  const height = doc.scrollHeight - doc.clientHeight;
  const pct = height > 0 ? scrolled / height : 0;
  lineaObra.classList.add('filled');
  lineaObra.style.setProperty('--fill', String(Math.min(1, pct)));
}

if (lineaTargets.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const idx = lineaTargets.indexOf(entry.target);
      if (idx === -1) return;
      if (entry.isIntersecting) {
        lineaNodes.forEach(n => n.classList.remove('active'));
        lineaNodes[idx].classList.add('active');
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });
  lineaTargets.forEach(t => io.observe(t));
}

window.addEventListener('scroll', () => {
  updateScrollProgress();
  updateLineaObra();
}, { passive: true });
updateScrollProgress();
updateLineaObra();

// ---------------------------------------------------------------
// Scroll reveal
// ---------------------------------------------------------------
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && revealEls.length) {
  const revealIO = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => revealIO.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('is-visible'));
}

// ---------------------------------------------------------------
// Portfolio filter (visual only on the home teaser grid)
// ---------------------------------------------------------------
const filterBtns = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
    btn.setAttribute('aria-pressed', 'true');
    const filter = btn.dataset.filter;
    projectCards.forEach(card => {
      const show = filter === 'todos' || card.dataset.category === filter;
      card.style.display = show ? '' : 'none';
    });
  });
});

// ---------------------------------------------------------------
// Before / after compare slider
// ---------------------------------------------------------------
document.querySelectorAll('.compare').forEach(compare => {
  const before = compare.querySelector('.compare-before');
  const handle = compare.querySelector('.compare-handle');
  if (!before || !handle) return;

  function setPct(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    before.style.width = clamped + '%';
    handle.style.left = clamped + '%';
    handle.setAttribute('aria-valuenow', String(Math.round(clamped)));
  }

  function pctFromClientX(clientX) {
    const rect = compare.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 100;
  }

  let dragging = false;
  handle.addEventListener('pointerdown', (e) => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    setPct(pctFromClientX(e.clientX));
  });
  handle.addEventListener('pointerup', () => { dragging = false; });
  handle.addEventListener('keydown', (e) => {
    const current = parseFloat(handle.getAttribute('aria-valuenow') || '50');
    if (e.key === 'ArrowLeft') setPct(current - 5);
    if (e.key === 'ArrowRight') setPct(current + 5);
  });
});

// ---------------------------------------------------------------
// Carrusel antes / después
// ---------------------------------------------------------------
document.querySelectorAll('.ayd-carousel').forEach(carousel => {
  const slides = Array.from(carousel.querySelectorAll('.ayd-slide'));
  const prevBtn = carousel.querySelector('.ayd-prev');
  const nextBtn = carousel.querySelector('.ayd-next');
  const dots = Array.from(carousel.querySelectorAll('.ayd-dot'));
  if (!slides.length) return;
  let current = slides.findIndex(s => s.classList.contains('is-active'));
  if (current < 0) current = 0;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
    dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
  }

  prevBtn?.addEventListener('click', () => show(current - 1));
  nextBtn?.addEventListener('click', () => show(current + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => show(i)));

  show(current);
});

// ---------------------------------------------------------------
// Dock flotante desplegable (FAB): reserva, presupuesto, llamar, WhatsApp, chat
// ---------------------------------------------------------------
const fabDock = document.getElementById('fabDock');
const fabToggle = document.getElementById('fabToggle');
const fabMenu = document.getElementById('fabMenu');
const fabChatOpen = document.getElementById('fabChatOpen');

function closeFabMenu() {
  if (!fabDock) return;
  fabDock.classList.remove('is-open');
  fabToggle.setAttribute('aria-expanded', 'false');
  fabMenu.hidden = true;
}
function openFabMenu() {
  if (!fabDock) return;
  fabDock.classList.add('is-open');
  fabToggle.setAttribute('aria-expanded', 'true');
  fabMenu.hidden = false;
}

if (fabDock && fabToggle && fabMenu) {
  fabToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (fabDock.classList.contains('is-open')) closeFabMenu();
    else openFabMenu();
  });
  document.addEventListener('click', (e) => {
    if (!fabDock.contains(e.target)) closeFabMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeFabMenu();
  });
}

// ---------------------------------------------------------------
// Chat widget — proxy real vía /api/chat (functions/api/chat.js)
// ---------------------------------------------------------------
const chatPanel = document.getElementById('chatPanel');
const chatClose = document.getElementById('chatClose');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');
const chatSend = document.getElementById('chatSend');
const chatHistory = [];

function openChatPanel() {
  if (!chatPanel) return;
  chatPanel.classList.add('is-open');
  closeFabMenu();
  chatInput?.focus();
}
function closeChatPanel() {
  chatPanel?.classList.remove('is-open');
}

fabChatOpen?.addEventListener('click', openChatPanel);
chatClose?.addEventListener('click', closeChatPanel);

function appendChatMessage(text, role) {
  const msg = document.createElement('div');
  msg.className = 'chat-msg ' + role;
  msg.textContent = text;
  chatBody.appendChild(msg);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function chatWhatsappFallback() {
  const msg = document.createElement('div');
  msg.className = 'chat-msg bot';
  msg.innerHTML = 'No he podido conectar ahora mismo. Escríbenos directo por <a href="https://wa.me/34604428293" target="_blank" rel="noopener" style="text-decoration:underline;">WhatsApp</a> y te respondemos enseguida.';
  chatBody.appendChild(msg);
  chatBody.scrollTop = chatBody.scrollHeight;
}

async function sendChatMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  appendChatMessage(text, 'user');
  chatInput.value = '';
  chatSend.disabled = true;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: chatHistory, lang: document.documentElement.lang || 'es' }),
    });
    if (!res.ok) throw new Error('chat_failed');
    const data = await res.json();
    if (!data.ok || !data.reply) throw new Error('chat_empty');
    chatHistory.push({ role: 'user', content: text }, { role: 'assistant', content: data.reply });
    appendChatMessage(data.reply, 'bot');
  } catch {
    chatWhatsappFallback();
  } finally {
    chatSend.disabled = false;
  }
}

if (chatSend && chatInput) {
  chatSend.addEventListener('click', sendChatMessage);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChatMessage();
  });
}

// ---------------------------------------------------------------
// Contact form — validación cliente + honeypot + envío real a /api/contact
// ---------------------------------------------------------------
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const honeypot = contactForm.querySelector('[name="empresa_web"]');
    if (honeypot && honeypot.value) {
      return; // silently drop bot submissions
    }

    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    formStatus.dataset.state = '';
    formStatus.textContent = 'Enviando…';

    try {
      const res = await fetch('/api/contact', { method: 'POST', body: new FormData(contactForm) });
      const data = await res.json().catch(() => ({ ok: false }));

      if (data.ok) {
        formStatus.dataset.state = 'success';
        formStatus.textContent = 'Solicitud enviada. Te respondemos en menos de 24 h laborables.';
        contactForm.reset();
      } else {
        throw new Error(data.error || 'send_failed');
      }
    } catch {
      formStatus.dataset.state = 'error';
      formStatus.innerHTML = 'No hemos podido enviar el formulario ahora mismo. Escríbenos por <a href="https://wa.me/34604428293" target="_blank" rel="noopener" style="text-decoration:underline;">WhatsApp</a> o llama al <a href="tel:+34604428293" style="text-decoration:underline;">+34 604 42 82 93</a>.';
    } finally {
      submitBtn.disabled = false;
    }
  });
}

// ---------------------------------------------------------------
// Cookie banner
// ---------------------------------------------------------------
const cookieBanner = document.getElementById('cookieBanner');
const cookieAccept = document.getElementById('cookieAccept');
const cookieReject = document.getElementById('cookieReject');
const COOKIE_KEY = 'builders-sa-cookie-consent';

if (cookieBanner) {
  const stored = window.localStorage.getItem(COOKIE_KEY);
  if (!stored) {
    cookieBanner.classList.add('is-visible');
  }
  cookieAccept?.addEventListener('click', () => {
    window.localStorage.setItem(COOKIE_KEY, 'accepted');
    cookieBanner.classList.remove('is-visible');
  });
  cookieReject?.addEventListener('click', () => {
    window.localStorage.setItem(COOKIE_KEY, 'rejected');
    cookieBanner.classList.remove('is-visible');
  });
}

// ---------------------------------------------------------------
// Gallery lightbox (project fichas)
// ---------------------------------------------------------------
const galleryItems = Array.from(document.querySelectorAll('.gallery-grid .g-item img'));
const lightbox = document.getElementById('lightbox');

if (galleryItems.length && lightbox) {
  const lightboxImg = lightbox.querySelector('img');
  const lightboxCaption = lightbox.querySelector('.lightbox-caption');
  let current = 0;

  function showLightbox(index) {
    current = (index + galleryItems.length) % galleryItems.length;
    const src = galleryItems[current].currentSrc || galleryItems[current].src;
    lightboxImg.src = src;
    lightboxImg.alt = galleryItems[current].alt;
    if (lightboxCaption) lightboxCaption.textContent = `${current + 1} / ${galleryItems.length}`;
    lightbox.classList.add('is-open');
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightboxImg.src = '';
  }

  galleryItems.forEach((img, i) => {
    img.closest('.g-item').addEventListener('click', () => showLightbox(i));
  });

  lightbox.querySelector('.lightbox-close')?.addEventListener('click', closeLightbox);
  lightbox.querySelector('.lightbox-prev')?.addEventListener('click', () => showLightbox(current - 1));
  lightbox.querySelector('.lightbox-next')?.addEventListener('click', () => showLightbox(current + 1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showLightbox(current - 1);
    if (e.key === 'ArrowRight') showLightbox(current + 1);
  });
}

// ---------------------------------------------------------------
// Portfolio index filter (full page, not just home teaser)
// ---------------------------------------------------------------
const portfolioFilterBtns = document.querySelectorAll('[data-portfolio-filter]');
const portfolioCards = document.querySelectorAll('[data-portfolio-category]');
portfolioFilterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    portfolioFilterBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
    btn.setAttribute('aria-pressed', 'true');
    const filter = btn.dataset.portfolioFilter;
    portfolioCards.forEach(card => {
      const show = filter === 'todos' || card.dataset.portfolioCategory === filter;
      card.style.display = show ? '' : 'none';
    });
  });
});
