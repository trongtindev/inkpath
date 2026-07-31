import type { TFunction } from "i18next";
import type { LucideIcon } from "lucide-react";
import { Type } from "lucide-react";
import { translateKey } from "@/lib/i18n";
import type { ObjectKind } from "./types";

const OBJECT_KIND_ICONS: Record<ObjectKind["kind"], LucideIcon> = {
  text: Type,
};

export function getObjectIcon(kind: ObjectKind): LucideIcon {
  return OBJECT_KIND_ICONS[kind.kind];
}

const OBJECT_KIND_LABEL_KEYS: Record<ObjectKind["kind"], string> = {
  text: "document.objectKind.text",
};

export function getObjectLabel(t: TFunction, kind: ObjectKind): string {
  return translateKey(t, OBJECT_KIND_LABEL_KEYS[kind.kind]);
}
