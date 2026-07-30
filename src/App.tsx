import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <AppShell>
      <div className="grid flex-1 grid-cols-2 gap-4">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Import an SVG to preview the plotter path here.
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Output</CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            <Tabs defaultValue="gcode" className="flex h-full flex-col">
              <TabsList>
                <TabsTrigger value="gcode">GCode</TabsTrigger>
                <TabsTrigger value="log">Log</TabsTrigger>
              </TabsList>
              <TabsContent value="gcode" className="flex-1">
                <ScrollArea className="h-full rounded-md border p-2 font-mono text-xs text-muted-foreground">
                  ; GCode output will appear here
                </ScrollArea>
              </TabsContent>
              <TabsContent value="log" className="flex-1">
                <ScrollArea className="h-full rounded-md border p-2 text-xs text-muted-foreground">
                  No messages yet.
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
      <Toaster />
    </AppShell>
  );
}

export default App;
