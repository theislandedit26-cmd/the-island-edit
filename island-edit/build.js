// build.js
// Reads every product file in content/products/*.md (edited via the /admin
// Decap CMS panel), and compiles them into a single products.json used by
// the storefront, plus a copy the Stripe function trusts for pricing.

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

const PRODUCTS_DIR = path.join(__dirname, "content", "products");
const OUT_ROOT = path.join(__dirname, "products.json");
const OUT_FUNCTIONS = path.join(__dirname, "netlify", "functions", "products-data.json");

function slugify(filename) {
  return filename.replace(/\.md$/, "");
}

function buildProducts() {
  if (!fs.existsSync(PRODUCTS_DIR)) {
    console.warn("No content/products directory found — writing empty catalog.");
    return [];
  }

  const files = fs.readdirSync(PRODUCTS_DIR).filter((f) => f.endsWith(".md"));

  const products = files.map((file) => {
    const raw = fs.readFileSync(path.join(PRODUCTS_DIR, file), "utf8");
    const { data, content } = matter(raw);

    return {
      slug: slugify(file),
      name: data.name || "Untitled item",
      price: typeof data.price === "number" ? data.price : parseFloat(data.price) || 0,
      currency: (data.currency || "eur").toLowerCase(),
      description: (data.description || content || "").trim(),
      images: Array.isArray(data.images) ? data.images : [],
      video: data.video || null,
      category: data.category || null,
      editor_note: data.editor_note || null,
      in_stock: data.in_stock !== false,
    };
  });

  products.sort((a, b) => a.name.localeCompare(b.name));
  return products;
}

const products = buildProducts();

fs.writeFileSync(OUT_ROOT, JSON.stringify(products, null, 2));
fs.writeFileSync(OUT_FUNCTIONS, JSON.stringify(products, null, 2));

console.log(`Built catalog: ${products.length} product(s).`);
console.log(`  -> ${OUT_ROOT}`);
console.log(`  -> ${OUT_FUNCTIONS}`);
