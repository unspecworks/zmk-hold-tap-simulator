import type { HoldTapDefinition } from "@/core/types";

export type ParamDescription = {
  parameter: keyof HoldTapDefinition;
  displayName: string;
  short: string;
  long: string;
  whenToTune: string;
};

export const PARAM_DESCRIPTIONS: ParamDescription[] = [
  {
    parameter: "tappingTermMs",
    displayName: "tapping-term-ms",
    short: "hold로 결정되는 기준 시간 (ms)",
    long: "HT 키를 누른 시점부터 이 시간이 지나면 hold로 결정됩니다. 짧을수록 hold가 잘 발화하지만 빠른 tap이 hold로 오인식되기 쉽습니다.",
    whenToTune: "tap 입력이 자꾸 hold로 잘못 인식되거나, 반대로 hold가 자주 끊길 때.",
  },
  {
    parameter: "quickTapMs",
    displayName: "quick-tap-ms",
    short: "같은 키 연타 시 두 번째를 강제 tap (ms)",
    long: "직전 같은 HT 키가 tap으로 마무리된 시점부터 이 시간 안에 같은 키를 다시 누르면 무조건 tap. -1이면 비활성.",
    whenToTune: "백스페이스 연타·문자 반복처럼 같은 키를 빠르게 다시 누를 때 hold가 잘못 발화될 때.",
  },
  {
    parameter: "requirePriorIdleMs",
    displayName: "require-prior-idle-ms",
    short: "직전 키 누름 후 일정 시간 내 HT는 강제 tap (ms)",
    long: "직전 어떤 non-modifier 키든 tap된 시점부터 이 시간 안에 HT를 누르면 무조건 tap. -1이면 비활성. 빠른 타이핑 중 home-row mod 오발화 방지.",
    whenToTune: "빠른 타이핑 중 home-row mod가 의도치 않게 발화될 때.",
  },
  {
    parameter: "flavor",
    displayName: "flavor",
    short: "결정 알고리즘 (hold/tap/balanced/tap-unless-interrupted)",
    long: "다른 키 입력에 어떻게 반응할지를 결정. hold-preferred는 hold에 관대, tap-preferred는 tap에 관대, balanced는 다른 키 release까지 결정 보류.",
    whenToTune: "한쪽 misfire가 일관되게 잦거나 결정이 한쪽으로만 쏠릴 때.",
  },
  {
    parameter: "holdWhileUndecided",
    displayName: "hold-while-undecided",
    short: "결정 전부터 hold 즉시 활성화",
    long: "true면 미정 동안 hold binding을 즉시 누른 채 결정 대기. tap으로 결정되면 hold release 후 tap press.",
    whenToTune: "Shift+Click 등 marathon hold가 빈번하고 즉각 반응이 필요할 때.",
  },
  {
    parameter: "holdWhileUndecidedLinger",
    displayName: "hold-while-undecided-linger",
    short: "tap 결정 후에도 hold 유지",
    long: "hold-while-undecided와 함께 사용. tap으로 결정되어도 hold를 tap binding 종료 후까지 유지. 같은 modifier를 hold/tap 모두에 쓸 때 더블 탭 방지.",
    whenToTune: "hold-while-undecided 켰을 때 같은 modifier가 두 번 입력되는 게 보일 때.",
  },
  {
    parameter: "retroTap",
    displayName: "retro-tap",
    short: "다른 키 없이 시간 초과 시 tap",
    long: "true면 HT 키가 다른 키 입력 없이 tapping-term을 넘긴 후 release되면 hold가 아닌 tap으로 결정.",
    whenToTune: "hold 의도였으나 시간이 부족해 tap이 되는 사례가 보일 때.",
  },
  {
    parameter: "holdTriggerKeyPositions",
    displayName: "hold-trigger-key-positions",
    short: "hold 발화 허용 위치 (positional hold-tap)",
    long: "HT 누름 중 어떤 다른 키가 눌렸는데 그 위치가 이 배열에 없으면 결정을 tap으로 강제. 보통 반대편 손 위치만 등록 → 같은 손 끼어듦에서 hold 발화 방지.",
    whenToTune: "같은 손 키가 끼어드는 빈도가 높아 misfire가 잦을 때.",
  },
  {
    parameter: "holdTriggerOnRelease",
    displayName: "hold-trigger-on-release",
    short: "hold-trigger를 떼는 시점 기준",
    long: "true면 다른 키가 떼어진 시점에 그 위치를 trigger 검사. hold-trigger-key-positions와 같이 사용.",
    whenToTune: "positional 옵션을 쓰는데 down 시점 검사로는 잘 안 잡힐 때.",
  },
];

export function findDescription(param: keyof HoldTapDefinition): ParamDescription | undefined {
  return PARAM_DESCRIPTIONS.find((d) => d.parameter === param);
}
