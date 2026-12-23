import type { LawStatus } from "@/lib/types";

export const LAW_STATUS_LABEL: Record<LawStatus, string> = {
  enforced: "施行済み",
  scheduled: "施行予定",
  under_review: "審議中・未確定",
};

export const LAW_STATUS_VARIANT: Record<LawStatus, "muted" | "teal" | "warn"> = {
  enforced: "muted",
  scheduled: "teal",
  under_review: "warn",
};
