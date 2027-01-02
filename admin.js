/* ============================================================
   G S SAREES — ADMIN PANEL JAVASCRIPT
   Handles: Firebase Auth, Firestore CRUD, Storage uploads
   ============================================================ */

'use strict';

// ——— Firebase instances ———
let auth, db, storage;
let firebaseReady = false;

// ——— App State ———
let currentEditId    = null;
let localImagePath   = null;   // stores 'images/filename.jpg'
let confirmCallback  = null;
window._adminSareesList = [];

// ——— DOM refs ———
const loginScreen   = document.getElementById('login-screen');
const dashboard     = document.getElementById('dashboard');
const loginForm     = document.getElementById('loginForm');
const loginBtn      = document.getElementById('loginBtn');
const loginError    = document.getElementById('loginError');
const logoutBtn     = document.getElementById('logoutBtn');
const setupBanner   = document.getElementById('setupBanner');
const sareesGrid    = document.getElementById('sareesGrid');
const testimonialsList = document.getElementById('testimonialsList');

// ============================================================
//  INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initFirebase();
  setupNavigation();
  setupGithubUploadConfig();
  setupImageEditorModal();
  setupSareeModal();
  setupTestimonialModal();
  setupContactForm();
  setupConfirmDialog();
});

function initFirebase() {
  if (typeof FIREBASE_CONFIGURED === 'undefined' || !FIREBASE_CONFIGURED) {
    setupBanner.style.display = 'flex';
    // Still show the dashboard in demo mode (data won't persist)
    showDemoMode();
    return;
  }

  try {
    firebase.initializeApp(firebaseConfig);
    auth    = firebase.auth();
    db      = firebase.firestore();
    storage = firebase.storage();
    firebaseReady = true;

    // Auth state listener
    auth.onAuthStateChanged(user => {
      if (user) {
        showDashboard(user);
      } else {
        showLogin();
      }
    });
  } catch (err) {
    console.error('Firebase init error:', err);
    showToast('Firebase configuration error. Check firebase-config.js', 'error');
    showDemoMode();
  }
}

// ============================================================
//  DEMO MODE (Firebase not configured yet)
// ============================================================
function showDemoMode() {
  loginScreen.style.display = 'none';
  dashboard.style.display = 'flex';
  dashboard.classList.add('active');
  document.getElementById('admin-email-display').textContent = 'Demo Mode';
  document.getElementById('topbar-email').textContent = 'Demo Mode';

  // Load demo data
  renderSareesDemoMode();
  renderTestimonialsDemoMode();
  loadContactSettingsDemo();

  // Login still works visually in demo
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    showToast('Firebase not configured. Set up Firebase first.', 'error');
  });
}

// ============================================================
//  AUTH
// ============================================================
function showLogin() {
  loginScreen.style.display = 'flex';
  dashboard.style.display = 'none';
  dashboard.classList.remove('active');
}

function showDashboard(user) {
  loginScreen.style.display = 'none';
  dashboard.style.display = 'flex';
  dashboard.classList.add('active');
  document.getElementById('admin-email-display').textContent = user.email;
  document.getElementById('topbar-email').textContent = user.email;
  loadAllData();
}

loginForm && loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!firebaseReady) { showToast('Firebase not configured yet!', 'error'); return; }

  const email    = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  loginError.classList.remove('show');
  loginBtn.disabled = true;
  document.getElementById('loginBtnText').textContent = 'Signing in…';

  try {
    await auth.signInWithEmailAndPassword(email, password);
    // onAuthStateChanged will call showDashboard
  } catch (err) {
    loginError.classList.add('show');
    loginBtn.disabled = false;
    document.getElementById('loginBtnText').textContent = 'Sign In';
  }
});

logoutBtn && logoutBtn.addEventListener('click', async () => {
  if (firebaseReady) await auth.signOut();
  else showLogin();
});

// ============================================================
//  NAVIGATION
// ============================================================
function setupNavigation() {
  const navLinks  = document.querySelectorAll('.sidebar-link[data-tab]');
  const panels    = document.querySelectorAll('.tab-panel');
  const topTitle  = document.getElementById('topbarTitle');
  const titleMap  = { sarees: 'Sarees Collection', testimonials: 'Customer Testimonials', contact: 'Contact Settings' };

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const tab = link.dataset.tab;
      navLinks.forEach(l => l.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      link.classList.add('active');
      document.getElementById('panel-' + tab).classList.add('active');
      if (topTitle) topTitle.textContent = titleMap[tab] || tab;
    });
  });
}

// ============================================================
//  LOAD ALL DATA
// ============================================================
function loadAllData() {
  loadSarees();
  loadTestimonials();
  loadContactSettings();
}

// ============================================================
//  SAREES — ORDERING & FIRESTORE
// ============================================================
function getTimestampMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  return Number(ts) || 0;
}

function sortSareesByOrder(a, b) {
  const aHas = a.sortOrder !== undefined && a.sortOrder !== null && a.sortOrder !== '' && !isNaN(Number(a.sortOrder));
  const bHas = b.sortOrder !== undefined && b.sortOrder !== null && b.sortOrder !== '' && !isNaN(Number(b.sortOrder));
  const aOrd = aHas ? Number(a.sortOrder) : Number.MAX_SAFE_INTEGER;
  const bOrd = bHas ? Number(b.sortOrder) : Number.MAX_SAFE_INTEGER;
  if (aOrd !== bOrd) return aOrd - bOrd;
  const diff = getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
  if (diff !== 0) return diff;
  return (a.name || '').localeCompare(b.name || '');
}

function loadSarees() {
  if (!firebaseReady) { renderSareesDemoMode(); return; }

  sareesGrid.innerHTML = '<div class="loading-state"><div class="spinner"></div> Loading sarees…</div>';

  db.collection('sarees').onSnapshot(snapshot => {
    if (snapshot.empty) {
      window._adminSareesList = [];
      renderEmptySarees();
      return;
    }
    const sarees = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort(sortSareesByOrder);
    window._adminSareesList = sarees;
    renderSarees(sarees);
  }, err => {
    console.error(err);
    sareesGrid.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Could not load sarees</h3><p>' + err.message + '</p></div>';
  });
}

function renderSarees(sarees) {
  window._adminSareesList = sarees;
  if (!sarees.length) { renderEmptySarees(); return; }
  const total = sarees.length;
  sareesGrid.innerHTML = sarees.map((s, idx) => sareeCard(s, idx, total)).join('');
  attachSareeActions();
}

function renderEmptySarees() {
  sareesGrid.innerHTML = `
    <div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">🧣</div>
      <h3>No sarees yet</h3>
      <p>Click "Add Saree" to add your first saree to the gallery.</p>
    </div>`;
}

