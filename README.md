# Shopify Pickup Exclusions Email

App Shopify que detecta itens excluídos do checkout quando o cliente seleciona **Retirada em Loja** e envia um email automático para a equipe.

---

## Como funciona

1. O cliente adiciona produtos ao carrinho e vai para o checkout.
2. Ao selecionar **Retirada em Loja**, a **Checkout UI Extension** verifica quais itens possuem tags que indicam indisponibilidade para retirada.
3. Os itens excluídos são removidos do carrinho automaticamente.
4. A extensão envia os dados ao backend do app.
5. O backend salva o registro no banco e **envia um email** para a equipe com os detalhes.

---

## Arquitetura

```
extensions/
  checkout-pickup-notifier/     ← Checkout UI Extension (React)
    src/index.jsx               ← Lógica de detecção e remoção de itens

app/
  routes/
    api.excluded-items.jsx      ← API endpoint chamado pela extensão
    app._index.jsx              ← Dashboard do app
    app.logs.jsx                ← Histórico de exclusões
    webhooks.jsx                ← Webhooks Shopify
  email.server.js               ← Envio de email via Nodemailer
  shopify.server.js             ← Configuração do SDK Shopify

prisma/
  schema.prisma                 ← Modelo de dados (Session + ExcludedItemsLog)
```

---

## Configuração

### 1. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```env
SHOPIFY_API_KEY=...
SHOPIFY_API_SECRET=...
SHOPIFY_APP_URL=https://seu-app.com

# Email SMTP
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app-gmail
EMAIL_TEAM=equipe@suaempresa.com
EMAIL_FROM="Loja <seu-email@gmail.com>"

# Segredo compartilhado com a extensão
CHECKOUT_EXTENSION_SECRET=uma-chave-secreta-aleatoria
```

### 2. Configurar a extensão no painel do app

Após instalar o app na loja, acesse **Checkout** > **Customizations** e configure a extensão:

| Campo | Valor |
|---|---|
| **App Backend URL** | `https://seu-app.com` (sem barra) |
| **Extension Secret** | Mesmo valor de `CHECKOUT_EXTENSION_SECRET` |
| **Tags de Exclusão** | Tags separadas por vírgula, ex: `sem-retirada,only-delivery` |

### 3. Taggear os produtos

Adicione a tag `sem-retirada` (ou outra configurada) nos produtos que **não podem ser retirados em loja**.

---

## Instalação e desenvolvimento

```bash
npm install
npx prisma migrate dev
npm run dev
```

---

## Email enviado

O email inclui:
- Loja e ID do checkout
- Email do cliente (se disponível)
- Tabela com todos os itens excluídos (nome, variante, quantidade, preço)
- Data e hora (fuso horário de Brasília)
