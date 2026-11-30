# Verde Checkout

Checkout full stack de demonstracao para pagamentos PIX. A aplicacao cria pagamentos no ambiente staging do Juntos Se Faz, salva os resultados localmente no PostgreSQL e permite consultar o status e o historico.

## Objetivo

Demonstrar um fluxo de pagamento integrado a um gateway externo, com interface React, API Node.js, validacao dos dados e persistencia em banco relacional. O gateway e usado somente em staging: nao ha movimentacao de dinheiro real. O codigo PIX retornado e simulado e nao pode ser pago.

## Tecnologias

- Frontend: React e Vite
- Backend: Node.js e Express
- Banco de dados: PostgreSQL, usando `pg`
- Gateway: API staging do Juntos Se Faz
- HTTP: Axios

## Justificativa da arquitetura

Foi escolhida uma arquitetura cliente-servidor com frontend e API separados. React com Vite permite desenvolver e compilar a interface responsiva de forma independente; Node.js com Express concentra validacao, regras de pagamento e comunicacao com servicos externos, mantendo a chave do gateway fora do navegador. PostgreSQL foi escolhido para persistir pagamentos em formato relacional e permitir consultas consistentes do historico. A separacao tambem facilita substituir ou ampliar a interface e a API sem misturar responsabilidades.

## Gateway e integracao

O gateway escolhido e o **Juntos Se Faz**. Foi escolhido por estar entre as opcoes obrigatorias e disponibilizar uma API REST com autenticacao Bearer, criacao de pagamentos PIX e ambiente staging documentado. O staging permite demonstrar o fluxo sem movimentar dinheiro real; suas respostas e codigos PIX sao simulados.

O backend usa a base URL `https://www.juntosefaz.com.br/gateway/api/v1` e cria pagamentos em `POST /payments`. A requisicao envia `Authorization: Bearer <token>` e `Content-Type: application/json`. A chave e lida apenas no backend por meio de `GATEWAY_API_KEY`; ela nao e enviada ao frontend. Como o staging simula as operacoes, o projeto salva a resposta na tabela PostgreSQL `pagamentos` para manter o historico local.

## Funcionalidades

- Checkout responsivo para iniciar pagamento PIX em BRL.
- Validacao de valor, moeda e metodo no backend.
- Exibicao de status e codigo PIX demonstrativo, quando retornado pelo gateway.
- Historico das ultimas 50 transacoes e consulta de pagamento pelo identificador local.
- Feedback visual para erros de validacao, gateway e banco de dados.
- Testes automatizados da validacao de pagamentos.

## Requisitos para executar localmente

- Node.js e npm
- PostgreSQL em execucao
- Chave de API ativa do Juntos Se Faz em ambiente staging

## Configuracao local (PowerShell)

1. Instale as dependencias:

   ```powershell
   npm install
   ```

2. Crie o banco `teste_junior` no PostgreSQL. Se ainda nao existir um `.env`, copie o exemplo:

   ```powershell
   Copy-Item .env.example .env
   ```

   Configure `DATABASE_URL` com as credenciais locais do PostgreSQL e `GATEWAY_API_KEY` com a chave staging, sem o prefixo `Bearer`. Nunca coloque credenciais no codigo, no frontend ou no repositorio.

3. Crie/atualize a tabela executando `schema.sql` no banco `teste_junior`, pelo Query Tool do pgAdmin ou pelo terminal:

   ```powershell
   psql -U postgres -d teste_junior -f schema.sql
   ```

4. Inicie o backend e o frontend em terminais separados:

   ```powershell
   npm start
   ```

   ```powershell
   npm run dev
   ```

5. Abra <http://localhost:5173>.

O Vite encaminha as requisicoes `/api` para `http://localhost:3001`. A API permite por padrao a origem `http://localhost:5173`; configure `FRONTEND_ORIGIN` para a origem do frontend em outros ambientes.

## Variaveis de ambiente

O arquivo `.env.example` lista as variaveis necessarias sem conter credenciais reais:

- `PORT`: porta da API (padrao `3001`).
- `DATABASE_URL`: URL de conexao com PostgreSQL.
- `GATEWAY_API_URL`: base URL do Juntos Se Faz em staging.
- `GATEWAY_API_KEY`: token de staging, sem `Bearer`.
- `FRONTEND_ORIGIN`: origem autorizada para chamadas ao backend.

O `.env` e ignorado pelo Git. Nao publique chaves, senhas ou outros dados sensiveis.

## API

### Criar pagamento

`POST /api/pagamentos`

```json
{
  "amount": 29.90,
  "currency": "BRL",
  "method": "pix"
}
```

Retorna o pagamento criado e salvo localmente.

### Listar pagamentos

`GET /api/pagamentos`

Retorna ate 50 pagamentos recentes da aplicacao.

### Consultar pagamento

`GET /api/pagamentos/:id`

`:id` e o identificador local retornado na criacao. O status exibido e o status salvo pela aplicacao.

## Testes e build

```powershell
npm test
npm run build
```

## Deploy na Vercel

1. Crie um PostgreSQL hospedado e execute nele o conteudo de `schema.sql`.
2. Importe este repositorio na Vercel, mantendo a raiz do projeto como diretorio raiz. O build do Vite publica o frontend em `public/`; a Vercel serve esses arquivos e executa a API Express como funcao.
3. Configure estas variaveis de ambiente na Vercel:
   - `DATABASE_URL`: URL de conexao do PostgreSQL hospedado.
   - `GATEWAY_API_KEY`: chave de staging do Juntos Se Faz, sem o prefixo `Bearer`.
   - `GATEWAY_API_URL`: `https://www.juntosefaz.com.br/gateway/api/v1` (opcional; esse e o valor padrao).
   - `FRONTEND_ORIGIN`: origem do projeto, por exemplo `https://seu-projeto.vercel.app`.
4. Faca o deploy. O frontend e a API usam o mesmo dominio; nao configure URL de API no frontend.

Nao envie o arquivo `.env` nem credenciais para o repositorio. Configure as variaveis nos ambientes necessarios da Vercel e confira os logs da funcao se a API nao conectar ao banco ou ao gateway.

## Uso de inteligencia artificial

Ferramentas de inteligencia artificial foram utilizadas como apoio no planejamento, implementacao, revisao e documentacao do projeto. O codigo e a integracao foram ajustados e validados durante o desenvolvimento; as credenciais de integracao sao configuradas localmente e nao fazem parte deste repositorio.

## Aplicacao hospedada

A aplicacao ainda nao possui deploy publico. Para execucao local, use <http://localhost:5173>.
