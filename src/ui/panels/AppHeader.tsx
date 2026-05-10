import { useState } from "react";
import { useConfigStore } from "@/state/configStore";
import { useUiStore } from "@/state/uiStore";
import { ExportModal } from "./ExportModal";
import { Shortcut } from "@/ui/components/Shortcut";
import { PRESETS } from "@/layouts/presets";

export function AppHeader() {
  const layers = useConfigStore((s) => s.layers);
  const applyPreset = useConfigStore((s) => s.applyPreset);
  const activeLayerId = useUiStore((s) => s.activeLayerId);
  const setActive = useUiStore((s) => s.setActiveLayer);
  const activePresetId = useUiStore((s) => s.activePresetId);
  const setActivePreset = useUiStore((s) => s.setActivePreset);
  const setView = useUiStore((s) => s.setView);
  const platform = useUiStore((s) => s.platform);
  const setPlatform = useUiStore((s) => s.setPlatform);
  const [exportOpen, setExportOpen] = useState(false);

  function onPresetChange(id: string) {
    if (id === activePresetId) return;
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    if (
      !confirm(
        `Apply "${preset.name}"?\n\nThis replaces the current keymap and hold-tap definitions. Your current settings will be lost (unless you exported them).`
      )
    ) return;
    applyPreset(id);
    setActivePreset(id);
  }

  // Group presets by board for the dropdown.
  const groups = new Map<string, typeof PRESETS>();
  for (const p of PRESETS) {
    if (!groups.has(p.board)) groups.set(p.board, []);
    groups.get(p.board)!.push(p);
  }

  return (
    <header className="px-12 pt-7 pb-4 flex items-baseline gap-12">
      <div className="flex items-baseline gap-3">
        <span className="text-[11px] tracking-[0.3em] text-zinc-600 uppercase">ZMK</span>
        <h1 className="text-[15px] font-medium text-zinc-100">Hold-Tap Simulator</h1>
      </div>

      <label className="flex items-baseline gap-3 ml-auto">
        <span className="label-eyebrow">Preset</span>
        <select
          value={activePresetId ?? ""}
          onChange={(e) => onPresetChange(e.target.value)}
          className="bg-transparent text-sm text-zinc-300 focus:text-zinc-100 outline-none cursor-pointer hover:text-zinc-100 transition-colors font-mono"
        >
          {[...groups].map(([board, list]) => (
            <optgroup key={board} label={board} className="bg-zinc-900 text-zinc-200">
              {list.map((p) => (
                <option key={p.id} value={p.id} className="bg-zinc-900 text-zinc-200">
                  {p.variant}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <label className="flex items-baseline gap-3">
        <span className="label-eyebrow">Layer</span>
        <select
          value={activeLayerId}
          onChange={(e) => setActive(Number(e.target.value))}
          className="bg-transparent text-sm text-zinc-300 focus:text-zinc-100 outline-none cursor-pointer hover:text-zinc-100 transition-colors font-mono"
        >
          {layers.map((l) => (
            <option key={l.id} value={l.id} className="bg-zinc-900 text-zinc-200">
              {l.id} · {l.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-baseline gap-3">
        <span className="label-eyebrow">OS</span>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as "mac" | "windows" | "linux")}
          className="bg-transparent text-sm text-zinc-300 focus:text-zinc-100 outline-none cursor-pointer hover:text-zinc-100 transition-colors font-mono"
          title="Mac: Cmd 단축키 / Windows·Linux: Ctrl 단축키 — 숏컷 시나리오 매칭에 영향"
        >
          <option value="mac" className="bg-zinc-900 text-zinc-200">macOS</option>
          <option value="windows" className="bg-zinc-900 text-zinc-200">Windows</option>
          <option value="linux" className="bg-zinc-900 text-zinc-200">Linux</option>
        </select>
      </label>

      <button
        className="group flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
        onClick={() => setView("help")}
      >
        <span>도움말</span>
      </button>

      <button
        className="group flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
        onClick={() => setExportOpen(true)}
      >
        <span>Export / Import</span>
        <Shortcut keys="⌘⇧E" className="opacity-60 group-hover:opacity-100" />
      </button>

      <ExportModal open={exportOpen} onOpenChange={setExportOpen} />
    </header>
  );
}
