import { beforeAll, describe, expect, it, vi } from 'vitest'

await vi.hoisted(async () => {
  const { useTestEnvironment } = await import('@/test/env')
  useTestEnvironment()
})

import { ensureReady, seedTeamDefaults } from '@/server/bootstrap'
import { prisma } from '@/server/db'
import {
  DEFAULT_ABOUT,
  DEFAULT_HOME,
  DEFAULT_PRIVACY,
  DEFAULT_SETTINGS,
  DEFAULT_TERMS,
} from '@/data/content-defaults'
import { ForbiddenError } from '@/modules/authorization'
import {
  discardDraft,
  getContentForEditing,
  getPublishedContent,
  getPublishedLegalDocument,
  listRevisions,
  parseDocument,
  publishContent,
  restoreRevision,
  saveDraft,
  withDefaults,
} from '@/modules/content'
import { editor, nobody } from '@/test/actors'

beforeAll(async () => {
  await ensureReady()
})

describe('section registry', () => {
  it('keeps services saved before the icon and intro fields existed (D-48)', () => {
    const old = structuredClone(DEFAULT_HOME) as Record<string, unknown>
    old.services = {
      title: 'End-to-End Real Estate Advisory',
      linkLabel: 'Explore Full Service Scope',
      linkHref: '/about#services',
      items: [{ title: 'Real Estate Consultancy', desc: 'Old text', featured: true, tag: 'Core' }],
    }
    const parsed = parseDocument('home', withDefaults(DEFAULT_HOME, old))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.data.services.items[0].icon).toBe('auto')
    expect(parsed.data.services.items[0].title).toBe('Real Estate Consultancy')
    expect(parsed.data.services.intro).toBe(DEFAULT_HOME.services.intro)
  })

  it('rejects an unknown service icon', () => {
    const bad = structuredClone(DEFAULT_HOME)
    bad.services.items[0].icon = 'rocket'
    expect(parseDocument('home', bad).ok).toBe(false)
  })

  it('accepts the current site text', () => {
    expect(parseDocument('home', DEFAULT_HOME).ok).toBe(true)
    expect(parseDocument('about', DEFAULT_ABOUT).ok).toBe(true)
    expect(parseDocument('settings', DEFAULT_SETTINGS).ok).toBe(true)
  })

  it('refuses script links, over-long text and missing fields', () => {
    const evil = structuredClone(DEFAULT_HOME)
    evil.hero.primaryCta.href = 'javascript:alert(1)'
    expect(parseDocument('home', evil).ok).toBe(false)
    const long = structuredClone(DEFAULT_HOME)
    long.hero.titleLine1 = 'x'.repeat(500)
    expect(parseDocument('home', long).ok).toBe(false)
    expect(parseDocument('home', { hero: {} }).ok).toBe(false)
  })

  it('fills fields added later from the defaults', () => {
    const merged = withDefaults(DEFAULT_HOME, { hero: { titleLine1: 'Changed' } })
    expect(merged.hero.titleLine1).toBe('Changed')
    expect(merged.hero.titleLine2).toBe(DEFAULT_HOME.hero.titleLine2)
  })
})

