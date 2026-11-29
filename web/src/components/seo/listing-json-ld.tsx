import type { ProjectItem, PropertyListing } from '@/data/catalog'
import { SITE_URL } from '@/lib/seo'

const absoluteUrl = (pathOrUrl: string) =>
  /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${SITE_URL}${pathOrUrl}`

function JsonLdScript({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so JSON data can never break out of the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

/** schema.org availability for the listing status: a sold or rented home is never "InStock". */
const AVAILABILITY_URL: Record<NonNullable<PropertyListing['availability']> | 'AVAILABLE', string> =
  {
    AVAILABLE: 'https://schema.org/InStock',
    UNDER_OFFER: 'https://schema.org/LimitedAvailability',
    SOLD: 'https://schema.org/SoldOut',
    RENTED: 'https://schema.org/SoldOut',
    OFF_MARKET: 'https://schema.org/Discontinued',
  }

export function schemaAvailability(availability: PropertyListing['availability']): string {
  return AVAILABILITY_URL[availability ?? 'AVAILABLE']
}

/** schema.org RealEstateListing + BreadcrumbList for property detail pages (LL-016). */
export function PropertyJsonLd({ property }: { property: PropertyListing }) {
  const url = `${SITE_URL}/properties/${property.slug}`
  const isBuy = property.transactionType === 'BUY'
  const listing = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.subtitle || property.description.slice(0, 300),
    url,
    image: (property.gallery.length > 0 ? property.gallery : [property.heroImage]).map(absoluteUrl),
    // When the listing went live, not when it was last edited.
    datePosted: property.publishedAt ?? property.updatedAt,
    offers: {
      '@type': 'Offer',
      price: property.priceAed,
      priceCurrency: 'AED',
      availability: schemaAvailability(property.availability),
      businessFunction: isBuy
        ? 'http://purl.org/goodrelations/v1#Sell'
        : 'http://purl.org/goodrelations/v1#LeaseOut',
      url,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: property.community,
      addressRegion: property.emirate,
      addressCountry: 'AE',
    },
    ...(property.beds > 0 ? { numberOfBedrooms: property.beds } : {}),
    ...(property.baths > 0 ? { numberOfBathroomsTotal: property.baths } : {}),
    floorSize: {
      '@type': 'QuantitativeValue',
      value: property.areaSqFt,
      unitCode: 'FTK',
    },
  }

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: isBuy ? 'Buy' : 'Rent',
        item: `${SITE_URL}${isBuy ? '/buy' : '/rent'}`,
      },
      { '@type': 'ListItem', position: 3, name: property.title, item: url },
    ],
  }

  return <JsonLdScript data={[listing, breadcrumbs]} />
}

/** schema.org RealEstateListing + BreadcrumbList for off-plan project detail pages (LL-016). */
export function ProjectJsonLd({ project }: { project: ProjectItem }) {
  const url = `${SITE_URL}/projects/${project.slug}`
  const listing = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: project.title,
    description: project.overview.slice(0, 300),
    url,
    image: (project.gallery.length > 0 ? project.gallery : [project.heroImage]).map(absoluteUrl),
    datePosted: project.publishedAt ?? project.updatedAt,
    offers: {
      '@type': 'Offer',
      price: project.startingPriceAed,
      priceCurrency: 'AED',
      availability: 'https://schema.org/PreOrder',
      url,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: project.community,
      addressRegion: 'Dubai',
      addressCountry: 'AE',
    },
  }

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Projects', item: `${SITE_URL}/projects` },
      { '@type': 'ListItem', position: 3, name: project.title, item: url },
    ],
  }

  return <JsonLdScript data={[listing, breadcrumbs]} />
}
