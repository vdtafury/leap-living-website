import Link from 'next/link'
import { ResponsiveImg } from '@/components/ui/responsive-img'
import { SiteHeader } from '@/components/layout/site-header'
import { SiteFooter } from '@/components/layout/site-footer'
import { ChevronRightIcon } from '@/components/ui/icons'
import type { DeveloperBrand } from '@/data/catalog'
import type { AboutContent } from '@/data/content-defaults'
import { DeveloperShowcase } from '@/components/home/developer-showcase'
import { leadershipMember } from '@/lib/team'
import { TeamSection } from './team-section'

/** About page markup: published content (app/about/page.tsx) or the draft (admin preview). */
export function AboutView({
  content,
  developers,
}: {
  content: AboutContent
  developers: DeveloperBrand[]
}) {
  const { hero, pillars, leadership, team, services } = content
  return (
    <>
      <SiteHeader />

      <main id="main-content">
        <section className="ll-page-hero">
          <div className="ll-container ll-two-col" style={{ gap: '3rem', alignItems: 'center' }}>
            <div>
              <div className="ll-breadcrumbs">
                <Link href="/">Home</Link>
                <ChevronRightIcon size={13} />
                <span>About</span>
              </div>
              <div className="ll-eyebrow">{hero.eyebrow}</div>
              <h1 className="ll-page-hero-title">{hero.title}</h1>
              <p className="ll-page-hero-desc">{hero.description}</p>
            </div>

            <div className="ll-hero-media" style={{ height: '330px' }}>
              <ResponsiveImg
                src="/images/architecture-glass-towers.jpg"
                sizes="(max-width: 900px) 100vw, 50vw"
                priority
                alt={hero.imageAlt}
                style={{ height: '330px' }}
              />
            </div>
          </div>
        </section>

        {/* Brand Philosophy, Vision & Mission */}
        <section className="ll-section-light">
          <div className="ll-container">
            <div className="ll-cards-grid">
              {pillars.items.map((pillar, index) => (
                <div
                  key={`${pillar.label}-${index}`}
                  className={`ll-service-card ${index === 1 ? 'featured' : ''}`}
                >
                  <div className="ll-service-num">{pillar.label}</div>
                  <h2 className="ll-serif-title" style={{ fontSize: '1.35rem' }}>
                    {pillar.title}
                  </h2>
                  <p className="ll-service-desc" style={{ fontSize: '0.88rem' }}>
                    {pillar.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Meet the Team (D-66, D-67): one section in three tiers, everyone on the same
            portrait card. The CEO (Leadership content) is alone on the first row, then the
            Management Team, then the Sales Team. */}
        <TeamSection
          title={team.title}
          intro={team.intro}
          ceo={leadership.name ? leadershipMember(leadership) : null}
          ceoLink={
            leadership.ctaLabel && leadership.ctaHref
              ? { label: leadership.ctaLabel, href: leadership.ctaHref }
              : undefined
          }
          members={team.members}
        />

        {/* Full 9 Core Advisory Services including Consultancy */}
        <section id="services" className="ll-section-light">
          <div className="ll-container">
            <div className="ll-section-header">
              <div>
                <div className="ll-eyebrow">{services.eyebrow}</div>
                <h2 className="ll-serif-title ll-section-title">{services.title}</h2>
                <p className="ll-section-lead">{services.lead}</p>
              </div>
            </div>

            <div className="ll-services-catalog-grid">
              {services.items.map((service, idx) => (
                <div
                  key={`${service.title}-${idx}`}
                  className={`ll-service-card ${idx === 0 ? 'featured' : ''}`}
                >
                  <div className="ll-service-num">{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}</div>
                  <h3 className="ll-service-title">{service.title}</h3>
                  <p className="ll-service-desc" style={{ fontSize: '0.84rem' }}>
                    {service.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Developer network (logo marquee) */}
        <DeveloperShowcase brands={developers} />
      </main>

      <SiteFooter />
    </>
  )
}
