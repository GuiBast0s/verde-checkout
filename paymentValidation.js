function validatePaymentPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('O corpo da requisicao deve ser um objeto JSON.');
  }

  const { amount, currency, method } = payload;
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 99999999.99 ||
    Number(amount.toFixed(2)) !== amount
  ) {
    throw new Error('amount deve ser um numero positivo com ate duas casas decimais.');
  }
  if (currency !== 'BRL') {
    throw new Error('currency deve ser BRL.');
  }
  if (method !== 'pix') {
    throw new Error('method deve ser pix.');
  }

  return { amount, currency, method };
}

module.exports = validatePaymentPayload;
