# tiny-mac-address-normalize

Parses MAC addresses written in colon, dash, dot, or bare hex notation and reformats them into one canonical form.

```js
import { normalizeMac } from './src/index.js';

normalizeMac('AA-BB-CC-DD-EE-FF');            // 'aa:bb:cc:dd:ee:ff'
normalizeMac('aabb.ccdd.eeff', 'dash');      // 'aa-bb-cc-dd-ee-ff'
normalizeMac('0xAABBCCDDEEFF', 'bare');      // 'aabbccddeeff'
```

## Why this exists

Network gear, switch configs, and inventory spreadsheets each pick a different MAC address notation, so comparing two addresses from different sources means normalizing first. This library does exactly that one job and nothing else: it extracts the twelve hex digits and re-renders them in the notation you ask for.

The trade-off is strictness. A permissive parser that strips any non-hex character will happily accept `aa:bb-cc:dd:ee:ff` and silently produce a plausible address, which is exactly the kind of copy-paste error that is painful to track down later. Instead, `normalizeMac` rejects mixed separators, wrong group counts, and non-hex digits by throwing `MacFormatError`. If you want lenient parsing, pre-clean your input before calling this function.

## API

### `normalizeMac(input, format = 'colon')`

Returns a string, or throws `MacFormatError` if `input` is not a valid MAC address or `format` is not recognized.

Accepted input notations:

- colon: `aa:bb:cc:dd:ee:ff`
- dash: `aa-bb-cc-dd-ee-ff`
- dot: `aabb.ccdd.eeff`
- bare: `aabbccddeeff` or `0xaabbccddeeff`

Output `format` is one of `'colon'`, `'dash'`, `'dot'`, or `'bare'`. Output hex digits are always lowercase.

### `MacFormatError`

The error class thrown for every rejected input. It extends `Error` and has `name === 'MacFormatError'`.

## The awkward edge

Bare hex is the ambiguous case. Twelve hex digits with no separator could be a MAC address, but it could also be a truncated hash or a device ID. This library treats any exactly-twelve-hex-digit string as a MAC address, and additionally accepts an explicit `0x` prefix. It does not guess at shorter or longer strings, and it does not accept `0x` followed by anything other than exactly twelve hex digits.

## Design notes

The window stores values eagerly rather than keeping running aggregates. Running
sums drift with floating point over long streams, and recomputing from a small
buffer is cheap enough that the drift is not worth the speed.