function sareeCard(s, idx = 0, total = 1) {
  const safeImgUrl = normalizeGithubMediaUrl(s.imageUrl);
  const imgContent = safeImgUrl
    ? `<img src="${safeImgUrl}" alt="${s.name}" loading="lazy" />`
    : `<div class="no-img">🧣</div>`;

  let priceHtml = '';
  if (s.price !== undefined && s.price !== null && s.price !== '') {
    const pCurrent = `₹${Number(s.price).toLocaleString('en-IN')}`;
    if (s.originalPrice && Number(s.originalPrice) > Number(s.price)) {
      const pOld = `₹${Number(s.originalPrice).toLocaleString('en-IN')}`;
      priceHtml = `<div class="admin-saree-price"><span class="admin-price-current">${pCurrent}</span> <span class="admin-price-old">${pOld}</span></div>`;
    } else {
      priceHtml = `<div class="admin-saree-price"><span class="admin-price-current">${pCurrent}</span></div>`;
    }
  } else {
    priceHtml = `<div class="admin-saree-price"><span class="admin-price-unset">Price not set</span></div>`;
  }

  return `
    <div class="admin-saree-card" data-id="${s.id}">
      <div class="admin-saree-img">
        <span class="order-pos-badge" title="Display position">#${idx + 1}</span>
        ${imgContent}
      </div>
      <div class="admin-saree-body">
        <div class="admin-saree-name" title="${s.name}">${s.name}</div>
        <div class="admin-saree-tag">${s.tag || ''}</div>
        ${priceHtml}
        <div class="admin-saree-collection">${s.collection || 'Uncategorized'}</div>
        <div class="admin-card-actions">
          <button class="btn-edit saree-edit-btn" data-id="${s.id}">✏️ Edit</button>
          <button class="btn-feature saree-feature-btn ${s.isFeatured ? 'featured' : ''}" data-id="${s.id}">
            ${s.isFeatured ? '⭐ Featured' : '☆ Feature'}
          </button>
          <button class="btn-danger saree-delete-btn" data-id="${s.id}" data-name="${s.name}">🗑️</button>
        </div>
        <div class="admin-order-actions">
          <span class="order-row-label">Order: ${s.sortOrder ?? (idx + 1)}</span>
          <button type="button" class="btn-order saree-move-top" data-id="${s.id}" ${idx === 0 ? 'disabled' : ''} title="Move to #1">Top</button>
          <button type="button" class="btn-order saree-move-up" data-id="${s.id}" ${idx === 0 ? 'disabled' : ''} title="Move Up">↑</button>
          <button type="button" class="btn-order saree-move-down" data-id="${s.id}" ${idx >= total - 1 ? 'disabled' : ''} title="Move Down">↓</button>
        </div>
      </div>
    </div>`;
}

function attachSareeActions() {
  document.querySelectorAll('.saree-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => openEditSaree(btn.dataset.id));
  });
  document.querySelectorAll('.saree-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => confirmDeleteSaree(btn.dataset.id, btn.dataset.name));
  });
  document.querySelectorAll('.saree-feature-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleFeatureSaree(btn.dataset.id, btn));
  });
  document.querySelectorAll('.saree-move-up').forEach(btn => {
    btn.addEventListener('click', () => moveSareeOrder(btn.dataset.id, -1));
  });
  document.querySelectorAll('.saree-move-down').forEach(btn => {
    btn.addEventListener('click', () => moveSareeOrder(btn.dataset.id, 1));
  });
  document.querySelectorAll('.saree-move-top').forEach(btn => {
    btn.addEventListener('click', () => moveSareeOrder(btn.dataset.id, 'top'));
  });
}

async function moveSareeOrder(id, mode) {
  const list = [...(window._adminSareesList || [])];
  const idx = list.findIndex(s => s.id === id);
  if (idx === -1) return;

  let targetIdx = idx;
  if (mode === 'top') targetIdx = 0;
  else targetIdx = idx + Number(mode);

  if (targetIdx < 0 || targetIdx >= list.length || targetIdx === idx) return;

  const [moved] = list.splice(idx, 1);
  list.splice(targetIdx, 0, moved);

  const updated = list.map((item, i) => ({ ...item, sortOrder: i + 1 }));

  if (!firebaseReady) {
    renderSarees(updated);
    showToast(`Moved "${moved.name}" to position #${targetIdx + 1} (Demo Mode)`, 'success');
    return;
  }

  try {
    const batch = db.batch();
    updated.forEach((item, i) => {
      const ref = db.collection('sarees').doc(item.id);
      batch.update(ref, { sortOrder: i + 1 });
    });
    await batch.commit();
    showToast(`Moved "${moved.name}" to position #${targetIdx + 1}!`, 'success');
  } catch (err) {
    console.error('Reorder failed:', err);
    showToast('Error updating order: ' + err.message, 'error');
  }
}

