import i18n, { type TFunction } from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/locales/en/translation.json";

export const resources = {
	en: { translation: en },
} as const;

void i18n.use(initReactI18next).init({
	resources,
	lng: "en",
	fallbackLng: "en",
	interpolation: { escapeValue: false },
});

export default i18n;

/**
 * Translates a key that's only known as a `string` at the call site (looked
 * up from a `Record<Union, string>` key map, e.g.
 * `src/lib/machine/options.ts`'s label maps or
 * `src/lib/machine/gcodeMacroFields.ts`) rather than typed as one of
 * i18next's literal key unions. `t()`'s strict overloads only accept a
 * widened `string` when a `defaultValue` is supplied, so this centralizes
 * that - the key itself is the fallback, since every valid key map is
 * already exhaustively checked by the compiler at its own definition.
 */
export function translateKey(
	t: TFunction,
	key: string,
	params?: Record<string, string>,
): string {
	return t(key, { ...params, defaultValue: key });
}
