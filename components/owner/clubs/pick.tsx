import { Field } from "@/components/owner/parts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

/** A labelled select. */
export function Pick({ label, hint, error, value, options, onChange, placeholder, disabled, className }: { label: string; hint?: string; error?: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void; placeholder?: string; disabled?: boolean; className?: string }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(props) => (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger {...props}><SelectValue placeholder={placeholder} /></SelectTrigger>
          <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
        </Select>
      )}
    </Field>
  )
}
