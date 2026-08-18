/**
 * TÓMALLE OUTRA - Cervexería & Picoteo (O Couto, Ourense)
 * JavaScript Vanilla Moderno, PWA e Interactividad Frontend
 */

document.addEventListener('DOMContentLoaded', () => {
  initPWA();
  initHeader();
  initBusinessStatus();
  initMenu();
  initOrderTray();
  initRoulette();
  initMap();
  initReservation();
});

/* ==========================================================================
   1. PWA & Service Worker Management
   ========================================================================== */
let deferredPrompt = null;

function initPWA() {
  // Registro del Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then((reg) => {
          console.log('[PWA] Service Worker registrado con éxito:', reg.scope);
        })
        .catch((err) => {
          console.error('[PWA] Error al registrar Service Worker:', err);
        });
    });
  }

  const pwaBanner = document.getElementById('pwaBanner');
  const btnInstallPwa = document.getElementById('btnInstallPwa');
  const btnHeaderInstall = document.getElementById('btnHeaderInstall');
  const pwaClose = document.getElementById('pwaClose');
  const pwaModal = document.getElementById('pwaModal');
  const closePwaModal = document.getElementById('closePwaModal');

  // Intercepta el evento de instalación nativo
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (pwaBanner && !localStorage.getItem('pwa_dismissed')) {
      pwaBanner.classList.remove('hidden');
    }
    if (btnHeaderInstall) {
      btnHeaderInstall.style.display = 'inline-flex';
    }
  });

  // Botón de instalación
  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`[PWA] Elección del usuario: ${outcome}`);
      deferredPrompt = null;
      if (pwaBanner) pwaBanner.classList.add('hidden');
    } else {
      // Mostrar modal con instrucciones detalladas si no es instalable directamente
      if (pwaModal) pwaModal.classList.add('open');
    }
  };

  if (btnInstallPwa) btnInstallPwa.addEventListener('click', handleInstallClick);
  if (btnHeaderInstall) btnHeaderInstall.addEventListener('click', handleInstallClick);

  if (pwaClose) {
    pwaClose.addEventListener('click', () => {
      pwaBanner.classList.add('hidden');
      localStorage.setItem('pwa_dismissed', 'true');
    });
  }

  if (closePwaModal && pwaModal) {
    closePwaModal.addEventListener('click', () => pwaModal.classList.remove('open'));
    pwaModal.addEventListener('click', (e) => {
      if (e.target === pwaModal) pwaModal.classList.remove('open');
    });
  }

  // Notificación de estado Offline / Online
  const offlineBanner = document.getElementById('offlineBanner');
  const updateOnlineStatus = () => {
    if (offlineBanner) {
      if (!navigator.onLine) {
        offlineBanner.classList.add('active');
        offlineBanner.textContent = '📡 Estás en modo sin conexión. La carta y contenidos guardados siguen disponibles.';
      } else {
        offlineBanner.classList.remove('active');
      }
    }
  };

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();
}

/* ==========================================================================
   2. Header & Navegación
   ========================================================================== */
function initHeader() {
  const header = document.querySelector('.header');
  const mobileToggle = document.getElementById('mobileToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');

  // Sticky header en scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Toggle menú móvil
  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      mobileToggle.classList.toggle('open');
      navMenu.classList.toggle('open');
      document.body.style.overflow = navMenu.classList.contains('open') ? 'hidden' : '';
    });

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileToggle.classList.remove('open');
        navMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // Active link highlighter según sección visible
  const sections = document.querySelectorAll('section[id]');
  window.addEventListener('scroll', () => {
    const scrollY = window.pageYOffset + 120;
    sections.forEach(current => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop;
      const sectionId = current.getAttribute('id');
      const targetLink = document.querySelector(`.nav-link[href*="${sectionId}"]`);
      if (targetLink) {
        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
          targetLink.classList.add('active');
        } else {
          targetLink.classList.remove('active');
        }
      }
    });
  });
}

/* ==========================================================================
   3. Horario en Tiempo Real (Ourense / Hora de España)
   ========================================================================== */
