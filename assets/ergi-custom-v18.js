(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /*
   * Each scoop owns a separate visual zone. The elements are queried again on
   * every update because the page runtime can replace the original markup
   * during hydration. This prevents all six scoops from falling back to 0/0.
   */
  const desktopSlots = [
    [3, 7], [36, 0], [70, 9], [12, 56], [44, 58], [76, 51]
  ];
  const mobileSlots = [
    [3, 3], [63, 0], [14, 37], [61, 35], [2, 74], [63, 72]
  ];
  const directions = [
    [-1, -.7, -8], [.8, -1, 7], [-.7, .8, -6],
    [1, .65, 8], [-.8, .9, -7], [.7, -.8, 6]
  ];
  let ticking = false;

  const getParts = () => ({
    gelato: document.querySelector('.gelato'),
    scoops: [...document.querySelectorAll('.gelato .scoop')]
  });

  const setPlaces = () => {
    const { scoops } = getParts();
    if (!scoops.length) return;
    const slots = innerWidth <= 800 ? mobileSlots : desktopSlots;
    scoops.forEach((scoop, index) => {
      const [left, top] = slots[index % slots.length];
      scoop.style.setProperty('--slot-left', `${left}%`);
      scoop.style.setProperty('--slot-top', `${top}%`);
    });
  };

  const update = () => {
    const { gelato, scoops } = getParts();
    if (!gelato || !scoops.length) {
      ticking = false;
      return;
    }
    setPlaces();
    const rect = gelato.getBoundingClientRect();
    const viewport = innerHeight || 800;
    const progress = Math.max(-1, Math.min(1, (viewport * 0.5 - (rect.top + rect.height * 0.5)) / (viewport * 0.78)));
    const isMobile = innerWidth <= 800;
    const xTravel = isMobile ? 4 : 18;
    const yTravel = isMobile ? 5 : 17;
    const waveX = isMobile ? 2 : 3;
    const waveY = isMobile ? 2.5 : 4;
    scoops.forEach((scoop, index) => {
      const [dx, dy, rotation] = directions[index % directions.length];
      const wave = Math.sin(progress * Math.PI * 3.2 + index * 1.27);
      const counterWave = Math.cos(progress * Math.PI * 2.4 + index * .83);
      scoop.style.setProperty('--scroll-x', `${(progress * dx * xTravel + wave * waveX).toFixed(2)}px`);
      scoop.style.setProperty('--scroll-y', `${(progress * dy * yTravel + counterWave * waveY).toFixed(2)}px`);
      scoop.style.setProperty('--scroll-r', `${(progress * rotation + wave * 2.5).toFixed(2)}deg`);
    });
    ticking = false;
  };

  setPlaces();
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  addEventListener('resize', () => {
    setPlaces();
    update();
  }, { passive: true });

  const root = document.querySelector('main') || document.body;
  const observer = new MutationObserver(() => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  });
  observer.observe(root, { childList: true, subtree: true });
  addEventListener('pagehide', () => observer.disconnect(), { once: true });

  setTimeout(update, 250);
  setTimeout(update, 900);
  setTimeout(update, 1900);
  update();
})();

