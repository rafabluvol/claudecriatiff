import { authenticate } from "../shopify.server";
import { json } from "@remix-run/node";

export const action = async ({ request }) => {
  const { topic, shop, session, payload } = await authenticate.webhook(request);

  console.log(`Received webhook: ${topic} from ${shop}`);

  switch (topic) {
    case "APP_UNINSTALLED":
      if (session) {
        // Clean up session data when app is uninstalled
        console.log(`App uninstalled from shop: ${shop}`);
      }
      break;
    case "CUSTOMERS_DATA_REQUEST":
    case "CUSTOMERS_REDACT":
    case "SHOP_REDACT":
      // Required GDPR webhooks — implement data deletion/export as needed
      console.log(`GDPR webhook: ${topic} for shop: ${shop}`);
      break;
    default:
      throw new Response("Unhandled webhook topic", { status: 404 });
  }

  return json({ success: true });
};
