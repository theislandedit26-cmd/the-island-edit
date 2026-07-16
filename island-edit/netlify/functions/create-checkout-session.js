// netlify/functions/create-checkout-session.js
//
// Receives the cart from the browser as { items: [{ slug, qty }], packagingNote }.
// Prices are NOT trusted from the client — they're looked up here from
// products-data.json (written by build.js at deploy time from the same
// markdown files edited in /admin), so nobody can tamper with prices from
// the browser console.
//
// Requires the STRIPE_SECRET_KEY environment variable, set in the Netlify
// dashboard (Site configuration -> Environment variables). Never commit
// your secret key to the repo.
//
// To offer Revolut Pay alongside cards (recommended for Malta customers):
// Stripe Dashboard -> Settings -> Payment methods -> turn on Revolut Pay.
// Checkout automatically offers it to eligible customers once enabled —
// no code change needed here.

const Stripe = require("stripe");
const products = require("./products-data.json");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return { statusCode: 500, body: "Stripe is not configured (missing STRIPE_SECRET_KEY)." };
  }

  const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

  let items, packagingNote;
  try {
    ({ items, packagingNote } = JSON.parse(event.body || "{}"));
  } catch {
    return { statusCode: 400, body: "Invalid JSON body." };
  }

  if (!Array.isArray(items) || !items.length) {
    return { statusCode: 400, body: "Cart is empty." };
  }

  const line_items = [];
  for (const { slug, qty } of items) {
    const product = products.find((p) => p.slug === slug);
    if (!product) return { statusCode: 400, body: `Unknown product: ${slug}` };
    if (!product.in_stock) return { statusCode: 400, body: `${product.name} is sold out.` };

    const quantity = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));

    line_items.push({
      quantity,
      price_data: {
        currency: product.currency || "eur",
        unit_amount: Math.round(product.price * 100),
        product_data: {
          name: product.name,
          images: product.images && product.images[0]
            ? [new URL(product.images[0], `https://${event.headers.host}`).toString()]
            : [],
        },
      },
    });
  }

  const siteUrl = process.env.URL || `https://${event.headers.host}`;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items,
      success_url: `${siteUrl}/?checkout=success`,
      cancel_url: `${siteUrl}/?checkout=cancelled`,
      // Physical goods: collect a shipping address. Malta + nearby EU by
      // default — extend this list as you expand where you ship.
      shipping_address_collection: {
        allowed_countries: ["MT", "IE", "IT", "FR", "DE", "ES", "GB", "NL", "BE"],
      },
      // Lets a customer leave a note (gift wrap, sticker preference, etc.)
      // that shows up right on the order in your Stripe dashboard.
      custom_fields: [
        {
          key: "packaging_note",
          label: { type: "custom", custom: "Packaging note (optional)" },
          type: "text",
          optional: true,
          text: { default_value: (packagingNote || "").slice(0, 140) || undefined },
        },
      ],
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ url: session.url }),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: "Stripe error creating checkout session." };
  }
};
