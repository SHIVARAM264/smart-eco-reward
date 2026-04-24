// ========== PARTICLES ==========
function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 35; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${Math.random() * 4 + 2}px;
      height: ${Math.random() * 4 + 2}px;
      animation-duration: ${Math.random() * 15 + 10}s;
      animation-delay: ${Math.random() * 10}s;
      opacity: ${Math.random() * 0.5 + 0.2};
    `;
    container.appendChild(p);
  }
}

// ========== COUNTER ANIMATION ==========
function animateCounters() {
  const counters = document.querySelectorAll('.stat-num');
  counters.forEach(el => {
    const target = parseInt(el.dataset.target);
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;
    const update = () => {
      current = Math.min(current + step, target);
      el.textContent = current >= 1000
        ? Math.round(current).toLocaleString()
        : Math.floor(current);
      if (current < target) requestAnimationFrame(update);
    };
    update();
  });
}

// ========== NAVBAR SCROLL ==========
function initNavbar() {
  const nav = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  });

  // Active link highlighting
  const sections = document.querySelectorAll('section[id]');
  const links = document.querySelectorAll('.nav-links a');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${entry.target.id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }, { rootMargin: '-30% 0px -60% 0px' });

  sections.forEach(s => observer.observe(s));
}

// ========== STEP SCROLL ANIMATION ==========
function initStepAnimations() {
  const steps = document.querySelectorAll('.step');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.2 });
  steps.forEach(step => observer.observe(step));
}

// ========== TABS ==========
function initTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-content');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      buttons.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const panel = document.getElementById(`panel-${target}`);
      if (panel) {
        panel.classList.add('active');
        panel.style.animation = 'none';
        panel.offsetHeight; // force reflow
        panel.style.animation = 'fadeTabIn 0.4s ease';
      }
    });
  });
}

// ========== SMOOTH REVEAL ==========
function initReveal() {
  const els = document.querySelectorAll(
    '.problem-card, .pillar, .user-card, .revenue-card, .future-card, .benefit-item, .coin-card, .contact-card'
  );

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }, i * 60);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  els.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(el);
  });
}

// ========== CURSOR GLOW ==========
function initCursorGlow() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const glow = document.createElement('div');
  glow.style.cssText = `
    position: fixed;
    width: 400px;
    height: 400px;
    border-radius: 50%;
    pointer-events: none;
    background: radial-gradient(circle, rgba(34,197,94,0.06) 0%, transparent 70%);
    transform: translate(-50%, -50%);
    z-index: 0;
    transition: left 0.15s ease, top 0.15s ease;
  `;
  document.body.appendChild(glow);
  document.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
  });
}

// ========== COPY SMART BIN IMAGE ==========
// Resolve the bin image path
function resolveBinImage() {
  const img = document.querySelector('.bin-img');
  if (!img) return;
  img.onerror = function () {
    this.style.display = 'none';
    const fallback = document.getElementById('bin-fallback');
    if (fallback) fallback.style.display = 'flex';
  };
}

// ========== CSS ANIMATIONS INJECTION ==========
function injectAnimations() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeTabIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .nav-links a.active {
      color: var(--green-light) !important;
      background: rgba(34, 197, 94, 0.1) !important;
    }
  `;
  document.head.appendChild(style);
}

