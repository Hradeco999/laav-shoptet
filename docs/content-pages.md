# Content Page Design System (obsahové stránky LAAV)

## Architektura

| Vrstva | Kde | Co dělá |
|---|---|---|
| Base | `css/content.css` oddíly 1, 2, 4 | tokeny, kostra bez sidebaru, typografie, responzivita |
| Komponenty | `css/content.css` oddíl 3 + `js/content.js` | stažení, kroky, adresa, podpora, obsah, tabulky, akordeon |
| Stránky | `js/content.js`, objekt `PAGES` | rozšíření jen pro konkrétní adresu (dnes jen reklamace) |

**Rozsah:** `body.type-page` kromě `.in-kontakty` a `.in-o-nas`. Další stránku s vlastním layoutem přidejte do obou výjimek (selektory v CSS a funkce `init`). Sidebar s účtovým menu zákazníka (`.client-center-box`) zůstává.

## Instalace
V Shoptetu (Vzhled a obsah → Editor → HTML kód) k dosavadním šesti řádkům přidat dva a u všech nastavit stejnou novou verzi:

```html
<!-- záhlaví, za global.css -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Hradeco999/laav-shoptet@v1.1.0/css/content.css">
<!-- zápatí, za checkout.js -->
<script src="https://cdn.jsdelivr.net/gh/Hradeco999/laav-shoptet@v1.1.0/js/content.js" defer></script>
```
Návrat zpět: vrátit u šesti řádků `@v1.0.26` a dva nové řádky smazat.

## Co funguje samo (běžný text z editoru)
- H1 z názvu stránky; stejný první nadpis v textu se odstraní. Jediný úvodní H2 před sekcemi H3 se zobrazí jako podtitul a úrovně se posunou, aby šly po sobě.
- Typografie, seznamy, odkazy, citace, oddělovače, obrázky, tabulky (na mobilu vodorovný posun).
- Odkaz na PDF/DOCX/XLSX/ZIP, který stojí **sám na řádku**, se změní na kartu ke stažení. Odkaz ve větě zůstane odkazem s příponou.
- Alespoň 4 sekce a 3 500 znaků → automatický obsah dokumentu (od 1100 px vlevo, jinak rozbalovací).
- Úklid vložených stylů (písmo, barva, řádkování, prostrkání), prázdných odstavců a chybně vnořených seznamů.

Úpravy probíhají v prohlížeči, uložený text v administraci se nemění.

## Nová obsahová stránka
Vytvořte stránku v Shoptetu, pro sekce použijte Nadpis 2, pro podsekce Nadpis 3, název stránky v textu neopakujte. Nic dalšího není potřeba.

## Komponenty pro HTML režim editoru
```html
<ol class="laav-steps"><li>První krok</li><li>Druhý krok</li></ol>

<div class="laav-notice"><p><strong>Důležité:</strong> text upozornění.</p></div>

<details class="laav-accordion"><summary>Otázka</summary><p>Odpověď.</p></details>

<!-- ke stažení: stačí odkaz sám na řádku; velikost volitelně -->
<p><a href="/user/documents/upload/soubor.pdf" data-size="120 kB">Název dokumentu</a></p>

<!-- blok „Potřebujete poradit?“, kontakty se berou z patičky; element musí být prázdný -->
<div class="laav-support"></div>

<p><a class="laav-button" href="/kontakty/">Napište nám</a></p>
```

| Třída | Účel |
|---|---|
| `laav-content-page`, `laav-content-header`, `laav-prose` | doplňuje skript |
| `laav-content-section`, `laav-quick-nav`, `laav-address` | sestavuje skript na stránce reklamací |
| `laav-download`, `laav-toc`, `laav-table` | doplňuje skript automaticky |
| `laav-steps`, `laav-notice`, `laav-accordion`, `laav-support`, `laav-button` | může použít autor |

## Tokeny
Barvy `--kt-*` a `--font-main` z `css/main.css`. Vlastní: `--laav-measure` 760 px, `--laav-toc-width` 232 px, `--laav-section-gap` 56/40 px, `--laav-gutter` 24/20 px, `--laav-anchor-offset` 24 px. Breakpointy 479, 767, 1100 px.

## Stránka Reklamace a vrácení zboží
Skript se opírá o text: nadpisy obsahující „Vrácení zboží“ a „Reklamace zboží“, odstavec s „na adresu: Jméno, ulice, PSČ město.“ a odstavec s e-mailem. Pokud se text změní tak, že neodpovídá, daná komponenta se nevytvoří a obsah zůstane jako běžný text. Štítek nad nadpisem se vypne smazáním `eyebrow` v `PAGES`.

## Omezení Shoptetu
- Šablonu na serveru nelze měnit, proto se úpravy dělají v prohlížeči. Bez `content.js` se obsah ukáže po 2 s jen s částí vzhledu.
- Shoptet otevírá okna hlavičky jen při kliknutí na HTML prvek. Ikony SVG uvnitř `.toggle-window` proto musí mít `pointer-events: none` (řeší `css/global.css`).
- Shoptet může změnit strukturu šablony (`main#content`, `.pageArticleDetail`, `[itemprop="about"]`).

## Rozšíření
Obecnou věc přidejte jako komponentu do oddílu 3; do `PAGES` jen to, co dává smysl na jediné stránce. Nepřidávejte CSS podle adresy stránky.
