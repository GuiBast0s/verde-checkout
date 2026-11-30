require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const pool = require('./db');
const validatePaymentPayload = require('./paymentValidation');

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));

const gatewayUrl = (process.env.GATEWAY_API_URL || 'https://www.juntosefaz.com.br/gateway/api/v1').replace(/\/+$/, '');
const gatewayApiKey = process.env.GATEWAY_API_KEY;

app.post('/api/pagamentos', async (req, res) => {
  let paymentInput;
  try {
    paymentInput = validatePaymentPayload(req.body);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  if (!gatewayApiKey) {
    return res.status(500).json({ message: 'A chave do gateway nao esta configurada.' });
  }

  let gatewayPayment;
  try {
    const response = await axios.post(
      `${gatewayUrl}/payments`,
      paymentInput,
      {
        headers: {
          Authorization: `Bearer ${gatewayApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    gatewayPayment = response.data;
  } catch (error) {
    const gatewayStatus = axios.isAxiosError(error) ? error.response?.status : undefined;
    const errorCode = axios.isAxiosError(error) ? error.code : undefined;
    console.error('Falha ao criar pagamento no gateway:', { gatewayStatus, errorCode });
    return res.status(502).json({
      message: 'Nao foi possivel criar o pagamento no gateway.',
      gatewayStatus: gatewayStatus || null,
    });
  }

  if (!gatewayPayment || typeof gatewayPayment.id !== 'string' || typeof gatewayPayment.status !== 'string') {
    console.error('Resposta inesperada do gateway ao criar pagamento.');
    return res.status(502).json({ message: 'O gateway retornou uma resposta invalida.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO pagamentos (gateway_id, amount, currency, method, status, pix_code)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, gateway_id, amount, currency, method, status, pix_code, created_at`,
      [
        gatewayPayment.id,
        paymentInput.amount,
        paymentInput.currency,
        paymentInput.method,
        gatewayPayment.status,
        typeof gatewayPayment.pix_code === 'string' ? gatewayPayment.pix_code : null,
      ]
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Falha ao salvar pagamento no banco:', error.message);
    return res.status(500).json({ message: 'Pagamento criado no gateway, mas nao foi salvo no banco.' });
  }
});

app.get('/api/pagamentos', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, gateway_id, amount, currency, method, status, pix_code, created_at
       FROM pagamentos
       ORDER BY created_at DESC
       LIMIT 50`
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error('Falha ao listar pagamentos:', error.message);
    return res.status(500).json({ message: 'Nao foi possivel listar os pagamentos.' });
  }
});

app.get('/api/pagamentos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de pagamento invalido.' });
  }

  try {
    const result = await pool.query(
      `SELECT id, gateway_id, amount, currency, method, status, pix_code, created_at
       FROM pagamentos
       WHERE id = $1`,
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Pagamento nao encontrado.' });
    }
    return res.json(result.rows[0]);
  } catch (error) {
    console.error('Falha ao consultar pagamento:', error.message);
    return res.status(500).json({ message: 'Nao foi possivel consultar o pagamento.' });
  }
});

app.get('/', (req, res) => {
  res.send('API rodando!');
});

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ message: 'O corpo da requisicao deve ser um JSON valido.' });
  }
  if (error.status === 413) {
    return res.status(413).json({ message: 'O corpo da requisicao e muito grande.' });
  }

  console.error('Erro inesperado na API:', error.message);
  return res.status(500).json({ message: 'Ocorreu um erro interno.' });
});

if (require.main === module) {
  const port = process.env.PORT || 3001;
  pool.query('SELECT 1')
    .then(() => {
      app.listen(port, () => {
        console.log(`Servidor rodando na porta ${port}`);
      });
    })
    .catch((error) => {
      console.error('Nao foi possivel conectar ao PostgreSQL:', error.message);
      process.exitCode = 1;
    });
}

module.exports = app;
