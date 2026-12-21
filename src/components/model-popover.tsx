import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";

import { PromptInputButton } from "@/components/ai-elements/prompt-input";
import { ModelCommandMenu } from "@/components/model-command-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useModelSelection } from "@/hooks/use-model-selection";
import { ModelIcon } from "@/utils/provider-icons";

export function ModelPopover() {
  const { model, choices, selected } = useModelSelection();
  const variant = selected?.routes.find(
    (route) => route.id === model.id,
  )?.variant;
  const [open, setOpen] = useState(false);
  if (choices?.length === 0) {
    return (
      <span className="text-sm text-muted-foreground">
        Configure OpenCode Go or OpenRouter to chat.
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <PromptInputButton
          role="combobox"
          aria-expanded={open}
          variant="outline"
          className="justify-between gap-2"
          size="sm"
        >
          {selected && <ModelIcon model={selected} />}
          <span className="truncate">{model.name}</span>
          {model.provider && (
            <span className="text-xs text-muted-foreground">
              {model.provider}
              {variant && ` · ${variant}`}
            </span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
        </PromptInputButton>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0" align="start">
        <ModelCommandMenu handleClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
