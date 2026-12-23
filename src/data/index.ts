import type { Edition } from "@/lib/types";
import { edition2026_2027 } from "./editions/2026-2027";

/**
 * 収録エディションの一覧。
 * 2027-2028年版などを追加する場合は、editions/<id>/ を作成してここに登録し、
 * CURRENT_EDITION_ID を切り替える。
 */
export const editions: Record<string, Edition> = {
  [edition2026_2027.id]: edition2026_2027,
};

export const CURRENT_EDITION_ID = edition2026_2027.id;

export function getEdition(id: string = CURRENT_EDITION_ID): Edition {
  const e = editions[id];
  if (!e) throw new Error(`Edition not found: ${id}`);
  return e;
}

export const currentEdition = getEdition();