async function saveSaree() {
  const name          = document.getElementById('saree-name').value.trim();
  const desc          = document.getElementById('saree-desc').value.trim();
  const collection    = document.getElementById('saree-collection').value;
  const tag           = document.getElementById('saree-tag').value.trim();
  const orderVal      = document.getElementById('saree-order')?.value.trim() || '';
  const featured      = document.getElementById('saree-featured').checked;
  const priceVal      = document.getElementById('saree-price').value.trim();
  const origPriceVal  = document.getElementById('saree-original-price').value.trim();

  if (!name)       { showToast('Please enter a saree name', 'error'); return; }
  if (!collection) { showToast('Please select a collection', 'error'); return; }

  const price         = priceVal !== '' ? Number(priceVal) : null;
  const originalPrice = origPriceVal !== '' ? Number(origPriceVal) : null;
  const sortOrder     = orderVal !== '' ? Number(orderVal) : null;

  const saveBtn = document.getElementById('sareeModalSave');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    const filename1 = document.getElementById('sareeImageFilename').value.trim();
    const filename2 = document.getElementById('sareeImageFilename2')?.value.trim() || '';
    const filename3 = document.getElementById('sareeImageFilename3')?.value.trim() || '';

    // Build image paths strictly from current boxes (so clearing an angle removes it)
    const imageUrl = resolveAdminImagePath(filename1);
    const img2     = resolveAdminImagePath(filename2);
    const img3     = resolveAdminImagePath(filename3);

    const images = [];
    if (imageUrl) images.push({ src: imageUrl, label: 'Full Drape View', tag: 'DRAPE' });
    if (img2)     images.push({ src: img2, label: 'Grand Pallu & Zari', tag: 'PALLU' });
    if (img3)     images.push({ src: img3, label: 'Border & Weave Texture', tag: 'WEAVE' });

    const data = {
      name, description: desc, collection, tag, isFeatured: featured,
      sortOrder: sortOrder,
      price: price,
      originalPrice: originalPrice,
      imageUrl: imageUrl || img2 || img3 || null,
      images: images.length ? images : null,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (currentEditId) {
      await db.collection('sarees').doc(currentEditId).update(data);
      showToast('Saree updated successfully!', 'success');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('sarees').add(data);
      showToast('Saree added to your collection!', 'success');
    }

    closeSareeModal();
  } catch (err) {
    console.error(err);
    showToast('Error saving saree: ' + err.message, 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = '💾 Save Saree';
  }
}

async function openEditSaree(id) {
  if (!firebaseReady) { showToast('Firebase not configured', 'error'); return; }
  const doc = await db.collection('sarees').doc(id).get();
  if (!doc.exists) return;

  const s = doc.data();
  currentEditId  = id;
  localImagePath = null;

  document.getElementById('sareeModalTitle').textContent  = 'Edit Saree';
  document.getElementById('saree-name').value             = s.name || '';
  document.getElementById('saree-desc').value             = s.description || '';
  updateAdminDescPreview();
  document.getElementById('saree-collection').value       = s.collection || '';
  document.getElementById('saree-tag').value              = s.tag || '';
  const orderEl = document.getElementById('saree-order');
  if (orderEl) orderEl.value = (s.sortOrder !== undefined && s.sortOrder !== null) ? s.sortOrder : '';
  document.getElementById('saree-featured').checked       = s.isFeatured || false;
  document.getElementById('saree-price').value          = (s.price !== undefined && s.price !== null) ? s.price : '';
  document.getElementById('saree-original-price').value = (s.originalPrice !== undefined && s.originalPrice !== null) ? s.originalPrice : '';

  // Extract filenames or external URLs from stored images array or imageUrl
  let file1 = formatImageInputValue(s.imageUrl);
  let file2 = '';
  let file3 = '';

  if (Array.isArray(s.images) && s.images.length) {
    if (s.images[0]?.src) file1 = formatImageInputValue(s.images[0].src);
    if (s.images[1]?.src) file2 = formatImageInputValue(s.images[1].src);
    if (s.images[2]?.src) file3 = formatImageInputValue(s.images[2].src);
  }

  document.getElementById('sareeImageFilename').value  = file1;
  const input2 = document.getElementById('sareeImageFilename2');
  if (input2) input2.value = file2;
  const input3 = document.getElementById('sareeImageFilename3');
  if (input3) input3.value = file3;

  updateAnglePreview('sareeImageFilename', 'imgPreview', 'imgPreviewHint');
  updateAnglePreview('sareeImageFilename2', 'imgPreview2', 'imgPreviewHint2');
  updateAnglePreview('sareeImageFilename3', 'imgPreview3', 'imgPreviewHint3');
  ['uploadStatus1', 'uploadStatus2', 'uploadStatus3'].forEach(uid => {
    const el = document.getElementById(uid);
    if (el) { el.textContent = ''; el.classList.remove('error'); }
  });

  openModal('sareeModal');
}

function normalizeGithubMediaUrl(val) {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  // Convert pasted GitHub web page URLs (/blob/... or /raw/...) into direct raw image URLs
  const ghPageMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/([^/]+)\/([^?#]+)(?:[?#].*)?$/i);
  if (ghPageMatch) {
    return `https://raw.githubusercontent.com/${ghPageMatch[1]}/${ghPageMatch[2]}/${ghPageMatch[3]}/${ghPageMatch[4]}`;
  }
  // Convert jsDelivr @branch URLs (which can suffer up to 12h @main tree cache lag) to instant raw.githubusercontent.com
  const jsdMatch = trimmed.match(/^https?:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/([^?#]+)(?:[?#].*)?$/i);
  if (jsdMatch) {
    return `https://raw.githubusercontent.com/${jsdMatch[1]}/${jsdMatch[2]}/${jsdMatch[3]}/${jsdMatch[4]}`;
  }
  return trimmed;
}

function resolveAdminImagePath(val) {
  const normalized = normalizeGithubMediaUrl(val);
  if (!normalized) return null;
  if (/^https?:\/\//i.test(normalized) || normalized.startsWith('data:') || normalized.startsWith('/') || normalized.startsWith('images/')) {
    return normalized;
  }
  return 'images/' + normalized;
}

function formatImageInputValue(src) {
  if (!src) return '';
  const normalized = normalizeGithubMediaUrl(src);
  return normalized.startsWith('images/') ? normalized.replace(/^images\//, '') : normalized;
}

function updateAnglePreview(inputId, previewId, hintId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const hint = document.getElementById(hintId);
  if (!input || !preview || !hint) return;

  const rawVal = input.value.trim();
  const normalized = normalizeGithubMediaUrl(rawVal);
  if (normalized && normalized !== rawVal) {
    input.value = normalized;
  }
  const filename = input.value.trim();
  const prefixEl = input.parentElement?.querySelector('.filename-prefix');
  if (prefixEl) {
    prefixEl.textContent = /^https?:\/\//i.test(filename) ? 'URL' : 'images/';
  }
  input.title = filename;

  const src = resolveAdminImagePath(filename);
  if (src) {
    preview.src = src;
    preview.style.display = 'block';
    hint.style.display = 'none';
    preview.onerror = () => { preview.style.display = 'none'; hint.style.display = 'block'; };
    preview.onload = () => { hint.style.display = 'none'; };
  } else {
    preview.style.display = 'none';
    hint.style.display = 'none';
  }
}

window.applyQuickFilename = function(filename) {
  const f1 = document.getElementById('sareeImageFilename');
  const f2 = document.getElementById('sareeImageFilename2');
  const f3 = document.getElementById('sareeImageFilename3');

  if (f1 && !f1.value.trim()) {
    f1.value = filename;
    updateAnglePreview('sareeImageFilename', 'imgPreview', 'imgPreviewHint');
  } else if (f2 && !f2.value.trim()) {
    f2.value = filename;
    updateAnglePreview('sareeImageFilename2', 'imgPreview2', 'imgPreviewHint2');
  } else if (f3 && !f3.value.trim()) {
    f3.value = filename;
    updateAnglePreview('sareeImageFilename3', 'imgPreview3', 'imgPreviewHint3');
  } else if (f1) {
    f1.value = filename;
    updateAnglePreview('sareeImageFilename', 'imgPreview', 'imgPreviewHint');
  }
};

async function toggleFeatureSaree(id, btn) {
  if (!firebaseReady) { showToast('Firebase not configured', 'error'); return; }
  const isFeatured = btn.classList.contains('featured');
  try {
    await db.collection('sarees').doc(id).update({ isFeatured: !isFeatured });
    showToast(!isFeatured ? 'Added to Featured Collection!' : 'Removed from Featured', 'success');
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function confirmDeleteSaree(id, name) {
  showConfirm(
    `Delete "${name}"?`,
    'This saree will be permanently removed from your collection.',
    async () => {
      if (!firebaseReady) { showToast('Firebase not configured', 'error'); return; }
      try {
        await db.collection('sarees').doc(id).delete();
        showToast('Saree deleted.', 'success');
      } catch (err) {
        showToast('Error deleting: ' + err.message, 'error');
      }
    }
  );
}

function renderSareesDemoMode() {
  const demo = [
    { id: 'demo1', name: 'Gadwal Pattu — Crimson',  collection: 'gadwal',     tag: 'Bestseller',     isFeatured: true,  price: 18500, originalPrice: 24500, imageUrl: 'images/gadwal_saree.jpg' },
    { id: 'demo2', name: 'Kanchipuram Bridal',        collection: 'kanchi',     tag: 'Bridal Special', isFeatured: true,  price: 28500, originalPrice: 38000, imageUrl: 'images/featured_bridal.jpg' },
    { id: 'demo3', name: 'Narayanpet Cotton',          collection: 'narayanpet', tag: 'New Arrival',    isFeatured: false, price: 3450,  imageUrl: 'images/narayanpet_saree.jpg' },
  ];
  renderSarees(demo);
  // In demo mode, action buttons prompt user to configure Firebase
  document.querySelectorAll('.saree-edit-btn, .saree-delete-btn, .saree-feature-btn').forEach(btn => {
    btn.addEventListener('click', () => showToast('Configure Firebase to enable editing', 'info'));
  });
}

// ============================================================
//  SAREE MODAL — SETUP
// ============================================================
function setupSareeModal() {
  document.getElementById('addSareeBtn').addEventListener('click', () => {
    currentEditId  = null;
    localImagePath = null;
    document.getElementById('sareeModalTitle').textContent    = 'Add New Saree';
    document.getElementById('saree-name').value               = '';
    document.getElementById('saree-desc').value               = '';
    updateAdminDescPreview();
    document.getElementById('saree-collection').value         = '';
    document.getElementById('saree-tag').value                = '';
    const orderEl = document.getElementById('saree-order');
    if (orderEl) orderEl.value = '';
    document.getElementById('saree-featured').checked         = false;
    document.getElementById('saree-price').value              = '';
    document.getElementById('saree-original-price').value     = '';

    // Reset all 3 image inputs
    ['sareeImageFilename', 'sareeImageFilename2', 'sareeImageFilename3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.value = '';
        el.title = '';
        const prefixEl = el.parentElement?.querySelector('.filename-prefix');
        if (prefixEl) prefixEl.textContent = 'images/';
      }
    });
    ['imgPreview', 'imgPreview2', 'imgPreview3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    ['imgPreviewHint', 'imgPreviewHint2', 'imgPreviewHint3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    ['uploadStatus1', 'uploadStatus2', 'uploadStatus3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.textContent = ''; el.classList.remove('error'); }
    });

    openModal('sareeModal');
  });

  document.getElementById('sareeModalClose').addEventListener('click', closeSareeModal);
  document.getElementById('sareeModalCancel').addEventListener('click', closeSareeModal);
  document.getElementById('sareeModalSave').addEventListener('click', () => {
    if (!firebaseReady) { showToast('Configure Firebase first to save data', 'error'); return; }
    saveSaree();
  });

  // Setup live preview for all 3 angle inputs
  function setupAngleInput(inputId, previewId, hintId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        updateAnglePreview(inputId, previewId, hintId);
      }, 350);
    });
  }

  setupAngleInput('sareeImageFilename', 'imgPreview', 'imgPreviewHint');
  setupAngleInput('sareeImageFilename2', 'imgPreview2', 'imgPreviewHint2');
  setupAngleInput('sareeImageFilename3', 'imgPreview3', 'imgPreviewHint3');

  // Setup direct device-to-GitHub file uploaders for all 3 angles
  setupAngleUploader('sareeFileUpload1', 'sareeImageFilename', 'imgPreview', 'imgPreviewHint', 'uploadStatus1', 1);
  setupAngleUploader('sareeFileUpload2', 'sareeImageFilename2', 'imgPreview2', 'imgPreviewHint2', 'uploadStatus2', 2);
  setupAngleUploader('sareeFileUpload3', 'sareeImageFilename3', 'imgPreview3', 'imgPreviewHint3', 'uploadStatus3', 3);

  setupDescriptionMarkdownEditor();

  // Open images folder button
  const openFolderBtn = document.getElementById('openImagesFolder');
  if (openFolderBtn) {
    openFolderBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const path = window.location.href.replace('admin.html', 'images/');
      window.open(path, '_blank');
    });
  }
}

// ============================================================
//  SAREE DESCRIPTION MARKDOWN EDITOR & LIVE PREVIEW
// ============================================================
function escapeHtmlAdmin(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdownAdmin(escapedText) {
  return String(escapedText || '')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/==(.+?)==/g, '<mark class="md-highlight">$1</mark>')
    .replace(/`([^`\n]+?)`/g, '<code>$1</code>')
    .replace(/(^|[\s(>])\*([^\s*\n][^*\n]*?[^\s*\n]|[^\s*\n])\*(?=$|[\s).,!?:;<])/g, '$1<em>$2</em>')
    .replace(/(^|[\s(>])_([^\s_\n][^_\n]*?[^\s_\n]|[^\s_\n])_(?=$|[\s).,!?:;<])/g, '$1<em>$2</em>');
}

function renderAdminDescriptionMarkdown(raw) {
  const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let para = [];
  let listType = null;
  let listItems = [];

  const flushPara = () => {
    if (!para.length) return;
    out.push(`<p>${para.map(l => formatInlineMarkdownAdmin(escapeHtmlAdmin(l))).join('<br />')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!listItems.length) return;
    const tag = listType || 'ul';
    out.push(`<${tag}>${listItems.map(item => `<li>${formatInlineMarkdownAdmin(escapeHtmlAdmin(item))}</li>`).join('')}</${tag}>`);
    listType = null;
    listItems = [];
  };

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) { flushPara(); flushList(); return; }
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushPara(); flushList();
      out.push(`<p><strong>${formatInlineMarkdownAdmin(escapeHtmlAdmin(headingMatch[1]))}</strong></p>`);
      return;
    }
    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      if (listType && listType !== 'ul') flushList();
      listType = 'ul'; listItems.push(ulMatch[1]);
      return;
    }
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      flushPara();
      if (listType && listType !== 'ol') flushList();
      listType = 'ol'; listItems.push(olMatch[1]);
      return;
    }
    flushList();
    para.push(trimmed);
  });

  flushPara();
  flushList();
  return out.join('');
}

