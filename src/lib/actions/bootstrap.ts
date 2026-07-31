/**
 * Imported once (see `src/main.tsx`) purely for side effects: each import
 * below runs a feature's `actions.ts`, which calls `registerAction` to wire
 * up its own action id(s). This is the one place that lists which features
 * participate in the action pipeline - it does not know *how* any of them
 * handle their actions, only that they do.
 */
import "@/lib/machine/actions";
import "@/lib/document/actions";
import "@/lib/editor/actions";
import "@/lib/preferences/actions";
import "@/lib/overlay/actions";
