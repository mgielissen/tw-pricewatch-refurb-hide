# Tweakers Pricewatch zonder refurbished

Browserextensie voor Chrome en Firefox die refurbished producten uit de Tweakers
Pricewatch weglaat, zodat sorteren op prijs weer bruikbaar is.

![Smartphone-lijst gesorteerd op prijs, met bovenaan de melding "12 refurbished producten verborgen"](docs/lijst.png)

Dezelfde lijst zonder extensie begint met een Motorola Moto Z Play van € 96,99 —
een toestel uit 2016 dat alleen nog refurbished bestaat. Met extensie begint hij
bij het goedkoopste product dat je daadwerkelijk nieuw kunt kopen.

## Wat het verbergt — en waarom dat verliesloos is

Tweakers toont in lijsten **altijd de laagste nieuwe prijs als die bestaat**. De
refurbished-prijs komt alleen in beeld bij een uitvoering die nul nieuwe
aanbiedingen heeft.

> Voorbeeld: de Samsung Galaxy A16 staat in de lijst op € 129,- terwijl er op de
> productpagina een refurbished aanbieding van € 108,- staat. Die € 108,- wordt
> niet als vanaf-prijs gebruikt.

Een rij met de refurbished-marker verbergen betekent dus: dit product is
uitsluitend refurbished te koop. Je verliest geen enkel product dat nieuw
verkrijgbaar is. Dat is nagelopen op alle twaalf gemarkeerde rijen van een
gefilterde smartphone-lijst — twaalf van de twaalf hadden nul nieuwe
aanbiedingen, ook die met "bij 16 winkels".

Werkt op:

| Paginatype | Voorbeeld |
| --- | --- |
| Vergelijk-lijsten | `tweakers.net/smartphones/vergelijken/` |
| Zoekresultaten, categorie-overzichten, pricewatch-startpagina | `tweakers.net/pricewatch/zoeken/?keyword=…` |
| Productpagina's | het ingeklapte "Refurbished (n)"-balkje boven de winkellijst |

Boven de lijst verschijnt een regeltje — *"♻ 12 refurbished producten verborgen ·
toon"* — waarmee je ze eenmalig terug kunt halen zonder de instelling te wijzigen.

## Installeren

Bouw eerst beide varianten:

```sh
./build.sh
```

### Chrome

1. Ga naar `chrome://extensions`
2. Zet **Ontwikkelaarsmodus** aan
3. **Uitgepakte extensie laden** → kies `dist/chrome`

### Chrome als .crx

```sh
./build.sh --crx
```

Levert `dist/pricewatch-zonder-refurbished.crx`, ondertekend met `key/chrome.pem`.
Die sleutel wordt bij de eerste keer aangemaakt en bepaalt het extensie-ID —
bewaar hem, dan houdt de extensie bij elke herbouw hetzelfde ID
(`jagfcjnppkpdmcbdkkjndipnalbjmelk`) en blijven updates herkend worden.

**Een .crx die niet uit de Web Store komt, installeert Chrome niet door hem naar
`chrome://extensions` te slepen** — dat weigert Chrome met
`CRX_REQUIRED_PROOF_MISSING`. Voor eigen gebruik is *Uitgepakte extensie laden*
hierboven dus de werkende route. Het .crx-bestand is nuttig voor twee dingen:

- **Uitrollen via bedrijfsbeleid.** Host het bestand samen met een
  update-manifest en verwijs ernaar vanuit `ExtensionInstallForcelist` in
  `/etc/opt/chrome/policies/managed/`. Het update-manifest is een XML'etje:

  ```xml
  <?xml version="1.0" encoding="UTF-8"?>
  <gupdate xmlns="http://www.google.com/update2/response" protocol="2.0">
    <app appid="jagfcjnppkpdmcbdkkjndipnalbjmelk">
      <updatecheck codebase="https://voorbeeld.nl/pricewatch.crx" version="1.0.0" />
    </app>
  </gupdate>
  ```

  Draait je Chrome als flatpak, dan leest hij dat beleidspad binnen zijn eigen
  sandbox — controleer op `chrome://policy` of het beleid daadwerkelijk aankomt.

- **Een ondertekend archief** van een precieze versie.

Voor de Chrome Web Store heb je geen .crx nodig; die wil de zip hebben uit
`./build.sh --zip`.

