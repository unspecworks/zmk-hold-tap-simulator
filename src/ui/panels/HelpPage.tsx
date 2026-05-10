import type { ReactNode } from "react";
import { Section } from "@/ui/components/Section";
import { useUiStore } from "@/state/uiStore";

export function HelpPage() {
  const setView = useUiStore((s) => s.setView);

  return (
    <div className="h-full overflow-y-auto">
      <div className="relative max-w-7xl mx-auto px-12 py-14">
        {/* Header */}
        <div className="flex items-baseline justify-between mb-12">
          <div>
            <span className="label-eyebrow">Help</span>
            <h1 className="text-[28px] font-medium text-zinc-100 mt-2">
              ZMK Hold-Tap Simulator 사용 설명서
            </h1>
            <p className="text-sm text-zinc-500 mt-2 max-w-2xl">
              Hold-tap 동작을 브라우저에서 재현하여 본인의 키보드 사용 패턴에
              맞는 파라미터를 찾기 위한 도구입니다. 시나리오를 입력해 보고,
              추천 카드의 안내에 따라 값을 조정해 보세요.
            </p>
          </div>
          <button
            onClick={() => setView("simulator")}
            className="text-sm text-zinc-500 hover:text-zinc-100 transition-colors flex-shrink-0 ml-8"
          >
            ← 시뮬레이터로 돌아가기
          </button>
        </div>

        {/* Sections */}
        <div className="space-y-16">
          {/* Section 1: Quick start */}
          <Section label="1 · 빠른 시작">
            <div className="grid grid-cols-3 gap-10">
              <Step n={1} title="시나리오 선택">
                좌측 사이드바에서 입력해 볼 시나리오를 고릅니다. 짧은 한국어
                단어 시퀀스, 무한 단어 풀, 영문 문장 등 카테고리가 다양합니다.
                Hold-tap 키 매핑이 가장 잘 드러나는 시나리오부터 시도해 보세요.
              </Step>
              <Step n={2} title="물리 키보드로 입력">
                페이지에 포커스가 있는 동안 키보드 입력은 자동으로 시뮬레이터에
                전달됩니다. 형광색 살아있다(live) 표시가 우측에 보이면 캡처
                중입니다. 직접 시나리오의 단어를 타이핑하세요.
              </Step>
              <Step n={3} title="결과 확인 + 적용">
                중앙 하단의 "Recommendation" 패널에 추천 카드가 나타나면 현재
                값과 권장 값을 비교하고 [적용] 버튼으로 즉시 반영. 5초 동안
                [되돌리기] 토스트가 떠 한 번에 한해 직전 설정으로 복귀할 수 있습니다.
              </Step>
            </div>
          </Section>

          {/* Section 2: Scenario types */}
          <Section label="2 · 시나리오 종류">
            <div className="grid grid-cols-3 gap-10">
              <Card title="짧은 단어 시퀀스">
                내장 한국어 단어 10개를 순서대로 입력합니다. 각 단어가 끝나면
                자동으로 다음 단어로 진행되며, 마지막 단어가 끝나면 시퀀스가
                자동 완료됩니다. 입력 정확도와 hold-tap 결정 패턴을 모두 측정.
              </Card>
              <Card title="무한 단어 풀">
                영어/한글 각 100단어 풀에서 무작위 추출. 종료 버튼을 누를
                때까지 계속 진행됩니다. 영어는 대문자 포함, 한글은 쌍자음 포함
                단어로 구성되어 hold/shift 결정이 자주 발생합니다.
              </Card>
              <Card title="단일 프롬프트 / 단축키">
                한 문장이나 단축키 조합을 입력하는 시나리오. 영문/한글 일반
                문장 시나리오는 인용 부호·특수기호도 포함됩니다. 단축키는
                Cmd+S 등 modifier hold + key tap 결정을 검증.
              </Card>
            </div>
          </Section>

          {/* Section 3: Hold-tap parameters */}
          <Section label="3 · Hold-Tap 파라미터">
            <p className="text-sm text-zinc-400 max-w-3xl mb-6">
              좌측 사이드바의 HT 정의를 클릭해 옵션을 편집할 수 있습니다.
              각 라벨 옆 ⓘ 아이콘에 마우스를 올리면 짧은 설명을 볼 수 있고,
              자세한 동작은 아래 표에 정리되어 있습니다.
            </p>
            <div className="grid grid-cols-2 gap-x-12 gap-y-6">
              <Param
                name="flavor"
                desc="결정 알고리즘. hold-preferred는 hold에 관대, tap-preferred는 tap에 관대, balanced는 다른 키 release 시점까지 결정 보류. tap-unless-interrupted는 다른 키가 끼어들 때만 hold."
              />
              <Param
                name="tapping-term-ms"
                desc="누른 시점부터 이 시간이 지나면 hold로 결정. 짧을수록 hold 잘 발화하나 빠른 tap이 hold로 오인식됨. 권장 200-300 ms."
              />
              <Param
                name="quick-tap-ms"
                desc="직전 같은 HT가 tap으로 끝난 후 이 시간 안에 같은 키 다시 누르면 무조건 tap. 백스페이스 연타에서 hold 오발화 방지. -1이면 비활성."
              />
              <Param
                name="require-prior-idle-ms"
                desc="직전 non-modifier 키 tap 후 이 시간 안에 HT 누르면 무조건 tap. 빠른 타이핑 중 home-row mod 오발화 방지."
              />
              <Param
                name="hold-while-undecided"
                desc="결정 전에도 hold binding을 즉시 누른 채 시작. Shift+Click 등 즉각 반응이 필요한 marathon hold에 유용."
              />
              <Param
                name="hold-while-undecided-linger"
                desc="hold-while-undecided와 함께 사용. tap 결정 후에도 hold를 binding 종료까지 유지. 같은 modifier 더블 탭 방지."
              />
              <Param
                name="retro-tap"
                desc="다른 키 입력 없이 시간 초과 후 release되면 hold 대신 tap으로 결정. 짧은 hold 의도가 빈번할 때 유용."
              />
              <Param
                name="hold-trigger-key-positions"
                desc="HT 누름 중 다른 키가 이 배열에 없는 위치에서 눌리면 결정을 tap으로 강제. 보통 반대편 손 위치만 등록 → 같은 손 끼어듦에서 hold 발화 방지."
              />
            </div>
          </Section>

          {/* Section 4: Recommendation engine */}
          <Section label="4 · 추천 엔진">
            <div className="grid grid-cols-3 gap-10">
              <Card title="측정 윈도우">
                추천 엔진은 단일 측정 윈도우의 데이터를 본다. 윈도우는 다음
                트리거에서 새로 시작됨: 앱 부팅, "측정 리셋" 클릭, 어떤 HT
                옵션이라도 변경, 추천 적용, 되돌리기. 윈도우 헤더에서 진행
                시간과 누적된 시나리오 수, HT 결정 표본 수를 확인할 수 있다.
              </Card>
              <Card title="신뢰도 배지">
                각 카드는 데이터 양에 따른 신뢰도를 표시.
                완료 시나리오 1-2건 = low, 3-9건 = medium, 10건 이상 = high.
                1건만으로도 추천은 발동하지만 일반화 제한 안내가 함께 붙으니,
                중요한 변경은 표본을 쌓은 뒤 적용하는 것이 안전하다.
              </Card>
              <Card title="그룹 적용">
                파라미터가 함께 움직여야 효과가 큰 케이스(예: home-row mods의
                require-prior-idle-ms + hold-trigger-key-positions)는 같은
                그룹 ID로 묶여 카드 위에 표시된다. [둘 다 적용] 버튼으로 한
                번에 반영, 윈도우 리셋도 한 번만 수행.
              </Card>
            </div>
          </Section>

          {/* Section 5: UI layout */}
          <Section label="5 · 화면 구성">
            <div className="grid grid-cols-3 gap-10">
              <Card title="좌측 — 설정">
                HT 정의 목록과 시나리오 브라우저. HT 정의 카드를 클릭하면
                옵션 편집 폼이 펼쳐진다. 시나리오는 카테고리별 분류되어
                있으며 클릭 즉시 활성화된다.
              </Card>
              <Card title="중앙 — 입력 + 추천">
                상단부터 시나리오 헤더, 프롬프트 / 단어 표시, 가상 키보드,
                Reset/측정 완료 버튼, 추천 패널 순. 가상 키보드는 현재 눌린
                키와 hold 결정 상태를 색상으로 표시한다.
              </Card>
              <Card title="우측 — 실시간 대시보드">
                Active HT 카드(현재/마지막 hold-tap 상태), 캡처 큐 상태,
                HID 출력 스트림(호스트가 보는 keycode 시퀀스), Trace 로그
                (결정·캡처·재생·출력의 타임라인).
              </Card>
            </div>
          </Section>

          {/* Section 6: Tips */}
          <Section label="6 · 작업 흐름 팁">
            <div className="grid grid-cols-2 gap-x-12 gap-y-6">
              <Tip title="시나리오를 여러 번 반복">
                추천 카드의 신뢰도를 높이려면 같은 시나리오를 3-5회 반복해
                표본을 쌓아 본 뒤 카드를 적용하세요.
              </Tip>
              <Tip title="한 번에 한 가지만 변경">
                여러 추천을 동시에 적용하면 어떤 변경이 효과를 냈는지 분리하기
                어렵습니다. 그룹 카드는 예외이므로 [둘 다 적용]을 사용하세요.
              </Tip>
              <Tip title="되돌리기를 활용">
                적용 직후 5초 토스트의 [되돌리기]는 직전 설정으로의 단일
                복구입니다. 효과가 마음에 안 들면 즉시 누르세요.
              </Tip>
              <Tip title="ESC로 reset">
                중앙 입력 영역에 포커스가 있을 때 ESC를 누르면 현재 시나리오의
                Trace/HID 출력을 비우고 깨끗하게 다시 시작합니다.
              </Tip>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="text-[11px] tracking-wider uppercase text-zinc-600 mb-2">
        Step {n}
      </div>
      <h3 className="text-base font-medium text-zinc-100 mb-2">{title}</h3>
      <p className="text-sm text-zinc-400 leading-relaxed">{children}</p>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-base font-medium text-zinc-100 mb-2">{title}</h3>
      <p className="text-sm text-zinc-400 leading-relaxed">{children}</p>
    </div>
  );
}

function Param({ name, desc }: { name: string; desc: string }) {
  return (
    <div>
      <div className="font-mono text-[13px] text-emerald-300 mb-1.5">{name}</div>
      <p className="text-[13px] text-zinc-400 leading-relaxed">{desc}</p>
    </div>
  );
}

function Tip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-sm font-medium text-zinc-200 mb-1">{title}</h4>
      <p className="text-[13px] text-zinc-500 leading-relaxed">{children}</p>
    </div>
  );
}
