import { type ReactNode } from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "./AppSidebar";
import { AppTitleBar } from "./AppTitleBar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <AppTitleBar />
      <SidebarProvider className="min-h-0 flex-1">
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-4" />
            <span className="text-sm font-medium">InkPath</span>
          </header>
          <main className="flex flex-1 flex-col overflow-auto p-4">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
