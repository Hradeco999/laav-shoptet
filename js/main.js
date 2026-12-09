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

  /* ---------- Router ---------- */
  onReady(function () {
    footerPayments();
    if (location.pathname.indexOf('/kosik') === 0) watchCart();
    xmasBar();
    swapFade();
  });
})();
