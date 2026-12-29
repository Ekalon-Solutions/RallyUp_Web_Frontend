import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, onWheel, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md owner:h-12 owner:bg-transparent owner:text-[15px] border border-input bg-background px-3 py-0 text-base leading-normal text-foreground ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:[color-scheme:dark]",
          className
        )}
        ref={ref}
        onWheel={(e) => {
          if (type === "number") {
            (e.target as HTMLElement)?.blur()
            e.currentTarget?.blur()
          }
          onWheel?.(e)
        }}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }