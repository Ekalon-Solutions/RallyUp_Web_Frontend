import { Controller, type Control } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { FEATURE_CONSTRAINT_KEY, type ClubFeatureKey } from "@/lib/clubFeatures"
import { limitLabel, type FeatureValues } from "./matrix-utils"

/** A feature's name, its limit where it has one, and its switch. */
export function FeatureRow({ feature, label, control, blocked }: { feature: ClubFeatureKey; label: string; control: Control<FeatureValues>; blocked: (key: ClubFeatureKey) => boolean }) {
  const limit = FEATURE_CONSTRAINT_KEY[feature]
  return (
    <li className="flex min-h-11 items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold leading-[22px]">{label}</p>
        {limit && <p className="text-[13px] leading-[18px] text-muted-foreground">{limitLabel(limit)}</p>}
      </div>
      {limit && (
        <Controller control={control} name={`limits.${limit}`} render={({ field, fieldState }) => (
          <Input {...field} onChange={(e) => field.onChange(e.target.value.replace(/\D/g, "").slice(0, 9))} inputMode="numeric" autoComplete="off" placeholder="No limit" aria-label={`${label}: ${limitLabel(limit)}`} aria-invalid={Boolean(fieldState.error)} className="w-24 shrink-0 owner:h-9 owner:text-sm" />
        )} />
      )}
      <Controller control={control} name={`flags.${feature}`} render={({ field }) => (
        <Switch checked={field.value} onCheckedChange={(on) => { if (on || !blocked(feature)) field.onChange(on) }} aria-label={label} />
      )} />
    </li>
  )
}
