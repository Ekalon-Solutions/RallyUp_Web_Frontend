"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { Icon } from "@/components/nav-icon"
import { menuContent, Notice, OtoButton } from "@/components/oto/oto-ui"
import { problem } from "@/components/owner/clubs/club-utils"
import { Pick } from "@/components/owner/clubs/pick"
import { Field, OwnerDialog, Spinner } from "@/components/owner/parts"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { apiClient, type NewsSource, type NewsTest } from "@/lib/api"
import { cn } from "@/lib/utils"
import { TYPES } from "./sources-tab"

const EVERY = [10, 15, 30, 60].map((n) => ({ value: String(n), label: `${n} minutes` }))
// The API checks the address properly.
const schema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80, "Use 80 characters or fewer"),
  url: z.string().trim().regex(/^(https?:\/\/)?[^\s/]+\.[^\s/]+/i, "Enter a web address, such as site.com/rss"),
  type: z.enum(["rss", "json"]),
  every: z.string(),
  sports: z.array(z.string()).min(1, "Choose at least one sport"),
})
type Values = z.infer<typeof schema>

function SportsPick({ value, options, onChange, error }: { value: string[]; options: { value: string; label: string }[]; onChange: (value: string[]) => void; error?: string }) {
  const chosen = options.filter((o) => value.includes(o.value)).map((o) => o.label).join(", ")
  return (
    <Field label="Sports it covers" error={error}>
      {(ids) => (
        <DropdownMenu>
          <DropdownMenuTrigger {...ids} type="button" className="flex h-12 w-full items-center justify-between gap-2 rounded-md border border-input px-3.5 text-left text-[15px] focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background">
            <span className={cn("truncate", !chosen && "text-muted-foreground")}>{chosen || "Choose sports"}</span>
            <Icon name="chev-down" className="size-[18px]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className={cn(menuContent, "w-[var(--radix-dropdown-menu-trigger-width)]")}>
            {options.map((o) => (
              <DropdownMenuCheckboxItem key={o.value} checked={value.includes(o.value)} onSelect={(e) => e.preventDefault()} onCheckedChange={(on) => onChange(on ? [...value, o.value] : value.filter((v) => v !== o.value))} className="h-10 cursor-pointer rounded-[10px] text-[15px]">{o.label}</DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </Field>
  )
}

/** Adds a source, or edits `source`. */
/** In a short window the result would stay behind the buttons. */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" })

export function SourceDialog({ source, sports, onClose, onSaved }: { source?: NewsSource; sports: { value: string; label: string }[]; onClose: () => void; onSaved: () => void }) {
  const { register, control, handleSubmit, trigger, getValues, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: source?.name ?? "", url: source?.url ?? "", type: source?.type ?? "rss", every: String(source?.everyMinutes ?? 15), sports: source?.sports ?? [] },
  })
  // A source that failed opens with the reason.
  const [test, setTest] = useState<NewsTest | null>(source?.problem ? { ok: false, message: source.problem } : null)
  const [testing, setTesting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const busy = isSubmitting || testing
  const clear = () => { setTest(null); setFailure(null) }

  const run = async () => {
    if (!(await trigger(["url", "type"]))) return
    clear()
    setTesting(true)
    const { url, type } = getValues()
    const res = await apiClient.testNewsSource({ url, type })
    setTesting(false)
    if (res.success && res.data) setTest(res.data)
    else setFailure(problem(res, "The test did not run. Try again."))
  }
  const save = async ({ every, ...values }: Values) => {
    setFailure(null)
    const res = await apiClient.saveNewsSource({ ...values, everyMinutes: Number(every) }, source?.id)
    if (!res.success) return setFailure(problem(res, "The connection dropped before it was saved. Try again."))
    toast.success(source ? `${values.name} saved.` : `${values.name} added. Its first stories arrive in about a minute.`)
    onSaved()
  }

  return (
    <OwnerDialog
      title={source ? `Edit ${source.name}` : "Add a news source"}
      description={<span className="text-muted-foreground">{source ? "Changes apply from the next fetch." : "Stories from this source go into every club’s feed after the first fetch."}</span>}
      busy={busy}
      onClose={onClose}
      onSubmit={handleSubmit(save)}
      footer={<>
        <OtoButton type="button" tone="secondary" disabled={busy} onClick={onClose}>Cancel</OtoButton>
        <OtoButton type="button" tone="secondary" disabled={busy} onClick={run}>{testing && <Spinner />}Test fetch</OtoButton>
        <OtoButton type="submit" disabled={busy || (!source && test?.ok === false)}>{isSubmitting && <Spinner />}{source ? "Save changes" : "Add source"}</OtoButton>
      </>}
    >
      <Field label="Name" error={errors.name?.message}>{(ids) => <Input {...ids} {...register("name")} disabled={busy} autoComplete="off" />}</Field>
      <Field label="Feed URL" error={errors.url?.message}>{(ids) => <Input {...ids} {...register("url", { onChange: clear })} disabled={busy} inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false} />}</Field>
      <Controller control={control} name="type" render={({ field }) => <Pick label="Type" value={field.value} options={TYPES} onChange={(v) => { field.onChange(v); clear() }} disabled={busy} />} />
      <Controller control={control} name="every" render={({ field }) => <Pick label="Fetch every" value={field.value} options={EVERY} onChange={field.onChange} disabled={busy} />} />
      <Controller control={control} name="sports" render={({ field }) => <SportsPick value={field.value} options={sports} onChange={field.onChange} error={errors.sports?.message} />} />
      <div role="status" className="empty:hidden">
        {test && <div ref={reveal}>{test.ok
          ? <Notice icon="check" tone="success" title={`Test fetch worked: ${test.titles.length} of ${test.total} ${test.total === 1 ? "story" : "stories"}`}>{test.titles.join(" · ")}</Notice>
          : <Notice icon="flag" tone="error" title="Couldn’t read this feed">{test.message}</Notice>}</div>}
      </div>
      {failure && <Notice role="alert" icon="alert" tone="error" title="That did not go through">{failure}</Notice>}
    </OwnerDialog>
  )
}
