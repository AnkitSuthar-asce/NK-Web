export type NavSection = "overview" | "calculator" | "vision" | "inventory" | "billing" | "settings";

export type CalcMode = "sawn" | "log" | "sheet";

export type CurrencyCode = "INR" | "USD" | "EUR";

export type UnitSystem = "imperial" | "metric";

export type VisionMode = "identify" | "count" | "ocr";

export interface CalcRow {
  id: string;
  mode: CalcMode;
  label: string;
  species: string;
  /** Sawn thickness in inches (or cm when metric mode) */
  thickness: number;
  /** Sawn width in inches, or Sheet width in feet (or cm/m) */
  width: number;
  /** Round log girth in inches (or cm) */
  girth: number;
  /** Length in feet (or meters) */
  length: number;
  /** Sheet thickness in mm (for display) */
  sheetThicknessMm?: number;
  qty: number;
  rate: number;
}

export interface CalcRowMetrics {
  cft: number;
  cbm: number;
  sqFt: number;
  amount: number;
}

export interface CalcBatchTotals {
  pieces: number;
  totalCft: number;
  totalCbm: number;
  totalSqFt: number;
  totalAmount: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: "Round Logs" | "Sawn Timber" | "Plywood & Sheets" | "Doors & Frames" | "Finish & Hardware";
  species: string;
  dimensions: string;
  quantity: number;
  unit: "CFT" | "CBM" | "Sheets" | "Pcs";
  rate: number;
  reorderLevel: number;
  bay: string;
  updatedAt: string;
}

export interface InvoiceLine {
  id: string;
  description: string;
  unit: "CFT" | "CBM" | "Sq Ft" | "Sheets" | "Pcs";
  quantity: number;
  rate: number;
}

export interface InvoiceRecord {
  id: string;
  number: string;
  kind: "Tax Invoice" | "Estimate";
  status: "Draft" | "Sent" | "Paid";
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  date: string;
  discountPercent: number;
  taxPercent: number;
  notes: string;
  lines: InvoiceLine[];
}

export interface VisionExtractedItem {
  label: string;
  kind: CalcMode;
  thicknessIn?: number;
  widthIn?: number;
  girthIn?: number;
  lengthFt?: number;
  qty: number;
  rate?: number;
}

export interface VisionResult {
  id: string;
  mode: VisionMode;
  imagePreview?: string;
  summary: string;
  species: string;
  grade: string;
  confidence: "High" | "Medium" | "Low";
  estimatedCount: number;
  unitLabel: string;
  rowBreakdown: string[];
  defects: string[];
  surfaceCondition: string;
  recommendedUses: string[];
  suggestedRateNote: string;
  extractedItems: VisionExtractedItem[];
  analyzedAt: string;
}

export interface ShopProfile {
  businessName: string;
  ownerName: string;
  address: string;
  phone: string;
  taxId: string;
  currency: CurrencyCode;
  defaultTaxPercent: number;
  unitSystem: UnitSystem;
}

export interface NkWoodStore {
  version: number;
  calcRows: CalcRow[];
  inventory: InventoryItem[];
  invoices: InvoiceRecord[];
  visionHistory: VisionResult[];
  profile: ShopProfile;
}
