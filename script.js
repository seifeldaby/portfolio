// ── LOADER ──
// First visit in this browser session: full brand logo reveal plays intact,
// with optional click/tap (or Escape) to skip.
// Same-session refresh: skipped immediately at 0ms.
let typingStarted = false;
function startTyping() {
  if (typingStarted) return;
  const tEl = document.getElementById('typingText');
  if (!tEl) return;
  typingStarted = true;
  const phrases = ['EE Engineer & Builder', 'PCB Designer', 'Autonomous Systems Dev', 'Technical Instructor'];
  let pi = 0, ci = 0, del = false;
  function type() {
    const cur = phrases[pi];
    if (!del) {
      tEl.textContent = cur.slice(0, ++ci);
      if (ci === cur.length) { del = true; setTimeout(type, 1800); return; }
    } else {
      tEl.textContent = cur.slice(0, --ci);
      if (ci === 0) { del = false; pi = (pi + 1) % phrases.length; }
    }
    setTimeout(type, del ? 50 : 80);
  }
  type();
}

(function () {
  const loaderEl = document.getElementById('loader');
  if (!loaderEl) { startTyping(); return; }
  const returning = document.documentElement.classList.contains('intro-seen');

  if (returning) {
    loaderEl.classList.add('hide');
    loaderEl.hidden = true;
    startTyping();
    return;
  }

  let closed = false;
  let timer = null;
  function hideLoader() {
    if (closed) return;
    closed = true;
    if (timer) clearTimeout(timer);
    loaderEl.classList.add('hide');
    startTyping();
    setTimeout(() => { loaderEl.hidden = true; }, 650);
  }

  try { sessionStorage.setItem('introPlayed', '1'); } catch (e) {}
  timer = setTimeout(hideLoader, 7000);
  setTimeout(startTyping, 4000);

  loaderEl.addEventListener('click', hideLoader);
  loaderEl.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      hideLoader();
    }
  });
})();

// ── SCROLL REVEAL (single shared observer) ──
const revealObserver = ('IntersectionObserver' in window)
  ? new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 })
  : null;

function triggerReveal() {
  const els = document.querySelectorAll('.page.active .reveal:not(.visible)');
  if (!revealObserver) {
    els.forEach(el => el.classList.add('visible'));
    return;
  }
  els.forEach(el => revealObserver.observe(el));
}

// ── MOBILE MORE DRAWER ──
const MORE_PAGES = ['about', 'achievements', 'reviews'];
const mobMoreBtn = document.getElementById('mobMoreBtn');
const mobMoreDrawer = document.getElementById('mobMoreDrawer');
const mobDrawerBackdrop = document.getElementById('mobDrawerBackdrop');

function openMoreDrawer() {
  if (!mobMoreDrawer || !mobDrawerBackdrop) return;
  mobMoreDrawer.classList.add('open');
  mobMoreDrawer.setAttribute('aria-hidden', 'false');
  mobDrawerBackdrop.classList.add('open');
  if (mobMoreBtn) mobMoreBtn.setAttribute('aria-expanded', 'true');
  const firstItem = mobMoreDrawer.querySelector('button, a');
  if (firstItem) firstItem.focus();
}

function closeMoreDrawer(restoreFocus = false) {
  if (!mobMoreDrawer || !mobDrawerBackdrop) return;
  if (!mobMoreDrawer.classList.contains('open')) return;
  mobMoreDrawer.classList.remove('open');
  mobMoreDrawer.setAttribute('aria-hidden', 'true');
  mobDrawerBackdrop.classList.remove('open');
  if (mobMoreBtn) {
    mobMoreBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) mobMoreBtn.focus();
  }
}

if (mobMoreBtn) {
  mobMoreBtn.addEventListener('click', () => {
    const isOpen = mobMoreDrawer && mobMoreDrawer.classList.contains('open');
    if (isOpen) closeMoreDrawer(false);
    else openMoreDrawer();
  });
}
if (mobDrawerBackdrop) {
  mobDrawerBackdrop.addEventListener('click', () => closeMoreDrawer(false));
}

