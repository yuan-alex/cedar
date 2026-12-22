import { useStore } from "@nanostores/react";
import { useQuery } from "@tanstack/react-query";

import type { ModelChoice } from "@/server/utils/providers";
import { createQueryFn } from "@/utils/queries";
import { $model } from "@/utils/stores";

export function useModelSelection() {
  const model = useStore($model);
  const { data: choices } = useQuery<ModelChoice[]>({
    queryKey: ["models"],
    queryFn: createQueryFn("/api/v1/models"),
  });
  const selected = choices?.find((choice) =>
    choice.routes.some((route) => route.id === model.id),
  );
  return { model, choices, selected };
}
