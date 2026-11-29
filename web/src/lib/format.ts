/**
 * Short money label for tight spaces (the phone price bar): AED 14,800,000 -> "AED 14.8M",
 * AED 1,250,000 -> "AED 1.25M". Amounts under a million keep the full figure, which already fits.
 */
export function compactMoney(value: number, currency = 'AED'): string {
  if (!Number.isFinite(value) || value <= 0) return ''
  if (value < 1_000_000) return `${currency} ${Math.round(value).toLocaleString('en-US')}`
  const millions = Math.round((value / 1_000_000) * 100) / 100
  return `${currency} ${millions.toLocaleString('en-US', { maximumFractionDigits: 2 })}M`
}
