'use strict';

const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
menu.hidden = false;
header.classList.add('menu-ready');

function closeMenu() {
  navigation.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

const filters = document.querySelector('.filters');
const cards = Array.from(document.querySelectorAll('.service-card'));
filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;
  filters.querySelectorAll('button').forEach((filter) => {
    const active = filter === button;
    filter.classList.toggle('active', active);
    filter.setAttribute('aria-pressed', String(active));
  });
  let count = 0;
  cards.forEach((card) => {
    card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;
    if (!card.hidden) count += 1;
  });
  document.querySelector('#filter-status').textContent = `${count} services shown.`;
});

const service = document.querySelector('#service');
document.querySelectorAll('a[data-service]').forEach((link) => {
  link.addEventListener('click', () => { service.value = link.dataset.service; });
});

const form = document.querySelector('#brief-form');
const status = document.querySelector('#brief-status');
const submitButton = document.querySelector('#brief-submit');
const downloadButton = document.querySelector('#brief-download');
const privacyNotice = document.querySelector('#brief-privacy');
let pendingBrief = null;

function readBrief() {
  if (!form.reportValidity()) return null;
  const data = new FormData(form);
  const name = data.get('name').trim();
  const message = data.get('message').trim();
  if (!name || !message) {
    status.textContent = 'Please enter your name and a project description, not just spaces.';
    document.querySelector(!name ? '#name' : '#message').focus();
    return null;
  }
  return { name, email: data.get('email').trim(), service: data.get('service'), message };
}

function sheetsEndpoint() {
  if (document.querySelector('meta[name="google-sheets-enabled"]').content !== 'true') return '';
  return document.querySelector('meta[name="google-sheets-endpoint"]').content.trim();
}

const onlineSubmissionsEnabled = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(sheetsEndpoint());
submitButton.disabled = !onlineSubmissionsEnabled;
submitButton.hidden = !onlineSubmissionsEnabled;
privacyNotice.hidden = !onlineSubmissionsEnabled;
downloadButton.disabled = false;
status.textContent = onlineSubmissionsEnabled
  ? 'Send your brief to our Google Sheet, or download a copy just for yourself.'
  : 'Online submissions are unavailable. Download your brief or contact us on WhatsApp or LinkedIn.';

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (form.getAttribute('aria-busy') === 'true') return;
  const brief = readBrief();
  if (!brief) return;
  const endpoint = sheetsEndpoint();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)) {
    status.textContent = 'Google Sheets is not configured. Please download your brief or contact us on WhatsApp.';
    return;
  }

  const fingerprint = JSON.stringify(brief);
  if (!pendingBrief || pendingBrief.fingerprint !== fingerprint) {
    pendingBrief = { fingerprint, requestId: crypto.randomUUID() };
  }
  const payload = { ...brief, requestId: pendingBrief.requestId };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  form.setAttribute('aria-busy', 'true');
  submitButton.disabled = true;
  downloadButton.disabled = true;
  submitButton.textContent = 'Sending your brief...';
  status.textContent = 'Saving your inquiry. Please keep this page open.';

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Submission returned HTTP ${response.status}.`);
    const result = await response.json();
    if (result.ok !== true || result.requestId !== payload.requestId) {
      throw new Error('The sheet did not confirm this inquiry.');
    }
    status.textContent = 'Thank you! Your project brief has been saved. We can follow up using the contact details you provided.';
  } catch (error) {
    console.error('Project brief submission failed:', error);
    status.textContent = 'We could not confirm the save. Your details are still here. Retry without editing to avoid duplicate entries, or contact us on WhatsApp. A save may have completed before the connection failed.';
  } finally {
    clearTimeout(timeout);
    form.removeAttribute('aria-busy');
    submitButton.disabled = false;
    downloadButton.disabled = false;
    submitButton.innerHTML = 'Send project brief <span aria-hidden="true">&#8594;</span>';
  }
});

downloadButton.addEventListener('click', () => {
  const brief = readBrief();
  if (!brief) return;
  const text = [
    'PROJECT BRIEF', 'Caventra Technologies', '',
    `Name: ${brief.name}`, `Email: ${brief.email || 'Not provided'}`,
    `Service: ${brief.service || 'Exploring my options'}`,
    '', 'Idea or challenge:', brief.message, '',
    'This download only creates a local copy. It does not submit an inquiry.',
  ].join('\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'project-brief.txt';
  document.body.appendChild(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Your local copy is ready. This download did not submit an inquiry.';
});
document.querySelector('#year').textContent = new Date().getFullYear();

const consultationOffer = document.querySelector('.consultation-offer');
function updateConsultationOffer() {
  consultationOffer.hidden = Date.now() >= Date.parse(consultationOffer.dataset.offerEnd);
}
updateConsultationOffer();
window.addEventListener('pageshow', updateConsultationOffer);
setInterval(updateConsultationOffer, 60000);

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const marquee = document.querySelector('.marquee');
const marqueeTags = marquee.querySelector('.marquee-tags');
const marqueeCopy = marqueeTags.cloneNode(true);
marqueeCopy.classList.add('marquee-copy');
marqueeCopy.setAttribute('aria-hidden', 'true');
marqueeCopy.removeAttribute('aria-label');
marquee.querySelector('.marquee-track').appendChild(marqueeCopy);
marquee.classList.add('marquee-ready');
const motionToggle = document.querySelector('.motion-toggle');
let motionPaused = false;

function updateMotion() {
  const paused = motionPaused || motionPreference.matches;
  document.documentElement.classList.toggle('motion-paused', paused);
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.disabled = motionPreference.matches;
  motionToggle.textContent = motionPreference.matches
    ? 'Reduced motion enabled'
    : motionPaused ? 'Resume animations' : 'Pause animations';
}

motionToggle.hidden = false;
motionToggle.addEventListener('click', () => {
  motionPaused = !motionPaused;
  updateMotion();
});
motionPreference.addEventListener('change', updateMotion);
updateMotion();

// Animate on entry without hiding content when JavaScript or observation is unavailable.
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      if (!motionPaused && !motionPreference.matches) entry.target.classList.add('reveal-in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(
    '.section-heading, .service-card, .service-cta, .freelance-card, .steps article, .why-grid > div, .profile-intro, .profile-panel, .faq-grid > div, .contact-grid > div, .brief-form'
  ).forEach((element) => revealObserver.observe(element));
}
