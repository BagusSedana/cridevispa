/**
 * On-page SEO checklist for an article (Indonesian version), in the spirit of Yoast/RankMath.
 * Pure function: runs live in the admin editor. It improves the odds; it cannot guarantee a page-1 ranking.
 */

export type SeoInput = {
  keyword: string
  title: string
  slug: string
  metaDescription: string
  excerpt: string
  body: string
  hasCover: boolean
  hasEnglish: boolean
}

export type CheckLevel = 'pass' | 'warn' | 'fail'
export type SeoCheck = { id: string; level: CheckLevel; text: string }
export type SeoResult = { score: number; checks: SeoCheck[]; words: number }

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()
const plain = (md: string) => md
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/[#>*_`~-]/g, ' ')
export const countWords = (md: string) => (plain(md).match(/[\p{L}\p{N}]+/gu) ?? []).length
const countOccurrences = (hay: string, needle: string) => {
  if (!needle) return 0
  let n = 0, i = 0
  while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length }
  return n
}

const WEIGHT: Record<CheckLevel, number> = { pass: 1, warn: 0.5, fail: 0 }
const CORE = new Set(['keyword', 'kw-title', 'kw-meta', 'kw-intro', 'density', 'length'])

export function analyzeSeo(input: SeoInput): SeoResult {
  const kw = norm(input.keyword)
  const title = norm(input.title)
  const body = input.body ?? ''
  const bodyText = norm(plain(body))
  const meta = (input.metaDescription || '').trim()
  const words = countWords(body)
  const checks: SeoCheck[] = []
  const add = (id: string, level: CheckLevel, text: string) => checks.push({ id, level, text })

  if (!kw) {
    add('keyword', 'fail', 'Isi kata kunci fokus — frasa yang diketik orang di Google, mis. "pijat panggilan denpasar".')
  } else {
    add('keyword', 'pass', `Kata kunci fokus: "${input.keyword.trim()}".`)
    const pos = title.indexOf(kw)
    if (pos === -1) add('kw-title', 'fail', 'Masukkan kata kunci ke judul.')
    else if (pos > title.length / 2) add('kw-title', 'warn', 'Kata kunci ada di judul, tapi lebih baik di bagian awal judul.')
    else add('kw-title', 'pass', 'Kata kunci ada di awal judul.')

    const kwSlug = kw.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const slugWords = kwSlug.split('-').filter(w => w.length > 2)
    const inSlug = slugWords.length > 0 && slugWords.every(w => input.slug.includes(w))
    add('kw-slug', inSlug ? 'pass' : 'warn', inSlug ? 'Kata kunci ada di alamat (slug).' : 'Masukkan kata-kata kunci ke slug agar alamatnya relevan.')

    add('kw-meta', meta && norm(meta).includes(kw) ? 'pass' : 'fail', meta && norm(meta).includes(kw) ? 'Kata kunci ada di deskripsi Google.' : 'Masukkan kata kunci ke deskripsi Google.')

    const firstPara = norm(plain(body.split(/\n\s*\n/).find(p => p.trim() && !p.trim().startsWith('#')) ?? ''))
    add('kw-intro', firstPara.includes(kw) ? 'pass' : 'fail', firstPara.includes(kw) ? 'Kata kunci muncul di paragraf pertama.' : 'Sebut kata kunci di paragraf pertama.')

    const headings = (body.match(/^#{2,3}\s+.+$/gm) ?? []).map(h => norm(h.replace(/^#+/, '')))
    const inHeading = headings.some(h => h.includes(kw) || kw.split(' ').filter(w => w.length > 3).every(w => h.includes(w)))
    add('kw-heading', inHeading ? 'pass' : 'warn', inHeading ? 'Kata kunci ada di subjudul.' : 'Pakai kata kunci (atau variasinya) di salah satu subjudul ##.')

    const kwWords = kw.split(' ').length
    const density = words ? (countOccurrences(bodyText, kw) * kwWords / words) * 100 : 0
    if (density === 0) add('density', 'fail', 'Kata kunci belum muncul di isi artikel.')
    else if (density < 0.5) add('density', 'warn', `Kata kunci jarang muncul (${density.toFixed(1)}%). Targetkan 0,5–2,5%.`)
    else if (density > 2.5) add('density', 'warn', `Kata kunci terlalu sering (${density.toFixed(1)}%) — bisa dianggap spam. Targetkan 0,5–2,5%.`)
    else add('density', 'pass', `Kepadatan kata kunci pas (${density.toFixed(1)}%).`)
  }

  const titleLen = input.title.trim().length
  if (titleLen >= 30 && titleLen <= 60) add('title-len', 'pass', `Panjang judul pas (${titleLen} huruf).`)
  else add('title-len', 'warn', titleLen > 60 ? `Judul ${titleLen} huruf, akan terpotong di Google. Usahakan ≤ 60.` : `Judul ${titleLen} huruf, terlalu pendek. Usahakan 30–60.`)

  const metaLen = meta.length
  if (!metaLen) add('meta-len', 'fail', 'Isi deskripsi Google (120–160 huruf) — ini teks di bawah judul hasil pencarian.')
  else if (metaLen < 120 || metaLen > 160) add('meta-len', 'warn', `Deskripsi Google ${metaLen} huruf. Idealnya 120–160.`)
  else add('meta-len', 'pass', `Panjang deskripsi Google pas (${metaLen} huruf).`)

  if (words >= 1000) add('length', 'pass', `${words} kata — cukup panjang untuk bersaing.`)
  else if (words >= 600) add('length', 'warn', `${words} kata. Artikel di halaman 1 umumnya 1.000+ kata; tambah pembahasan.`)
  else add('length', 'fail', `${words} kata — terlalu tipis. Targetkan minimal 1.000 kata.`)

  const subheads = (body.match(/^#{2,3}\s+/gm) ?? []).length
  add('subheads', subheads >= 3 ? 'pass' : 'warn', subheads >= 3 ? `${subheads} subjudul — mudah dipindai.` : 'Bagi isi dengan minimal 3 subjudul (## Subjudul).')

  const links = [...body.matchAll(/\[[^\]]*\]\(([^)\s]+)[^)]*\)/g)].map(m => m[1]).filter(u => !/\.(jpe?g|png|webp|gif)$/i.test(u))
  const internal = links.filter(u => u.startsWith('/') || /cridevispa\.com/.test(u)).length
  add('internal', internal ? 'pass' : 'warn', internal ? `${internal} link ke halaman lain di website.` : 'Tambahkan link ke halaman website sendiri, mis. [booking](/booking) atau [daftar treatment](/treatments).')
  const external = links.length - internal
  add('external', external ? 'pass' : 'warn', external ? 'Ada link ke sumber terpercaya.' : 'Tambahkan 1 link ke sumber terpercaya (jurnal/kesehatan) untuk kredibilitas.')

  const images = [...body.matchAll(/!\[([^\]]*)\]\([^)]*\)/g)]
  if (images.length && images.some(m => !m[1].trim())) add('alt', 'warn', 'Isi keterangan (alt) setiap gambar: ![keterangan](link).')
  else if (images.length) add('alt', 'pass', 'Semua gambar punya keterangan (alt).')
  add('cover', input.hasCover ? 'pass' : 'warn', input.hasCover ? 'Ada gambar sampul (tampil saat dibagikan).' : 'Tambahkan gambar sampul agar menarik saat dibagikan.')

  const longParas = body.split(/\n\s*\n/).filter(p => countWords(p) > 150).length
  add('readability', longParas ? 'warn' : 'pass', longParas ? `${longParas} paragraf terlalu panjang (>150 kata). Pecah agar enak dibaca di HP.` : 'Paragraf ringkas, enak dibaca di HP.')

  add('english', input.hasEnglish ? 'pass' : 'warn', input.hasEnglish ? 'Versi English terisi — menjangkau turis asing.' : 'Isi versi English untuk menjangkau turis asing.')

  // Core ranking signals count double; nice-to-haves count once.
  const weightOf = (id: string) => (CORE.has(id) ? 2 : 1)
  const totalWeight = checks.reduce((s, c) => s + weightOf(c.id), 0)
  const raw = Math.round((checks.reduce((s, c) => s + WEIGHT[c.level] * weightOf(c.id), 0) / totalWeight) * 100)
  let score = raw
  if (!kw) score = Math.min(score, 40) // without a focus keyword most checks can't run
  if (words < 300) score = Math.min(score, 30) // a thin page can't compete, whatever else is right
  const order: Record<CheckLevel, number> = { fail: 0, warn: 1, pass: 2 }
  return { score, words, checks: checks.sort((a, b) => order[a.level] - order[b.level]) }
}
