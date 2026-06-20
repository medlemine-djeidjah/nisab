import * as React from "react";

import { cn } from "@/lib/utils";

/** Minimal determinate progress bar. `value` is a 0–100 percentage. */
export function Progress({
  value,
  indicatorClassName,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  value: number;
  indicatorClassName?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-secondary",
        className,
      )}
      {...props}
    >
      <div
        className={cn("h-full rounded-full bg-primary transition-all", indicatorClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
