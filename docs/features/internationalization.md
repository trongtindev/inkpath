# Internationalization (i18n)

All user-facing text renders through `react-i18next`'s `t()`, never as a
literal string in JSX/TS.

## What it does

- `i18next` initialized synchronously with a single static resource bundle
  (`src/locales/en/translation.json`), imported once for its side effect in
  `main.tsx` before the app renders.
- `i18next.d.ts` augments `CustomTypeOptions` off that bundle so `t()` keys
  are compiler-checked — a typo'd key is a compile error.
- Translation keys are nested by domain (`menubar.*`, `machine.dialog.*`,
  `machine.originCorner.*`, `errors.*`, etc.) mirroring the app's feature
  structure, not one flat namespace.
- The backend never ships display text — any value Rust owns that needs a
  label (`OriginCorner`, `Firmware`) is resolved to translated text on the
  frontend, keyed off the generated union.

## Only `en` today

Adding a locale later means adding another entry to the `resources` object
in `src/lib/i18n/index.ts` plus its own
`src/locales/<lng>/translation.json`, and eventually a language switcher
(none exists yet).

## Key files

- `src/lib/i18n/index.ts` — `i18next` init + `translateKey` helper
- `src/lib/i18n/i18next.d.ts` — `CustomTypeOptions` augmentation
- `src/locales/en/translation.json` — the translation bundle

## `translateKey`

Two places resolve a key that's only known as a `string` at the call site
(looked up from a `Record<Union, string>` key map). i18next's typed `t()`
only accepts a widened `string` key when a `defaultValue` is supplied, so
`translateKey(t, key)` centralizes that instead of every call site
remembering to pass one.