// ── SPA NAVIGATION (with # deep-linking, e.g. yoursite.com/#services) ──
const VALID_PAGES = ['home', 'about', 'services', 'achievements', 'portfolio', 'reviews', 'contact'];
let isRoutingFromHash = false;

function showPage(name, updateHash = true) {
  if (!VALID_PAGES.includes(name)) name = 'home';
  closeMoreDrawer(false);
  closeBlog(false);

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + name);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-links button[data-page]').forEach(b => {
    b.classList.toggle('active', b.dataset.page === name);
  });
  document.querySelectorAll('.mob-nav button[data-page]').forEach(b => {
    b.classList.toggle('active', b.dataset.page === name);
  });
  document.querySelectorAll('#mobMoreDrawer button[data-page]').forEach(b => {
    b.classList.toggle('active', b.dataset.page === name);
  });
  if (mobMoreBtn) {
    mobMoreBtn.classList.toggle('active', MORE_PAGES.includes(name));
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'reviews' && window.loadReviews) window.loadReviews();
  setTimeout(triggerReveal, 60);

  if (updateHash && !isRoutingFromHash) {
    const hash = '#' + name;
    if (window.location.hash !== hash) window.location.hash = hash;
  }
}

function routeFromHash() {
  const name = (window.location.hash || '#home').replace('#', '') || 'home';
  isRoutingFromHash = true;
  showPage(name, false);
  isRoutingFromHash = false;
}
window.addEventListener('hashchange', routeFromHash);
routeFromHash();
triggerReveal();

function focusContactForm(e) {
  if (e) e.preventDefault();
  const form = document.getElementById('contactForm');
  if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const nameField = document.getElementById('formName');
  if (nameField) setTimeout(() => nameField.focus(), 400);
}

function goToContactWithSubject(e, subject) {
  if (e) e.preventDefault();
  const subjectField = document.getElementById('formSubject');
  if (subjectField) subjectField.value = subject;
  showPage('contact');
  setTimeout(() => {
    const msgField = document.getElementById('formMessage');
    if (msgField) msgField.focus();
  }, 450);
}

// ── THEME SWITCH ──
const themeSwitch = document.getElementById('themeSwitch');
const thumb = document.getElementById('themeSwitchThumb');
const photo = document.getElementById('profilePhoto');

function applyTheme(isLight, animate = true) {
  document.body.classList.toggle('light', isLight);
  if (thumb) thumb.textContent = isLight ? '☀️' : '🌙';
  if (themeSwitch) themeSwitch.setAttribute('aria-pressed', String(isLight));
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) themeColorMeta.setAttribute('content', isLight ? '#F5F2EB' : '#0D0D0D');

  if (photo) {
    const targetSrc = isLight ? 'assets/seif-photo-light.webp' : 'assets/seif-photo.png';
    if (photo.getAttribute('src') !== targetSrc) {
      if (animate) {
        photo.style.opacity = '0';
        setTimeout(() => {
          photo.src = targetSrc;
          photo.style.opacity = '1';
        }, 250);
      } else {
        photo.src = targetSrc;
        photo.style.opacity = '1';
      }
    }
  }
}

let savedTheme = null;
try { savedTheme = localStorage.getItem('theme'); } catch (e) { /* storage unavailable */ }
const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
const initialIsLight = savedTheme ? savedTheme === 'light' : prefersLight;
applyTheme(initialIsLight, false);

if (themeSwitch) {
  themeSwitch.addEventListener('click', () => {
    const isLight = !document.body.classList.contains('light');
    applyTheme(isLight, true);
    try { localStorage.setItem('theme', isLight ? 'light' : 'dark'); } catch (e) { /* storage unavailable */ }
  });
  themeSwitch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      themeSwitch.click();
    }
  });
}

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    let hasManualChoice = null;
    try { hasManualChoice = localStorage.getItem('theme'); } catch (err) { /* storage unavailable */ }
    if (!hasManualChoice) applyTheme(e.matches, true);
  });
}

