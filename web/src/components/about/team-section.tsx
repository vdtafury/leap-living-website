'use client'

import {
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import Link from 'next/link'
import { getResponsiveImage } from '@/components/ui/responsive-img'
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CloseIcon,
  LinkedInIcon,
  MailIcon,
} from '@/components/ui/icons'
import type { TeamMember } from '@/data/content-defaults'
import { TEAM_ANCHOR } from '@/lib/anchors'
import {
  bioParagraphs,
  chunkRows,
  groupTeamMembers,
  hasMemberDetails,
  initials,
  mediaPhotoSources,
  parseLanguages,
} from '@/lib/team'

/** Desktop row layout: with a mouse, the row of portraits widens the one under the pointer. */
const ROW_QUERY = '(min-width: 900px)'
/**
 * Pointer type of the event, not a media query: touch laptops and some browsers report
 * `hover: none` with a mouse attached, and a tap also fires mouseenter.
 */
const isMouse = (pointerType: string) =>
  pointerType === 'mouse' && window.matchMedia(ROW_QUERY).matches
/** At most this many portraits share a desktop row; bigger groups wrap into balanced rows. */
const ROW_MAX = 4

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
    <div className={`ll-team-links${large ? ' is-large' : ''}${inverted ? ' is-inverted' : ''}`}>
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

/**
 * One portrait in a crew row. At rest: the photo with the name and title on it, so everyone
 * reads at a glance. Open (hover, keyboard focus or a tap): the portrait widens and a glass
 * card rises with experience, languages, BRN, the bio link and contact links.
 */
