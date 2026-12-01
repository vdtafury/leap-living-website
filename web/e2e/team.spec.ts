import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { isPhone } from './helpers'

/**
 * About → Meet the Team (D-57, D-66, D-67): one section in three tiers (the CEO, the
 * Management Team, the Sales Team). New people stay private until published; then the
 * portrait opens on hover / tap with the details, and "Read bio" opens the profile.
 * Uses the throwaway e2e database and the env Super Admin (playwright.config.ts).
 */
const ADMIN = 'e2eadmin'
const FIRST_PASSWORD = 'e2e-initial-password-1'
const OWN_PASSWORD = 'e2e-own-password-for-the-team-test'
const PERSON = 'Playwright Teammate'

async function signInAsAdmin(page: Page) {
  for (const password of [FIRST_PASSWORD, OWN_PASSWORD]) {
    await page.goto('/account/sign-in')
    await page.getByLabel('Email or username').fill(ADMIN)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    // Either the admin opens, or the form says the password is wrong (a retry after the
    // password was already changed).
    const wrong = page.getByRole('alert').filter({ hasText: 'Wrong username or password' })
    await expect(async () => {
      expect(page.url().includes('/admin') || (await wrong.isVisible())).toBe(true)
    }).toPass({ timeout: 15_000 })
    if (page.url().includes('/admin')) break
  }
  if (page.url().includes('/admin/change-password')) {
    await page.locator('input[name="current"]').fill(FIRST_PASSWORD)
    await page.locator('input[name="next"]').fill(OWN_PASSWORD)
    await page.locator('input[name="confirm"]').fill(OWN_PASSWORD)
    await page.getByRole('button', { name: 'Change password' }).click()
    await page.waitForURL((url) => !url.pathname.includes('change-password'))
  }
  await expect(page).toHaveURL(/\/admin/)
}