// ── BLOG ──
const blogData = [
  {
    date: 'Coming Soon',
    title: 'Building an Autonomous Racing Stack from Scratch with ROS 2',
    body: '<div class="blog-coming-soon"><p>This article is <span>coming soon.</span></p></div>'
  },
  {
    date: 'Coming Soon',
    title: 'Designing Your First Custom ESP32 PCB with EasyEDA',
    body: '<div class="blog-coming-soon"><p>This article is <span>coming soon.</span></p></div>'
  },
  {
    date: 'Coming Soon',
    title: 'SLAM & Localization: A Practical Guide for Robotics Students',
    body: '<div class="blog-coming-soon"><p>This article is <span>coming soon.</span></p></div>'
  }
];
let lastBlogTrigger = null;

function openBlog(i) {
  const art = document.getElementById('blogArticle');
  if (!art || !blogData[i]) return;
  lastBlogTrigger = document.activeElement;
  document.getElementById('articleDate').textContent = blogData[i].date;
  document.getElementById('articleTitle').textContent = blogData[i].title;
  document.getElementById('articleBody').innerHTML = blogData[i].body;
  art.classList.add('open');
  art.setAttribute('aria-hidden', 'false');
  art.scrollTop = 0;
  const backBtn = art.querySelector('.blog-back');
  if (backBtn) backBtn.focus();
}

function closeBlog(restoreFocus = true) {
  const art = document.getElementById('blogArticle');
  if (!art || !art.classList.contains('open')) return;
  art.classList.remove('open');
  art.setAttribute('aria-hidden', 'true');
  if (restoreFocus && lastBlogTrigger && typeof lastBlogTrigger.focus === 'function') {
    lastBlogTrigger.focus();
  }
  lastBlogTrigger = null;
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeMoreDrawer(true);
    closeBlog(true);
  }
});

// ── BACK TO TOP ──
const btt = document.getElementById('backToTop');
if (btt) {
  window.addEventListener('scroll', () => {
    btt.classList.toggle('show', window.scrollY > 400);
  }, { passive: true });
}

// ── CONTACT FORM ──
const FORMSPREE_ID = 'mbgllepa';
const FORMSPREE_URL = `https://formspree.io/f/${FORMSPREE_ID}`;

const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const form = this;
    const honeypot = form.querySelector('input[name="_gotcha"]');
    if (honeypot && honeypot.value) return;

    const btn = document.getElementById('formSubmit');
    const msg = document.getElementById('formMsg');
    const name = document.getElementById('formName').value;
    const email = document.getElementById('formEmail').value;
    const subject = document.getElementById('formSubject').value;
    const message = document.getElementById('formMessage').value;

    btn.disabled = true; btn.textContent = 'Sending...';
    msg.textContent = ''; msg.className = 'form-msg';

    if (FORMSPREE_ID === 'YOUR_FORM_ID') {
      window.location.href = `mailto:seif123eldaby@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\n' + message)}`;
      setTimeout(() => {
        msg.textContent = '✓ Your email client has been opened. Thank you!';
        msg.className = 'form-msg success';
        btn.disabled = false; btn.textContent = 'Send Message';
        form.reset();
      }, 1000);
      return;
    }

    try {
      const res = await fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      });
      if (res.ok) {
        msg.textContent = '✓ Message sent — thank you! I\'ll get back to you soon.';
        msg.className = 'form-msg success';
        form.reset();
      } else {
        throw new Error('Formspree request failed');
      }
    } catch (err) {
      msg.textContent = '⚠ Something went wrong. Please email me directly at seif123eldaby@gmail.com.';
      msg.className = 'form-msg error';
    } finally {
      btn.disabled = false; btn.textContent = 'Send Message';
    }
  });
}

// ── PROFILE PHOTO: subtle 3D tilt that follows the cursor ──
(function () {
  const frame = document.getElementById('photoFrame');
  const img = document.getElementById('profilePhoto');
  if (!frame || !img) return;
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia && window.matchMedia('(hover: none)').matches;
  if (prefersReduced || isTouch) return;

  let raf = null;
  frame.addEventListener('mousemove', (e) => {
    const r = frame.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      img.style.setProperty('--tiltX', (px * 10).toFixed(2) + 'deg');
      img.style.setProperty('--tiltY', (-py * 7).toFixed(2) + 'deg');
      raf = null;
    });
  });
  frame.addEventListener('mouseleave', () => {
    img.style.setProperty('--tiltX', '0deg');
    img.style.setProperty('--tiltY', '0deg');
  });
})();

