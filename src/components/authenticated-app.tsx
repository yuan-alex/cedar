import { useQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { useEffect } from "react";

import { CedarSidebar } from "@/components/cedar-sidebar";
import { CommandMenu } from "@/components/command-menu";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import type { ModelChoice } from "@/server/utils/providers";
import { createQueryFn } from "@/utils/queries";
import { $model } from "@/utils/stores";

export function AuthenticatedApp() {
  const { data: models } = useQuery<ModelChoice[]>({
    queryKey: ["models"],
    queryFn: createQueryFn("/api/v1/models"),
  });

  useEffect(() => {
    if (!models) return;
    const saved = $model.get();
    const choice = models.find((m) =>
      m.routes.some((route) => route.id === saved.id),
    );
    if (choice) {
      const route = choice.routes.find((r) => r.id === saved.id);
      if (
        route &&
        (saved.name !== choice.name || saved.provider !== route.provider)
      ) {
        $model.set({
          id: route.id,
          name: choice.name,
          provider: route.provider,
        });
      }
    } else if (saved.id === "cedar/smart" && models[0]?.routes[0]) {
      const first = models[0].routes[0];
      $model.set({
        id: first.id,
        name: models[0].name,
        provider: first.provider,
      });
    } else {
      // A missing key must never silently move a saved selection to a paid provider.
      $model.set({ id: "", name: "Select model", provider: "" });
    }
  }, [models]);

  return (
    <SidebarProvider className="h-screen w-screen overflow-hidden">
      <CommandMenu canChangeModel={Boolean(models?.length)} />
      <CedarSidebar />
      <main className="flex-1 min-h-0 w-full overflow-auto">
        <SidebarTrigger className="fixed m-2 p-4" variant="outline" />
        <Outlet />
      </main>
    </SidebarProvider>
  );
}
