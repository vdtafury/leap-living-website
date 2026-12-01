import { describe, expect, it } from 'vitest'
import {
  bioParagraphs,
  groupTeamMembers,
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
})
