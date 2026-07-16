# The Island Edit 🌴

Cute finds for island girls — phone mirrors, content-creator gadgets,
makeup brushes, jewelry, and plushies. A static storefront you edit
yourself (no code), hosted for free on Netlify, paid through Stripe.

**Stack:** plain HTML/CSS/JS storefront → Decap CMS admin panel (edits
content on GitHub) → Netlify (hosting + build + serverless function) →
Stripe Checkout (payment, with Revolut Pay for your Maltese customers).

---

## 1. Put this on GitHub

1. Create a new repo at [github.com/new](https://github.com/new) (public or private, doesn't matter).
2. Upload everything in this folder to that repo — either drag-and-drop
   on GitHub's website, or:
   ```
   git init && git add . && git commit -m "init" && git branch -M main && git remote add origin YOUR_REPO_URL && git push -u origin main
   ```

## 2. Deploy to Netlify

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Connect the GitHub repo. Netlify reads the build settings from
   `netlify.toml` automatically (build command `npm install && node build.js`,
   publish directory `.`).
3. Click **Deploy**. You'll get a `*.netlify.app` link immediately — add
   a real domain later under Site configuration → Domain management
   whenever you're ready (you'd just need to buy the domain name itself).

## 3. Turn on the editing panel (Decap CMS)

`/admin` needs Netlify Identity + Git Gateway so it's allowed to save
your edits back to GitHub:

1. Netlify dashboard → **Site configuration → Identity → Enable Identity**.
2. Identity settings → set **Registration** to "Invite only" (so random
   people can't sign up to your admin panel).
3. Same page → **Services → Git Gateway → Enable Git Gateway**.
4. **Identity → Invite users** → invite yourself with your email. You'll
   get an email to set a password.
5. Go to `https://YOUR-SITE.netlify.app/admin/`, log in, and you'll see
   the **Products** collection: add, edit, or delete items, upload
   photos/video, change prices, mark things sold out, all from the
   browser — nothing here needs a developer again.

Every save commits to GitHub and triggers a new build — usually live
within a couple of minutes.

## 4. Connect Stripe (cards + Revolut Pay)

1. Create a free [Stripe account](https://dashboard.stripe.com/register) — Malta is a supported country.
2. Stripe dashboard → **Developers → API keys** → copy your **Secret key**.
   Start with the **test mode** key while you try things out (starts `sk_test_...`).
3. Netlify → **Site configuration → Environment variables → Add a variable**:
   - Key: `STRIPE_SECRET_KEY`
   - Value: your Stripe secret key
4. Netlify → **Deploys → Trigger deploy**, so the function picks up the new variable.
5. Turn on Revolut Pay: Stripe dashboard → **Settings → Payment methods**
   → toggle **Revolut Pay** on. Checkout will now offer it automatically
   to eligible customers alongside cards — no code change needed.
6. Test a purchase with [Stripe's test card](https://docs.stripe.com/testing)
   `4242 4242 4242 4242`, any future expiry, any CVC.
7. When you're ready to take real payments: finish
   [Stripe's account activation](https://dashboard.stripe.com/account/onboarding)
   (they'll ask for ID + bank details to pay out to) and swap the
   environment variable to your **live** secret key (`sk_live_...`).

**A note on BOV:** Bank of Valletta transfer isn't something Stripe can
automate — it's not one of their supported payment rails. If a customer
really wants to pay that way, that has to stay a manual arrangement
(they message you, you send your IBAN, you mark the order as paid
yourself). Cards and Revolut Pay cover the vast majority of online
shoppers, so this build doesn't try to force BOV into checkout.

Money lands directly in your Stripe balance and pays out to your bank
account on Stripe's normal schedule. This site never touches or stores
card details — Stripe's own hosted Checkout page does that part.

### Shipping

The checkout function collects a shipping address and currently allows
Malta plus a handful of nearby EU countries + UK — edit the
`allowed_countries` list in `netlify/functions/create-checkout-session.js`
to match wherever you're actually willing to ship.

### The packaging note

At checkout, customers can leave an optional note ("add a sticker",
"gift wrap this", etc.) — it shows up directly on the order in your
Stripe dashboard under that order's custom fields, so you'll see it
when you go to fulfil the order manually from AliExpress.

---

## Editing day-to-day

Once set up, you shouldn't need to touch this code again:

- **Add a product / change a price / swap a photo or video / edit a
  description:** `/admin` → **Products**.
- **Mark something sold out:** toggle "In stock" off.
- **Give it a little "editor's pick" sticker** on the card: fill in the
  "Editor's note" field, e.g. `obsessed with this one 🎀`. Leave it
  blank for no sticker.
- Changes go live automatically after the next Netlify build finishes.

## About the logo & hero

The header icon (gold sun with "tie" in the middle) and the bubble
wordmark are both hand-coded — an SVG icon and a CSS text effect — so
they're easy to tweak (colors, sizing) directly in `index.html` /
`styles.css` without needing image files.

The hero section is currently an illustrated scene (SVG sun, palms, and
a wave) rather than a real photo, since none were supplied yet. Once you
have real product or lifestyle photography: replace the `.hero-scene`
block in `index.html` with a `<img>` or background photo — I'm happy to
wire that in properly whenever you're ready to send images over.

## Local preview (optional, for developers)

```
npm install
node build.js       # generates products.json from content/products/*.md
npx serve .
```

The Stripe checkout function only runs on Netlify (or via `netlify dev`
with the Netlify CLI), since it needs the `STRIPE_SECRET_KEY` environment
variable.

## Costs, honestly

- **Netlify free tier:** free, but capped — roughly 300 "credits"/month,
  which covers light traffic and about 20 deploys. Fine to start; move to
  Cloudflare Pages later (unlimited free bandwidth) if you outgrow it.
- **Decap CMS + GitHub + Netlify Identity:** free at this scale.
- **Stripe:** free to set up, no monthly fee — just their per-transaction
  cut (check [stripe.com/pricing](https://stripe.com/pricing) for current
  rates in your country). No Snipcart-style extra platform fee on top.
