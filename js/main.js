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

    // jednopísmenné předložky a spojky nesmí zůstat na konci řádku
    function nbsp(t) { return t.replace(/([\s>])([aikosuvz]) /gi, '$1$2\u00a0'); }

    var SHOP = '/user/shop/';
    var GALLERY = '/user/documents/upload/gallery/';
    var HERO = '76-3_vonna-svicka-black-opium-laav-candles-lifestyle-kava-vanilka-props.jpg';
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
    h1.insertAdjacentHTML('beforebegin', '<p class="laav-about__eyebrow">Náš příběh</p>');
    h1.insertAdjacentHTML('afterend', nbsp('<p class="laav-about__lead">LAAV není jen o svíčkách nebo difuzérech. Je to o pocitu, který si nesete s sebou – ať už zrovna odpočíváte doma, nebo jste na cestách.</p>'));

    var html =
      '<figure class="laav-about__hero laav-about__wrap"><picture>' +
        '<source media="(max-width: 767px)" srcset="' + SHOP + 'big/' + HERO + '">' +
        img(SHOP + 'big/' + HERO, 1024, 1365, 'Zapálená svíčka LAAV Midnight Essence s dřevěným knotem na kusu dřeva vedle hrušky',
          ' fetchpriority="high" srcset="' + SHOP + 'big/' + HERO + ' 1024w, ' + SHOP + 'orig/' + HERO + ' 4096w" sizes="(min-width: 1248px) 1200px, 100vw"') +
      '</picture></figure>' +

      '<section class="laav-about__story laav-about__wrap" aria-labelledby="laav-about-story">' +
        '<div class="laav-about__pair">' +
          '<figure>' + img(GALLERY + 'Prodej%20-%20LAAV%20candles.jpg', 644, 860, 'Muž v čepici LAAV chystá svíčky na prodejním stánku') + '</figure>' +
          '<figure>' + img(GALLERY + 'Trh%20-%20LAAV%20candles.jpg', 644, 860, 'Řady vonných svíček LAAV na stole během trhu') + '</figure>' +
        '</div>' +
        '<div class="laav-about__copy">' +
          '<p class="laav-about__eyebrow">01 / Náš příběh</p>' +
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
          '<p class="laav-about__eyebrow">02 / Naše ingredience</p>' +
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

  /* ---------- Router ---------- */
  onReady(function () {
    footerPayments();
    if (location.pathname.indexOf('/kosik') === 0) watchCart();
    xmasBar();
    swapFade();
    if (document.body.classList.contains('in-kontakty')) contactPage();
    if (document.body.classList.contains('in-o-nas')) aboutPage();
  });
})();
