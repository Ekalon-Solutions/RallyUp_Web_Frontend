/** "Chrome on macOS" from a User-Agent string; undefined when there is none. */
export function deviceLabel(ua?: string | null): string | undefined {
  if (!ua) return undefined
  const browser = /Edg/.test(ua) ? "Edge" : /OPR|Opera/.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : undefined
  const system = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : undefined
  if (browser && system) return `${browser} on ${system}`
  return browser ?? system ?? ua.split(/[\s/]/)[0]
}
