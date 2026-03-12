import nodemailer from "nodemailer";

/**
 * Creates a nodemailer transporter using env variables.
 */
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_PORT || 587),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

/**
 * Formats a list of excluded items as an HTML table.
 * @param {Array} items - Array of excluded item objects
 */
function buildItemsTable(items) {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border:1px solid #ddd;">${item.title}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:center;">${item.quantity}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:right;">${item.price}</td>
        ${item.variantTitle ? `<td style="padding:8px;border:1px solid #ddd;">${item.variantTitle}</td>` : "<td style='padding:8px;border:1px solid #ddd;'>-</td>"}
      </tr>`
    )
    .join("");

  return `
    <table style="border-collapse:collapse;width:100%;margin-top:16px;">
      <thead>
        <tr style="background:#f5f5f5;">
          <th style="padding:8px;border:1px solid #ddd;text-align:left;">Produto</th>
          <th style="padding:8px;border:1px solid #ddd;text-align:center;">Qtd</th>
          <th style="padding:8px;border:1px solid #ddd;text-align:right;">Preço</th>
          <th style="padding:8px;border:1px solid #ddd;text-align:left;">Variante</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

/**
 * Sends an email to the team with the list of excluded items.
 *
 * @param {object} params
 * @param {string} params.shop - Shop domain
 * @param {string} params.checkoutToken - Checkout token/ID
 * @param {string|null} params.customerEmail - Customer email (if available)
 * @param {Array} params.excludedItems - Array of excluded items
 */
export async function sendExcludedItemsEmail({
  shop,
  checkoutToken,
  customerEmail,
  excludedItems,
}) {
  const transporter = createTransporter();

  const itemsTable = buildItemsTable(excludedItems);
  const customerInfo = customerEmail
    ? `<p><strong>Email do cliente:</strong> ${customerEmail}</p>`
    : "<p><strong>Cliente:</strong> Não identificado (checkout anônimo)</p>";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;">
      <h2 style="color:#e74c3c;">⚠️ Itens Excluídos na Retirada em Loja</h2>
      <p>Um cliente selecionou <strong>Retirada em Loja</strong> e os seguintes itens foram
      excluídos do checkout por não estarem disponíveis para essa modalidade de entrega.</p>

      <hr style="border:none;border-top:1px solid #eee;margin:16px 0;" />

      <p><strong>Loja:</strong> ${shop}</p>
      <p><strong>Checkout ID:</strong> ${checkoutToken}</p>
      ${customerInfo}
      <p><strong>Data/Hora:</strong> ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>

      <h3 style="margin-top:24px;">Itens excluídos (${excludedItems.length}):</h3>
      ${itemsTable}

      <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
      <p style="color:#888;font-size:12px;">
        Este email foi gerado automaticamente pelo app de exclusões de retirada em loja.<br/>
        Loja: ${shop}
      </p>
    </div>
  `;

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: process.env.EMAIL_TEAM,
    subject: `[${shop}] ${excludedItems.length} item(s) excluído(s) — Retirada em Loja`,
    html,
  });

  return info;
}
