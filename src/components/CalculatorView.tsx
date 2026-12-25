import { Copy, Download, FilePlus2, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { CalcMode, CalcRow, ShopProfile, UnitSystem } from "../types/wood";
import {
  buildCalculatorCsv,
  calculateBatchTotals,
  calculateRowMetrics,
  formatCurrency,
} from "../utils/woodMath";

interface CalculatorViewProps {
  rows: CalcRow[];
  profile: ShopProfile;
  onChangeRows: (next: CalcRow[]) => void;
  onChangeUnitSystem: (unit: UnitSystem) => void;
  onSendToInvoice: (rows: CalcRow[]) => void;
  onLoadSample: () => void;
}

const MODE_LABELS: { id: CalcMode; label: string }[] = [
  { id: "sawn", label: "Sawn Timber" },
  { id: "log", label: "Round Log (Hoppus)" },
  { id: "sheet", label: "Plywood / Sheet" },
];

export function CalculatorView({
  rows,
  profile,
  onChangeRows,
  onChangeUnitSystem,
  onSendToInvoice,
  onLoadSample,
}: CalculatorViewProps) {
  const unit = profile.unitSystem;
  const totals = calculateBatchTotals(rows, unit);

  const addRow = (mode: CalcMode) => {
    const newRow: CalcRow =
      mode === "log"
        ? {
            id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            mode: "log",
            label: "Round Log",
            species: "Teak",
            thickness: 0,
            width: 0,
            girth: unit === "metric" ? 120 : 48,
            length: unit === "metric" ? 3 : 10,
            qty: 1,
            rate: 1200,
          }
        : mode === "sheet"
          ? {
              id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              mode: "sheet",
              label: "Marine Plywood",
              species: "Gurjan 18mm",
              thickness: 0,
              width: unit === "metric" ? 1.22 : 4,
              girth: 0,
              length: unit === "metric" ? 2.44 : 8,
              sheetThicknessMm: 18,
              qty: 1,
              rate: 95,
            }
          : {
              id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              mode: "sawn",
              label: "Timber Size",
              species: "Burma Teak",
              thickness: unit === "metric" ? 7.5 : 3,
              width: unit === "metric" ? 10 : 4,
              girth: 0,
              length: unit === "metric" ? 2.4 : 8,
              qty: 1,
              rate: 1800,
            };
    onChangeRows([...rows, newRow]);
  };

  const updateRow = <K extends keyof CalcRow>(id: string, field: K, value: CalcRow[K]) => {
    onChangeRows(rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const duplicateRow = (row: CalcRow) => {
    const copy: CalcRow = {
      ...row,
      id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const idx = rows.findIndex((r) => r.id === row.id);
    const next = [...rows];
    next.splice(idx + 1, 0, copy);
    onChangeRows(next);
  };

  const deleteRow = (id: string) => {
    onChangeRows(rows.filter((r) => r.id !== id));
  };

  const handleDownloadCsv = () => {
    const csv = buildCalculatorCsv(rows, unit);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nk-wood-measurements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {MODE_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => addRow(item.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E6E4DD] hover:border-[#8A4F1E] hover:text-[#8A4F1E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Measurement unit system"
            className="inline-flex items-center p-1 bg-[#EAE8E1] rounded-lg"
          >
            <button
              type="button"
              onClick={() => onChangeUnitSystem("imperial")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unit === "imperial" ? "bg-white text-[#1C1917] shadow-xs" : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              ft / in (CFT)
            </button>
            <button
              type="button"
              onClick={() => onChangeUnitSystem("metric")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unit === "metric" ? "bg-white text-[#1C1917] shadow-xs" : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              m / cm (CBM)
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E6E4DD] hover:bg-[#F1F0EC] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={() => onSendToInvoice(rows)}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Send to Invoice
          </button>
        </div>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E6E4DD] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E6E4DD]">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#78716C]">Total Pieces</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {totals.pieces}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#E6E4DD] lg:border-l-0">
          <p className="text-xs text-[#78716C]">Total Volume (CFT)</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {totals.totalCft.toFixed(3)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#78716C]">Total Volume (CBM)</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#1C1917]">
            {totals.totalCbm.toFixed(4)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#E6E4DD] lg:border-l-0">
          <p className="text-xs text-[#78716C]">Batch Estimate</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#8A4F1E]">
            {formatCurrency(totals.totalAmount, profile.currency)}
          </p>
        </div>
      </div>

      {/* Calculation Table */}
      <section className="border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <p className="text-sm text-[#57534E]">
              Your measurement sheet is empty. Add a timber row above or load the sample yard batch.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1917] bg-[#F1F0EC] hover:bg-[#E6E4DD] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Load Sample Batch
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[940px]">
              <thead>
                <tr className="border-b border-[#E6E4DD] bg-[#FAFAF8] text-xs font-medium text-[#57534E]">
                  <th className="py-3 px-4 w-[132px]">Type</th>
                  <th className="py-3 px-3 min-w-[210px]">Label / Species</th>
                  <th className="py-3 px-2 w-[88px] text-right">
                    {unit === "metric" ? "T / G (cm)" : "T / G (in)"}
                  </th>
                  <th className="py-3 px-2 w-[88px] text-right">
                    {unit === "metric" ? "W (cm/m)" : "W (in/ft)"}
                  </th>
                  <th className="py-3 px-2 w-[82px] text-right">
                    {unit === "metric" ? "L (m)" : "L (ft)"}
                  </th>
                  <th className="py-3 px-2 w-[68px] text-right">Qty</th>
                  <th className="py-3 px-3 w-[98px] text-right">Rate</th>
                  <th className="py-3 px-3 w-[96px] text-right">CFT</th>
                  <th className="py-3 px-3 w-[112px] text-right">Amount</th>
                  <th className="py-3 px-3 w-[78px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DD] text-sm">
                {rows.map((row) => {
                  const metrics = calculateRowMetrics(row, unit);
                  return (
                    <tr key={row.id} className="hover:bg-[#FAFAF8] transition-colors">
                      <td className="py-2.5 px-4 align-middle">
                        <select
                          aria-label={`Calculation mode for ${row.label}`}
                          value={row.mode}
                          onChange={(e) => updateRow(row.id, "mode", e.target.value as CalcMode)}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#E6E4DD] rounded-md text-[#1C1917] focus:outline-none focus:border-[#8A4F1E]"
                        >
                          <option value="sawn">Sawn</option>
                          <option value="log">Round Log</option>
                          <option value="sheet">Sheet / Ply</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1">
                          <input
                            type="text"
                            aria-label={`Item label for row ${row.id}`}
                            value={row.label}
                            placeholder="Label"
                            onChange={(e) => updateRow(row.id, "label", e.target.value)}
                            className="w-full px-2 py-1 text-xs font-medium bg-white border border-[#E6E4DD] rounded-md text-[#1C1917] focus:outline-none focus:border-[#8A4F1E]"
                          />
                          <input
                            type="text"
                            aria-label={`Wood species for ${row.label}`}
                            value={row.species}
                            placeholder="Species"
                            onChange={(e) => updateRow(row.id, "species", e.target.value)}
                            className="w-full px-2 py-1 text-[11px] bg-[#FAFAF8] border border-[#E6E4DD] rounded-md text-[#57534E] focus:outline-none focus:border-[#8A4F1E]"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        {row.mode === "log" ? (
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            aria-label={`Girth for ${row.label}`}
                            value={row.girth}
                            onChange={(e) => updateRow(row.id, "girth", Number(e.target.value) || 0)}
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                          />
                        ) : row.mode === "sawn" ? (
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            aria-label={`Thickness for ${row.label}`}
                            value={row.thickness}
                            onChange={(e) =>
                              updateRow(row.id, "thickness", Number(e.target.value) || 0)
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                          />
                        ) : (
                          <input
                            type="number"
                            min="1"
                            step="1"
                            aria-label={`Sheet thickness mm for ${row.label}`}
                            value={row.sheetThicknessMm ?? 18}
                            onChange={(e) =>
                              updateRow(row.id, "sheetThicknessMm", Number(e.target.value) || 18)
                            }
                            title="Thickness in mm"
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-[#FAFAF8] border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        {row.mode === "log" ? (
                          <span className="block text-right text-xs text-[#A8A29E] pr-2">Girth</span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            aria-label={`Width for ${row.label}`}
                            value={row.width}
                            onChange={(e) => updateRow(row.id, "width", Number(e.target.value) || 0)}
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min="0"
                          step="0.25"
                          aria-label={`Length for ${row.label}`}
                          value={row.length}
                          onChange={(e) => updateRow(row.id, "length", Number(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`Quantity for ${row.label}`}
                          value={row.qty}
                          onChange={(e) => updateRow(row.id, "qty", Number(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          step="10"
                          aria-label={`Rate for ${row.label}`}
                          value={row.rate}
                          onChange={(e) => updateRow(row.id, "rate", Number(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-[#E6E4DD] rounded-md focus:outline-none focus:border-[#8A4F1E]"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-[#1C1917] whitespace-nowrap">
                        <div>{metrics.cft.toFixed(3)}</div>
                        <div className="text-[11px] text-[#78716C]">
                          {row.mode === "sheet" ? `${metrics.sqFt} sq ft` : `${metrics.cbm.toFixed(3)} m³`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-medium tabular-nums text-[#1C1917] whitespace-nowrap">
                        {formatCurrency(metrics.amount, profile.currency)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => duplicateRow(row)}
                            aria-label={`Duplicate '${row.label}'`}
                            className="p-1.5 text-[#78716C] hover:text-[#1C1917] hover:bg-[#EAE8E1] rounded-md transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRow(row.id)}
                            aria-label={`Delete '${row.label}'`}
                            className="p-1.5 text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/60 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-3.5 border-t border-[#E6E4DD] bg-[#FAFAF8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#57534E]">
          <span>
            Formulas: Sawn = (T″ × W″ × L′ × Qty) ÷ 144 · Round Log Hoppus = ((G″ ÷ 4)² × L′ × Qty) ÷ 144 · Sheet rate per Sq Ft
          </span>
          {rows.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeRows([])}
              className="text-[#B91C1C] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              Clear sheet
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
