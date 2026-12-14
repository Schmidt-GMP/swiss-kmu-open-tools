#!/usr/bin/env node
'use strict';

const {
  buildQrReference,
  validateQrReference,
  inspectSwissIban,
  estimateEmployerCost2026,
  getCantonWirtepatent,
} = require('../src');

function printHelp() {
  console.log(`swiss-kmu — Open-Source CLI für Schweizer KMU, Handwerk & Gastronomie (2026)

Verwendung:
  swiss-kmu qrr <basisziffern> [prefix]      27-stellige SIX QR-Referenz inkl. Modulo-10-Prüfziffer erzeugen
  swiss-kmu validate <27-stellige-qrr>      QR-Referenz Modulo-10 prüfen
  swiss-kmu iban <ch-oder-li-iban>          IBAN (Mod-97) prüfen und QR-IBAN (IID 30000–31999) erkennen
  swiss-kmu lohn <brutto-monat> [monate]    Arbeitgeber-Sozialversicherungen 2026 (Standard: 13 Monatslöhne)
  swiss-kmu kanton [KÜRZEL]                 Wirtepatent-Pflicht für einen Kanton (z. B. AG) oder alle 26 Kantone

Vollversionen & Ratgeber:
  QR-Serie Lokal (Typ S & camt.054):  https://qrlokal.pages.dev
  WerkKalk CH (Stundensatz 2026):     https://werkkalk-9h3.pages.dev
  GastroPrüfung CH (Wirtepatent):     https://gastropruefung.pages.dev
`);
}

function main() {
  const [, , command, arg1, arg2] = process.argv;

  if (!command || command === '-h' || command === '--help') {
    printHelp();
    process.exit(0);
  }

  try {
    switch (command.toLowerCase()) {
      case 'qrr': {
        if (!arg1) {
          throw new Error('Bitte Basisnummer (1–26 Ziffern) angeben, z. B.: swiss-kmu qrr 202600042');
        }
        const res = buildQrReference(arg1, arg2 || '');
        console.log(`QR-Referenz (27-stellig): ${res.raw}`);
        console.log(`Formatiert (SIX Typ S):   ${res.formatted}`);
        console.log(`Modulo-10 Prüfziffer:     ${res.checkDigit}`);
        break;
      }

      case 'validate': {
        if (!arg1) {
          throw new Error('Bitte 27-stellige QR-Referenz angeben.');
        }
        const res = validateQrReference(arg1);
        console.log(JSON.stringify(res, null, 2));
        process.exit(res.valid ? 0 : 1);
      }

      case 'iban': {
        if (!arg1) {
          throw new Error('Bitte Schweizer/Liechtensteiner IBAN angeben.');
        }
        const res = inspectSwissIban(arg1);
        console.log(JSON.stringify(res, null, 2));
        process.exit(res.valid ? 0 : 1);
      }

      case 'lohn': {
        const monthly = Number(arg1);
        const months = arg2 ? Number(arg2) : 13;
        if (!Number.isFinite(monthly) || monthly <= 0) {
          throw new Error('Bitte gültigen Brutto-Monatslohn in CHF angeben, z. B.: swiss-kmu lohn 6500 13');
        }
        const annual = monthly * (Number.isFinite(months) && months > 0 ? months : 13);
        const res = estimateEmployerCost2026(annual);
        console.log(JSON.stringify(res, null, 2));
        break;
      }

      case 'kanton': {
        const result = getCantonWirtepatent(arg1);
        if (Array.isArray(result)) {
          console.log('Kanton | Name | Wirtepatent-Pflicht | Regelung');
          console.log('---|---|---|---');
          for (const k of result) {
            console.log(`${k.kantonCode} | ${k.kantonName} | ${k.patentPflicht} | ${k.regelungTyp}`);
          }
        } else {
          console.log(JSON.stringify(result, null, 2));
        }
        break;
      }

      default:
        console.error(`Unbekannter Befehl "${command}".`);
        printHelp();
        process.exit(1);
    }
  } catch (err) {
    console.error(`Fehler: ${err.message}`);
    process.exit(1);
  }
}

main();
