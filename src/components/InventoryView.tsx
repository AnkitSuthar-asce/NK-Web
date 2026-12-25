import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Minus, Plus, Search, Trash2, X } from "lucide-react";
import type { InventoryItem, ShopProfile } from "../types/wood";
import { formatCurrency } from "../utils/woodMath";

interface InventoryViewProps {
  items: InventoryItem[];
  profile: ShopProfile;
  onChangeItems: (next: InventoryItem[]) => void;
}

const CATEGORIES: Array<"All" | InventoryItem["category"]> = [
  "All",
  "Sawn Timber",
  "Round Logs",
  "Plywood & Sheets",
  "Doors & Frames",
  "Finish & Hardware",
];

export function InventoryView({ items, profile, onChangeItems }: InventoryViewProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | InventoryItem["category"]>("All");
  const [showLowOnly, setShowLowOnly] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [species, setSpecies] = useState("Burma Teak");
  const [itemCategory, setItemCategory] = useState<InventoryItem["category"]>("Sawn Timber");
  const [dimensions, setDimensions] = useState('3" × 4" × 8 ft');
  const [quantity, setQuantity] = useState("10");
  const [unit, setUnit] = useState<InventoryItem["unit"]>("CFT");
  const [rate, setRate] = useState("1800");
  const [reorderLevel, setReorderLevel] = useState("15");
  const [bay, setBay] = useState("Rack A-1");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (showLowOnly && item.quantity > item.reorderLevel) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.species.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.bay.toLowerCase().includes(q)
      );
    });
  }, [items, search, category, showLowOnly]);

  const adjustQty = (id: string, delta: number) => {
    onChangeItems(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.max(0, Math.round((item.quantity + delta) * 100) / 100),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : item
      )
    );
  };

  const deleteItem = (id: string) => {
    onChangeItems(items.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Item name is required.");
      return;
    }
    const parsedQty = Number(quantity);
    const parsedRate = Number(rate);
    if (!Number.isFinite(parsedQty) || parsedQty < 0) {
      setFormError("Enter a valid non-negative quantity.");
      return;
    }
    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      setFormError("Enter a valid non-negative rate.");
      return;
    }

    const newItem: InventoryItem = {
      id: `inv-${Date.now()}`,
      sku: sku.trim() || `NK-${String(items.length + 1).padStart(2, "0")}`,
      name: trimmedName,
      category: itemCategory,
      species: species.trim() || "Mixed Hardwood",
      dimensions: dimensions.trim() || "Standard",
      quantity: parsedQty,
      unit,
      rate: parsedRate,
      reorderLevel: Math.max(0, Number(reorderLevel) || 0),
      bay: bay.trim() || "Main Yard",
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onChangeItems([newItem, ...items]);
    setName("");
    setSku("");
    setFormError("");
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search stock inventory"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search species, SKU, or rack..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as "All" | InventoryItem["category"])}
            className="px-3 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8A4F1E]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Categories" : c}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#57534E] cursor-pointer whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={showLowOnly}
              onChange={(e) => setShowLowOnly(e.target.checked)}
              className="rounded border-[#D6D3CB] accent-[#8A4F1E]"
            />
            Low stock only
          </label>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setFormError("");
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {formOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {formOpen ? "Close Form" : "Add Stock Item"}
        </button>
      </div>

      {/* Add Stock Inline Panel */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="border border-[#E6E4DD] bg-white rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1C1917]">New Timber Stock Entry</h2>
            {formError && <p className="text-xs text-[#B91C1C] font-medium">{formError}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="inv-name" className="text-xs font-medium text-[#57534E]">
                Item Name *
              </label>
              <input
                id="inv-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Teak Door Frame"
                className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-sku" className="text-xs font-medium text-[#57534E]">
                SKU / Lot Code
              </label>
              <input
                id="inv-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="NK-TK-10"
                className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-cat" className="text-xs font-medium text-[#57534E]">
                Category
              </label>
              <select
                id="inv-cat"
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value as InventoryItem["category"])}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-species" className="text-xs font-medium text-[#57534E]">
                Species
              </label>
              <input
                id="inv-species"
                type="text"
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-dim" className="text-xs font-medium text-[#57534E]">
                Standard Size
              </label>
              <input
                id="inv-dim"
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-qty" className="text-xs font-medium text-[#57534E]">
                Opening Stock
              </label>
              <div className="flex gap-2">
                <input
                  id="inv-qty"
                  type="number"
                  step="0.1"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                />
                <select
                  aria-label="Stock unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as InventoryItem["unit"])}
                  className="px-2 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                >
                  <option value="CFT">CFT</option>
                  <option value="CBM">CBM</option>
                  <option value="Sheets">Sheets</option>
                  <option value="Pcs">Pcs</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-rate" className="text-xs font-medium text-[#57534E]">
                Rate per Unit
              </label>
              <input
                id="inv-rate"
                type="number"
                step="10"
                min="0"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inv-bay" className="text-xs font-medium text-[#57534E]">
                Rack / Reorder At
              </label>
              <div className="flex gap-2">
                <input
                  id="inv-bay"
                  type="text"
                  value={bay}
                  onChange={(e) => setBay(e.target.value)}
                  placeholder="Rack A-1"
                  className="w-1/2 px-3 py-2 text-xs border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                />
                <input
                  type="number"
                  aria-label="Reorder threshold"
                  min="0"
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(e.target.value)}
                  className="w-1/2 px-3 py-2 text-xs font-mono tabular-nums border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg cursor-pointer"
            >
              Save Stock Item
            </button>
          </div>
        </form>
      )}

      {/* Stock Table */}
      <section className="border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#57534E]">
            No stock items match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E6E4DD] bg-[#FAFAF8] text-xs font-medium text-[#57534E]">
                  <th className="py-3 px-6">Item &amp; Species</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Rack</th>
                  <th className="py-3 px-4 text-right">Stock Qty</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 px-4 text-right">Value</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DD] text-sm">
                {filtered.map((item) => {
                  const isLow = item.quantity <= item.reorderLevel;
                  return (
                    <tr key={item.id} className="hover:bg-[#FAFAF8] transition-colors">
                      <td className="py-3 px-6">
                        <div className="font-medium text-[#1C1917]">{item.name}</div>
                        <div className="text-xs text-[#78716C]">
                          {item.sku} · {item.species} · {item.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#57534E]">
                        {item.dimensions}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57534E]">{item.bay}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-mono tabular-nums text-sm font-medium">
                          <span className={isLow ? "text-[#B45309]" : "text-[#1C1917]"}>
                            {item.quantity} {item.unit}
                          </span>
                        </div>
                        {isLow && <div className="text-[11px] text-[#B45309]">Low stock</div>}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#57534E] whitespace-nowrap">
                        {formatCurrency(item.rate, profile.currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-medium text-[#1C1917] whitespace-nowrap">
                        {formatCurrency(item.quantity * item.rate, profile.currency)}
                      </td>
                      <td className="py-3 px-6">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => adjustQty(item.id, -1)}
                            aria-label={`Decrease stock for '${item.name}'`}
                            className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE8E1] rounded-md cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustQty(item.id, 1)}
                            aria-label={`Increase stock for '${item.name}'`}
                            className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE8E1] rounded-md cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteItem(item.id)}
                            aria-label={`Delete stock item '${item.name}'`}
                            className="p-1.5 text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/60 rounded-md cursor-pointer"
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
      </section>
    </div>
  );
}
