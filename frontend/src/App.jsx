import { useEffect, useState } from 'react';

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Não foi possível concluir a solicitação.');
  }

  return data;
}

export default function App() {
  const [amount, setAmount] = useState('29.90');
  const [payment, setPayment] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadHistory() {
    try {
      const result = await requestJson('/api/pagamentos');
      setHistory(result.data);
      setHistoryError('');
    } catch (requestError) {
      setHistoryError(requestError.message);
    }
  }

  useEffect(() => {
    void loadHistory();
  }, []);

  async function createPayment(event) {
    event.preventDefault();
    setError('');
    setPayment(null);
    setLoading(true);

    try {
      const created = await requestJson('/api/pagamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          currency: 'BRL',
          method: 'pix',
        }),
      });
      setPayment(created);
      void loadHistory();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshPayment() {
    if (!payment?.id) return;

    setError('');
    setLoading(true);
    try {
      const updated = await requestJson(`/api/pagamentos/${payment.id}`);
      setPayment(updated);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Verde início">
          <span className="brand-mark">v</span>
          <span>verde</span>
        </a>
        <span className="environment"><span /> Ambiente de testes</span>
      </header>

      <section className="checkout">
        <div className="intro">
          <p className="eyebrow">CHECKOUT SEGURO</p>
          <h1>Um jeito simples de pagar.</h1>
          <p className="subtitle">Finalize seu pedido com Pix em poucos passos.</p>
          <div className="order-card">
            <div className="product-icon" aria-hidden="true">✳</div>
            <div className="product-copy">
              <strong>Pedido de demonstração</strong>
              <span>Pagamento único · Pix</span>
            </div>
            <span className="secure-label">STAGING</span>
          </div>
          <p className="trust-note">
            <span aria-hidden="true">⌑</span>
            Transação simulada. Nenhum valor real será cobrado.
          </p>
        </div>

        <section className="payment-card" aria-labelledby="payment-title">
          <div className="card-heading">
            <p className="eyebrow">SEU PAGAMENTO</p>
            <h2 id="payment-title">Pagar com Pix</h2>
          </div>

          <form onSubmit={createPayment}>
            <label htmlFor="amount">Valor do pedido</label>
            <div className="amount-input">
              <span>R$</span>
              <input
                id="amount"
                name="amount"
                type="number"
                min="0.01"
                max="9999999.99"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </div>

            <div className="method-row">
              <span className="pix-icon" aria-hidden="true">◇</span>
              <span className="method-copy">
                <strong>Pix</strong>
                <small>Aprovação rápida</small>
              </span>
              <span className="selected" aria-label="Selecionado">✓</span>
            </div>

            <button className="pay-button" type="submit" disabled={loading}>
              {loading ? 'Processando…' : 'Continuar para pagamento'}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>

          {error && <p className="message error" role="alert">{error}</p>}

          {payment && (
            <div className="payment-result" aria-live="polite">
              <div className="result-heading">
                <span className="result-check" aria-hidden="true">✓</span>
                <div>
                  <strong>Pagamento criado</strong>
                  <span>Status: {payment.status}</span>
                </div>
              </div>
              <dl>
                <div><dt>Pedido</dt><dd>#{payment.id}</dd></div>
                <div>
                  <dt>Valor</dt>
                  <dd>{Number(payment.amount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</dd>
                </div>
              </dl>
              {payment.pix_code && (
                <div className="pix-code">
                  <strong>Código Pix de demonstração</strong>
                  <code>{payment.pix_code}</code>
                  <small>Este código de staging não pode ser pago.</small>
                </div>
              )}
              <button className="refresh-button" type="button" onClick={refreshPayment} disabled={loading}>
                Consultar status
              </button>
            </div>
          )}

          <p className="footnote">Seus dados são processados com segurança.</p>
        </section>

        <section className="history-card" aria-labelledby="history-title">
          <div className="history-heading">
            <div>
              <p className="eyebrow">SEUS PEDIDOS</p>
              <h2 id="history-title">Transações recentes</h2>
            </div>
            <button className="history-refresh" type="button" onClick={loadHistory} aria-label="Atualizar histórico">
              ↻
            </button>
          </div>
          {historyError && <p className="message error" role="alert">{historyError}</p>}
          {!historyError && history.length === 0 && (
            <p className="history-empty">Os pagamentos criados aparecerão aqui.</p>
          )}
          {history.length > 0 && (
            <ul className="history-list">
              {history.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>Pedido #{item.id}</strong>
                    <span>{new Date(item.created_at).toLocaleString('pt-BR')}</span>
                  </div>
                  <div className="history-value">
                    <strong>{Number(item.amount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>
                    <span className="status-pill">{item.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>

      <footer className="footer">
        <span>VERDE CHECKOUT</span>
        <span>Pagamentos de demonstração</span>
      </footer>
    </main>
  );
}
