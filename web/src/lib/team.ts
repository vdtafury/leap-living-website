import type { TeamGroup } from '@/data/content-defaults'

/** Pure helpers for the About page's Meet the Team section (D-57, D-66). */

/** Two letters for a member without a photo yet: "Sara Al Mansoori" -> "SM". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''
  const first = words[0][0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** Bio text as paragraphs (editors separate them with line breaks). */
export function bioParagraphs(bio: string): string[] {
  return bio
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
}

/** Comma- (or slash / bullet / semicolon) separated languages -> clean unique pills. */
export function parseLanguages(raw: string | null | undefined): string[] {
  if (!raw) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[,/|;•\n]+/)) {
    const label = part.trim()
    if (!label) continue
    const key = label.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(label)
  }
  return out
}

/** Members that can be shown: a name is the minimum (the admin requires one anyway). */
export function visibleMembers<T extends { name: string }>(members: readonly T[]): T[] {
  return members.filter((m) => m.name.trim().length > 0)
}

/**
 * Splits visible team members into the client's 3-tier hierarchy (D-66):
 * 1. leadership (Executive / CEO — centered top row, optional if Mohab is shown above)
 * 2. management (Management Team — centered 3-column row)
 * 3. sales (Sales Team — interactive flip cards showing experience & languages)
 * Legacy members without a group default to management.
 */
export function groupTeamMembers<T extends { name: string; group?: TeamGroup }>(
  members: readonly T[],
): { leadership: T[]; management: T[]; sales: T[] } {
  const leadership: T[] = []
  const management: T[] = []
  const sales: T[] = []
  for (const member of visibleMembers(members)) {
    if (member.group === 'leadership') leadership.push(member)
    else if (member.group === 'sales') sales.push(member)
    else management.push(member)
  }
  return { leadership, management, sales }
}

/**
 * Responsive sources for a team photo. Uploaded photos (/media/<id>.webp) also exist as an
 * 800 px copy (media module), so cards can use the small one.
 */
export function mediaPhotoSources(src: string): { src: string; srcSet?: string } | null {
  const media = /^\/media\/([A-Za-z0-9-]+)\.webp$/.exec(src)
  return media ? { src, srcSet: `/media/${media[1]}-800.webp 800w, ${src} 1600w` } : null
}
