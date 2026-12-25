import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import type { CurrencyCode, NkWoodStore, ShopProfile, UnitSystem } from "../types/wood";
import { validateBackupPayload } from "../utils/woodMath";

interface SettingsViewProps {
  store: NkWoodStore;
  onChangeProfile: (next: ShopProfile) => void;
  onImportStore: (next: NkWoodStore) => void;
  onResetSampleData: () => void;
}

export function SettingsView({
  store,
  onChangeProfile,
  onImportStore,
  onResetSampleData,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const profile = store.profile;

  const update = <K extends keyof ShopProfile>(key: K, value: ShopProfile[K]) => {
    onChangeProfile({ ...profile, [key]: value });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nk-wood-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ kind: "ok", text: "Backup downloaded. Import this JSON file on any other PC." });
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const validated = validateBackupPayload(parsed);
        if (!validated) {
          setMessage({ kind: "error", text: "This file is not a valid NK Wood backup JSON." });
          return;
        }
        onImportStore(validated);
        setMessage({ kind: "ok", text: "Backup restored successfully on this PC." });
      } catch {
        setMessage({ kind: "error", text: "Could not parse the selected JSON backup file." });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Shop Profile */}
      <section className="lg:col-span-7 border border-[#E6E4DD] bg-white rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#1C1917]">Business &amp; Invoice Profile</h2>
          <p className="text-xs text-[#78716C] mt-0.5">
            Printed on every Tax Invoice and Estimate header.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="set-biz" className="text-xs font-medium text-[#57534E]">
              Business Name
            </label>
            <input
              id="set-biz"
              type="text"
              value={profile.businessName}
              onChange={(e) => update("businessName", e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="set-owner" className="text-xs font-medium text-[#57534E]">
              Owner / Proprietor
            </label>
            <input
              id="set-owner"
              type="text"
              value={profile.ownerName}
              onChange={(e) => update("ownerName", e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="set-addr" className="text-xs font-medium text-[#57534E]">
              Yard Address
            </label>
            <input
              id="set-addr"
              type="text"
              value={profile.address}
              onChange={(e) => update("address", e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="set-phone" className="text-xs font-medium text-[#57534E]">
              Phone Number
            </label>
            <input
              id="set-phone"
              type="text"
              value={profile.phone}
              onChange={(e) => update("phone", e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="set-gst" className="text-xs font-medium text-[#57534E]">
              GSTIN / Tax ID
            </label>
            <input
              id="set-gst"
              type="text"
              value={profile.taxId}
              onChange={(e) => update("taxId", e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="set-currency" className="text-xs font-medium text-[#57534E]">
              Currency
            </label>
            <select
              id="set-currency"
              value={profile.currency}
              onChange={(e) => update("currency", e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="set-unit" className="text-xs font-medium text-[#57534E]">
              Default Unit System
            </label>
            <select
              id="set-unit"
              value={profile.unitSystem}
              onChange={(e) => update("unitSystem", e.target.value as UnitSystem)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            >
              <option value="imperial">Imperial — ft / in (CFT)</option>
              <option value="metric">Metric — m / cm (CBM)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="set-tax" className="text-xs font-medium text-[#57534E]">
              Default GST / Tax (%)
            </label>
            <input
              id="set-tax"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={profile.defaultTaxPercent}
              onChange={(e) => update("defaultTaxPercent", Number(e.target.value) || 0)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E6E4DD] rounded-lg focus:outline-none focus:border-[#8A4F1E]"
            />
          </div>
        </div>
      </section>

      {/* Data Portability + GitHub Instructions */}
      <div className="lg:col-span-5 space-y-6">
        <section className="border border-[#E6E4DD] bg-white rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#1C1917]">PC Backup &amp; Transfer</h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              Move your measurements, stock items, bills, and scan history between PCs as one file.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Backup JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#1C1917] bg-[#F1F0EC] hover:bg-[#E6E4DD] rounded-lg cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Backup
            </button>
          </div>

          {message && (
            <p
              className={`text-xs font-medium ${
                message.kind === "ok" ? "text-[#166534]" : "text-[#B91C1C]"
              }`}
            >
              {message.text}
            </p>
          )}

          <div className="pt-3 border-t border-[#E6E4DD]">
            <button
              type="button"
              onClick={() => {
                onResetSampleData();
                setMessage({ kind: "ok", text: "Restored default NK Wood sample dataset." });
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to sample data
            </button>
          </div>
        </section>

        <section className="border border-[#E6E4DD] bg-white rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#1C1917]">Run from GitHub on Any PC</h2>
          <p className="text-xs text-[#57534E] leading-relaxed">
            Sync this project to your GitHub repository, then run these commands on Windows, Mac, or
            Linux with Node.js 20+ installed:
          </p>
          <pre className="p-3.5 rounded-lg bg-[#1C1917] text-[#F7F7F5] text-xs font-mono overflow-x-auto leading-relaxed">
{`git clone <your-github-repo-url>
cd nk-wood
npm install
npm run dev`}
          </pre>
          <p className="text-xs text-[#78716C] leading-relaxed">
            Open <span className="font-mono text-[#1C1917]">http://localhost:3000</span> in any
            desktop browser. Copy <span className="font-mono text-[#1C1917]">.env.example</span> to{" "}
            <span className="font-mono text-[#1C1917]">.env</span> locally when enabling AI Vision.
          </p>
        </section>
      </div>
    </div>
  );
}
