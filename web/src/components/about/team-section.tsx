'use client'

import { useRef, useState } from 'react'
import { getResponsiveImage } from '@/components/ui/responsive-img'
import { ArrowRightIcon, CloseIcon, LinkedInIcon, MailIcon } from '@/components/ui/icons'
import type { TeamMember } from '@/data/content-defaults'
import { TEAM_ANCHOR } from '@/lib/anchors'
import {
  bioParagraphs,
  groupTeamMembers,
  initials,
  mediaPhotoSources,
  parseLanguages,
} from '@/lib/team'

function photoSources(src: string): { src: string; srcSet?: string } {
  return mediaPhotoSources(src) ?? getResponsiveImage(src)
}

function Portrait({ member, sizes }: { member: TeamMember; sizes: string }) {
  if (!member.photo) {
    return (
      <span className="ll-team-monogram" aria-hidden="true">
        {initials(member.name)}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...photoSources(member.photo)} sizes={sizes} alt="" loading="lazy" decoding="async" />
  )
}

function ContactLinks({
  member,
  large = false,
  inverted = false,
}: {
  member: TeamMember
  large?: boolean
  inverted?: boolean
}) {
  if (!member.email && !member.linkedin) return null
  return (
    <div
      className={`ll-team-links${large ? ' is-large' : ''}${inverted ? ' is-inverted' : ''}`}
    >
      {member.email && (
        <a href={`mailto:${member.email}`} aria-label={`Email ${member.name}`}>
          <MailIcon size={large ? 16 : 15} />
          {large && <span>{member.email}</span>}
        </a>
      )}
      {member.linkedin && (
        <a
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name} on LinkedIn`}
        >
          <LinkedInIcon size={large ? 16 : 15} />
          {large && <span>LinkedIn</span>}
        </a>
      )}
    </div>
  )
}

function StandardMemberCard({
  member,
  onOpenBio,
}: {
  member: TeamMember
  onOpenBio: () => void
}) {
  const langs = parseLanguages(member.languages)
  return (
    <li className="ll-team-card">
      <div className="ll-team-photo">
        <Portrait
          member={member}
          sizes="(max-width: 560px) 46vw, (max-width: 1100px) 31vw, 320px"
        />
      </div>
      <div className="ll-team-body">
        <h3 className="ll-team-name">{member.name}</h3>
        {member.role && <p className="ll-team-role">{member.role}</p>}
        {member.brn && <p className="ll-team-brn">BRN {member.brn}</p>}
        {member.experience && <p className="ll-team-meta-line">{member.experience}</p>}
        {langs.length > 0 && (
          <p className="ll-team-meta-line ll-team-meta-langs">{langs.join(' · ')}</p>
        )}
        {member.bio && <p className="ll-team-excerpt">{bioParagraphs(member.bio)[0]}</p>}
        <div className="ll-team-foot">
          {member.bio && (
            <button
              type="button"
              className="ll-team-more"
              onClick={onOpenBio}
              aria-haspopup="dialog"
            >
              <span>Read bio</span>
              <span className="sr-only"> of {member.name}</span>
              <ArrowRightIcon size={14} />
            </button>
          )}
          <ContactLinks member={member} />
        </div>
      </div>
    </li>
  )
}

function SalesFlipCard({
  member,
  isFlipped,
  onToggleFlip,
  onOpenBio,
}: {
  member: TeamMember
  isFlipped: boolean
  onToggleFlip: () => void
  onOpenBio: () => void
}) {
  const langs = parseLanguages(member.languages)
  const hasBackDetails = Boolean(member.experience || langs.length > 0)
  return (
    <li className={`ll-team-card ll-team-card--flip${isFlipped ? ' is-flipped' : ''}`}>
      <div className="ll-team-flip-inner">
        {/* Front face: portrait + name + title + subtle flip cue */}
        <div className="ll-team-face ll-team-face--front">
          <div className="ll-team-photo">
            <Portrait
              member={member}
              sizes="(max-width: 560px) 46vw, (max-width: 1100px) 31vw, 300px"
            />
          </div>
          <div className="ll-team-body">
            <h3 className="ll-team-name">{member.name}</h3>
            {member.role && <p className="ll-team-role">{member.role}</p>}
            {member.brn && <p className="ll-team-brn">BRN {member.brn}</p>}
            <div className="ll-team-foot ll-team-foot--flip">
              <button
                type="button"
                className="ll-team-flip-btn"
                aria-pressed={isFlipped}
                aria-label={`View experience and languages for ${member.name}`}
                onClick={onToggleFlip}
              >
                <span>{hasBackDetails ? 'Experience & languages' : 'View profile'}</span>
                <ArrowRightIcon size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Back face: experience & languages spoken on branded deep-teal panel (D-66) */}
        <div className="ll-team-face ll-team-face--back">
          <div className="ll-team-back-head">
            {member.role && <p className="ll-team-back-role">{member.role}</p>}
            <p className="ll-team-back-name">{member.name}</p>
            {member.brn && <p className="ll-team-back-brn">BRN {member.brn}</p>}
          </div>

          <div className="ll-team-back-details">
            {member.experience && (
              <div className="ll-team-back-block">
                <span className="ll-team-back-label">Experience</span>
                <p className="ll-team-back-value">{member.experience}</p>
              </div>
            )}
            {langs.length > 0 && (
              <div className="ll-team-back-block">
                <span className="ll-team-back-label">Languages Spoken</span>
                <ul
                  className="ll-team-lang-list"
                  aria-label={`Languages spoken by ${member.name}`}
                >
                  {langs.map((lang) => (
                    <li key={lang}>{lang}</li>
                  ))}
                </ul>
              </div>
            )}
            {!hasBackDetails && member.bio && (
              <p className="ll-team-back-bio">{bioParagraphs(member.bio)[0]}</p>
            )}
          </div>

          <div className="ll-team-back-foot">
            {member.bio && (
              <button
                type="button"
                className="ll-team-back-more"
                onClick={onOpenBio}
                aria-haspopup="dialog"
              >
                <span>Read bio</span>
                <span className="sr-only"> of {member.name}</span>
                <ArrowRightIcon size={14} />
              </button>
            )}
            <div className="ll-team-back-actions">
              <ContactLinks member={member} inverted />
              <button
                type="button"
                className="ll-team-unflip-btn"
                onClick={onToggleFlip}
                aria-label={`Flip ${member.name} card back`}
              >
                Flip back
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

/**
 * About → Meet the Team (D-57, D-66).
 * Organized in three client-requested rows (only populated rows render):
 * 1. Executive / CEO (optional here; Mohab also has the Leadership panel above)
 * 2. Management Team (centered 3-column row)
 * 3. Sales Team (3D hover/tap flip cards revealing Experience & Languages Spoken)
 */
export function TeamSection({
  title,
  intro,
  members,
}: {
  title: string
  intro: string
  members: TeamMember[]
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState<TeamMember | null>(null)
  const [flippedKey, setFlippedKey] = useState<string | null>(null)
  const grouped = groupTeamMembers(members)
  const totalCount =
    grouped.leadership.length + grouped.management.length + grouped.sales.length
  if (totalCount === 0) return null

  const open = (member: TeamMember) => {
    setActive(member)
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      document.documentElement.classList.add('ll-pd-lock')
    }
  }
  const close = () => dialogRef.current?.close()
  const toggleFlip = (key: string) =>
    setFlippedKey((current) => (current === key ? null : key))

  const populatedTiers = [
    grouped.leadership.length > 0,
    grouped.management.length > 0,
    grouped.sales.length > 0,
  ].filter(Boolean).length

  const activeLangs = active ? parseLanguages(active.languages) : []

  return (
    <section id={TEAM_ANCHOR} className="ll-section-light ll-team" aria-labelledby="ll-team-title">
      <div className="ll-container">
        <div className="ll-team-head">
          <h2 id="ll-team-title" className="ll-serif-title ll-section-title">
            {title}
          </h2>
          {intro && <p className="ll-section-lead">{intro}</p>}
        </div>

        {/* Row 1: Executive / CEO (if added inside Meet the Team) */}
        {grouped.leadership.length > 0 && (
          <div className="ll-team-tier" data-tier="leadership">
            {populatedTiers > 1 && (
              <p className="ll-eyebrow ll-team-tier-label">Executive Leadership</p>
            )}
            <ul
              className="ll-team-grid ll-team-grid--leadership"
              data-count={Math.min(grouped.leadership.length, 4)}
            >
              {grouped.leadership.map((member, index) => (
                <StandardMemberCard
                  key={`leadership-${member.name}-${index}`}
                  member={member}
                  onOpenBio={() => open(member)}
                />
              ))}
            </ul>
          </div>
        )}

        {/* Row 2: Management Team (3 across, centered) */}
        {grouped.management.length > 0 && (
          <div className="ll-team-tier" data-tier="management">
            {populatedTiers > 1 && (
              <p className="ll-eyebrow ll-team-tier-label">Management Team</p>
            )}
            <ul
              className="ll-team-grid ll-team-grid--management"
              data-count={Math.min(grouped.management.length, 4)}
            >
              {grouped.management.map((member, index) => (
                <StandardMemberCard
                  key={`management-${member.name}-${index}`}
                  member={member}
                  onOpenBio={() => open(member)}
                />
              ))}
            </ul>
          </div>
        )}

        {/* Row 3: Sales Team (hover/tap 3D flip cards for experience & languages) */}
        {grouped.sales.length > 0 && (
          <div className="ll-team-tier" data-tier="sales">
            <p className="ll-eyebrow ll-team-tier-label">Sales Team</p>
            <ul
              className="ll-team-grid ll-team-grid--sales"
              data-count={Math.min(grouped.sales.length, 4)}
            >
              {grouped.sales.map((member, index) => {
                const key = `sales-${member.name}-${index}`
                return (
                  <SalesFlipCard
                    key={key}
                    member={member}
                    isFlipped={flippedKey === key}
                    onToggleFlip={() => toggleFlip(key)}
                    onOpenBio={() => open(member)}
                  />
                )
              })}
            </ul>
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="ll-team-dialog"
        aria-labelledby="ll-team-dialog-name"
        onClose={() => document.documentElement.classList.remove('ll-pd-lock')}
        onClick={(event) => {
          // A click on the backdrop (the dialog box itself, outside the card) closes it.
          if (event.target === event.currentTarget) close()
        }}
      >
        {active && (
          <div className="ll-team-profile">
            <div className="ll-team-profile-photo">
              <Portrait member={active} sizes="(max-width: 760px) 100vw, 380px" />
            </div>
            <div className="ll-team-profile-body">
              <button
                type="button"
                className="ll-team-close"
                onClick={close}
                aria-label="Close profile"
                autoFocus
              >
                <CloseIcon size={18} />
              </button>
              {active.role && <p className="ll-team-role">{active.role}</p>}
              <h3 id="ll-team-dialog-name" className="ll-team-profile-name">
                {active.name}
              </h3>
              {active.brn && <p className="ll-team-brn">BRN {active.brn}</p>}
              {(active.experience || activeLangs.length > 0) && (
                <dl className="ll-team-profile-facts">
                  {active.experience && (
                    <div>
                      <dt>Experience</dt>
                      <dd>{active.experience}</dd>
                    </div>
                  )}
                  {activeLangs.length > 0 && (
                    <div>
                      <dt>Languages</dt>
                      <dd>{activeLangs.join(', ')}</dd>
                    </div>
                  )}
                </dl>
              )}
              <div className="ll-team-profile-bio">
                {bioParagraphs(active.bio).map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
              <ContactLinks member={active} large />
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
