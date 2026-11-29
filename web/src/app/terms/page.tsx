import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { pageMetadata } from '@/lib/seo'
import { getPublishedLegalDocument } from '@/modules/content'
import { LegalPageView } from '@/components/legal/legal-page-view'

export async function generateMetadata(): Promise<Metadata> {
  const doc = await getPublishedLegalDocument('terms')
  if (!doc) {
    return {
      title: 'Page Not Found',
      robots: { index: false, follow: false },
      alternates: { canonical: null },
    }
  }
  return pageMetadata({
    title: doc.seo.title,
    description: doc.seo.description,
    path: '/terms',
  })
}

export default async function TermsPage() {
  const doc = await getPublishedLegalDocument('terms')
  if (!doc) notFound()
  return <LegalPageView content={doc} />
}
