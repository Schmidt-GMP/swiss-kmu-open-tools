'use strict';

/**
 * SIX Implementation Guidelines QR-bill v2.3:
 * Offizielle Prüftabelle für den Algorithmus «Modulo 10 rekursiv».
 */
const MOD10_TABLE = Object.freeze([0, 9, 4, 6, 8, 2, 7, 1, 3, 5]);

/**
 * Entfernt Leerzeichen und prüft auf rein numerische Ziffern.
 * @param {string|number} value
 * @returns {string}
 */
function stripWhitespace(value) {
  return String(value ?? '').replace(/\s+/g, '');
}

/**
 * Berechnet die Prüfziffer nach «Modulo 10 rekursiv» (SIX QR-Referenz v2.3).
 * Akzeptiert 1 bis 26 Ziffern (ohne Prüfziffer).
 *
 * @param {string|number} digits
 * @returns {string} Einzelne Prüfziffer ('0'–'9')
 */
function calcMod10CheckDigit(digits) {
  const cleaned = stripWhitespace(digits);
  if (!/^\d{1,26}$/.test(cleaned)) {
    throw new RangeError(
      `Ungültige Eingabe für Modulo-10-Berechnung: erwartet 1 bis 26 Ziffern, erhalten "${digits}".`
    );
  }

  let carry = 0;
  for (let i = 0; i < cleaned.length; i += 1) {
    const digit = cleaned.charCodeAt(i) - 48;
    carry = MOD10_TABLE[(carry + digit) % 10];
  }

  return String((10 - carry) % 10);
}

/**
 * Formatiert eine 27-stellige QR-Referenz gemäss SIX Style Guide:
 * 2 Ziffern + fünf 5er-Blöcke (XX XXXXX XXXXX XXXXX XXXXX XXXXX).
 *
 * @param {string} qrr27
 * @returns {string}
 */
function formatQrReference(qrr27) {
  const cleaned = stripWhitespace(qrr27);
  if (!/^\d{27}$/.test(cleaned)) {
    throw new RangeError(
      `Ungültige QR-Referenz für Formatierung: erwartet exakt 27 Ziffern, erhalten "${qrr27}".`
    );
  }

  return [
    cleaned.slice(0, 2),
    cleaned.slice(2, 7),
    cleaned.slice(7, 12),
    cleaned.slice(12, 17),
    cleaned.slice(17, 22),
    cleaned.slice(22, 27),
  ].join(' ');
}

/**
 * Erzeugt eine vollständige 27-stellige SIX QR-Referenz aus einer Basisnummer
 * und optionalem numerischem Präfix (z. B. Bankkunden-/BESR-ID).
 *
 * @param {string|number} baseDigits
 * @param {string|number} [prefix='']
 * @returns {{ raw: string, formatted: string, checkDigit: string }}
 */
function buildQrReference(baseDigits, prefix = '') {
  const cleanPrefix = stripWhitespace(prefix);
  const cleanBase = stripWhitespace(baseDigits);

  if (cleanPrefix && !/^\d+$/.test(cleanPrefix)) {
    throw new RangeError(`Präfix muss rein numerisch sein, erhalten "${prefix}".`);
  }
  if (!/^\d+$/.test(cleanBase)) {
    throw new RangeError(`Basisnummer muss rein numerisch sein, erhalten "${baseDigits}".`);
  }

  const remainingLength = 26 - cleanPrefix.length;
  if (remainingLength < 0 || cleanBase.length > remainingLength) {
    throw new RangeError(
      `Präfix (${cleanPrefix.length} Stellen) + Basisnummer (${cleanBase.length} Stellen) überschreiten 26 Ziffern.`
    );
  }

  const payload26 = cleanPrefix + cleanBase.padStart(remainingLength, '0');
  const checkDigit = calcMod10CheckDigit(payload26);
  const raw = payload26 + checkDigit;

  return {
    raw,
    formatted: formatQrReference(raw),
    checkDigit,
  };
}

/**
 * Validiert eine 27-stellige QR-Referenz anhand der Modulo-10-Prüfziffer.
 *
 * @param {string} input
 * @returns {{ valid: boolean, raw: string, formatted: string|null, expectedCheckDigit: string|null, actualCheckDigit: string|null, error?: string }}
 */
function validateQrReference(input) {
  const cleaned = stripWhitespace(input);
  if (!/^\d{27}$/.test(cleaned)) {
    return {
      valid: false,
      raw: cleaned,
      formatted: null,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      error: 'QR-Referenz muss exakt 27 numerische Ziffern enthalten.',
    };
  }

  const payload26 = cleaned.slice(0, 26);
  const actualCheckDigit = cleaned.slice(26);
  const expectedCheckDigit = calcMod10CheckDigit(payload26);

  return {
    valid: actualCheckDigit === expectedCheckDigit,
    raw: cleaned,
    formatted: formatQrReference(cleaned),
    expectedCheckDigit,
    actualCheckDigit,
  };
}

/**
 * Berechnet ISO 7064 Mod-97-10 für eine bereinigte IBAN.
 * @param {string} cleanedIban
 * @returns {boolean}
 */
function isValidIbanMod97(cleanedIban) {
  const rearranged = cleanedIban.slice(4) + cleanedIban.slice(0, 4);
  let remainder = 0;

  for (let i = 0; i < rearranged.length; i += 1) {
    const code = rearranged.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      remainder = (remainder * 10 + (code - 48)) % 97;
    } else if (code >= 65 && code <= 90) {
      const value = code - 55; // A=10 .. Z=35
      remainder = (remainder * 100 + value) % 97;
    } else {
      return false;
    }
  }

  return remainder === 1;
}

/**
 * Prüft eine Schweizer oder Liechtensteiner IBAN (CH/LI, 21 Zeichen) per ISO 7064 Mod-97-10
 * und erkennt anhand der 5-stelligen IID (Position 5–9, Werte 30000–31999),
 * ob es sich um eine QR-IBAN handelt und welcher Referenztyp erforderlich ist.
 *
 * @param {string} iban
 * @returns {{ valid: boolean, cleaned: string, isQrIban: boolean, iid: string|null, requiredReferenceType: string|null, error?: string }}
 */
function inspectSwissIban(iban) {
  const cleaned = stripWhitespace(iban).toUpperCase();
  if (!/^(CH|LI)\d{2}[A-Z0-9]{17}$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      isQrIban: false,
      iid: null,
      requiredReferenceType: null,
      error: 'Erwartet wird eine 21-stellige CH- oder LI-IBAN.',
    };
  }

  const valid = isValidIbanMod97(cleaned);
  const iid = cleaned.slice(4, 9);
  const iidNum = /^\d{5}$/.test(iid) ? Number(iid) : -1;
  const isQrIban = iidNum >= 30000 && iidNum <= 31999;

  return {
    valid,
    cleaned,
    isQrIban,
    iid,
    requiredReferenceType: isQrIban
      ? 'QRR (27-stellig Modulo-10)'
      : 'SCOR (ISO 11649 RF) oder NON',
    ...(valid ? {} : { error: 'IBAN-Prüfziffer (ISO 7064 Mod-97-10) ungültig.' }),
  };
}

module.exports = {
  MOD10_TABLE,
  calcMod10CheckDigit,
  formatQrReference,
  buildQrReference,
  validateQrReference,
  inspectSwissIban,
};
