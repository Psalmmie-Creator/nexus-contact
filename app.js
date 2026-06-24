// ============================================================
// APP STATE
// ============================================================
let contacts = loadContacts();
let currentSort = 'first';
let searchQuery = '';
let editingId = null;       // contact being edited (null = new)
let navHistory = ['home'];  // for back navigation from add/details

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// ============================================================
// NAVIGATION
// ============================================================
function goTo(screenName, opts = {}) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  const target = $(`#screen-${screenName}`);
  if (!target) return;
  target.classList.add('active');
  target.scrollTop = 0;

  $$('.nav-tab').forEach(t => t.classList.remove('active'));
  const tab = $(`.nav-tab[data-nav="${screenName}"]`);
  if (tab && ['home', 'contacts', 'favorites', 'settings'].includes(screenName)) {
    tab.classList.add('active');
  }
  if (screenName === 'add' || screenName === 'details') {
    // keep whichever main tab was last active as visually active
  }

  if (!opts.skipHistory) navHistory.push(screenName);

  if (screenName === 'home') renderHome();
  if (screenName === 'contacts') renderContactList();
  if (screenName === 'favorites') renderFavorites();
  if (screenName === 'details' && opts.contactId) renderDetails(opts.contactId);
  if (screenName === 'add') {
    if (opts.editId) {
      loadContactIntoForm(opts.editId);
    } else {
      resetForm();
    }
  }
}

function goBack() {
  navHistory.pop();
  const prev = navHistory[navHistory.length - 1] || 'home';
  goTo(prev, { skipHistory: true });
}

document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    const dest = navBtn.dataset.nav;
    if (dest === 'add' && editingId === null) resetForm();
    goTo(dest);
    if (navBtn.dataset.action === 'focus-search') {
      setTimeout(() => $('#searchInput')?.focus(), 350);
    }
  }
  const backBtn = e.target.closest('[data-nav-back]');
  if (backBtn) goBack();
});

// ============================================================
// TOAST
// ============================================================
let toastTimer;
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ============================================================
// HELPERS
// ============================================================
function fullName(c) {
  return [c.firstName, c.middleName, c.lastName].filter(Boolean).join(' ');
}
function displayName(c) {
  return [c.firstName, c.lastName].filter(Boolean).join(' ');
}
function avatarHTML(c, size = 'md') {
  const [c1, c2] = paletteForName(displayName(c) || 'X');
  const initials = initialsForName(c.firstName, c.lastName);
  if (c.photo) {
    return `<span class="avatar avatar--${size}" style="background:none; padding:0;"><img src="${c.photo}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;" alt=""></span>`;
  }
  return `<span class="avatar avatar--${size}" style="--av-c1:${c1};--av-c2:${c2};">${initials}</span>`;
}
function sortedContacts(list) {
  const arr = [...list];
  if (currentSort === 'first') arr.sort((a, b) => a.firstName.localeCompare(b.firstName));
  else if (currentSort === 'last') arr.sort((a, b) => a.lastName.localeCompare(b.lastName));
  else if (currentSort === 'recent') arr.sort((a, b) => b.createdAt - a.createdAt);
  return arr;
}
function filteredContacts() {
  if (!searchQuery.trim()) return contacts;
  const q = searchQuery.toLowerCase();
  return contacts.filter(c =>
    fullName(c).toLowerCase().includes(q) ||
    (c.phone || '').replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
    (c.email || '').toLowerCase().includes(q)
  );
}

// ============================================================
// RENDER: HOME
// ============================================================
function renderHome() {
  $('#statTotal').textContent = contacts.length;
  $('#statFav').textContent = contacts.filter(c => c.favorite).length;

  const recent = sortedContacts(contacts).slice();
  recent.sort((a, b) => b.createdAt - a.createdAt);
  const top5 = recent.slice(0, 5);
  $('#recentList').innerHTML = top5.map(c => contactCardHTML(c)).join('') ||
    `<p class="empty-state" style="padding:24px 0;">No contacts yet. Add your first one.</p>`;

  const favs = contacts.filter(c => c.favorite).slice(0, 8);
  $('#favChipRow').innerHTML = favs.map(c => `
    <button class="fav-chip" data-open="${c.id}">
      ${avatarHTML(c, 'md')}
      <span>${c.firstName}</span>
    </button>
  `).join('') || `<p style="color:var(--c-muted);font-size:13.5px;">Star a contact to see them here.</p>`;
}

