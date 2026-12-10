/* LAAV – košík a objednávka: hlavička, odměny, rekapitulace, patička. Styly: css/checkout.css
   Ceny, dárky, dopravu zdarma i kupóny počítá výhradně Shoptet. Tady se jen zobrazují.
   Při změně kampaně upravte LAAV_CHECKOUT.gifts (částky a názvy musí odpovídat
   Produkty → Dárky). Když se konfigurace rozejde s administrací, zobrazí se nativní hlášky. */
(function () {
  'use strict';

  var ROOT = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '').replace(/js\/checkout\.js.*$/, '');

  var LAAV_CHECKOUT = {
    heading: 'Čím větší nákup, tím více radosti.',
    // id = číslo dárku v košíku (priceId), from = od jaké hodnoty zboží
    gifts: [
      { key: 'bag', id: 178, from: 490, icon: 'bag', name: 'Dárková taštička', gain: 'získáte dárkovou taštičku' },
      { key: 'duo', id: 181, from: 890, icon: 'diffuser', name: 'Taštička a difuzér', gain: 'získáte taštičku s difuzérem do auta' }
    ],
    // částka dopravy zdarma se čte ze Shoptetu
    shipping: { key: 'shipping', icon: 'van', name: 'Doprava zdarma', gain: 'máte dopravu zdarma', note: 'Doprava zdarma platí pro Balíkovnu a PPL.' },
    nextStep: 'Pokračovat k dopravě',
    emptyLinks: [['/kategorie/difuzery-do-auta/', 'Difuzéry do auta'], ['/kategorie/vanocni-darky/', 'Vánoční dárky']],
    emptyPrimary: ['/kategorie/vonne-svicky/', 'Vybrat vonné svíčky'],
    footerLinks: [['/obchodni-podminky/', 'Obchodní podmínky'], ['/reklamace-a-vraceni-zbozi/', 'Reklamace a vrácení'],
      ['/zasady-ochrany-osobnich-udaju/', 'Ochrana osobních údajů'], ['/-podminky-vanocni-akce-/', 'Podmínky vánoční akce'],
      ['/kontakty/', 'Kontakt']],
    credit: { href: 'https://www.hradeco.cz/', logo: 'img/hradeco.svg' }
  };

  function kc(n) {
    var cents = Math.round(n * 100);
    var s = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    if (cents % 100) s += ',' + ('0' + cents % 100).slice(-2);
    return s + ' Kč';
  }

  /* Stav odměn z nativních dat košíku. mode: full | shipping | native */
  function rewardState(info, cfg) {
    var ship = info && info.leftToFreeShipping;
    if (!ship || !info.freeShippingFrom) return { mode: 'native' };
    var basis = info.freeShippingFrom - ship.priceLeft;
    var offered = info.freeGift || [];
    var ids = offered.map(function (g) { return Number(g.code); });
    var giftLeft = Math.max(0, (info.leftToFreeGift && info.leftToFreeGift.priceLeft) || 0);
    var upcoming = cfg.gifts.filter(function (g) { return basis < g.from - 0.005; })[0];

    var stale = cfg.gifts.some(function (g) { return (ids.indexOf(g.id) !== -1) !== (basis >= g.from - 0.005); }) ||
      ids.some(function (id) { return !cfg.gifts.some(function (g) { return g.id === id; }); }) ||
      // zbývající částku k dárku Shoptet hlásí jen do prvního dárku, potom vrací 0
      (giftLeft > 0 ? !upcoming || Math.abs(basis + giftLeft - upcoming.from) > 0.5 : !!upcoming && !ids.length);

    var mode = 'full';
    if (stale) {
      if (ids.length || giftLeft) return { mode: 'native' };
      mode = 'shipping';
    }

    var milestones = (mode === 'full' ? cfg.gifts : []).map(function (g) {
      return { key: g.key, id: g.id, type: 'gift', from: g.from, icon: g.icon, name: g.name, gain: g.gain,
        got: ids.indexOf(g.id) !== -1, left: Math.max(0, g.from - basis) };
    });
    var s = cfg.shipping;
    milestones.push({ key: s.key, type: 'shipping', from: info.freeShippingFrom, icon: s.icon, name: s.name, gain: s.gain,
      got: ship.priceLeft <= 0.005, left: Math.max(0, ship.priceLeft) });
    milestones.sort(function (a, b) { return a.from - b.from; });

    var picked = offered.filter(function (g) { return g.selected; })[0];
    return {
      mode: mode, basis: basis, milestones: milestones,
      next: milestones.filter(function (m) { return !m.got; })[0] || null,
      selected: picked ? milestones.filter(function (m) { return m.id === Number(picked.code); })[0] || null : null,
      choice: offered.length > 1
    };
  }

  /* Naplnění jednotlivých úseků ukazatele (0–1) */
  function segments(milestones, basis) {
    var prev = 0;
    return milestones.map(function (m) {
      var fill = m.got ? 1 : Math.max(0, Math.min(1, (basis - prev) / (m.from - prev)));
      prev = m.from;
      return fill;
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { config: LAAV_CHECKOUT, rewardState: rewardState, segments: segments, kc: kc };
    return;
  }
  if (window.__laavCheckout) return;
  window.__laavCheckout = true;

  var ICONS = {
    bag: '<path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
    diffuser: '<path d="M12 2v6"/><path d="M9 8h6v3H9z"/><path d="M8 11h8v8a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-8z"/>',
    van: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    back: '<path d="M20 12H4M9 7l-5 5 5 5"/>'
  };

  function q(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function link(href, text, cls) { var n = el('a', cls, text); n.href = href; return n; }
  function icon(name) {
    var s = el('span', 'lc-ico');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + ICONS[name] + '</svg>';
    return s;
  }
  function setText(node, text) { if (node && node.textContent !== text) node.textContent = text; }

  function cartInfo() {
    try { return window.getShoptetDataLayer('cartInfo') || null; } catch (e) { return null; }
  }
  function itemCount() {
    return Array.prototype.reduce.call(document.querySelectorAll('.cart-table input.amount'),
      function (sum, i) { return sum + (parseInt(i.value, 10) || 0); }, 0);
  }
  function countLabel(n) { return n + ' ' + (n === 1 ? 'položka' : n > 1 && n < 5 ? 'položky' : 'položek'); }

  /* ---------- sdílené: hlavička a patička všech kroků ---------- */

  function header() {
    if (q('#lc-header')) return;
    var host = q('#header');
    if (!host) return;
    var bar = el('header', 'lc-header');
    bar.id = 'lc-header';
    var wrap = el('div', 'lc-header__in');

    var back = link('/', '', 'lc-header__back');
    back.appendChild(icon('back'));
    back.appendChild(el('span', '', 'Zpět do obchodu'));

    var logo = link('/', '', 'lc-header__logo');
    var img = q('.site-name img', host);
    if (img) {
      var copy = el('img');
      copy.src = img.getAttribute('data-src') || img.getAttribute('src');
      copy.alt = 'LAAV candles';
      logo.appendChild(copy);
    } else logo.textContent = 'LAAV candles';

    var safe = el('p', 'lc-header__safe');
    safe.appendChild(icon('lock'));
    safe.appendChild(el('span', '', 'Zabezpečený nákup'));

    wrap.appendChild(back);
    wrap.appendChild(logo);
    wrap.appendChild(safe);
    bar.appendChild(wrap);
    host.parentNode.insertBefore(bar, host);
    document.body.classList.add('laav-checkout');
  }

  function footer() {
    if (q('#lc-footer') || !q('#content-wrapper')) return;
    var foot = el('footer', 'lc-footer');
    foot.id = 'lc-footer';
    var wrap = el('div', 'lc-footer__in');
    var nav = el('nav', 'lc-footer__links');
    nav.setAttribute('aria-label', 'Informace k nákupu');
    LAAV_CHECKOUT.footerLinks.forEach(function (l) {
      var a = link(l[0], l[1]);
      a.target = '_blank'; // rozpracovaná objednávka zůstane otevřená
      a.rel = 'noopener';
      nav.appendChild(a);
    });
    var bottom = el('div', 'lc-footer__bottom');
    bottom.appendChild(el('span', '', '© ' + new Date().getFullYear() + ' LAAV candles'));
    var credit = link(LAAV_CHECKOUT.credit.href, '', 'lc-footer__credit');
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.appendChild(el('span', '', 'Design & development by'));
    var logo = el('img');
    logo.src = ROOT + LAAV_CHECKOUT.credit.logo;
    logo.alt = 'Hradeco';
    logo.width = 79;
    logo.height = 16;
    credit.appendChild(logo);
    bottom.appendChild(credit);
    wrap.appendChild(nav);
    wrap.appendChild(bottom);
    foot.appendChild(wrap);
    var content = q('#content-wrapper');
    content.parentNode.insertBefore(foot, content.nextSibling);
  }

  /* ---------- košík ---------- */

  function title() {
    var row = q('#cart-wrapper .cart-row');
    if (!row) return;
    var box = q('.lc-title', row);
    if (!box) {
      box = el('div', 'lc-title');
      var h = el('p', 'lc-title__h', 'Nákupní košík'); // nadpis h1 je na stránce od šablony
      h.setAttribute('aria-hidden', 'true');
      box.appendChild(h);
      box.appendChild(el('p', 'lc-title__count'));
      row.insertBefore(box, row.firstChild);
    }
    setText(q('.lc-title__count', box), countLabel(itemCount()));
  }

  function photos() {
    Array.prototype.forEach.call(document.querySelectorAll('.cart-table .cart-p-image img:not([data-lc])'), function (img) {
      var src = img.getAttribute('data-src') || img.getAttribute('src') || '';
      if (src.indexOf('/shop/related/') === -1) return;
      img.setAttribute('data-lc', '1');
      var big = src.split('?')[0].replace('/shop/related/', '/shop/detail/');
      var probe = new Image();
      probe.onload = function () { img.removeAttribute('srcset'); img.src = big; img.setAttribute('data-src', big); };
      probe.src = big;
    });
  }

  function rewards() {
    var summary = q('#cart-wrapper .cart-summary');
    if (!summary) return;
    var state = rewardState(cartInfo(), LAAV_CHECKOUT);
    var box = q('#lc-rewards');
    document.body.classList.toggle('lc-rewards-on', state.mode !== 'native');
    if (state.mode === 'native') { if (box) box.remove(); return; }

    var sign = JSON.stringify([state.mode, state.basis, state.milestones.map(function (m) { return m.got; })]);
    if (box && box.getAttribute('data-sign') === sign) return;
    if (!box) {
      box = el('section', 'lc-rewards');
      box.id = 'lc-rewards';
      box.setAttribute('aria-labelledby', 'lc-rewards-title');
      var h = el('h2', 'lc-rewards__title', LAAV_CHECKOUT.heading);
      h.id = 'lc-rewards-title';
      box.appendChild(h);
      var live = el('p', 'lc-rewards__status');
      live.setAttribute('role', 'status');
      box.appendChild(live);
      box.appendChild(el('ol', 'lc-rewards__list'));
      box.appendChild(el('p', 'lc-rewards__note'));
      summary.insertBefore(box, summary.firstChild);
    }
    box.setAttribute('data-sign', sign);

    var next = state.next;
    setText(q('.lc-rewards__status', box), next ? 'Ještě ' + kc(next.left) + ' a ' + next.gain + '.' :
      (state.mode === 'full' ? 'Získali jste všechny odměny.' : 'Máte dopravu zdarma.'));

    var list = q('.lc-rewards__list', box);
    var fill = segments(state.milestones, state.basis);
    list.textContent = '';
    list.style.setProperty('--lc-steps', state.milestones.length);
    state.milestones.forEach(function (m, i) {
      var li = el('li', 'lc-ms' + (m.got ? ' is-got' : '') + (m === next ? ' is-next' : ''));
      var bar = el('span', 'lc-ms__bar');
      var inner = el('span');
      inner.style.transform = 'scaleX(' + fill[i].toFixed(3) + ')';
      bar.appendChild(inner);
      li.appendChild(bar);
      li.appendChild(icon(m.got ? 'check' : m.icon));
      li.appendChild(el('span', 'lc-ms__name', m.name));
      li.appendChild(el('span', 'lc-ms__state', m.got ? 'Získáno' : 'od ' + kc(m.from)));
      list.appendChild(li);
    });

    var shipping = state.milestones.filter(function (m) { return m.type === 'shipping'; })[0];
    var note = q('.lc-rewards__note', box);
    setText(note, shipping.got ? LAAV_CHECKOUT.shipping.note : '');
    note.hidden = !shipping.got;
  }

  function giftPanel() {
    var gift = q('#cart-wrapper .free-gift');
    if (!gift) return;
    var choose = !!q('[data-testid="formSelectGift"]', gift);
    document.body.classList.toggle('lc-gift-inline', !!nativeSubmit());
    var has = choose || !!q('[data-testid="wrapperOrderGift"]', gift);
    var head = gift.previousElementSibling;
    if (head && !head.classList.contains('lc-gift-head')) head = null;
    if (!has) { if (head) head.remove(); return; }
    if (!head) {
      head = el('h3', 'lc-gift-head');
      gift.parentNode.insertBefore(head, gift);
    }
    setText(head, choose ? 'Vyberte si dárek zdarma' : 'Váš dárek zdarma');
  }

  // Shoptet ukládá volbu dárku jen z vyskakovacího okna; ve stránce voláme stejnou nativní funkci
  function nativeSubmit() { return window.shoptet && window.shoptet.cart && window.shoptet.cart.ajaxSubmitForm; }
  function pickGift(e) {
    var input = e.target;
    if (!input.matches || !input.matches('#cart-wrapper .free-gifts input[type="radio"]') || !nativeSubmit()) return;
    window.shoptet.cart.ajaxSubmitForm(input.form.getAttribute('action'), input.form, 'functionsForCart', 'cart', true);
  }

  function coupon() {
    var form = q('#cart-wrapper form[action*="addDiscountCoupon"]');
    if (!form || form.closest('.lc-coupon')) return;
    var details = el('details', 'lc-coupon');
    details.appendChild(el('summary', '', 'Máte slevový kód?'));
    form.parentNode.insertBefore(details, form);
    details.appendChild(form);
  }

  function recap() {
    var prices = q('#cart-wrapper .summary-wrapper .price-wrapper');
    if (prices) {
      var state = rewardState(cartInfo(), LAAV_CHECKOUT);
      var note = q('.lc-recap', prices);
      if (!note) {
        note = el('div', 'lc-recap');
        prices.appendChild(note);
      }
      var rows = [];
      if (state.selected) rows.push(['Dárek: ' + state.selected.name.toLowerCase(), 'Zdarma']);
      var free = state.milestones && state.milestones.some(function (m) { return m.type === 'shipping' && m.got; });
      if (free) rows.push(['Balíkovna a PPL', 'Zdarma']);
      var sign = JSON.stringify(rows);
      if (note.getAttribute('data-sign') !== sign) {
        note.setAttribute('data-sign', sign);
        note.textContent = '';
        rows.forEach(function (r) {
          var p = el('p', 'lc-recap__row');
          p.appendChild(el('span', '', r[0]));
          p.appendChild(el('strong', '', r[1]));
          note.appendChild(p);
        });
        note.appendChild(el('p', 'lc-recap__next', 'Dopravu a platbu vyberete v dalším kroku.'));
      }
    }
    setText(q('#continue-order-button .order-button-text'), LAAV_CHECKOUT.nextStep);
  }

  /* ---------- mobilní spodní lišta ---------- */

  var buttonVisible = true;
  var watched = null;
  var observer = null;

  function cookieBarOpen() {
    var bar = q('.siteCookies');
    return !!bar && bar.getClientRects().length > 0;
  }
  function stickyVisibility() {
    var bar = q('#lc-sticky');
    if (!bar) return;
    var typing = document.activeElement && document.activeElement.matches('input:not([type="radio"]):not([type="checkbox"]), textarea');
    var show = !!q('#continue-order-button') && !buttonVisible && !typing && !cookieBarOpen();
    bar.classList.toggle('is-on', show);
    bar.inert = !show;
  }
  function sticky() {
    var native = q('#continue-order-button');
    var bar = q('#lc-sticky');
    if (!native || !('IntersectionObserver' in window)) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = el('div', 'lc-sticky');
      bar.id = 'lc-sticky';
      var sum = el('p');
      sum.appendChild(el('span', '', 'Celkem za zboží'));
      sum.appendChild(el('strong'));
      var go = el('button', '', LAAV_CHECKOUT.nextStep);
      go.type = 'button';
      go.addEventListener('click', function () { var b = q('#continue-order-button'); if (b) b.click(); });
      bar.appendChild(sum);
      bar.appendChild(go);
      document.body.appendChild(bar);
    }
    var total = q('[data-testid="recapFullPrice"]');
    if (total) setText(q('strong', bar), total.textContent.trim());
    if (watched !== native) {
      if (observer) observer.disconnect();
      observer = new IntersectionObserver(function (entries) {
        buttonVisible = entries[0].isIntersecting;
        stickyVisibility();
      });
      observer.observe(native);
      watched = native;
    }
    stickyVisibility();
  }

  /* ---------- prázdný košík ---------- */

  function empty() {
    var content = q('#content');
    if (!content) return;
    var isEmpty = !q('.cart-table', content);
    document.body.classList.toggle('lc-empty-cart', isEmpty);
    var box = q('#lc-empty');
    if (!isEmpty) { if (box) box.remove(); return; }
    if (box) return;
    box = el('section', 'lc-empty');
    box.id = 'lc-empty';
    box.appendChild(icon('bag'));
    box.appendChild(el('h2', '', 'Váš košík je zatím prázdný'));
    box.appendChild(el('p', 'lc-empty__text', 'Začněte vůní, kterou si chcete vzít domů nebo někoho obdarovat.'));
    box.appendChild(link(LAAV_CHECKOUT.emptyPrimary[0], LAAV_CHECKOUT.emptyPrimary[1], 'lc-empty__cta'));
    var more = el('p', 'lc-empty__links');
    LAAV_CHECKOUT.emptyLinks.forEach(function (l) { more.appendChild(link(l[0], l[1])); });
    box.appendChild(more);
    var help = el('p', 'lc-empty__help', 'Poradíme vám na ');
    help.appendChild(link('mailto:info@laavcandles.com', 'info@laavcandles.com'));
    box.appendChild(help);
    content.appendChild(box);
  }

  /* ---------- běh ---------- */

  function render() {
    if (!document.body.classList.contains('ordering-process')) return;
    header();
    footer();
    if (!document.body.classList.contains('in-kosik')) return;
    empty();
    title();
    photos();
    rewards();
    giftPanel();
    coupon();
    recap();
    sticky();
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () { queued = false; render(); });
  }

  function init() {
    if (!document.body.classList.contains('ordering-process')) return;
    render();
    // Shoptet po každé změně košíku obsah překreslí
    ['ShoptetDOMCartContentLoaded', 'ShoptetDataLayerUpdated', 'ShoptetCartUpdated'].forEach(function (name) {
      document.addEventListener(name, schedule);
    });
    var host = q('#content-wrapper');
    if (host && 'MutationObserver' in window) new MutationObserver(schedule).observe(host, { childList: true, subtree: true });
    document.addEventListener('change', pickGift);
    document.addEventListener('focusin', stickyVisibility);
    document.addEventListener('focusout', function () { setTimeout(stickyVisibility, 100); });
    document.addEventListener('click', function () { setTimeout(stickyVisibility, 300); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
