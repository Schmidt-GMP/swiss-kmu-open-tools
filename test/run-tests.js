'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const {
  calcMod10CheckDigit,
  formatQrReference,
  buildQrReference,
  validateQrReference,
  inspectSwissIban,
  getSocialInsuranceTable2026,
  getCantonWirtepatent,
  estimateEmployerCost2026,
} = require('../src');

const rootDir = path.resolve(__dirname, '..');

// 1. Offizielles SIX Implementation Guidelines QR-bill v2.3 Beispiel
const sixBase26 = '21000000000313947143000901';
assert.equal(calcMod10CheckDigit(sixBase26), '7');
const sixFull27 = sixBase26 + '7';
assert.equal(formatQrReference(sixFull27), '21 00000 00003 13947 14300 09017');

const validCheck = validateQrReference('21 00000 00003 13947 14300 09017');
assert.equal(validCheck.valid, true);
assert.equal(validCheck.expectedCheckDigit, '7');

const invalidCheck = validateQrReference('210000000003139471430009018');
assert.equal(invalidCheck.valid, false);
assert.equal(invalidCheck.expectedCheckDigit, '7');
assert.equal(invalidCheck.actualCheckDigit, '8');

const built = buildQrReference('42', '210000');
assert.equal(built.raw.length, 27);
assert.equal(validateQrReference(built.raw).valid, true);

// 2. QR-IBAN vs normale IBAN (SIX IID 30000-31999)
const qrIban = inspectSwissIban('CH44 3199 9123 0008 8901 2');
assert.equal(qrIban.valid, true);
assert.equal(qrIban.isQrIban, true);
assert.equal(qrIban.iid, '31999');

const stdIban = inspectSwissIban('CH93 0076 2011 6238 5295 7');
assert.equal(stdIban.valid, true);
assert.equal(stdIban.isQrIban, false);
assert.equal(stdIban.iid, '00762');

// 3. Sozialversicherungen 2026 inkl. ALV-Plafond CHF 148'200
const sv = getSocialInsuranceTable2026();
assert.equal(sv.alvHoechstgrenzeJahr, 148200);
assert.ok(sv.beitraege.length >= 10);

const svCsv = fs.readFileSync(path.join(rootDir, 'data/sozialversicherungen-arbeitgeber-2026.csv'), 'utf8');
assert.ok(svCsv.includes('AHV,') && svCsv.includes('148200'));

const highSalary = estimateEmployerCost2026(200000);
assert.equal(highSalary.alvBasisChf, 148200);
assert.equal(highSalary.uvgBasisChf, 148200);
assert.equal(highSalary.positionenChf.alv, 1630.2); // 148'200 * 1.10 %

// 4. Alle 26 Kantone in JSON und CSV prüfen
const cantons = getCantonWirtepatent('ALL');
assert.equal(cantons.length, 26);
assert.equal(getCantonWirtepatent('AG').patentPflicht, 'Ja');
assert.equal(getCantonWirtepatent('ZH').patentPflicht, 'Nein');
assert.equal(getCantonWirtepatent('SH').patentPflicht, 'Eignungsprüfung');

const cantonCsvLines = fs
  .readFileSync(path.join(rootDir, 'data/wirtepatent-kantone-2026.csv'), 'utf8')
  .trim()
  .split('\n');
assert.equal(cantonCsvLines.length, 27); // Header + 26 Kantone

// 5. CLI-Subcommands End-to-End testen
const cliPath = path.join(rootDir, 'bin/swiss-kmu.js');
const cliQrr = execFileSync(process.execPath, [cliPath, 'qrr', '21000000000313947143000901'], {
  encoding: 'utf8',
});
assert.ok(cliQrr.includes('21 00000 00003 13947 14300 09017'));

const cliKanton = execFileSync(process.execPath, [cliPath, 'kanton', 'SH'], {
  encoding: 'utf8',
});
assert.ok(cliKanton.includes('Schaffhausen') && cliKanton.includes('Eignungsprüfung'));

const cliLohn = execFileSync(process.execPath, [cliPath, 'lohn', '6500', '13'], {
  encoding: 'utf8',
});
assert.ok(cliLohn.includes('totalArbeitgeberBeitraegeChf'));

console.log('Alle swiss-kmu-open-tools Tests erfolgreich bestanden (SIX QR-Ref Mod-10, IBAN, 2026 Lohnnebenkosten & 26 Kantone).');
