'use strict';

const qrr = require('./qrr-mod10');
const sozialversicherungen2026 = require('../data/sozialversicherungen-arbeitgeber-2026.json');
const wirtepatentKantone2026 = require('../data/wirtepatent-kantone-2026.json');

/**
 * Liefert die vollständige Struktur der Schweizer Arbeitgeber-Sozialversicherungen 2026.
 * @returns {object}
 */
function getSocialInsuranceTable2026() {
  return sozialversicherungen2026;
}

/**
 * Liefert die Wirtepatent-Übersicht für einen einzelnen Kanton (z. B. 'AG', 'ZH') oder alle 26 Kantone.
 * @param {string} [codeOrAll]
 * @returns {object|object[]}
 */
function getCantonWirtepatent(codeOrAll) {
  if (!codeOrAll || String(codeOrAll).trim().toUpperCase() === 'ALL') {
    return wirtepatentKantone2026.kantone;
  }

  const code = String(codeOrAll).trim().toUpperCase();
  const match = wirtepatentKantone2026.kantone.find((k) => k.kantonCode === code);
  if (!match) {
    throw new Error(`Unbekanntes Kantonskürzel "${codeOrAll}". Erlaubt sind die 26 CH-Kantone (z. B. AG, BE, ZH).`);
  }
  return match;
}

/**
 * Berechnet die geschätzten jährlichen Arbeitgeber-Sozialversicherungsbeiträge 2026 in CHF
 * unter Berücksichtigung des ALV- und UVG-Plafonds (CHF 148'200/Jahr) sowie des BVG-Koordinationsabzugs.
 *
 * @param {number} grossAnnualChf Jährlicher Bruttolohn in CHF
 * @param {object} [overrides] Optionale eigene Prozentsätze für Handwerk/Branche
 * @returns {object}
 */
function estimateEmployerCost2026(grossAnnualChf, overrides = {}) {
  const gross = Number(grossAnnualChf);
  if (!Number.isFinite(gross) || gross <= 0) {
    throw new RangeError(`Jahresbruttolohn muss grösser als 0 sein, erhalten: ${grossAnnualChf}`);
  }

  const alvCap = sozialversicherungen2026.alvHoechstgrenzeJahr; // 148200
  const uvgCap = sozialversicherungen2026.uvgHoechstgrenzeJahr; // 148200
  const bvgThreshold = sozialversicherungen2026.bvgEintrittsschwelleJahr; // 22680
  const bvgCoordDeduction = sozialversicherungen2026.bvgKoordinationsabzugJahr; // 26460
  const bvgMaxCoordinated = 64260; // BVG-Obergrenze 90'720 - 26'460

  const rates = {
    ahv: 0.0435,
    iv: 0.007,
    eo: 0.0025,
    alv: 0.011,
    fak: overrides.fakRate ?? 0.017,
    ahvAdmin: overrides.ahvAdminRate ?? 0.0015,
    uvgBu: overrides.uvgBuRate ?? 0.022,
    bvgEffectiveOnCoordinated: overrides.bvgRate ?? 0.09,
    ktg: overrides.ktgRate ?? 0.0085,
    gavFonds: overrides.gavFondsRate ?? 0.002,
  };

  const alvBase = Math.min(gross, alvCap);
  const uvgBase = Math.min(gross, uvgCap);

  let bvgCoordinated = 0;
  if (gross >= bvgThreshold) {
    bvgCoordinated = Math.min(Math.max(gross - bvgCoordDeduction, 3780), bvgMaxCoordinated);
  }

  const round2 = (n) => Math.round(n * 100) / 100;

  const breakdown = {
    ahvIvEo: round2(gross * (rates.ahv + rates.iv + rates.eo)),
    alv: round2(alvBase * rates.alv),
    fak: round2(gross * rates.fak),
    ahvVerwaltung: round2(gross * rates.ahvAdmin),
    uvgBu: round2(uvgBase * rates.uvgBu),
    bvg: round2(bvgCoordinated * rates.bvgEffectiveOnCoordinated),
    ktg: round2(gross * rates.ktg),
    gavFonds: round2(gross * rates.gavFonds),
  };

  const totalEmployerSocialChf = round2(
    Object.values(breakdown).reduce((sum, val) => sum + val, 0)
  );

  return {
    stand: sozialversicherungen2026.stand,
    bruttoJahrChf: round2(gross),
    alvBasisChf: round2(alvBase),
    uvgBasisChf: round2(uvgBase),
    bvgKoordinierterLohnChf: round2(bvgCoordinated),
    positionenChf: breakdown,
    totalArbeitgeberBeitraegeChf: totalEmployerSocialChf,
    lohnnebenkostenProzent: round2((totalEmployerSocialChf / gross) * 100),
    gesamteLohnkostenChf: round2(gross + totalEmployerSocialChf),
  };
}

module.exports = {
  ...qrr,
  getSocialInsuranceTable2026,
  getCantonWirtepatent,
  estimateEmployerCost2026,
};
