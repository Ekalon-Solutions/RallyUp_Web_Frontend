import { cn } from "@/lib/utils"

/** A Figma icon from public/icons/nav, tinted with the current text colour. */
export function Icon({ name, className }: { name: string; className?: string }) {
  const mask = `url(/icons/nav/${name}.svg) center / contain no-repeat`
  return <span aria-hidden className={cn("inline-block size-4 shrink-0 bg-current", className)} style={{ mask, WebkitMask: mask }} />
}
