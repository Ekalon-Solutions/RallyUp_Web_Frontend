"use client"

import { useCallback, useEffect, useState } from "react"
import type { ApiResponse } from "@/lib/api"

/** Loads page data. `fetcher` must be stable (module level or useCallback). A failed reload keeps what is on screen. */
export function useLoad<T>(fetcher: () => Promise<ApiResponse<T>>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    setError(null)
    const res = await fetcher()
    if (res.success && res.data) setData(res.data)
    else setError(res.message || res.error || "This page could not be loaded")
  }, [fetcher])
  useEffect(() => { load() }, [load])
  return { data, error, load }
}
