import { useStore } from "@nanostores/react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronRight, Zap } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ModelChoice, ModelRoute } from "@/server/utils/providers";
import { ModelIcon } from "@/utils/provider-icons";
import { createQueryFn } from "@/utils/queries";
import { $model } from "@/utils/stores";

export function ModelCommandMenu(props: { handleClose: () => void }) {
  const model = useStore($model);
  const isMobile = useIsMobile();

  const [pending, setPending] = useState<ModelChoice | null>(null);
  const { data: models } = useQuery<ModelChoice[]>({
    queryKey: ["models"],
    queryFn: createQueryFn("/api/v1/models"),
  });

  function select(choice: ModelChoice, route: ModelRoute) {
    $model.set({ id: route.id, name: choice.name, provider: route.provider });
    props.handleClose();
  }

  if (pending) {
    return (
      <Command
        key="providers"
        defaultValue={
          pending.routes.find((r) => r.id === model.id)?.id ?? pending.id
        }
      >
        <button
          type="button"
          className="flex items-center gap-2 border-b p-3 text-sm font-medium hover:bg-accent"
          onClick={() => setPending(null)}
        >
          <ArrowLeft className="size-4" /> {pending.name}
        </button>
        <CommandInput
          placeholder="Choose provider or variant..."
          autoFocus={!isMobile}
        />
        <CommandList>
          <CommandGroup>
            {pending.routes.map((route) => (
              <CommandItem
                key={route.id}
                value={route.id}
                keywords={[route.provider, route.variant ?? ""]}
                onSelect={() => select(pending, route)}
              >
                {route.provider}
                {route.variant && (
                  <Badge variant="outline">{route.variant}</Badge>
                )}
                {route.id === model.id && <Check className="size-4" />}
                <span className="ml-auto text-xs text-muted-foreground">
                  {route.id.startsWith("opencode-go:")
                    ? "Subscription"
                    : "API billing"}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandEmpty>No provider found.</CommandEmpty>
        </CommandList>
      </Command>
    );
  }

  const current = models?.find((choice) =>
    choice.routes.some((r) => r.id === model.id),
  );
  return (
    <Command key="models" defaultValue={current?.id}>
      <CommandInput placeholder="Search models..." autoFocus={!isMobile} />
      <CommandList>
        <CommandEmpty>No model found.</CommandEmpty>
        <CommandGroup>
          {models?.map((choice) => (
            <CommandItem
              key={choice.id}
              className="min-h-10 gap-2"
              value={choice.id}
              keywords={[
                choice.name,
                ...choice.routes.map((r) => [r.provider, r.variant].join(" ")),
              ]}
              onSelect={() => {
                const [first, second] = choice.routes;
                if (second) setPending(choice);
                else if (first) select(choice, first);
              }}
            >
              <ModelIcon model={choice} />
              <div>
                <p className={choice.experimental ? "text-blue-500" : ""}>
                  {choice.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {[
                    ...new Set(choice.routes.map((route) => route.provider)),
                  ].join(" · ")}
                </p>
                {choice.description && (
                  <p className="text-xs text-muted-foreground">
                    {choice.description}
                  </p>
                )}
              </div>
              <div className="grow" />
              {choice.routes.some((route) => route.variant === "Fast") && (
                <Badge variant="outline">Fast</Badge>
              )}
              {choice.fast && (
                <Badge variant="outline">
                  <Zap className="text-yellow-500" />
                </Badge>
              )}
              {choice === current && <Check className="size-4" />}
              {choice.routes.length > 1 && <ChevronRight className="size-4" />}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
