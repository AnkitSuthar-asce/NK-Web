import type {
  CalcBatchTotals,
  CalcRow,
  CalcRowMetrics,
  CurrencyCode,
  InvoiceLine,
  InvoiceRecord,
  NkWoodStore,
  UnitSystem,
} from "../types/wood";

const CFT_PER_CBM = 35.3147;
const CM_PER_INCH = 2.54;
const M_PER_FT = 0.3048;

export function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/**
 * Computes CFT, CBM, SqFt, and monetary amount for a single measurement row.
 *
 * - Round Log (Hoppus / Quarter-Girth): ((G_in / 4)^2 * L_ft) / 144 * qty
 * - Sawn Timber / Plank: (T_in * W_in * L_ft * qty) / 144
 * - Plywood / Sheet: W_ft * L_ft * qty (sq ft); if sheetThicknessMm > 0, also converts volume.
 */
export function calculateRowMetrics(row: CalcRow, unitSystem: UnitSystem = "imperial"): CalcRowMetrics {
  const qty = safeNumber(row.qty);
  const rate = safeNumber(row.rate);

  if (qty <= 0) {
    return { cft: 0, cbm: 0, sqFt: 0, amount: 0 };
  }

  let cft = 0;
  let sqFt = 0;

  if (row.mode === "log") {
    const girthIn = unitSystem === "metric" ? safeNumber(row.girth) / CM_PER_INCH : safeNumber(row.girth);
    const lengthFt = unitSystem === "metric" ? safeNumber(row.length) / M_PER_FT : safeNumber(row.length);
    const quarterGirth = girthIn / 4;
    cft = ((quarterGirth * quarterGirth) * lengthFt * qty) / 144;
    sqFt = 0;
  } else if (row.mode === "sawn") {
    const thicknessIn =
      unitSystem === "metric" ? safeNumber(row.thickness) / CM_PER_INCH : safeNumber(row.thickness);
    const widthIn = unitSystem === "metric" ? safeNumber(row.width) / CM_PER_INCH : safeNumber(row.width);
    const lengthFt = unitSystem === "metric" ? safeNumber(row.length) / M_PER_FT : safeNumber(row.length);
    cft = (thicknessIn * widthIn * lengthFt * qty) / 144;
    sqFt = (widthIn / 12) * lengthFt * qty;
  } else {
    const widthFt = unitSystem === "metric" ? safeNumber(row.width) / M_PER_FT : safeNumber(row.width);
    const lengthFt = unitSystem === "metric" ? safeNumber(row.length) / M_PER_FT : safeNumber(row.length);
    sqFt = widthFt * lengthFt * qty;
    const thicknessIn = safeNumber(row.sheetThicknessMm, 18) / 25.4;
    cft = sqFt * (thicknessIn / 12);
  }

  const cbm = cft / CFT_PER_CBM;
  const billableQty = row.mode === "sheet" ? sqFt : unitSystem === "metric" ? cbm : cft;
  const amount = billableQty * rate;

  return {
    cft: roundTo(cft, 3),
    cbm: roundTo(cbm, 4),
    sqFt: roundTo(sqFt, 2),
    amount: roundTo(amount, 2),
  };
}

export function calculateBatchTotals(rows: CalcRow[], unitSystem: UnitSystem = "imperial"): CalcBatchTotals {
  let pieces = 0;
  let totalCft = 0;
  let totalCbm = 0;
  let totalSqFt = 0;
  let totalAmount = 0;

  for (const row of rows) {
    const m = calculateRowMetrics(row, unitSystem);
    pieces += safeNumber(row.qty);
    totalCft += m.cft;
    totalCbm += m.cbm;
    totalSqFt += m.sqFt;
    totalAmount += m.amount;
  }

  return {
    pieces: roundTo(pieces, 2),
    totalCft: roundTo(totalCft, 3),
    totalCbm: roundTo(totalCbm, 4),
    totalSqFt: roundTo(totalSqFt, 2),
    totalAmount: roundTo(totalAmount, 2),
  };
}

export function calcRowsToInvoiceLines(rows: CalcRow[], unitSystem: UnitSystem = "imperial"): InvoiceLine[] {
  return rows
    .filter((r) => r.qty > 0 && r.length > 0)
    .map((r) => {
      const m = calculateRowMetrics(r, unitSystem);
      const tUnit = unitSystem === "metric" ? "cm" : '"';
      const lUnit = unitSystem === "metric" ? "m" : "'";
      let spec = "";
      if (r.mode === "log") {
        spec = `G ${r.girth}${tUnit} × L ${r.length}${lUnit} (${r.qty} pcs)`;
      } else if (r.mode === "sawn") {
        spec = `${r.thickness}${tUnit} × ${r.width}${tUnit} × ${r.length}${lUnit} (${r.qty} pcs)`;
      } else {
        spec = `${r.width}${lUnit} × ${r.length}${lUnit} ${r.sheetThicknessMm ? `${r.sheetThicknessMm}mm` : ""} (${r.qty} sheets)`;
      }
      const quantity = r.mode === "sheet" ? m.sqFt : unitSystem === "metric" ? m.cbm : m.cft;
      const unit: InvoiceLine["unit"] = r.mode === "sheet" ? "Sq Ft" : unitSystem === "metric" ? "CBM" : "CFT";

      return {
        id: `inv-line-${r.id}-${Date.now()}`,
        description: `${r.label || r.species} — ${spec}`,
        unit,
        quantity,
        rate: r.rate,
      };
    });
}

