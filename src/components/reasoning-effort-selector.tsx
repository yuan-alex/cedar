import { useStore } from "@nanostores/react";
import { useQuery } from "@tanstack/react-query";
import { Brain } from "lucide-react";

import { PromptInputButton } from "@/components/ai-elements/prompt-input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ICedarModel } from "@/server/utils/providers";
import { createQueryFn } from "@/utils/queries";
import { $model, $reasoningEffort, type ReasoningEffort } from "@/utils/stores";

const OPTIONS: { value: ReasoningEffort; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "minimal", label: "Minimal" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export function ReasoningEffortSelector() {
  const model = useStore($model);
  const effort = useStore($reasoningEffort);

  const { data: models }: { data: ICedarModel[] | undefined } = useQuery({
    queryKey: ["models"],
    queryFn: createQueryFn("/api/v1/models"),
  });

  const current = models?.find((m) => m.id === model.id);
  if (!current?.reasoning) return null;

  const label = OPTIONS.find((o) => o.value === effort)?.label ?? "Medium";

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <PromptInputButton variant="outline" aria-label="Reasoning effort">
              <Brain className="size-4" />
              <span>{label}</span>
            </PromptInputButton>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <p>Reasoning effort: {label}</p>
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start">
        {OPTIONS.map((opt) => (
          <DropdownMenuCheckboxItem
            key={opt.value}
            checked={effort === opt.value}
            onCheckedChange={() => $reasoningEffort.set(opt.value)}
          >
            {opt.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
