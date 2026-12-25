import { useEffect, useState } from "react";
import { Plus, Printer, Trash2 } from "lucide-react";
import type { InvoiceLine, InvoiceRecord, ShopProfile } from "../types/wood";
import { calculateInvoiceTotals, formatCurrency } from "../utils/woodMath";

interface BillingViewProps {
  invoices: InvoiceRecord[];
  activeInvoiceId: string | null;
  profile: ShopProfile;
  onSelectInvoice: (id: string) => void;
  onChangeInvoices: (next: InvoiceRecord[]) => void;
}

export function BillingView({
  invoices,
  activeInvoiceId,
  profile,
  onSelectInvoice,
  onChangeInvoices,
}: BillingViewProps) {
  const [printMode, setPrintMode] = useState(false);

  const selected =
    invoices.find((inv) => inv.id === activeInvoiceId) ?? invoices[0] ?? null;

  useEffect(() => {
    if (!activeInvoiceId && invoices[0]) {
      onSelectInvoice(invoices[0].id);
    }
  }, [activeInvoiceId, invoices, onSelectInvoice]);

  const updateSelected = (patch: Partial<InvoiceRecord>) => {
    if (!selected) return;
    onChangeInvoices(
      invoices.map((inv) => (inv.id === selected.id ? { ...inv, ...patch } : inv))
    );
  };

  const createBlankInvoice = () => {
    const nextNum = invoices.length + 41;
    const created: InvoiceRecord = {
      id: `bill-${Date.now()}`,
      number: `NK-2026-${String(nextNum).padStart(3, "0")}`,
      kind: "Tax Invoice",
      status: "Draft",
      customerName: "Walk-in Customer",
      customerPhone: "",
      customerAddress: "",
      date: new Date().toISOString().slice(0, 10),
      discountPercent: 0,
      taxPercent: profile.defaultTaxPercent,
      notes: "",
      lines: [
        {
          id: `line-${Date.now()}`,
          description: "Timber Item",
          unit: "CFT",
          quantity: 1,
          rate: 1800,
        },
      ],
    };
    onChangeInvoices([created, ...invoices]);
    onSelectInvoice(created.id);
    setPrintMode(false);
  };

  const deleteInvoice = (id: string) => {
    const next = invoices.filter((inv) => inv.id !== id);
    onChangeInvoices(next);
    if (selected?.id === id) {
      onSelectInvoice(next[0]?.id ?? "");
    }
  };

  const addLine = () => {
    if (!selected) return;
    const line: InvoiceLine = {
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      description: "Timber Size",
      unit: "CFT",
      quantity: 1,
      rate: 1500,
    };
    updateSelected({ lines: [...selected.lines, line] });
  };

  const updateLine = <K extends keyof InvoiceLine>(
    lineId: string,
    field: K,
    value: InvoiceLine[K]
  ) => {
    if (!selected) return;
    updateSelected({
      lines: selected.lines.map((l) => (l.id === lineId ? { ...l, [field]: value } : l)),
    });
  };

  const removeLine = (lineId: string) => {
    if (!selected) return;
    updateSelected({ lines: selected.lines.filter((l) => l.id !== lineId) });
  };

  const totals = selected ? calculateInvoiceTotals(selected) : null;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={createBlankInvoice}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Bill / Estimate
          </button>
          {selected && (
            <button
              type="button"
              onClick={() => setPrintMode((p) => !p)}
              className="px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E6E4DD] hover:bg-[#F1F0EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {printMode ? "Back to Editor" : "Preview Printable Bill"}
            </button>
          )}
        </div>

        {selected && (
          <button
            type="button"
            onClick={() => {
              setPrintMode(true);
              setTimeout(() => window.print(), 80);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E6E4DD] hover:bg-[#F1F0EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Invoice List Sidebar */}
        <aside className="no-print lg:col-span-4 border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E6E4DD]">
            <h2 className="text-sm font-semibold text-[#1C1917]">Saved Bills ({invoices.length})</h2>
          </div>
          {invoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#78716C]">
              No bills created yet. Create one or send rows from the Calculator.
            </div>
          ) : (
            <ul className="divide-y divide-[#E6E4DD]">
              {invoices.map((inv) => {
                const invTotals = calculateInvoiceTotals(inv);
                const isSelected = inv.id === selected?.id;
                return (
                  <li
                    key={inv.id}
                    className={`flex items-center justify-between gap-2 px-5 py-3.5 transition-colors ${
                      isSelected ? "bg-[#F5EDE6]/70" : "hover:bg-[#FAFAF8]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectInvoice(inv.id)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium text-[#1C1917]">
                          {inv.number}
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1917]">
                          {formatCurrency(invTotals.grandTotal, profile.currency)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#1C1917] truncate mt-0.5">
                        {inv.customerName}
                      </p>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        {inv.kind} · {inv.status} · {inv.date}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteInvoice(inv.id)}
                      aria-label={`Delete bill '${inv.number}'`}
                      className="p-1.5 text-[#78716C] hover:text-[#B91C1C] rounded-md shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Active Invoice Editor or Print Preview */}
        <section className="lg:col-span-8 print-only-area border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
          {!selected || !totals ? (
            <div className="p-12 text-center text-sm text-[#57534E]">
              Select a bill on the left or create a new bill to begin.
            </div>
          ) : printMode ? (
            <div className="p-8 sm:p-10 space-y-8">
              <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#1C1917] pb-6">
                <div>
                  <h2 className="text-2xl font-bold text-[#1C1917]">{profile.businessName}</h2>
                  {profile.ownerName && (
                    <p className="text-xs text-[#57534E] mt-1">Prop: {profile.ownerName}</p>
                  )}
                  <p className="text-xs text-[#57534E] mt-0.5">{profile.address}</p>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    {profile.phone}
                    {profile.taxId ? ` · GSTIN: ${profile.taxId}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-[#78716C]">{selected.kind}</p>
                  <p className="text-xl font-mono font-semibold text-[#1C1917] mt-0.5">
                    {selected.number}
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">Date: {selected.date}</p>
                  <p className="text-xs text-[#57534E]">Status: {selected.status}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#78716C]">Billed To</p>
                <p className="text-base font-semibold text-[#1C1917] mt-1">{selected.customerName}</p>
                {selected.customerPhone && (
                  <p className="text-xs text-[#57534E] mt-0.5">{selected.customerPhone}</p>
                )}
                {selected.customerAddress && (
                  <p className="text-xs text-[#57534E] mt-0.5">{selected.customerAddress}</p>
                )}
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-y border-[#1C1917] text-xs font-semibold text-[#1C1917]">
                    <th className="py-2.5 pr-4">Description</th>
                    <th className="py-2.5 px-2 text-right">Qty</th>
                    <th className="py-2.5 px-2">Unit</th>
                    <th className="py-2.5 px-2 text-right">Rate</th>
                    <th className="py-2.5 pl-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD] text-sm">
                  {selected.lines.map((line) => (
                    <tr key={line.id}>
                      <td className="py-3 pr-4 text-[#1C1917]">{line.description}</td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">{line.quantity}</td>
                      <td className="py-3 px-2 text-xs text-[#57534E]">{line.unit}</td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {formatCurrency(line.rate, profile.currency)}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono tabular-nums font-medium">
                        {formatCurrency(line.quantity * line.rate, profile.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex flex-col sm:flex-row justify-between gap-6 pt-4 border-t border-[#E6E4DD]">
                <div className="text-xs text-[#57534E] max-w-sm">
                  {selected.notes && (
                    <>
                      <p className="font-semibold text-[#1C1917] mb-1">Terms / Notes</p>
                      <p className="leading-relaxed">{selected.notes}</p>
                    </>
                  )}
                </div>
                <div className="w-full sm:w-64 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#57534E]">Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(totals.subtotal, profile.currency)}
                    </span>
                  </div>
                  {selected.discountPercent > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#57534E]">Discount ({selected.discountPercent}%)</span>
                      <span className="font-mono tabular-nums">
                        −{formatCurrency(totals.discountAmount, profile.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#57534E]">Tax / GST ({selected.taxPercent}%)</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(totals.taxAmount, profile.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#1C1917] font-semibold text-base">
                    <span>Grand Total</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(totals.grandTotal, profile.currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-6">
              {/* Header Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label htmlFor="bill-no" className="text-xs font-medium text-[#57534E]">
                    Bill Number
                  </label>
                  <input
                    id="bill-no"
                    type="text"
                    value={selected.number}
                    onChange={(e) => updateSelected({ number: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bill-kind" className="text-xs font-medium text-[#57534E]">
                    Document Type
                  </label>
                  <select
                    id="bill-kind"
                    value={selected.kind}
                    onChange={(e) =>
                      updateSelected({ kind: e.target.value as InvoiceRecord["kind"] })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  >
                    <option value="Tax Invoice">Tax Invoice</option>
                    <option value="Estimate">Estimate</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="bill-status" className="text-xs font-medium text-[#57534E]">
                    Status
                  </label>
                  <select
                    id="bill-status"
                    value={selected.status}
                    onChange={(e) =>
                      updateSelected({ status: e.target.value as InvoiceRecord["status"] })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="bill-date" className="text-xs font-medium text-[#57534E]">
                    Date
                  </label>
                  <input
                    id="bill-date"
                    type="date"
                    value={selected.date}
                    onChange={(e) => updateSelected({ date: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  />
                </div>
              </div>

              {/* Customer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#E6E4DD] pt-4">
                <div className="space-y-1">
                  <label htmlFor="bill-cust" className="text-xs font-medium text-[#57534E]">
                    Customer / Contractor
                  </label>
                  <input
                    id="bill-cust"
                    type="text"
                    value={selected.customerName}
                    onChange={(e) => updateSelected({ customerName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bill-phone" className="text-xs font-medium text-[#57534E]">
                    Phone
                  </label>
                  <input
                    id="bill-phone"
                    type="text"
                    value={selected.customerPhone}
                    onChange={(e) => updateSelected({ customerPhone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bill-addr" className="text-xs font-medium text-[#57534E]">
                    Address
                  </label>
                  <input
                    id="bill-addr"
                    type="text"
                    value={selected.customerAddress}
                    onChange={(e) => updateSelected({ customerAddress: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="border-t border-[#E6E4DD] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#57534E]">Bill Line Items</h3>
                  <button
                    type="button"
                    onClick={addLine}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#8A4F1E] hover:text-[#6F3F17] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Line
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="border-b border-[#E6E4DD] text-xs font-medium text-[#78716C]">
                        <th className="py-2 pr-2">Description</th>
                        <th className="py-2 px-2 w-[82px]">Unit</th>
                        <th className="py-2 px-2 w-[86px] text-right">Qty</th>
                        <th className="py-2 px-2 w-[100px] text-right">Rate</th>
                        <th className="py-2 px-2 w-[100px] text-right">Amount</th>
                        <th className="py-2 pl-2 w-[36px]"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E4DD]">
                      {selected.lines.map((line) => (
                        <tr key={line.id}>
                          <td className="py-2 pr-2">
                            <input
                              type="text"
                              aria-label="Line item description"
                              value={line.description}
                              onChange={(e) => updateLine(line.id, "description", e.target.value)}
                              className="w-full px-2 py-1.5 text-xs border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              aria-label="Line item unit"
                              value={line.unit}
                              onChange={(e) =>
                                updateLine(line.id, "unit", e.target.value as InvoiceLine["unit"])
                              }
                              className="w-full px-2 py-1.5 text-xs bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                            >
                              <option value="CFT">CFT</option>
                              <option value="CBM">CBM</option>
                              <option value="Sq Ft">Sq Ft</option>
                              <option value="Sheets">Sheets</option>
                              <option value="Pcs">Pcs</option>
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              aria-label="Line item quantity"
                              value={line.quantity}
                              onChange={(e) =>
                                updateLine(line.id, "quantity", Number(e.target.value) || 0)
                              }
                              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              aria-label="Line item rate"
                              value={line.rate}
                              onChange={(e) =>
                                updateLine(line.id, "rate", Number(e.target.value) || 0)
                              }
                              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                            />
                          </td>
                          <td className="py-2 px-2 text-right font-mono text-xs tabular-nums text-[#1C1917] whitespace-nowrap">
                            {formatCurrency(line.quantity * line.rate, profile.currency)}
                          </td>
                          <td className="py-2 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeLine(line.id)}
                              aria-label="Remove line item"
                              className="p-1 text-[#78716C] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#E6E4DD] pt-4">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="bill-disc" className="text-xs font-medium text-[#57534E]">
                        Discount (%)
                      </label>
                      <input
                        id="bill-disc"
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={selected.discountPercent}
                        onChange={(e) =>
                          updateSelected({ discountPercent: Number(e.target.value) || 0 })
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono tabular-nums border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="bill-tax" className="text-xs font-medium text-[#57534E]">
                        GST / Tax (%)
                      </label>
                      <input
                        id="bill-tax"
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={selected.taxPercent}
                        onChange={(e) =>
                          updateSelected({ taxPercent: Number(e.target.value) || 0 })
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono tabular-nums border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="bill-notes" className="text-xs font-medium text-[#57534E]">
                      Delivery &amp; Payment Notes
                    </label>
                    <textarea
                      id="bill-notes"
                      rows={2}
                      value={selected.notes}
                      onChange={(e) => updateSelected({ notes: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                    />
                  </div>
                </div>

                <div className="bg-[#FAFAF8] border border-[#E6E4DD] rounded-lg p-4 space-y-2 text-sm self-start">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">Subtotal</span>
                    <span className="font-mono tabular-nums text-[#1C1917]">
                      {formatCurrency(totals.subtotal, profile.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">Discount</span>
                    <span className="font-mono tabular-nums text-[#1C1917]">
                      −{formatCurrency(totals.discountAmount, profile.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#57534E]">GST / Tax ({selected.taxPercent}%)</span>
                    <span className="font-mono tabular-nums text-[#1C1917]">
                      {formatCurrency(totals.taxAmount, profile.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E6E4DD] font-semibold">
                    <span className="text-[#1C1917]">Grand Total</span>
                    <span className="font-mono tabular-nums text-[#8A4F1E]">
                      {formatCurrency(totals.grandTotal, profile.currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
