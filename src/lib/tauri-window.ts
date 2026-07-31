import { getCurrentWindow } from "@tauri-apps/api/window";

export interface AppWindowState {
  isMaximized: boolean;
  isFullscreen: boolean;
}

export async function getAppWindowState(): Promise<AppWindowState> {
  const appWindow = getCurrentWindow();
  const [isMaximized, isFullscreen] = await Promise.all([
    appWindow.isMaximized(),
    appWindow.isFullscreen(),
  ]);
  return { isMaximized, isFullscreen };
}

export async function minimizeWindow(): Promise<void> {
  await getCurrentWindow().minimize();
}

export async function toggleMaximizeWindow(): Promise<void> {
  const appWindow = getCurrentWindow();

  if (await appWindow.isFullscreen()) {
    await appWindow.setFullscreen(false);
    return;
  }

  await appWindow.toggleMaximize();
}

export async function closeWindow(): Promise<void> {
  await getCurrentWindow().close();
}

export async function onAppWindowChanged(onChange: () => void): Promise<() => void> {
  const appWindow = getCurrentWindow();
  const unlistenResize = await appWindow.onResized(() => onChange());
  const unlistenFocus = await appWindow.onFocusChanged(({ payload: focused }) => {
    if (focused) onChange();
  });

  return () => {
    unlistenResize();
    unlistenFocus();
  };
}
