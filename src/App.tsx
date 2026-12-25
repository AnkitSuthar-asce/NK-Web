import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import {
  Calculator,
  Camera,
  FileText,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  X,
} from "lucide-react";
import { BillingView } from "./components/BillingView";
import { CalculatorView } from "./components/CalculatorView";
import { InventoryView } from "./components/InventoryView";
import { OverviewView } from "./components/OverviewView";
import { SettingsView } from "./components/SettingsView";
import { VisionView } from "./components/VisionView";
import { INITIAL_STORE, STORAGE_KEY } from "./data/seedData";
import type {
  CalcRow,
  InventoryItem,
  InvoiceRecord,
  NavSection,
  NkWoodStore,
  ShopProfile,
  UnitSystem,
  VisionResult,
} from "./types/wood";
import { calcRowsToInvoiceLines, validateBackupPayload } from "./utils/woodMath";

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  title: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", title: "Overview", icon: LayoutDashboard },
  { id: "calculator", label: "Calculator", title: "CFT & CBM Calculator", icon: Calculator },
  { id: "vision", label: "AI Vision", title: "AI Vision Studio", icon: Camera },
  { id: "inventory", label: "Inventory", title: "Stock Inventory", icon: Package },
  { id: "billing", label: "Billing", title: "Billing & Estimates", icon: FileText },
  { id: "settings", label: "Settings", title: "Settings & Backup", icon: Settings },
];

function loadInitialStore(): NkWoodStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STORE;
    const parsed = JSON.parse(raw);
    return validateBackupPayload(parsed) ?? INITIAL_STORE;
  } catch {
    return INITIAL_STORE;
  }
}