export function calculateInvoiceTotals(invoice: Pick<InvoiceRecord, "lines" | "discountPercent" | "taxPercent">) {
  const subtotal = invoice.lines.reduce(
    (sum, line) => sum + safeNumber(line.quantity) * safeNumber(line.rate),
    0
  );
  const discountRate = Math.min(100, Math.max(0, safeNumber(invoice.discountPercent)));
  const discountAmount = subtotal * (discountRate / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = Math.min(100, Math.max(0, safeNumber(invoice.taxPercent)));
  const taxAmount = taxableAmount * (taxRate / 100);
  const grandTotal = taxableAmount + taxAmount;

  return {
    subtotal: roundTo(subtotal, 2),
    discountAmount: roundTo(discountAmount, 2),
    taxableAmount: roundTo(taxableAmount, 2),
    taxAmount: roundTo(taxAmount, 2),
    grandTotal: roundTo(grandTotal, 2),
  };
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatCurrency(amount: number, currency: CurrencyCode = "INR"): string {
  const locale = currency === "INR" ? "en-IN" : currency === "EUR" ? "de-DE" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function buildCalculatorCsv(rows: CalcRow[], unitSystem: UnitSystem = "imperial"): string {
  const headers = [
    "Mode",
    "Label",
    "Species",
    unitSystem === "metric" ? "Thickness/Girth (cm)" : "Thickness/Girth (in)",
    unitSystem === "metric" ? "Width (cm/m)" : "Width (in/ft)",
    unitSystem === "metric" ? "Length (m)" : "Length (ft)",
    "Qty",
    "CFT",
    "CBM",
    "Sq Ft",
    "Rate",
    "Amount",
  ];
  const escape = (val: string | number) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.join(",")];
  for (const row of rows) {
    const m = calculateRowMetrics(row, unitSystem);
    lines.push(
      [
        row.mode === "log" ? "Round Log" : row.mode === "sawn" ? "Sawn Timber" : "Sheet",
        row.label,
        row.species,
        row.mode === "log" ? row.girth : row.mode === "sawn" ? row.thickness : row.sheetThicknessMm ?? 18,
        row.mode === "log" ? "-" : row.width,
        row.length,
        row.qty,
        m.cft.toFixed(3),
        m.cbm.toFixed(4),
        m.sqFt.toFixed(2),
        row.rate.toFixed(2),
        m.amount.toFixed(2),
      ]
        .map(escape)
        .join(",")
    );
  }
  const totals = calculateBatchTotals(rows, unitSystem);
  lines.push(
    [
      "TOTAL",
      "",
      "",
      "",
      "",
      "",
      totals.pieces,
      totals.totalCft.toFixed(3),
      totals.totalCbm.toFixed(4),
      totals.totalSqFt.toFixed(2),
      "",
      totals.totalAmount.toFixed(2),
    ]
      .map(escape)
      .join(",")
  );
  return lines.join("\n");
}

export function validateBackupPayload(raw: unknown): NkWoodStore | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<NkWoodStore>;
  if (
    !Array.isArray(candidate.calcRows) ||
    !Array.isArray(candidate.inventory) ||
    !Array.isArray(candidate.invoices) ||
    !candidate.profile ||
    typeof candidate.profile !== "object"
  ) {
    return null;
  }
  return {
    version: typeof candidate.version === "number" ? candidate.version : 1,
    calcRows: candidate.calcRows,
    inventory: candidate.inventory,
    invoices: candidate.invoices,
    visionHistory: Array.isArray(candidate.visionHistory) ? candidate.visionHistory : [],
    profile: {
      businessName: String(candidate.profile.businessName || "NK Wood"),
      ownerName: String(candidate.profile.ownerName || ""),
      address: String(candidate.profile.address || ""),
      phone: String(candidate.profile.phone || ""),
      taxId: String(candidate.profile.taxId || ""),
      currency:
        candidate.profile.currency === "USD" || candidate.profile.currency === "EUR"
          ? candidate.profile.currency
          : "INR",
      defaultTaxPercent: safeNumber(candidate.profile.defaultTaxPercent, 18),
      unitSystem: candidate.profile.unitSystem === "metric" ? "metric" : "imperial",
    },
  };
}