describe('Meet the Team (D-57)', () => {
  const member = {
    name: 'Test Person',
    role: 'Property Consultant',
    photo: '/media/0b5c2c4e-1111-4a5e-9c55-7d0f0a1b2c3d.webp',
    bio: 'First paragraph.\nSecond paragraph.',
    brn: '12345',
    email: 'person@example.com',
    linkedin: 'https://www.linkedin.com/in/test-person',
  }
  const withTeam = (members: unknown[]) => {
    const about = structuredClone(DEFAULT_ABOUT) as Record<string, unknown>
    about.team = { ...DEFAULT_ABOUT.team, members }
    return about
  }

  it('ships with the client-supplied Management Team members', () => {
    expect(DEFAULT_ABOUT.team.members.map((m) => m.name)).toEqual([
      'Cynthia San Jose',
      'Pallavi Biju',
    ])
    expect(DEFAULT_ABOUT.team.title).toBe('Meet the Team')
  })

  it('gives About pages saved before the section existed the default team', () => {
    const old: Partial<typeof DEFAULT_ABOUT> = structuredClone(DEFAULT_ABOUT)
    delete old.team
    const parsed = parseDocument('about', withDefaults(DEFAULT_ABOUT, old))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.data.team.members).toEqual(DEFAULT_ABOUT.team.members)
  })

  it('accepts a full member and one with only a name', () => {
    const minimal = { ...member, role: '', photo: '', bio: '', brn: '', email: '', linkedin: '' }
    const parsed = parseDocument('about', withTeam([member, minimal]))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.data.team.members[0].photo).toBe(member.photo)
  })

  it('only takes photos the site serves itself', () => {
    for (const photo of [
      'https://evil.example/x.jpg',
      'javascript:alert(1)',
      '/media/../secret.webp',
      '//evil.example/x.webp',
      '/uploads/x.webp',
    ]) {
      expect(parseDocument('about', withTeam([{ ...member, photo }])).ok, photo).toBe(false)
    }
    expect(parseDocument('about', withTeam([{ ...member, photo: '/images/a.jpg' }])).ok).toBe(true)
  })

  it('requires a name, allows an optional job title, and checks the email and LinkedIn link', () => {
    expect(parseDocument('about', withTeam([{ ...member, name: ' ' }])).ok).toBe(false)
    expect(parseDocument('about', withTeam([{ ...member, role: '' }])).ok).toBe(true)
    expect(parseDocument('about', withTeam([{ ...member, email: 'nope' }])).ok).toBe(false)
    expect(
      parseDocument('about', withTeam([{ ...member, linkedin: 'javascript:alert(1)' }])).ok,
    ).toBe(false)
    expect(parseDocument('about', withTeam([{ ...member, bio: 'x'.repeat(1201) }])).ok).toBe(false)
  })

  it('caps the team at 30 people', () => {
    expect(parseDocument('about', withTeam(Array(30).fill(member))).ok).toBe(true)
    expect(parseDocument('about', withTeam(Array(31).fill(member))).ok).toBe(false)
  })

  it('supports team groups, sales experience/languages, leadership photo, and upgrades legacy members (D-66)', () => {
    const legacyParsed = parseDocument('about', withTeam([member]))
    expect(legacyParsed.ok).toBe(true)
    if (legacyParsed.ok) {
      expect(legacyParsed.data.team.members[0].group).toBe('management')
      expect(legacyParsed.data.team.members[0].experience).toBe('')
      expect(legacyParsed.data.team.members[0].languages).toBe('')
    }

    const salesMember = {
      ...member,
      group: 'sales',
      experience: '8+ years in Dubai luxury real estate',
      languages: 'English, Arabic, Russian',
    }
    const about = withTeam([salesMember]) as Record<string, unknown>
    about.leadership = {
      ...DEFAULT_ABOUT.leadership,
      photo: '/media/0b5c2c4e-2222-4a5e-9c55-7d0f0a1b2c3d.webp',
    }
    const parsed = parseDocument('about', about)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.data.leadership.photo).toBe('/media/0b5c2c4e-2222-4a5e-9c55-7d0f0a1b2c3d.webp')
      expect(parsed.data.team.members[0].group).toBe('sales')
      expect(parsed.data.team.members[0].experience).toBe('8+ years in Dubai luxury real estate')
      expect(parsed.data.team.members[0].languages).toBe('English, Arabic, Russian')
    }
  })
})

describe('shipped team members on an older database (D-67)', () => {
  const teamOf = async () => {
    const row = await prisma.contentDocument.findUniqueOrThrow({ where: { key: 'about' } })
    const names = (json: string | null) =>
      json ? (JSON.parse(json).team.members as { name: string }[]).map((m) => m.name) : null
    return { draft: names(row.draft), published: names(row.published) }
  }

  it('fills an empty saved team once, and a team emptied later stays empty', async () => {
    // An About page saved before the team shipped: empty team, and the one-off not run yet.
    const old = structuredClone(DEFAULT_ABOUT)
    old.team.members = []
    const json = JSON.stringify(old)
    await prisma.contentDocument.update({
      where: { key: 'about' },
      data: { draft: json, published: json },
    })
    await prisma.auditLog.deleteMany({ where: { action: 'system.team_seeded' } })

    expect(await seedTeamDefaults()).toBe(true)
    const shipped = DEFAULT_ABOUT.team.members.map((m) => m.name)
    expect(await teamOf()).toEqual({ draft: shipped, published: shipped })
    expect(await seedTeamDefaults()).toBe(false)

    // An editor removes everyone and publishes: nobody is added back.
    const empty = structuredClone(DEFAULT_ABOUT)
    empty.team.members = []
    expect((await saveDraft(editor(), 'about', empty)).ok).toBe(true)
    expect((await publishContent(editor(), 'about')).ok).toBe(true)
    expect(await seedTeamDefaults()).toBe(false)
    expect(await teamOf()).toEqual({ draft: [], published: [] })
    expect((await getPublishedContent('about')).team.members).toEqual([])
  })

  it('leaves a team that already has people alone', async () => {
    const withPeople = structuredClone(DEFAULT_ABOUT)
    withPeople.team.members = [{ ...DEFAULT_ABOUT.team.members[0], name: 'Kept Person' }]
    const json = JSON.stringify(withPeople)
    await prisma.contentDocument.update({
      where: { key: 'about' },
      data: { draft: json, published: json },
    })
    await prisma.auditLog.deleteMany({ where: { action: 'system.team_seeded' } })
    expect(await seedTeamDefaults()).toBe(false)
    expect(await teamOf()).toEqual({ draft: ['Kept Person'], published: ['Kept Person'] })
  })

  it('is skipped when starter content is switched off', async () => {
    await prisma.auditLog.deleteMany({ where: { action: 'system.team_seeded' } })
    expect(await seedTeamDefaults({ SEED_STARTER_CONTENT: 'false' })).toBe(false)
  })
})

