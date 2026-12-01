import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeMac, MacFormatError } from '../src/index.js';

// All tests are deterministic: no timers, no I/O, no randomness.

test('normalizes colon notation to the default colon form', () => {
  assert.equal(normalizeMac('aa:bb:cc:dd:ee:ff'), 'aa:bb:cc:dd:ee:ff');
});

test('normalizes uppercase and mixed case to lowercase', () => {
  assert.equal(normalizeMac('AA:BB:CC:DD:EE:FF'), 'aa:bb:cc:dd:ee:ff');
  assert.equal(normalizeMac('Aa:Bb:Cc:Dd:Ee:Ff'), 'aa:bb:cc:dd:ee:ff');
});

test('converts dash notation to colon', () => {
  assert.equal(normalizeMac('aa-bb-cc-dd-ee-ff'), 'aa:bb:cc:dd:ee:ff');
});

test('converts dot notation to colon', () => {
  assert.equal(normalizeMac('aabb.ccdd.eeff'), 'aa:bb:cc:dd:ee:ff');
});

test('converts bare hex to colon', () => {
  assert.equal(normalizeMac('aabbccddeeff'), 'aa:bb:cc:dd:ee:ff');
});

test('accepts a 0x-prefixed bare hex string', () => {
  assert.equal(normalizeMac('0xAABBCCDDEEFF'), 'aa:bb:cc:dd:ee:ff');
});

test('formats to dash', () => {
  assert.equal(normalizeMac('aa:bb:cc:dd:ee:ff', 'dash'), 'aa-bb-cc-dd-ee-ff');
});

test('formats to dot', () => {
  assert.equal(normalizeMac('aa:bb:cc:dd:ee:ff', 'dot'), 'aabb.ccdd.eeff');
});

test('formats to bare', () => {
  assert.equal(normalizeMac('aa:bb:cc:dd:ee:ff', 'bare'), 'aabbccddeeff');
});

test('trims surrounding whitespace', () => {
  assert.equal(normalizeMac('  aa:bb:cc:dd:ee:ff\n'), 'aa:bb:cc:dd:ee:ff');
});

test('rejects mixed separators', () => {
  assert.throws(
    () => normalizeMac('aa:bb-cc:dd:ee:ff'),
    (err) => err instanceof MacFormatError
  );
});

test('rejects the wrong number of colon octets', () => {
  assert.throws(
    () => normalizeMac('aa:bb:cc:dd:ee'),
    (err) => err instanceof MacFormatError && /Expected 6/.test(err.message)
  );
});

test('rejects the wrong number of dot groups', () => {
  assert.throws(
    () => normalizeMac('aabb.ccdd'),
    (err) => err instanceof MacFormatError && /Expected 3/.test(err.message)
  );
});

test('rejects non-hex characters', () => {
  assert.throws(
    () => normalizeMac('gg:bb:cc:dd:ee:ff'),
    (err) => err instanceof MacFormatError
  );
});

test('rejects a short bare hex string', () => {
  assert.throws(
    () => normalizeMac('aabbccddee'),
    (err) => err instanceof MacFormatError
  );
});

test('rejects an empty string', () => {
  assert.throws(
    () => normalizeMac(''),
    (err) => err instanceof MacFormatError
  );
});

test('rejects a non-string input', () => {
  assert.throws(
    () => normalizeMac(123456789012),
    (err) => err instanceof MacFormatError
  );
});

test('rejects an unknown output format', () => {
  assert.throws(
    () => normalizeMac('aa:bb:cc:dd:ee:ff', 'spaces'),
    (err) => err instanceof MacFormatError && /Unknown output format/.test(err.message)
  );
});

test('MacFormatError has the expected name and is an Error', () => {
  const err = new MacFormatError('boom');
  assert.equal(err.name, 'MacFormatError');
  assert.ok(err instanceof Error);
  assert.equal(err.message, 'boom');
});
