/* LAAV – Content Page Design System. Styly: css/content.css, dokumentace: docs/content-pages.md
   Upravuje jen zobrazení obsahu v prohlížeči; text stránek v administraci se nemění.
   Při jakékoli neočekávané struktuře zůstane obsah tak, jak je (se základní typografií). */
(function () {
  'use strict';

  /* Rozšíření konkrétních stránek (klíč = adresa stránky bez lomítek) */
  var PAGES = {
    'reklamace-a-vraceni-zbozi': { eyebrow: 'Zákaznická péče', build: returnsPage }
  };
  var DOC_RE = /\.(pdf|docx?|xlsx?|odt|rtf|zip)(?:[?#]|$)/i;
  var TOC_MIN_SECTIONS = 4;
  var TOC_MIN_CHARS = 3500;
  var ICONS = {
    back: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6"/>',
    shield: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3z"/><path d="M12 8v5M12 16h.01"/>',
    arrow: '<path d="M12 4v15M6 13l6 6 6-6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    copy: '<path d="M9 9h11v11H9z"/><path d="M15 9V4H4v11h5"/>',
    mail: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 7 9-7"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>'
  };

  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function a(href, text, cls) { var n = el('a', cls, text); n.setAttribute('href', href); return n; }
  function icon(name) {
    var s = el('span', 'laav-ci laav-ci--' + name);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + ICONS[name] + '</svg>';
    return s;
  }
  function text(node) { return node.textContent.replace(/\s+/g, ' ').trim(); }
  function slugify(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^\s*\d+(\.\d+)*\.?\s*/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  function retag(node, tag) {
    var n = document.createElement(tag);
    Array.prototype.forEach.call(node.attributes, function (at) { n.setAttribute(at.name, at.value); });
    while (node.firstChild) n.appendChild(node.firstChild);
    node.parentNode.replaceChild(n, node);
    return n;
  }
  function setId(node, base) {
    if (node.id) return node.id;
    var id = base || slugify(text(node)) || 'sekce', i = 2, candidate = id;
    while (document.getElementById(candidate)) candidate = id + '-' + i++;
    node.id = candidate;
    return candidate;
  }

  /* ---------- Úklid obsahu vloženého do editoru ---------- */
  function clean(prose) {
    qa('meta, source-footnote, sources-carousel-inline', prose).forEach(function (n) { if (!n.textContent.trim()) n.remove(); });
    qa('[style]', prose).forEach(function (n) {
      if (n.closest('table, iframe')) return;
      ['font-family', 'font-size', 'line-height', 'letter-spacing', 'color', 'background', 'background-color'].forEach(function (p) { n.style.removeProperty(p); });
      if (/^(H[1-6]|P)$/.test(n.tagName)) n.style.removeProperty('text-align');
      if (!n.getAttribute('style')) n.removeAttribute('style');
    });
    // odkazy zkopírované přes vyhledávač: vrátit skutečný cíl
    qa('a[href^="https://www.google.com/search?q=http"]', prose).forEach(function (l) {
      var target = new URL(l.href).searchParams.get('q');
      if (target && /^https?:\/\//.test(target)) l.setAttribute('href', target);
    });
    // <ol><ol>…</ol></ol> – neplatné vnoření, které zdvojuje odsazení
    qa('ol > ol, ul > ul, ol > ul, ul > ol', prose).forEach(function (list) {
      var outer = list.parentNode;
      if (outer.children.length === 1) outer.parentNode.replaceChild(list, outer);
    });
    qa('p', prose).forEach(function (p) {
      if (!p.textContent.trim() && !q('img, iframe, video, table, input, button, a[href]', p)) p.remove();
    });
    qa('table', prose).forEach(function (t) {
      if (t.parentNode.classList.contains('laav-table')) return;
      var box = el('div', 'laav-table');
      box.tabIndex = 0;
      box.setAttribute('role', 'region');
      box.setAttribute('aria-label', 'Tabulka');
      t.parentNode.insertBefore(box, t);
      box.appendChild(t);
    });
    // [odkaz] → odkaz (krátké zástupné texty typu [ODKAZ] necháváme)
    qa('a[href]', prose).forEach(function (l) {
      if (text(l).length <= 8) return;
      var node = l;
      while (node.parentNode !== prose && !node.previousSibling && !node.nextSibling) node = node.parentNode;
      var before = node.previousSibling, after = node.nextSibling;
      if (before && after && before.nodeType === 3 && after.nodeType === 3 && /\[\s*$/.test(before.data) && /^\s*\]/.test(after.data)) {
        before.data = before.data.replace(/\[\s*$/, '');
        after.data = after.data.replace(/^\s*\]/, '');
      }
    });
    qa('a.js-cookies-settings', prose).forEach(function (l) { l.classList.add('laav-button'); l.setAttribute('role', 'button'); });
  }

  /* ---------- Nadpisy: jedno H1, žádná duplicita, souvislé úrovně ---------- */
  function headings(prose, title) {
    var norm = function (s) { return s.replace(/\s+/g, ' ').trim().toLowerCase(); };
    var first = prose.firstElementChild;
    if (first && /^H[12]$/.test(first.tagName) && norm(first.textContent) === norm(title)) first.remove();
    else if (first && first.tagName === 'H2' && qa('h2', prose).length === 1 && qa('h3', prose).length > 1) retag(first, 'p').classList.add('laav-subtitle');
    qa('h1', prose).forEach(function (h) { retag(h, 'h2'); });
    if (!q('h2', prose)) [3, 4, 5, 6].forEach(function (level) { qa('h' + level, prose).forEach(function (h) { retag(h, 'h' + (level - 1)); }); });
  }

  /* ---------- Dokumenty ke stažení ---------- */
  function docName(link) {
    var name = text(link).replace(/^\[|\]$/g, '');
    if (!name || /^(https?:|\/)/.test(name)) name = decodeURIComponent(link.getAttribute('href').split(/[?#]/)[0].split('/').pop());
    return name.replace(DOC_RE, '').replace(/[_\s-]*LAAV[_\s]*candles\s*$/i, '').replace(/_+/g, ' ').trim();
  }
  function downloadCard(link) {
    var href = link.getAttribute('href');
    var card = a(href, '', 'laav-download');
    card.setAttribute('download', '');
    var body = el('span', 'laav-download__text');
    var size = link.getAttribute('data-size');
    body.appendChild(el('span', 'laav-download__name', docName(link)));
    body.appendChild(el('span', 'laav-download__meta', href.match(DOC_RE)[1].toUpperCase() + (size ? ' · ' + size : '')));
    var action = el('span', 'laav-download__action');
    action.appendChild(el('span', '', 'Stáhnout'));
    action.appendChild(icon('download'));
    card.appendChild(icon('file'));
    card.appendChild(body);
    card.appendChild(action);
    return card;
  }
  // karta vzniká jen z odkazu, který stojí na řádku sám; odkazy ve větách zůstávají odkazy
  function downloads(prose) {
    var done = [];
    qa('a[href]', prose).forEach(function (link) {
      if (!DOC_RE.test(link.getAttribute('href')) || link.classList.contains('laav-download')) return;
      var block = link.closest('li, p');
      if (!block || block.textContent.replace(link.textContent, '').replace(/[\[\]().,:;\s–-]/g, '')) return;
      if (block.tagName === 'P' && block.parentNode.tagName === 'LI') block = block.parentNode;
      done.push({ block: block, card: downloadCard(link) });
    });
    done.forEach(function (d) {
      var list = d.block.tagName === 'LI' && d.block.parentNode;
      if (!list) {
        var box = el('div', 'laav-downloads');
        box.appendChild(d.card);
        d.block.parentNode.replaceChild(box, d.block);
        return;
      }
      var all = Array.prototype.every.call(list.children, function (li) { return done.some(function (x) { return x.block === li; }); });
      if (!all) { d.block.textContent = ''; d.block.appendChild(d.card); return; }
      var wrap = el('div', 'laav-downloads');
      done.filter(function (x) { return x.block.parentNode === list; }).forEach(function (x) { wrap.appendChild(x.card); x.block.remove(); });
      if (wrap.firstChild) list.parentNode.replaceChild(wrap, list);
    });
  }

  /* ---------- Obsah dlouhého dokumentu ---------- */
  function toc(article, prose) {
    var heads = qa('h2', prose).filter(function (h) { return !h.closest('.laav-support'); });
    if (heads.length < TOC_MIN_SECTIONS || prose.textContent.length < TOC_MIN_CHARS || q('.laav-quick-nav', prose)) return;
    var nav = el('nav', 'laav-toc');
    nav.setAttribute('aria-label', 'Obsah dokumentu');
    var details = el('details');
    details.appendChild(el('summary', '', 'Obsah'));
    var list = el('ul');
    heads.forEach(function (h) {
      var li = el('li');
      var label = text(h);
      // nadpisy psané verzálkami v obsahu ukážeme běžným písmem (text nadpisu se nemění)
      if (label === label.toUpperCase()) label = label.toLowerCase().replace(/^([\d.\s]*)(\S)/, function (m, n, c) { return n + c.toUpperCase(); });
      li.appendChild(a('#' + setId(h), label));
      h.tabIndex = -1;
      list.appendChild(li);
    });
    details.appendChild(list);
    nav.appendChild(details);
    article.insertBefore(nav, prose);
    article.classList.add('laav-has-toc');
    var wide = window.matchMedia('(min-width: 1100px)');
    var sync = function () { details.open = wide.matches; details.firstChild.tabIndex = wide.matches ? -1 : 0; }; // na desktopu je obsah trvale otevřený
    wide.addEventListener('change', sync);
    sync();
    list.addEventListener('click', function (e) { if (!wide.matches && e.target.closest('a')) details.open = false; });
  }

  /* ---------- Zákaznická péče (údaje z patičky = Administrace → Kontakt) ---------- */
  function support(box, intro, mailLink) {
    var mail = mailLink || q('#footer a[href^="mailto:"]');
    var tel = q('#footer a[href^="tel:"]');
    box.classList.add('laav-support');
    box.appendChild(el('h2', '', 'Potřebujete poradit?'));
    box.appendChild(el('p', '', intro || 'V případě dotazů nás neváhejte kontaktovat.'));
    var list = el('ul', 'laav-support__list');
    function row(href, ico, label) {
      var li = el('li'), l = a(href, '');
      l.appendChild(icon(ico));
      l.appendChild(el('span', '', label));
      li.appendChild(l);
      list.appendChild(li);
    }
    if (mail) row(mail.getAttribute('href'), 'mail', mail.getAttribute('href').replace(/^mailto:/, ''));
    if (tel) row(tel.getAttribute('href'), 'phone', text(tel));
    row('/kontakty/', 'chat', 'Kontaktní formulář');
    box.appendChild(list);
    return box;
  }

  /* ---------- Stránka Reklamace a vrácení zboží ---------- */
  function section(heading, id) {
    var box = el('section', 'laav-content-section');
    box.id = id;
    box.tabIndex = -1;
    box.setAttribute('aria-labelledby', setId(heading, id + '-nadpis'));
    heading.parentNode.insertBefore(box, heading);
    var node = heading;
    while (node && !(node !== heading && node.tagName === 'H2')) {
      var next = node.nextSibling;
      box.appendChild(node);
      node = next;
    }
    return box;
  }
  function addressBlock(p) {
    var m = text(p).match(/^(?:([^?]+\?)\s*)?(.*?na adresu:)\s*(.+?\d{3}\s?\d{2}\s[^,.]+)\.?$/i);
    if (!m) return null;
    var box = el('div', 'laav-address');
    box.id = 'adresa';
    box.tabIndex = -1;
    box.appendChild(el('h2', '', m[1] || 'Adresa pro zaslání zboží'));
    box.appendChild(el('p', '', m[2]));
    var lines = m[3].split(/,\s*/);
    var address = el('address');
    lines.forEach(function (l) { address.appendChild(el('span', '', l)); });
    box.appendChild(address);
    if (navigator.clipboard) {
      var button = el('button');
      button.type = 'button';
      button.appendChild(icon('copy'));
      button.appendChild(el('span', '', 'Kopírovat adresu'));
      var status = el('span', 'laav-address__status');
      status.setAttribute('role', 'status');
      var timer;
      button.addEventListener('click', function () {
        navigator.clipboard.writeText(lines.join('\n')).then(function () { status.textContent = 'Zkopírováno'; }, function () { status.textContent = 'Kopírování se nepovedlo'; });
        clearTimeout(timer);
        timer = setTimeout(function () { status.textContent = ''; }, 4000);
      });
      box.appendChild(button);
      box.appendChild(status);
    }
    p.parentNode.replaceChild(box, p);
    return box;
  }
  function returnsPage(ctx) {
    var prose = ctx.prose;
    var lead = prose.firstElementChild;
    if (lead && lead.tagName === 'P') { lead.className = 'laav-content-lead'; ctx.header.appendChild(lead); }

    var heads = qa(':scope > h2', prose);
    var find = function (re) { return heads.filter(function (h) { return re.test(h.textContent); })[0]; };
    var ret = find(/vrácení zboží/i), claim = find(/reklamace zboží/i);
    if (!ret || !claim) return;
    var retBox = section(ret, 'vraceni-zbozi');
    var claimBox = section(claim, 'reklamace-zbozi');

    var nav = el('nav', 'laav-quick-nav');
    nav.setAttribute('aria-label', 'Co potřebujete vyřešit');
    [['vraceni-zbozi', 'back', 'Vrácení zboží', 'Odstoupení od smlouvy'], ['reklamace-zbozi', 'shield', 'Reklamace zboží', 'Vadné nebo poškozené zboží']].forEach(function (i) {
      var l = a('#' + i[0], '', 'laav-quick-nav__link');
      var body = el('span');
      body.appendChild(el('strong', '', i[2]));
      body.appendChild(el('small', '', i[3]));
      l.appendChild(icon(i[1]));
      l.appendChild(body);
      l.appendChild(icon('arrow'));
      nav.appendChild(l);
    });
    prose.insertBefore(nav, prose.firstChild);

    qa(':scope > p', retBox).forEach(function (p) {
      var strong = p.firstElementChild;
      if (strong && /^(B|STRONG)$/.test(strong.tagName) && text(p) === text(strong) && /\?$/.test(text(p))) retag(p, 'h3').textContent = text(strong);
    });
    qa('ol', retBox).forEach(function (ol) { ol.classList.add('laav-steps'); });
    qa('a[href="/moje-objednavka/"]', retBox).forEach(function (l) { l.className = 'laav-link-strong'; });

    var addressP = qa('p', claimBox).filter(function (p) { return /na adresu:/i.test(p.textContent); })[0];
    var mailP = qa('p', claimBox).filter(function (p) { return q('a[href^="mailto:"]', p); })[0];
    var address = addressP && addressBlock(addressP);
    if (address) prose.appendChild(address);
    if (mailP) {
      var box = support(el('div'), null, q('a[href^="mailto:"]', mailP));
      mailP.remove();
      prose.appendChild(box);
    }
    if (address) {
      qa('.laav-steps li p, .laav-steps li span', retBox).some(function (n) {
        var node = n.firstChild, phrase = 'níže uvedenou adresu';
        var at = node && node.nodeType === 3 ? node.data.indexOf(phrase) : -1;
        if (at < 0) return false;
        var rest = node.splitText(at);
        rest.splitText(phrase.length);
        var link = a('#adresa', phrase);
        n.replaceChild(link, rest);
        return true;
      });
    }
  }

  /* ---------- Inicializace (opakované spuštění nic nezdvojí) ---------- */
  function init() {
    var body = document.body;
    if (!body.classList.contains('type-page') || body.classList.contains('in-kontakty') || body.classList.contains('in-o-nas')) return;
    var article = q('#content .pageArticleDetail');
    if (!article || article.classList.contains('laav-content-page')) return;
    try {
      var header = q(':scope > header', article), h1 = header && q('h1', header);
      var prose = q(':scope > [itemprop="about"]', article);
      if (!h1 || !prose) return;
      article.classList.add('laav-content-page');
      header.classList.add('laav-content-header');
      prose.classList.add('laav-prose');
      var page = PAGES[location.pathname.replace(/^\/+|\/+$/g, '')];
      clean(prose);
      headings(prose, h1.textContent);
      downloads(prose);
      if (page) {
        if (page.eyebrow) header.insertBefore(el('p', 'laav-eyebrow', page.eyebrow), h1);
        if (page.build) page.build({ article: article, header: header, prose: prose });
      }
      qa('div.laav-support:empty', prose).forEach(function (box) { support(box); });
      toc(article, prose);
      if (location.hash.length > 1) {
        var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) target.scrollIntoView();
      }
    } finally {
      article.classList.add('laav-ready');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
