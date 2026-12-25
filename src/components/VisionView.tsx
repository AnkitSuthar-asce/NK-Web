import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  Copy,
  FilePlus2,
  Loader2,
  ScanLine,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { VISION_SAMPLE_PRESETS } from "../data/seedData";
import type { CalcRow, VisionExtractedItem, VisionMode, VisionResult } from "../types/wood";

interface VisionViewProps {
  history: VisionResult[];
  onSaveResult: (result: VisionResult) => void;
  onDeleteHistoryItem: (id: string) => void;
  onImportItemsToCalculator: (rows: CalcRow[]) => void;
}

const VISION_MODES: { id: VisionMode; label: string; hint: string }[] = [
  {
    id: "identify",
    label: "Wood & Defects",
    hint: "Identify timber species, grain grade, knots, cracks, and carpentry uses.",
  },
  {
    id: "count",
    label: "Count Logs / Stack",
    hint: "Count visible round log faces, sawn planks, or stacked sheets row by row.",
  },
  {
    id: "ocr",
    label: "Measurement Slip OCR",
    hint: "Read handwritten tally sheets or bills and send dimensions straight to the calculator.",
  },
];

async function urlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || "");
      resolve({
        base64: dataUrl,
        mimeType: blob.type || "image/jpeg",
      });
    };
    reader.onerror = () => reject(new Error("Could not read image data."));
    reader.readAsDataURL(blob);
  });
}

function extractedToCalcRows(items: VisionExtractedItem[]): CalcRow[] {
  return items.map((item, idx) => ({
    id: `vis-calc-${Date.now()}-${idx}`,
    mode: item.kind,
    label: item.label || `Scanned Item ${idx + 1}`,
    species: item.label || "Scanned Wood",
    thickness: item.kind === "sawn" ? Number(item.thicknessIn) || 2 : 0,
    width: item.kind === "log" ? 0 : Number(item.widthIn) || (item.kind === "sheet" ? 4 : 4),
    girth: item.kind === "log" ? Number(item.girthIn) || 48 : 0,
    length: Number(item.lengthFt) || (item.kind === "sheet" ? 8 : 8),
    sheetThicknessMm: item.kind === "sheet" ? 18 : undefined,
    qty: Math.max(1, Number(item.qty) || 1),
    rate: Number(item.rate) || (item.kind === "sheet" ? 95 : 1500),
  }));
}

