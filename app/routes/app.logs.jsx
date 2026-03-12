import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  DataTable,
  Text,
  Badge,
  EmptyState,
} from "@shopify/polaris";
import { authenticate, prisma } from "../shopify.server";

export const loader = async ({ request }) => {
  await authenticate.admin(request);

  const logs = await prisma.excludedItemsLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return {
    logs: logs.map((log) => ({
      ...log,
      excludedItems: JSON.parse(log.excludedItems),
    })),
  };
};

export default function Logs() {
  const { logs } = useLoaderData();

  const rows = logs.map((log) => [
    log.checkoutToken,
    log.customerEmail || "Anônimo",
    log.excludedItems.length,
    new Date(log.createdAt).toLocaleString("pt-BR"),
    <Badge tone={log.emailSent ? "success" : "warning"}>
      {log.emailSent ? "Enviado" : "Pendente"}
    </Badge>,
  ]);

  return (
    <Page
      title="Logs de Exclusões"
      backAction={{ content: "Início", url: "/app" }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            {logs.length === 0 ? (
              <EmptyState
                heading="Nenhuma exclusão registrada"
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  Quando um cliente selecionar Retirada em Loja e itens forem
                  excluídos, eles aparecerão aqui.
                </p>
              </EmptyState>
            ) : (
              <DataTable
                columnContentTypes={[
                  "text",
                  "text",
                  "numeric",
                  "text",
                  "text",
                ]}
                headings={[
                  "Checkout",
                  "Cliente",
                  "Itens excluídos",
                  "Data",
                  "Email",
                ]}
                rows={rows}
              />
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
