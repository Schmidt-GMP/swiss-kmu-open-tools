# swiss-kmu-open-tools

**Open-Source-Werkzeugkasten (MIT) für Schweizer KMU, Vereine, Handwerksbetriebe und die Gastronomie (Rechtsstand 2026).**

[![Live-Tools & Doku](https://img.shields.io/badge/GitHub%20Pages-Live%20Tools-c62828)](https://schmidt-gmp.github.io/swiss-kmu-open-tools/)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-blue.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%E2%89%A5%2018-339933.svg)](./package.json)

Dieses Repository stellt geprüfte, leichtgewichtige JavaScript-Snippets (ohne Drittanbieter-Abhängigkeiten), ein sofort lauffähiges Mini-CLI sowie maschinenlesbare **JSON- und CSV-Referenzdatensätze** für typische Schweizer KMU-Prozesse bereit:

1. **SIX QR-Rechnung v2.3 Typ S:** Rekurrente **Modulo-10-Prüfziffernberechnung** (27-stellige QR-Referenz), Formatierung und **QR-IBAN-Erkennung** (IID `30000–31999` vs. normale IBAN).
2. **Arbeitgeber-Sozialversicherungsbeiträge Schweiz 2026:** Aktuelle Beitragssätze inkl. AHV/IV/EO (`5,30 %`), ALV-Plafond (`CHF 148'200/Jahr`), FAK, UVG-BU/NBU, BVG (`22'680 / 26'460`) und KTG als [JSON](./data/sozialversicherungen-arbeitgeber-2026.json) und [CSV](./data/sozialversicherungen-arbeitgeber-2026.csv).
3. **26 Kantone Wirtepatent-Matrix 2026:** Vollständige Übersicht aller 26 Schweizer Kantone zur Bewilligungs- und Wirtepatent-Pflicht inkl. Rechtsgrundlage und Behörde als [JSON](./data/wirtepatent-kantone-2026.json) und [CSV](./data/wirtepatent-kantone-2026.csv).

👉 **Interaktive Web-Version (ohne Installation im Browser):** [https://schmidt-gmp.github.io/swiss-kmu-open-tools/](https://schmidt-gmp.github.io/swiss-kmu-open-tools/)

---

## Schnellstart (CLI & Node.js)

Voraussetzung: Node.js ≥ 18 (keine `npm install`-Pakete erforderlich).

```bash
git clone https://github.com/Schmidt-GMP/swiss-kmu-open-tools.git
cd swiss-kmu-open-tools
npm test
```

### Mini-CLI verwenden

```bash
# 1. SIX QR-Referenz inkl. Modulo-10-Prüfziffer generieren
node bin/swiss-kmu.js qrr 21000000000313947143000901
# -> 21 00000 00003 13947 14300 09017 (Prüfziffer: 7)

# 2. Bestehende 27-stellige QR-Referenz validieren
node bin/swiss-kmu.js validate "21 00000 00003 13947 14300 09017"

# 3. CH-IBAN prüfen & QR-IBAN vs. normale IBAN unterscheiden
node bin/swiss-kmu.js iban "CH44 3199 9123 0008 8901 2"

# 4. Arbeitgeber-Lohnnebenkosten 2026 schätzen (z. B. CHF 6'500 x 13 Monatslöhne)
node bin/swiss-kmu.js lohn 6500 13

# 5. Kantonalen Wirtepatent-Status abfragen (z. B. AG, ZH, SH oder ALL)
node bin/swiss-kmu.js kanton AG
```

### Als JavaScript-Snippet importieren

```js
const {
  buildQrReference,
  validateQrReference,
  inspectSwissIban,
  estimateEmployerCost2026,
  getCantonWirtepatent,
} = require('./src');

const ref = buildQrReference('202600042', '210000');
console.log(ref.formatted); // 21 00000 00000 00000 20260 0042X

console.log(inspectSwissIban('CH44 3199 9123 0008 8901 2'));
// { valid: true, isQrIban: true, iid: '31999', requiredReferenceType: 'QRR (27-stellig Modulo-10)' }

console.log(estimateEmployerCost2026(84500));
console.log(getCantonWirtepatent('SH'));
```

---

## 1. Schweizer QR-Rechnung (SIX v2.3 Typ S) & `camt.054` Abgleich

Der Export [`src/qrr-mod10.js`](./src/qrr-mod10.js) implementiert die offizielle SIX-Prüftabelle `[0, 9, 4, 6, 8, 2, 7, 1, 3, 5]` für **Modulo 10 rekursiv** sowie die ISO-7064-Prüfung auf **QR-IBAN (IID 30000–31999)**.

Für Vereine, Musikschulen, Treuhand-Mandate und KMU, die statt eigener Skripte direkt **fertige QR-Rechnungen Typ S (PDF/SVG)** aus Excel-, Numbers- oder LibreOffice-Listen erzeugen und Zahlungseingänge abgleichen möchten, steht eine schlüsselfertige, rein lokale Browser-Vollversion bereit:

- **Vollversion im Browser (100 % lokal, ohne Cloud-Abo):** [QR-Serie Lokal – Schweizer QR-Rechnungen (Typ S) aus Excel & CSV](https://qrlokal.pages.dev)
- **Praxis-Ratgeber Übersicht:** [Schweizer Praxis-Ratgeber: QR-Rechnung Typ S & camt.054](https://qrlokal.pages.dev/ratgeber/)
- **Weiterführende Leitfäden:**
  - [QR-IBAN vs. normale IBAN: QRR, SCOR (RF) oder NON richtig wählen](https://qrlokal.pages.dev/ratgeber/qr-iban-vs-iban-qrr-scor-referenz)
  - [camt.054 & camt.053 XML auswerten und mit Excel/CSV-Rechnungen abgleichen](https://qrlokal.pages.dev/ratgeber/camt-054-camt-053-auswerten-excel-abgleich)
  - [PostFinance QR-Rechnung & camt.054 / camt.053 in E-Finance abgleichen](https://qrlokal.pages.dev/ratgeber/postfinance-camt-054-qr-rechnung-abgleichen)
  - [Schweizer Einzelfirmen & Handwerker: QR-Rechnungen ohne Monatsabo](https://qrlokal.pages.dev/ratgeber/kmu-handwerk-einzelfirma-qr-rechnung-ohne-abo)

---

## 2. Arbeitgeber-Sozialversicherungsbeiträge Schweiz 2026 (Handwerk & KMU)

Der vollständige Datensatz liegt in [`data/sozialversicherungen-arbeitgeber-2026.json`](./data/sozialversicherungen-arbeitgeber-2026.json) und [`data/sozialversicherungen-arbeitgeber-2026.csv`](./data/sozialversicherungen-arbeitgeber-2026.csv).

| Code | Sozialversicherung | AG-Anteil 2026 | AN-Anteil 2026 | Obergrenze / Bemerkung |
|---|---|---:|---:|---|
| **AHV** | Alters- & Hinterlassenenversicherung | 4,35 % | 4,35 % | Unbegrenzt (gesamter Bruttolohn) |
| **IV** | Invalidenversicherung | 0,70 % | 0,70 % | Unbegrenzt |
| **EO** | Erwerbsersatzordnung | 0,25 % | 0,25 % | Unbegrenzt |
| **ALV** | Arbeitslosenversicherung | 1,10 % | 1,10 % | Plafond **CHF 148'200/Jahr** (kein Solidaritätsbeitrag) |
| **FAK** | Familienausgleichskasse | 1,10 % – 3,50 % (Richtwert 1,70 %) | 0,00 %* | Kantonal (*Ausnahme VS geringer AN-Anteil) |
| **AHV-VK** | AHV-Verwaltungskosten | 0,05 % – 0,27 % | 0,00 % | Ca. 1 %–5 % auf AHV/IV/EO-Beiträge |
| **UVG-BU** | Berufsunfall (SUVA / Privat) | 0,15 % – 6,50 % (Handwerk ~2,20 %+) | 0,00 % | Plafond **CHF 148'200/Jahr** |
| **UVG-NBU** | Nichtberufsunfall (ab 8 h/Woche) | 0,00 % (oft 50 % GAV) | 1,20 % – 3,20 % | Plafond **CHF 148'200/Jahr** |
| **BVG** | Pensionskasse (2. Säule) | 4,00 % – 9,50 %+ | 4,00 % – 9,50 %+ | Eintrittsschwelle CHF 22'680 / Koordinationsabzug CHF 26'460 |
| **KTG** | Krankentaggeld (GAV) | 0,60 % – 1,50 % | 0,60 % – 1,50 % | Zwingend in vielen Handwerks-GAV & L-GAV |
| **GAV-FONDS** | Vollzugs- & Bildungsfonds | 0,10 % – 0,50 % | 0,10 % | Branchenabhängig (z. B. Elektro, Holzbau, L-GAV) |

Für die vollständige Stundensatzkalkulation (produktive Jahresstunden, Gemeinkostenzuschlag, Materialaufschlag und Baustellen-Nachkalkulation ohne Cloud-Abo) existiert das schlüsselfertige Kalkulations-Tool für Schweizer Handwerksbetriebe:

- **Vollversion für Handwerker:** [WerkKalk CH — Stundensatzkalkulation & Nachkalkulation für Schweizer Handwerker](https://werkkalk-9h3.pages.dev)
- **Handwerker-Ratgeber Übersicht:** [Schweizer Handwerker-Kalkulations-Ratgeber 2026](https://werkkalk-9h3.pages.dev/ratgeber/)
- **Weiterführende Fachartikel:**
  - [Lohnnebenkosten & Arbeitgeberbeiträge Schweiz 2026 im Handwerk](https://werkkalk-9h3.pages.dev/ratgeber/lohnnebenkosten-arbeitgeberbeitraege-handwerk-schweiz-2026)
  - [Produktive Jahresstunden & Fakturiergrad im Schweizer Handwerk](https://werkkalk-9h3.pages.dev/ratgeber/produktive-jahresstunden-fakturiergrad-handwerk-schweiz)
  - [Gemeinkostenzuschlag & Fixkosten im Schweizer Handwerks-KMU berechnen](https://werkkalk-9h3.pages.dev/ratgeber/gemeinkostenzuschlag-fixkosten-handwerksbetrieb-schweiz)
  - [Baustellen-Nachkalkulation Schweiz in Excel (Soll vs. Ist in CHF)](https://werkkalk-9h3.pages.dev/ratgeber/baustellen-nachkalkulation-excel-vorlage-schweiz)

---

## 3. Wirtepatent-Pflicht in allen 26 Kantonen der Schweiz (2026)

Die strukturierten Daten stehen in [`data/wirtepatent-kantone-2026.json`](./data/wirtepatent-kantone-2026.json) und [`data/wirtepatent-kantone-2026.csv`](./data/wirtepatent-kantone-2026.csv) zur Verfügung:

- **17 Kantone mit klassischer Wirtepatent-/Fähigkeitsausweis-Pflicht:** `AG, AI, BE, BL, BS, FR, GE, JU, LU, NW, OW, SG, SO, TG, TI, VD, VS`
- **1 Kanton mit behördlicher Eignungsprüfung:** `SH` (Schaffhausen: Eignungsprüfung bei Gewerbepolizei / Interkantonalem Labor statt klassischem Wirtepatent)
- **8 Kantone ohne obligatorisches Wirtepatent:** `AR, GL, GR, NE, SZ, UR, ZG, ZH` *(kommunale Betriebsbewilligung, Leumund, Lebensmittelrecht/HACCP, Jugendschutz und L-GAV bleiben zwingend)*

Wer sich gezielt im Selbststudium auf die kantonale Wirtepatentprüfung oder eine Betriebseröffnung vorbereiten möchte, findet den kompletten Lern- und Prüfungstrainer auf Rechtsstand 2026 hier:

- **Vollversion Wirtepatent-Trainer:** [GastroPrüfung CH – Wirtepatent-Trainer im Selbststudium (Rechtsstand 2026)](https://gastropruefung.pages.dev)
- **Gastronomie-Ratgeber Übersicht:** [Wirtepatent Schweiz & Gastgewerberecht Ratgeber 2026](https://gastropruefung.pages.dev/ratgeber/)
- **Weiterführende Leitfäden:**
  - [Wirtepatent Aargau 2026: Prüfungsfächer, Kosten & Selbststudium](https://gastropruefung.pages.dev/ratgeber/wirtepatent-aargau)
  - [L-GAV Gastgewerbe 2026: Mindestlöhne, Arbeitszeit, 13. Lohn & KTG-Fallen](https://gastropruefung.pages.dev/ratgeber/l-gav-mindestloehne-arbeitsrecht-2026)
  - [Lebensmittelrecht, HACCP & Temperaturen in der Schweizer Gastronomie 2026](https://gastropruefung.pages.dev/ratgeber/lebensmittelrecht-haccp-temperaturen-gastronomie)
  - [Alkoholgesetz, Jugendschutz & TabPG 2026: 16/18-Jahre-Regel, Vapes & Fumoirs](https://gastropruefung.pages.dev/ratgeber/alkoholgesetz-jugendschutz-tabakproduktegesetz-gastronomie)

---

## Lizenz

MIT-Lizenz — siehe [LICENSE](./LICENSE). Entwickelt und gepflegt von Christian Schmidt ([Schmidt-GMP](https://github.com/Schmidt-GMP)).