export function VisionView({
  history,
  onSaveResult,
  onDeleteHistoryItem,
  onImportItemsToCalculator,
}: VisionViewProps) {
  const [mode, setMode] = useState<VisionMode>("identify");
  const [notes, setNotes] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [imageLabel, setImageLabel] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [activeResult, setActiveResult] = useState<VisionResult | null>(history[0] ?? null);
  const [copied, setCopied] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleOpenCamera = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not support webcam capture. Please upload an image file instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setError("Could not access the PC camera. Grant camera permission or upload a timber photo.");
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setImageDataUrl(dataUrl);
    setImageMime("image/jpeg");
    setImageLabel("Camera snapshot");
    stopCamera();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    if (file.size > 10 * 1024 * 1024) {
      setError("Image file must be smaller than 10 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageDataUrl(String(reader.result || ""));
      setImageMime(file.type || "image/jpeg");
      setImageLabel(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSample = async (sampleId: string) => {
    const preset = VISION_SAMPLE_PRESETS.find((s) => s.id === sampleId);
    if (!preset) return;
    setError("");
    setMode(preset.mode);
    setNotes(preset.defaultNotes);
    try {
      const { base64, mimeType } = await urlToBase64(preset.imageUrl);
      setImageDataUrl(base64);
      setImageMime(mimeType);
      setImageLabel(preset.label);
    } catch {
      setError("Could not load sample image.");
    }
  };

  const handleAnalyze = async () => {
    if (!imageDataUrl) {
      setError("Upload a photo, capture from webcam, or pick a sample timber photo first.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/vision/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType: imageMime,
          mode,
          notes,
        }),
      });
      const payload = (await response.json()) as { result?: Omit<VisionResult, "id">; error?: string };
      if (!response.ok || !payload.result) {
        setError(payload.error || "AI Vision analysis failed. Please try again.");
        return;
      }

      const saved: VisionResult = {
        ...payload.result,
        id: `scan-${Date.now()}`,
        imagePreview: imageDataUrl.length < 400_000 ? imageDataUrl : undefined,
      };
      setActiveResult(saved);
      onSaveResult(saved);
    } catch {
      setError("Could not reach the server AI Vision endpoint. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = async () => {
    if (!activeResult) return;
    const text = [
      `Species / Subject: ${activeResult.species}`,
      `Grade: ${activeResult.grade} (Confidence: ${activeResult.confidence})`,
      `Estimated Count: ${activeResult.estimatedCount} ${activeResult.unitLabel}`,
      `Summary: ${activeResult.summary}`,
      activeResult.rowBreakdown.length ? `Breakdown:\n- ${activeResult.rowBreakdown.join("\n- ")}` : "",
      activeResult.defects.length ? `Defects: ${activeResult.defects.join(", ")}` : "",
      `Notes: ${activeResult.suggestedRateNote}`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard copy is unavailable in this browser context.");
    }
  };

  const activeModeInfo = VISION_MODES.find((m) => m.id === mode) ?? VISION_MODES[0];

  return (
    <div className="space-y-6">
      {/* Mode selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div role="tablist" aria-label="AI Vision analysis modes" className="inline-flex flex-wrap items-center p-1 bg-[#EAE8E1] rounded-lg w-fit">
          {VISION_MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => setMode(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === item.id ? "bg-white text-[#1C1917] shadow-xs" : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#57534E]">{activeModeInfo.hint}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input & Controls */}
        <section className="lg:col-span-5 border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
          <div className="p-5 space-y-4">
            {/* Image preview / Camera / Dropzone */}
            <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#F1F0EC] border border-[#E6E4DD] flex items-center justify-center">
              {cameraOpen ? (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-lg cursor-pointer"
                    >
                      Capture Photo
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-2 text-xs font-medium text-[#1C1917] bg-white/95 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : imageDataUrl ? (
                <>
                  <img
                    src={imageDataUrl}
                    alt={imageLabel || "Selected timber photo for AI analysis"}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageDataUrl("");
                      setImageLabel("");
                    }}
                    aria-label="Remove selected image"
                    className="absolute top-2.5 right-2.5 p-1.5 bg-white/95 text-[#1C1917] hover:bg-white rounded-md border border-[#E6E4DD] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="text-center px-6 space-y-2">
                  <ScanLine className="w-7 h-7 text-[#78716C] mx-auto" />
                  <p className="text-sm font-medium text-[#1C1917]">Select a timber photo or scan live</p>
                  <p className="text-xs text-[#78716C]">JPEG, PNG, or WebP up to 10 MB</p>
                </div>
              )}
            </div>

            {/* Source Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-[#1C1917] bg-[#F1F0EC] hover:bg-[#E6E4DD] rounded-lg transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Photo
              </button>
              <button
                type="button"
                onClick={cameraOpen ? stopCamera : handleOpenCamera}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-[#1C1917] bg-[#F1F0EC] hover:bg-[#E6E4DD] rounded-lg transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                {cameraOpen ? "Close Camera" : "Use PC Webcam"}
              </button>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label htmlFor="vision-notes" className="block text-xs font-medium text-[#57534E]">
                Optional yard notes
              </label>
              <textarea
                id="vision-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Check moisture cracks, or ruler beside log is 12 inches"
                className="w-full px-3 py-2 text-xs bg-white border border-[#E6E4DD] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#8A4F1E]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading || !imageDataUrl}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing grain &amp; count...
                </>
              ) : (
                <>
                  <ScanLine className="w-4 h-4" />
                  Run AI Vision Inspection
                </>
              )}
            </button>
          </div>

          {/* Sample Presets */}
          <div className="px-5 py-4 border-t border-[#E6E4DD] bg-[#FAFAF8] space-y-2.5">
            <p className="text-xs font-medium text-[#57534E]">Try with a sample photo</p>
            <div className="grid grid-cols-3 gap-2">
              {VISION_SAMPLE_PRESETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => void handleSelectSample(sample.id)}
                  className="group text-left rounded-lg overflow-hidden border border-[#E6E4DD] hover:border-[#8A4F1E] bg-white transition-colors cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-[#E6E4DD] overflow-hidden">
                    <img
                      src={sample.imageUrl}
                      alt={sample.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <p className="p-1.5 text-[11px] font-medium text-[#1C1917] truncate">{sample.label}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Structured Result + History */}
        <div className="lg:col-span-7 space-y-6">
          <section className="border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E4DD]">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917]">Inspection Report</h2>
                <p className="text-xs text-[#78716C] mt-0.5">
                  Structured species, count, defect, and OCR findings
                </p>
              </div>
              {activeResult && (
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F1F0EC] hover:bg-[#E6E4DD] rounded-md transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
            </div>

            {!activeResult ? (
              <div className="p-12 text-center space-y-2">
                <p className="text-sm font-medium text-[#1C1917]">No inspection run yet</p>
                <p className="text-xs text-[#78716C] max-w-sm mx-auto leading-relaxed">
                  Load a sample photo on the left, upload your own timber image, or snap a frame from
                  your PC webcam to inspect species, count logs, or read measurement slips.
                </p>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E6E4DD] pb-4">
                  <div>
                    <p className="text-xs text-[#78716C]">
                      {activeResult.mode === "count"
                        ? "Log / Stack Count"
                        : activeResult.mode === "ocr"
                          ? "Measurement Slip OCR"
                          : "Wood & Defect Inspection"}{" "}
                      · Confidence: {activeResult.confidence}
                    </p>
                    <h3 className="text-xl font-semibold text-[#1C1917] mt-1">{activeResult.species}</h3>
                    <p className="text-xs text-[#57534E] mt-0.5">Grade: {activeResult.grade}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#78716C]">Estimated Count</p>
                    <p className="text-2xl font-semibold font-mono tabular-nums text-[#8A4F1E]">
                      {activeResult.estimatedCount} {activeResult.unitLabel}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#1C1917] leading-relaxed">{activeResult.summary}</p>

                {activeResult.rowBreakdown.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-[#57534E]">Detailed Breakdown</h4>
                    <ul className="space-y-1 text-sm text-[#1C1917] border-t border-[#E6E4DD] pt-2">
                      {activeResult.rowBreakdown.map((line, i) => (
                        <li key={i} className="font-mono text-xs tabular-nums py-0.5">
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6E4DD]">
                  <div>
                    <h4 className="text-xs font-semibold text-[#57534E] mb-1.5">Observed Defects</h4>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {activeResult.defects.length > 0
                        ? activeResult.defects.join(" · ")
                        : "No major surface defects reported."}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#57534E] mb-1.5">Surface &amp; Condition</h4>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {activeResult.surfaceCondition}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6E4DD]">
                  <div>
                    <h4 className="text-xs font-semibold text-[#57534E] mb-1.5">Best Applications</h4>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {activeResult.recommendedUses.join(" · ")}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#57534E] mb-1.5">Pricing Note</h4>
                    <p className="text-xs text-[#1C1917] leading-relaxed">
                      {activeResult.suggestedRateNote}
                    </p>
                  </div>
                </div>

                {activeResult.extractedItems.length > 0 && (
                  <div className="pt-3 border-t border-[#E6E4DD] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#57534E]">
                        Extracted Rows ({activeResult.extractedItems.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          onImportItemsToCalculator(extractedToCalcRows(activeResult.extractedItems))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#8A4F1E] hover:bg-[#6F3F17] rounded-md transition-colors cursor-pointer"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        Add to Calculator
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-[#E6E4DD] text-[#78716C]">
                            <th className="py-1.5 pr-3">Item</th>
                            <th className="py-1.5 px-2">Type</th>
                            <th className="py-1.5 px-2 text-right">Size</th>
                            <th className="py-1.5 pl-2 text-right">Qty</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E6E4DD]">
                          {activeResult.extractedItems.map((it, idx) => (
                            <tr key={idx}>
                              <td className="py-2 pr-3 font-medium text-[#1C1917]">{it.label}</td>
                              <td className="py-2 px-2 text-[#57534E] capitalize">{it.kind}</td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-[#57534E]">
                                {it.kind === "log"
                                  ? `G ${it.girthIn ?? "—"}″ × ${it.lengthFt ?? "—"}′`
                                  : `${it.thicknessIn ?? "—"}″ × ${it.widthIn ?? "—"}″ × ${it.lengthFt ?? "—"}′`}
                              </td>
                              <td className="py-2 pl-2 text-right font-mono tabular-nums text-[#1C1917]">
                                {it.qty}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Saved History */}
          {history.length > 0 && (
            <section className="border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
              <div className="px-6 py-3.5 border-b border-[#E6E4DD]">
                <h3 className="text-sm font-semibold text-[#1C1917]">Recent Inspections</h3>
              </div>
              <ul className="divide-y divide-[#E6E4DD]">
                {history.slice(0, 6).map((item) => (
                  <li
                    key={item.id}
                    className="px-6 py-3 flex items-center justify-between gap-4 hover:bg-[#FAFAF8]"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveResult(item)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#1C1917] truncate">{item.species}</p>
                      <p className="text-xs text-[#78716C]">
                        {item.mode} · {item.estimatedCount} {item.unitLabel} ·{" "}
                        {new Date(item.analyzedAt).toLocaleDateString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHistoryItem(item.id)}
                      aria-label={`Delete scan '${item.species}'`}
                      className="p-1.5 text-[#78716C] hover:text-[#B91C1C] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