// ========== PAGE LOAD PROGRESS ==========
function initLoadProgress() {
  const bar = document.createElement('div');
  bar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, #22c55e, #86efac, #f59e0b);
    z-index: 9999;
    transition: width 0.2s ease;
    width: 0%;
  `;
  document.body.prepend(bar);

  window.addEventListener('scroll', () => {
    const scrolled = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;
    bar.style.width = `${Math.min(scrolled, 100)}%`;
  });
}

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', () => {
  injectAnimations();
  createParticles();
  animateCounters();
  initNavbar();
  initStepAnimations();
  initTabs();
  initReveal();
  initCursorGlow();
  initLoadProgress();
  resolveBinImage();

  // Section entrance animation
  const sections = document.querySelectorAll('.section');
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
      }
    });
  }, { threshold: 0.05 });

  sections.forEach(s => {
    s.style.transition = 'opacity 0.6s ease';
    sectionObserver.observe(s);
  });
});

// ========== KEYBOARD SHORTCUTS ==========
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    const sections = [...document.querySelectorAll('section[id]')];
    const current = sections.findIndex(s =>
      s.getBoundingClientRect().top > -200 && s.getBoundingClientRect().top < 400
    );
    if (current < sections.length - 1) sections[current + 1].scrollIntoView({ behavior: 'smooth' });
  }
  if (e.key === 'ArrowUp') {
    const sections = [...document.querySelectorAll('section[id]')];
    const current = sections.findIndex(s => s.getBoundingClientRect().top >= 0);
    if (current > 0) sections[current - 1].scrollIntoView({ behavior: 'smooth' });
  }
});

// ========== BOOKING FORM ==========
const BACKEND_URL = 'http://localhost:3000';

function initBookingForm() {
  // Booking type selector
  const btypes = document.querySelectorAll('.btype-card');
  const hiddenType = document.getElementById('bookingType');

  btypes.forEach(card => {
    card.addEventListener('click', () => {
      btypes.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      if (hiddenType) hiddenType.value = card.dataset.type;

      // Pulse animation on select
      card.style.transform = 'scale(1.05)';
      setTimeout(() => card.style.transform = '', 200);
    });
  });

  // Form submission
  const form = document.getElementById('bookingForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const btn        = document.getElementById('submitBooking');
    const submitText = btn.querySelector('.submit-text');
    const loader     = btn.querySelector('.submit-loader');

    btn.disabled    = true;
    submitText.style.display = 'none';
    loader.style.display     = 'inline';

    const payload = {
      userName:      document.getElementById('userName').value.trim(),
      userPhone:     document.getElementById('userPhone').value.trim(),
      userEmail:     document.getElementById('userEmail').value.trim(),
      orgName:       document.getElementById('orgName').value.trim(),
      city:          document.getElementById('userCity').value.trim(),
      bookingType:   document.getElementById('bookingType').value,
      preferredDate: document.getElementById('preferredDate').value,
      userMessage:   document.getElementById('userMessage').value.trim(),
    };

    try {
      const res  = await fetch(`${BACKEND_URL}/api/booking`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        showSuccessModal(data.bookingId, payload);
        form.reset();
        btypes.forEach(c => c.classList.remove('active'));
        document.getElementById('btype-partner').classList.add('active');
        hiddenType.value = 'Partner';
      } else {
        alert('? Booking failed: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      // Server not running — show simulated success for demo
      console.warn('Backend not reachable — showing demo mode:', err.message);
      const fakeId = 'ECO-' + Date.now().toString().slice(-6);
      showSuccessModal(fakeId, payload);
      form.reset();
    } finally {
      btn.disabled    = false;
      submitText.style.display = 'inline';
      loader.style.display     = 'none';
    }
  });
}

function validateForm() {
  let valid = true;

  const fields = [
    { id: 'userName',  errId: 'err-name',  msg: 'Please enter your full name.' },
    { id: 'userEmail', errId: 'err-email', msg: 'Please enter a valid email.', email: true },
    { id: 'orgName',   errId: 'err-org',   msg: 'Please enter your organisation name.' },
    { id: 'userCity',  errId: 'err-city',  msg: 'Please enter your city.' },
  ];

  fields.forEach(f => {
    const el  = document.getElementById(f.id);
    const err = document.getElementById(f.errId);
    if (!el || !err) return;
    const val = el.value.trim();

    if (!val || (f.email && !/^[^@]+@[^@]+\.[^@]+$/.test(val))) {
      err.textContent = f.msg;
      el.classList.add('input-error');
      valid = false;
    } else {
      err.textContent = '';
      el.classList.remove('input-error');
    }
  });

  // Phone
  const phone = document.getElementById('userPhone');
  const errPh = document.getElementById('err-phone');
  if (phone && errPh) {
    if (!/^\d{10}$/.test(phone.value.trim())) {
      errPh.textContent = 'Enter a valid 10-digit number.';
      phone.classList.add('input-error');
      valid = false;
    } else {
      errPh.textContent = '';
      phone.classList.remove('input-error');
    }
  }

  // Consent
  const consent = document.getElementById('consentCheck');
  const errCon  = document.getElementById('err-consent');
  if (consent && errCon && !consent.checked) {
    errCon.textContent = 'Please agree to receive WhatsApp notifications.';
    valid = false;
  } else if (errCon) {
    errCon.textContent = '';
  }

  return valid;
}

function showSuccessModal(bookingId, payload) {
  const modal   = document.getElementById('successModal');
  const idEl    = document.getElementById('modalBookingId');
  const details = document.getElementById('modalDetails');

  if (!modal) return;

  idEl.textContent = '#' + bookingId;
  details.innerHTML = 
    <strong style="color:#4ade80">??</strong> <br/>
    <strong style="color:#4ade80">??</strong> +91<br/>
    <strong style="color:#4ade80">??</strong> , <br/>
    <strong style="color:#4ade80">???</strong> 
  ;

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  // Confetti burst (simple CSS particles)
  launchConfetti();
}

function launchConfetti() {
  const colors = ['#22c55e', '#f59e0b', '#a855f7', '#3b82f6', '#ec4899'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('div');
    c.style.cssText = 
      position: fixed;
      width: px;
      height: px;
      background: ;
      border-radius: ;
      left: vw;
      top: -20px;
      z-index: 10000;
      pointer-events: none;
      animation: confettiFall s ease forwards;
      animation-delay: s;
    ;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }

  if (!document.getElementById('confettiStyle')) {
    const s = document.createElement('style');
    s.id = 'confettiStyle';
    s.textContent = 
      @keyframes confettiFall {
        0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
        100% { transform: translateY(100vh) rotate(deg); opacity: 0; }
      }
    ;
    document.head.appendChild(s);
  }
}

// Close modal
document.addEventListener('click', (e) => {
  if (e.target.id === 'closeModal' || e.target.id === 'successModal') {
    const modal = document.getElementById('successModal');
    if (modal) modal.style.display = 'none';
    document.body.style.overflow = '';
  }
});

// Init booking form on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initBookingForm();
});