/* Krepa menu and seamless right-to-left photo showcase. */
(() => {
  const buildCrepeSection = () => {
    if (document.querySelector('.crepe-section')) return;
    const coffeeSection = document.querySelector('.coffee-section');
    if (!coffeeSection) return;

    const photos = [
      ['crepe-showcase-01.jpg', 'Krepë e freskët e përgatitur në Ergi'],
      ['crepe-showcase-02.jpg', 'Krepë me karamel dhe fruta pylli'],
      ['crepe-showcase-03.jpg', 'Krepë me çokollatë dhe fruta'],
      ['crepe-showcase-04.jpg', 'Krepë me çokollatë, fruta dhe biskota']
    ];
    const items = [
      'Nutella',
      'Çokollatë e bardhë',
      'Çokollatë e zezë',
      'Caramel & fruta pylli',
      'Lotus'
    ];

    const section = document.createElement('section');
    section.className = 'crepe-section section-pad';
    section.id = 'krepa';
    section.innerHTML = `
      <div class="crepe-gallery" aria-label="Galeria e krepave Ergi">
        <div class="crepe-track">
          ${[...photos, ...photos].map(([src, alt]) =>
            `<figure><img src="./assets/${src}" alt="${alt}"/></figure>`
          ).join('')}
        </div>
      </div>
      <div class="crepe-copy">
        <p class="eyebrow burgundy">KREPA NË ERGI</p>
        <h2>Krepa për çdo<br/><em>dëshirë të ëmbël.</em></h2>
        <p>Të përgatitura në moment, me kombinime kremoze dhe plot shije.</p>
        <div class="crepe-name-grid">
          ${items.map((item, index) =>
            `<span><small>0${index + 1}</small>${item}</span>`
          ).join('')}
        </div>
      </div>`;
    coffeeSection.insertAdjacentElement('afterend', section);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildCrepeSection, { once: true });
  } else {
    buildCrepeSection();
  }
  setTimeout(buildCrepeSection, 700);
  setTimeout(buildCrepeSection, 1800);

  /* React hydration can replace the initial static markup on GitHub Pages.
     Keep the Krepa section present immediately after the coffee menu. */
  const pageRoot = document.querySelector('main') || document.body;
  const observer = new MutationObserver(() => {
    if (!document.querySelector('.crepe-section')) buildCrepeSection();
  });
  observer.observe(pageRoot, { childList: true, subtree: true });
  addEventListener('pagehide', () => observer.disconnect(), { once: true });
})();

/* Turn the "Një lugë më shumë" product row into a seamless right-to-left
   showcase. The duplicated cards are decorative and hidden from screen readers. */
(() => {
  const buildSpoonMarquee = () => {
    const track = document.querySelector('.spoon .horizontal-row');
    if (!track) return;
    if (
      track.dataset.marqueeReady === 'true' &&
      track.parentElement?.classList.contains('spoon-slider-window')
    ) return;

    const originalCards = Array.from(track.children).filter((card) =>
      card.matches('article:not([data-marquee-clone])')
    );
    if (!originalCards.length) return;

    track.querySelectorAll('[data-marquee-clone]').forEach((clone) => clone.remove());
    track.dataset.marqueeReady = 'true';
    track.classList.add('is-marquee');

    if (!track.parentElement?.classList.contains('spoon-slider-window')) {
      const windowElement = document.createElement('div');
      windowElement.className = 'spoon-slider-window';
      track.parentNode.insertBefore(windowElement, track);
      windowElement.appendChild(track);
    }

    originalCards.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.dataset.marqueeClone = 'true';
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('a, button, input, select, textarea').forEach((item) => {
        item.setAttribute('tabindex', '-1');
      });
      track.appendChild(clone);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildSpoonMarquee, { once: true });
  } else {
    buildSpoonMarquee();
  }
  setTimeout(buildSpoonMarquee, 700);
  setTimeout(buildSpoonMarquee, 1800);

  const pageRoot = document.querySelector('main') || document.body;
  const observer = new MutationObserver(buildSpoonMarquee);
  observer.observe(pageRoot, { childList: true, subtree: true });
  addEventListener('pagehide', () => observer.disconnect(), { once: true });
})();

/* Keep the new fondant photo first in the showroom, including after React
   hydration replaces the server-rendered gallery. */