function CrewCard({
  member,
  domId,
  open,
  onOpen,
  onHover,
  onToggle,
  onClose,
  onOpenBio,
  link,
}: {
  member: TeamMember
  domId: string
  open: boolean
  onOpen: () => void
  /** Pointer entered: opens only with a real mouse (a tap also fires pointerenter). */
  onHover: () => void
  /** `mouse`: a mouse click keeps the card open (hover already opened it); else it toggles. */
  onToggle: (mouse: boolean) => void
  onClose: () => void
  onOpenBio: () => void
  /** Extra link on the open card (the CEO's consultation button). */
  link?: TeamLink
}) {
  const langs = parseLanguages(member.languages)
  const rich = hasMemberDetails(member) || Boolean(link)
  const cardRef = useRef<HTMLLIElement>(null)
  const pointerType = useRef('')
  /** Set while Escape hands focus back to the toggle, so that focus does not reopen it. */
  const quiet = useRef(false)

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    // detail 0: Enter / Space on the button, which toggles like a tap.
    const mouse = event.detail !== 0 && isMouse(pointerType.current)
    onToggle(mouse)
    if (open || mouse) return
    // Phones: the opened portrait takes its own row; keep it on screen after the reflow.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        cardRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
      }),
    )
  }

  const onFocus = (event: FocusEvent<HTMLLIElement>) => {
    // Keyboard focus opens the card; a mouse or touch press is handled by the click instead.
    if (quiet.current) quiet.current = false
    else if ((event.target as HTMLElement).matches(':focus-visible')) onOpen()
  }
  const onBlur = (event: FocusEvent<HTMLLIElement>) => {
    if (open && !event.currentTarget.contains(event.relatedTarget as Node | null)) onClose()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      onClose()
      quiet.current = true
      event.currentTarget.querySelector<HTMLButtonElement>('.ll-crew-toggle')?.focus()
      quiet.current = false
    }
  }

  return (
    <li
      ref={cardRef}
      className="ll-crew-card"
      data-open={rich && open}
      data-rich={rich}
      onPointerEnter={
        rich
          ? (event) => {
              if (isMouse(event.pointerType)) onHover()
            }
          : undefined
      }
      onPointerDown={(event) => {
        pointerType.current = event.pointerType
      }}
      onFocus={rich ? onFocus : undefined}
      onBlur={rich ? onBlur : undefined}
      onKeyDown={rich ? onKeyDown : undefined}
    >
      <div className="ll-crew-photo">
        <Portrait member={member} sizes="(max-width: 899px) 50vw, 440px" />
      </div>
      <span className="ll-crew-shade" aria-hidden="true" />

      <div className="ll-crew-caption">
        <h4 className="ll-crew-name">{member.name}</h4>
        {member.role && <p className="ll-crew-role">{member.role}</p>}
      </div>

      {rich && (
        <>
          <button
            type="button"
            className="ll-crew-toggle"
            aria-expanded={open}
            aria-controls={domId}
            onClick={toggle}
          >
            <span className="sr-only">
              {open ? 'Hide details for' : 'Show details for'} {member.name}
            </span>
            <span className="ll-crew-plus" aria-hidden="true" />
          </button>

          <div className="ll-crew-dossier" id={domId}>
            {member.role && <p className="ll-crew-dossier-role">{member.role}</p>}
            <p className="ll-crew-dossier-name" aria-hidden="true">
              {member.name}
            </p>
            {(member.experience || langs.length > 0) && (
              <dl className="ll-crew-facts">
                {member.experience && (
                  <div>
                    <dt>Experience</dt>
                    <dd>{member.experience}</dd>
                  </div>
                )}
                {langs.length > 0 && (
                  <div>
                    <dt>Languages spoken</dt>
                    <dd>
                      <ul className="ll-crew-langs">
                        {langs.map((lang) => (
                          <li key={lang}>{lang}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
              </dl>
            )}
            {(member.brn || member.bio || member.email || member.linkedin || link) && (
              <div className="ll-crew-actions">
                {member.brn && (
                  <span className="ll-crew-brn tabular-nums">
                    <span>BRN</span> {member.brn}
                  </span>
                )}
                {member.bio && (
                  <button
                    type="button"
                    className="ll-crew-bio"
                    onClick={onOpenBio}
                    aria-haspopup="dialog"
                  >
                    <span>Read bio</span>
                    <span className="sr-only"> of {member.name}</span>
                    <ArrowRightIcon size={14} />
                  </button>
                )}
                <ContactLinks member={member} inverted />
                {link && (
                  <Link href={link.href} className="ll-crew-link">
                    <span>{link.label}</span>
                    <ArrowUpRightIcon size={14} />
                  </Link>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </li>
  )
}

type TeamLink = { label: string; href: string }

function TierLabel({ children }: { children: ReactNode }) {
  return (
    <h3 className="ll-team-tier-label">
      <span>{children}</span>
    </h3>
  )
}

/**
 * About → Meet the Team (D-57, D-66, D-67). One section in three tiers, as the client asked:
 * 1. Leadership: the CEO alone (the About page's Leadership content, as `ceo`)
 * 2. Management Team
 * 3. Sales Team (any number; rows of up to four, balanced)
 * Every tier uses the same portrait card: tall portraits side by side; the one under the
 * pointer widens and reveals its details (a portrait alone on its row widens from the
 * centre). Phones: a two-column grid; a tap widens the portrait across the row with the
 * details beside it.
 */
export function TeamSection({
  title,
  intro,
  ceo,
  ceoLink,
  members,
}: {
  title: string
  intro: string
  /** Row 1: the CEO, on the same card as the team. */
  ceo: TeamMember | null
  /** "Request an Executive Consultation" on the CEO's open card and profile. */
  ceoLink?: TeamLink
  members: TeamMember[]
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState<TeamMember | null>(null)
  const [openKey, setOpenKey] = useState<string | null>(null)
  /** The portrait whose "Read bio" opened the profile; focus returns to it on close. */
  const bioFrom = useRef<string | null>(null)
  const grouped = groupTeamMembers(members)
  // "Executive" entries in the list sit at the front of the Management Team: the top row is
  // reserved for the CEO.
  const management = [...grouped.leadership, ...grouped.management]

  const openBio = (member: TeamMember, domId: string) => {
    bioFrom.current = domId
    setActive(member)
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      document.documentElement.classList.add('ll-pd-lock')
    }
  }
  const closeBio = () => dialogRef.current?.close()

  const crew = (tier: 'leadership' | 'management' | 'sales', people: TeamMember[]) => {
    let offset = 0
    return (
      <div className="ll-crew">
        {chunkRows(people, ROW_MAX).map((row, rowIndex) => {
          const start = offset
          offset += row.length
          const rowHasOpen = row.some((_, i) => openKey === `${tier}-${start + i}`)
          return (
            <ul
              key={rowIndex}
              className="ll-crew-row"
              data-has-open={rowHasOpen}
              data-solo={row.length === 1}
              style={{ '--ll-crew-cols': row.length } as CSSProperties}
              onPointerLeave={(event) => {
                if (rowHasOpen && isMouse(event.pointerType)) setOpenKey(null)
              }}
            >
              {row.map((member, i) => {
                const key = `${tier}-${start + i}`
                return (
                  <CrewCard
                    key={key}
                    member={member}
                    domId={`ll-crew-${key}`}
                    open={openKey === key}
                    onOpen={() => setOpenKey(key)}
                    onHover={() => setOpenKey(key)}
                    onToggle={(mouse) =>
                      setOpenKey((current) => (current === key && !mouse ? null : key))
                    }
                    onClose={() => setOpenKey((current) => (current === key ? null : current))}
                    onOpenBio={() => openBio(member, `ll-crew-${key}`)}
                    link={tier === 'leadership' ? ceoLink : undefined}
                  />
                )
              })}
            </ul>
          )
        })}
      </div>
    )
  }

  const activeLangs = active ? parseLanguages(active.languages) : []

  return (
    <section id={TEAM_ANCHOR} className="ll-section-muted ll-team" aria-labelledby="ll-team-title">
      <div className="ll-container">
        <div className="ll-team-head">
          <h2 id="ll-team-title" className="ll-serif-title ll-section-title">
            {title}
          </h2>
          {intro && <p className="ll-section-lead">{intro}</p>}
        </div>

        {ceo && (
          <div className="ll-team-tier" data-tier="leadership" id="leadership">
            <TierLabel>Leadership</TierLabel>
            {crew('leadership', [ceo])}
          </div>
        )}

        {management.length > 0 && (
          <div className="ll-team-tier" data-tier="management">
            <TierLabel>Management Team</TierLabel>
            {crew('management', management)}
          </div>
        )}

        {grouped.sales.length > 0 && (
          <div className="ll-team-tier" data-tier="sales">
            <TierLabel>Sales Team</TierLabel>
            {crew('sales', grouped.sales)}
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="ll-team-dialog"
        aria-labelledby="ll-team-dialog-name"
        onClose={() => {
          document.documentElement.classList.remove('ll-pd-lock')
          // The pointer left the portrait while the profile covered it (no pointerleave is
          // sent from under the dialog): close it, and land focus on its toggle. Keyboard
          // focus there reopens it; after a mouse click it stays closed.
          setOpenKey(null)
          const toggle = document
            .getElementById(bioFrom.current ?? '')
            ?.closest('li')
            ?.querySelector<HTMLButtonElement>('.ll-crew-toggle')
          toggle?.focus({ preventScroll: true })
        }}
        onClick={(event) => {
          // A click on the backdrop (the dialog box itself, outside the card) closes it.
          if (event.target === event.currentTarget) closeBio()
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
                onClick={closeBio}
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
              {active === ceo && ceoLink && (
                <Link href={ceoLink.href} className="ll-btn ll-btn-primary ll-team-profile-cta">
                  <span>{ceoLink.label}</span>
                  <ArrowUpRightIcon size={15} />
                </Link>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
