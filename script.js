/* ============================================================
   GS SAREES CREATIONS — JAVASCRIPT
   Handles: Navbar, Scroll reveal, Tabs, Testimonials carousel,
            WhatsApp & Instagram deep-linking, Home visit bookings,
            and Firebase dynamic content loading.
   ============================================================ */

'use strict';

// Default Master Weaver Contact
let MASTER_WEAVER_WA = '919004008274';
let MASTER_WEAVER_IG = 'gs_sarees';

document.addEventListener('DOMContentLoaded', () => {

  /* ——— 1. NAVBAR SCROLL EFFECT ——— */
  const navbar = document.getElementById('navbar');
  const scrollThreshold = 40;

  const handleNavScroll = () => {
    if (window.scrollY > scrollThreshold) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll();


  /* ——— 2. MOBILE DRAWER NAVIGATION ——— */
  setupMobileDrawer();


  /* ——— 3. SCROLL REVEAL (Intersection Observer) ——— */
  const revealEls = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -30px 0px'
  });

  revealEls.forEach(el => revealObserver.observe(el));


  /* ——— 4. COLLECTION TABS (WITH ALL WEAVES AS DEFAULT) ——— */
  const tabBtns   = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const panel = document.getElementById('panel-' + target);
      if (panel) panel.classList.add('active');
    });
  });


  /* ——— 5. MOBILE-OPTIMIZED TESTIMONIAL CAROUSEL ——— */
  setupTestimonialCarousel();


  /* ——— 6. CONTACT FORM: DUAL ACTION (WHATSAPP & INSTAGRAM) ——— */
  setupContactFormHandlers();


  /* ——— 7. SAREE LIGHTBOX MODAL LISTENERS ——— */
  setupLightboxListeners();


  /* ——— 8. WEAVER'S SHOPPING BAG SYSTEM INITIALIZATION ——— */
  initBagSystem();

});

/* ——— Mobile Drawer Handlers ——— */
function openNavDrawer() {
  const drawer   = document.getElementById('navDrawer');
  const backdrop = document.getElementById('navDrawerBackdrop');
  const hamburger = document.getElementById('hamburger');
  if (drawer)   drawer.classList.add('open');
  if (backdrop) backdrop.classList.add('active');
  if (hamburger) {
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.classList.add('active');
  }
  document.body.style.overflow = 'hidden';
}

function closeNavDrawer() {
  const drawer   = document.getElementById('navDrawer');
  const backdrop = document.getElementById('navDrawerBackdrop');
  const hamburger = document.getElementById('hamburger');
  if (drawer)   drawer.classList.remove('open');
  if (backdrop) backdrop.classList.remove('active');
  if (hamburger) {
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.classList.remove('active');
  }
  document.body.style.overflow = '';
}

function toggleNavDrawer() {
  const drawer = document.getElementById('navDrawer');
  if (drawer && drawer.classList.contains('open')) {
    closeNavDrawer();
  } else {
    openNavDrawer();
  }
}

function setupMobileDrawer() {
  const hamburger = document.getElementById('hamburger');
  const drawer    = document.getElementById('navDrawer');
  const backdrop  = document.getElementById('navDrawerBackdrop');
  const closeBtn  = document.getElementById('drawerCloseBtn');
  const mobMenuBtn = document.getElementById('mobMenuBtn');
  const mobBagBtn  = document.getElementById('mobBagBtn');
  const drawerBagShortcut = document.getElementById('drawerBagShortcut');

  if (hamburger) {
    hamburger.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleNavDrawer();
    };
  }

  if (closeBtn) {
    closeBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeNavDrawer();
    };
  }

  if (backdrop) {
    backdrop.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeNavDrawer();
    };
  }

  if (mobMenuBtn) {
    mobMenuBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openNavDrawer();
    };
  }

  if (mobBagBtn) {
    mobBagBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openBagDrawer();
    };
  }

  if (drawerBagShortcut) {
    drawerBagShortcut.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeNavDrawer();
      openBagDrawer();
    };
  }

  // Close nav on link click
  if (drawer) {
    drawer.querySelectorAll('.drawer-nav-link').forEach(link => {
      link.onclick = () => {
        closeNavDrawer();
      };
    });
  }

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNavDrawer();
  });
}


/* ============================================================
   TESTIMONIALS CAROUSEL
   ============================================================ */
function setupTestimonialCarousel() {
  const track      = document.getElementById('testimonialTrack');
  if (!track) return;

  const cards      = Array.from(track.querySelectorAll('.testimonial-card'));
  const dotsWrap   = document.getElementById('carouselDots');
  const prevBtn    = document.getElementById('carousel-prev');
  const nextBtn    = document.getElementById('carousel-next');

  if (!cards.length) return;

  let current = 0;
  
  const getVisibleCount = () => (window.innerWidth <= 768 ? 1 : 2);
  let visibleCount = getVisibleCount();
  let totalSlides  = Math.max(1, Math.ceil(cards.length / visibleCount));

  // Build dots
  const buildDots = () => {
    if (!dotsWrap) return;
    dotsWrap.innerHTML = '';
    totalSlides = Math.max(1, Math.ceil(cards.length / getVisibleCount()));
    for (let i = 0; i < totalSlides; i++) {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === current ? ' active' : '');
      dot.setAttribute('aria-label', 'Go to testimonial slide ' + (i + 1));
      dot.dataset.index = i;
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    }
  };
  buildDots();

  const goTo = (index) => {
    visibleCount = getVisibleCount();
    totalSlides  = Math.max(1, Math.ceil(cards.length / visibleCount));
    current = Math.max(0, Math.min(index, totalSlides - 1));

    const cardWidth = cards[0].offsetWidth + 24; // 24 = gap
    track.style.transform = `translateX(-${current * visibleCount * cardWidth}px)`;

    if (dotsWrap) {
      dotsWrap.querySelectorAll('.carousel-dot').forEach((d, i) => {
        d.classList.toggle('active', i === current);
      });
    }
  };

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));

  // Auto-advance
  let autoPlay = setInterval(() => {
    goTo((current + 1) % totalSlides);
  }, 6000);

  const carousel = document.getElementById('testimonialCarousel');
  if (carousel) {
    carousel.addEventListener('mouseenter', () => clearInterval(autoPlay));
    carousel.addEventListener('mouseleave', () => {
      autoPlay = setInterval(() => goTo((current + 1) % totalSlides), 6000);
    });
  }

  // Mobile Touch Swipe
  let touchStartX = 0;
  track.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goTo(current + 1);
      else goTo(current - 1);
    }
  });

  window.addEventListener('resize', () => {
    buildDots();
    goTo(0);
  });
}


/* ============================================================
   GLOBAL ENQUIRY & CHECKOUT HELPERS (WHATSAPP & INSTAGRAM)
   ============================================================ */

/**
 * Global cache for dynamically or statically loaded saree cards
 */
window._sareeCatalogMap = window._sareeCatalogMap || {};

/**
 * Register a saree in catalog map for safe modal invocation
 */
