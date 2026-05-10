import { useSimStore } from "@/state/simStore";
import { Section } from "@/ui/components/Section";

export function CaptureQueueCard() {
  const live = useSimStore((s) => s.live);
  return (
    <Section
      label="Capture Queue"
      meta={
        <span>
          <span className={live.capturedEventCount > 0 ? "text-amber-300" : "text-zinc-600"}>
            {live.capturedEventCount}
          </span>
          <span className="text-zinc-700"> / 40</span>
        </span>
      }
    >
      {live.capturedEventCount === 0 ? (
        <div className="text-[12px] text-zinc-700">empty</div>
      ) : (
        <ul className="font-mono text-[11px] num-tabular space-y-0.5">
          {live.capturedEventsPreview.map((c, i) => (
            <li key={i} className="text-zinc-400">
              {c.tag === "pos" ? (
                <>
                  <span className="text-blue-300/70">pos{c.ev.position}</span>
                  <span className="text-zinc-600">
                    {" "}
                    {c.ev.kind === "key_down" ? "↓" : "↑"}{" "}
                  </span>
                  <span className="text-zinc-500">@{c.ev.t}ms</span>
                </>
              ) : (
                <>
                  <span className="text-violet-300/70">mod {c.keycode}</span>{" "}
                  <span className="text-zinc-600">{c.state}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
