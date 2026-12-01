import type { prisma } from '@/server/db'
import { DEFAULT_ABOUT } from '@/data/content-defaults'
import { DOCUMENTS, type DocumentKey } from '../domain/registry'

/** First start: the current site text becomes the published version of every document. */
export async function seedContent(db: Pick<typeof prisma, 'contentDocument'>): Promise<number> {
  let created = 0
  for (const key of Object.keys(DOCUMENTS) as DocumentKey[]) {
    if (!DOCUMENTS[key].seedPublished) continue
    if (await db.contentDocument.findUnique({ where: { key } })) continue
    const json = JSON.stringify(DOCUMENTS[key].defaults)
    await db.contentDocument.create({
      data: { key, draft: json, published: json, publishedAt: new Date() },
    })
    created++
  }
  return created
}

/**
 * D-66 / D-67: the client-supplied team members ship in the defaults, but databases saved
 * before then hold an About page with an empty team. Fills an empty (or missing) team in the
 * saved draft and published copies. Called once per database (see seedTeamDefaults in
 * server/bootstrap.ts), so a team an editor empties on purpose later stays empty.
 */
export async function seedTeamMembers(
  db: Pick<typeof prisma, 'contentDocument'>,
): Promise<boolean> {
  const row = await db.contentDocument.findUnique({ where: { key: 'about' } })
  if (!row) return false
  const fill = (json: string | null): string | null => {
    if (!json) return json
    try {
      const value = JSON.parse(json) as { team?: { members?: unknown } }
      if (!value || typeof value !== 'object') return json
      const members = value.team?.members
      if (Array.isArray(members) && members.length > 0) return json
      return JSON.stringify({
        ...value,
        team: {
          title: DEFAULT_ABOUT.team.title,
          intro: DEFAULT_ABOUT.team.intro,
          ...(value.team ?? {}),
          members: DEFAULT_ABOUT.team.members.map((m) => ({ ...m })),
        },
      })
    } catch {
      return json
    }
  }
  const draft = fill(row.draft) ?? row.draft
  const published = fill(row.published)
  if (draft === row.draft && published === row.published) return false
  await db.contentDocument.update({ where: { key: 'about' }, data: { draft, published } })
  return true
}