function contactCardHTML(c) {
  return `
    <button class="contact-card" data-open="${c.id}">
      ${avatarHTML(c, 'md')}
      <span class="contact-card-info">
        <span class="contact-card-name">${displayName(c)}</span>
        <span class="contact-card-phone">${c.phone}</span>
      </span>
      <span class="star-btn ${c.favorite ? 'is-fav' : ''}" data-toggle-fav="${c.id}" aria-label="Toggle favorite">
        <svg viewBox="0 0 24 24" fill="${c.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><path d="M12 2.5l2.95 6.46 7.05.78-5.3 4.86 1.5 6.9L12 17.9l-6.2 3.6 1.5-6.9-5.3-4.86 7.05-.78L12 2.5z" stroke-linejoin="round"/></svg>
      </span>
    </button>
  `;
}

// ============================================================
// RENDER: CONTACT LIST (alphabetical grouping)
// ============================================================
function renderContactList() {
  const list = sortedContacts(filteredContacts());
  const container = $('#alphaList');
  const empty = $('#emptyState');

  if (!list.length) {
    container.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  if (currentSort === 'recent') {
    container.innerHTML = `<div class="alpha-group"><div class="contact-list">${list.map(contactCardHTML).join('')}</div></div>`;
    return;
  }

  const groups = {};
  list.forEach(c => {
    const key = (currentSort === 'last' ? c.lastName : c.firstName)[0]?.toUpperCase() || '#';
    (groups[key] = groups[key] || []).push(c);
  });
  const letters = Object.keys(groups).sort();
  container.innerHTML = letters.map(letter => `
    <div class="alpha-group">
      <div class="alpha-letter">${letter}</div>
      <div class="contact-list">${groups[letter].map(contactCardHTML).join('')}</div>
    </div>
  `).join('');
}

$('#searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderContactList();
});
$$('#sortPills .pill').forEach(p => {
  p.addEventListener('click', () => {
    $$('#sortPills .pill').forEach(x => x.classList.remove('active'));
    p.classList.add('active');
    currentSort = p.dataset.sort;
    renderContactList();
  });
});

// ============================================================
// RENDER: FAVORITES
// ============================================================
function renderFavorites() {
  const favs = sortedContacts(contacts.filter(c => c.favorite));
  $('#favGrid').innerHTML = favs.map(c => `
    <div class="fav-card" data-open="${c.id}">
      <button class="fav-remove" data-toggle-fav="${c.id}" aria-label="Remove from favorites">
        <svg viewBox="0 0 24 24" fill="none"><path d="M18 6 6 18M6 6l12 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
      ${avatarHTML(c, 'lg')}
      <span class="fav-card-name">${displayName(c)}</span>
      <span class="fav-card-phone">${c.phone}</span>
      <div class="fav-actions">
        <span class="fav-action-btn fav-action-btn--call" data-action-call="${c.id}" aria-label="Call">
          <svg viewBox="0 0 24 24" fill="none"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.4 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span class="fav-action-btn fav-action-btn--msg" data-action-sms="${c.id}" aria-label="Message">
          <svg viewBox="0 0 24 24" fill="none"><path d="M21 11.5a8.5 8.5 0 1 1-3.8-7.1L21 3l-1.2 3.6a8.4 8.4 0 0 1 1.2 4.9Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </div>
    </div>
  `).join('') || `<p class="empty-state" style="grid-column:1/-1;"><span class="empty-illustration">⭐</span>No favorites yet. Tap the star on any contact.</p>`;
}

// ============================================================
// DELEGATED CLICKS: card open / toggle favorite / call / sms
// ============================================================
document.addEventListener('click', (e) => {
  const fav = e.target.closest('[data-toggle-fav]');
  if (fav) {
    e.stopPropagation();
    const id = fav.dataset.toggleFav;
    const c = contacts.find(x => x.id === id);
    if (c) {
      c.favorite = !c.favorite;
      saveContacts(contacts);
      showToast(c.favorite ? `${c.firstName} added to favorites` : `${c.firstName} removed from favorites`);
      refreshCurrentScreen();
    }
    return;
  }
  const callBtn = e.target.closest('[data-action-call]');
  if (callBtn) {
    e.stopPropagation();
    const c = contacts.find(x => x.id === callBtn.dataset.actionCall);
    showToast(`Calling ${c.firstName}…`);
    return;
  }
  const smsBtn = e.target.closest('[data-action-sms]');
  if (smsBtn) {
    e.stopPropagation();
    const c = contacts.find(x => x.id === smsBtn.dataset.actionSms);
    showToast(`Opening message to ${c.firstName}…`);
    return;
  }
  const openBtn = e.target.closest('[data-open]');
  if (openBtn) {
    goTo('details', { contactId: openBtn.dataset.open });
    return;
  }
  if (e.target.closest('[data-action="import"]')) {
    showToast('Import contacts — coming soon');
  }
});

