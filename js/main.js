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

  /* ---------- Router ---------- */
  onReady(function () {
    footerPayments();
    if (location.pathname.indexOf('/kosik') === 0) watchCart();
  });
})();