function registerSareeItem(item) {
  if (!item || !item.id) return;
  window._sareeCatalogMap[item.id] = item;
}

/**
 * Direct WhatsApp Checkout / Buy Now Order
 * Redirects to WhatsApp with structured order summary & pricing
 */
function checkoutSareeWhatsApp(title, price, originalPrice) {
  const cleanPrice = (price !== undefined && price !== null && price !== '') ? Number(price) : null;
  const cleanOrig = (originalPrice !== undefined && originalPrice !== null && originalPrice !== '') ? Number(originalPrice) : null;

  let priceSection = '';
  if (cleanPrice && !isNaN(cleanPrice)) {
    priceSection += `\n💰 *Direct Loom Checkout Price:* ₹${cleanPrice.toLocaleString('en-IN')}`;
    if (cleanOrig && !isNaN(cleanOrig) && cleanOrig > cleanPrice) {
      const savings = cleanOrig - cleanPrice;
      priceSection += `\n🏷️ *Showroom Markup Struck Off:* ~₹${cleanOrig.toLocaleString('en-IN')}~ (You Save ₹${savings.toLocaleString('en-IN')}!)`;
    }
  } else {
    priceSection += `\n💰 *Direct Loom Price:* Artisan Direct Quote`;
  }

  const message = `Namaste Master Weaver at GS Sarees Creations 🙏\n\n` +
    `🛍️ *CHECKOUT ORDER REQUEST*\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🧣 *Saree:* ${title}` +
    priceSection + `\n` +
    `💎 *Authenticity:* 100% Pure Silk Mark Pit-Loom Handloom\n` +
    `🚚 *Delivery:* Express Pan-India Doorstep Delivery\n\n` +
    `I want to proceed with checking out this authentic saree. Please confirm current loom availability and share payment QR / UPI transfer details to complete my order!\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

  const cleanPhone = MASTER_WEAVER_WA.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}

/**
 * Enquire about a specific saree directly on WhatsApp
 */
function enquireSareeWhatsApp(title, price) {
  const priceText = price ? `\n*Loom Price:* ₹${Number(price).toLocaleString('en-IN')}` : '';
  const message = `Namaste Master Weaver at GS Sarees Creations 🙏\n\nI am interested in this authentic handloom saree:\n*${title}*${priceText}\n\nPlease share high-resolution video clips/photos of the drape, pallu, and confirm current loom availability!`;
  
  const cleanPhone = MASTER_WEAVER_WA.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}

/**
 * Enquire about a specific saree on Instagram
 */
function enquireSareeInstagram(title) {
  navigator.clipboard?.writeText(`Hi GS Sarees Creations, I am inquiring about "${title}". Could you please share more drape details and availability?`);
  
  const igHandle = MASTER_WEAVER_IG.replace('@', '');
  alert(`Opening Instagram (@${igHandle}). We copied your enquiry for "${title}" to your clipboard so you can paste it directly into our DM!`);
  window.open(`https://instagram.com/${igHandle}`, '_blank');
}

/**
 * Multi-Photo Saree Gallery: 3 Viewing Angles per Saree
 * Angle 1: Full Drape View
 * Angle 2: Grand Pallu & Zari Detail
 * Angle 3: Border & Weave Texture Close-up
 */