(() => {
  const openShowroomImage = (src, alt) => {
    let lightbox = document.querySelector('.ergi-feature-lightbox');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.className = 'ergi-feature-lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.innerHTML = `
        <button type="button" aria-label="Mbyll fotografinë">×</button>
        <img src="" alt=""/>`;
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox || event.target.tagName === 'BUTTON') {
          lightbox.classList.remove('is-open');
          document.body.style.overflow = '';
        }
      });
      document.body.appendChild(lightbox);
    }
    const image = lightbox.querySelector('img');
    image.src = src;
    image.alt = alt;
    lightbox.setAttribute('aria-label', alt);
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    lightbox.querySelector('button').focus();
  };

  const professionalCakes = [
    {
      src: './assets/showroom-professional-berry-cake.webp',
      alt: 'Tortë rozë me fruta pylli dhe mesazh të punuar me dorë',
      label: 'Tortë me fruta pylli'
    },
    {
      src: './assets/showroom-professional-rose-cakes.webp',
      alt: 'Dy torta elegante me krem të bardhë dhe trëndafila',
      label: 'Torta elegante me trëndafila'
    },
    {
      src: './assets/showroom-professional-floral-cake.webp',
      alt: 'Tortë ceremoniale me trëndafila të kuq dhe zambakë',
      label: 'Tortë ceremoniale me lule'
    },
    {
      src: './assets/showroom-professional-event-cake.webp',
      alt: 'Tortë e bardhë festive në një ambient eventi',
      label: 'Tortë eventesh'
    }
  ];

  const addFeaturedShowroomImage = () => {
    const grid = document.querySelector('.showroom .creation-grid');
    if (!grid) return;

    let featured = grid.querySelector('[data-showroom-featured]');
    if (!featured) {
      featured = document.createElement('button');
      featured.type = 'button';
      featured.className = 'creation-card card-featured';
      featured.dataset.showroomFeatured = 'true';
      featured.innerHTML = `
        <img src="./assets/showroom-fondant-icecream.png" alt="Fondant me akullore dhe fruta pylli"/>
        <span><small>01</small>Fondant me akullore</span>`;
      featured.addEventListener('click', () =>
        openShowroomImage(
          './assets/showroom-fondant-icecream.png',
          'Fondant me akullore dhe fruta pylli'
        )
      );
      grid.prepend(featured);
    }

    professionalCakes.forEach((item, index) => {
      const key = String(index + 1);
      if (grid.querySelector(`[data-showroom-professional="${key}"]`)) return;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'creation-card professional-cake-card';
      card.dataset.showroomProfessional = key;
      card.innerHTML = `
        <img src="${item.src}" alt="${item.alt}" loading="lazy" decoding="async"/>
        <span><small></small>${item.label}</span>`;
      card.addEventListener('click', () => openShowroomImage(item.src, item.alt));
      grid.appendChild(card);
    });

    grid.classList.add('has-featured');
    Array.from(grid.querySelectorAll(':scope > .creation-card')).forEach((card, index) => {
      Array.from(card.classList).forEach((className) => {
        if (/^card-\d+$/.test(className)) card.classList.remove(className);
      });
      card.classList.add(`card-${index}`);
      const number = card.querySelector('small');
      const label = String(index + 1).padStart(2, '0');
      if (number && number.textContent !== label) number.textContent = label;
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addFeaturedShowroomImage, { once: true });
  } else {
    addFeaturedShowroomImage();
  }
  setTimeout(addFeaturedShowroomImage, 700);
  setTimeout(addFeaturedShowroomImage, 1800);

  const pageRoot = document.querySelector('main') || document.body;
  const observer = new MutationObserver(addFeaturedShowroomImage);
  observer.observe(pageRoot, { childList: true, subtree: true });
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const lightbox = document.querySelector('.ergi-feature-lightbox.is-open');
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
  });
  addEventListener('pagehide', () => observer.disconnect(), { once: true });
})();

/* Final page architecture and unified showroom.
   The archive currently repeats several showroom images, so merge by image
   source and keep every unique piece exactly once. */
(() => {
  let arranging = false;

  const openMergedImage = (src, alt) => {
    let lightbox = document.querySelector('.ergi-merged-lightbox');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.className = 'ergi-merged-lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.innerHTML = `
        <button type="button" aria-label="Mbyll fotografinë">×</button>
        <img src="" alt=""/>`;
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox || event.target.tagName === 'BUTTON') {
          lightbox.classList.remove('is-open');
          document.body.style.overflow = '';
        }
      });
      document.body.appendChild(lightbox);
    }
    const image = lightbox.querySelector('img');
    image.src = src;
    image.alt = alt;
    lightbox.setAttribute('aria-label', alt);
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    lightbox.querySelector('button').focus();
  };

  const mergeArchiveIntoShowroom = () => {
    const showroom = document.querySelector('.showroom');
    const grid = showroom?.querySelector('.creation-grid');
    const archive = document.querySelector('.archive');
    if (!showroom || !grid) return;

    const eyebrow = showroom.querySelector('.section-heading .eyebrow');
    if (eyebrow && eyebrow.textContent.trim() !== 'SHOWROOM ERGI') {
      eyebrow.textContent = 'SHOWROOM ERGI';
    }
    const description = showroom.querySelector('.section-heading > p');
    const showroomDescription =
      'Një showroom i vetëm me të gjitha krijimet, format dhe detajet e Ergit.';
    if (description && description.textContent.trim() !== showroomDescription) {
      description.textContent = showroomDescription;
    }

    if (!archive) return;

    const existingSources = new Set(
      Array.from(grid.querySelectorAll('img')).map((image) =>
        new URL(image.getAttribute('src'), document.baseURI).href
      )
    );

    archive.querySelectorAll('.archive-grid > button').forEach((archiveCard) => {
      const image = archiveCard.querySelector('img');
      if (!image) return;
      const source = new URL(image.getAttribute('src'), document.baseURI).href;
      if (existingSources.has(source)) return;

      const alt = image.alt || 'Krijim nga Pasticeri Ergi';
      archiveCard.className = 'creation-card archive-showroom-card';
      archiveCard.type = 'button';
      archiveCard.dataset.archiveShowroom = 'true';
      archiveCard.insertAdjacentHTML(
        'beforeend',
        `<span><small></small>${alt}</span>`
      );
      archiveCard.addEventListener('click', () =>
        openMergedImage(image.getAttribute('src'), alt)
      );
      grid.appendChild(archiveCard);
      existingSources.add(source);
    });

    archive.remove();
    showroom.dataset.archiveMerged = 'true';
  };

  const updateNavigation = () => {
    const desktopItems = [
      ['#ballina', 'Ballina'],
      ['#shijet', 'Shijet'],
      ['#krepa', 'Krepa'],
      ['#krijimet', 'Showroom'],
      ['#vizito', 'Na vizitoni']
    ];
    const mobileItems = [
      ...desktopItems.slice(0, 4),
      ['#rreth', 'Rreth Ergit'],
      desktopItems[4]
    ];

    const desktop = document.querySelector('.desktop-nav');
    if (desktop && desktop.dataset.finalOrder !== 'true') {
      desktop.innerHTML = desktopItems
        .map(([href, label]) => `<a href="${href}">${label}</a>`)
        .join('');
      desktop.dataset.finalOrder = 'true';
    }

    const mobile = document.querySelector('.mobile-menu');
    if (mobile && mobile.dataset.finalOrder !== 'true') {
      mobile.querySelectorAll('a').forEach((link) => link.remove());
      mobileItems.forEach(([href, label]) => {
        const link = document.createElement('a');
        link.href = href;
        link.innerHTML = `${label}<span aria-hidden="true"></span>`;
        link.addEventListener('click', () => {
          const closeButton = mobile.querySelector('button');
          if (closeButton) closeButton.click();
        });
        mobile.appendChild(link);
      });
      mobile.dataset.finalOrder = 'true';
    }
  };

  const arrangePage = () => {
    if (arranging) return;
    arranging = true;
    try {
      mergeArchiveIntoShowroom();
      updateNavigation();

      const main = document.querySelector('main');
      if (!main) return;

      const coffee = main.querySelector('.coffee-section');
      const marquee = main.querySelector('.marquee-section');
      const gelato = main.querySelector('.gelato');
      const fruit = main.querySelector('.fruit-section');
      if (coffee) coffee.id = 'kafe';
      if (marquee) marquee.id = 'sapopergatitur';
      if (gelato) gelato.id = 'akullore';
      if (fruit) fruit.id = 'frutat';

      const orderedSelectors = [
        '.hero',
        '.spoon',
        '.crepe-section',
        '.coffee-section',
        '.marquee-section',
        '.gelato',
        '.fruit-section',
        '.showroom',
        '.moments',
        '.reviews',
        '.about',
        '.visit',
        'footer'
      ];
      let anchor =
        main.querySelector('.mobile-menu') ||
        main.querySelector('.site-header');

      orderedSelectors.forEach((selector) => {
        const section = main.querySelector(selector);
        if (!section || !anchor || section === anchor) return;
        if (anchor.nextElementSibling !== section) {
          main.insertBefore(section, anchor.nextElementSibling);
        }
        anchor = section;
      });
    } finally {
      arranging = false;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrangePage, { once: true });
  } else {
    arrangePage();
  }
  setTimeout(arrangePage, 700);
  setTimeout(arrangePage, 1800);

  const pageRoot = document.querySelector('main') || document.body;
  const observer = new MutationObserver(arrangePage);
  observer.observe(pageRoot, { childList: true, subtree: true });
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const lightbox = document.querySelector('.ergi-merged-lightbox.is-open');
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
  });
  addEventListener('pagehide', () => observer.disconnect(), { once: true });
})();
