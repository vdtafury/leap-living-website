import { describe, expect, it } from 'vitest'
import { compactMoney } from './format'

describe('compactMoney', () => {
  it('shortens millions and keeps smaller amounts whole', () => {
    expect(compactMoney(14_800_000)).toBe('AED 14.8M')
    expect(compactMoney(1_250_000)).toBe('AED 1.25M')
    expect(compactMoney(35_000_000)).toBe('AED 35M')
    expect(compactMoney(1_234_567)).toBe('AED 1.23M')
    expect(compactMoney(950_000)).toBe('AED 950,000')
  })

  it('returns nothing for a missing or invalid amount', () => {
    expect(compactMoney(0)).toBe('')
    expect(compactMoney(Number.NaN)).toBe('')
  })
})