window._currentLightboxImages = [];
window._currentLightboxIndex = 0;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdown(escapedText) {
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

function renderInlineDescriptionMarkdown(raw) {
  const flat = String(raw || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => l.trim().replace(/^#{1,3}\s+/, '').replace(/^[-*•]\s+/, '').replace(/^\d+\.\s+/, ''))
    .filter(Boolean)
    .join(' · ');
  return formatInlineMarkdown(escapeHtml(flat));
}

function renderDescriptionMarkdown(raw) {
  const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let para = [];
  let listType = null;
  let listItems = [];

  const flushPara = () => {
    if (!para.length) return;
    out.push(`<p>${para.map(l => formatInlineMarkdown(escapeHtml(l))).join('<br />')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!listItems.length) return;
    const tag = listType || 'ul';
    out.push(`<${tag}>${listItems.map(item => `<li>${formatInlineMarkdown(escapeHtml(item))}</li>`).join('')}</${tag}>`);
    listType = null;
    listItems = [];
  };

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      return;
    }
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushList();
      out.push(`<p class="md-heading"><strong>${formatInlineMarkdown(escapeHtml(headingMatch[1]))}</strong></p>`);
      return;
    }
    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      if (listType && listType !== 'ul') flushList();
      listType = 'ul';
      listItems.push(ulMatch[1]);
      return;
    }
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      flushPara();
      if (listType && listType !== 'ol') flushList();
      listType = 'ol';
      listItems.push(olMatch[1]);
      return;
    }
    flushList();
    para.push(trimmed);
  });

  flushPara();
  flushList();
  return out.join('');
}

window.renderDescriptionMarkdown = renderDescriptionMarkdown;

function normalizeStorefrontImageUrl(val) {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  const ghPageMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/([^/]+)\/([^?#]+)(?:[?#].*)?$/i);
  if (ghPageMatch) {
    return `https://raw.githubusercontent.com/${ghPageMatch[1]}/${ghPageMatch[2]}/${ghPageMatch[3]}/${ghPageMatch[4]}`;
  }
  const jsdMatch = trimmed.match(/^https?:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/([^?#]+)(?:[?#].*)?$/i);
  if (jsdMatch) {
    return `https://raw.githubusercontent.com/${jsdMatch[1]}/${jsdMatch[2]}/${jsdMatch[3]}/${jsdMatch[4]}`;
  }
  return trimmed;
}

function getSareeImages(saree) {
  if (!saree) {
    return [
      { src: 'images/hero_banner.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/featured_bridal.jpg', label: 'Grand Pallu & Zari', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Border & Weave Texture', tag: 'WEAVE' }
    ];
  }

  if (Array.isArray(saree.images) && saree.images.length >= 1) {
    const cleanImages = saree.images
      .map((item, idx) => {
        const defaultTags = ['DRAPE', 'PALLU', 'WEAVE'];
        const defaultLabels = ['Full Drape View', 'Grand Pallu & Zari', 'Border & Weave Texture'];
        if (typeof item === 'string') {
          if (!item.trim()) return null;
          return {
            src: normalizeStorefrontImageUrl(item),
            label: defaultLabels[idx] || `Angle ${idx + 1}`,
            tag: defaultTags[idx] || `VIEW ${idx + 1}`
          };
        }
        if (item && item.src && String(item.src).trim()) {
          return {
            src: normalizeStorefrontImageUrl(String(item.src)),
            label: item.label || defaultLabels[idx] || `Angle ${idx + 1}`,
            tag: item.tag || defaultTags[idx] || `VIEW ${idx + 1}`
          };
        }
        return null;
      })
      .filter(Boolean);

    if (cleanImages.length >= 2) {
      return cleanImages;
    }
    if (cleanImages.length === 1) {
      // Single explicit custom photo — keep clean 1-angle view unless matched
      if (saree.images.length === 1) {
        return cleanImages;
      }
    }
  }

  const main = normalizeStorefrontImageUrl(saree.imageUrl) || 'images/hero_banner.jpg';
  const name = (saree.name || '').toLowerCase();

  if (main.includes('gadwal_saree') || name.includes('crimson')) {
    return [
      { src: 'images/gadwal_saree.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/gadwal_silk2.jpg', label: 'Grand Pallu & Contrast Zari', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Kuttu Seam & Gold Zari Texture', tag: 'WEAVE' }
    ];
  } else if (main.includes('gadwal_silk2') || name.includes('royal blue')) {
    return [
      { src: 'images/gadwal_silk2.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/gadwal_saree.jpg', label: 'Grand Pallu & Traditional Border', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Pit-Loom Zari Weft Texture', tag: 'WEAVE' }
    ];
  } else if (main.includes('featured_bridal') || name.includes('bridal') || name.includes('wedding')) {
    return [
      { src: 'images/featured_bridal.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/kanchi_saree.jpg', label: 'Opulent Korvai Pallu & Zari', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Tested 3-Ply Gold Zari Texture', tag: 'WEAVE' }
    ];
  } else if (main.includes('kanchi_saree') || name.includes('kanchi') || name.includes('purple')) {
    return [
      { src: 'images/kanchi_saree.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/featured_bridal.jpg', label: 'Grand Temple Mayil Pallu', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Master Pit-Loom Weave Texture', tag: 'WEAVE' }
    ];
  } else if (main.includes('narayanpet') || name.includes('narayanpet') || name.includes('checks')) {
    return [
      { src: 'images/narayanpet_saree.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/Gemini_Generated_cotton2.png', label: 'Temple Kumbha Pallu & Border', tag: 'PALLU' },
      { src: 'images/Gemini_Generated_Image_cotton4.png', label: '80s Count Pure Cotton Weave', tag: 'WEAVE' }
    ];
  } else if (main.includes('cotton2')) {
    return [
      { src: 'images/Gemini_Generated_cotton2.png', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/narayanpet_saree.jpg', label: 'Traditional Temple Border', tag: 'PALLU' },
      { src: 'images/Gemini_Generated_Image_cotton4.png', label: 'Handloom Chequered Texture', tag: 'WEAVE' }
    ];
  } else if (main.includes('cotton4')) {
    return [
      { src: 'images/Gemini_Generated_Image_cotton4.png', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/narayanpet_saree.jpg', label: 'Authentic Handloom Pallu', tag: 'PALLU' },
      { src: 'images/Gemini_Generated_cotton2.png', label: 'Loom Texture & Border Detail', tag: 'WEAVE' }
    ];
  } else if (main.includes('white') || name.includes('white') || name.includes('tussar') || name.includes('organza')) {
    return [
      { src: 'images/Gemini_Generated_white bridal imgae.png', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/featured_bridal.jpg', label: 'Pure Gold Zari Pallu', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Artisan Loom Texture', tag: 'WEAVE' }
    ];
  } else if (main.includes('craft_bg') || name.includes('haldi')) {
    return [
      { src: 'images/hero_banner.jpg', label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/gadwal_saree.jpg', label: 'Auspicious Kumbha Pallu', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Master Pit Loom Detail', tag: 'WEAVE' }
    ];
  } else {
    return [
      { src: main, label: 'Full Drape View', tag: 'DRAPE' },
      { src: 'images/featured_bridal.jpg', label: 'Grand Pallu & Zari Detail', tag: 'PALLU' },
      { src: 'images/craft_bg.jpg', label: 'Border & Motif Weave Texture', tag: 'WEAVE' }
    ];
  }
}

function resetLightboxZoom() {
  const imgBox = document.getElementById('lightboxImgContainer');
  const zoomBtn = document.getElementById('lightboxZoomBtn');
  if (imgBox) imgBox.classList.remove('is-zoomed');
  if (zoomBtn) {
    zoomBtn.classList.remove('active');
    zoomBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass-plus"></i> <span>Zoom</span>';
  }
}

function toggleLightboxZoom(forceState) {
  const imgBox = document.getElementById('lightboxImgContainer');
  const zoomBtn = document.getElementById('lightboxZoomBtn');
  if (!imgBox) return;
  const next = typeof forceState === 'boolean' ? forceState : !imgBox.classList.contains('is-zoomed');
  imgBox.classList.toggle('is-zoomed', next);
  if (zoomBtn) {
    zoomBtn.classList.toggle('active', next);
    zoomBtn.innerHTML = next
      ? '<i class="fa-solid fa-magnifying-glass-minus"></i> <span>1×</span>'
      : '<i class="fa-solid fa-magnifying-glass-plus"></i> <span>Zoom</span>';
  }
}

window.toggleLightboxZoom = toggleLightboxZoom;

function switchLightboxImage(index) {
  const images = window._currentLightboxImages;
  if (!images || !images.length) return;
  if (index < 0) index = images.length - 1;
  if (index >= images.length) index = 0;

  resetLightboxZoom();
  window._currentLightboxIndex = index;
  const current = images[index];

  const imgEl = document.getElementById('lightboxImg');
  const angleTextEl = document.getElementById('lightboxAngleText');

  if (imgEl) {
    const currentSrcAttr = imgEl.getAttribute('src');
    if (currentSrcAttr === current.src) {
      imgEl.style.opacity = '1';
    } else {
      imgEl.style.opacity = '0.45';
      imgEl.onload = () => { imgEl.style.opacity = '1'; };
      imgEl.src = current.src;
      setTimeout(() => { imgEl.style.opacity = '1'; }, 220);
    }
  }

  if (angleTextEl) {
    angleTextEl.textContent = `VIEW ${index + 1} OF ${images.length}: ${current.label.toUpperCase()}`;
  }

  const thumbBtns = document.querySelectorAll('.lightbox-thumb-btn');
  thumbBtns.forEach((btn, idx) => {
    btn.classList.toggle('active', idx === index);
  });
}

function lightboxPrevImage() {
  switchLightboxImage(window._currentLightboxIndex - 1);
}

function lightboxNextImage() {
  switchLightboxImage(window._currentLightboxIndex + 1);
}

function renderLightboxThumbnails() {
  const strip = document.getElementById('lightboxThumbnailsStrip');
  const thumbsWrap = document.querySelector('.lightbox-thumbnails-wrap');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');
  if (!strip) return;

  const images = window._currentLightboxImages;
  if (!images || images.length <= 1) {
    strip.innerHTML = '';
    if (thumbsWrap) thumbsWrap.style.display = 'none';
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    return;
  }

  if (thumbsWrap) thumbsWrap.style.display = 'block';
  if (prevBtn) prevBtn.style.display = 'flex';
  if (nextBtn) nextBtn.style.display = 'flex';

  strip.innerHTML = images.map((img, idx) => {
    const isActive = idx === window._currentLightboxIndex;
    return `
      <button type="button" class="lightbox-thumb-btn ${isActive ? 'active' : ''}" onclick="switchLightboxImage(${idx})" aria-label="${img.label}">
        <span class="thumb-img-wrap">
          <img src="${img.src}" alt="${img.label}" />
        </span>
        <span class="thumb-label-bar">
          <span class="thumb-tag">${img.tag || `ANGLE ${idx + 1}`}</span>
          <span class="thumb-name">${img.label}</span>
        </span>
      </button>
    `;
  }).join('');
}

window.switchLightboxImage = switchLightboxImage;
window.lightboxPrevImage = lightboxPrevImage;
window.lightboxNextImage = lightboxNextImage;

/**
 * Open High-Resolution Interactive Saree Lightbox Modal
 */
function openSareeModal(data) {
  if (!data) return;
  const modal = document.getElementById('sareeLightboxModal');
  if (!modal) return;

  window._currentModalSaree = data;
  resetLightboxZoom();

  const images = getSareeImages(data);
  window._currentLightboxImages = images;
  window._currentLightboxIndex = 0;

  // Preload all viewing angles so mobile switching is instant
  images.forEach(item => {
    if (item?.src) {
      const pre = new Image();
      pre.src = item.src;
    }
  });

  const imgEl         = document.getElementById('lightboxImg');
  const tagEl         = document.getElementById('lightboxTag');
  const titleEl       = document.getElementById('lightboxTitle');
  const craftEl       = document.getElementById('lightboxCraft');
  const priceEl       = document.getElementById('lightboxPrice');
  const oldPriceEl    = document.getElementById('lightboxOldPrice');
  const savingsEl     = document.getElementById('lightboxSavings');
  const descEl        = document.getElementById('lightboxDesc');
  const checkoutBtn   = document.getElementById('lightboxCheckoutBtn');
  const addToBagBtn   = document.getElementById('lightboxAddToBagBtn');
  const bagBtnText    = document.getElementById('lightboxBagBtnText');
  const igBtn         = document.getElementById('lightboxIgBtn');
  const angleTextEl   = document.getElementById('lightboxAngleText');

  if (imgEl && images[0]) {
    imgEl.src = images[0].src;
    imgEl.alt = (data.name || 'Handloom Saree') + ' - ' + images[0].label;
    imgEl.style.opacity = '1';
  }

  if (angleTextEl && images[0]) {
    angleTextEl.textContent = `VIEW 1 OF ${images.length}: ${images[0].label.toUpperCase()}`;
  }

  renderLightboxThumbnails();

  if (tagEl) {
    tagEl.textContent = data.tag || 'MASTER WEAVE';
  }

  if (titleEl) {
    titleEl.textContent = (data.name || 'Pure Handloom Saree').toUpperCase();
  }

  if (craftEl) {
    craftEl.textContent = data.craft || (data.collection ? data.collection.toUpperCase() + ' HANDLOOM' : 'PURE PIT-LOOM HANDLOOM SILK');
  }

  const sPrice = (data.price !== undefined && data.price !== null && data.price !== '') ? Number(data.price) : null;
  const sOrig  = (data.originalPrice !== undefined && data.originalPrice !== null && data.originalPrice !== '') ? Number(data.originalPrice) : null;

  if (priceEl) {
    priceEl.textContent = sPrice ? `₹${sPrice.toLocaleString('en-IN')}` : 'Artisan Direct';
  }

  if (oldPriceEl) {
    if (sOrig && sPrice && sOrig > sPrice) {
      oldPriceEl.textContent = `₹${sOrig.toLocaleString('en-IN')}`;
      oldPriceEl.style.display = 'inline-block';
    } else {
      oldPriceEl.textContent = '';
      oldPriceEl.style.display = 'none';
    }
  }

  if (savingsEl) {
    if (sOrig && sPrice && sOrig > sPrice) {
      const saved = sOrig - sPrice;
      savingsEl.innerHTML = `<i class="fa-solid fa-tag"></i> Direct Weaver Price — You Save ₹${saved.toLocaleString('en-IN')} vs Boutiques`;
      savingsEl.style.display = 'inline-flex';
    } else {
      savingsEl.innerHTML = `<i class="fa-solid fa-medal"></i> Direct From Pit Looms · 100% Pure Silk Mark`;
      savingsEl.style.display = 'inline-flex';
    }
  }

  if (descEl) {
    descEl.innerHTML = renderDescriptionMarkdown(
      data.description || 'Authentic pure handloom silk saree handcrafted on traditional pit looms by our Padmashalli master weavers with certified silk threads and tested zari.'
    );
  }

  if (checkoutBtn) {
    checkoutBtn.onclick = () => checkoutSareeWhatsApp(data.name, data.price, data.originalPrice);
  }

  if (addToBagBtn) {
    const inBag = isItemInBag(data.id || data.name);
    if (bagBtnText) {
      bagBtnText.textContent = inBag ? '✓ IN YOUR WEAVER\'S BAG' : '🛍️ ADD TO BAG / CART';
    }
    addToBagBtn.classList.toggle('in-bag', inBag);

    addToBagBtn.onclick = () => {
      addToBag(data);
      if (bagBtnText) {
        bagBtnText.textContent = '✓ IN YOUR WEAVER\'S BAG';
      }
      addToBagBtn.classList.add('in-bag');
    };
  }

  if (igBtn) {
    igBtn.onclick = () => enquireSareeInstagram(data.name);
  }

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

/**
 * Close Saree Lightbox Modal
 */
function closeSareeLightbox() {
  const modal = document.getElementById('sareeLightboxModal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

window.openSareeModal = openSareeModal;
window.closeSareeLightbox = closeSareeLightbox;
window.getSareeImages = getSareeImages;

/**
 * Setup listeners for modal close (backdrop click, escape key, button click, arrow navigation)
 */
function setupLightboxListeners() {
  const modal = document.getElementById('sareeLightboxModal');
  const closeBtn = document.getElementById('closeLightboxBtn');
  if (!modal) return;

  if (closeBtn) {
    closeBtn.addEventListener('click', closeSareeLightbox);
  }

  // Backdrop click closes modal
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeSareeLightbox();
    }
  });

  // Mobile Touch Swipe & Tap-to-Zoom inside Lightbox photo container
  const imgBox = document.getElementById('lightboxImgContainer') || modal.querySelector('.lightbox-img-container');
  const mainImg = document.getElementById('lightboxImg');
  if (imgBox) {
    let swipeStartX = 0;
    let swipeStartY = 0;
    let didSwipe = false;
    imgBox.addEventListener('touchstart', (e) => {
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
      didSwipe = false;
    }, { passive: true });
    imgBox.addEventListener('touchend', (e) => {
      if (!window._currentLightboxImages || window._currentLightboxImages.length <= 1) return;
      const dx = swipeStartX - e.changedTouches[0].clientX;
      const dy = swipeStartY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        didSwipe = true;
        if (dx > 0) lightboxNextImage();
        else lightboxPrevImage();
      }
    }, { passive: true });
    if (mainImg) {
      mainImg.addEventListener('click', () => {
        if (didSwipe) { didSwipe = false; return; }
        toggleLightboxZoom();
      });
    }
  }

  // ESC key closes modal or drawers, Left/Right arrow cycles lightbox photos
  document.addEventListener('keydown', (e) => {
    if (modal.classList.contains('active')) {
      if (e.key === 'ArrowLeft') {
        lightboxPrevImage();
        return;
      } else if (e.key === 'ArrowRight') {
        lightboxNextImage();
        return;
      }
    }
    if (e.key === 'Escape') {
      if (modal.classList.contains('active')) closeSareeLightbox();
      closeBagDrawer();
      closeNavDrawer();
    }
  });
}


/* ============================================================
   WEAVER'S SHOPPING BAG / CART SYSTEM
   ============================================================ */
window._sareeBag = [];

function initBagSystem() {
  try {
    const saved = localStorage.getItem('gs_sarees_bag');
    window._sareeBag = saved ? JSON.parse(saved) : [];
  } catch (e) {
    window._sareeBag = [];
  }
  updateBagUI();
}

function saveBag() {
  try {
    localStorage.setItem('gs_sarees_bag', JSON.stringify(window._sareeBag));
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }
  updateBagUI();
}

function isItemInBag(idOrName) {
  if (!idOrName) return false;
  return window._sareeBag.some(it => it.id === idOrName || it.name === idOrName);
}

function addToBag(item) {
  if (!item || !item.name) return;
  const itemId = item.id || item.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  
  const existing = window._sareeBag.find(it => it.id === itemId || it.name === item.name);
  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1;
  } else {
    window._sareeBag.push({
      id: itemId,
      name: item.name,
      price: (item.price !== undefined && item.price !== null && item.price !== '') ? Number(item.price) : 0,
      originalPrice: (item.originalPrice !== undefined && item.originalPrice !== null && item.originalPrice !== '') ? Number(item.originalPrice) : null,
      imageUrl: normalizeStorefrontImageUrl(item.imageUrl) || 'images/hero_banner.jpg',
      craft: item.craft || 'Pure Handloom Silk',
      quantity: 1
    });
  }

  saveBag();
  showBagToast(`✨ Added "${item.name}" to your Weaver's Bag!`);
}

function removeFromBag(id) {
  window._sareeBag = window._sareeBag.filter(it => it.id !== id);
  saveBag();
}

function updateBagQuantity(id, delta) {
  const item = window._sareeBag.find(it => it.id === id);
  if (!item) return;

  item.quantity = (item.quantity || 1) + delta;
  if (item.quantity <= 0) {
    removeFromBag(id);
  } else {
    saveBag();
  }
}

function clearBag() {
  if (!window._sareeBag.length) return;
  if (confirm("Are you sure you want to clear your Weaver's Bag?")) {
    window._sareeBag = [];
    saveBag();
  }
}

function getBagTotals() {
  let count = 0;
  let totalCurrent = 0;
  let totalOriginal = 0;

  window._sareeBag.forEach(item => {
    const qty = item.quantity || 1;
    count += qty;
    const price = Number(item.price) || 0;
    totalCurrent += price * qty;
    const orig = (item.originalPrice && Number(item.originalPrice) > price) ? Number(item.originalPrice) : price;
    totalOriginal += orig * qty;
  });

  const totalSavings = Math.max(0, totalOriginal - totalCurrent);
  return { count, totalCurrent, totalOriginal, totalSavings };
}

function updateBagUI() {
  const totals = getBagTotals();
  
  // Badges
  const navBadge    = document.getElementById('navBagCount');
  const mobBadge    = document.getElementById('mobBagCount');
  const drawerBadge = document.getElementById('drawerBagCount');

  [navBadge, mobBadge, drawerBadge].forEach(badge => {
    if (badge) {
      badge.textContent = totals.count;
      badge.classList.add('bounce');
      setTimeout(() => badge.classList.remove('bounce'), 300);
    }
  });

  // Card button states
  document.querySelectorAll('[id^="bag-btn-"]').forEach(btn => {
    const id = btn.id.replace('bag-btn-', '');
    const inBag = window._sareeBag.find(it => it.id === id);
    if (inBag) {
      btn.innerHTML = `<i class="fa-solid fa-check"></i> IN BAG (${inBag.quantity})`;
      btn.classList.add('in-bag');
    } else {
      btn.innerHTML = `<i class="fa-solid fa-bag-shopping"></i> ADD TO BAG`;
      btn.classList.remove('in-bag');
    }
  });

  // Overlay bag button states
  document.querySelectorAll('[id^="overlay-bag-btn-"]').forEach(btn => {
    const id = btn.id.replace('overlay-bag-btn-', '');
    const inBag = window._sareeBag.find(it => it.id === id);
    if (inBag) {
      btn.innerHTML = `<i class="fa-solid fa-check"></i> IN BAG (${inBag.quantity})`;
    } else {
      btn.innerHTML = `<i class="fa-solid fa-bag-shopping"></i> ADD TO BAG`;
    }
  });

  renderBag();
}

function renderBag() {
  const listEl   = document.getElementById('bagItemsList');
  const emptyEl  = document.getElementById('bagEmptyState');
  const footerEl = document.getElementById('bagFooter');
  if (!listEl) return;

  const totals = getBagTotals();

  if (window._sareeBag.length === 0) {
    listEl.innerHTML = '';
    if (emptyEl) emptyEl.style.display = 'flex';
    if (footerEl) footerEl.style.display = 'none';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (footerEl) footerEl.style.display = 'flex';

  listEl.innerHTML = window._sareeBag.map(item => {
    const unitPrice = item.price ? `₹${Number(item.price).toLocaleString('en-IN')}` : 'Artisan Direct';
    const hasDiscount = item.originalPrice && Number(item.originalPrice) > Number(item.price);
    const origPrice = hasDiscount ? `₹${Number(item.originalPrice).toLocaleString('en-IN')}` : '';

    return `
      <div class="bag-item-card" data-id="${item.id}">
        <img src="${normalizeStorefrontImageUrl(item.imageUrl) || 'images/hero_banner.jpg'}" alt="${item.name}" class="bag-item-thumb" />
        <div class="bag-item-details">
          <div>
            <h4 class="bag-item-title">${item.name}</h4>
            <div class="bag-item-craft">${item.craft || 'Pure Handloom Silk'}</div>
            <div class="bag-item-pricing">
              <span class="bag-item-curr-price">${unitPrice}</span>
              ${origPrice ? `<span class="bag-item-orig-price">${origPrice}</span>` : ''}
            </div>
          </div>
          <div class="bag-item-controls">
            <div class="bag-qty-selector">
              <button onclick="updateBagQuantity('${item.id}', -1)" class="bag-qty-btn" aria-label="Decrease quantity">−</button>
              <span class="bag-qty-num">${item.quantity}</span>
              <button onclick="updateBagQuantity('${item.id}', 1)" class="bag-qty-btn" aria-label="Increase quantity">+</button>
            </div>
            <button onclick="removeFromBag('${item.id}')" class="bag-item-remove-btn" title="Remove saree">
              <i class="fa-regular fa-trash-can"></i> Remove
            </button>
          </div>
        </div>
      </div>`;
  }).join('');

  // Summary numbers
  const totalItemsEl   = document.getElementById('bagTotalItems');
  const retailTotalEl  = document.getElementById('bagRetailTotal');
  const totalAmountEl  = document.getElementById('bagTotalAmount');
  const savingsTotalEl = document.getElementById('bagSavingsTotal');
  const savingsCallout = document.getElementById('bagSavingsCallout');
  const retailRow      = document.getElementById('bagRetailRow');

  if (totalItemsEl)  totalItemsEl.textContent = `${totals.count} Saree${totals.count === 1 ? '' : 's'}`;
  if (totalAmountEl) totalAmountEl.textContent = totals.totalCurrent > 0 ? `₹${totals.totalCurrent.toLocaleString('en-IN')}` : 'Artisan Direct';

  if (totals.totalSavings > 0) {
    if (retailRow) retailRow.style.display = 'flex';
    if (retailTotalEl) retailTotalEl.textContent = `₹${(totals.totalCurrent + totals.totalSavings).toLocaleString('en-IN')}`;
    if (savingsCallout) {
      savingsCallout.style.display = 'flex';
      if (savingsTotalEl) savingsTotalEl.textContent = `₹${totals.totalSavings.toLocaleString('en-IN')}`;
    }
  } else {
    if (retailRow) retailRow.style.display = 'none';
    if (savingsCallout) savingsCallout.style.display = 'none';
  }

  const checkoutBtn = document.getElementById('btnCheckoutAllWA');
  if (checkoutBtn) {
    checkoutBtn.innerHTML = `<i class="fa-brands fa-whatsapp"></i> <span>⚡ CHECKOUT ALL (${totals.count} SAREES) ON WHATSAPP</span>`;
  }
}

function openBagDrawer() {
  const drawer   = document.getElementById('bagDrawer');
  const backdrop = document.getElementById('bagBackdrop');
  if (drawer)   drawer.classList.add('active');
  if (backdrop) backdrop.classList.add('active');
  document.body.style.overflow = 'hidden';
  renderBag();
}

function closeBagDrawer() {
  const drawer   = document.getElementById('bagDrawer');
  const backdrop = document.getElementById('bagBackdrop');
  if (drawer)   drawer.classList.remove('active');
  if (backdrop) backdrop.classList.remove('active');
  document.body.style.overflow = '';
}

function showBagToast(message) {
  const toast = document.getElementById('bagToast');
  const msgEl = document.getElementById('toastMessage');
  if (!toast) return;

  if (msgEl) msgEl.textContent = message;
  toast.classList.add('active');

  clearTimeout(window._bagToastTimer);
  window._bagToastTimer = setTimeout(() => {
    toast.classList.remove('active');
  }, 3500);
}

function checkoutBagWhatsApp() {
  if (!window._sareeBag.length) {
    alert("Your Weaver's Bag is empty. Please add sarees before checking out!");
    return;
  }

  const totals = getBagTotals();
  let itemsText = '';
  window._sareeBag.forEach((item, index) => {
    const num = index + 1;
    const unitPrice = item.price ? `₹${Number(item.price).toLocaleString('en-IN')}` : 'Artisan Direct Quote';
    const subtotal  = item.price ? `₹${(Number(item.price) * item.quantity).toLocaleString('en-IN')}` : 'Artisan Direct Quote';
    let origText = '';
    if (item.originalPrice && Number(item.originalPrice) > Number(item.price)) {
      const saved = (Number(item.originalPrice) - Number(item.price)) * item.quantity;
      origText = `\n   🏷️ ~₹${(Number(item.originalPrice) * item.quantity).toLocaleString('en-IN')}~ (Saved: ₹${saved.toLocaleString('en-IN')}!)`;
    }

    itemsText += `\n${num}️⃣ *${item.name}*\n` +
      `   • *Qty:* ${item.quantity}\n` +
      `   • *Direct Loom Price:* ${subtotal}${origText}\n`;
  });

  let savingsSection = '';
  if (totals.totalSavings > 0) {
    savingsSection = `\n🏷️ *TOTAL SAVED VS BOUTIQUES:* ₹${totals.totalSavings.toLocaleString('en-IN')}!`;
  }

  const message =
    `Namaste Master Weaver at GS Sarees Creations 🙏\n\n` +
    `🛍️ *MULTI-ITEM CHECKOUT ORDER REQUEST*\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `I would like to purchase the following ${totals.count} saree(s) directly from your family pit looms:\n` +
    itemsText +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `📦 *TOTAL ITEMS:* ${totals.count} Saree(s)\n` +
    `💰 *TOTAL DIRECT LOOM ORDER:* ₹${totals.totalCurrent.toLocaleString('en-IN')}` +
    savingsSection + `\n` +
    `💎 *Authenticity:* 100% Pure Silk Mark Pit-Loom Handloom Guarantee\n` +
    `🚚 *Delivery:* Express Pan-India Doorstep Delivery\n\n` +
    `Please confirm loom availability for these sarees and share payment QR / UPI transfer details so I can complete my order!\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

  const cleanPhone = MASTER_WEAVER_WA.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}

function enquireBagHomeTrial() {
  if (!window._sareeBag.length) {
    bookHomeVisitModal();
    return;
  }

  const names = window._sareeBag.map(it => it.name).join(', ');
  const message =
    `Namaste GS Sarees Creations 🙏\n\n` +
    `I would like to book a *Free Doorstep Saree Trial / Home Visit* (Slot 1 of our 2 Free Visits!) to see the following sarees from my bag:\n\n` +
    `🧣 *Sarees in My Bag:* ${names}\n\n` +
    `• *My Name:* \n` +
    `• *My City & Area:* \n` +
    `• *Preferred Date & Time:* \n\n` +
    `Please confirm our slot so we can experience your weaves with family at home!`;

  const cleanPhone = MASTER_WEAVER_WA.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}

/**
 * Quick Home Visit Booking via WhatsApp
 */
function bookHomeVisitModal() {
  const message = `Namaste GS Sarees Creations 🙏\n\nI would like to book a *Free Doorstep Saree Trial / Home Visit* (Slot 1 of our 2 Free Visits!):\n\n• *My Name:* \n• *My City & Area:* \n• *Preferred Date & Time:* \n• *Saree Varieties We Wish to See:* (Gadwal Pattu / Kanchipuram / Paithani / Narayanpet)\n\nPlease confirm our slot so we can experience your weaves with family at home!`;
  
  const cleanPhone = MASTER_WEAVER_WA.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
}

/**
 * Enquire Home Visit via Instagram
 */
function enquireHomeVisitInstagram() {
  const igHandle = MASTER_WEAVER_IG.replace('@', '');
  window.open(`https://instagram.com/${igHandle}`, '_blank');
}


/* ============================================================
   CONTACT FORM SUBMISSION (DUAL ACTIONS)
   ============================================================ */
function setupContactFormHandlers() {
  const btnWA = document.getElementById('btnSendWhatsApp');
  const btnIG = document.getElementById('btnSendInstagram');

  function getFormData() {
    const name    = document.getElementById('contact-name')?.value.trim() || '';
    const city    = document.getElementById('contact-city')?.value.trim() || '';
    const saree   = document.getElementById('contact-saree')?.value || 'Handloom Collection';
    const budget  = document.getElementById('contact-budget')?.value.trim() || 'Flexible';
    const message = document.getElementById('contact-message')?.value.trim() || 'Please share latest catalog and availability.';

    return { name, city, saree, budget, message };
  }

  if (btnWA) {
    btnWA.addEventListener('click', (e) => {
      e.preventDefault();
      const d = getFormData();
      if (!d.name) {
        alert('Please enter your Name before sending.');
        document.getElementById('contact-name')?.focus();
        return;
      }

      const formatted = `Namaste Master Weaver at GS Sarees Creations 🙏\n\n*Website Enquiry*\n• *Name:* ${d.name}\n• *Location:* ${d.city || 'Not specified'}\n• *Saree Variety / Service:* ${d.saree}\n• *Target Budget:* ${d.budget}\n• *Notes:* ${d.message}\n\nPlease share photos, video draping, or slot details!`;

      const cleanPhone = MASTER_WEAVER_WA.replace(/[^0-9]/g, '');
      const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(formatted)}`;
      window.open(waUrl, '_blank');
    });
  }

  if (btnIG) {
    btnIG.addEventListener('click', (e) => {
      e.preventDefault();
      const d = getFormData();
      const formatted = `Hi GS Sarees Creations! My name is ${d.name || 'Patron'}. I am looking for ${d.saree} (Budget: ${d.budget}). Notes: ${d.message}`;
      
      navigator.clipboard?.writeText(formatted);
      const igHandle = MASTER_WEAVER_IG.replace('@', '');
      alert(`Opening Instagram (@${igHandle}). Your enquiry has been copied to your clipboard so you can paste it directly in our DM!`);
      window.open(`https://instagram.com/${igHandle}`, '_blank');
    });
  }
}


/* ============================================================
   FIREBASE DYNAMIC CONTENT LOADING
   Loads sarees, testimonials, and contact settings from Firestore.
   Only activates when FIREBASE_CONFIGURED = true in firebase-config.js
   ============================================================ */
(function initFirebaseLoader() {
  if (typeof FIREBASE_CONFIGURED === 'undefined' || !FIREBASE_CONFIGURED) return;

  try {
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    loadFeaturedSarees(db);
    loadCollectionSarees(db);
    loadTestimonialsFromDB(db);
    loadContactSettings(db);
  } catch (e) {
    console.warn('Firebase loader initialization notice:', e.message);
  }
})();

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

window.sortSareesByOrder = sortSareesByOrder;

/* ——— Featured Sarees from Firebase ——— */
function loadFeaturedSarees(db) {
  db.collection('sarees')
    .where('isFeatured', '==', true)
    .get()
    .then(snapshot => {
      if (snapshot.empty) return;
      const grid = document.getElementById('featuredGrid');
      if (!grid) return;

      const featuredDocs = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .sort(sortSareesByOrder);

      grid.innerHTML = featuredDocs.map((s, i) => {
        const sareeId = s.id;
        window._sareeCatalogMap[sareeId] = s;

        const badge = s.tag || 'Master Weave';
        const safeImgUrl = normalizeStorefrontImageUrl(s.imageUrl);
        const img = safeImgUrl
          ? `<img src="${safeImgUrl}" alt="${s.name}" loading="lazy" />`
          : `<div style="width:100%;height:100%;background:linear-gradient(135deg,#4A0E17,#C5A05933);display:flex;align-items:center;justify-content:center;font-size:3rem;">🧣</div>`;

        const sPrice = (s.price !== undefined && s.price !== null && s.price !== '') ? Number(s.price) : null;
        const sOrigPrice = (s.originalPrice !== undefined && s.originalPrice !== null && s.originalPrice !== '') ? Number(s.originalPrice) : null;

        let priceHtml = '';
        if (sPrice !== null) {
          const curr = `₹${sPrice.toLocaleString('en-IN')}`;
          const old = (sOrigPrice !== null && sOrigPrice > sPrice)
            ? ` <span class="price-original">₹${sOrigPrice.toLocaleString('en-IN')}</span>`
            : '';
          priceHtml = `
            <div>
              <span class="price-label">DIRECT LOOM PRICE</span>
              <span class="price-current">${curr}</span>${old}
            </div>
            <span class="direct-pill">${(sOrigPrice !== null && sOrigPrice > sPrice) ? 'SPECIAL OFFER' : 'DIRECT LOOM'}</span>`;
        } else {
          priceHtml = `
            <div>
              <span class="price-label">DIRECT LOOM PRICE</span>
              <span class="price-current">Artisan Direct</span>
            </div>
            <span class="direct-pill">DIRECT LOOM</span>`;
        }

        const priceArg = sPrice !== null ? sPrice : 'null';
        const origPriceArg = sOrigPrice !== null ? sOrigPrice : 'null';

        return `
          <div class="featured-card reveal-up delay-${(i % 4) + 1}">
            <div class="featured-img-wrap" onclick="openSareeModal(window._sareeCatalogMap['${sareeId}'])">
              ${img}
              <div class="card-tag-pill">${badge}</div>
              <div class="multi-photo-tag"><i class="fa-solid fa-camera"></i> 3 PHOTOS</div>
            </div>
            <div class="featured-info">
              <span class="saree-craft-type">${s.collection ? s.collection.toUpperCase() + ' HANDLOOM' : 'PURE HANDLOOM'}</span>
              <h3>${s.name}</h3>
              <p>${renderInlineDescriptionMarkdown(s.description || 'Authentic pure handloom silk saree handcrafted on traditional pit looms.')}</p>
              <div class="price-row">
                ${priceHtml}
              </div>
              <div class="card-mobile-btns">
                <button onclick="checkoutSareeWhatsApp(window._sareeCatalogMap['${sareeId}'].name, ${priceArg}, ${origPriceArg})" class="btn-card-wa">
                  <i class="fa-brands fa-whatsapp"></i> ⚡ BUY NOW
                </button>
                <button onclick="addToBag(window._sareeCatalogMap['${sareeId}'])" class="btn-card-bag" id="bag-btn-${sareeId}">
                  <i class="fa-solid fa-bag-shopping"></i> ADD TO BAG
                </button>
              </div>
            </div>
          </div>`;
      }).join('');

      // Trigger scroll reveal
      grid.querySelectorAll('.reveal-up').forEach(el => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });

      updateBagUI();
    })
    .catch(e => console.warn('Featured sarees Firestore notice:', e));
}

/* ——— Collection Sarees from Firebase ——— */
function loadCollectionSarees(db) {
  db.collection('sarees').get().then(snapshot => {
    if (snapshot.empty) return;

    const allSarees = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .sort(sortSareesByOrder);

    const byCollection = { all: [], gadwal: [], kanchi: [], narayanpet: [], others: [] };
    allSarees.forEach(s => {
      window._sareeCatalogMap[s.id] = s;
      byCollection.all.push(s);
      const key = s.collection && byCollection[s.collection] ? s.collection : 'others';
      byCollection[key].push(s);
    });

    const tabAllBtn = document.getElementById('tab-all');
    if (tabAllBtn) {
      tabAllBtn.textContent = `ALL WEAVES (${allSarees.length})`;
    }

    Object.entries(byCollection).forEach(([key, sarees]) => {
      const panel = document.getElementById('panel-' + key);
      if (!panel) return;
      const grid = panel.querySelector('.collection-grid');
      if (!grid) return;

      if (!sarees.length) {
        grid.innerHTML = `
          <div style="grid-column:1/-1;text-align:center;padding:3rem 1.5rem;background:#FFFFFF;border:1px solid rgba(184,134,45,0.25);border-radius:14px;">
            <p style="font-family:var(--font-regal);color:var(--maroon-deep);font-size:1.05rem;margin-bottom:0.5rem;">NEW LOOM ARRIVALS COMING SOON IN THIS WEAVE</p>
            <p style="font-size:0.88rem;color:var(--text-muted);margin-bottom:1.1rem;">Message our master weaver on WhatsApp for live pit-loom photos &amp; custom weaving requests.</p>
            <a href="https://wa.me/${MASTER_WEAVER_WA.replace(/[^0-9]/g, '')}" target="_blank" rel="noopener" class="btn-primary" style="display:inline-flex;">ASK MASTER WEAVER</a>
          </div>`;
        return;
      }

      grid.innerHTML = sarees.map((s) => {
        const sareeId = s.id;
        const safeImgUrl = normalizeStorefrontImageUrl(s.imageUrl);
        const img = safeImgUrl
          ? `<img src="${safeImgUrl}" alt="${s.name}" loading="lazy" />`
          : `<div class="placeholder-img" style="background:#F5EFE6;display:flex;align-items:center;justify-content:center;height:100%;color:#6E1222;font-size:2rem;"><i class="fa-solid fa-ribbon"></i></div>`;

        const sPrice = (s.price !== undefined && s.price !== null && s.price !== '') ? Number(s.price) : null;
        const sOrigPrice = (s.originalPrice !== undefined && s.originalPrice !== null && s.originalPrice !== '') ? Number(s.originalPrice) : null;

        let colPriceHtml = '';
        if (sPrice !== null) {
          const curr = `₹${sPrice.toLocaleString('en-IN')}`;
          const old = (sOrigPrice !== null && sOrigPrice > sPrice)
            ? ` <span class="old-p">₹${sOrigPrice.toLocaleString('en-IN')}</span>`
            : '';
          colPriceHtml = `<div class="col-price-tag">${curr}${old}</div>`;
        } else {
          colPriceHtml = `<div class="col-price-tag">Artisan Direct</div>`;
        }

        const priceArg = sPrice !== null ? sPrice : 'null';
        const origPriceArg = sOrigPrice !== null ? sOrigPrice : 'null';

        return `
          <div class="collection-card">
            <div class="col-img-wrap" onclick="openSareeModal(window._sareeCatalogMap['${sareeId}'])">
              ${img}
              <div class="multi-photo-tag"><i class="fa-solid fa-camera"></i> 3 PHOTOS</div>
            </div>
            <div class="col-info">
              <h4>${s.name}</h4>
              <span class="col-tag">${renderInlineDescriptionMarkdown(s.description || s.tag || 'Pure Handloom Silk')}</span>
              ${colPriceHtml}
              <div class="col-actions-row">
                <button onclick="checkoutSareeWhatsApp(window._sareeCatalogMap['${sareeId}'].name, ${priceArg}, ${origPriceArg})" class="btn-col-buy">
                  <i class="fa-brands fa-whatsapp"></i> ⚡ BUY NOW
                </button>
                <button onclick="addToBag(window._sareeCatalogMap['${sareeId}'])" class="btn-col-bag" id="bag-btn-${sareeId}">
                  <i class="fa-solid fa-bag-shopping"></i> ADD TO BAG
                </button>
              </div>
            </div>
          </div>`;
      }).join('');
    });

    updateBagUI();
  }).catch(e => console.warn('Collection Firestore notice:', e));
}

/* ——— Testimonials from Firebase ——— */
function loadTestimonialsFromDB(db) {
  db.collection('testimonials').orderBy('createdAt', 'desc').limit(8).get().then(snapshot => {
    if (snapshot.empty) return;
    const track = document.getElementById('testimonialTrack');
    if (!track) return;

    track.innerHTML = snapshot.docs.map(doc => {
      const t = doc.data();
      const initial = (t.name || 'P')[0].toUpperCase();
      return `
        <div class="testimonial-card">
          <div class="stars">★★★★★</div>
          <p class="testimonial-text">"${t.text}"</p>
          <div class="testimonial-author">
            <div class="author-avatar">${initial}</div>
            <div>
              <strong>${t.name}</strong>
              <span>${t.location || 'Patron'}</span>
            </div>
          </div>
        </div>`;
    }).join('');

    setupTestimonialCarousel();
  }).catch(e => console.warn('Testimonials Firestore notice:', e));
}

/* ——— Contact Settings from Firebase ——— */
function loadContactSettings(db) {
  db.collection('settings').doc('contact').get().then(doc => {
    if (!doc.exists) return;
    const d = doc.data();

    if (d.whatsapp) {
      MASTER_WEAVER_WA = d.whatsapp;
      const waNumber = d.whatsapp.replace(/\D/g, '');
      const waHref   = `https://wa.me/${waNumber}?text=${encodeURIComponent('Namaste GS Sarees Creations! I am interested in your handloom collection.')}`;

      document.querySelectorAll('.whatsapp-float, #contactWhatsAppLink, .wa-top, .mob-wa, .hero-wa-link, .drawer-wa-btn, .wa-chip').forEach(el => {
        if (el) el.href = waHref;
      });
      const visitCallout = document.querySelector('.visit-callout-box a');
      if (visitCallout) {
        visitCallout.href = waHref;
        visitCallout.textContent = `WhatsApp ${d.whatsapp} ↗`;
      }
      const waDisplay = document.querySelector('#contactWhatsAppLink');
      if (waDisplay) waDisplay.textContent = d.whatsapp;
    }

    if (d.instagram) {
      MASTER_WEAVER_IG = d.instagram;
      const igHandle = d.instagram.replace('@', '');
      const igHref   = `https://instagram.com/${igHandle}`;

      document.querySelectorAll('#contactInstagramLink, .mob-ig, .ig-chip').forEach(el => {
        if (el) el.href = igHref;
      });
      const igDisplay = document.querySelector('#contactInstagramLink');
      if (igDisplay) igDisplay.textContent = '@' + igHandle;
    }

    if (d.email) {
      const emailEl = document.getElementById('storeEmailDisplay');
      if (emailEl) {
        emailEl.textContent = d.email;
        emailEl.href = 'mailto:' + d.email;
      }
    }

    if (d.address) {
      const addrEl = document.getElementById('storeAddressDisplay');
      if (addrEl) addrEl.textContent = d.address;
    }
  }).catch(e => console.warn('Contact settings Firestore notice:', e));
}
