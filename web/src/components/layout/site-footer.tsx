import { getPublishedContent, getPublishedLegalDocument } from '@/modules/content'
import { SiteFooterView } from './site-footer-view'

/**
 * Site footer with the published settings (Admin → Site settings).
 * Automatically upgrades Privacy/Terms links from /contact?topic=... to /privacy and /terms
 * once their approved copy is published in Admin (D-64).
 */
export async function SiteFooter() {
  const [settings, privacy, terms] = await Promise.all([
    getPublishedContent('settings'),
    getPublishedLegalDocument('privacy'),
    getPublishedLegalDocument('terms'),
  ])
  const resolvedSettings =
    !privacy && !terms
      ? settings
      : {
          ...settings,
          footer: {
            ...settings.footer,
            columns: settings.footer.columns.map((column) => ({
              ...column,
              links: column.links.map((link) => {
                if (privacy && link.href === '/contact?topic=privacy') {
                  return { ...link, href: '/privacy' }
                }
                if (terms && link.href === '/contact?topic=terms') {
                  return { ...link, href: '/terms' }
                }
                return link
              }),
            })),
          },
        }
  return <SiteFooterView settings={resolvedSettings} />
}
