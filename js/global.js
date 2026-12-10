/* LAAV – globální hlavička, mega menu, mobilní navigace a patička. Styly: css/global.css
   Kategorie, pořadí, kontakty, odkazy v patičce, bannery a lišty se spravují v administraci Shoptetu.
   Jen texty, které administrace nemá, jsou v LAAV_GLOBAL níže. */
(function () {
  'use strict';

  var ROOT = ((document.currentScript && document.currentScript.src) || '').replace(/js\/global\.js.*$/, '');

  var LAAV_GLOBAL = {
    // klíč = poslední část adresy kategorie; kategorie bez záznamu dostane obecné texty
    mega: {
      'vonne-svicky': { eyebrow: 'Objevte naše vůně', cta: 'Zobrazit všechny svíčky', claim: 'Atmosféra, kterou si zamilujete.', photo: 'img/mobile_menu1.webp' },
      'difuzery-do-auta': { eyebrow: 'Objevte naše vůně', cta: 'Zobrazit všechny difuzéry', claim: 'Vůně, která vás doprovází.', photo: 'img/mobile_menu2.webp' },
      'vanocni-darky': { eyebrow: 'Vyberte dárek', cta: 'Zobrazit všechny dárky' }
    },
    // stránky, které patří do skupiny „Poznejte LAAV“ (vše ostatní z menu jsou kolekce)
    infoPages: ['/o-nas/', '/kontakty/'],
    footerClaim: 'Vůně pro chvíle doma i na cestách.',
    footerCare: 'Poradíme vám s výběrem vůně i s objednávkou.',
    // položka z menu se po skrytí kategorie sama vynechá; vlastní popisek = pevný odkaz
    discover: [['/kategorie/vonne-svicky/'], ['/kategorie/difuzery-do-auta/'],
      ['/vyhledavani/?string=d%C3%A1rkov%C3%BD%20set', 'Dárkové sety'], ['/kategorie/doplnky/'], ['/o-nas/']],
    credit: { href: 'https://www.hradeco.cz/', logo: 'img/hradeco.svg' }
  };

  var DESKTOP = window.matchMedia('(min-width: 992px)');
  var ICONS = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
    bag: '<path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
    menu: '<path d="M3 7h18M3 12h18M3 17h18"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    arrow: '<path d="M3 12h17M15 7l5 5-5 5"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>'
  };

  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function a(href, text, cls) { var n = el('a', cls, text); n.href = href; return n; }
  function icon(name) {
    var s = el('span', 'laav-ico laav-ico--' + name);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + ICONS[name] + '</svg>';
    return s;
  }
  function button(cls, label) {
    var b = el('button', cls);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }
  function pathOf(link) { return new URL(link.getAttribute('href'), location.href).pathname; }
  function slug(path) { return path.split('/').filter(Boolean).pop() || ''; }
  function clean(text) { return text.replace(/^[^0-9A-Za-zÀ-ž]+/, '').replace(/\s+/g, ' ').trim(); }

  /* ---------- Data z nativního menu ---------- */
  function readMenu() {
    return qa('#navigation .navigation-in > ul:not(.navigationActions) > li').map(function (li) {
      var link = q(':scope > a', li);
      if (!link || (link.getAttribute('href') || '#').charAt(0) === '#') return null;
      return {
        li: li, link: link, path: pathOf(link), text: clean(link.textContent),
        sub: qa(':scope > ul a', li).map(function (s) { return { path: pathOf(s), text: clean(s.textContent) }; })
      };
    }).filter(Boolean);
  }

  // aktuální stránka a její nadřazené úrovně podle drobečkové navigace
  function trail() {
    var set = {};
    qa('.breadcrumbs a[href]').forEach(function (l) { var p = pathOf(l); if (p !== '/') set[p] = 1; });
    set[location.pathname.replace(/strana-\d+\/$/, '')] = 1;
    return set;
  }

  function isActive(item, here) {
    return !!here[item.path] || item.sub.some(function (s) { return here[s.path]; });
  }

  function closeNativeWindows() {
    var m = document.body.className.match(/(search|cart|login)-window-visible/);
    var t = m && q('.navigation-buttons [data-target="' + m[1] + '"]');
    if (t) t.click();
  }

  /* ---------- Ikony v hlavičce (prvky a jejich funkce zůstávají nativní) ---------- */
  function headerIcons() {
    var map = { search: 'search', login: 'user', cart: 'bag', navigation: 'menu' };
    Object.keys(map).forEach(function (target) {
      var b = q('.navigation-buttons [data-target="' + target + '"]');
      if (!b || q('.laav-ico', b)) return;
      b.classList.add('laav-head-btn');
      b.insertBefore(icon(map[target]), b.firstChild);
      if (target === 'search') {
        var label = el('span', 'laav-head-label', 'Hledat');
        label.setAttribute('aria-hidden', 'true');
        b.appendChild(label);
      }
      if (target === 'navigation') b.setAttribute('aria-haspopup', 'dialog');
    });
  }

  /* ---------- Fotky mega menu: vlastní soubor v LAAV_GLOBAL.mega (photo), jinak banner rozcestníku na úvodní stránce ---------- */
  var photos = null;
  function loadPhotos() {
    if (photos) return photos;
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('laavMegaPhotos')); } catch (e) {}
    if (cached) return (photos = Promise.resolve(cached));
    photos = fetch('/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var map = {};
      qa('.next-to-carousel-banners a[href]', doc).forEach(function (l) {
        var img = q('img', l);
        var src = img && (img.getAttribute('data-src') || img.getAttribute('src'));
        if (src && src.indexOf('data:') !== 0) map[slug(new URL(l.getAttribute('href'), location.origin).pathname)] = src;
      });
      try { sessionStorage.setItem('laavMegaPhotos', JSON.stringify(map)); } catch (e) {}
      return map;
    }).catch(function () { photos = null; return {}; });
    return photos;
  }

  /* ---------- Desktopové mega menu ---------- */
  function megaMenu(menu) {
    var current = null, openTimer = 0, closeTimer = 0;
    var veil = el('div', 'laav-veil');
    document.body.appendChild(veil);

    function open(m) {
      clearTimeout(closeTimer);
      if (current === m || !DESKTOP.matches) return;
      if (current) hide(current);
      closeNativeWindows();
      current = m;
      m.panel.hidden = false;
      m.toggle.setAttribute('aria-expanded', 'true');
      m.li.classList.add('laav-open');
      veil.classList.add('is-visible');
      addPhoto(m);
    }
    function hide(m) {
      m.panel.hidden = true;
      m.toggle.setAttribute('aria-expanded', 'false');
      m.li.classList.remove('laav-open');
    }
    function close(refocus) {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
      if (!current) return;
      var m = current;
      current = null;
      hide(m);
      veil.classList.remove('is-visible');
      if (refocus) m.toggle.focus();
    }
    function addPhoto(m) {
      if (m.photoDone) return;
      m.photoDone = true;
      var source = m.photo ? Promise.resolve(ROOT + m.photo) : loadPhotos().then(function (map) { return map[slug(m.path)]; });
      source.then(function (src) {
        if (!src) return;
        var fig = el('figure', 'laav-mega__media');
        var img = el('img');
        img.alt = '';
        img.decoding = 'async';
        img.src = src;
        fig.appendChild(img);
        if (m.claim) fig.appendChild(el('figcaption', '', m.claim));
        m.inner.appendChild(fig);
        m.panel.classList.add('has-media');
      });
    }

    menu.forEach(function (item, i) {
      item.link.removeAttribute('aria-haspopup');
      item.link.removeAttribute('aria-expanded');
      qa('[role]', item.li).forEach(function (n) { n.removeAttribute('role'); });
      item.li.removeAttribute('role');
      if (!item.sub.length) return;

      var cfg = LAAV_GLOBAL.mega[slug(item.path)] || {};
      item.li.classList.remove('ext');
      item.li.classList.add('laav-has-mega');

      var toggle = button('laav-nav-toggle', 'Podkategorie: ' + item.text);
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', 'laav-mega-' + i);

      var panel = el('div', 'laav-mega');
      panel.id = 'laav-mega-' + i;
      panel.hidden = true;
      var inner = el('div', 'laav-mega__in');
      var col = el('div', 'laav-mega__list');
      col.appendChild(el('p', 'laav-eyebrow', cfg.eyebrow || 'Kolekce'));
      col.appendChild(a(item.path, item.text, 'laav-mega__title'));
      var ul = el('ul');
      item.sub.forEach(function (s) {
        var li = el('li');
        var l = a(s.path, s.text);
        if (s.path === location.pathname) l.setAttribute('aria-current', 'page');
        l.appendChild(icon('arrow'));
        li.appendChild(l);
        ul.appendChild(li);
      });
      col.appendChild(ul);
      col.appendChild(a(item.path, cfg.cta || 'Zobrazit vše', 'laav-mega__all'));
      inner.appendChild(col);
      panel.appendChild(inner);
      item.link.insertAdjacentElement('afterend', toggle);
      toggle.insertAdjacentElement('afterend', panel);

      var m = { li: item.li, path: item.path, toggle: toggle, panel: panel, inner: inner, claim: cfg.claim, photo: cfg.photo };
      var pointer = '';

      item.li.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(closeTimer);
        clearTimeout(openTimer);
        if (current) open(m);
        else openTimer = setTimeout(function () { open(m); }, 130);
      });
      item.li.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(openTimer);
        closeTimer = setTimeout(function () { close(); }, 240);
      });
      item.link.addEventListener('pointerdown', function (e) { pointer = e.pointerType; });
      // dotyk: první klepnutí otevře nabídku, druhé přejde na kategorii
      item.link.addEventListener('click', function (e) {
        if (pointer === 'touch' && DESKTOP.matches && current !== m) { e.preventDefault(); open(m); }
        pointer = '';
      });
      toggle.addEventListener('click', function () { if (current === m) close(); else open(m); });
      item.li.addEventListener('focusout', function (e) {
        if (current === m && e.relatedTarget && !item.li.contains(e.relatedTarget)) close();
      });
    });

    menu.forEach(function (item) {
      if (item.sub.length) return;
      item.li.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse') { clearTimeout(openTimer); closeTimer = setTimeout(function () { close(); }, 120); }
      });
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) close(current.li.contains(document.activeElement)); });
    document.addEventListener('click', function (e) { if (current && !current.li.contains(e.target)) close(); });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.navigation-buttons')) close(); }, true);
    DESKTOP.addEventListener('change', function () { close(); });
  }

  /* ---------- Kontakty z patičky (Administrace → Kontakt) ---------- */
  function readContacts() {
    var box = q('#footer .contact-box');
    var mail = box && q('a[href^="mailto:"]', box);
    var tel = box && q('a[href^="tel:"]', box);
    return {
      mail: mail && { href: mail.getAttribute('href'), text: mail.getAttribute('href').replace('mailto:', '') },
      tel: tel && { href: tel.getAttribute('href'), text: tel.textContent.trim() },
      social: qa('.social-icon', box || document.createElement('div')).map(function (s) {
        return { href: s.href, name: s.getAttribute('title') || 'Sociální síť' };
      })
    };
  }

  function socialLink(s) {
    var l = a(s.href, '', 'laav-social');
    l.target = '_blank';
    l.rel = 'noopener';
    if (/instagram/i.test(s.name)) l.appendChild(icon('instagram'));
    l.appendChild(el('span', '', s.name));
    return l;
  }

  /* ---------- Mobilní navigace: <dialog> nad nativními daty ---------- */
  function mobileMenu(menu, here) {
    var trigger = q('.navigation-buttons [data-target="navigation"]');
    if (!trigger || typeof HTMLDialogElement !== 'function') return; // starý prohlížeč: zůstane nativní menu
    var dialog = null, scrollY = 0;

    function group(title, items) {
      var box = el('div', 'laav-menu__group');
      box.appendChild(el('p', 'laav-eyebrow', title));
      var ul = el('ul');
      items.forEach(function (n) { ul.appendChild(n); });
      box.appendChild(ul);
      return box;
    }
    function row(node) { var li = el('li'); li.appendChild(node); return li; }

    function category(item, i) {
      var li = el('li', 'laav-menu__item');
      var head = el('div', 'laav-menu__row');
      var link = a(item.path, item.text, 'laav-menu__link');
      if (isActive(item, here)) link.classList.add('is-active');
      if (item.path === location.pathname) link.setAttribute('aria-current', 'page');
      head.appendChild(link);
      li.appendChild(head);
      if (!item.sub.length) return li;
      var toggle = button('laav-menu__toggle', 'Podkategorie: ' + item.text);
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', 'laav-sub-' + i);
      head.appendChild(toggle);
      var sub = el('ul', 'laav-menu__sub');
      sub.id = 'laav-sub-' + i;
      sub.hidden = true;
      sub.appendChild(row(a(item.path, 'Zobrazit vše')));
      item.sub.forEach(function (s) {
        var l = a(s.path, s.text);
        if (s.path === location.pathname) l.setAttribute('aria-current', 'page');
        sub.appendChild(row(l));
      });
      li.appendChild(sub);
      toggle.addEventListener('click', function () {
        var show = sub.hidden;
        qa('.laav-menu__sub', dialog).forEach(function (s) { s.hidden = true; });
        qa('.laav-menu__toggle', dialog).forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
        sub.hidden = !show;
        toggle.setAttribute('aria-expanded', String(show));
      });
      return li;
    }

    function headButton(target, name, label) {
      var b = button('laav-menu__btn', label);
      b.appendChild(icon(name));
      b.addEventListener('click', function () {
        var native = q('.navigation-buttons [data-target="' + target + '"]');
        dialog.close();
        // po zavření dialogu (vrací scroll) až v dalším kroku
        setTimeout(function () { if (native) native.click(); }, 60);
      });
      return b;
    }

    function build() {
      dialog = el('dialog', 'laav-menu');
      dialog.id = 'laav-menu';
      dialog.setAttribute('aria-label', 'Menu');

      var bar = el('div', 'laav-menu__bar');
      var logo = q('.site-name img');
      var home = a('/', '', 'laav-menu__logo');
      home.setAttribute('aria-label', 'LAAV candles – úvodní stránka');
      if (logo) { var img = el('img'); img.src = logo.currentSrc || logo.src; img.alt = ''; home.appendChild(img); }
      bar.appendChild(home);
      bar.appendChild(headButton('search', 'search', 'Hledat'));
      bar.appendChild(headButton('cart', 'bag', 'Nákupní košík'));
      var close = button('laav-menu__btn laav-menu__close', 'Zavřít menu');
      close.appendChild(icon('close'));
      close.addEventListener('click', function () { dialog.close(); });
      bar.appendChild(close);
      dialog.appendChild(bar);

      var nav = el('nav', 'laav-menu__scroll');
      nav.setAttribute('aria-label', 'Hlavní navigace');
      var info = function (m) { return LAAV_GLOBAL.infoPages.indexOf(m.path) !== -1; };
      nav.appendChild(group('Objevte kolekce', menu.filter(function (m) { return !info(m); }).map(category)));
      var pages = menu.filter(info);
      if (pages.length) nav.appendChild(group('Poznejte LAAV', pages.map(category)));
      var logged = !q('.top-nav-button-login');
      nav.appendChild(group('Uživatelský účet', [row(a(logged ? '/klient/' : '/login/', logged ? 'Můj účet' : 'Přihlášení', 'laav-menu__small'))]));
      var c = readContacts(), rows = [];
      if (c.mail) rows.push(row(a(c.mail.href, c.mail.text, 'laav-menu__small')));
      if (c.tel) rows.push(row(a(c.tel.href, c.tel.text, 'laav-menu__small')));
      c.social.forEach(function (s) { rows.push(row(socialLink(s))); });
      if (rows.length) nav.appendChild(group('Jsme tu pro vás', rows));
      dialog.appendChild(nav);

      dialog.addEventListener('close', function () {
        var s = document.body.style;
        s.position = s.top = s.left = s.right = '';
        document.documentElement.classList.remove('laav-menu-open');
        window.scrollTo({ top: scrollY, behavior: 'instant' });
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus({ preventScroll: true });
      });
      document.body.appendChild(dialog);
      trigger.setAttribute('aria-controls', 'laav-menu');
    }

    function open() {
      if (!dialog) build();
      if (dialog.open) return;
      closeNativeWindows();
      scrollY = window.scrollY;
      // zámek scrollu, který drží i mobilní Safari
      var s = document.body.style;
      s.position = 'fixed';
      s.top = -scrollY + 'px';
      s.left = s.right = '0';
      document.documentElement.classList.add('laav-menu-open');
      dialog.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      q('.laav-menu__close', dialog).focus();
    }

    window.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.navigation-buttons [data-target="navigation"]');
      if (!t || DESKTOP.matches) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      open();
    }, true);
    DESKTOP.addEventListener('change', function () { if (DESKTOP.matches && dialog && dialog.open) dialog.close(); });
    window.addEventListener('pagehide', function () { if (dialog && dialog.open) dialog.close(); });
  }

  /* ---------- Sticky: na desktopu zůstává řádek s menu, ikony se do něj přesunou ---------- */
  function stickyHeader() {
    var header = document.getElementById('header');
    if (!header) return;
    var mark = el('div', 'laav-stick-mark');
    header.parentNode.insertBefore(mark, header);
    var queued = false;
    function update() {
      queued = false;
      var stuck = DESKTOP.matches && mark.getBoundingClientRect().top < -72;
      if (stuck !== document.body.classList.contains('laav-stuck')) {
        closeNativeWindows();
        document.body.classList.toggle('laav-stuck', stuck);
      }
    }
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ---------- Patička ---------- */
  function footer(menu) {
    var foot = document.getElementById('footer');
    var rows = foot && q('.footer-rows', foot);
    if (!rows || q('.laav-foot', foot)) return;
    var c = readContacts();
    var root = el('div', 'laav-foot');
    var grid = el('div', 'laav-wrap laav-foot__grid');

    var brand = el('div', 'laav-foot__brand');
    var banner = q('.custom-footer [class*="custom-footer__banner"]', rows);
    if (banner) while (banner.firstChild) brand.appendChild(banner.firstChild);
    brand.appendChild(el('p', 'laav-foot__claim', LAAV_GLOBAL.footerClaim));
    c.social.forEach(function (s) { brand.appendChild(socialLink(s)); });
    grid.appendChild(brand);

    var groups = [];
    function column(title, links) {
      if (!links.length) return;
      var d = el('details', 'laav-foot__group');
      var s = el('summary');
      s.appendChild(el('h3', '', title));
      d.appendChild(s);
      var ul = el('ul');
      links.forEach(function (l) { var li = el('li'); li.appendChild(l); ul.appendChild(li); });
      d.appendChild(ul);
      grid.appendChild(d);
      groups.push(d);
    }

    column('Objevte LAAV', LAAV_GLOBAL.discover.map(function (d) {
      if (d[1]) return a(d[0], d[1]);
      var item = menu.filter(function (m) { return m.path === d[0]; })[0];
      return item && a(item.path, item.text);
    }).filter(Boolean));

    var legal = [];
    var care = [a('/kontakty/', 'Kontakty')];
    qa('.custom-footer__articles a[href]', rows).forEach(function (l) {
      var copy = a(l.getAttribute('href'), l.textContent.trim());
      if (/ochrany-osobnich|cookies/i.test(copy.getAttribute('href'))) legal.push(copy);
      else care.push(copy);
    });
    column('Zákaznická péče', care);

    var contact = el('div', 'laav-foot__contact');
    contact.appendChild(el('h3', '', 'Jsme tu pro vás'));
    contact.appendChild(el('p', '', LAAV_GLOBAL.footerCare));
    if (c.mail) contact.appendChild(a(c.mail.href, c.mail.text));
    if (c.tel) contact.appendChild(a(c.tel.href, c.tel.text));
    contact.appendChild(a('/kontakty/', 'Napište nám', 'laav-foot__more'));
    c.social.forEach(function (s) { contact.appendChild(socialLink(s)); });
    grid.appendChild(contact);
    root.appendChild(grid);

    // platební loga vkládá js/main.js (footerPayments), tady se jen přesunou do vlastního pruhu
    var pay = q('.laav-pay', rows);
    if (pay) {
      var bar = el('div', 'laav-wrap laav-foot__pay');
      bar.appendChild(el('p', '', 'Přijímáme online platby'));
      bar.appendChild(pay);
      root.appendChild(bar);
    }
    rows.parentNode.insertBefore(root, rows);
    rows.hidden = true;
    document.body.classList.add('laav-foot-ready');

    // spodní lišta: nativní copyright, nastavení cookies i povinný podpis Shoptetu zůstávají
    var bottom = q('.footer-bottom', foot);
    var signature = bottom && q('#signature', bottom);
    if (bottom) {
      var links = el('nav', 'laav-foot__legal');
      links.setAttribute('aria-label', 'Právní informace');
      legal.forEach(function (l) { links.appendChild(l); });
      var settings = q('.cookies-settings', bottom);
      if (settings) { settings.textContent = 'Nastavení cookies'; links.appendChild(settings); }
      bottom.insertBefore(links, signature);

      var credit = a(LAAV_GLOBAL.credit.href, '', 'laav-credit');
      credit.target = '_blank';
      credit.rel = 'noopener';
      credit.setAttribute('aria-label', 'Design a vývoj – Hradeco');
      credit.appendChild(el('span', '', 'Design & development by'));
      var logo = el('img');
      logo.src = ROOT + LAAV_GLOBAL.credit.logo;
      logo.alt = 'Hradeco';
      logo.width = 79;
      logo.height = 16;
      logo.loading = 'lazy';
      credit.appendChild(logo);
      bottom.insertBefore(credit, signature);
    }

    // mobil: sekundární skupiny jako accordion, od tabletu vždy otevřené
    var wide = window.matchMedia('(min-width: 768px)');
    function sync() {
      groups.forEach(function (d) {
        d.open = wide.matches;
        var s = q('summary', d);
        if (wide.matches) s.setAttribute('tabindex', '-1');
        else s.removeAttribute('tabindex');
      });
    }
    groups.forEach(function (d) {
      q('summary', d).addEventListener('click', function (e) { if (wide.matches) e.preventDefault(); });
    });
    wide.addEventListener('change', sync);
    sync();
  }

  function init() {
    if (document.body.classList.contains('laav-global') || document.body.classList.contains('ordering-process')) return;
    var menu = readMenu();
    document.body.classList.add('laav-global');
    footer(menu);
    if (!menu.length) return;
    var here = trail();
    menu.forEach(function (m) { if (isActive(m, here)) m.li.classList.add('laav-current'); });
    headerIcons();
    megaMenu(menu);
    mobileMenu(menu, here);
    stickyHeader();
    var navigation = q('#navigation');
    if (navigation) navigation.addEventListener('pointerenter', loadPhotos, { once: true });
  }

  // až po js/main.js (ten si z menu a patičky čte data)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
