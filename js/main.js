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

    // Taštička už je v košíku → nezobrazovat
    var scope = document.querySelector('.cart-table, .cart-content, #content') || document.body;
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

  /* ---------- Router ---------- */
  onReady(function () {
    if (location.pathname.indexOf('/kosik') === 0) giftUpsell();
  });
})();
