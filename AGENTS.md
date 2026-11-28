# Repository Guidelines

## Project Structure & Module Organization

`server.js` creates the Express app, serves `public/`, mounts API routers, and exposes printable invoices. HTTP handlers live in `routes/` (`orders.js`, `products.js`, `customers.js`, and `reports.js`). Business logic belongs in `lib/`: pricing, tax, coupons, inventory, orders, Khata ledger, reporting, persistence, dates, and invoice rendering are separate modules. The browser UI is plain HTML/CSS/JavaScript under `public/`. `data/db.json` is the mutable JSON datastore; treat its schema and sample data carefully. See `docs/architecture.svg` for the request and dependency flow.

There is currently no test directory. Put new automated tests in `test/` and mirror the source name, for example `test/pricing.test.js`.

## Build, Test, and Development Commands

- `npm install` installs the dependencies recorded in `package-lock.json`.
- `npm start` runs `node server.js`; the default URL is `http://localhost:3000`.
- `PORT=4000 npm start` selects another port on Unix-like shells; in PowerShell use `$env:PORT=4000; npm start`.
- `npm test` is currently a placeholder that exits with an error. Do not report it as a passing test suite.

No compilation, bundling, linting, or formatting command is configured.

## Coding Style & Naming Conventions

Match the existing CommonJS style: `require`, `module.exports`/`exports`, semicolons, two-space indentation, and single-quoted JavaScript strings. Use lower-case module filenames and descriptive camelCase function names such as `computeTotals` or `chargeOrderToKhata`. Keep route handlers thin; reusable calculations and state changes belong in `lib/`. Preserve the current server-side source of truth for prices and product details rather than trusting request payloads.

## Testing Guidelines

Prioritize regression tests for coupon caps, HSN GST slabs, rounding, stock boundaries, cancellation, Khata limits, and invoice-versus-checkout totals. Tests that write data must use a temporary fixture, never `data/db.json`. Until a framework is added, document exact manual API/UI checks in the pull request.

## Commit & Pull Request Guidelines

History uses short, lower-case, descriptive subjects such as `support hsn gst slabs and coupon maxDiscount caps`. Keep each commit focused on one concern. Pull requests should explain behavior and data-schema changes, link the relevant issue, list verification performed, and include screenshots for UI or invoice changes. For pricing changes, include a worked subtotal/discount/GST example.

## Security & Data Safety

Do not add real customer PII, credentials, or production exports. Avoid committing incidental `db.json` mutations. Changes to `config.js` tax or coupon rules can affect invoice recomputation, so call them out explicitly.
