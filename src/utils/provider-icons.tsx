import { BotIcon } from "lucide-react";
import { useState } from "react";

import type { ICedarModel } from "@/server/utils/providers";

const providerIcons: Record<string, string> = {
  openrouter: "openrouter",
};

export function ModelIcon({ model }: { model: ICedarModel }) {
  const [failedIcon, setFailedIcon] = useState<string>();
  const provider = model.id.split(":")[0] ?? "";
  const icon = model.icon ?? providerIcons[provider];
  if (!icon || icon === failedIcon) {
    return <BotIcon className="size-4 shrink-0" aria-hidden="true" />;
  }

  return (
    <img
      src={`/images/provider-icons/${icon}.svg`}
      alt=""
      className="size-4 shrink-0 dark:invert"
      onError={() => setFailedIcon(icon)}
    />
  );
}
