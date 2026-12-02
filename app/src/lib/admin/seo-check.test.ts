import { describe, it, expect } from 'vitest'
import { analyzeSeo, countWords, type SeoInput } from './seo-check'

const filler = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`).join(' ')
const good: SeoInput = {
  keyword: 'pijat panggilan denpasar',
  title: 'Pijat Panggilan Denpasar: Panduan Lengkap untuk Tamu Villa',
  slug: 'pijat-panggilan-denpasar',
  metaDescription: 'Cari pijat panggilan Denpasar yang aman dan profesional? Simak cara memilih terapis, harga, dan tips agar pijat di villa makin nyaman dan tenang.',
  excerpt: '',
  body: [
    'Pijat panggilan denpasar makin dicari tamu villa. ' + filler(120),
    '## Kenapa pijat panggilan denpasar populer',
    filler(140) + ' pijat panggilan denpasar ' + filler(100),
    '## Cara memilih terapis',
    filler(140) + ' Lihat [daftar treatment](/treatments) dan [sumber](https://who.int/x).',
    '## Harga',
    filler(140) + ' pijat panggilan denpasar ' + filler(140),
    filler(130) + ' pijat panggilan denpasar.',
    filler(120),
    '![terapis menyiapkan minyak](https://x/a.jpg)',
  ].join('\n\n'),
  hasCover: true,
  hasEnglish: true,
}

describe('analyzeSeo', () => {
  it('scores a well-optimized article highly', () => {
    const r = analyzeSeo(good)
    expect(r.words).toBeGreaterThan(1000)
    expect(r.checks.filter(c => c.level === 'fail')).toEqual([])
    expect(r.score).toBeGreaterThanOrEqual(90)
  })
  it('fails hard without a keyword or content', () => {
    const r = analyzeSeo({ ...good, keyword: '', body: 'pendek', metaDescription: '' })
    expect(r.score).toBeLessThan(50)
    expect(r.checks[0].level).toBe('fail')
  })
  it('keeps an empty article low even with a keyword', () => expect(analyzeSeo({ ...good, body: '' }).score).toBeLessThanOrEqual(30))
  it('flags a keyword missing from the title and meta description', () => {
    const r = analyzeSeo({ ...good, title: 'Panduan Lengkap Relaksasi di Bali untuk Liburan', metaDescription: 'x'.repeat(130) })
    expect(r.checks.find(c => c.id === 'kw-title')?.level).toBe('fail')
    expect(r.checks.find(c => c.id === 'kw-meta')?.level).toBe('fail')
  })
  it('warns on keyword stuffing', () => {
    const r = analyzeSeo({ ...good, body: Array(40).fill('pijat panggilan denpasar').join(' ') })
    expect(r.checks.find(c => c.id === 'density')?.level).toBe('warn')
  })
  it('is case and accent insensitive', () => expect(analyzeSeo({ ...good, keyword: 'PIJAT Panggilan Denpasar' }).checks.find(c => c.id === 'kw-title')?.level).toBe('pass'))
})

describe('countWords', () => {
  it('ignores markdown syntax and image links', () => expect(countWords('## Judul\n\n**Tebal** dan [link](https://a.b) ![alt](x.jpg)')).toBe(4))
})
