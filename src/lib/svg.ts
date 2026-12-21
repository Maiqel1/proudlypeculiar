import { useId } from "react";

export function useSvgIds() {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (name: string) => `${name}-${base}`;
}
