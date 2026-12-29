import { cn } from "@/lib/utils"

/** A Figma icon from public/icons/nav, tinted with the current text colour. */
export function navIcon(file: string) {
  const mask = `url(/icons/nav/${file}.svg) center / contain no-repeat`
  return function NavIcon({ className }: { className?: string }) {
    return <span aria-hidden className={cn("inline-block size-4 shrink-0 bg-current", className)} style={{ mask, WebkitMask: mask }} />
  }
}
