import { registerAction } from "@/lib/actions/registry";
import { usePageSetupUiStore } from "./store";

registerAction("pageSetup.open", () => {
  usePageSetupUiStore.getState().openPageSetupDialog();
});
