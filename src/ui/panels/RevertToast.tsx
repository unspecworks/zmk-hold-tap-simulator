import { useEffect, useState } from "react";
import { useConfigStore } from "@/state/configStore";

export function RevertToast() {
  const snapshot = useConfigStore((s) => s.lastAppliedSnapshot);
  const revert = useConfigStore((s) => s.revertLast);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!snapshot) return;
    setVisible(true);
    const id = globalThis.setTimeout(() => setVisible(false), 5000);
    return () => globalThis.clearTimeout(id);
  }, [snapshot]);

  if (!snapshot || !visible) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-md bg-slate-800 px-4 py-2 text-sm text-slate-100 shadow-lg">
      <span>설정 변경됨</span>
      <button onClick={revert} className="rounded bg-slate-700 px-3 py-1 text-xs hover:bg-slate-600">
        되돌리기
      </button>
      <button onClick={() => setVisible(false)} className="text-xs text-slate-400 hover:text-slate-200">
        ✕
      </button>
    </div>
  );
}