function initBusinessStatus() {
  const statusPill = document.getElementById('liveStatusPill');
  const statusText = document.getElementById('liveStatusText');
  if (!statusPill || !statusText) return;

  const checkStatus = () => {
    // Horario:
    // Lunes: 12:00 a 00:00
    // Martes: CERRADO (Descanso del personal)
    // Miércoles y Jueves: 12:00 a 00:00
    // Viernes y Sábado: 12:00 a 02:30
    // Domingo: 12:30 a 23:30

    const now = new Date();
    const day = now.getDay(); // 0 = Domingo, 1 = Lunes, 2 = Martes...
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentTime = hours + minutes / 60;

    let isOpen = false;
    let message = '';

    if (day === 2) {
      // Martes
      isOpen = false;
      message = 'Cerrado hoy por descanso';
    } else if (day === 0) {
      // Domingo: 12:30 a 23:30
      if (currentTime >= 12.5 && currentTime < 23.5) {
        isOpen = true;
        message = 'Abierto hoy hasta 23:30';
      } else {
        isOpen = false;
        message = currentTime < 12.5 ? 'Abrimos hoy a las 12:30' : 'Cerrado por hoy';
      }
    } else if (day === 5 || day === 6) {
      // Viernes y Sábado: 12:00 a 02:30 (de madrugada)
      if (currentTime >= 12 || currentTime < 2.5) {
        isOpen = true;
        message = 'Abierto hoy hasta 02:30';
      } else {
        isOpen = false;
        message = 'Abrimos hoy a las 12:00';
      }
    } else {
      // Lunes, Miércoles, Jueves: 12:00 a 00:00
      if (currentTime >= 12 && currentTime < 24) {
        isOpen = true;
        message = 'Abierto hoy hasta 00:00';
      } else {
        isOpen = false;
        message = 'Abrimos hoy a las 12:00';
      }
    }

    if (isOpen) {
      statusPill.className = 'live-status-pill';
      statusText.textContent = `🟢 ${message}`;
    } else {
      statusPill.className = 'live-status-pill closed';
      statusText.textContent = `🔴 ${message}`;
    }
  };

  checkStatus();
  setInterval(checkStatus, 60000);
}

/* ==========================================================================
   4. Carta & Especialidades (Datos y Filtros)
   ========================================================================== */
