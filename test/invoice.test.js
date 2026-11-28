var test = require('node:test');
var assert = require('node:assert').strict;
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Synthetic, in-memory scenarios modelled on the ticket, not database copies.
// Saved HSN-only lines have no explicit rate: undefined deliberately exercises
// the invoice fallback while checkout resolves the configured HSN slab.
function item(id, name, price, qty, hsn) {
  return { id: id, name: name, sku: 'TEST-' + id, price: price,
    qty: qty, hsn: hsn, gstRate: undefined };
}

function figures(result) {
  return {
    subtotal: result.subtotal, discount: result.discount, tax: result.tax,
    cgst: result.cgst, sgst: result.sgst, total: result.total
  };
}

var cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 mixed HSN slabs fall back to 18% on invoice',
    id: 1001, coupon: '',
    items: [item(1, 'Rice', 640, 1, '1006'), item(2, 'Butter', 260, 1, '0405')],
    invoice: { subtotal: 900, discount: 0, tax: 162, cgst: 81, sgst: 81, total: 1062 },
    checkout: { subtotal: 900, discount: 0, tax: 63.2, cgst: 31.6, sgst: 31.6, total: 963.2 },
    invoiceLineTaxes: [115.2, 46.8], checkoutSlabs: [5, 12], matches: false
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 SAVE10 discounts the tax-inclusive invoice',
    id: 1002, coupon: 'SAVE10',
    items: [item(1, 'Rice', 640, 1, '1006'), item(2, 'Butter', 260, 1, '0405')],
    invoice: { subtotal: 900, discount: 106.2, tax: 162, cgst: 81, sgst: 81, total: 955.8 },
    checkout: { subtotal: 900, discount: 90, tax: 56.88, cgst: 28.44, sgst: 28.44, total: 866.88 },
    invoiceLineTaxes: [115.2, 46.8], checkoutSlabs: [5, 12], matches: false
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 invoice ignores SAVE10 cap on 2240 subtotal',
    id: 1004, coupon: 'SAVE10',
    items: [item(3, 'Groundnut oil', 1120, 2, '1508')],
    invoice: { subtotal: 2240, discount: 264.32, tax: 403.2, cgst: 201.6, sgst: 201.6, total: 2378.88 },
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    invoiceLineTaxes: [403.2], checkoutSlabs: [5], matches: false
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 all 18% without coupon matches checkout',
    id: 1008, coupon: '',
    items: [item(4, 'Tea', 140, 2, '0902'), item(5, 'Coffee', 310, 1, '0901')],
    invoice: { subtotal: 590, discount: 0, tax: 106.2, cgst: 53.1, sgst: 53.1, total: 696.2 },
    checkout: { subtotal: 590, discount: 0, tax: 106.2, cgst: 53.1, sgst: 53.1, total: 696.2 },
    invoiceLineTaxes: [50.4, 55.8], checkoutSlabs: [18, 18], matches: true
  }
];

cases.forEach(function (scenario) {
  test(scenario.name, function () {
    var order = { id: scenario.id, items: scenario.items, coupon: scenario.coupon };
    var actualInvoice = invoice.computeInvoiceFigures(order);
    var actualCheckout = pricing.computeTotals(order.items, order.coupon);

    assert.deepStrictEqual(figures(actualInvoice), scenario.invoice);
    assert.deepStrictEqual(figures(actualCheckout), scenario.checkout);
    assert.deepStrictEqual(actualInvoice.rows, order.items.map(function (line, index) {
      return {
        name: line.name, sku: line.sku, hsn: line.hsn, qty: line.qty,
        price: line.price, gstPercent: 18, line: line.price * line.qty,
        lineTax: scenario.invoiceLineTaxes[index]
      };
    }));
    assert.deepStrictEqual(actualCheckout.lines.map(function (line) {
      return line.gstPercent;
    }), scenario.checkoutSlabs);
    assert.strictEqual(actualInvoice.total === actualCheckout.total, scenario.matches);
  });
});
