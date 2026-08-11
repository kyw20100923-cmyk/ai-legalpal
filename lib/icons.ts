import {
  ShieldAlert,
  KeyRound,
  LockKeyhole,
  CircleHelp,
  type LucideIcon,
} from "lucide-react";

/**
 * DB의 category.icon_name 문자열을 실제 lucide-react 컴포넌트로 해석한다.
 * 새 카테고리를 추가할 때 이 맵에도 아이콘을 등록해야 한다.
 * 매칭되지 않는 이름은 항상 CircleHelp(안전한 기본 아이콘)로 대체된다 — 이모지 폴백 금지.
 */
const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  ShieldAlert,
  KeyRound,
  LockKeyhole,
};

export function resolveCategoryIcon(iconName: string): LucideIcon {
  return CATEGORY_ICON_MAP[iconName] ?? CircleHelp;
}
