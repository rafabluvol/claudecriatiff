import { json } from "@remix-run/node";
import { prisma } from "../shopify.server";
import { sendExcludedItemsEmail } from "../email.server";

/**
 * POST /api/excluded-items
 *
 * Called by the Checkout UI Extension when a customer selects
 * "Store Pickup" and some items are excluded.
 *
 * Body:
 * {
 *   shop: string,
 *   checkoutToken: string,
 *   customerEmail: string | null,
 *   excludedItems: Array<{
 *     id: string,
 *     title: string,
 *     variantTitle: string,
 *     quantity: number,
 *     price: string,
 *   }>
 * }
 */
export const action = async ({ request }) => {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  // Validate the request comes from our Checkout UI Extension
  // In production, validate the Shopify request signature or use a shared secret.
  const authHeader = request.headers.get("x-app-secret");
  if (authHeader !== process.env.CHECKOUT_EXTENSION_SECRET) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { shop, checkoutToken, customerEmail, excludedItems } = body;

  if (!shop || !checkoutToken || !Array.isArray(excludedItems) || excludedItems.length === 0) {
    return json({ error: "Missing required fields" }, { status: 400 });
  }

  // Check if we already processed this checkout to avoid duplicates
  const existing = await prisma.excludedItemsLog.findFirst({
    where: { shop, checkoutToken },
  });

  if (existing) {
    return json({ message: "Already processed", id: existing.id });
  }

  // Save to database
  const log = await prisma.excludedItemsLog.create({
    data: {
      shop,
      checkoutToken,
      customerEmail: customerEmail || null,
      deliveryMethod: "pickup",
      excludedItems: JSON.stringify(excludedItems),
      emailSent: false,
    },
  });

  // Send email to the team
  try {
    await sendExcludedItemsEmail({
      shop,
      checkoutToken,
      customerEmail,
      excludedItems,
    });

    await prisma.excludedItemsLog.update({
      where: { id: log.id },
      data: { emailSent: true, emailSentAt: new Date() },
    });

    return json({ success: true, id: log.id, emailSent: true });
  } catch (emailError) {
    console.error("Failed to send email:", emailError);

    // Log was saved, email failed — return partial success so the
    // extension doesn't retry and create duplicate logs.
    return json({
      success: true,
      id: log.id,
      emailSent: false,
      emailError: emailError.message,
    });
  }
};
