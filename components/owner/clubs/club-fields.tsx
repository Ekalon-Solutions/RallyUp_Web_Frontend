import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"
import { CountryCodeSelect } from "@/components/country-code-select"
import { Field, SectionTitle } from "@/components/owner/parts"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { digits, type ClubValues } from "./club-utils"

type InputProps = Pick<React.ComponentProps<typeof Input>, "type" | "inputMode" | "placeholder" | "autoComplete" | "min" | "max">

/** A labelled box bound to the form. */
export function TextField<T extends FieldValues>({ control, name, label, hint, format, multiline, ...input }: { control: Control<T>; name: FieldPath<T>; label: string; hint?: React.ReactNode; format?: (value: string) => string; multiline?: boolean } & InputProps) {
  const Box = (multiline ? Textarea : Input) as typeof Input
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} hint={hint} error={fieldState.error?.message}>
          {(props) => <Box autoComplete="off" {...input} {...props} {...field} onChange={(e) => field.onChange(format ? format(e.target.value) : e.target.value)} />}
        </Field>
      )}
    />
  )
}

/** Country code and number side by side. */
export function PhoneField<T extends FieldValues>({ control, name, codeName, label, hint }: { control: Control<T>; name: FieldPath<T>; codeName: FieldPath<T>; label: string; hint?: string }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} hint={hint} error={fieldState.error?.message}>
          {(props) => (
            <div className="flex gap-2">
              <Controller control={control} name={codeName} render={({ field: code }) => (
                <div role="group" aria-label={`${label}: country code`} className="shrink-0"><CountryCodeSelect value={code.value} onValueChange={code.onChange} className="w-24" /></div>
              )} />
              <Input {...props} {...field} onChange={(e) => field.onChange(digits(e.target.value))} type="tel" inputMode="numeric" autoComplete="off" className="min-w-0 flex-1" />
            </div>
          )}
        </Field>
      )}
    />
  )
}

export const grid = "grid gap-3.5 sm:grid-cols-2"

/** Club, contact and address: the same in the create and edit pop-ups. `phone` replaces the plain number box. */
export function ClubFields({ control, slugHint, phone }: { control: Control<ClubValues>; slugHint: React.ReactNode; phone?: React.ReactNode }) {
  return (
    <>
      <SectionTitle>Club</SectionTitle>
      <div className={grid}>
        <TextField control={control} name="name" label="Club name" />
        <TextField control={control} name="slug" label="Slug" hint={slugHint} />
        <TextField control={control} name="website" label="Website" type="url" />
        <TextField control={control} name="description" label="Description" multiline />
      </div>
      <SectionTitle>Contact and address</SectionTitle>
      <div className={grid}>
        <TextField control={control} name="contactEmail" label="Contact email" type="email" />
        {phone ?? <TextField control={control} name="contactPhone" label="Contact phone" type="tel" inputMode="numeric" format={digits} hint="Number without the country code, 9 to 15 digits." />}
        <TextField control={control} name="address.street" label="Street" />
        <TextField control={control} name="address.city" label="City" />
        <TextField control={control} name="address.state" label="State" />
        <TextField control={control} name="address.zipCode" label="ZIP code" />
        <TextField control={control} name="address.country" label="Country" />
      </div>
    </>
  )
}
