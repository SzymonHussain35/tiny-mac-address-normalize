const HEX = /^[0-9a-fA-F]+$/;

/**
 * Error thrown when a MAC address cannot be parsed or is malformed.
 *
 * We use a dedicated error class rather than returning null so callers can
 * distinguish a typo from a deliberate absence of value.
 */
export class MacFormatError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MacFormatError';
  }
}

const FORMATS = new Set(['colon', 'dash', 'dot', 'bare']);

/**
 * Extract the 12 hex digits from a MAC address in any of the four common
 * textual notations. We deliberately do not accept mixed separators (e.g.
 * "aa:bb-cc") because that is almost always a typo, and accepting it would
 * make the input grammar ambiguous.
 *
 * @param {string} input
 * @returns {string} 12 lowercase hex digits
 */
function extractHex(input) {
  if (typeof input !== 'string') {
    throw new MacFormatError('MAC address must be a string');
  }
  const s = input.trim();
  if (s.length === 0) {
    throw new MacFormatError('MAC address must not be empty');
  }

  // Bare hex: 12 hex digits, optionally prefixed with 0x/0X.
  // We strip the prefix only when the remaining string is exactly 12 hex digits,
  // so "0x" alone or "0xzz" fall through to the separator-based checks and
  // produce a useful error rather than a confusing one.
  if (/^0[xX][0-9a-fA-F]{12}$/.test(s)) {
    return s.slice(2).toLowerCase();
  }
  if (/^[0-9a-fA-F]{12}$/.test(s)) {
    return s.toLowerCase();
  }

  // Separator-based notations. Determine the separator from the first
  // occurrence and require it to be used consistently throughout.
  let sep = null;
  let groups = null;
  if (s.includes(':')) {
    sep = ':';
    groups = s.split(':');
  } else if (s.includes('-')) {
    sep = '-';
    groups = s.split('-');
  } else if (s.includes('.')) {
    sep = '.';
    groups = s.split('.');
  } else {
    throw new MacFormatError(
      `Unrecognized MAC address notation: ${JSON.stringify(input)}`
    );
  }

  // Colon and dash notations use six two-digit octets; dot notation uses
  // three four-digit groups (Cisco style). Anything else is rejected.
  const expectedGroups = sep === '.' ? 3 : 6;
  const groupLen = sep === '.' ? 4 : 2;

  if (groups.length !== expectedGroups) {
    throw new MacFormatError(
      `Expected ${expectedGroups} ${sep === '.' ? 'groups' : 'octets'} separated by '${sep}', got ${groups.length}`
    );
  }
  for (const g of groups) {
    if (g.length !== groupLen || !HEX.test(g)) {
      throw new MacFormatError(
        `Each group must be exactly ${groupLen} hex digits, got ${JSON.stringify(g)}`
      );
    }
  }
  return groups.join('').toLowerCase();
}

/**
 * Format 12 lowercase hex digits into the requested notation.
 *
 * @param {string} hex 12 lowercase hex digits
 * @param {'colon'|'dash'|'dot'|'bare'} format
 * @returns {string}
 */
function formatHex(hex, format) {
  switch (format) {
    case 'colon':
      return hex.match(/../g).join(':');
    case 'dash':
      return hex.match(/../g).join('-');
    case 'dot':
      return hex.match(/..../g).join('.');
    case 'bare':
      return hex;
    default:
      // The public entry point validates the format before calling here,
      // so this branch is unreachable in practice. It exists so that adding
      // a new format string without updating the switch fails loudly.
      throw new MacFormatError(`Unknown output format: ${JSON.stringify(format)}`);
  }
}

/**
 * Parse and reformat a MAC address into a canonical notation.
 *
 * Accepted inputs:
 *   - colon:  aa:bb:cc:dd:ee:ff
 *   - dash:   aa-bb-cc-dd-ee-ff
 *   - dot:    aabb.ccdd.eeff
 *   - bare:   aabbccddeeff, or 0xaabbccddeeff
 *
 * Output formats: 'colon' (default), 'dash', 'dot', 'bare'.
 *
 * The function is strict on purpose: mixed separators, wrong group counts,
 * and non-hex characters all raise MacFormatError. Silent coercion hides
 * copy-paste mistakes in configuration files, which is the exact bug this
 * library is meant to catch.
 *
 * @param {string} input
 * @param {'colon'|'dash'|'dot'|'bare'} [format='colon']
 * @returns {string}
 */
export function normalizeMac(input, format = 'colon') {
  if (!FORMATS.has(format)) {
    throw new MacFormatError(
      `Unknown output format: ${JSON.stringify(format)}; expected one of ${[...FORMATS].join(', ')}`
    );
  }
  const hex = extractHex(input);
  return formatHex(hex, format);
}