function refreshCurrentScreen() {
  const active = $('.screen.active');
  const name = active?.dataset.screen;
  if (name === 'home') renderHome();
  if (name === 'contacts') renderContactList();
  if (name === 'favorites') renderFavorites();
  if (name === 'details' && currentDetailsId) renderDetails(currentDetailsId);
}

// ============================================================
// RENDER: CONTACT DETAILS
// ============================================================
let currentDetailsId = null;
function renderDetails(id) {
  const c = contacts.find(x => x.id === id);
  if (!c) return goBack();
  currentDetailsId = id;

  const infoRows = [
    { icon: phoneIcon(), label: 'Phone number', value: c.phone },
    c.altPhone && { icon: phoneIcon(), label: 'Alternative phone', value: c.altPhone },
    c.email && { icon: mailIcon(), label: 'Email address', value: c.email },
    c.address && { icon: pinIcon(), label: 'Home address', value: c.address },
    c.city && { icon: pinIcon(), label: 'City', value: c.city },
    c.state && { icon: pinIcon(), label: 'State', value: c.state },
    c.country && { icon: pinIcon(), label: 'Country', value: c.country },
    c.gender && { icon: userIcon(), label: 'Gender', value: capitalize(c.gender) },
  ].filter(Boolean);

  $('#detailsBody').innerHTML = `
    <div class="details-hero">
      ${avatarHTML(c, 'xl')}
      <h2 class="details-name">${displayName(c)}</h2>
      ${c.favorite ? `<span class="details-fav"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.95 6.46 7.05.78-5.3 4.86 1.5 6.9L12 17.9l-6.2 3.6 1.5-6.9-5.3-4.86 7.05-.78L12 2.5z"/></svg> Favorite</span>` : ''}
    </div>
    <div class="action-ring">
      <button class="action-circle-btn" data-action-call="${c.id}">
        <span class="action-circle action-circle--call">${phoneIcon('#fff')}</span> Call
      </button>
      <button class="action-circle-btn" data-action-sms="${c.id}">
        <span class="action-circle action-circle--sms">${smsIcon()}</span> Message
      </button>
      <button class="action-circle-btn" data-action="email" data-id="${c.id}">
        <span class="action-circle action-circle--email">${mailIcon()}</span> Email
      </button>
      <button class="action-circle-btn" data-action="share" data-id="${c.id}">
        <span class="action-circle action-circle--share">${shareIcon()}</span> Share
      </button>
    </div>
    <div class="action-ring-2">
      <button class="action-circle-btn" data-edit="${c.id}" style="flex-direction:row; gap:10px; justify-content:center; background:var(--c-surface); border:1px solid var(--c-border); border-radius:14px; padding:12px;">
        ${editIcon()} Edit contact
      </button>
      <button class="action-circle-btn" data-delete="${c.id}" style="flex-direction:row; gap:10px; justify-content:center; background:var(--c-danger-soft); color:var(--c-danger); border-radius:14px; padding:12px;">
        ${trashIcon()} Delete
      </button>
    </div>
    <div class="details-info">
      ${infoRows.map(r => `
        <div class="info-row">
          <span class="info-icon">${r.icon}</span>
          <span class="info-text">
            <span class="info-label">${r.label}</span>
            <span class="info-value">${r.value}</span>
          </span>
        </div>
      `).join('')}
    </div>
  `;
  $('#detailsEditBtn').onclick = () => goTo('add', { editId: c.id });
}

document.addEventListener('click', (e) => {
  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) { goTo('add', { editId: editBtn.dataset.edit }); return; }

  const delBtn = e.target.closest('[data-delete]');
  if (delBtn) { openConfirmDelete(delBtn.dataset.delete); return; }

  const emailBtn = e.target.closest('[data-action="email"]');
  if (emailBtn) {
    const c = contacts.find(x => x.id === emailBtn.dataset.id);
    showToast(c.email ? `Composing email to ${c.firstName}…` : `${c.firstName} has no email on file`);
    return;
  }
  const shareBtn = e.target.closest('[data-action="share"]');
  if (shareBtn) {
    showToast('Share sheet opened');
    return;
  }
});

// Icons (inline, reused)
function phoneIcon(color = 'currentColor') { return `<svg viewBox="0 0 24 24" fill="none"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .3 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.4 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function mailIcon() { return `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="m4 7 8 6 8-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function pinIcon() { return `<svg viewBox="0 0 24 24" fill="none"><path d="M12 21s7-6.4 7-12a7 7 0 1 0-14 0c0 5.6 7 12 7 12Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="9" r="2.4" stroke="currentColor" stroke-width="1.6"/></svg>`; }
function userIcon() { return `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.2" stroke="currentColor" stroke-width="1.6"/><path d="M5 20c1.2-3.4 4-5 7-5s5.8 1.6 7 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`; }
function smsIcon() { return `<svg viewBox="0 0 24 24" fill="none"><path d="M21 11.5a8.5 8.5 0 1 1-3.8-7.1L21 3l-1.2 3.6a8.4 8.4 0 0 1 1.2 4.9Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function shareIcon() { return `<svg viewBox="0 0 24 24" fill="none"><circle cx="18" cy="5" r="2.6" stroke="currentColor" stroke-width="1.6"/><circle cx="6" cy="12" r="2.6" stroke="currentColor" stroke-width="1.6"/><circle cx="18" cy="19" r="2.6" stroke="currentColor" stroke-width="1.6"/><path d="m8.3 10.7 7.4-4.2M8.3 13.3l7.4 4.2" stroke="currentColor" stroke-width="1.6"/></svg>`; }
function editIcon() { return `<svg viewBox="0 0 24 24" fill="none" style="width:18px;height:18px;"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function trashIcon() { return `<svg viewBox="0 0 24 24" fill="none" style="width:18px;height:18px;"><path d="M9 21V11M15 21V11M3 7h18M5 7l1 14h12l1-14M9 7V4h6v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

// ============================================================
// CONFIRM DELETE MODAL
// ============================================================
let pendingDeleteId = null;
function openConfirmDelete(id) {
  pendingDeleteId = id;
  const c = contacts.find(x => x.id === id);
  $('#confirmBody').textContent = `${displayName(c)} will be permanently removed from your contacts. This can't be undone.`;
  const overlay = $('#confirmOverlay');
  overlay.hidden = false;
  requestAnimationFrame(() => overlay.classList.add('show'));
}
function closeConfirmDelete() {
  const overlay = $('#confirmOverlay');
  overlay.classList.remove('show');
  setTimeout(() => { overlay.hidden = true; }, 260);
}
$('#confirmCancel').addEventListener('click', closeConfirmDelete);
$('#confirmOverlay').addEventListener('click', (e) => { if (e.target.id === 'confirmOverlay') closeConfirmDelete(); });
$('#confirmOk').addEventListener('click', () => {
  const c = contacts.find(x => x.id === pendingDeleteId);
  contacts = contacts.filter(x => x.id !== pendingDeleteId);
  saveContacts(contacts);
  closeConfirmDelete();
  showToast(`${c.firstName} deleted`);
  goTo('contacts', { skipHistory: true });
  navHistory = ['home', 'contacts'];
});

// ============================================================
// FORM — ADD / EDIT CONTACT
// ============================================================
const form = $('#contactForm');
const favSwitch = $('#favSwitch');
let formPhotoData = null;

function resetForm() {
  editingId = null;
  $('#formTitle').textContent = 'New contact';
  form.reset();
  formPhotoData = null;
  $('#avatarPreview').innerHTML = `<svg viewBox="0 0 24 24" fill="none"><path d="M20 21a8 8 0 1 0-16 0M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  $('#avatarPreview').classList.remove('has-image');
  favSwitch.setAttribute('aria-checked', 'false');
  $$('.field').forEach(f => f.classList.remove('is-error', 'is-success', 'has-value'));
  $$('.field-msg').forEach(m => m.textContent = '');
}

function loadContactIntoForm(id) {
  const c = contacts.find(x => x.id === id);
  if (!c) return resetForm();
  editingId = id;
  $('#formTitle').textContent = 'Edit contact';
  $('#firstName').value = c.firstName || '';
  $('#middleName').value = c.middleName || '';
  $('#lastName').value = c.lastName || '';
  $('#gender').value = c.gender || '';
  $('#phone').value = c.phone || '';
  $('#altPhone').value = c.altPhone || '';
  $('#email').value = c.email || '';
  $('#address').value = c.address || '';
  $('#city').value = c.city || '';
  $('#state').value = c.state || '';
  $('#country').value = c.country || '';
  favSwitch.setAttribute('aria-checked', c.favorite ? 'true' : 'false');
  formPhotoData = c.photo || null;
  if (c.photo) {
    $('#avatarPreview').innerHTML = `<img src="${c.photo}" alt="">`;
    $('#avatarPreview').classList.add('has-image');
  } else {
    $('#avatarPreview').innerHTML = `<svg viewBox="0 0 24 24" fill="none"><path d="M20 21a8 8 0 1 0-16 0M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    $('#avatarPreview').classList.remove('has-image');
  }
  if (c.gender) $('#gender').closest('.field').classList.add('has-value');
  $$('.field').forEach(f => f.classList.remove('is-error', 'is-success'));
  $$('.field-msg').forEach(m => m.textContent = '');
}

$('#gender').addEventListener('change', (e) => {
  e.target.closest('.field').classList.toggle('has-value', !!e.target.value);
});

favSwitch.addEventListener('click', () => {
  const checked = favSwitch.getAttribute('aria-checked') === 'true';
  favSwitch.setAttribute('aria-checked', String(!checked));
});

$('#uploadPhotoBtn').addEventListener('click', () => {
  // Simulated upload — assigns a generated color avatar preview state
  formPhotoData = null;
  showToast('Photo picker would open here');
});

// Validation
function validateField(fieldEl, value, { required = false, pattern = null, message = '' } = {}) {
  const msgEl = fieldEl.querySelector('.field-msg');
  fieldEl.classList.remove('is-error', 'is-success');
  if (required && !value.trim()) {
    fieldEl.classList.add('is-error');
    msgEl.textContent = 'This field is required';
    return false;
  }
  if (value.trim() && pattern && !pattern.test(value.trim())) {
    fieldEl.classList.add('is-error');
    msgEl.textContent = message;
    return false;
  }
  if (value.trim()) {
    fieldEl.classList.add('is-success');
  }
  msgEl.textContent = '';
  return true;
}

const PHONE_RE = /^[+]?[\d\s().-]{7,}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

['firstName', 'lastName', 'phone', 'email'].forEach(id => {
  $('#' + id).addEventListener('blur', () => runFieldValidation(id));
});

function runFieldValidation(id) {
  const el = $('#' + id);
  const field = el.closest('.field');
  const v = el.value;
  if (id === 'firstName' || id === 'lastName') return validateField(field, v, { required: true });
  if (id === 'phone') return validateField(field, v, { required: true, pattern: PHONE_RE, message: 'Enter a valid phone number' });
  if (id === 'email') return validateField(field, v, { required: false, pattern: v ? EMAIL_RE : null, message: 'Enter a valid email address' });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const okFirst = runFieldValidation('firstName');
  const okLast = runFieldValidation('lastName');
  const okPhone = runFieldValidation('phone');
  const okEmail = runFieldValidation('email');

  if (!(okFirst && okLast && okPhone && okEmail)) {
    showToast('Please fix the highlighted fields');
    const firstError = $('.field.is-error');
    firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const data = {
    firstName: $('#firstName').value.trim(),
    middleName: $('#middleName').value.trim(),
    lastName: $('#lastName').value.trim(),
    gender: $('#gender').value,
    phone: $('#phone').value.trim(),
    altPhone: $('#altPhone').value.trim(),
    email: $('#email').value.trim(),
    address: $('#address').value.trim(),
    city: $('#city').value.trim(),
    state: $('#state').value.trim(),
    country: $('#country').value.trim(),
    favorite: favSwitch.getAttribute('aria-checked') === 'true',
    photo: formPhotoData,
  };

  if (editingId) {
    const idx = contacts.findIndex(c => c.id === editingId);
    contacts[idx] = { ...contacts[idx], ...data };
    saveContacts(contacts);
    showToast('Contact updated');
    goTo('details', { contactId: editingId, skipHistory: true });
    navHistory = ['home', 'contacts', 'details'];
  } else {
    const newContact = { id: 'c_' + Date.now(), createdAt: Date.now(), ...data };
    contacts.unshift(newContact);
    saveContacts(contacts);
    showToast('Contact saved');
    goTo('contacts', { skipHistory: true });
    navHistory = ['home', 'contacts'];
  }
});

// ============================================================
// DARK MODE
// ============================================================
$('#darkModeSwitch').addEventListener('click', () => {
  const sw = $('#darkModeSwitch');
  const checked = sw.getAttribute('aria-checked') === 'true';
  sw.setAttribute('aria-checked', String(!checked));
  document.documentElement.setAttribute('data-theme', !checked ? 'dark' : 'light');
  showToast(!checked ? 'Dark mode on' : 'Dark mode off');
});

// ============================================================
// INIT
// ============================================================
renderHome();