const MENU_ITEMS = [
  // --- Cervezas ---
  {
    id: 'c1',
    category: 'cervezas',
    name: 'Rubia Especial de Bodega',
    price: '2.60 €',
    priceNum: 2.60,
    desc: 'Cerveza rubia sin pasteurizar directa del tanque. Servida con serpentín frío y dos dedos de crema compacta.',
    image: 'assets/images/craft-beers.jpg',
    special: true,
    tags: ['De Tirador', 'Fresca', 'Clásica']
  },
  {
    id: 'c2',
    category: 'cervezas',
    name: 'Tostada de Malta Caramelo',
    price: '2.90 €',
    priceNum: 2.90,
    desc: 'Cerveza tostada de doble malta con notas a pan horneado, frutos secos y un amargor elegante y equilibrado.',
    image: 'assets/images/craft-beers.jpg',
    special: false,
    tags: ['Tostada', 'Maltosa']
  },
  {
    id: 'c3',
    category: 'cervezas',
    name: 'IPA Artesana das Rías',
    price: '3.60 €',
    priceNum: 3.60,
    desc: 'Cerveza artesana de estilo Indian Pale Ale elaborada con lúpulos cítricos aromáticos. Amargor intenso y final refrescante.',
    image: 'assets/images/craft-beers.jpg',
    special: true,
    tags: ['Artesana', 'Lupulada', 'Cítrica']
  },
  {
    id: 'c4',
    category: 'cervezas',
    name: 'Trigo Galego & Cilantro',
    price: '3.40 €',
    priceNum: 3.40,
    desc: 'Cerveza de trigo turbia, suave y muy refrescante, con toques sutiles de piel de naranja y semillas de cilantro.',
    image: 'assets/images/craft-beers.jpg',
    special: false,
    tags: ['Trigo', 'Refrescante']
  },
  {
    id: 'c5',
    category: 'cervezas',
    name: 'Cerveza 0,0 Tostada Sin Alcohol',
    price: '2.70 €',
    priceNum: 2.70,
    desc: 'Todo el sabor tostado y cuerpo maltoso en una cerveza 100% libre de alcohol.',
    image: 'assets/images/craft-beers.jpg',
    special: false,
    tags: ['0,0 Sin Alcohol', 'Ligera']
  },
  {
    id: 'c6',
    category: 'cervezas',
    name: 'Cerveza Rubia Sin Gluten',
    price: '3.10 €',
    priceNum: 3.10,
    desc: 'Rubia dorada brillante certificada para celíacos sin renunciar al sabor auténtico de la cebada.',
    image: 'assets/images/craft-beers.jpg',
    special: false,
    tags: ['Sin Gluten 🌾', 'Apta Celíacos']
  },

  // --- Pinchos & Tapas ---
  {
    id: 'p1',
    category: 'pinchos',
    name: 'Pincho de Tortilla Melosa do Couto',
    price: '3.20 €',
    priceNum: 3.20,
    desc: 'Nuestra famosa tortilla de patata gallega con huevos de aldea y cebolla pochada a fuego lento. Textura cremosa.',
    image: 'assets/images/dish-tortilla.jpg',
    special: true,
    tags: ['Estrella ⭐', 'Vegetariano 🌱', 'Sin Gluten 🌾']
  },
  {
    id: 'p2',
    category: 'pinchos',
    name: 'Croquetas Cremosas de Lacón y Grelos',
    price: '5.50 €',
    priceNum: 5.50,
    desc: '4 unidades de croquetas artesanas con bechamel súper sedosa de lacón con grelos y crujiente de panko.',
    image: 'assets/images/dish-croquetas.jpg',
    special: true,
    tags: ['Caseras', 'Tradición']
  },
  {
    id: 'p3',
    category: 'pinchos',
    name: 'Croquetas de Boletus y Trufa',
    price: '5.50 €',
    priceNum: 5.50,
    desc: '4 unidades de croquetas vegetarianas con intenso sabor a setas silvestres y aroma a trufa negra.',
    image: 'assets/images/dish-croquetas.jpg',
    special: false,
    tags: ['Vegetariano 🌱', 'Gourmet']
  },
  {
    id: 'p4',
    category: 'pinchos',
    name: 'Pimientos de Padrón Fritos',
    price: '4.80 €',
    priceNum: 4.80,
    desc: 'Unos pican y otros no. Fritos al momento en aceite de oliva virgen y sazonados con flor de sal marina.',
    image: 'assets/images/tapas-spread.jpg',
    special: false,
    tags: ['Vegetariano 🌱', 'Vegano', 'Sin Gluten 🌾']
  },
  {
    id: 'p5',
    category: 'pinchos',
    name: 'Empanada Gallega del Día',
    price: '3.50 €',
    priceNum: 3.50,
    desc: 'Ración de empanada tradicional elaborada cada mañana con masa hojaldrada crujiente (consultar relleno del día).',
    image: 'assets/images/tapas-spread.jpg',
    special: false,
    tags: ['Receta Tradicional']
  },

  // --- Tostas de Pan de Cea ---
  {
    id: 't1',
    category: 'tostas',
    name: 'Tosta de Lacón y Queso O Cebreiro Fundido',
    price: '6.20 €',
    priceNum: 6.20,
    desc: 'Generosa tosta de hogaza de Pan de Cea con lacón braseado caliente, queso O Cebreiro D.O.P. fundido y pimentón de la Vera.',
    image: 'assets/images/dish-tostas.jpg',
    special: true,
    tags: ['Especialidad ⭐', 'Pan de Cea']
  },
  {
    id: 't2',
    category: 'tostas',
    name: 'Tosta Huerta & Queso Arzúa-Ulloa',
    price: '5.80 €',
    priceNum: 5.80,
    desc: 'Verduras asadas a la brasa (berenjena, pimientos y calabacín) gratinadas con queso cremoso Arzúa-Ulloa.',
    image: 'assets/images/dish-tostas.jpg',
    special: false,
    tags: ['Vegetariano 🌱', 'Pan de Cea']
  },
  {
    id: 't3',
    category: 'tostas',
    name: 'Tosta de Sardina Ahumada y Tomate Confitado',
    price: '6.50 €',
    priceNum: 6.50,
    desc: 'Lomos de sardina ahumada del Atlántico sobre base de tomate dulce confitado y aceite de albahaca fresca.',
    image: 'assets/images/dish-tostas.jpg',
    special: false,
    tags: ['Del Mar', 'Pan de Cea']
  },

  // --- Tablas & Raciones ---
  {
    id: 'r1',
    category: 'raciones',
    name: 'Tabla de Quesos Gallegos D.O.P.',
    price: '12.50 €',
    priceNum: 12.50,
    desc: 'Selección de cuatro joyas queseras: Arzúa-Ulloa, San Simón da Costa ahumado, Queso Tetilla y O Cebreiro, con nueces y uvas.',
    image: 'assets/images/dish-tabla.jpg',
    special: true,
    tags: ['Vegetariano 🌱', 'Para Compartir', 'Sin Gluten 🌾']
  },
  {
    id: 'r2',
    category: 'raciones',
    name: 'Tabla de Embutidos Artesanos de Ourense',
    price: '13.00 €',
    priceNum: 13.00,
    desc: 'Chorizo curado al humo de roble, salchichón de aldea, lomo embuchado y jamón de bellota con picos artesanos.',
    image: 'assets/images/dish-tabla.jpg',
    special: false,
    tags: ['Para Compartir', 'Producto Local']
  },
  {
    id: 'r3',
    category: 'raciones',
    name: 'Pulpo á Feira con Cachelos',
    price: '15.50 €',
    priceNum: 15.50,
    desc: 'Pulpo tierno cortado a tijera servido en plato de madera sobre patatas gallegas cocidas, pimentón agridulce y AOVE.',
    image: 'assets/images/dish-pulpo.jpg',
    special: true,
    tags: ['Recomendación Chef ⭐', 'Sin Gluten 🌾']
  },
  {
    id: 'r4',
    category: 'raciones',
    name: 'Zorza Gallega con Patatas Fritas Caseras',
    price: '9.50 €',
    priceNum: 9.50,
    desc: 'Carne magra de cerdo adobada con pimentón, ajo y orégano, salteada a fuego vivo y servida con patatas del Couto.',
    image: 'assets/images/tapas-spread.jpg',
    special: false,
    tags: ['Toque Picante 🌶️', 'Sin Gluten 🌾']
  },

  // --- Vinos & Vermús ---
  {
    id: 'v1',
    category: 'vinos',
    name: 'Copa de Ribeiro Blanco de Colleiteiro',
    price: '2.50 €',
    priceNum: 2.50,
    desc: 'Vino blanco joven de Treixadura, Torrontés y Loureira. Fresco, afrutado y floral.',
    image: 'assets/images/bar-ambience.jpg',
    special: true,
    tags: ['D.O. Ribeiro', 'Blanco']
  },
  {
    id: 'v2',
    category: 'vinos',
    name: 'Copa de Mencía de Ribeira Sacra',
    price: '2.80 €',
    priceNum: 2.80,
    desc: 'Tinto criado en laderas heroicas del Sil. Notas de frutos rojos, regaliz y mineralidad.',
    image: 'assets/images/bar-ambience.jpg',
    special: false,
    tags: ['D.O. Ribeira Sacra', 'Tinto']
  },
  {
    id: 'v3',
    category: 'vinos',
    name: 'Vermú Rojo Gallego con Sifón y Cítrico',
    price: '3.00 €',
    priceNum: 3.00,
    desc: 'Vermú artesanal macerado con botánicos gallegos, servido con rodaja de naranja, aceituna y chorrito de sifón.',
    image: 'assets/images/bar-ambience.jpg',
    special: false,
    tags: ['Hora del Vermú', 'Aperitivo']
  }
];