export default function App() {
  const [store, setStore] = useState<NkWoodStore>(loadInitialStore);
  const [section, setSection] = useState<NavSection>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(
    () => loadInitialStore().invoices[0]?.id ?? null
  );
  const [toast, setToast] = useState<string>("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors if localStorage is full
    }
  }, [store]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const showNotice = (text: string) => setToast(text);

  const navigate = (next: NavSection) => {
    setSection(next);
    setMobileNavOpen(false);
  };

  const handleChangeCalcRows = (calcRows: CalcRow[]) => {
    setStore((prev) => ({ ...prev, calcRows }));
  };

  const handleChangeUnitSystem = (unitSystem: UnitSystem) => {
    setStore((prev) => ({ ...prev, profile: { ...prev.profile, unitSystem } }));
  };

  const handleSendToInvoice = (rows: CalcRow[]) => {
    const lines = calcRowsToInvoiceLines(rows, store.profile.unitSystem);
    if (lines.length === 0) return;
    const nextNum = store.invoices.length + 41;
    const created: InvoiceRecord = {
      id: `bill-${Date.now()}`,
      number: `NK-2026-${String(nextNum).padStart(3, "0")}`,
      kind: "Estimate",
      status: "Draft",
      customerName: "Walk-in Customer",
      customerPhone: "",
      customerAddress: "",
      date: new Date().toISOString().slice(0, 10),
      discountPercent: 0,
      taxPercent: store.profile.defaultTaxPercent,
      notes: "Generated from CFT/CBM measurement batch.",
      lines,
    };
    setStore((prev) => ({ ...prev, invoices: [created, ...prev.invoices] }));
    setActiveInvoiceId(created.id);
    setSection("billing");
    showNotice(`Created ${created.number} with ${lines.length} item(s).`);
  };

  const handleImportVisionRows = (newRows: CalcRow[]) => {
    setStore((prev) => ({ ...prev, calcRows: [...prev.calcRows, ...newRows] }));
    setSection("calculator");
    showNotice(`Added ${newRows.length} scanned row(s) to the Calculator.`);
  };

  const handleSaveVisionResult = (result: VisionResult) => {
    setStore((prev) => ({
      ...prev,
      visionHistory: [result, ...prev.visionHistory].slice(0, 20),
    }));
  };

  const handleDeleteVisionItem = (id: string) => {
    setStore((prev) => ({
      ...prev,
      visionHistory: prev.visionHistory.filter((item) => item.id !== id),
    }));
  };

  const handleChangeInventory = (inventory: InventoryItem[]) => {
    setStore((prev) => ({ ...prev, inventory }));
  };

  const handleChangeInvoices = (invoices: InvoiceRecord[]) => {
    setStore((prev) => ({ ...prev, invoices }));
  };

  const handleChangeProfile = (profile: ShopProfile) => {
    setStore((prev) => ({ ...prev, profile }));
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  const primaryAction =
    section === "vision"
      ? { label: "Calculator", onClick: () => navigate("calculator") }
      : { label: "Scan Wood", onClick: () => navigate("vision") };

  return (
    <div className="min-h-screen flex bg-[#F7F7F5] text-[#1C1917]">
      {/* Mobile Backdrop */}
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-[240px] bg-white border-r border-[#E6E4DD] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 lg:static lg:shrink-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="h-[60px] px-6 border-b border-[#E6E4DD] flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate("overview")}
              className="font-semibold text-[17px] tracking-[-0.02em] text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {store.profile.businessName || "NK Wood"}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 text-[#57534E] lg:hidden cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Workspace navigation" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-[#F5EDE6] text-[#8A4F1E]"
                      : "text-[#57534E] hover:bg-[#F7F7F5] hover:text-[#1C1917]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="px-5 py-4 border-t border-[#E6E4DD] text-xs text-[#78716C] space-y-0.5">
          <p className="font-medium text-[#1C1917] truncate">
            {store.profile.ownerName || "Timber Yard"}
          </p>
          <p className="truncate">
            {store.profile.unitSystem === "metric" ? "Metric · m/cm (CBM)" : "Imperial · ft/in (CFT)"}
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: height 60px, breadcrumb left, 1 primary action right */}
        <header className="no-print sticky top-0 z-30 h-[60px] bg-white/95 backdrop-blur-xs border-b border-[#E6E4DD] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 text-[#1C1917] lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#78716C] whitespace-nowrap shrink-0">
                {store.profile.businessName || "NK Wood"}
              </span>
              <span className="hidden sm:inline text-[#D6D3CB]" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-[#1C1917] truncate">{currentNav.title}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={primaryAction.onClick}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {section === "vision" ? <Calculator className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
            {primaryAction.label}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-5 sm:py-6">
          {section === "overview" && (
            <OverviewView
              profile={store.profile}
              calcRows={store.calcRows}
              inventory={store.inventory}
              invoices={store.invoices}
              visionHistory={store.visionHistory}
              onNavigate={navigate}
            />
          )}

          {section === "calculator" && (
            <CalculatorView
              rows={store.calcRows}
              profile={store.profile}
              onChangeRows={handleChangeCalcRows}
              onChangeUnitSystem={handleChangeUnitSystem}
              onSendToInvoice={handleSendToInvoice}
              onLoadSample={() => {
                handleChangeCalcRows(INITIAL_STORE.calcRows);
                showNotice("Sample yard batch loaded.");
              }}
            />
          )}

          {section === "vision" && (
            <VisionView
              history={store.visionHistory}
              onSaveResult={handleSaveVisionResult}
              onDeleteHistoryItem={handleDeleteVisionItem}
              onImportItemsToCalculator={handleImportVisionRows}
            />
          )}

          {section === "inventory" && (
            <InventoryView
              items={store.inventory}
              profile={store.profile}
              onChangeItems={handleChangeInventory}
            />
          )}

          {section === "billing" && (
            <BillingView
              invoices={store.invoices}
              activeInvoiceId={activeInvoiceId}
              profile={store.profile}
              onSelectInvoice={setActiveInvoiceId}
              onChangeInvoices={handleChangeInvoices}
            />
          )}

          {section === "settings" && (
            <SettingsView
              store={store}
              onChangeProfile={handleChangeProfile}
              onImportStore={(next) => {
                setStore(next);
                setActiveInvoiceId(next.invoices[0]?.id ?? null);
              }}
              onResetSampleData={() => {
                setStore(INITIAL_STORE);
                setActiveInvoiceId(INITIAL_STORE.invoices[0]?.id ?? null);
              }}
            />
          )}
        </main>
      </div>

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium text-white bg-[#1C1917] rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
