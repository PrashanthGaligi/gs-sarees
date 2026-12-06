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
//  SAREES — FIRESTORE
// ============================================================
function loadSarees() {
  if (!firebaseReady) { renderSareesDemoMode(); return; }

  sareesGrid.innerHTML = '<div class="loading-state"><div class="spinner"></div> Loading sarees…</div>';

  db.collection('sarees').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    if (snapshot.empty) {
      renderEmptySarees();
      return;
    }
    const sarees = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderSarees(sarees);
  }, err => {
    console.error(err);
    sareesGrid.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Could not load sarees</h3><p>' + err.message + '</p></div>';
  });
}

function renderSarees(sarees) {
  if (!sarees.length) { renderEmptySarees(); return; }
  sareesGrid.innerHTML = sarees.map(s => sareeCard(s)).join('');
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

function sareeCard(s) {
  const imgContent = s.imageUrl
    ? `<img src="${s.imageUrl}" alt="${s.name}" loading="lazy" />`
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
      <div class="admin-saree-img">${imgContent}</div>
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
}

async function saveSaree() {
  const name          = document.getElementById('saree-name').value.trim();
  const desc          = document.getElementById('saree-desc').value.trim();
  const collection    = document.getElementById('saree-collection').value;
  const tag           = document.getElementById('saree-tag').value.trim();
  const featured      = document.getElementById('saree-featured').checked;
  const filename      = document.getElementById('sareeImageFilename').value.trim();
  const priceVal      = document.getElementById('saree-price').value.trim();
  const origPriceVal  = document.getElementById('saree-original-price').value.trim();

  if (!name)       { showToast('Please enter a saree name', 'error'); return; }
  if (!collection) { showToast('Please select a collection', 'error'); return; }

  const price         = priceVal !== '' ? Number(priceVal) : null;
  const originalPrice = origPriceVal !== '' ? Number(origPriceVal) : null;

  const saveBtn = document.getElementById('sareeModalSave');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    const filename1 = document.getElementById('sareeImageFilename').value.trim();
    const filename2 = document.getElementById('sareeImageFilename2')?.value.trim() || '';
    const filename3 = document.getElementById('sareeImageFilename3')?.value.trim() || '';

    // Build image paths: supports local images/ filenames or full https:// URLs
    let imageUrl = resolveAdminImagePath(filename1);

    if (currentEditId && !filename1) {
      const existing = await db.collection('sarees').doc(currentEditId).get();
      imageUrl = existing.data()?.imageUrl || null;
    }

    const img2 = resolveAdminImagePath(filename2);
    const img3 = resolveAdminImagePath(filename3);

    // Build 3 viewing angles array
    const images = [];
    if (imageUrl) {
      images.push({ src: imageUrl, label: 'Full Drape View', tag: 'DRAPE' });
    }
    if (img2) {
      images.push({ src: img2, label: 'Grand Pallu & Zari', tag: 'PALLU' });
    } else if (imageUrl) {
      images.push({ src: imageUrl, label: 'Grand Pallu & Zari', tag: 'PALLU' });
    }
    if (img3) {
      images.push({ src: img3, label: 'Border & Weave Texture', tag: 'WEAVE' });
    } else if (imageUrl) {
      images.push({ src: imageUrl, label: 'Border & Weave Texture', tag: 'WEAVE' });
    }

    const data = {
      name, description: desc, collection, tag, isFeatured: featured,
      price: price,
      originalPrice: originalPrice,
      imageUrl: imageUrl || null,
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
  document.getElementById('saree-collection').value       = s.collection || '';
  document.getElementById('saree-tag').value              = s.tag || '';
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

  openModal('sareeModal');
}

function resolveAdminImagePath(val) {
  const trimmed = (val || '').trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('/') || trimmed.startsWith('images/')) {
    return trimmed;
  }
  return 'images/' + trimmed;
}

function formatImageInputValue(src) {
  if (!src) return '';
  return src.startsWith('images/') ? src.replace(/^images\//, '') : src;
}

function updateAnglePreview(inputId, previewId, hintId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const hint = document.getElementById(hintId);
  if (!input || !preview || !hint) return;

  const filename = input.value.trim();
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
    document.getElementById('saree-collection').value         = '';
    document.getElementById('saree-tag').value                = '';
    document.getElementById('saree-featured').checked         = false;
    document.getElementById('saree-price').value              = '';
    document.getElementById('saree-original-price').value     = '';

    // Reset all 3 image inputs
    ['sareeImageFilename', 'sareeImageFilename2', 'sareeImageFilename3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    ['imgPreview', 'imgPreview2', 'imgPreview3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    ['imgPreviewHint', 'imgPreviewHint2', 'imgPreviewHint3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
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

  // Open images folder button
  const openFolderBtn = document.getElementById('openImagesFolder');
  if (openFolderBtn) {
    openFolderBtn.addEventListener('click', (e) => {
      e.preventDefault();
      // Works when opened as a local file
      const path = window.location.href.replace('admin.html', 'images/');
      window.open(path, '_blank');
    });
  }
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
  document.body.style.overflow = '';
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
    document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
  }
});
