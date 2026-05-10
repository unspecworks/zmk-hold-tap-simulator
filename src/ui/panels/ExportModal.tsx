import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { generateDtsSnippet } from "@/export/dts";
import { serializeBackup, parseBackup } from "@/export/backup";
import { useConfigStore } from "@/state/configStore";
import { useCustomScenariosStore } from "@/state/customScenariosStore";
import { Button } from "@/ui/components/Button";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
};

export function ExportModal({ open, onOpenChange }: Props) {
  const holdTapDefs = useConfigStore((s) => s.holdTapDefs);
  const layers = useConfigStore((s) => s.layers);
  const layoutId = useConfigStore((s) => s.layoutId);
  const custom = useCustomScenariosStore((s) => s.customScenarios);
  const importConfig = useConfigStore((s) => s.importAll);
  const importCustom = useCustomScenariosStore((s) => s.importAll);

  const [importText, setImportText] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const dtsText = generateDtsSnippet(holdTapDefs);
  const backupText = serializeBackup({
    config: { holdTapDefs, layers, layoutId },
    customScenarios: custom,
  });

  function copy(text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  function download(filename: string, text: string) {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function applyImport() {
    const result = parseBackup(importText);
    if (!result.ok) {
      setImportStatus(`Error: ${result.error}`);
      return;
    }
    if (!confirm("Replace all current settings with imported data?")) return;
    importConfig(result.data.config);
    importCustom(result.data.customScenarios);
    setImportStatus("Import successful");
  }

  const preClass =
    "font-mono text-[11px] leading-relaxed bg-black/40 rounded-md p-4 overflow-x-auto max-h-[420px] text-zinc-300";

  const triggerClass =
    "pb-2 text-[11px] tracking-wider uppercase data-[state=active]:text-blue-300 text-zinc-600 hover:text-zinc-400 data-[state=active]:border-b data-[state=active]:border-blue-400 transition-colors -mb-px";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-zinc-950 ring-1 ring-white/[0.06] rounded-lg shadow-2xl shadow-black/60 p-7 w-[680px] max-h-[80vh] overflow-y-auto z-50">
          <div className="flex items-baseline justify-between mb-6">
            <Dialog.Title className="text-[15px] font-medium text-zinc-100">
              Export / Import
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="text-[11px] tracking-wider uppercase text-zinc-600 hover:text-zinc-300 transition-colors">
                close · esc
              </button>
            </Dialog.Close>
          </div>

          <Tabs.Root defaultValue="dts">
            <Tabs.List className="flex gap-7 border-b border-white/[0.06] mb-5">
              <Tabs.Trigger value="dts" className={triggerClass}>
                DTS Snippet
              </Tabs.Trigger>
              <Tabs.Trigger value="backup" className={triggerClass}>
                JSON Backup
              </Tabs.Trigger>
              <Tabs.Trigger value="import" className={triggerClass}>
                Import
              </Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="dts" className="space-y-3">
              <pre className={preClass}>{dtsText}</pre>
              <div className="flex gap-1 -mx-3">
                <Button onClick={() => copy(dtsText)}>Copy</Button>
                <Button onClick={() => download("zmk-hold-tap.dts", dtsText)}>
                  Download
                </Button>
              </div>
            </Tabs.Content>

            <Tabs.Content value="backup" className="space-y-3">
              <pre className={preClass}>{backupText}</pre>
              <div className="flex gap-1 -mx-3">
                <Button onClick={() => copy(backupText)}>Copy</Button>
                <Button onClick={() => download("zts-backup.json", backupText)}>
                  Download
                </Button>
              </div>
            </Tabs.Content>

            <Tabs.Content value="import" className="space-y-3">
              <textarea
                className="w-full h-48 bg-black/40 rounded-md p-4 text-[11px] font-mono text-zinc-200 outline-none resize-none placeholder:text-zinc-700 ring-1 ring-transparent focus:ring-blue-400/30 transition-shadow"
                placeholder="Paste exported JSON backup here…"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
              <div className="flex items-center gap-3 -mx-3">
                <Button variant="primary" onClick={applyImport}>
                  Apply Import
                </Button>
                {importStatus ? (
                  <span
                    className={`text-[11px] tracking-wider uppercase ${
                      importStatus.startsWith("Error") ? "text-rose-300" : "text-emerald-300"
                    }`}
                  >
                    {importStatus}
                  </span>
                ) : null}
              </div>
            </Tabs.Content>
          </Tabs.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
