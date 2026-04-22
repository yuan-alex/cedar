import { useStore } from "@nanostores/react";
import { useQuery } from "@tanstack/react-query";
import { Plug } from "lucide-react";
import { useMemo } from "react";

import { PromptInputButton } from "@/components/ai-elements/prompt-input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { $mcpSelectedServers } from "@/utils/stores";

export function McpSelector() {
  const selectedServersCsv = useStore($mcpSelectedServers) || "";
  const selectedServers = useMemo(
    () => selectedServersCsv.split(",").filter(Boolean),
    [selectedServersCsv],
  );
  const { data: availableServers = [] } = useQuery({
    queryKey: ["availableMcpServers"],
    queryFn: async () => {
      const res = await fetch("/api/v1/mcp/servers");
      const data: string[] = await res.json();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const setAll = (enabled: boolean) => {
    if (enabled) {
      $mcpSelectedServers.set(availableServers.join(","));
    } else {
      $mcpSelectedServers.set("");
    }
  };

  const toggleServer = (name: string, enabled: boolean) => {
    const next = new Set(selectedServers);
    if (enabled) next.add(name);
    else next.delete(name);
    $mcpSelectedServers.set(Array.from(next).join(","));
  };

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <PromptInputButton variant="outline" aria-label="Connectors">
              <Plug className="size-4" />
            </PromptInputButton>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <p>
            Connectors
            {selectedServers.length ? ` (${selectedServers.length})` : ""}
          </p>
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent className="w-64" align="start">
        <DropdownMenuLabel>Manage connections</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availableServers.length === 0 ? (
          <div className="px-2 py-1.5 text-sm text-muted-foreground">
            No connections available
          </div>
        ) : (
          <>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                setAll(true);
              }}
            >
              Enable all
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                setAll(false);
              }}
              data-variant="destructive"
            >
              Disable all
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {availableServers.map((name) => {
              const isEnabled = selectedServers.includes(name);
              return (
                <DropdownMenuItem
                  key={name}
                  onSelect={(e) => {
                    e.preventDefault();
                    toggleServer(name, !isEnabled);
                  }}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="truncate pr-2 leading-none">{name}</span>
                  <div className="shrink-0">
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(checked) =>
                        toggleServer(name, !!checked)
                      }
                    />
                  </div>
                </DropdownMenuItem>
              );
            })}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
