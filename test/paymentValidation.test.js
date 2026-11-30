const test = require('node:test');
const assert = require('node:assert/strict');
const validatePaymentPayload = require('../paymentValidation');

test('accepts a positive PIX payment in BRL', () => {
  assert.deepEqual(
    validatePaymentPayload({ amount: 25.5, currency: 'BRL', method: 'pix' }),
    { amount: 25.5, currency: 'BRL', method: 'pix' }
  );
});

test('rejects invalid amounts', () => {
  for (const amount of [0, -1, NaN, Infinity, 1.001, 100000000, '10']) {
    assert.throws(
      () => validatePaymentPayload({ amount, currency: 'BRL', method: 'pix' }),
      /amount/
    );
  }
});

test('rejects unsupported currency and payment method', () => {
  assert.throws(
    () => validatePaymentPayload({ amount: 10, currency: 'USD', method: 'pix' }),
    /currency/
  );
  assert.throws(
    () => validatePaymentPayload({ amount: 10, currency: 'BRL', method: 'card' }),
    /method/
  );
});

test('rejects a missing or non-object payload', () => {
  assert.throws(() => validatePaymentPayload(null), /objeto JSON/);
  assert.throws(() => validatePaymentPayload([]), /objeto JSON/);
});