function updateAdminDescPreview() {
  const descEl = document.getElementById('saree-desc');
  const prevEl = document.getElementById('sareeDescPreview');
  if (!descEl || !prevEl) return;
  const val = descEl.value;
  if (!val.trim()) {
    prevEl.style.display = 'none';
    prevEl.innerHTML = '';
    return;
  }
  prevEl.style.display = 'block';
  prevEl.innerHTML = `<div class="md-live-preview-label">Preview on Website</div>${renderAdminDescriptionMarkdown(val)}`;
}

function applyMarkdownFormat(type) {
  const textarea = document.getElementById('saree-desc');
  if (!textarea) return;
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const selected = textarea.value.slice(start, end);

  const wrappers = {
    bold:      { pre: '**', post: '**', sample: 'bold text' },
    italic:    { pre: '*',  post: '*',  sample: 'italic text' },
    underline: { pre: '__', post: '__', sample: 'underlined text' },
    strike:    { pre: '~~', post: '~~', sample: 'struck text' },
    highlight: { pre: '==', post: '==', sample: 'key highlight' }
  };

  let inserted = '';
  let selStart = start;
  let selEnd = end;

  if (wrappers[type]) {
    const w = wrappers[type];
    const body = selected || w.sample;
    inserted = `${w.pre}${body}${w.post}`;
    selStart = start + w.pre.length;
    selEnd = selStart + body.length;
  } else if (type === 'bullet' || type === 'heading') {
    const prefix = type === 'bullet' ? '- ' : '### ';
    const needsNewline = start > 0 && textarea.value[start - 1] !== '\n' ? '\n' : '';
    if (selected) {
      const lines = selected.split('\n').map(l => (l.trim() ? `${prefix}${l.replace(/^(?:[-*•]|#{1,3})\s+/, '')}` : l)).join('\n');
      inserted = `${needsNewline}${lines}`;
      selStart = start + needsNewline.length;
      selEnd = start + inserted.length;
    } else {
      const sample = type === 'bullet' ? 'Pure silk & tested zari' : 'Key Weave Highlights';
      inserted = `${needsNewline}${prefix}${sample}`;
      selStart = start + needsNewline.length + prefix.length;
      selEnd = start + inserted.length;
    }
  } else {
    return;
  }

  textarea.value = textarea.value.slice(0, start) + inserted + textarea.value.slice(end);
  textarea.focus();
  textarea.setSelectionRange(selStart, selEnd);
  updateAdminDescPreview();
}

