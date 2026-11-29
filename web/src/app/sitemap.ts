import type { MetadataRoute } from 'next'
import { listPublishedProjects, listPublishedProperties } from '@/modules/listings'
import { getPublishedLegalDocument } from '@/modules/content'
import { SITE_URL } from '@/lib/seo'

// Read on every request: new listings appear without a rebuild, and the build never touches a DB.
export const dynamic = 'force-dynamic'

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: '/buy', priority: 0.9 },
  { path: '/rent', priority: 0.9 },
  { path: '/projects', priority: 0.8 },
  { path: '/sell', priority: 0.8 },
  { path: '/about', priority: 0.7 },
  { path: '/contact', priority: 0.7 },
]

/** Published, non-deleted listings, projects, and published legal pages only. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [properties, projects, privacy, terms] = await Promise.all([
    listPublishedProperties(),
    listPublishedProjects(),
    getPublishedLegalDocument('privacy'),
    getPublishedLegalDocument('terms'),
  ])
  const legalRoutes: MetadataRoute.Sitemap = [
    ...(privacy ? [{ url: `${SITE_URL}/privacy`, priority: 0.3 }] : []),
    ...(terms ? [{ url: `${SITE_URL}/terms`, priority: 0.3 }] : []),
  ]
  return [
    ...STATIC_ROUTES.map(({ path, priority }) => ({ url: `${SITE_URL}${path}`, priority })),
    ...legalRoutes,
    ...properties.map((p) => ({
      url: `${SITE_URL}/properties/${p.slug}`,
      ...(p.updatedAt ? { lastModified: p.updatedAt } : {}),
      priority: 0.6,
    })),
    ...projects.map((p) => ({
      url: `${SITE_URL}/projects/${p.slug}`,
      ...(p.updatedAt ? { lastModified: p.updatedAt } : {}),
      priority: 0.6,
    })),
  ]
}
