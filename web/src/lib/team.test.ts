import { describe, expect, it } from 'vitest'
import {
  bioParagraphs,
  chunkRows,
  groupTeamMembers,
  leadershipMember,
  hasMemberDetails,
  initials,
  mediaPhotoSources,
  parseLanguages,
  visibleMembers,
} from './team'

describe('team helpers (D-57, D-66)', () => {
  it('builds initials from the first and last name', () => {
    expect(initials('Sara Al Mansoori')).toBe('SM')
    expect(initials('  omar  ')).toBe('O')
    expect(initials('')).toBe('')
  })

  it('splits a bio into paragraphs on line breaks', () => {
    expect(bioParagraphs('One.\n\n  Two.  \nThree.')).toEqual(['One.', 'Two.', 'Three.'])
    expect(bioParagraphs('   ')).toEqual([])
  })

  it('parses comma/slash-separated languages and deduplicates case-insensitively', () => {
    expect(parseLanguages('English, Arabic / Russian, english')).toEqual([
      'English',
      'Arabic',
      'Russian',
    ])
    expect(parseLanguages('   ')).toEqual([])
    expect(parseLanguages(undefined)).toEqual([])
  })

  it('skips members without a name', () => {
    expect(visibleMembers([{ name: 'A' }, { name: '  ' }]).map((m) => m.name)).toEqual(['A'])
  })

  it('groups members into leadership, management (default) and sales rows', () => {
    const grouped = groupTeamMembers([
      { name: 'Mohab Samak', group: 'leadership' },
      { name: 'Manager One', group: 'management' },
      { name: 'Legacy Person' },
      { name: 'Agent One', group: 'sales' },
      { name: '   ', group: 'sales' },
    ])
    expect(grouped.leadership.map((m) => m.name)).toEqual(['Mohab Samak'])
    expect(grouped.management.map((m) => m.name)).toEqual(['Manager One', 'Legacy Person'])
    expect(grouped.sales.map((m) => m.name)).toEqual(['Agent One'])
  })

  it('offers the 800 px copy of an uploaded photo', () => {
    expect(mediaPhotoSources('/media/abc-123.webp')).toEqual({
      src: '/media/abc-123.webp',
      srcSet: '/media/abc-123-800.webp 800w, /media/abc-123.webp 1600w',
    })
    expect(mediaPhotoSources('/images/team.jpg')).toBeNull()
  })

  it('splits any number of people into balanced rows of at most four (D-67)', () => {
    const sizes = (n: number) =>
      chunkRows(
        Array.from({ length: n }, (_, i) => i),
        4,
      ).map((r) => r.length)
    expect(sizes(0)).toEqual([])
    expect(sizes(1)).toEqual([1])
    expect(sizes(3)).toEqual([3])
    expect(sizes(4)).toEqual([4])
    expect(sizes(5)).toEqual([3, 2])
    expect(sizes(6)).toEqual([3, 3])
    expect(sizes(7)).toEqual([4, 3])
    expect(sizes(9)).toEqual([3, 3, 3])
    expect(sizes(10)).toEqual([4, 3, 3])
    expect(chunkRows(['a', 'b', 'c', 'd', 'e'], 4)).toEqual([
      ['a', 'b', 'c'],
      ['d', 'e'],
    ])
  })

  it('only offers the hover details when there is something to show', () => {
    expect(hasMemberDetails({ experience: '', languages: ' , ', brn: '', bio: '' })).toBe(false)
    expect(hasMemberDetails({ languages: 'English' })).toBe(true)
    expect(hasMemberDetails({ experience: '8+ years' })).toBe(true)
    expect(hasMemberDetails({ email: 'a@b.ae' })).toBe(true)
  })
  it('turns the CEO (Leadership content) into a team card (D-67)', () => {
    const card = leadershipMember({
      name: 'Mohab Samak',
      role: 'Chief Executive Officer',
      badge: '21+ Years',
      photo: '',
      paragraphs: [' First. ', '', 'Second.'],
    })
    expect(card).toEqual({
      group: 'leadership',
      name: 'Mohab Samak',
      role: 'Chief Executive Officer',
      photo: '',
      experience: '21+ Years',
      languages: '',
      bio: 'First.\nSecond.',
      brn: '',
      email: '',
      linkedin: '',
    })
    expect(bioParagraphs(card.bio)).toEqual(['First.', 'Second.'])
    expect(hasMemberDetails(card)).toBe(true)
  })
})