// ── REVIEWS & RECOMMENDATIONS (Firebase Firestore REST — zero-downtime moderation) ──
const FB_ID  = (typeof FIREBASE_PROJECT_ID !== 'undefined') ? FIREBASE_PROJECT_ID : '';
const FB_KEY = (typeof FIREBASE_API_KEY !== 'undefined') ? FIREBASE_API_KEY : '';

(function () {
  const list = document.getElementById('rvList');
  const form = document.getElementById('reviewForm');
  if (!list || !form) return;

  const configured = !!FB_ID && !!FB_KEY && FB_KEY !== 'PASTE_YOUR_API_KEY_HERE';
  const BASE = `https://firestore.googleapis.com/v1/projects/${FB_ID}/databases/(default)/documents`;
  let items = [], filter = 'all', loaded = false, rating = 0;

  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  function render() {
    list.textContent = '';
    const shown = items.filter(r => filter === 'all' || r.type === filter);
    $('rvCountAll').textContent = items.length;
    $('rvCountRec').textContent = items.filter(r => r.type === 'recommendation').length;
    $('rvCountRev').textContent = items.filter(r => r.type === 'review').length;
    const rated = items.filter(r => r.rating > 0);
    const avg = $('rvAvg');
    if (rated.length) {
      avg.hidden = false;
      avg.textContent = '★ ' + (rated.reduce((a, r) => a + r.rating, 0) / rated.length).toFixed(1) + ' · ' + rated.length + (rated.length === 1 ? ' rating' : ' ratings');
    } else {
      avg.hidden = true;
    }
    if (!shown.length) {
      list.appendChild(el('p', 'rv-empty', configured ? 'Nothing here yet — be the first to leave one below.' : 'Reviews will appear here soon. You can already send yours below.'));
      return;
    }
    shown.forEach(r => {
      const card = el('div', 'rv-card');
      const top = el('div', 'rv-card-top');
      top.appendChild(el('div', 'rv-stars', r.rating ? '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) : ''));
      top.appendChild(el('span', 'rv-badge', r.type === 'recommendation' ? 'Recommendation' : 'Review'));
      const who = el('div', 'rv-who');
      who.appendChild(el('div', 'rv-name', r.name));
      who.appendChild(el('div', 'rv-role', r.role));
      if (r.date) who.appendChild(el('div', 'rv-date', r.date));
      card.append(top, el('p', 'rv-text', r.message), who);
      list.appendChild(card);
    });
  }

  function parse(doc) {
    const f = doc.fields || {};
    const str = k => (f[k] && f[k].stringValue) || '';
    const d = f.createdAt && f.createdAt.timestampValue ? new Date(f.createdAt.timestampValue) : null;
    const approved = f.approved && typeof f.approved.booleanValue === 'boolean' ? f.approved.booleanValue : true;
    return {
      name: str('name'),
      role: str('role'),
      message: str('message'),
      type: str('type') === 'review' ? 'review' : 'recommendation',
      rating: Math.min(5, Math.max(0, parseInt(f.rating && f.rating.integerValue, 10) || 0)),
      date: d && !isNaN(d) ? d.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
      approved
    };
  }

  window.loadReviews = async function (force) {
    if (loaded && !force) return;
    if (!configured) { loaded = true; render(); return; }
    try {
      const res = await fetch(`${BASE}:runQuery?key=${FB_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'reviews' }],
            orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
            limit: 60
          }
        })
      });
      if (!res.ok) throw new Error(res.status);
      const rows = await res.json();
      // Filter out only explicitly unapproved reviews so existing legacy reviews stay visible
      items = rows
        .filter(r => r.document)
        .map(r => parse(r.document))
        .filter(r => r.name && r.message && r.approved !== false);
      loaded = true;
      render();
    } catch (e) {
      list.textContent = '';
      list.appendChild(el('p', 'rv-empty', 'Could not load reviews right now. Please try again later.'));
    }
  };

  $('rvFilters').addEventListener('click', e => {
    const b = e.target.closest('.rv-filter');
    if (!b) return;
    filter = b.dataset.filter;
    document.querySelectorAll('.rv-filter').forEach(x => {
      const isActive = x === b;
      x.classList.toggle('active', isActive);
      x.setAttribute('aria-selected', String(isActive));
    });
    render();
  });

  const stars = $('rvStarsInput');
  function paint(v) {
    stars.querySelectorAll('button').forEach(b => {
      const val = +b.dataset.v;
      b.classList.toggle('on', val <= v);
      b.setAttribute('aria-checked', String(val === rating && rating > 0));
    });
  }
  stars.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    rating = (rating === +b.dataset.v) ? 0 : +b.dataset.v;
    paint(rating);
  });
  stars.addEventListener('mouseover', e => {
    const b = e.target.closest('button');
    if (b) paint(+b.dataset.v);
  });
  stars.addEventListener('mouseleave', () => paint(rating));

  $('rvMessage').addEventListener('input', e => {
    $('rvChars').textContent = e.target.value.length + ' / 1200';
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('rvMsg'), btn = $('rvSubmit');
    msg.className = 'form-msg'; msg.textContent = '';
    if ($('rvWebsite').value) return;

    let log = [];
    try { log = JSON.parse(localStorage.getItem('rvPosts') || '[]').filter(t => Date.now() - t < 864e5); } catch (x) {}
    if (log.length && Date.now() - log[log.length - 1] < 60000) {
      msg.textContent = '⚠ Please wait a minute before posting again.';
      msg.className = 'form-msg error';
      return;
    }
    if (log.length >= 3) {
      msg.textContent = '⚠ Thanks — you have reached today\'s limit.';
      msg.className = 'form-msg error';
      return;
    }

    const ROLES = ['Project Supervisee', 'Student / Mentee', 'Project Partner', 'Client', 'Work Colleague', 'Manager / Supervisor', 'Team Leader', 'Other'];
    const data = {
      name: form.name.value.trim().slice(0, 60),
      role: form.role.value.trim().slice(0, 80),
      type: form.type.value === 'review' ? 'review' : 'recommendation',
      message: form.message.value.trim().slice(0, 1200),
      rating
    };
    if (!ROLES.includes(data.role)) {
      msg.textContent = '⚠ Please choose your relationship to Seif.';
      msg.className = 'form-msg error';
      return;
    }
    if (data.name.length < 2 || data.role.length < 2 || data.message.length < 10) {
      msg.textContent = '⚠ Please fill in every field (message: at least 10 characters).';
      msg.className = 'form-msg error';
      return;
    }

    btn.disabled = true; btn.textContent = 'Submitting…';
    try {
      if (configured) {
        const res = await fetch(`${BASE}/reviews?key=${FB_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              name: { stringValue: data.name },
              role: { stringValue: data.role },
              type: { stringValue: data.type },
              message: { stringValue: data.message },
              rating: { integerValue: String(data.rating) },
              approved: { booleanValue: false },
              createdAt: { timestampValue: new Date().toISOString() }
            }
          })
        });
        if (!res.ok) throw new Error(res.status);
        msg.textContent = '✓ Thank you! Your ' + data.type + ' has been submitted for approval.';
      } else {
        const fd = new FormData();
        fd.append('subject', 'New ' + data.type + ' from the portfolio');
        Object.keys(data).forEach(k => fd.append(k, data[k]));
        const res = await fetch(FORMSPREE_URL, { method: 'POST', headers: { 'Accept': 'application/json' }, body: fd });
        if (!res.ok) throw new Error(res.status);
        msg.textContent = '✓ Thank you! Your ' + data.type + ' was sent to Seif.';
      }
      msg.className = 'form-msg success';
      log.push(Date.now());
      try { localStorage.setItem('rvPosts', JSON.stringify(log)); } catch (x) {}
      form.reset(); rating = 0; paint(0); $('rvChars').textContent = '0 / 1200';
    } catch (err) {
      msg.textContent = '⚠ Could not submit right now. Please try again in a moment.';
      msg.className = 'form-msg error';
    } finally {
      btn.disabled = false; btn.textContent = 'Post';
    }
  });

  if (document.getElementById('page-reviews').classList.contains('active')) window.loadReviews();
})();
