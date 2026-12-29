"use client"

import type React from "react"
import { useFormContext, type FieldPath } from "react-hook-form"
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { OtoFormValues } from "./oto-form-schema"
import { otoTheme } from "./oto-ui"

interface FieldProps {
  name: FieldPath<OtoFormValues>
  label: string
  hint?: React.ReactNode
  disabled?: boolean
  className?: string
}

export function TextField({ name, label, hint, className, rows, ...input }: FieldProps & Omit<React.ComponentProps<"input">, "name"> & { rows?: number }) {
  const { control } = useFormContext<OtoFormValues>()
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const value = String(field.value ?? "")
        return (
          <FormItem className={className}>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              {rows ? (
                <Textarea {...field} value={value} rows={rows} disabled={input.disabled} placeholder={input.placeholder} className="bg-card" />
              ) : (
                <Input {...input} {...field} value={value} disabled={input.disabled} className="bg-card" />
              )}
            </FormControl>
            {hint && <FormDescription className="text-xs">{hint}</FormDescription>}
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

export interface OptionGroup { label?: string; options: { value: string; label: string }[] }
export const plainOptions = (values: string[]): OptionGroup[] => [{ options: values.map((value) => ({ value, label: value })) }]

export function SelectField({ name, label, hint, disabled, className, placeholder, groups }: FieldProps & { placeholder?: string; groups: OptionGroup[] }) {
  const { control } = useFormContext<OtoFormValues>()
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <Select value={String(field.value ?? "")} onValueChange={field.onChange} disabled={disabled}>
            <FormControl>
              <SelectTrigger ref={field.ref} onBlur={field.onBlur} className="bg-card"><SelectValue placeholder={placeholder} /></SelectTrigger>
            </FormControl>
            <SelectContent className={otoTheme}>
              {groups.map((group, i) => (
                <SelectGroup key={group.label ?? i}>
                  {group.label && <SelectLabel>{group.label}</SelectLabel>}
                  {group.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
          {hint && <FormDescription className="text-xs">{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