function initMenu() {
  const menuGrid = document.getElementById('menuGrid');
  const categoryTabs = document.querySelectorAll('.category-tab');
  const searchInput = document.getElementById('menuSearchInput');

  let currentCategory = 'todas';
  let searchTerm = '';

  const renderMenu = () => {
    if (!menuGrid) return;

    const filtered = MENU_ITEMS.filter(item => {
      const matchesCategory = 
        currentCategory === 'todas' || 
        item.category === currentCategory ||
        (currentCategory === 'veggie' && item.tags.some(t => t.toLowerCase().includes('vegetariano') || t.toLowerCase().includes('vegano'))) ||
        (currentCategory === 'singluten' && item.tags.some(t => t.toLowerCase().includes('sin gluten')));

      const matchesSearch = 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
      menuGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
          <div style="font-size: 3rem; margin-bottom: 12px;">🍺❓</div>
          <h3 style="color: var(--amber-400); margin-bottom: 8px;">No encontramos ningún plato o bebida</h3>
          <p>Prueba con otra palabra o selecciona "Ver Todas" en las pestañas.</p>
        </div>
      `;
      return;
    }

    menuGrid.innerHTML = filtered.map(item => `
      <article class="menu-card" data-id="${item.id}">
        <div class="menu-card-img-wrap">
          <img src="${item.image}" alt="${item.name}" class="menu-card-img" loading="lazy" width="400" height="200">
          ${item.special ? `<span class="menu-badge-special">⭐ Especialidad</span>` : ''}
        </div>
        <div class="menu-card-body">
          <div class="menu-card-header">
            <h3 class="menu-item-title">${item.name}</h3>
            <span class="menu-item-price">${item.price}</span>
          </div>
          <p class="menu-item-desc">${item.desc}</p>
          <div class="menu-card-footer">
            <div class="menu-tags">
              ${item.tags.map(tag => {
                let tagClass = 'diet-tag';
                if (tag.includes('🌱')) tagClass += ' veggie';
                if (tag.includes('🌾')) tagClass += ' glutenfree';
                if (tag.includes('🌶️')) tagClass += ' spicy';
                return `<span class="${tagClass}">${tag}</span>`;
              }).join('')}
            </div>
            <button class="btn-add-tray" title="Añadir a mi ronda" data-id="${item.id}" aria-label="Añadir ${item.name} a la ronda">
              +
            </button>
          </div>
        </div>
      </article>
    `).join('');

    // Asignar eventos de añadir a comanda
    menuGrid.querySelectorAll('.btn-add-tray').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        addItemToTray(id);
      });
    });
  };

  // Eventos de Tabs
  categoryTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      categoryTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentCategory = tab.getAttribute('data-category');
      renderMenu();
    });
  });

  // Evento de búsqueda en tiempo real
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchTerm = e.target.value.trim();
      renderMenu();
    });
  }

  renderMenu();
}

/* ==========================================================================
   5. Bandeja de Pedido / Ronda de Amigos ("Mi Comanda")
   ========================================================================== */
const trayState = {
  items: {} // { itemId: quantity }
};

function addItemToTray(id) {
  trayState.items[id] = (trayState.items[id] || 0) + 1;
  updateTrayUI();
  playTavernBeep(520, 0.08); // Sonido sutil al añadir
}

function removeItemFromTray(id) {
  if (trayState.items[id] > 1) {
    trayState.items[id]--;
  } else {
    delete trayState.items[id];
  }
  updateTrayUI();
}

function updateTrayUI() {
  const trayBar = document.getElementById('orderTrayBar');
  const trayCount = document.getElementById('trayCount');
  const trayTotal = document.getElementById('trayTotal');
  const modalContent = document.getElementById('trayModalList');
  const modalSubtotal = document.getElementById('trayModalSubtotal');

  let totalItems = 0;
  let totalPrice = 0;

  for (const [id, qty] of Object.entries(trayState.items)) {
    const item = MENU_ITEMS.find(m => m.id === id);
    if (item) {
      totalItems += qty;
      totalPrice += item.priceNum * qty;
    }
  }

  if (totalItems > 0) {
    trayBar.classList.add('visible');
    trayCount.textContent = `${totalItems} ${totalItems === 1 ? 'artículo' : 'artículos'}`;
    trayTotal.textContent = `${totalPrice.toFixed(2)} €`;
  } else {
    trayBar.classList.remove('visible');
  }

  // Actualizar contenido del modal
  if (modalContent && modalSubtotal) {
    modalSubtotal.textContent = `${totalPrice.toFixed(2)} €`;
    if (totalItems === 0) {
      modalContent.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px;">Tu ronda está vacía. Añade pinchos o cervezas desde la carta.</p>';
    } else {
      modalContent.innerHTML = Object.entries(trayState.items).map(([id, qty]) => {
        const item = MENU_ITEMS.find(m => m.id === id);
        if (!item) return '';
        return `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.06);">
            <div>
              <strong style="color: #fff; font-size: 0.95rem;">${item.name}</strong>
              <div style="font-size: 0.8rem; color: var(--amber-400);">${item.price} ud.</div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <button class="btn-qty" data-action="dec" data-id="${id}" style="width: 28px; height: 28px; border-radius: 50%; background: rgba(255,255,255,0.1); color:#fff; display:flex; align-items:center; justify-content:center;">-</button>
              <span style="font-weight: 700; min-width: 18px; text-align: center;">${qty}</span>
              <button class="btn-qty" data-action="inc" data-id="${id}" style="width: 28px; height: 28px; border-radius: 50%; background: var(--amber-500); color:#120d09; font-weight:700; display:flex; align-items:center; justify-content:center;">+</button>
            </div>
          </div>
        `;
      }).join('');

      modalContent.querySelectorAll('.btn-qty').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const action = e.currentTarget.getAttribute('data-action');
          const id = e.currentTarget.getAttribute('data-id');
          if (action === 'inc') addItemToTray(id);
          if (action === 'dec') removeItemFromTray(id);
        });
      });
    }
  }
}

function initOrderTray() {
  const trayBar = document.getElementById('orderTrayBar');
  const trayModal = document.getElementById('trayModal');
  const closeTrayModal = document.getElementById('closeTrayModal');
  const btnShareWhatsapp = document.getElementById('btnShareWhatsapp');
  const btnClearTray = document.getElementById('btnClearTray');

  if (trayBar && trayModal) {
    trayBar.addEventListener('click', () => {
      trayModal.classList.add('open');
    });
  }

  if (closeTrayModal && trayModal) {
    closeTrayModal.addEventListener('click', () => trayModal.classList.remove('open'));
    trayModal.addEventListener('click', (e) => {
      if (e.target === trayModal) trayModal.classList.remove('open');
    });
  }

  if (btnClearTray) {
    btnClearTray.addEventListener('click', () => {
      trayState.items = {};
      updateTrayUI();
      if (trayModal) trayModal.classList.remove('open');
    });
  }

  if (btnShareWhatsapp) {
    btnShareWhatsapp.addEventListener('click', () => {
      let text = '🍻 *Ronda en Tómalle outra (O Couto, Ourense):*\n\n';
      let total = 0;
      for (const [id, qty] of Object.entries(trayState.items)) {
        const item = MENU_ITEMS.find(m => m.id === id);
        if (item) {
          text += `• ${qty}x ${item.name} (${(item.priceNum * qty).toFixed(2)} €)\n`;
          total += item.priceNum * qty;
        }
      }
      text += `\n💰 *Total estimado:* ${total.toFixed(2)} €\n📍 ¡Nos vemos en Tómalle outra!`;
      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
    });
  }
}

/* ==========================================================================
   6. A Ruleta do Picoteo (Recomendador con Audio Sintetizado)
   ========================================================================== */
const PAIRINGS = [
  {
    mood: 'tardeo',
    badge: 'Tardeo Clásico do Couto',
    title: 'La Ronda Perfecta de las 7',
    beer: 'Rubia Especial de Bodega',
    dish: 'Pincho de Tortilla Melosa',
    toast: '«¡Salud e forza ó canicho, que a vida son dous días!»'
  },
  {
    mood: 'tardeo',
    badge: 'Frescura Rías Baixas',
    title: 'Maridaje Marinero y Cítrico',
    beer: 'IPA Artesana das Rías',
    dish: 'Tosta de Sardina Ahumada',
    toast: '«¡O que ten sede bebe, e o que non... tómalle outra!»'
  },
  {
    mood: 'fambre',
    badge: 'Fambre Voraz Gallega',
    title: 'Poder Ourensano Indomable',
    beer: 'Tostada de Malta Caramelo',
    dish: 'Pulpo á Feira con Cachelos + Tosta de Lacón',
    toast: '«¡Con pan e viño ándase o camiño, pero con cervexa e polbo moito mellor!»'
  },
  {
    mood: 'fambre',
    badge: 'Contundencia da Terra',
    title: 'El Dúo Callejero Insuperable',
    beer: 'Rubia Especial de Bodega (Xerra)',
    dish: 'Zorza Gallega con Patatas + Croquetas de Lacón',
    toast: '«¡Na barra do Couto non hai pena que aguante tres rondas!»'
  },
  {
    mood: 'veggie',
    badge: 'Opción 100% Verde & Sabrosa',
    title: 'Fusión Huerta & Queso Gallego',
    beer: 'Trigo Galego & Cilantro',
    dish: 'Tosta Huerta & Queso Arzúa + Pimientos de Padrón',
    toast: '«¡A horta de Galicia na boca e o vaso sempre cheo!»'
  },
  {
    mood: 'veggie',
    badge: 'Capricho Gourmet Micológico',
    title: 'Aroma de Bosque y Crema',
    beer: 'Cerveza Rubia Sin Gluten',
    dish: 'Croquetas de Boletus y Trufa + Tabla de Quesos D.O.P.',
    toast: '«¡Ben aventurados os que teñen queixo, porque deles é o reino da taberna!»'
  },
  {
    mood: 'cata',
    badge: 'Experiencia Cervecera',
    title: 'Viaje de Lúpulo y Malteado',
    beer: 'Doble Cata: IPA Artesana + Tostada de Malta',
    dish: 'Tabla de Quesos Gallegos D.O.P. con Nueces',
    toast: '«¡Amargo o lúpulo, doce a malta e inmortal a amizade!»'
  }
];

function initRoulette() {
  const moodBtns = document.querySelectorAll('.mood-btn');
  const btnSpin = document.getElementById('btnSpinRoulette');
  const rouletteBox = document.getElementById('rouletteBox');
  const roulettePlaceholder = document.getElementById('roulettePlaceholder');
  const pairingResult = document.getElementById('pairingResult');

  let selectedMood = 'tardeo';

  moodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      moodBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedMood = btn.getAttribute('data-mood');
    });
  });

  if (btnSpin && rouletteBox) {
    btnSpin.addEventListener('click', () => {
      btnSpin.disabled = true;
      roulettePlaceholder.style.display = 'none';
      pairingResult.classList.remove('active');
      rouletteBox.classList.add('spinning');

      // Efectos de sonido de giro
      let spinTicks = 0;
      const spinInterval = setInterval(() => {
        playTavernBeep(300 + spinTicks * 40, 0.05);
        spinTicks++;
        if (spinTicks > 8) {
          clearInterval(spinInterval);
        }
      }, 120);

      setTimeout(() => {
        rouletteBox.classList.remove('spinning');
        btnSpin.disabled = false;

        // Filtrar según mood
        const pool = PAIRINGS.filter(p => p.mood === selectedMood || selectedMood === 'todos');
        const chosen = pool[Math.floor(Math.random() * pool.length)] || PAIRINGS[0];

        // Rellenar datos
        document.getElementById('pairingBadge').textContent = chosen.badge;
        document.getElementById('pairingTitle').textContent = chosen.title;
        document.getElementById('pairingBeer').textContent = `🍺 ${chosen.beer}`;
        document.getElementById('pairingDish').textContent = `🍢 ${chosen.dish}`;
        document.getElementById('pairingToast').textContent = chosen.toast;

        pairingResult.classList.add('active');
        playCelebrationChime();
      }, 1200);
    });
  }
}

// Generador de audio sintetizado con Web Audio API (cero dependencias externas)
function playTavernBeep(freq = 440, duration = 0.1) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Ignorar si el usuario no ha interactuado aún
  }
}

function playCelebrationChime() {
  try {
    const notes = [523.25, 659.25, 783.99, 1046.50]; // Acorde C mayor brillante
    notes.forEach((freq, idx) => {
      setTimeout(() => playTavernBeep(freq, 0.25), idx * 70);
    });
  } catch (e) {}
}

/* ==========================================================================
   7. Mapa Interactivo Leaflet (O Couto, Ourense)
   ========================================================================== */
function initMap() {
  const mapElement = document.getElementById('map');
  if (!mapElement || typeof L === 'undefined') return;

  // Coordenadas en O Couto, Ourense (España)
  const coutoCoords = [42.3421, -7.8768];

  try {
    const map = L.map('map', {
      center: coutoCoords,
      zoom: 16,
      scrollWheelZoom: false
    });

    // Capa de teselas con estilo oscuro y cálido (CartoDB Dark Matter)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    // Icono personalizado cervecero
    const customIcon = L.divIcon({
      className: 'custom-map-pin',
      html: '🍺',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -22]
    });

    const marker = L.marker(coutoCoords, { icon: customIcon }).addTo(map);

    const popupHtml = `
      <div style="font-family: inherit; padding: 6px; text-align: center;">
        <strong style="color: #f59e0b; font-size: 1.1rem; display: block; margin-bottom: 4px;">Tómalle outra</strong>
        <p style="font-size: 0.85rem; margin-bottom: 8px; color: #ddd;">Rúa Ervedelo, 48 · O Couto<br>32002 Ourense (Galicia)</p>
        <a href="https://www.google.com/maps/dir/?api=1&destination=42.3421,-7.8768" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #d97706; color: #120d09; font-weight: 700; font-size: 0.8rem; padding: 6px 12px; border-radius: 20px; text-decoration: none;">
          📍 Cómo Llegar
        </a>
      </div>
    `;

    marker.bindPopup(popupHtml).openPopup();
  } catch (err) {
    console.warn('[Mapa] No se pudo cargar Leaflet dinámicamente:', err);
  }
}

/* ==========================================================================
   8. Formulario y Modal de Reserva
   ========================================================================== */
function initReservation() {
  const form = document.getElementById('reservationForm');
  const resModal = document.getElementById('resConfirmModal');
  const closeResModal = document.getElementById('closeResModal');

  if (!form) return;

  // Establecer fecha mínima como hoy
  const dateInput = document.getElementById('resDate');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('resName').value;
    const phone = document.getElementById('resPhone').value;
    const date = document.getElementById('resDate').value;
    const time = document.getElementById('resTime').value;
    const people = document.getElementById('resPeople').value;
    const zone = document.getElementById('resZone').value;

    const refCode = 'TO-' + Math.floor(1000 + Math.random() * 9000);

    // Rellenar modal
    document.getElementById('confName').textContent = name;
    document.getElementById('confPhone').textContent = phone;
    document.getElementById('confDateTime').textContent = `${date} a las ${time}`;
    document.getElementById('confPeople').textContent = `${people} personas (${zone})`;
    document.getElementById('confRefCode').textContent = refCode;

    // Enlace de WhatsApp con datos de reserva
    const btnResWhatsapp = document.getElementById('btnResWhatsapp');
    if (btnResWhatsapp) {
      const msg = `🍻 *Hola Tómalle outra:* Deseo confirmar mi reserva con código *${refCode}* a nombre de ${name} para ${people} personas el día ${date} a las ${time} en la zona de ${zone}.`;
      btnResWhatsapp.href = `https://wa.me/34988000000?text=${encodeURIComponent(msg)}`;
    }

    if (resModal) resModal.classList.add('open');
    form.reset();
    playCelebrationChime();
  });

  if (closeResModal && resModal) {
    closeResModal.addEventListener('click', () => resModal.classList.remove('open'));
    resModal.addEventListener('click', (e) => {
      if (e.target === resModal) resModal.classList.remove('open');
    });
  }
}