### Firefox

1. Ga naar `about:debugging#/runtime/this-firefox`
2. **Tijdelijke add-on laden** → kies `dist/firefox/manifest.json`

Let op: een tijdelijke add-on verdwijnt bij het afsluiten van Firefox. Voor een
permanente installatie moet het pakket ondertekend zijn door Mozilla — bouw dan
met `./build.sh --zip` en dien `dist/pricewatch-zonder-refurbished-firefox.zip`
in bij [addons.mozilla.org](https://addons.mozilla.org/developers/) voor
self-distribution signing.

Verschijnt er niets op tweakers.net, geef de extensie dan toestemming voor de
site: klik op het puzzelstukje/extensie-icoon in de werkbalk → het extensie-menu
→ **Altijd toestaan op tweakers.net**. Firefox laat host-toegang in Manifest V3
door de gebruiker goedkeuren.

Firefox 121 of nieuwer is vereist (vanaf die versie ondersteunt Firefox de
CSS-selector `:has()`).

## Instellingen

Klik op het toolbar-icoon:

- **Refurbished producten verbergen** — de hoofdschakelaar. Staat hij uit, dan
  toont het icoon een grijze badge `uit`.
- **Ook op productpagina's** — verbergt het "Refurbished (n)"-balkje boven de
  winkellijst. Bij producten die *alleen* refurbished te koop zijn blijft het
  balkje staan, anders zou de prijslijst leeg zijn.

Wijzigingen werken direct door op al geopende tabbladen, zonder herladen.

## Hoe het werkt

Het filteren gebeurt volledig in `src/filter.css`:

```css
html:not([data-twk-refurb="off"]) ul.item-listing > li:has(.product-price.refurbished),
html:not([data-twk-refurb="off"]) table.listing tr:has(td.price-score.refurbished) {
  display: none !important;
}
```

Twee eigenschappen van die opzet zijn met opzet zo gekozen:

- De regel hangt aan de **afwezigheid** van `data-twk-refurb="off"`, niet aan de
  aanwezigheid van een attribuut. Daardoor geldt hij al tijdens het parsen van de
  pagina — geen zichtbaar opflikkeren van rijen die daarna verdwijnen, en geen
  afhankelijkheid van het moment waarop het script de instellingen uitleest.
- Omdat het CSS is en geen JavaScript, blijft het gelden wanneer Tweakers de
  lijst client-side vervangt na een filter- of sorteeractie.

`src/content.js` doet daardoor weinig: instellingen naar attributen op `<html>`
vertalen, de verborgen rijen tellen en de melding plaatsen. Een MutationObserver
herberekent die melding als de lijst wordt vervangen.

### Als Tweakers de markup wijzigt

Alles hangt aan drie markers. Verdwijnt het effect, controleer dan in de
inspector of deze nog kloppen:

| Marker | Waar |
| --- | --- |
| `p.product-price.refurbished` | vergelijk-lijsten, binnen `ul.item-listing > li` |
| `td.price-score.refurbished` | tabel-lijsten, binnen `table.listing tr` |
| `details.refurbished-listing` in `div.price-list:not(.refurbished-only)` | productpagina |

Snelle controle in de console op een vergelijk-pagina:

```js
document.querySelectorAll('ul.item-listing > li:has(.product-price.refurbished)').length
```

## Ontwikkelen

```
src/          gedeelde bron voor beide browsers
icons/        gegenereerd met tools/make-icons.py
key/          ondertekensleutel voor de .crx — niet delen, niet committen
manifest.chrome.json    background.service_worker
manifest.firefox.json   background.scripts + browser_specific_settings
build.sh      zet src + icons + het juiste manifest in dist/<browser>/
```

`build.sh` kent drie vlaggen, te combineren: `--zip` voor inzendpakketten,
`--crx` voor een ondertekende Chrome-build (pakt met de eerste chromium- of
chrome-binary die het vindt), en geen vlag voor alleen de laadbare mappen.

De code gebruikt bewust de callback-vorm van `chrome.storage` — dat is de vorm
die zowel Chrome als Firefox op het `chrome`-namespace ondersteunen, dus beide
builds draaien op exact dezelfde bronbestanden.

Iconen opnieuw genereren (vereist Pillow):

```sh
python3 tools/make-icons.py && ./build.sh
```
