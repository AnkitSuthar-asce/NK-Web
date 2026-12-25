import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCalculatorCsv,
  calcRowsToInvoiceLines,
  calculateBatchTotals,
  calculateInvoiceTotals,
  calculateRowMetrics,
  validateBackupPayload,
} from "./woodMath";
import type { CalcRow } from "../types/wood";

test("Hoppus round-log formula computes exact CFT and CBM", () => {
  const row: CalcRow = {
    id: "log-1",
    mode: "log",
    label: "Burma Teak Log",
    species: "Teak",
    thickness: 0,
    width: 0,
    girth: 48,
    length: 10,
    qty: 1,
    rate: 2200,
  };
  const m = calculateRowMetrics(row, "imperial");
  assert.equal(m.cft, 10);
  assert.equal(m.cbm, 0.2832);
  assert.equal(m.amount, 22000);
});

test("Sawn timber formula computes exact CFT, Sq Ft, and amount", () => {
  const row: CalcRow = {
    id: "sawn-1",
    mode: "sawn",
    label: "Door Frame",
    species: "Burma Teak",
    thickness: 3,
    width: 4,
    length: 8,
    qty: 6,
    rate: 1800,
    girth: 0,
  };
  const m = calculateRowMetrics(row, "imperial");
  // (3 * 4 * 8 * 6) / 144 = 576 / 144 = 4.0 CFT
  assert.equal(m.cft, 4);
  // (4 / 12) * 8 * 6 = 16 Sq Ft
  assert.equal(m.sqFt, 16);
  assert.equal(m.amount, 7200);
});

test("Plywood sheet estimator computes Sq Ft and billable amount", () => {
  const row: CalcRow = {
    id: "sheet-1",
    mode: "sheet",
    label: "Marine Ply 18mm",
    species: "Gurjan Plywood",
    thickness: 0,
    width: 4,
    girth: 0,
    length: 8,
    sheetThicknessMm: 18,
    qty: 5,
    rate: 95,
  };
  const m = calculateRowMetrics(row, "imperial");
  assert.equal(m.sqFt, 160);
  assert.equal(m.amount, 15200);
  assert.ok(m.cft > 9 && m.cft < 10);
});

test("Batch totals aggregate mixed timber rows cleanly", () => {
  const rows: CalcRow[] = [
    {
      id: "r1",
      mode: "log",
      label: "Log A",
      species: "Sal",
      thickness: 0,
      width: 0,
      girth: 48,
      length: 10,
      qty: 1,
      rate: 1000,
    },
    {
      id: "r2",
      mode: "sawn",
      label: "Plank B",
      species: "Teak",
      thickness: 3,
      width: 4,
      length: 8,
      girth: 0,
      qty: 6,
      rate: 1800,
    },
  ];
  const totals = calculateBatchTotals(rows, "imperial");
  assert.equal(totals.pieces, 7);
  assert.equal(totals.totalCft, 14);
  assert.equal(totals.totalAmount, 17200);
});

test("Invoice totals handle discount and GST properly", () => {
  const result = calculateInvoiceTotals({
    lines: [
      { id: "1", description: "Teak CFT", unit: "CFT", quantity: 10, rate: 2000 },
      { id: "2", description: "Marine Ply", unit: "Sq Ft", quantity: 64, rate: 100 },
    ],
    discountPercent: 10,
    taxPercent: 18,
  });
  // Subtotal = 26400, 10% discount = 2640, taxable = 23760, 18% GST = 4276.8, grand = 28036.8
  assert.equal(result.subtotal, 26400);
  assert.equal(result.discountAmount, 2640);
  assert.equal(result.taxableAmount, 23760);
  assert.equal(result.taxAmount, 4276.8);
  assert.equal(result.grandTotal, 28036.8);
});

test("calcRowsToInvoiceLines produces formatted billing rows", () => {
  const rows: CalcRow[] = [
    {
      id: "r2",
      mode: "sawn",
      label: "Frame",
      species: "Teak",
      thickness: 3,
      width: 4,
      length: 8,
      girth: 0,
      qty: 6,
      rate: 1800,
    },
  ];
  const lines = calcRowsToInvoiceLines(rows, "imperial");
  assert.equal(lines.length, 1);
  assert.equal(lines[0].unit, "CFT");
  assert.equal(lines[0].quantity, 4);
  assert.match(lines[0].description, /Frame/);
});

test("CSV builder escapes commas and appends TOTAL row", () => {
  const csv = buildCalculatorCsv(
    [
      {
        id: "r1",
        mode: "sawn",
        label: "Beam, Grade A",
        species: "Teak",
        thickness: 3,
        width: 4,
        length: 8,
        girth: 0,
        qty: 6,
        rate: 1800,
      },
    ],
    "imperial"
  );
  assert.match(csv, /"Beam, Grade A"/);
  assert.match(csv, /\nTOTAL,/);
});

test("validateBackupPayload rejects malformed JSON and accepts valid store", () => {
  assert.equal(validateBackupPayload(null), null);
  assert.equal(validateBackupPayload({ foo: "bar" }), null);
  const valid = validateBackupPayload({
    version: 1,
    calcRows: [],
    inventory: [],
    invoices: [],
    profile: { businessName: "NK Wood", currency: "INR", defaultTaxPercent: 18, unitSystem: "imperial" },
  });
  assert.ok(valid);
  assert.equal(valid.profile.businessName, "NK Wood");
});
