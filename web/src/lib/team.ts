import type { TeamGroup, TeamMember } from '@/data/content-defaults'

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
 * 1. leadership ("Executive" entries; shown first in the Management Team, since the top row
 *    of Meet the Team is the CEO from the About page's Leadership content, D-67)
 * 2. management (Management Team)
 * 3. sales (Sales Team)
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
 * Splits a group into rows of at most `max`, as even as possible (owner D-67: any number of
 * agents). 5 -> 3 + 2, 6 -> 3 + 3, 7 -> 4 + 3, 9 -> 3 + 3 + 3, 10 -> 4 + 3 + 3.
 */
export function chunkRows<T>(items: readonly T[], max: number): T[][] {
  if (items.length === 0) return []
  const rows = Math.ceil(items.length / Math.max(1, max))
  const base = Math.floor(items.length / rows)
  const extra = items.length % rows
  const out: T[][] = []
  let start = 0
  for (let r = 0; r < rows; r++) {
    const size = base + (r < extra ? 1 : 0)
    out.push(items.slice(start, start + size))
    start += size
  }
  return out
}

/**
 * The About page's Leadership content (the CEO) as a team member, so row 1 uses the same
 * portrait card as everyone else (D-67): the badge line is the experience, the paragraphs
 * are the bio.
 */
export function leadershipMember(lead: {
  name: string
  role: string
  badge?: string
  photo?: string
  paragraphs?: string[]
  languages?: string
  brn?: string
  email?: string
  linkedin?: string
}): TeamMember {
  return {
    group: 'leadership',
    name: lead.name,
    role: lead.role,
    photo: lead.photo ?? '',
    experience: lead.badge ?? '',
    languages: lead.languages ?? '',
    bio: (lead.paragraphs ?? [])
      .map((p) => p.trim())
      .filter(Boolean)
      .join('\n'),
    brn: lead.brn ?? '',
    email: lead.email ?? '',
    linkedin: lead.linkedin ?? '',
  }
}

/** Whether a card has anything to reveal on hover / tap (experience, languages, BRN, bio, links). */
export function hasMemberDetails(member: {
  experience?: string
  languages?: string
  brn?: string
  bio?: string
  email?: string
  linkedin?: string
}): boolean {
  return Boolean(
    member.experience?.trim() ||
    parseLanguages(member.languages).length > 0 ||
    member.brn?.trim() ||
    member.bio?.trim() ||
    member.email?.trim() ||
    member.linkedin?.trim(),
  )
}

/**
 * Responsive sources for a team photo. Uploaded photos (/media/<id>.webp) also exist as an
 * 800 px copy (media module), so cards can use the small one.
 */
export function mediaPhotoSources(src: string): { src: string; srcSet?: string } | null {
  const media = /^\/media\/([A-Za-z0-9-]+)\.webp$/.exec(src)
  return media ? { src, srcSet: `/media/${media[1]}-800.webp 800w, ${src} 1600w` } : null
}
