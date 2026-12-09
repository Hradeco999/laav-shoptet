/* LAAV – Shoptet custom JS */
(function () {
  'use strict';

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  /* ---------- Košík: upsell dárkové taštičky ---------- */
  function giftUpsell() {
    var IMG_URL      = '/user/documents/upload/Small_Thumb_Bag%20(1).jpg';
    var PRODUCT_ID   = '175';  // productId z formuláře na produktové stránce
    var PRICE_ID     = '178';  // priceId z formuláře na produktové stránce
    var PRODUCT_NAME = 'Luxusní dárková taštička';

    if (document.getElementById('gift-upsell')) return;

    // Taštička už je v košíku jako placená položka → nezobrazovat
    var scope = document.querySelector('.cart-table');
    if (!scope) return;
    if (scope.textContent.indexOf(PRODUCT_NAME) !== -1) return;

    var target = document.querySelector('.cart-table')
              || document.querySelector('.cart-content')
              || document.querySelector('#content-wrapper .content-inner');
    if (!target) return;

    target.insertAdjacentHTML('afterend',
      '<section class="gift-upsell" id="gift-upsell" aria-labelledby="gift-upsell-title">' +
        '<h2 class="gift-upsell__title" id="gift-upsell-title">Přidejte k nákupu:</h2>' +
        '<div class="gift-upsell__card">' +
          '<div class="gift-upsell__img">' +
            '<img src="' + IMG_URL + '" alt="Luxusní dárková taštička" width="400" height="400" loading="lazy">' +
          '</div>' +
          '<div class="gift-upsell__body">' +
            '<h3 class="gift-upsell__name">' + PRODUCT_NAME + '</h3>' +
            '<p class="gift-upsell__desc">Jednoduché řešení, které promění předání dárku v krásný okamžik bez starostí.</p>' +
            '<ul class="gift-upsell__meta">' +
              '<li><span>Velikost:</span> 21 x 14 x 7 cm</li>' +
              '<li><span>Materiál:</span> papírová taštička</li>' +
            '</ul>' +
            '<form class="gift-upsell__foot csrf-enabled" action="/action/Cart/addCartItem/" method="post">' +
              '<input type="hidden" name="language" value="cs">' +
              '<input type="hidden" name="priceId" value="' + PRICE_ID + '">' +
              '<input type="hidden" name="productId" value="' + PRODUCT_ID + '">' +
              '<input type="hidden" name="amount" value="1">' +
              '<span class="gift-upsell__price">29 Kč <small>s DPH</small></span>' +
              '<button type="submit" class="gift-upsell__btn">Přidat do košíku</button>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</section>'
    );

    // Blok vkládáme až po načtení, takže CSRF token doplníme sami
    var form = document.querySelector('#gift-upsell form');
    if (!form) return;

    form.addEventListener('submit', function () {
      var token = '';
      var el = document.querySelector('input[name="__csrf__"]:not(#gift-upsell input)');
      if (el && el.value) token = el.value;
      else if (window.shoptet && shoptet.csrf && shoptet.csrf.token) token = shoptet.csrf.token;

      if (token && !form.querySelector('input[name="__csrf__"]')) {
        var inp = document.createElement('input');
        inp.type = 'hidden';
        inp.name = '__csrf__';
        inp.value = token;
        form.appendChild(inp);
      }
      if (!token) console.warn('Gift upsell: CSRF token se nenašel.');
    });
  }

  /* ---------- Košík: stav dárků (hladiny řídí Shoptet) ---------- */
  function giftState() {
    var gift = document.querySelector('[data-testid="wrapperOrderGift"], [data-testid="selectGiftWrapper"]');
    var form = document.querySelector('[data-testid="formSelectGift"]');
    var next = document.querySelector('[data-testid="giftMotivation"]');
    var done = document.getElementById('laav-gift-done');

    // Pod 490 Kč nabídneme placenou taštičku, od 490 Kč je zdarma
    var upsell = document.getElementById('gift-upsell');
    if (gift) { if (upsell) upsell.remove(); }
    else if (!upsell && document.querySelector('.cart-table')) giftUpsell();

    // 490–889 Kč: oznámení místo výzvy k výběru
    if (gift && next) {
      var span = next.querySelector('span');
      var sum = span && span.querySelector('strong');
      var bar = span && span.querySelector('.price-range');
      if (sum && bar && span.textContent.indexOf('vyšší dárek') === -1) {
        var amount = sum.textContent;
        span.innerHTML = 'Objednejte ještě za <strong></strong> a získáte vyšší dárek <strong>ZDARMA</strong>.';
        span.querySelector('strong').textContent = amount;
        span.appendChild(bar);
      }
    }

    // 890 Kč+: potvrzení splněné hladiny
    if (!form || next) { if (done) done.remove(); return; }

    var first = form.querySelector('li');
    var active = form.querySelector('li.active');
    if (!active) return;

    // „Změnit“ skryjeme jen tehdy, když je vybraný nejvyšší (první) dárek
    var box = form.closest('.free-gift');
    if (box) box.classList.toggle('laav-gift-auto', active === first);

    if (done) return;
    var host = document.querySelector('.extras-wrap');
    if (!host) {
      var cols = document.querySelectorAll('.extras-wrapper .extras-col');
      if (!cols.length) return;
      host = document.createElement('div');
      host.className = 'extras-wrap';
      cols[cols.length - 1].appendChild(host);
    }
    var name = active.querySelector('[data-testid="textGiftName"], .free-gift-name');
    host.insertAdjacentHTML('beforeend',
      '<div class="extra gift" id="laav-gift-done" role="status"><i class="icon-gift"></i>' +
      '<span>Získáváte dárek <strong>ZDARMA</strong>: <b></b>.<div class="price-range"><div style="width:100%"></div></div></span></div>');
    document.querySelector('#laav-gift-done b').textContent =
      (name ? name.textContent : active.textContent).trim();
  }

  // Shoptet překresluje košík AJAXem, proto stav obnovujeme po každé změně
  function watchCart() {
    var queued = false;
    giftState();
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; giftState(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- Patička: ikony online plateb ---------- */
  function footerPayments() {
    var box = document.querySelector('.custom-footer__onlinePayments');
    if (!box || box.querySelector('.laav-pay')) return;

    var methods = [
      ['visa', 'Visa'],
      ['mastercard', 'Mastercard'],
      ['apple-pay', 'Apple Pay'],
      ['google-pay', 'Google Pay'],
      ['shoptet-pay', 'Shoptet Pay']
    ];
    var html = '<div class="laav-pay">' + methods.map(function (m) {
      return '<span class="laav-pay__item laav-pay__item--' + m[0] + '" role="img" aria-label="' + m[1] + '"></span>';
    }).join('') + '</div>';

    // Výchozí pruh Shoptetu nahradíme kartičkami; když by skript neběžel, zůstane výchozí pruh
    var old = box.querySelector('p');
    if (old) old.insertAdjacentHTML('afterend', html);
    else box.insertAdjacentHTML('beforeend', html);
    if (old) old.remove();
  }

  /* ---------- Oznamovací lišta pod hlavní navigací: vánoční doručení (sezónní 2026) ---------- */
  /* Po akci smažte tento blok, volání xmasBar() v routeru a sekci 16 v css/main.css. */
  var LAAV_XMAS = {
    until: '2026-12-18', // poslední den akce včetně (RRRR-MM-DD), vyhodnocuje se v čase Europe/Prague
    title: 'Stihnete to pod stromeček'
  };

  // Dnešní datum (RRRR-MM-DD) v pražském čase bez ohledu na časové pásmo návštěvníka
  function pragueToday() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      return o.year + '-' + o.month + '-' + o.day;
    } catch (e) {
      return null; // bez podpory Intl raději nic nezobrazíme
    }
  }

  function xmasActive() {
    var today = pragueToday();
    return !!today && today <= LAAV_XMAS.until; // porovnání RRRR-MM-DD je chronologické
  }

  function xmasText() {
    var p = LAAV_XMAS.until.split('-');
    return 'Objednejte do ' + parseInt(p[2], 10) + '. ' + parseInt(p[1], 10) +
      '. a zásilku vám doručíme do Vánoc.';
  }

  function xmasBar() {
    var old = document.getElementById('laav-xmas-bar');
    if (!xmasActive()) { if (old) old.remove(); return; }
    if (old) return;
    var header = document.getElementById('header');
    if (!header) return;
    var bar = document.createElement('div');
    bar.className = 'laav-xmas-bar';
    bar.id = 'laav-xmas-bar';
    bar.innerHTML =
      '<div class="laav-xmas-bar__inner">' +
      '<strong class="laav-xmas-bar__title">' +
      '<svg class="laav-xmas-bar__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
      '<path d="M2.5 6h11v2.5h-11zM3.5 8.5h9V14h-9zM8 6v8M8 6C6.2 6 4.8 5 5.2 3.8 5.6 2.7 7.4 3.4 8 6zm0 0c1.8 0 3.2-1 2.8-2.2C10.4 2.7 8.6 3.4 8 6z"/>' +
      '</svg><span></span></strong>' +
      '<span class="laav-xmas-bar__text"></span>' +
      '</div>';
    bar.querySelector('.laav-xmas-bar__title span').textContent = LAAV_XMAS.title;
    bar.querySelector('.laav-xmas-bar__text').textContent = xmasText();
    header.insertAdjacentElement('afterend', bar);
  }

  /* ---------- Produktové karty: plynulé prolnutí fotek při hoveru ---------- */
  // Shoptet při najetí okamžitě vymění src obrázku (.swap-image). Těsně před výměnou
  // vložíme kopii původní fotky a necháme ji pomalu zprůhlednit (viz CSS sekce 19).
  function swapFade() {
    if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var FADE = 800;
    function ghostFor(host) {
      var img = host.querySelector('.swap-image');
      if (!img || !img.getAttribute('data-next') || !img.parentElement) return;
      Array.prototype.forEach.call(img.parentElement.querySelectorAll('.laav-swap-ghost'), function (g) { g.remove(); });
      var ghost = document.createElement('img');
      ghost.className = 'laav-swap-ghost';
      ghost.alt = '';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.src = img.currentSrc || img.src;
      ghost.style.cssText = 'top:' + img.offsetTop + 'px;left:' + img.offsetLeft + 'px;width:' + img.offsetWidth + 'px;height:' + img.offsetHeight + 'px';
      img.insertAdjacentElement('afterend', ghost);
      function start() {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            ghost.classList.add('is-fading');
            setTimeout(function () { ghost.remove(); }, FADE + 100);
          });
        });
      }
      // Shoptet src vymění hned po této události; počkáme, až je nová fotka načtená
      setTimeout(function () {
        if (img.complete) { start(); return; }
        var done = false;
        var go = function () { if (done) return; done = true; start(); };
        img.addEventListener('load', go, { once: true });
        setTimeout(go, 1500);
      }, 0);
    }
    function onMove(e) {
      var host = e.target.closest && e.target.closest('.swap-images');
      if (!host) return;
      if (e.relatedTarget && host.contains(e.relatedTarget)) return;
      ghostFor(host);
    }
    document.addEventListener('mouseover', onMove, true);
    document.addEventListener('mouseout', onMove, true);
  }

  /* ---------- Kontaktní stránka (/kontakty/) ---------- */
  // Nativní formulář #formContact jen přesouváme – endpoint, názvy polí, skryté hodnoty,
  // ochrana proti spamu i validace Shoptetu zůstávají beze změny. Styly: sekce 20 v css/main.css.
  function contactPage() {
    var article = document.querySelector('#content .pageArticleDetail');
    if (!article || article.classList.contains('laav-contact')) return;
    var form = document.getElementById('formContact');
    var header = article.querySelector('header');
    var h1 = header && header.querySelector('h1');
    if (!form || !h1) { article.classList.add('laav-contact-skip'); return; }

    var PHOTO = '82-2_vonna-svicka-tobacco-vanilla-laav-candles-atmosfera-tmave-pozadi-drevo.jpg';
    function icon(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>'; }
    function row(href, ico, label, value, extra) {
      return '<a class="laav-contact__link" href="' + href + '"' + (extra || '') + '>' + icon(ico) +
        '<span><span class="laav-contact__label">' + label + '</span>' +
        '<span class="laav-contact__value">' + value + '</span></span></a>';
    }

    // Úvod (H1 zůstává původní element, mění se jen text)
    var original = form.parentElement;
    header.className = 'laav-contact__intro';
    h1.textContent = 'Jsme tu pro vás.';
    h1.insertAdjacentHTML('beforebegin', '<p class="laav-contact__eyebrow">Kontaktujte nás</p>');
    h1.insertAdjacentHTML('afterend', '<p class="laav-contact__lead">S výběrem vůně i vaší objednávkou vám rádi pomůžeme.</p>');

    var grid = document.createElement('div');
    grid.className = 'laav-contact__grid';
    grid.innerHTML =
      '<section class="laav-contact__info" aria-labelledby="laav-contact-info">' +
        '<h2 id="laav-contact-info">Spojme se</h2>' +
        '<p class="laav-contact__text">Máte otázku? Napište nám nebo zavolejte.</p>' +
        '<ul class="laav-contact__list">' +
          '<li>' + row('mailto:info@laavcandles.com',
            '<path d="M3 5.5h18v13H3z"/><path d="m3.5 6 8.5 7 8.5-7"/>', 'E-mail', 'info@laavcandles.com') + '</li>' +
          '<li>' + row('tel:+420792770062',
            '<path d="M5 3.5h4l1.5 4.5-2.3 1.6a12 12 0 0 0 6.2 6.2l1.6-2.3 4.5 1.5v4a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.1A1.5 1.5 0 0 1 5 3.5z"/>', 'Telefon', '+420 792 770 062') + '</li>' +
          '<li class="laav-contact__social">' + row('https://www.instagram.com/laavcandles/',
            '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>', 'Instagram', 'Sledujte nás',
            ' target="_blank" rel="noopener"') + '</li>' +
        '</ul>' +
      '</section>' +
      '<section class="laav-contact__card" aria-labelledby="laav-contact-form">' +
        '<h2 id="laav-contact-form">Napište nám</h2>' +
      '</section>' +
      '<figure class="laav-contact__photo">' +
        '<img src="/user/shop/big/' + PHOTO + '"' +
          ' srcset="/user/shop/detail/' + PHOTO + ' 423w, /user/shop/big/' + PHOTO + ' 1024w"' +
          ' sizes="(min-width: 1200px) 504px, (min-width: 992px) 45vw, (min-width: 680px) 640px, calc(100vw - 40px)"' +
          ' width="1024" height="1365" loading="lazy" decoding="async"' +
          ' alt="Hořící vonná svíčka LAAV candles na kameni s vanilkovými lusky a mochyní">' +
      '</figure>';

    var card = grid.querySelector('.laav-contact__card');
    card.appendChild(form);
    header.insertAdjacentElement('afterend', grid);
    original.hidden = true; // původní úvodní odstavce z administrace
    article.classList.add('laav-contact');

    // Pole formuláře: placeholdery a automatické vyplňování
    [['fullName', 'Vaše jméno', 'name'], ['email', 'vas@email.cz', 'email'], ['message', 'Jak vám můžeme pomoci?', 'off']]
      .forEach(function (f) {
        var el = form.querySelector('#' + f[0]);
        if (!el) return;
        el.setAttribute('placeholder', f[1]);
        el.setAttribute('autocomplete', f[2]);
      });

    var button = form.querySelector('button[type="submit"]');
    var label;
    if (button) {
      button.innerHTML = '<span>Odeslat zprávu</span><svg viewBox="0 0 22 12" aria-hidden="true" focusable="false"><path d="M0 6h20M15.5 1.5 20 6l-4.5 4.5"/></svg>';
      label = button.querySelector('span');
    }

    // Přístupnost: validační hlášky Shoptetu propojíme s poli pro čtečky obrazovky
    function syncErrors() {
      Array.prototype.forEach.call(form.querySelectorAll('.form-control[id]'), function (el) {
        var wrap = el.closest('.js-validated-element-wrapper');
        var msg = wrap && wrap.querySelector('.js-validator-msg');
        var invalid = el.classList.contains('error-field') || el.classList.contains('js-error-field');
        if (invalid) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
        if (msg && invalid) {
          if (!msg.id) msg.id = 'laav-error-' + el.id;
          msg.setAttribute('role', 'alert');
          el.setAttribute('aria-describedby', msg.id);
        } else el.removeAttribute('aria-describedby');
      });
    }
    new MutationObserver(syncErrors).observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

    // Stav „odesílá se“ + ochrana proti dvojímu odeslání
    var timer;
    function idle() {
      clearTimeout(timer);
      if (!button) return;
      button.removeAttribute('aria-disabled');
      label.textContent = 'Odeslat zprávu';
    }
    if (button) {
      button.addEventListener('click', function (e) {
        if (button.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
        setTimeout(function () {
          var bad = form.querySelector('.form-control.error-field, .form-control.js-error-field');
          if (bad) bad.focus();
        }, 50);
      });
      form.addEventListener('submit', function (e) {
        setTimeout(function () {
          if (e.defaultPrevented || !form.checkValidity() || form.querySelector('.error-field, .js-error-field')) return;
          button.setAttribute('aria-disabled', 'true');
          label.textContent = 'Odesíláme…';
          timer = setTimeout(idle, 10000);
        }, 0);
      });
      window.addEventListener('pageshow', idle);
    }

    // Hlášku Shoptetu o odeslání zopakujeme přímo u formuláře
    var messages = document.querySelector('body > .messages');
    function status() {
      var msg = messages && messages.querySelector('.msg-success, .msg-error');
      var text = msg && msg.textContent.trim();
      if (!text) return;
      var box = card.querySelector('.laav-contact__status');
      if (!box) {
        box = document.createElement('p');
        card.insertBefore(box, form);
      }
      var error = msg.classList.contains('msg-error');
      box.className = 'laav-contact__status' + (error ? ' laav-contact__status--error' : '');
      box.setAttribute('role', error ? 'alert' : 'status');
      if (box.textContent !== text) box.textContent = text;
      idle();
    }
    if (messages) {
      new MutationObserver(status).observe(messages, { childList: true, subtree: true });
      status();
    }
  }

  /* ---------- Router ---------- */
  onReady(function () {
    footerPayments();
    if (location.pathname.indexOf('/kosik') === 0) watchCart();
    xmasBar();
    swapFade();
    if (document.body.classList.contains('in-kontakty')) contactPage();
  });
})();
