/* LAAV – Shoptet custom JS */
(function () {
  'use strict';

  // kořen repozitáře na jsDelivr (stejná verze jako tento skript), pro obrázky z img/
  var ASSETS = ((document.currentScript && document.currentScript.src) || '').replace(/js\/main\.js.*$/, '');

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

  // jednopísmenné předložky a spojky nesmí zůstat na konci řádku
  function nbsp(t) { return t.replace(/(^|[\s>])([aikosuvz]) /gi, '$1$2\u00a0'); }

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

  /* ---------- Stránka O nás (/o-nas/) ---------- */
  // Nahrazuje obsah článku z administrace (.laav-about-page). H1 zůstává původní element.
  // Když obsah v administraci tuto třídu nemá, zobrazí se beze změny. Styly: sekce 21 v css/main.css.
  function aboutPage() {
    var article = document.querySelector('#content .pageArticleDetail');
    if (!article || article.classList.contains('laav-about')) return;
    var header = article.querySelector('header');
    var h1 = header && header.querySelector('h1');
    var original = article.querySelector('.laav-about-page');
    if (!h1 || !original) { article.classList.add('laav-about-skip'); return; }

    var SHOP = '/user/shop/';
    var GALLERY = '/user/documents/upload/gallery/';
    var WICK = '52-2_vonna-svicka-fresh-man-laav-candles-detail-dreveny-knot-kokosovy-vosk.jpg';
    var DARK = '46-4_vonna-svicka-baccarat-rouge-laav-candles-luxusni-rucni-vyroba.jpg';

    function img(src, w, h, alt, extra) {
      return '<img src="' + src + '" width="' + w + '" height="' + h + '" alt="' + alt + '" decoding="async"' +
        (extra || ' loading="lazy"') + '>';
    }
    function product(file, alt, sizes) {
      return img(SHOP + 'big/' + file, 1024, 1365, alt,
        ' loading="lazy" srcset="' + SHOP + 'detail/' + file + ' 423w, ' + SHOP + 'big/' + file + ' 1024w" sizes="' + sizes + '"');
    }
    function value(path, title, text) {
      return '<li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + path + '</svg>' +
        '<h3>' + title + '</h3><p>' + text + '</p></li>';
    }

    header.className = 'laav-about__intro laav-about__wrap';
    h1.textContent = 'Vytváříme atmosféru, která vás doprovází.';
    h1.insertAdjacentHTML('afterend', nbsp('<p class="laav-about__lead">LAAV není jen o svíčkách nebo difuzérech. Je to o pocitu, který si nesete s sebou – ať už zrovna odpočíváte doma, nebo jste na cestách.</p>'));

    var html =
      '<figure class="laav-about__hero laav-about__wrap">' +
        img(ASSETS + 'img/hero_o-nas.webp', 1800, 900, 'Zapálená svíčka LAAV Midnight Essence s dřevěným knotem na kusu dřeva vedle hrušky',
          ' fetchpriority="high"') +
      '</figure>' +

      '<section class="laav-about__story laav-about__wrap" aria-labelledby="laav-about-story">' +
        '<div class="laav-about__pair">' +
          '<figure>' + img(ASSETS + 'img/laav-candles-vadim.webp', 1749, 2336, 'Muž v čepici LAAV chystá svíčky na prodejním stánku') + '</figure>' +
          '<figure>' + img(GALLERY + 'Trh%20-%20LAAV%20candles.jpg', 644, 860, 'Řady vonných svíček LAAV na stole během trhu') + '</figure>' +
        '</div>' +
        '<div class="laav-about__copy">' +
          '<h2 id="laav-about-story">Vše začalo v roce 2023.</h2>' +
          '<p>V naší malé dílně jsme si dali za cíl vnést do každodenních chvil trochu víc klidu a čistoty.</p>' +
          '<p>Věříme, že kvalitní vůně dokáže proměnit náladu v místnosti i v interiéru auta.</p>' +
          '<p>Chceme být vaším přátelským průvodcem světem vůní, který si zakládá na poctivém řemesle a lidském přístupu.</p>' +
        '</div>' +
      '</section>' +

      '<section class="laav-about__quote" aria-label="Naše filozofie">' +
        '<blockquote class="laav-about__wrap"><p><span>„Záleží nám na&nbsp;tom, co dýcháte.</span> <span>Proto nehledáme zkratky.“</span></p></blockquote>' +
      '</section>' +

      '<section class="laav-about__craft laav-about__wrap" aria-labelledby="laav-about-craft">' +
        '<div class="laav-about__copy">' +
          '<h2 id="laav-about-craft">Čisté složení pro váš prostor.</h2>' +
          '<dl class="laav-about__facts">' +
            '<div><dt>Vosk</dt><dd>Pro naše svíčky používáme přírodní kokosový vosk z Anglie.</dd></div>' +
            '<div><dt>Knot</dt><dd>Dřevěné knoty, které při hoření jemně praskají.</dd></div>' +
            '<div><dt>Difuzéry</dt><dd>Auto difuzéry vyrábíme bez alkoholu – pro čistou a dlouhotrvající vůni na každé cestě.</dd></div>' +
            '<div><dt>Esence</dt><dd>Prémiové švýcarské vonné esence s certifikací IFRA, elegantní a vyvážené.</dd></div>' +
          '</dl>' +
        '</div>' +
        '<figure>' + product(WICK, 'Detail hořícího dřevěného knotu ve svíčce LAAV Fresh Man na dřevěném špalku s mechem',
          '(min-width: 1248px) 552px, (min-width: 992px) 45vw, (min-width: 680px) 640px, calc(100vw - 40px)') + '</figure>' +
      '</section>' +

      '<section class="laav-about__values laav-about__wrap" aria-labelledby="laav-about-values">' +
        '<h2 id="laav-about-values">Naše hodnoty</h2>' +
        '<ul>' +
          value('<path d="M5 19C4 10 10 4.5 20 4c0 10-5.500 16-14.500 15z"/><path d="M4 20 14 10"/>',
            'Přírodní původ', 'Kokosový vosk a ingredience s respektem k přírodě.') +
          value('<path d="M8 12.500V5.500a1.500 1.500 0 0 1 3 0V11m0-6.500a1.500 1.500 0 0 1 3 0V11m0-5a1.500 1.500 0 0 1 3 0v8c0 4-2.500 7-6 7-2.700 0-4-1.200-5.500-3.700L3.700 13a1.500 1.500 0 0 1 2.500-1.500L8 14"/>',
            'Ruční výroba', 'Každý kus prošel našima rukama v pardubické dílně.') +
          value('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17"/>',
            'Minimalismus', 'Design, který neruší, ale dotváří váš domov i auto.') +
          value('<path d="M12 3c1 4 6 6.500 6 11.500a6 6 0 0 1-12 0C6 11 8.500 9.500 9 7c2 1.500 2.500 3 2.500 4.500C13 9.500 13 6 12 3z"/>',
            'Udržitelná radost', 'Navrženo pro dlouhé hoření a radost bez zbytečné zátěže.') +
        '</ul>' +
      '</section>' +

      '<section class="laav-about__cta" aria-labelledby="laav-about-cta">' +
        '<div class="laav-about__cta-copy">' +
          '<h2 id="laav-about-cta">Objevte vůni, která je vám blízká.</h2>' +
          '<p>Najděte svou vůni pro chvíle klidu doma i na cestách.</p>' +
          '<div class="laav-about__actions">' +
            '<a class="laav-about__btn" href="/vonne-svicky/"><span>Objevte naše vůně</span><svg viewBox="0 0 22 12" aria-hidden="true" focusable="false"><path d="M0 6h20M15.500 1.500 20 6l-4.500 4.500"/></svg></a>' +
            '<a class="laav-about__more" href="/difuzery-do-auta/">Difuzéry do auta</a>' +
          '</div>' +
        '</div>' +
        '<figure>' + product(DARK, 'Svíčka LAAV Rouge Santal v černé dóze na naplaveném dřevě',
          '(min-width: 992px) 50vw, 100vw') + '</figure>' +
      '</section>';

    var box = original.parentElement === article ? original : original.parentElement;
    box.remove();
    header.insertAdjacentHTML('afterend', nbsp(html));
    article.classList.add('laav-about');
  }

  /* ---------- Produktové výpisy: kategorie, vyhledávání, karty (styly: sekce 22 v css/main.css) ---------- */
  // Data, košík, řazení, filtry i stránkování zůstávají nativní – skript jen doplňuje prezentaci.
  // Po každém AJAX překreslení Shoptetu se vše doplní znovu (funkce shopRefresh je idempotentní).

  // Jediné redakční texty, které Shoptet nemá kam uložit. Klíč = poslední část adresy kategorie.
  var LAAV_CATEGORY_COPY = {
    'vanocni-darky': { all: 'Všechny dárky' }
  };

  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function setText(node, text) { if (node && node.textContent !== text) node.textContent = text; }
  function plural(n) { return n === 1 ? 'produkt' : (n > 1 && n < 5 ? 'produkty' : 'produktů'); }
  function pathOf(a) { return new URL(a.getAttribute('href'), location.href).pathname; }
  // adresa kategorie bez stránkování a bez filtru v cestě
  function categoryPath() { return location.pathname.replace(/strana-\d+\/$/, '').replace(/:[^/]*\/$/, '/'); }
  function label(a) { return a.textContent.replace(/^[^0-9A-Za-zÀ-ž]+/, '').trim(); }

  /* Product Card: stav skladu a typ produktu z názvu („Název - vonná svíčka“) */
  function shopCards() {
    qa('.products.products-block .p, .products.product-slider .p').forEach(function (card) {
      var stock = q('.availability', card);
      if (stock && !stock.getAttribute('data-laav-stock')) {
        var t = stock.textContent;
        stock.setAttribute('data-laav-stock',
          /nedostup|vyprod|není skladem/i.test(t) ? 'out' : (/skladem/i.test(t) ? 'in' : 'other'));
      }
      var name = q('a.name [data-testid="productCardName"]', card);
      if (!name || name.children.length || name.getAttribute('data-laav')) return;
      name.setAttribute('data-laav', '1');
      var m = /^\s*(.*\S)(\s+[-–]\s+)([^-–]{3,40}?)\s*$/.exec(name.textContent);
      if (!m) return;
      // textContent zůstává stejný (mikrodata, analytika, čtečky), mění se jen rozložení
      var type = el('span', 'laav-type');
      type.appendChild(el('span', 'sr-only', m[2]));
      type.appendChild(el('span', 'laav-type__text', m[3]));
      name.textContent = m[1];
      name.appendChild(type);
    });
  }

  /* Add to Cart: stav „přidávám“ (odeslání řeší Shoptet) */
  function shopAddState() {
    function done() {
      qa('.p-tools .btn.is-loading').forEach(function (b) { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); });
    }
    document.addEventListener('submit', function (e) {
      var btn = e.target.closest && e.target.closest('.products .p-tools form') && q('.btn', e.target);
      if (!btn) return;
      btn.classList.add('is-loading');
      btn.setAttribute('aria-busy', 'true');
      setTimeout(done, 5000);
    }, true);
    ['ShoptetDOMCartContentLoaded', 'ShoptetDOMCartCountUpdated'].forEach(function (n) { document.addEventListener(n, done); });
  }

  /* Strom kategorií bereme z (skrytého) sidebaru – vždy odpovídá administraci */
  function categoryTree(content) {
    var path = categoryPath();
    var link = qa('.box-categories .categories a', content).filter(function (a) { return pathOf(a) === path; })[0];
    var group = link && link.closest('.categories');
    var top = group && q(':scope > .topic > a', group);
    // na telefonech Shoptet postranní strom kategorií nemusí vykreslit
    if (!top) return categoryTreeFallback(content, path);
    // strom: .categories > .topic > a (hlavní kategorie) + ul > li > a (podkategorie, případně další úroveň)
    var li = link.closest('li');
    var head = top, kids = qa(':scope > ul > li > a', group), parent = '';
    if (li) {
      var up = li.parentElement.closest('li');
      parent = label(up ? q(':scope > a', up) : top);
      if (q(':scope > ul', li)) { head = link; kids = qa(':scope > ul > li > a', li); }
      else if (up) { head = q(':scope > a', up); kids = qa(':scope > ul > li > a', up); }
    }
    var items = [];
    if (kids.length) {
      var key = pathOf(head).split('/').filter(Boolean).pop();
      items.push({ href: pathOf(head), text: (LAAV_CATEGORY_COPY[key] || {}).all || 'Vše' });
      kids.forEach(function (a) { items.push({ href: pathOf(a), text: label(a) }); });
    }
    return { path: path, items: items, parent: parent };
  }

  /* Záloha bez postranního stromu: hlavní menu, případně dlaždice podkategorií na stránce */
  function categoryTreeFallback(content, path) {
    var head = null, kids = [], parent = '';
    qa('#navigation .menu-level-1 > li').some(function (li) {
      var top = q(':scope > a', li);
      var subs = qa(':scope > ul > li > a, :scope > ul > li > div > a', li);
      if (!top || !subs.length) return false;
      var child = subs.some(function (a) { return pathOf(a) === path; });
      if (!child && pathOf(top) !== path) return false;
      head = top;
      kids = subs;
      if (child) parent = label(top);
      return true;
    });
    var base = head ? pathOf(head) : path;
    if (!head) kids = qa('.subcategories li a', content);
    var items = [];
    if (kids.length) {
      var key = base.split('/').filter(Boolean).pop();
      items.push({ href: base, text: (LAAV_CATEGORY_COPY[key] || {}).all || 'Vše' });
      kids.forEach(function (a) { items.push({ href: pathOf(a), text: label(a) }); });
    }
    return { path: path, items: items, parent: parent };
  }

  /* Category Hero + Category Navigation */
  function categoryHero(content, tree) {
    var top = q('.category-top', content);
    if (!top || top.getAttribute('data-laav')) return;
    top.setAttribute('data-laav', '1');
    var h1 = q('h1', top);
    var perex = q('.category-perex', top);

    if (perex) {
      var first = null;
      qa(':scope > p', perex).forEach(function (p) {
        if (!p.textContent.trim() && !q('img', p)) p.classList.add('laav-blank');
        else if (!first && !p.classList.contains('laav-eyebrow')) first = p;
      });
      var strong = first && q('strong, b', first);
      if (strong) {
        var head = strong.textContent.trim();
        if (head && head.length <= 90 && first.textContent.trim().indexOf(head) === 0) {
          strong.classList.add('laav-headline');
          first.classList.add('laav-has-headline');
        }
      }
      var length = perex.textContent.trim().length;
      if (length > 160) {
        var clamp = length > 380 ? 'is-clamped' : 'is-clamped-mobile';
        perex.classList.add(clamp);
        var more = el('button', 'laav-more-text' + (length > 380 ? '' : ' laav-more-text--mobile'), 'Číst více');
        more.type = 'button';
        more.setAttribute('aria-expanded', 'false');
        more.addEventListener('click', function () {
          var open = !perex.classList.toggle(clamp);
          more.setAttribute('aria-expanded', String(open));
          more.textContent = open ? 'Méně' : 'Číst více';
        });
        perex.insertAdjacentElement('afterend', more);
      }
    }

    if (tree.items.length < 2) return;
    var nav = el('nav', 'laav-subnav');
    nav.setAttribute('aria-label', 'Podkategorie');
    var ul = el('ul');
    tree.items.forEach(function (item) {
      var li = el('li');
      var a = el('a', '', item.text);
      a.href = item.href;
      if (item.href === tree.path) a.setAttribute('aria-current', 'page');
      li.appendChild(a);
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    top.insertAdjacentElement('afterend', nav);
    top.classList.add('laav-has-nav');
    var current = q('a[aria-current]', ul);
    if (current && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = current.parentElement.offsetLeft - 16;
  }

  /* Product Toolbar + Sorting Dropdown (volby i akce přebírá z nativních tlačítek řazení) */
  function categoryToolbar(content, total) {
    var header = q('#category-header', content);
    if (!header) return;
    var bar = q('.laav-toolbar', header);
    if (!bar) {
      bar = el('div', 'laav-toolbar');
      bar.innerHTML =
        '<p class="laav-toolbar__count" aria-live="polite"></p>' +
        '<div class="laav-toolbar__actions">' +
          '<button type="button" class="laav-filter-btn" aria-haspopup="dialog" aria-expanded="false" style="display:none">' +
            '<svg class="laav-icon" viewBox="0 0 18 12" aria-hidden="true" focusable="false"><path d="M1 1h16M4 6h10M7 11h4"/></svg><span>Filtry</span>' +
          '</button>' +
        '</div>';
      var controls = qa('.listSorting__control', header);
      if (controls.length) {
        var wrap = el('label', 'laav-sort');
        wrap.appendChild(el('span', 'sr-only', 'Řadit produkty'));
        var select = el('select');
        controls.forEach(function (c) {
          var o = el('option', '', c.textContent.trim());
          o.value = c.getAttribute('data-sort');
          o.selected = c.classList.contains('listSorting__control--current');
          select.appendChild(o);
        });
        select.addEventListener('change', function () {
          var target = qa('#category-header .listSorting__control').filter(function (c) { return c.getAttribute('data-sort') === select.value; })[0];
          if (target) target.click();
        });
        wrap.appendChild(select);
        wrap.insertAdjacentHTML('beforeend', '<svg class="laav-icon" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="m2 4 4 4 4-4"/></svg>');
        q('.laav-toolbar__actions', bar).appendChild(wrap);
        header.classList.add('laav-ready');
      }
      header.appendChild(bar);
    }
    setText(q('.laav-toolbar__count', bar), total + ' ' + plural(total));
  }

  /* Filter Drawer: nativní blok filtrů Shoptetu, jen přesunutý ze sidebaru a vysunovaný z boku */
  function categoryFilters(content, total) {
    var host = q('#filters-wrapper', content);
    var wrapper = q('.filters-wrapper', content);
    var button = q('.laav-filter-btn', content);
    if (!host || !wrapper || !button) return [];
    if (wrapper.parentElement !== host) host.appendChild(wrapper);

    if (!q('.laav-drawer__head', wrapper)) {
      var head = el('div', 'laav-drawer__head');
      head.innerHTML = '<h2 class="laav-drawer__title" id="laav-drawer-title">Filtry</h2>' +
        '<button type="button" class="laav-drawer__close" aria-label="Zavřít filtry">×</button>';
      var foot = el('div', 'laav-drawer__foot');
      foot.innerHTML = '<button type="button" class="laav-drawer__apply"></button>';
      wrapper.insertBefore(head, wrapper.firstChild);
      wrapper.appendChild(foot);
      wrapper.setAttribute('role', 'dialog');
      wrapper.setAttribute('aria-modal', 'true');
      wrapper.setAttribute('aria-labelledby', 'laav-drawer-title');
    }
    setText(q('.laav-drawer__apply', wrapper), 'Zobrazit ' + total + ' ' + plural(total));

    var params = new URLSearchParams(location.search);
    var priceActive = params.has('priceMin') || params.has('priceMax');
    var min = parseFloat((q('#categoryMinValue', wrapper) || {}).textContent);
    var max = parseFloat((q('#categoryMaxValue', wrapper) || {}).textContent);
    // při jediné ceně v kategorii vrací Shoptet rozsah cena až cena + 1: posuvník pak nic nefiltruje
    var priceUseful = priceActive || max - min > 1;
    var useful = priceUseful;
    var slider = q('.slider-wrapper', wrapper);
    if (slider) slider.classList.toggle('laav-single', !priceUseful);

    var active = [];
    qa('.filter-section:not(.filter-section-button):not(.filter-section-count)', wrapper).forEach(function (section) {
      var inputs = qa('input[type="checkbox"], input[type="radio"]', section);
      var checked = inputs.filter(function (i) { return i.checked; });
      // filtr s jedinou volbou nic nezúží, proto se nenabízí
      var single = inputs.length === 1 && !checked.length;
      section.classList.toggle('laav-single', single);
      if (!single && (inputs.length || q('select', section))) useful = true;
      checked.forEach(function (input) {
        var lab = qa('label', section).filter(function (l) { return l.htmlFor === input.id; })[0];
        var copy = lab && lab.cloneNode(true);
        if (copy) qa('.filter-count', copy).forEach(function (c) { c.remove(); });
        active.push({ id: input.id, text: copy ? copy.textContent.replace(/\s+\d+\s*$/, '').trim() : 'Filtr' });
      });
    });
    if (priceActive) active.push({ price: true, text: 'Cena: ' + (params.get('priceMin') || min) + ' – ' + (params.get('priceMax') || max) + ' Kč' });

    var display = active.length || (useful && total > 1) ? '' : 'none';
    if (button.style.display !== display) button.style.display = display;
    setText(q('span', button), 'Filtry' + (active.length ? ' (' + active.length + ')' : ''));
    return active;
  }

  function categoryChips(content, active) {
    var header = q('#category-header', content);
    if (!header) return;
    var box = q('.laav-chips', content);
    var key = active.map(function (a) { return a.text; }).join('|');
    if (box && box.getAttribute('data-key') === key) return;
    if (box) box.remove();
    if (!active.length) return;
    box = el('div', 'laav-chips');
    box.setAttribute('data-key', key);
    active.forEach(function (a) {
      var chip = el('button', '', a.text + '  ×');
      chip.type = 'button';
      chip.setAttribute('aria-label', 'Zrušit filtr ' + a.text);
      chip.addEventListener('click', function () {
        if (a.price) {
          var u = new URL(location.href);
          u.searchParams.delete('priceMin');
          u.searchParams.delete('priceMax');
          location.assign(u);
          return;
        }
        var input = document.getElementById(a.id);
        if (input) input.click();
      });
      box.appendChild(chip);
    });
    var reset = el('button', 'laav-chips__reset', 'Zrušit vše');
    reset.type = 'button';
    reset.addEventListener('click', function () { location.assign(categoryPath()); });
    box.appendChild(reset);
    header.insertAdjacentElement('afterend', box);
  }

  /* Empty State */
  function emptyState(title, text, links) {
    var box = el('div', 'laav-empty');
    box.appendChild(el('h2', '', title));
    box.appendChild(el('p', '', text));
    var actions = el('div', 'laav-empty__actions');
    links.forEach(function (l) {
      var a = el('a', '', l.text);
      a.href = l.href;
      actions.appendChild(a);
    });
    box.appendChild(actions);
    return box;
  }
  function mainCategories() {
    return qa('#navigation .navigation-in > ul > li > a').slice(0, 3).map(function (a) {
      return { href: pathOf(a), text: label(a) };
    });
  }

  /* Pagination: „Zobrazeno X z Y“ nad nativním stránkováním */
  function shownCount(controls, shown, total) {
    var p = q('.laav-shown', controls);
    if (!p) { p = el('p', 'laav-shown'); controls.appendChild(p); }
    setText(p, 'Zobrazeno ' + shown + ' z ' + total + (total === 1 ? ' produktu' : ' produktů'));
  }

  function categoryPage(content) {
    var tree = categoryTree(content);
    var shown = qa('#products .product', content).length;
    var native = q('.itemsTotal strong', content);
    var total = native ? parseInt(native.textContent.replace(/\D/g, ''), 10) || shown : shown;
    categoryHero(content, tree);
    categoryToolbar(content, total);
    categoryChips(content, categoryFilters(content, total));
    var controls = q('.listingControls', content);
    if (controls && shown) shownCount(controls, shown, total);

    var area = q('.category-content-wrapper', content);
    if (area && !shown && !q('.laav-empty', area)) {
      var filtered = !!q('.laav-chips', content) || location.pathname !== tree.path || !!location.search;
      var nativeEmpty = q('.empty-content', area);
      if (filtered && nativeEmpty) nativeEmpty.classList.add('laav-off');
      if (filtered) area.appendChild(emptyState('Nic jsme nenašli', 'Zvoleným filtrům neodpovídá žádný produkt.', [{ href: tree.path, text: 'Zrušit filtry' }]));
      else if (!nativeEmpty && tree.items.length < 2) area.appendChild(emptyState('Zatím tu nic není', 'Podívejte se na ostatní nabídku.', mainCategories()));
    }
  }

  function searchPage(content) {
    var found = q('#products-found', content) || q('.search-results', content);
    if (!found) return;
    var shown = qa('.products .product', found).length;
    if (!shown) {
      if (q('.search-products-heading', found) && !q('.laav-empty', found)) {
        found.appendChild(emptyState('Nic jsme nenašli', 'Zkuste jiné slovo, nebo se podívejte do kategorií.', mainCategories()));
        content.classList.add('laav-has-empty');
      }
      return;
    }
    var controls = q('.listingControls', content);
    if (!controls) { controls = el('div', 'listingControls'); found.appendChild(controls); }
    var native = q('.itemsTotal strong', controls);
    shownCount(controls, shown, native ? parseInt(native.textContent, 10) || shown : shown);
  }

  /* Benefity: stejné linkové ikony jako na /o-nas/, texty zůstávají z administrace */
  var BENEFIT_ICONS = [
    [/doruč/i, '<path d="M12 3 4 6v5c0 5 3.500 8 8 10 4.500-2 8-5 8-10V6z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>'],
    [/expedic/i, '<path d="M2.500 6.500h11v10h-11zM13.500 10h4l3 3.500v3h-7"/><circle cx="7" cy="17.500" r="1.700"/><circle cx="17" cy="17.500" r="1.700"/>'],
    [/slož/i, '<path d="M5 19C4 10 10 4.500 20 4c0 10-5.500 16-14.500 15z"/><path d="M4 20 14 10"/>'],
    [/výrob/i, '<path d="M8 12.500V5.500a1.500 1.500 0 0 1 3 0V11m0-6.500a1.500 1.500 0 0 1 3 0V11m0-5a1.500 1.500 0 0 1 3 0v8c0 4-2.500 7-6 7-2.700 0-4-1.200-5.500-3.700L3.700 13a1.500 1.500 0 0 1 2.500-1.500L8 14"/>']
  ];
  // kratší texty benefitů pro mobil (dlouhé z administrace zůstávají na větších šířkách)
  var BENEFIT_SHORT = [[/doruč/i, 'Pečlivě zabaleno'], [/expedic/i, 'Rychle k vám'], [/slož/i, 'Šetrné ingredience'], [/výrob/i, 'Vyrobeno v Česku']];
  function benefitShort(item, title) {
    var data = q('.benefitBanner__data', item);
    var match = BENEFIT_SHORT.filter(function (i) { return i[0].test(title); })[0];
    if (!data || !match || q('.laav-short', data)) return;
    var long = el('span', 'laav-long');
    while (data.firstChild) long.appendChild(data.firstChild);
    data.appendChild(long);
    data.appendChild(el('span', 'laav-short', match[1]));
  }

  function benefitIcons() {
    qa('.benefitBanner:is(.position--benefitCategory, .position--benefitHomepage, .position--benefitProduct) .benefitBanner__item').forEach(function (item) {
      var pic = q('.benefitBanner__picture', item);
      var title = q('.benefitBanner__title', item);
      if (title) benefitShort(item, title.textContent);
      if (!pic || !title || q('svg', pic)) return;
      var match = BENEFIT_ICONS.filter(function (i) { return i[0].test(title.textContent); })[0];
      if (!match) return; // neznámý benefit si nechá svůj obrázek
      qa('img', pic).forEach(function (img) { img.style.display = 'none'; });
      pic.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + match[1] + '</svg>');
    });
  }

  function shopRefresh() {
    shopCards();
    var content = document.getElementById('content');
    if (!content) return;
    var body = document.body.classList;
    if (body.contains('type-category')) { categoryPage(content); benefitIcons(); }
    if (body.contains('type-search')) { searchPage(content); benefitIcons(); }
    if (body.contains('type-index') || body.contains('type-product')) benefitIcons();
  }

  function drawerEvents() {
    var body = document.body;
    var downInside = false;
    function isOpen() { return body.classList.contains('laav-filters-open'); }
    function expanded(v) { qa('.laav-filter-btn').forEach(function (b) { b.setAttribute('aria-expanded', String(v)); }); }
    function open() {
      body.classList.add('laav-filters-open');
      expanded(true);
      var close = q('.laav-drawer__close');
      if (close) close.focus();
    }
    function close() {
      if (!isOpen()) return;
      body.classList.remove('laav-filters-open');
      expanded(false);
      var b = q('.laav-filter-btn');
      if (b) b.focus();
    }
    document.addEventListener('pointerdown', function (e) { downInside = !!e.target.closest('.filters-wrapper'); }, true);
    document.addEventListener('click', function (e) {
      if (e.target.closest('.laav-filter-btn')) { e.preventDefault(); open(); return; }
      if (e.target.closest('.laav-drawer__close, .laav-drawer__apply')) { e.preventDefault(); close(); return; }
      // klik mimo panel ho zavře (tažení posuvníku ceny ven z panelu se nepočítá)
      if (isOpen() && !downInside && e.isTrusted && !e.target.closest('.filters-wrapper')) { e.preventDefault(); e.stopPropagation(); close(); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var panel = q('.filters-wrapper');
      if (!panel) return;
      var items = qa('button, a[href], input:not([type="hidden"]), select, [tabindex="0"]', panel)
        .filter(function (n) { return n.offsetParent !== null && !n.disabled; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function shopListing() {
    var queued = false;
    shopAddState();
    drawerEvents();
    shopRefresh();
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; shopRefresh(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- Homepage (styly: sekce 23 v css/main.css) ---------- */
  // Fotky, odkazy, produkty, benefity, recenze, sezónní kampaň i závěrečný text se berou z administrace.
  // Skript je jen skládá do sekcí; když v administraci něco chybí, sekce se vynechá.
  var ARROW = '<svg class="laav-arrow" viewBox="0 0 22 12" aria-hidden="true" focusable="false"><path d="M0 6h20M15.5 1.5 20 6l-4.5 4.5"/></svg>';

  function sectionHead(title, lead) {
    var head = el('div', 'laav-head laav-wrap');
    head.appendChild(el('h2', '', nbsp(title)));
    if (lead) head.appendChild(el('p', 'laav-lead', nbsp(lead)));
    return head;
  }

  function link(cls, href, text) {
    var a = el('a', cls, text);
    a.href = href;
    return a;
  }

  /* Category Card: nativní banner (odkaz, fotka, měření) zůstává, doplní se řádek s názvem a šipkou.
     Banner v administraci míří na zkrácenou adresu, kartu proto vede na adresu kategorie jako menu. */
  var LAAV_HERO_HREF = { 'vonne-svicky': '/kategorie/vonne-svicky/', 'difuzery-do-auta': '/kategorie/difuzery-do-auta/' };

  function homeHero() {
    qa('.next-to-carousel-banners .banner-wrapper > a').forEach(function (a) {
      var img = q(':scope > img', a);
      var native = q('.extended-banner-title', a);
      var title = native && native.textContent.replace(/[\s›»>→]+$/, '').trim();
      if (!img || !title) return;
      var key = pathOf(a).split('/').filter(Boolean).pop();
      if (LAAV_HERO_HREF[key]) a.setAttribute('href', LAAV_HERO_HREF[key]);
      a.setAttribute('data-laav-cat', key);
      var media = el('span', 'laav-card__media');
      a.insertBefore(media, img);
      media.appendChild(img);
      img.alt = ''; // odkaz pojmenovává nadpis, fotka je ilustrační
      var body = el('span', 'laav-card__body');
      body.appendChild(el('h2', '', title));
      body.insertAdjacentHTML('beforeend', ARROW);
      a.appendChild(body);
      a.classList.add('laav-card');
    });
  }

  /* Oblíbené produkty: do 8 kusů Product Grid, víc kusů nechá nativní carousel Shoptetu.
     Třídu je potřeba změnit dřív, než Shoptet na DOMContentLoaded carousel spustí. */
  function homeProducts(content) {
    var actions = null;
    qa(':scope > .products-wrapper', content).forEach(function (wrap, i) {
      var title = wrap.previousElementSibling;
      if (title && title.classList.contains('homepage-group-title')) {
        var head = sectionHead(title.textContent.trim(), i ? '' : 'Objevte favority našich zákazníků.');
        if (!i) head.classList.add('laav-head--first');
        content.insertBefore(head, title);
        title.classList.add('laav-off');
      }
      var list = q(':scope > .products', wrap);
      if (!list) return;
      if (!q(':scope > .products-block', list) && list.children.length <= 8) {
        list.classList.remove('product-slider');
        list.classList.add('products-block');
      } else list.setAttribute('data-columns', '4');
      if (actions) actions.remove();
      actions = el('div', 'laav-actions');
      actions.appendChild(link('', '/vonne-svicky/', 'Všechny svíčky'));
      actions.appendChild(link('', '/difuzery-do-auta/', 'Všechny difuzéry'));
      wrap.insertAdjacentElement('afterend', actions);
    });
    return actions;
  }

  /* Testimonial: čte recenze z banneru „Říkají o nás“. Recenze bez textu se nezobrazují. */
  function homeReviews(content) {
    var title = qa('.homepage-banners-full-width .homepage-group-title', content)
      .filter(function (t) { return /říkají o nás/i.test(t.textContent); })[0];
    var grid = title && title.nextElementSibling;
    var banner = title && title.closest('.banner-wrapper');
    if (!grid || !banner) return null;

    var items = Array.prototype.map.call(grid.children, function (card) {
      var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      var node, texts = [], stars = 0;
      while ((node = walker.nextNode())) {
        var t = node.textContent.replace(/\s+/g, ' ').trim();
        if (!t) continue;
        if (/^[★☆ ]+$/.test(t)) stars += (t.match(/★/g) || []).length;
        else texts.push(t);
      }
      var source = '';
      if (texts.length > 1 && /recenze/i.test(texts[texts.length - 1])) source = texts.pop();
      var a = card.matches('a[href]') ? card : (q('a[href]', card) || card.closest('a[href]'));
      var photo = q('img', card);
      return {
        name: texts[0], text: texts.slice(1).join(' '), stars: stars, source: source || 'Recenze na Google',
        href: a && a.getAttribute('href'), photo: photo && (photo.getAttribute('data-src') || photo.getAttribute('src'))
      };
    }).filter(function (r) { return r.name && r.text; });
    if (!items.length) return null;

    var section = el('section', 'laav-reviews laav-wrap');
    section.appendChild(sectionHead('Říkají o nás'));
    var ul = el('ul');
    items.forEach(function (r) {
      var li = el('li');
      if (r.stars) {
        var stars = el('span', 'laav-reviews__stars', new Array(r.stars + 1).join('★'));
        stars.setAttribute('role', 'img');
        stars.setAttribute('aria-label', 'Hodnocení ' + r.stars + ' z 5');
        li.appendChild(stars);
      }
      li.appendChild(el('blockquote', '', r.text));
      var by = el('div', 'laav-reviews__by');
      if (r.photo) {
        var img = el('img');
        img.src = r.photo;
        img.alt = '';
        img.loading = 'lazy';
        img.width = img.height = 40;
        by.appendChild(img);
      }
      var who = el('div');
      who.appendChild(el('span', 'laav-reviews__name', r.name));
      if (r.href) {
        var src = link('laav-reviews__source', r.href, r.source);
        src.target = '_blank';
        src.rel = 'noopener';
        src.setAttribute('aria-label', r.source + ' – ' + r.name + ' (otevře se v novém okně)');
        who.appendChild(src);
      } else who.appendChild(el('span', 'laav-reviews__source', r.source));
      by.appendChild(who);
      li.appendChild(by);
      ul.appendChild(li);
    });
    section.appendChild(ul);
    // obsah nahradíme uvnitř obalu banneru, aby zůstalo jeho měření
    var host = q(':scope > span', banner) || banner;
    host.textContent = '';
    host.appendChild(section);
    return banner;
  }

  function homeStory() {
    var section = el('section', 'laav-story laav-wrap');
    section.setAttribute('aria-labelledby', 'laav-story-title');
    section.innerHTML = nbsp(
      '<div class="laav-story__copy">' +
        '<h2 id="laav-story-title">Vůně s vlastním příběhem.</h2>' +
        '<p>Od roku 2023 vytváříme vůně s důrazem na poctivé řemeslo, kvalitní ingredience a nadčasový design.</p>' +
        '<a class="laav-btn" href="/o-nas/"><span>Náš příběh</span>' + ARROW + '</a>' +
      '</div>' +
      '<figure><img src="' + ASSETS + 'img/laav-candles-vadim.webp" width="1749" height="2336"' +
        ' loading="lazy" decoding="async" alt="Muž v čepici LAAV chystá svíčky na prodejním stánku"></figure>');
    return section;
  }

  /* Brand Statement: nadpis a text zůstávají z administrace (úvodní text homepage) */
  function homeStatement(content) {
    var wrapper = q(':scope > .welcome-wrapper', content);
    var box = wrapper && q('.welcome', wrapper);
    var head = box && q(':scope > .h1', box);
    if (!head) return;
    var h2 = el('h2', '', head.textContent.trim());
    box.replaceChild(h2, head);
    qa('p', box).forEach(function (p) {
      if (!p.textContent.trim()) p.remove();
    });
    var cta = link('laav-btn', '/vonne-svicky/', '');
    cta.appendChild(el('span', '', 'Objevte svět LAAV'));
    cta.insertAdjacentHTML('beforeend', ARROW);
    box.appendChild(cta);
    wrapper.classList.add('laav-statement');
    content.appendChild(wrapper);
  }

  function homePage() {
    var content = document.getElementById('content');
    if (!content || content.classList.contains('laav-home')) return;
    content.classList.add('laav-home');

    // jediný H1 patří před rozcestník, aby seděla hierarchie nadpisů
    var h1 = q(':scope > h1', content);
    var hero = q('.carousel-wrapper');
    if (h1 && hero) hero.parentNode.insertBefore(h1, hero);
    homeHero();

    var anchor = homeProducts(content) || q(':scope > .benefit-banners-full-width', content);
    function place(node) {
      if (!node) return;
      if (anchor) anchor.insertAdjacentElement('afterend', node);
      else content.appendChild(node);
      anchor = node;
    }
    // sezónní kampaň: banner z administrace s obsahem .laav-campaign (vypnutím banneru sekce zmizí)
    qa('.laav-campaign', content).forEach(function (campaign) {
      // výměna jen této fotky; po nahrání jiné fotky v administraci se nic nepřepisuje
      var xmas = q('figure img[src*="181_pro-ni-set-1-1"], figure img[src*="x-mass-gift_img"]', campaign);
      if (xmas) {
        campaign.classList.add('laav-campaign--xmas');
        xmas.width = 1260;
        xmas.height = 812;
        xmas.src = ASSETS + 'img/x-mass-gift_img.webp';
      }
      var a = q('a[href]', campaign);
      if (a) {
        a.classList.add('laav-btn');
        a.insertAdjacentHTML('beforeend', ARROW);
      }
      place(campaign.closest('.banner-wrapper') || campaign);
    });
    place(homeReviews(content));
    place(homeStory());
    homeStatement(content);
  }

  /* ---------- Drobečková navigace (styly: sekce 24 v css/main.css) ---------- */
  // Nativní BreadcrumbList Shoptetu zůstává. Texty se nemění, typ produktu se jen vizuálně skryje.
  var PRODUCT_TYPE_RE = /^(.*?\S)(\s+[-–—]\s+)(vonná svíčka|difuzér do auta|dárkový set(?:\s.*)?)\s*$/i;

  function breadcrumbs() {
    var nav = q('.breadcrumbs');
    if (!nav || nav.getAttribute('data-laav')) return;
    var items = qa(':scope > [itemprop="itemListElement"]', nav);
    if (!items.length) return;
    nav.setAttribute('data-laav', '1');
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Drobečková navigace');
    var last = items[items.length - 1];
    var parent = items[items.length - 2];
    var name = q('[itemprop="name"]', last) || last;
    last.classList.add('laav-crumb-current');
    name.setAttribute('aria-current', 'page');
    if (parent) parent.classList.add('laav-crumb-parent');

    // zkrácení jen tehdy, když typ produktu říká už nadřazená kategorie
    // Shoptet má za textem ještě prázdný span, proto se pracuje jen s prvním textovým uzlem
    var text = name.firstChild && name.firstChild.nodeType === 3 ? name.firstChild : null;
    var m = text && document.body.classList.contains('type-product') && text.textContent.trim().match(PRODUCT_TYPE_RE);
    if (m) {
      var above = items.slice(0, -1).map(function (i) { return i.textContent; }).join(' ');
      var needle = /svíčk/i.test(m[3]) ? /svíčk/i : (/difuz/i.test(m[3]) ? /difuz/i : /dárk/i);
      if (needle.test(above)) {
        text.textContent = m[1];
        name.insertBefore(el('span', 'laav-vh', m[2] + m[3]), text.nextSibling);
      }
    }

    // mobil: když se cesta nevejde na řádek, zůstane jen návrat do nadřazené úrovně
    function fit() {
      nav.classList.remove('laav-crumbs--compact');
      if (!parent || window.innerWidth > 767) return;
      var top = items[0].getBoundingClientRect().top;
      var wraps = items.some(function (i) { return i.getBoundingClientRect().top - top > 6 || i.getBoundingClientRect().height > 30; });
      if (wraps) nav.classList.add('laav-crumbs--compact');
    }
    var queued = false;
    window.addEventListener('resize', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fit(); });
    });
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }

  /* ---------- Produktový detail (styly: sekce 25 v css/main.css) ---------- */
  // Data, galerie, varianty a košík zůstávají nativní. Popis z administrace se jen rozdělí do bloků
  // podle nadpisů „Vonné tóny“, „Charakteristika“ a „Jak pečovat / používat“. Nerozpoznaný text zůstává v popisu.
  function textLines(root) {
    var clone = root.cloneNode(true);
    qa('h4:first-child', clone).forEach(function (h) { if (/detailní popis/i.test(h.textContent)) h.remove(); });
    qa('br', clone).forEach(function (b) { b.replaceWith('\n'); });
    qa('p, div, h2, h3, h4, h5', clone).forEach(function (b) { b.append('\n\n'); });
    return clone.textContent.replace(/ /g, ' ').split('\n').map(function (l) { return l.trim(); });
  }

  function parseDescription(root) {
    // bohatší obsah (odkazy, obrázky, tabulky, seznamy) se nerozebírá
    if (!root || q('a[href], img, table, iframe, video, ul, ol', root)) return null;
    var out = { notes: [], specs: [], care: [], rest: [] };
    var mode = 'rest';
    textLines(root).forEach(function (line) {
      var m;
      if (/^vonn[éý] t[oó]ny\s*:?$/i.test(line)) { mode = 'notes'; return; }
      if (/^charakteristika\s*:?$/i.test(line)) { mode = 'specs'; return; }
      if (line.length < 60 && /^(jak (pečovat|používat|se starat)|návod|péče o|bezpečnost|upozornění\s*:?$)/i.test(line)) {
        mode = 'care';
        out.care.push({ title: line.replace(/\s*:$/, ''), lines: [] });
        return;
      }
      if (mode === 'care') { out.care[out.care.length - 1].lines.push(line); return; }
      if (mode === 'notes' || mode === 'specs') {
        if (!line) return;
        m = mode === 'notes' ? line.match(/^(hlava|srdce|základ)\s*:\s*(.+)$/i) : line.match(/^([^:]{2,30}):\s*(.+)$/);
        if (m) { out[mode].push([m[1], m[2]]); return; }
        mode = 'rest';
      }
      out.rest.push(line);
    });
    return out;
  }

  function paragraphs(lines) {
    var box = el('div', 'laav-acc__body');
    lines.join('\n').split(/\n{2,}/).forEach(function (t) {
      if (t.trim()) box.appendChild(el('p', '', nbsp(t.trim()).replace(/\n/g, ' ')));
    });
    return box;
  }

  function accordion(title, body, open) {
    var d = el('details', 'laav-acc__item');
    var s = el('summary');
    s.appendChild(el('h2', '', title));
    d.appendChild(s);
    d.appendChild(body);
    if (open) d.open = true;
    return d;
  }

  function capitalize(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  function productTitle(node) {
    var m = node && !node.children.length && node.textContent.trim().match(PRODUCT_TYPE_RE);
    if (!m) return;
    node.textContent = m[1];
    var type = el('span', 'laav-title-type');
    type.appendChild(el('span', 'laav-vh', m[2]));
    type.appendChild(document.createTextNode(m[3]));
    node.appendChild(type);
  }

  function scentCharacter(box) {
    var tag = box && qa('strong, b', box).filter(function (n) { return n.textContent.indexOf('•') !== -1; })[0];
    if (!tag) return;
    var words = tag.textContent.split('•').map(function (w) { return capitalize(w.trim().toLocaleLowerCase('cs')); }).filter(Boolean);
    var list = el('ul', 'laav-character');
    words.forEach(function (w) { list.appendChild(el('li', '', w)); });
    while (tag.nextSibling && tag.nextSibling.nodeName === 'BR') tag.nextSibling.remove();
    tag.remove();
    box.insertBefore(list, box.firstChild);
  }

  function keyFacts(specs) {
    var picked = [/^(hmotnost|objem)/i, /^(doba hoření|výdrž)/i, /^(knot|složení)/i].map(function (re) {
      return specs.filter(function (s) { return re.test(s[0]); })[0];
    }).filter(Boolean);
    if (!picked.length) return null;
    var dl = el('dl', 'laav-facts');
    picked.forEach(function (s) {
      var row = el('div');
      row.appendChild(el('dt', '', s[0]));
      row.appendChild(el('dd', '', capitalize(s[1])));
      dl.appendChild(row);
    });
    return dl;
  }

  function fragranceProfile(notes) {
    if (!notes.length) return null;
    var section = el('section', 'laav-notes');
    section.appendChild(el('h2', '', 'Vonné tóny'));
    var dl = el('dl');
    notes.forEach(function (n) {
      var col = el('div');
      col.appendChild(el('dt', '', capitalize(n[0].toLocaleLowerCase('cs'))));
      var dd = el('dd');
      n[1].split('•').forEach(function (v) { if (v.trim()) dd.appendChild(el('span', '', capitalize(v.trim()))); });
      col.appendChild(dd);
      dl.appendChild(col);
    });
    section.appendChild(dl);
    return section;
  }

  // mobilní lišta jen přeposílá klik na nativní tlačítko, takže množství, varianty i měření zůstávají
  function stickyBuy(detail) {
    var button = q('#product-detail-form .add-to-cart-button', detail);
    if (!button || button.disabled || !('IntersectionObserver' in window)) return;
    var bar = el('div', 'laav-sticky');
    var info = el('div', 'laav-sticky__info');
    var h1 = q('.p-detail-inner-header h1', detail);
    var title = h1 && (h1.firstChild ? h1.firstChild.textContent : h1.textContent).trim();
    info.appendChild(el('span', 'laav-sticky__name', title || ''));
    var price = el('span', 'laav-sticky__price');
    info.appendChild(price);
    var cta = el('button', 'laav-sticky__btn', 'Do košíku');
    cta.type = 'button';
    cta.addEventListener('click', function () {
      if (q('#product-detail-form .p-variants-block :is(select, input[type="radio"])', detail)) button.scrollIntoView({ block: 'center' });
      button.click();
    });
    bar.appendChild(info);
    bar.appendChild(cta);
    document.body.appendChild(bar);
    var passed = false, footerSeen = false;
    function update() {
      var node = q('.p-final-price-wrapper .price-final', detail) || q('.price-final', detail);
      var holder = node && (q('.price-final-holder:not(.no-display):not(.hidden)', node) || node);
      if (holder) setText(price, holder.textContent.trim());
      var on = passed && !footerSeen;
      bar.classList.toggle('is-visible', on);
      document.body.classList.toggle('laav-has-sticky', on);
    }
    // poslech scrollu: observer by nezachytil skok přes tlačítko (kotva, rychlé posunutí)
    function onScroll() {
      passed = button.getBoundingClientRect().bottom < 0;
      update();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    var footer = document.getElementById('footer');
    if (footer) new IntersectionObserver(function (e) { footerSeen = e[0].isIntersecting; update(); }).observe(footer);
  }

  function productPage() {
    var detail = q('.p-detail');
    var inner = detail && q(':scope > .p-detail-inner', detail);
    if (!inner || detail.getAttribute('data-laav')) return;
    detail.setAttribute('data-laav', '1');

    productTitle(q('.p-detail-inner-header h1', inner));
    productTitle(q('.p-detail-inner-header-mobile .h1', inner));
    scentCharacter(q('.p-short-description', inner));
    qa('.p-price-wrapper *', inner).forEach(function (n) {
      if (!n.children.length && /^měrná cena\s*:?$/i.test(n.textContent.trim())) n.classList.add('laav-off');
    });

    var tabs = q(':scope > .p-detail-full-width', detail);
    var source = tabs && q('#description .basic-description', tabs);
    var data = parseDescription(source);

    var form = document.getElementById('product-detail-form');
    var facts = data && keyFacts(data.specs);
    if (facts && form) form.insertAdjacentElement('afterend', facts);

    var anchor = q(':scope > .benefit-banners-full-width', detail) || inner;
    function place(node) {
      if (!node) return;
      anchor.insertAdjacentElement('afterend', node);
      anchor = node;
    }
    if (data) place(fragranceProfile(data.notes));

    if (source) {
      var more = el('div', 'laav-more-info');
      var acc = el('div', 'laav-acc');
      var structured = data && (data.notes.length || data.specs.length || data.care.length);
      if (data && data.specs.length) {
        var specs = el('section', 'laav-specs');
        specs.appendChild(el('h2', '', 'Charakteristika'));
        var dl = el('dl');
        data.specs.forEach(function (s) {
          var row = el('div');
          row.appendChild(el('dt', '', s[0]));
          row.appendChild(el('dd', '', nbsp(capitalize(s[1]))));
          dl.appendChild(row);
        });
        specs.appendChild(dl);
        more.appendChild(specs);
      }
      if (structured) {
        if (data.rest.join('').trim()) acc.appendChild(accordion('Popis produktu', paragraphs(data.rest), false));
        data.care.forEach(function (c) { acc.appendChild(accordion(c.title, paragraphs(c.lines), false)); });
        source.remove();
      } else {
        qa(':scope > h4:first-child', source).forEach(function (h) { h.remove(); });
        source.classList.add('laav-acc__body');
        acc.appendChild(accordion('Popis produktu', source, true));
      }
      var discussion = q('#productDiscussion', tabs);
      if (discussion) {
        discussion.classList.remove('tab-pane', 'fade');
        discussion.classList.add('laav-acc__body');
        acc.appendChild(accordion('Diskuze', discussion, false));
      }
      more.appendChild(acc);
      if (!q('.laav-specs', more)) more.classList.add('laav-more-info--single');
      place(more);
      tabs.classList.add('laav-off');
    }

    var story = homeStory();
    story.classList.remove('laav-wrap');
    story.classList.add('laav-story--compact');
    place(story);

    stickyBuy(detail);
  }

  /* ---------- Router ---------- */
  onReady(function () {
    footerPayments();
    if (location.pathname.indexOf('/kosik') === 0) watchCart();
    xmasBar();
    swapFade();
    shopListing();
    if (document.body.classList.contains('in-kontakty')) contactPage();
    if (document.body.classList.contains('in-o-nas')) aboutPage();
    if (document.body.classList.contains('type-index')) homePage();
    breadcrumbs();
    if (document.body.classList.contains('type-product')) productPage();
  });
})();