describe('draft / publish', () => {
  it('a saved draft is not public until published', async () => {
    const draft = structuredClone(DEFAULT_HOME)
    draft.hero.titleLine1 = 'Draft headline'
    expect((await saveDraft(editor(), 'home', draft)).ok).toBe(true)
    expect((await getPublishedContent('home')).hero.titleLine1).toBe('Unlock your')
    expect((await getContentForEditing(editor(), 'home')).hasUnpublishedChanges).toBe(true)

    expect((await publishContent(editor(), 'home')).ok).toBe(true)
    // getPublishedContent is memoised per request (React cache); outside a request it is not.
    expect((await getPublishedContent('home')).hero.titleLine1).toBe('Draft headline')
    expect(await listRevisions(editor(), 'home')).toHaveLength(1)
  })

  it('restoring an old version only changes the draft', async () => {
    const first = (await listRevisions(editor(), 'home'))[0]
    const next = structuredClone(DEFAULT_HOME)
    next.hero.titleLine1 = 'Second headline'
    await saveDraft(editor(), 'home', next)
    await publishContent(editor(), 'home')
    expect((await restoreRevision(editor(), 'home', first.id)).ok).toBe(true)
    expect((await getContentForEditing(editor(), 'home')).draft.hero.titleLine1).toBe(
      'Draft headline',
    )
    expect((await getPublishedContent('home')).hero.titleLine1).toBe('Second headline')
    await discardDraft(editor(), 'home')
    expect((await getContentForEditing(editor(), 'home')).draft.hero.titleLine1).toBe(
      'Second headline',
    )
  })

  it('upgrades a homepage saved before D-52: Consultancy card, no stats band', async () => {
    // As stored by a site seeded before the client's 2026-11-19 changes
    const old = structuredClone(DEFAULT_HOME) as Record<string, unknown> & {
      services: { items: Record<string, unknown>[] }
    }
    old.stats = { items: [{ value: '21+ Years', description: 'Old band' }] }
    old.services.items[2] = {
      ...old.services.items[2],
      icon: 'handshake',
      title: 'Disposition & Sales',
      desc: 'Maximize value through strategic positioning.',
    }
    // An editor's own card that merely shares the title is left alone
    old.services.items[3] = {
      ...old.services.items[3],
      title: 'Disposition & Sales',
      desc: 'Edited text',
    }
    const json = JSON.stringify(old)
    await prisma.contentDocument.update({
      where: { key: 'home' },
      data: { draft: json, published: json },
    })

    const published = await getPublishedContent('home')
    expect(published.services.items[2]).toMatchObject({
      icon: 'compass',
      title: 'Consultancy',
      desc: 'Independent, strategic real estate guidance.',
    })
    expect(published.services.items[3]).toMatchObject({ title: 'Disposition & Sales' })
    expect('stats' in published).toBe(false)
    const editing = await getContentForEditing(editor(), 'home')
    expect(editing.draft.services.items[2].title).toBe('Consultancy')
  })

  it('denies edits without permission', async () => {
    await expect(saveDraft(nobody(), 'home', DEFAULT_HOME)).rejects.toBeInstanceOf(ForbiddenError)
    await expect(publishContent(nobody(), 'settings')).rejects.toBeInstanceOf(ForbiddenError)
  })
})

describe('Company ORN & Legal CMS pages (D-64)', () => {
  it('accepts optional company ORN and upgrades saved settings without it', () => {
    const old: Record<string, unknown> = structuredClone(DEFAULT_SETTINGS)
    delete (old.company as Record<string, unknown>).orn
    const upgraded = parseDocument('settings', withDefaults(DEFAULT_SETTINGS, old))
    expect(upgraded.ok).toBe(true)
    if (upgraded.ok) expect(upgraded.data.company.orn).toBe('')

    const withOrn = structuredClone(DEFAULT_SETTINGS)
    withOrn.company.orn = '41234'
    const parsed = parseDocument('settings', withOrn)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.data.company.orn).toBe('41234')
  })

  it('keeps privacy and terms unpublished by default and blocks publishing empty legal text', async () => {
    expect(parseDocument('privacy', DEFAULT_PRIVACY).ok).toBe(true)
    expect(parseDocument('terms', DEFAULT_TERMS).ok).toBe(true)
    expect(await getPublishedLegalDocument('privacy')).toBeNull()
    expect(await getPublishedLegalDocument('terms')).toBeNull()

    expect((await saveDraft(editor(), 'privacy', DEFAULT_PRIVACY)).ok).toBe(true)
    const emptyPublish = await publishContent(editor(), 'privacy')
    expect(emptyPublish.ok).toBe(false)
    expect(await getPublishedLegalDocument('privacy')).toBeNull()

    const filled = structuredClone(DEFAULT_PRIVACY)
    filled.page.body = '## Overview\n\nClient-approved privacy policy text.'
    expect((await saveDraft(editor(), 'privacy', filled)).ok).toBe(true)
    expect((await publishContent(editor(), 'privacy')).ok).toBe(true)

    const published = await getPublishedLegalDocument('privacy')
    expect(published?.page.body).toContain('Client-approved privacy policy text.')
  })
})
