import { isTauri } from "@/lib/platform";

let windowModule: typeof import("@tauri-apps/api/window") | null = null;

async function loadWindowModule() {
  if (!windowModule) {
    windowModule = await import("@tauri-apps/api/window");
  }
  return windowModule;
}

async function getAppWindow() {
  const mod = await loadWindowModule();
  return mod.getCurrentWindow();
}

export interface AppWindowState {
  isMaximized: boolean;
  isFullscreen: boolean;
}

export async function getAppWindowState(): Promise<AppWindowState> {
  if (!isTauri()) return { isMaximized: false, isFullscreen: false };
  const appWindow = await getAppWindow();
  const [isMaximized, isFullscreen] = await Promise.all([
    appWindow.isMaximized(),
    appWindow.isFullscreen(),
  ]);
  return { isMaximized, isFullscreen };
}

export async function minimizeWindow(): Promise<void> {
  if (!isTauri()) return;
  const appWindow = await getAppWindow();
  await appWindow.minimize();
}

export async function toggleMaximizeWindow(): Promise<void> {
  if (!isTauri()) return;
  const appWindow = await getAppWindow();

  if (await appWindow.isFullscreen()) {
    await appWindow.setFullscreen(false);
    return;
  }

  await appWindow.toggleMaximize();
}

export async function closeWindow(): Promise<void> {
  if (!isTauri()) return;
  const appWindow = await getAppWindow();
  await appWindow.close();
}

export async function onAppWindowChanged(onChange: () => void): Promise<() => void> {
  if (!isTauri()) return () => {};

  const appWindow = await getAppWindow();
  const unlistenResize = await appWindow.onResized(() => onChange());
  const unlistenFocus = await appWindow.onFocusChanged(({ payload: focused }) => {
    if (focused) onChange();
  });

  return () => {
    unlistenResize();
    unlistenFocus();
  };
}
