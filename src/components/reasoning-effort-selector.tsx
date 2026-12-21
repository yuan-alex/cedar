import { useStore } from "@nanostores/react";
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
import {
  effortLabels,
  reasoningProfile,
  resolveEffort,
} from "@/utils/reasoning";
import { $model, $reasoningEfforts } from "@/utils/stores";

export function ReasoningEffortSelector() {
  const { id } = useStore($model);
  const saved = useStore($reasoningEfforts);
  const profile = reasoningProfile(id);
  if (!profile) return null;

  const effort = resolveEffort(id, saved[id]);
  const label = effort ? effortLabels[effort] : "Default";
  const options = profile.defaultEffort
    ? profile.efforts
    : [undefined, ...profile.efforts];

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
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option ?? "default"}
            checked={effort === option}
            onCheckedChange={() => $reasoningEfforts.setKey(id, option)}
          >
            {option ? effortLabels[option] : "Default"}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