function setupDescriptionMarkdownEditor() {
  const textarea = document.getElementById('saree-desc');
  if (textarea) {
    textarea.addEventListener('input', updateAdminDescPreview);
  }
  document.querySelectorAll('.md-tool-btn').forEach(btn => {
    btn.addEventListener('click', () => applyMarkdownFormat(btn.dataset.md));
  });
}

// ============================================================
//  DIRECT GITHUB MEDIA REPO UPLOADER (SHARED ACROSS BRANCHES)
// ============================================================
const DEFAULT_MEDIA_REPO = 'PrashanthGaligi/gs-sarees-images';

function normalizeRepoSlug(raw) {
  return (raw || DEFAULT_MEDIA_REPO)
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

function sanitizeGithubToken(raw) {
  return (raw || '').trim().replace(/^Bearer\s+/i, '').trim();
}

function getGithubUploadConfig() {
  let storedRepo = localStorage.getItem('gs_gh_repo');
  // Migrate earlier website-repo default to the dedicated shared media repository
  if (storedRepo === 'PrashanthGaligi/gs-sarees') {
    storedRepo = DEFAULT_MEDIA_REPO;
    localStorage.setItem('gs_gh_repo', DEFAULT_MEDIA_REPO);
  }
  return {
    repo: normalizeRepoSlug(storedRepo || DEFAULT_MEDIA_REPO),
    branch: (localStorage.getItem('gs_gh_branch') || 'main').trim(),
    token: sanitizeGithubToken(localStorage.getItem('gs_gh_token') || '')
  };
}

function buildGithubMediaCdnUrl(cfg, filename) {
  const repo = normalizeRepoSlug(cfg?.repo);
  const branch = (cfg?.branch || 'main').trim() || 'main';
  return `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/images/${encodeURIComponent(filename)}`;
}

function updateGithubStatusBadge() {
  const dot = document.getElementById('ghStatusDot');
  const txt = document.getElementById('ghStatusText');
  const cfg = getGithubUploadConfig();
  if (!dot || !txt) return;
  if (cfg.token) {
    dot.classList.add('connected');
    txt.textContent = `Git Connected (${cfg.repo})`;
  } else {
    dot.classList.remove('connected');
    txt.textContent = 'Setup Git Upload';
  }
}

function setupGithubUploadConfig() {
  const cfgBox   = document.getElementById('githubUploadConfigBox');
  const toggleBtn = document.getElementById('toggleGithubCfgBtn');
  const closeBtn = document.getElementById('closeGithubCfgBtn');
  const saveBtn  = document.getElementById('saveGithubCfgBtn');
  const clearBtn = document.getElementById('clearGithubCfgBtn');
  const repoEl   = document.getElementById('ghRepoInput');
  const branchEl = document.getElementById('ghBranchInput');
  const tokenEl  = document.getElementById('ghTokenInput');

  const cfg = getGithubUploadConfig();
  if (repoEl) repoEl.value = cfg.repo;
  if (branchEl) branchEl.value = cfg.branch;
  if (tokenEl) tokenEl.value = cfg.token;
  updateGithubStatusBadge();

  toggleBtn?.addEventListener('click', () => {
    if (!cfgBox) return;
    cfgBox.style.display = cfgBox.style.display === 'none' ? 'block' : 'none';
  });
  closeBtn?.addEventListener('click', () => {
    if (cfgBox) cfgBox.style.display = 'none';
  });

  clearBtn?.addEventListener('click', () => {
    localStorage.removeItem('gs_gh_token');
    if (tokenEl) tokenEl.value = '';
    updateGithubStatusBadge();
    showToast('GitHub upload token cleared from this browser.', 'info');
  });

  saveBtn?.addEventListener('click', async () => {
    const repo = normalizeRepoSlug(repoEl?.value || DEFAULT_MEDIA_REPO);
    const branch = branchEl?.value.trim() || 'main';
    const token = sanitizeGithubToken(tokenEl?.value || '');
    if (repoEl) repoEl.value = repo;
    if (tokenEl) tokenEl.value = token;

    if (!token) {
      showToast('Paste your GitHub fine-grained token first.', 'error');
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Testing…';

    try {
      const ok = await testGithubUploadConnection(repo, token, branch);
      if (!ok.canPush) {
        throw new Error(ok.reason || 'Token lacks write permission on ' + repo);
      }
      localStorage.setItem('gs_gh_repo', repo);
      localStorage.setItem('gs_gh_branch', branch);
      localStorage.setItem('gs_gh_token', token);
      updateGithubStatusBadge();
      if (cfgBox) cfgBox.style.display = 'none';
      showToast(`Connected to ${repo} (${branch}). Shared CDN uploads ready!`, 'success');
    } catch (err) {
      showToast('GitHub check failed: ' + err.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Test Connection';
    }
  });
}

async function testGithubUploadConnection(repo, token, branch = 'main') {
  const cleanRepo = normalizeRepoSlug(repo);
  const cleanToken = sanitizeGithubToken(token);
  const headers = {
    'Authorization': `Bearer ${cleanToken}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  const res = await fetch(`https://api.github.com/repos/${cleanRepo}`, { headers });
  if (!res.ok) {
    if (res.status === 401) return { canPush: false, reason: 'HTTP 401 — Token is invalid or expired' };
    if (res.status === 404) return { canPush: false, reason: `HTTP 404 — Repo "${cleanRepo}" not found or token was not granted access to it` };
    return { canPush: false, reason: `HTTP ${res.status} — verify repo name & token` };
  }
  const data = await res.json();
  const canPush = Boolean(data.permissions && (data.permissions.push || data.permissions.admin));
  if (!canPush) {
    return { canPush: false, reason: 'Token does not have Contents Read & Write permission' };
  }
  if (branch) {
    const brRes = await fetch(`https://api.github.com/repos/${cleanRepo}/branches/${encodeURIComponent(branch)}`, { headers });
    if (!brRes.ok) {
      return { canPush: false, reason: `Branch "${branch}" not found on ${cleanRepo} (HTTP ${brRes.status})` };
    }
  }
  return { canPush: true, reason: '' };
}

function buildCleanImageFilename(originalName, sareeName, angleNum) {
  const leafName = (originalName || '').split('/').pop().split('?')[0];
  const baseSource = (sareeName || leafName || 'saree')
    .replace(/\.[^.]+$/, '')
    .replace(/-a\d+-\d{6}$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'saree';
  const stamp = Date.now().toString().slice(-6);
  return `${baseSource}-a${angleNum}-${stamp}.jpg`;
}

function compressImageToJpeg(file, maxDim = 1400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
        resolve({ base64, dataUrl, sizeKB });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadImageToGitHub(filename, base64Content) {
  const cfg = getGithubUploadConfig();
  if (!cfg.token) {
    throw new Error('GitHub token not connected');
  }
  const apiUrl = `https://api.github.com/repos/${cfg.repo}/contents/images/${encodeURIComponent(filename)}`;
  const authHeaders = {
    'Authorization': `Bearer ${cfg.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  const doPut = (sha = null) => fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...authHeaders,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: `Upload saree photo: images/${filename}`,
      content: base64Content,
      branch: cfg.branch,
      ...(sha ? { sha } : {})
    })
  });

  // Upload directly first (avoids noisy 404 console error for new timestamped filenames)
  let putRes = await doPut(null);

  // Only look up existing SHA if overwriting an already-existing path (GitHub returns 422)
  if (putRes.status === 422) {
    const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(cfg.branch)}`, { headers: authHeaders });
    if (checkRes.ok) {
      const existing = await checkRes.json();
      if (existing.sha) {
        putRes = await doPut(existing.sha);
      }
    }
  }

  if (!putRes.ok) {
    const errBody = await putRes.json().catch(() => ({}));
    if (putRes.status === 403) {
      throw new Error('HTTP 403 — Token lacks "Contents: Read and write" permission on ' + cfg.repo);
    }
    if (putRes.status === 401) {
      throw new Error('HTTP 401 — GitHub token is invalid or expired');
    }
    throw new Error(errBody.message || `GitHub HTTP ${putRes.status}`);
  }
  const apiData = await putRes.json();
  return {
    apiData,
    cdnUrl: buildGithubMediaCdnUrl(cfg, filename)
  };
}

function getAngleDOMIds(num) {
  const suffix = num === 1 ? '' : String(num);
  return {
    inputId: 'sareeImageFilename' + suffix,
    previewId: 'imgPreview' + suffix,
    hintId: 'imgPreviewHint' + suffix,
    statusId: 'uploadStatus' + num
  };
}

function swapSareeAngles(aNum, bNum) {
  const a = getAngleDOMIds(aNum);
  const b = getAngleDOMIds(bNum);
  const inA = document.getElementById(a.inputId);
  const inB = document.getElementById(b.inputId);
  const stA = document.getElementById(a.statusId);
  const stB = document.getElementById(b.statusId);
  if (!inA || !inB) return;

  const tmpVal = inA.value;
  inA.value = inB.value;
  inB.value = tmpVal;

  if (stA && stB) {
    const tmpSt = stA.textContent;
    stA.textContent = stB.textContent;
    stB.textContent = tmpSt;
  }

  updateAnglePreview(a.inputId, a.previewId, a.hintId);
  updateAnglePreview(b.inputId, b.previewId, b.hintId);
  showToast(`Swapped Angle ${aNum} and Angle ${bNum}!`, 'info');
}

function clearSareeAngle(angleNum) {
  const d = getAngleDOMIds(angleNum);
  const input = document.getElementById(d.inputId);
  const preview = document.getElementById(d.previewId);
  const hint = document.getElementById(d.hintId);
  const status = document.getElementById(d.statusId);

  if (input) {
    input.value = '';
    input.title = '';
    const prefixEl = input.parentElement?.querySelector('.filename-prefix');
    if (prefixEl) prefixEl.textContent = 'images/';
  }
  if (preview) { preview.src = ''; preview.style.display = 'none'; }
  if (hint) hint.style.display = 'none';
  if (status) { status.textContent = ''; status.classList.remove('error'); }
}

// ============================================================
//  3:4 PORTRAIT CROP & ROTATE STUDIO
// ============================================================
const _cropState = {
  angleNum: 1,
  originalName: 'saree.jpg',
  img: null,
  rotation: 0,
  zoom: 1,
  brightness: 100,
  panX: 0,
  panY: 0,
  dragging: false,
  lastX: 0,
  lastY: 0
};

function setupImageEditorModal() {
  const canvas = document.getElementById('cropEditorCanvas');
  const zoomSlider = document.getElementById('cropZoomSlider');
  const brightSlider = document.getElementById('cropBrightSlider');
  if (!canvas) return;

  document.getElementById('imageEditorClose')?.addEventListener('click', () => closeModal('imageEditorModal'));
  document.getElementById('imageEditorCancel')?.addEventListener('click', () => closeModal('imageEditorModal'));

  document.getElementById('cropRotateLeftBtn')?.addEventListener('click', () => {
    _cropState.rotation = (_cropState.rotation + 270) % 360;
    renderCropCanvas();
  });
  document.getElementById('cropRotateRightBtn')?.addEventListener('click', () => {
    _cropState.rotation = (_cropState.rotation + 90) % 360;
    renderCropCanvas();
  });
  document.getElementById('cropResetBtn')?.addEventListener('click', () => {
    _cropState.rotation = 0;
    _cropState.zoom = 1;
    _cropState.brightness = 100;
    _cropState.panX = 0;
    _cropState.panY = 0;
    if (zoomSlider) zoomSlider.value = '1';
    if (brightSlider) brightSlider.value = '100';
    updateEditorLabels();
    renderCropCanvas();
  });

  zoomSlider?.addEventListener('input', () => {
    _cropState.zoom = Number(zoomSlider.value);
    updateEditorLabels();
    renderCropCanvas();
  });
  brightSlider?.addEventListener('input', () => {
    _cropState.brightness = Number(brightSlider.value);
    updateEditorLabels();
    renderCropCanvas();
  });

  canvas.addEventListener('pointerdown', (e) => {
    _cropState.dragging = true;
    _cropState.lastX = e.clientX;
    _cropState.lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!_cropState.dragging) return;
    _cropState.panX += (e.clientX - _cropState.lastX);
    _cropState.panY += (e.clientY - _cropState.lastY);
    _cropState.lastX = e.clientX;
    _cropState.lastY = e.clientY;
    renderCropCanvas();
  });
  canvas.addEventListener('pointerup', () => { _cropState.dragging = false; });
  canvas.addEventListener('pointercancel', () => { _cropState.dragging = false; });

  document.getElementById('cropDownloadBtn')?.addEventListener('click', () => {
    try {
      const { dataUrl } = exportCroppedJpeg();
      const sareeNameVal = document.getElementById('saree-name')?.value || '';
      const cleanName = buildCleanImageFilename(_cropState.originalName, sareeNameVal, _cropState.angleNum);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = cleanName;
      a.click();
      showToast(`Downloaded ${cleanName}`, 'success');
    } catch (err) {
      showToast('Could not export image: ' + err.message, 'error');
    }
  });

  document.getElementById('cropUploadGitBtn')?.addEventListener('click', async () => {
    const cfg = getGithubUploadConfig();
    if (!cfg.token) {
      closeModal('imageEditorModal');
      const cfgBox = document.getElementById('githubUploadConfigBox');
      if (cfgBox) cfgBox.style.display = 'block';
      showToast('Connect your gs-sarees-images GitHub token once above to upload photos.', 'info');
      return;
    }

    const btn = document.getElementById('cropUploadGitBtn');
    const d = getAngleDOMIds(_cropState.angleNum);
    const nameEl = document.getElementById(d.inputId);
    const prevEl = document.getElementById(d.previewId);
    const hintEl = document.getElementById(d.hintId);
    const statusEl = document.getElementById(d.statusId);

    btn.disabled = true;
    btn.textContent = 'Uploading…';

    try {
      const { base64, dataUrl, sizeKB } = exportCroppedJpeg();
      const sareeNameVal = document.getElementById('saree-name')?.value || '';
      const cleanName = buildCleanImageFilename(_cropState.originalName, sareeNameVal, _cropState.angleNum);

      if (statusEl) {
        statusEl.classList.remove('error');
        statusEl.textContent = `Uploading (${sizeKB} KB) to ${cfg.repo}…`;
      }

      const { cdnUrl } = await uploadImageToGitHub(cleanName, base64);

      if (nameEl) {
        nameEl.value = cdnUrl;
        const prefixEl = nameEl.parentElement?.querySelector('.filename-prefix');
        if (prefixEl) prefixEl.textContent = 'URL';
        nameEl.title = cdnUrl;
      }
      if (prevEl) {
        prevEl.src = dataUrl;
        prevEl.style.display = 'block';
      }
      if (hintEl) hintEl.style.display = 'none';
      if (statusEl) {
        statusEl.textContent = `✓ Uploaded to ${cfg.repo} & live immediately!`;
      }
      showToast(`Uploaded ${cleanName} to shared media repo!`, 'success');
      closeModal('imageEditorModal');
    } catch (err) {
      console.error('Crop upload error:', err);
      if (statusEl) {
        statusEl.classList.add('error');
        statusEl.textContent = 'Upload failed: ' + err.message;
      }
      showToast('Upload failed: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '📤 Apply & Upload to Git';
    }
  });
}

function updateEditorLabels() {
  const z = document.getElementById('cropZoomLabel');
  const b = document.getElementById('cropBrightLabel');
  if (z) z.textContent = _cropState.zoom.toFixed(2).replace(/\.00$/, '.0') + '×';
  if (b) b.textContent = _cropState.brightness + '%';
}

function drawCropFrameToCanvas(targetCanvas, scaleFactor = 1) {
  const img = _cropState.img;
  if (!targetCanvas || !img) return;
  const ctx = targetCanvas.getContext('2d');
  const cw = targetCanvas.width;
  const ch = targetCanvas.height;

  ctx.save();
  ctx.fillStyle = '#140508';
  ctx.fillRect(0, 0, cw, ch);
  ctx.filter = `brightness(${_cropState.brightness}%)`;

  const rad = (_cropState.rotation * Math.PI) / 180;
  const rotated = _cropState.rotation % 180 !== 0;
  const natW = rotated ? img.naturalHeight : img.naturalWidth;
  const natH = rotated ? img.naturalWidth : img.naturalHeight;
  const coverScale = Math.max(cw / natW, ch / natH) * _cropState.zoom;

  ctx.translate(cw / 2 + _cropState.panX * scaleFactor, ch / 2 + _cropState.panY * scaleFactor);
  ctx.rotate(rad);
  ctx.drawImage(
    img,
    -(img.naturalWidth * coverScale) / 2,
    -(img.naturalHeight * coverScale) / 2,
    img.naturalWidth * coverScale,
    img.naturalHeight * coverScale
  );
  ctx.restore();
}

function renderCropCanvas() {
  const canvas = document.getElementById('cropEditorCanvas');
  drawCropFrameToCanvas(canvas, 1);
}

function exportCroppedJpeg() {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = 990;
  outCanvas.height = 1320;
  drawCropFrameToCanvas(outCanvas, 3);
  const dataUrl = outCanvas.toDataURL('image/jpeg', 0.86);
  const base64 = dataUrl.split(',')[1];
  const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
  return { base64, dataUrl, sizeKB };
}

function openImageEditorWithSrc(src, angleNum, originalName = 'saree.jpg') {
  const img = new Image();
  if (/^https?:\/\//i.test(src)) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    _cropState.angleNum = angleNum;
    _cropState.originalName = originalName;
    _cropState.img = img;
    _cropState.rotation = 0;
    _cropState.zoom = 1;
    _cropState.brightness = 100;
    _cropState.panX = 0;
    _cropState.panY = 0;

    const titleEl = document.getElementById('imageEditorTitle');
    if (titleEl) titleEl.textContent = `Crop & Rotate Photo (Angle ${angleNum})`;
    const zSlider = document.getElementById('cropZoomSlider');
    const bSlider = document.getElementById('cropBrightSlider');
    if (zSlider) zSlider.value = '1';
    if (bSlider) bSlider.value = '100';
    updateEditorLabels();
    renderCropCanvas();
    openModal('imageEditorModal');
  };
  img.onerror = () => {
    showToast('Could not load this image into the editor (CORS or missing file).', 'error');
  };
  img.src = src;
}

function openAngleImageEditor(angleNum) {
  const d = getAngleDOMIds(angleNum);
  const input = document.getElementById(d.inputId);
  const preview = document.getElementById(d.previewId);
  const rawVal = input?.value.trim() || '';
  const previewSrc = (preview && preview.style.display !== 'none' && preview.src) ? preview.src : '';
  const targetSrc = previewSrc.startsWith('data:') ? previewSrc : (resolveAdminImagePath(rawVal) || previewSrc);

  if (!targetSrc) {
    showToast(`Select or upload a photo for Angle ${angleNum} first.`, 'info');
    return;
  }
  openImageEditorWithSrc(targetSrc, angleNum, rawVal || `angle-${angleNum}.jpg`);
}

window.swapSareeAngles = swapSareeAngles;
window.clearSareeAngle = clearSareeAngle;
window.openAngleImageEditor = openAngleImageEditor;
window.sortSareesByOrder = sortSareesByOrder;
window.moveSareeOrder = moveSareeOrder;

function setupAngleUploader(fileInputId, filenameInputId, previewId, hintId, statusId, angleNum) {
  const fileEl = document.getElementById(fileInputId);
  if (!fileEl) return;

  fileEl.addEventListener('change', () => {
    const file = fileEl.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => {
      showToast('Could not read the selected photo.', 'error');
      fileEl.value = '';
    };
    reader.onload = () => {
      openImageEditorWithSrc(reader.result, angleNum, file.name);
      fileEl.value = '';
    };
    reader.readAsDataURL(file);
  });
}

function closeSareeModal() { closeModal('sareeModal'); }

// ============================================================
//  TESTIMONIALS — FIRESTORE
// ============================================================
function loadTestimonials() {
  if (!firebaseReady) { renderTestimonialsDemoMode(); return; }

  testimonialsList.innerHTML = '<div class="loading-state"><div class="spinner"></div> Loading…</div>';

  db.collection('testimonials').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    if (snapshot.empty) {
      testimonialsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💬</div>
          <h3>No testimonials yet</h3>
          <p>Add your first customer review.</p>
        </div>`;
      return;
    }
    testimonialsList.innerHTML = snapshot.docs.map(doc => {
      const t = { id: doc.id, ...doc.data() };
      return testimonialRow(t);
    }).join('');
    attachTestimonialActions();
  });
}

function testimonialRow(t) {
  const initial = (t.name || '?')[0].toUpperCase();
  return `
    <div class="testimonial-row" data-id="${t.id}">
      <div class="t-avatar">${initial}</div>
      <div class="t-body">
        <div class="t-stars">★★★★★</div>
        <div class="t-name">${t.name}</div>
        <div class="t-location">${t.location || ''}</div>
        <div class="t-text">"${t.text}"</div>
      </div>
      <div class="t-actions">
        <button class="btn-danger testimonial-delete-btn" data-id="${t.id}" data-name="${t.name}">🗑️ Delete</button>
      </div>
    </div>`;
}

function attachTestimonialActions() {
  document.querySelectorAll('.testimonial-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      showConfirm(
        `Delete review by "${btn.dataset.name}"?`,
        'This review will be permanently removed.',
        async () => {
          if (!firebaseReady) { showToast('Firebase not configured', 'error'); return; }
          try {
            await db.collection('testimonials').doc(btn.dataset.id).delete();
            showToast('Review deleted.', 'success');
          } catch (err) {
            showToast('Error: ' + err.message, 'error');
          }
        }
      );
    });
  });
}

function renderTestimonialsDemoMode() {
  const demo = [
    { id: 'd1', name: 'Padma Lakshmi',  location: 'Hyderabad', text: 'The Gadwal saree was beyond beautiful. Exceptional quality!' },
    { id: 'd2', name: 'Savitha Reddy',  location: 'Bangalore', text: 'Wore the Kanchipuram bridal saree — everyone was asking where I got it from!' },
    { id: 'd3', name: 'Rekha Sharma',   location: 'Chennai',   text: 'Most authentic Narayanpet cotton sarees I have ever seen.' },
  ];
  testimonialsList.innerHTML = demo.map(t => testimonialRow(t)).join('');
  document.querySelectorAll('.testimonial-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => showToast('Configure Firebase to enable deleting', 'info'));
  });
}

function setupTestimonialModal() {
  document.getElementById('addTestimonialBtn').addEventListener('click', () => {
    document.getElementById('t-name').value = '';
    document.getElementById('t-location').value = '';
    document.getElementById('t-text').value = '';
    openModal('testimonialModal');
  });

  document.getElementById('testimonialModalClose').addEventListener('click', () => closeModal('testimonialModal'));
  document.getElementById('testimonialModalCancel').addEventListener('click', () => closeModal('testimonialModal'));

  document.getElementById('testimonialModalSave').addEventListener('click', async () => {
    if (!firebaseReady) { showToast('Configure Firebase first', 'error'); return; }

    const name     = document.getElementById('t-name').value.trim();
    const location = document.getElementById('t-location').value.trim();
    const text     = document.getElementById('t-text').value.trim();

    if (!name) { showToast('Please enter the customer name', 'error'); return; }
    if (!text) { showToast('Please enter the review text', 'error'); return; }

    try {
      await db.collection('testimonials').add({
        name, location, text,
        rating: 5,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      showToast('Review added!', 'success');
      closeModal('testimonialModal');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  });
}

// ============================================================
//  CONTACT SETTINGS — FIRESTORE
// ============================================================
function loadContactSettings() {
  if (!firebaseReady) { loadContactSettingsDemo(); return; }

  db.collection('settings').doc('contact').get().then(doc => {
    if (doc.exists) populateContactForm(doc.data());
  }).catch(err => console.error(err));
}

function loadContactSettingsDemo() {
  populateContactForm({
    whatsapp: '+91 XXXXX XXXXX',
    instagram: '@gs_sarees',
    email: 'contact@gssarees.com',
    address: ''
  });
}

function populateContactForm(data) {
  document.getElementById('s-whatsapp').value  = data.whatsapp  || '';
  document.getElementById('s-instagram').value = data.instagram || '';
  document.getElementById('s-email').value     = data.email     || '';
  document.getElementById('s-address').value   = data.address   || '';
}

function setupContactForm() {
  document.getElementById('contactSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!firebaseReady) { showToast('Configure Firebase first to save settings', 'error'); return; }

    const data = {
      whatsapp:  document.getElementById('s-whatsapp').value.trim(),
      instagram: document.getElementById('s-instagram').value.trim(),
      email:     document.getElementById('s-email').value.trim(),
      address:   document.getElementById('s-address').value.trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    const saveBtn = document.getElementById('saveContactBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';

    try {
      await db.collection('settings').doc('contact').set(data, { merge: true });
      showToast('Contact settings saved! The website will update automatically.', 'success');
    } catch (err) {
      showToast('Error saving: ' + err.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = '💾 Save Changes';
    }
  });
}

// ============================================================
//  MODAL HELPERS
// ============================================================
function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (!document.querySelector('.modal-overlay.open')) {
    document.body.style.overflow = '';
  }
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// ============================================================
//  CONFIRM DIALOG
// ============================================================
function setupConfirmDialog() {
  document.getElementById('confirmCancel').addEventListener('click', () => {
    closeModal('confirmOverlay');
    confirmCallback = null;
  });
  document.getElementById('confirmDelete').addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    closeModal('confirmOverlay');
    confirmCallback = null;
  });
}

function showConfirm(title, message, callback) {
  document.getElementById('confirmTitle').textContent   = title;
  document.getElementById('confirmMessage').textContent = message;
  confirmCallback = callback;
  openModal('confirmOverlay');
}

// ============================================================
//  TOAST NOTIFICATIONS
// ============================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✓', error: '✕', info: 'ℹ' };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || ''}</span> ${message}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = '0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ============================================================
//  KEYBOARD SHORTCUTS
// ============================================================
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const editorModal = document.getElementById('imageEditorModal');
    if (editorModal && editorModal.classList.contains('open')) {
      closeModal('imageEditorModal');
      return;
    }
    document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
  }
});
