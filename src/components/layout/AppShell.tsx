import { type ReactNode } from "react";
import { AppMenubar } from "./AppMenubar";
import { AppTitleBar } from "./AppTitleBar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <AppTitleBar />
      <AppMenubar />
      <main className="flex flex-1 flex-col overflow-auto p-4">{children}</main>
    </div>
  );
}
