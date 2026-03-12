import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Button,
  Box,
  Banner,
} from "@shopify/polaris";
import { authenticate, prisma } from "../shopify.server";

export const loader = async ({ request }) => {
  await authenticate.admin(request);

  const total = await prisma.excludedItemsLog.count();
  const unsent = await prisma.excludedItemsLog.count({
    where: { emailSent: false },
  });
  const recent = await prisma.excludedItemsLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return { total, unsent, recent };
};

export default function Index() {
  const { total, unsent, recent } = useLoaderData();

  return (
    <Page title="Exclusões de Retirada em Loja">
      <Layout>
        <Layout.Section>
          <Banner
            title="App configurado com sucesso"
            status="success"
          >
            <p>
              O app está monitorando exclusões de itens quando clientes selecionam
              Retirada em Loja. Os emails são enviados automaticamente para a equipe.
            </p>
          </Banner>
        </Layout.Section>

        <Layout.Section>
          <InlineStack gap="400">
            <Card>
              <BlockStack gap="200">
                <Text variant="headingMd">Total de Ocorrências</Text>
                <Text variant="heading2xl">{total}</Text>
                <Text tone="subdued">checkouts com itens excluídos</Text>
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="200">
                <Text variant="headingMd">Emails Pendentes</Text>
                <Text variant="heading2xl">
                  <Badge tone={unsent > 0 ? "warning" : "success"}>
                    {unsent}
                  </Badge>
                </Text>
                <Text tone="subdued">notificações na fila</Text>
              </BlockStack>
            </Card>
          </InlineStack>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd">Últimas Ocorrências</Text>
              {recent.length === 0 ? (
                <Text tone="subdued">Nenhuma ocorrência registrada ainda.</Text>
              ) : (
                recent.map((log) => (
                  <Box
                    key={log.id}
                    padding="300"
                    background="bg-surface-secondary"
                    borderRadius="200"
                  >
                    <InlineStack align="space-between">
                      <BlockStack gap="100">
                        <Text variant="bodyMd" fontWeight="bold">
                          {log.checkoutToken}
                        </Text>
                        <Text tone="subdued">
                          {log.customerEmail || "Cliente anônimo"} —{" "}
                          {new Date(log.createdAt).toLocaleString("pt-BR")}
                        </Text>
                      </BlockStack>
                      <Badge tone={log.emailSent ? "success" : "warning"}>
                        {log.emailSent ? "Email enviado" : "Pendente"}
                      </Badge>
                    </InlineStack>
                  </Box>
                ))
              )}
              <Button url="/app/logs">Ver todos os logs</Button>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
