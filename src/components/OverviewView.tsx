import { ArrowRight, Calculator, Camera, FileText, Package } from "lucide-react";
import { MEDIA_ASSETS } from "../data/seedData";
import type {
  CalcRow,
  InventoryItem,
  InvoiceRecord,
  NavSection,
  ShopProfile,
  VisionResult,
} from "../types/wood";
import { calculateBatchTotals, calculateInvoiceTotals, formatCurrency } from "../utils/woodMath";

interface OverviewViewProps {
  profile: ShopProfile;
  calcRows: CalcRow[];
  inventory: InventoryItem[];
  invoices: InvoiceRecord[];
  visionHistory: VisionResult[];
  onNavigate: (section: NavSection) => void;
}

export function OverviewView({
  profile,
  calcRows,
  inventory,
  invoices,
  visionHistory,
  onNavigate,
}: OverviewViewProps) {
  const batchTotals = calculateBatchTotals(calcRows, profile.unitSystem);
  const lowStockItems = inventory.filter((item) => item.quantity <= item.reorderLevel);
  const inventoryValue = inventory.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const paidRevenue = invoices
    .filter((inv) => inv.status === "Paid")
    .reduce((sum, inv) => sum + calculateInvoiceTotals(inv).grandTotal, 0);
  const pendingCount = invoices.filter((inv) => inv.status !== "Paid").length;

  return (
    <div className="space-y-6">
      {/* Split Hero Banner — stretches evenly */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#E6E4DD] bg-white rounded-xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#78716C] tracking-wide">
              {profile.businessName} · Timber Yard Workbench
            </p>
            <h1 className="text-2xl sm:text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#1C1917]">
              Measure wood, inspect grain with AI vision, and print bills on any PC.
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#57534E] max-w-xl">
              Calculate Hoppus round-log and sawn-timber CFT/CBM volumes, scan timber stacks or
              handwritten slips with your camera, track stock racks, and export GST-ready invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("calculator")}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A4F1E]"
            >
              <Calculator className="w-4 h-4" />
              Open Calculator
            </button>
            <button
              type="button"
              onClick={() => onNavigate("vision")}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F1F0EC] hover:bg-[#E6E4DD] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A4F1E]"
            >
              <Camera className="w-4 h-4" />
              Launch AI Vision
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] bg-[#E6E4DD]">
          <img
            src={MEDIA_ASSETS.workbenchHero}
            alt="Dressed hardwood planks, brass caliper, folding ruler, and wooden mallet on the NK Wood workshop bench"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Full-width 4-column summary strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E6E4DD] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E6E4DD]">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#78716C]">Active Calculator Batch</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {profile.unitSystem === "metric"
              ? `${batchTotals.totalCbm.toFixed(3)} CBM`
              : `${batchTotals.totalCft.toFixed(2)} CFT`}
          </p>
          <p className="mt-1 text-xs text-[#57534E] tabular-nums">
            {batchTotals.pieces} pcs · {formatCurrency(batchTotals.totalAmount, profile.currency)}
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E6E4DD] lg:border-l-0">
          <p className="text-xs text-[#78716C]">Stock Valuation</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {formatCurrency(inventoryValue, profile.currency)}
          </p>
          <p className="mt-1 text-xs text-[#57534E] tabular-nums">
            {inventory.length} items · {lowStockItems.length} low stock
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#78716C]">Paid Invoices</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {formatCurrency(paidRevenue, profile.currency)}
          </p>
          <p className="mt-1 text-xs text-[#57534E] tabular-nums">
            {invoices.length} bills · {pendingCount} open
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#E6E4DD] lg:border-l-0">
          <p className="text-xs text-[#78716C]">AI Vision Scans</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {visionHistory.length}
          </p>
          <p className="mt-1 text-xs text-[#57534E]">
            Species · Log count · Slip OCR
          </p>
        </div>
      </section>

      {/* Secondary Two-Column Operational View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Bills */}
        <section className="lg:col-span-7 border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E4DD]">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Recent Invoices &amp; Estimates</h2>
              <p className="text-xs text-[#78716C] mt-0.5">Latest customer bills saved on this PC</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("billing")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8A4F1E] hover:text-[#6F3F17] whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {invoices.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="w-6 h-6 text-[#A8A29E] mx-auto mb-2" />
              <p className="text-sm text-[#57534E]">No invoices recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E4DD] text-xs font-medium text-[#78716C]">
                    <th className="py-3 px-6">Bill</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD] text-sm">
                  {invoices.slice(0, 5).map((inv) => {
                    const totals = calculateInvoiceTotals(inv);
                    return (
                      <tr key={inv.id} className="hover:bg-[#FAFAF8] transition-colors">
                        <td className="py-3 px-6 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                          {inv.number}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#1C1917]">{inv.customerName}</div>
                          <div className="text-xs text-[#78716C]">
                            {inv.kind} · {inv.date}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                          <span
                            className={
                              inv.status === "Paid"
                                ? "text-[#166534]"
                                : inv.status === "Sent"
                                  ? "text-[#B45309]"
                                  : "text-[#57534E]"
                            }
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right font-mono tabular-nums text-[#1C1917] whitespace-nowrap">
                          {formatCurrency(totals.grandTotal, profile.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock & Vision Quick Launch */}
        <div className="lg:col-span-5 space-y-6">
          <section className="border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E4DD]">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917]">Low Stock Watch</h2>
                <p className="text-xs text-[#78716C] mt-0.5">Items at or below reorder threshold</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("inventory")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8A4F1E] hover:text-[#6F3F17] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="p-6 flex items-center gap-3 text-sm text-[#57534E]">
                <Package className="w-5 h-5 text-[#166534] shrink-0" />
                <span>All timber racks are above reorder thresholds.</span>
              </div>
            ) : (
              <ul className="divide-y divide-[#E6E4DD]">
                {lowStockItems.slice(0, 4).map((item) => (
                  <li key={item.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917] truncate">{item.name}</p>
                      <p className="text-xs text-[#78716C]">
                        {item.bay} · Reorder at {item.reorderLevel} {item.unit}
                      </p>
                    </div>
                    <span className="text-sm font-mono tabular-nums font-medium text-[#B45309] whitespace-nowrap shrink-0">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Compact Vision Showcase */}
          <section className="border border-[#E6E4DD] bg-white rounded-xl overflow-hidden grid grid-cols-5 items-stretch">
            <div className="col-span-2 bg-[#E6E4DD] min-h-[120px]">
              <img
                src={MEDIA_ASSETS.logStack}
                alt="Stacked round timber logs ready for AI log counting"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-3 p-4 flex flex-col justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#1C1917]">AI Yard Vision</h3>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                  Count stacked round logs, identify timber species, or scan handwritten tally slips into CFT rows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("vision")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8A4F1E] hover:text-[#6F3F17] w-fit cursor-pointer"
              >
                Open Vision Studio
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
