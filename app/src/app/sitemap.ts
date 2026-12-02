import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/seo'

export const revalidate = 3600

/** Every public URL with its Indonesian/English pair and x-default (= Indonesian), matching the pages' hreflang tags. */
const bilingual = (path: string, lastModified?: string) => ({
  url: `${SITE_URL}${path}`,
  ...(lastModified ? { lastModified } : {}),
  alternates: { languages: { 'id-ID': `${SITE_URL}${path}`, 'en-US': `${SITE_URL}${path}?lang=en`, 'x-default': `${SITE_URL}${path}` } },
})

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await createPublicClient().from('articles').select('slug,updated_at').eq('published', true)
  return [
    bilingual('/'),
    bilingual('/treatments'),
    bilingual('/lokasi'),
    bilingual('/artikel'),
    ...(data ?? []).map(a => bilingual(`/artikel/${a.slug}`, a.updated_at)),
  ]
}
