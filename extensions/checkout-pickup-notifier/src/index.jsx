import {
  reactExtension,
  useDeliveryGroups,
  useCartLines,
  useSettings,
  useShop,
  useBuyer,
  useExtensionCapability,
  useApplyCartLinesChange,
} from "@shopify/checkout-ui-extensions-react";
import { useEffect, useRef } from "react";

// Target: runs in the delivery step, before the address form.
// This gives us access to delivery groups (pickup vs. shipping).
const TARGET = "purchase.checkout.delivery-address.render-before";

export default reactExtension(TARGET, () => <PickupExclusionNotifier />);

function PickupExclusionNotifier() {
  const { app_url, extension_secret, excluded_tags } = useSettings();
  const deliveryGroups = useDeliveryGroups();
  const cartLines = useCartLines();
  const { myshopifyDomain } = useShop();
  const buyer = useBuyer();
  const applyCartLinesChange = useApplyCartLinesChange();

  // Track the last delivery method we processed to avoid duplicate calls
  const lastProcessedMethod = useRef(null);
  const notificationSent = useRef(false);

  // Parse the tags that mark products as unavailable for in-store pickup
  const tagsToExclude = (excluded_tags || "sem-retirada,only-delivery")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  // Determine if the currently selected delivery method is "pickup"
  const isPickupSelected = deliveryGroups.some((group) =>
    group.selectedDeliveryOption?.handle?.toLowerCase().includes("pickup") ||
    group.selectedDeliveryOption?.type === "pickup" ||
    group.selectedDeliveryOption?.title?.toLowerCase().includes("retirada") ||
    group.selectedDeliveryOption?.title?.toLowerCase().includes("retire") ||
    group.selectedDeliveryOption?.title?.toLowerCase().includes("pick")
  );

  const currentMethod = isPickupSelected ? "pickup" : "shipping";

  useEffect(() => {
    // Only act when the customer actively switched to pickup
    if (!isPickupSelected) {
      lastProcessedMethod.current = currentMethod;
      notificationSent.current = false;
      return;
    }

    // Already processed this pickup selection
    if (lastProcessedMethod.current === "pickup" && notificationSent.current) {
      return;
    }

    lastProcessedMethod.current = "pickup";

    // Find items that should be excluded from in-store pickup
    const itemsToExclude = cartLines.filter((line) => {
      const productTags = (line.merchandise?.product?.tags || []).map((tag) =>
        tag.toLowerCase()
      );
      return tagsToExclude.some((excludeTag) =>
        productTags.includes(excludeTag)
      );
    });

    if (itemsToExclude.length === 0) return;

    // Build payload for the backend
    const excludedItems = itemsToExclude.map((line) => ({
      id: line.id,
      merchandiseId: line.merchandise?.id,
      title: line.merchandise?.product?.title || "Produto desconhecido",
      variantTitle: line.merchandise?.title,
      quantity: line.quantity,
      price: line.cost?.totalAmount
        ? `${line.cost.totalAmount.currencyCode} ${line.cost.totalAmount.amount}`
        : "N/A",
      productId: line.merchandise?.product?.id,
      imageUrl: line.merchandise?.image?.url,
    }));

    // Remove excluded items from the cart
    Promise.all(
      itemsToExclude.map((line) =>
        applyCartLinesChange({
          type: "removeCartLine",
          id: line.id,
          quantity: line.quantity,
        })
      )
    )
      .then(() => {
        notificationSent.current = true;
        // Notify the backend to send email to the team
        return notifyBackend({
          appUrl: app_url,
          secret: extension_secret,
          shop: myshopifyDomain,
          customerEmail: buyer?.email || null,
          excludedItems,
        });
      })
      .catch((err) => {
        console.error("[PickupExclusionNotifier] Error:", err);
      });
  }, [isPickupSelected]);

  // This extension renders nothing visible — it only runs logic.
  return null;
}

/**
 * Sends excluded items data to the app backend.
 */
async function notifyBackend({ appUrl, secret, shop, customerEmail, excludedItems }) {
  if (!appUrl || !secret) {
    console.warn(
      "[PickupExclusionNotifier] app_url or extension_secret not configured in extension settings."
    );
    return;
  }

  const url = `${appUrl}/api/excluded-items`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-app-secret": secret,
    },
    body: JSON.stringify({
      shop,
      // Use a stable identifier — the checkout token isn't directly available
      // in the extension, so we use a timestamp-based key.
      checkoutToken: `${shop}-${Date.now()}`,
      customerEmail,
      excludedItems,
    }),
    keepalive: true,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Backend responded with ${response.status}: ${text}`);
  }

  return response.json();
}
