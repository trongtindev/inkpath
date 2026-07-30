import { registerAction } from "@/lib/actions/registry";
import { useMachineSettingsUiStore } from "./store";

registerAction("machine.openSettings", () => {
  useMachineSettingsUiStore.getState().openSettingsDialog();
});
