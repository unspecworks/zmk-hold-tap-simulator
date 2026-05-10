export function TryGuide() {
  return (
    <div className="space-y-2">
      <p className="text-sm text-zinc-300">측정상 큰 문제는 보이지 않습니다.</p>
      <p className="text-[11px] tracking-wider uppercase text-zinc-600">
        다른 값을 시험해 보고 싶다면
      </p>
      <ul className="list-disc pl-5 text-xs text-zinc-400 space-y-1">
        <li>flavor를 balanced ↔ hold-preferred로 바꿔 같은 시나리오 재시도</li>
        <li>tapping-term-ms를 ±20 ms 조정</li>
        <li>require-prior-idle-ms를 100~200 ms로 켜고 빠른 타이핑 시나리오 시도</li>
      </ul>
    </div>
  );
}
