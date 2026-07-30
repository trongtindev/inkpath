import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <AppShell>
      <Card className="flex flex-1 flex-col">
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Import an SVG to preview the plotter path here.
        </CardContent>
      </Card>
      <Toaster />
    </AppShell>
  );
}

export default App;
