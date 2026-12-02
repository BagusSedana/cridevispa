import type { Metadata } from 'next'
import { getPublishedArticles } from '@/lib/articles'
import { getLang } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'
import { ArticleChrome } from './ArticleChrome'
import { t } from '@/content/copy'
import { withLang } from '@/lib/links'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = getLang(await searchParams)
  const c = t(lang).articles
  return pageMetadata({ path: '/artikel', lang, title: c.pageTitle, description: c.pageDesc, image: '/assets/wellness_split.jpg' })
}

export default async function ArticlesIndex({ searchParams }: Props) {
  const lang = getLang(await searchParams)
  const articles = await getPublishedArticles(lang)
  return (
    <ArticleChrome lang={lang} path="/artikel">
      <p className="meta">CrideviSPA Journal</p>
      <h1>{t(lang).articles.pageTitle}</h1>
      {articles.length === 0 && <p>{t(lang).articles.empty}</p>}
      <ul className="art-list">
        {articles.map(a => (
          <li key={a.slug}>
            <a href={withLang(`/artikel/${a.slug}`, lang)}>
              {a.category && <span className="meta">{a.category}</span>}
              <h2>{a.title}</h2>
              <p>{a.excerpt}</p>
            </a>
          </li>
        ))}
      </ul>
    </ArticleChrome>
  )
}
