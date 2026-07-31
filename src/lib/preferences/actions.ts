import { registerAction } from "@/lib/actions/registry";
import { usePreferencesUiStore } from "./store";

registerAction("preferences.open", () => {
  usePreferencesUiStore.getState().openPreferencesDialog();
});