test('the team section appears only once people are published, with a bio profile', async ({
  page,
}, testInfo) => {
  test.skip(isPhone(testInfo.project.name), 'Publishing runs once, on the desktop project.')
  test.setTimeout(90_000)

  // One section: the CEO first, then the client-supplied Management Team (Cynthia & Pallavi).
  await page.goto('/about')
  const team = page.locator('#team')
  await expect(team).toBeVisible()
  const tiers = team.locator('[data-tier]')
  await expect(tiers.first()).toHaveAttribute('data-tier', 'leadership')
  // The CEO is on the same portrait card as the team; hovering shows his details.
  const ceo = tiers.first().locator('.ll-crew-card')
  await expect(ceo).toHaveCount(1)
  await expect(ceo.getByRole('heading', { name: 'Mohab Samak' })).toBeVisible()
  await expect(page.locator('.ll-leadership-panel')).toHaveCount(0)
  const restWidth = (await ceo.boundingBox())!.width
  await expect(async () => {
    await page.mouse.move(5, 5)
    await ceo.hover()
    await expect(ceo).toHaveAttribute('data-open', 'true', { timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
  await expect(ceo.getByText('21+ Years UAE Real Estate Leadership')).toBeVisible()
  await expect(
    ceo.getByRole('link', { name: 'Request an Executive Consultation' }),
  ).toHaveAttribute('href', '/contact')
  await expect.poll(async () => (await ceo.boundingBox())!.width).toBeGreaterThan(restWidth + 100)
  await page.mouse.move(5, 5)
  await expect(ceo).toHaveAttribute('data-open', 'false')
  const management = team.locator('[data-tier="management"]')
  await expect(management.getByRole('heading', { name: 'Cynthia San Jose' })).toBeVisible()
  await expect(management.getByRole('heading', { name: 'Pallavi Biju' })).toBeVisible()
  await expect(page.locator('section#leadership')).toHaveCount(0)
  // The menu's "Executive Leadership" link (/about#leadership) lands on the CEO row.
  await expect(tiers.first()).toHaveAttribute('id', 'leadership')

  await signInAsAdmin(page)
  await page.goto('/admin/content/about')
  await page.locator('summary', { hasText: 'Meet the Team' }).click()
  await page.getByRole('button', { name: 'Add person' }).click()
  const person = page.locator('.adm-group', { hasText: /^Person \d+/ }).last()
  await person.getByLabel('Full name').fill(PERSON)
  await person.getByLabel('Job title').fill('Property Consultant')
  await person
    .getByLabel('Biography')
    .fill('First paragraph of the biography.\nSecond paragraph, only in the profile.')
  await person
    .locator('input[type="file"]')
    .setInputFiles(path.join(process.cwd(), 'public/images/architecture-glass-towers.jpg'))
  await expect(person.locator('img.adm-image-pick-preview')).toHaveAttribute(
    'src',
    /^\/media\/.+\.webp$/,
  )

  // Also add a Sales Team member to verify the 3D flip card (experience + languages spoken, D-66).
  await page.getByRole('button', { name: 'Add person' }).click()
  const salesPerson = page.locator('.adm-group', { hasText: /^Person \d+/ }).last()
  await salesPerson.getByLabel('Team group').selectOption('sales')
  await salesPerson.getByLabel('Full name').fill('Playwright Sales Advisor')
  await salesPerson.getByLabel('Job title').fill('Senior Property Consultant')
  await salesPerson.getByLabel('Experience').fill('8+ years in Dubai luxury real estate')
  await salesPerson.getByLabel('Languages spoken').fill('English, Arabic, Russian')

  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(
    page.getByText('The draft has changes that are not on the website yet.'),
  ).toBeVisible()

  // Draft only: the public page is unchanged until Publish.
  await page.goto('/about')
  await expect(page.getByRole('heading', { name: PERSON })).toHaveCount(0)

  await page.goto('/admin/content/about')
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByText('Published: the site shows this version now.')).toBeVisible()

  await page.goto('/about#team')
  const section = page.locator('#team')
  await expect(section.getByRole('heading', { name: 'Meet the Team' })).toBeVisible()
  const card = section.locator('.ll-crew-card', { hasText: PERSON }).first()
  await expect(card.getByText('Property Consultant').first()).toBeVisible()
  await expect(card.locator('img')).toHaveAttribute('srcset', /-800\.webp 800w/)

  // Hover widens the portrait and shows the glass card; "Read bio" opens the profile.
  const before = (await card.boundingBox())!.width
  // Re-hover until the page has hydrated (a mouseenter before that is not replayed).
  await expect(async () => {
    await page.mouse.move(5, 5)
    await card.hover()
    await expect(card).toHaveAttribute('data-open', 'true', { timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
  await expect.poll(async () => (await card.boundingBox())!.width).toBeGreaterThan(before + 40)
  await card.getByRole('button', { name: /Read bio/ }).click()
  const profile = page.getByRole('dialog', { name: PERSON })
  await expect(profile).toBeVisible()
  await expect(profile.getByText('Second paragraph, only in the profile.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(profile).toBeHidden()
  // Closed with the keyboard: focus lands on the portrait, open again; Escape closes it.
  await expect(card.locator('.ll-crew-toggle')).toBeFocused()
  await expect(card).toHaveAttribute('data-open', 'true')
  await page.keyboard.press('Escape')
  await expect(card).toHaveAttribute('data-open', 'false')
  await expect(card.locator('.ll-crew-toggle')).toBeFocused()

  // Sales Team tier: hovering a portrait reveals experience and languages spoken (D-66).
  const salesCard = section
    .locator('[data-tier="sales"] .ll-crew-card', { hasText: 'Playwright Sales Advisor' })
    .first()
  await expect(salesCard).toBeVisible()
  await expect(salesCard.getByText('8+ years in Dubai luxury real estate')).toBeHidden()
  await salesCard.scrollIntoViewIfNeeded()
  await salesCard.hover()
  await expect(salesCard.getByText('8+ years in Dubai luxury real estate')).toBeVisible()
  await expect(salesCard.getByText('Arabic', { exact: true })).toBeVisible()
  await expect(salesCard.getByText('Russian', { exact: true })).toBeVisible()

  // Moving the pointer away closes it again.
  await page.mouse.move(5, 5)
  await expect(salesCard).toHaveAttribute('data-open', 'false')
})

test('the team portraits fit the screen, and a tap opens one on phones', async ({
  page,
}, testInfo) => {
  await page.goto('/about')
  const section = page.locator('#team')
  await section.scrollIntoViewIfNeeded()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  const crew = section.locator('.ll-crew').first()
  if (isPhone(testInfo.project.name)) {
    const columns = await crew.evaluate(
      (grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length,
    )
    expect(columns).toBe(2)
  } else {
    const row = crew.locator('.ll-crew-row').first()
    await expect(row).toHaveCSS('display', 'flex')
  }

  // A portrait with details (published by the test above) opens on a tap and closes again.
  const rich = section.locator('.ll-crew-card[data-rich="true"]').first()
  test.skip((await rich.count()) === 0, 'No portrait with details published yet.')
  if (!isPhone(testInfo.project.name)) return
  const toggle = rich.locator('.ll-crew-toggle')
  await expect(async () => {
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.tap()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true', { timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
  await expect(rich.locator('.ll-crew-dossier')).toBeVisible()
  const widths = await rich.evaluate((el) => [
    el.getBoundingClientRect().width,
    el.parentElement!.closest('.ll-crew')!.getBoundingClientRect().width,
  ])
  expect(widths[0]).toBeGreaterThan(widths[1] - 2)
  await rich.locator('.ll-crew-toggle').tap({ position: { x: 20, y: 60 } })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})
