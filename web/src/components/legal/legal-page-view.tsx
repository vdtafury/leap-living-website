import Link from 'next/link'
import { SiteHeader } from '@/components/layout/site-header'
import { SiteFooter } from '@/components/layout/site-footer'
import { ChevronRightIcon } from '@/components/ui/icons'
import type { LegalContent } from '@/data/content-defaults'

/**
 * Public & draft-preview renderer for CMS-managed legal pages (/privacy, /terms).
 * Plain text paragraphs separated by blank lines; lines prefixed with "## " render as h2.
 * Never interprets HTML: zero XSS surface.
 */
export function LegalPageView({ content }: { content: LegalContent }) {
  const { page } = content
  const blocks = page.body
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean)

  return (
    <>
      <SiteHeader />

      <main id="main-content">
        <section className="ll-page-hero">
          <div className="ll-container">
            <div className="ll-breadcrumbs">
              <Link href="/">Home</Link>
              <ChevronRightIcon size={13} />
              <span>{page.title}</span>
            </div>
            <div className="ll-eyebrow">Legal Information</div>
            <h1 className="ll-page-hero-title">{page.title}</h1>
            {page.updatedLabel && <p className="ll-legal-updated">{page.updatedLabel}</p>}
            {page.intro && <p className="ll-page-hero-desc">{page.intro}</p>}
          </div>
        </section>

        <section className="ll-section ll-legal-section">
          <div className="ll-container">
            <article className="ll-legal-prose">
              {blocks.length === 0 ? (
                <p className="ll-legal-empty">
                  No legal text has been entered yet. Add the client-approved text in Admin and
                  publish to make this page live.
                </p>
              ) : (
                blocks.map((block, index) =>
                  block.startsWith('## ') ? (
                    <h2 key={index}>{block.slice(3).trim()}</h2>
                  ) : (
                    <p key={index}>{block}</p>
                  ),
                )
              )}
            </article>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}
