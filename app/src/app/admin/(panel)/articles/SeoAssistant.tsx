'use client'
import { useEffect, useRef, useState } from 'react'
import { analyzeSeo, type SeoInput } from '@/lib/admin/seo-check'
import { slugify } from '@/lib/slug'

const val = (form: HTMLFormElement, name: string) => {
  const el = form.elements.namedItem(name)
  return el && 'value' in el ? String(el.value ?? '') : ''
}
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

/**
 * Live SEO score, checklist and Google snippet preview for the article form it sits in.
 * Reads the surrounding form's fields on every edit; only the focus keyword is its own (saved) field.
 */
export function SeoAssistant({ defaultKeyword, hasCover }: { defaultKeyword: string; hasCover: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [input, setInput] = useState<SeoInput | null>(null)

  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const read = () => {
      const cover = form.elements.namedItem('cover') as HTMLInputElement | null
      setInput({
        keyword: val(form, 'focus_keyword'),
        title: val(form, 'title_id'),
        slug: val(form, 'slug') ? slugify(val(form, 'slug')) : slugify(val(form, 'title_id')),
        metaDescription: val(form, 'meta_description_id'),
        excerpt: val(form, 'excerpt_id'),
        body: val(form, 'body_id'),
        hasCover: hasCover || !!cover?.files?.length,
        hasEnglish: val(form, 'body_en').trim().length > 200,
      })
    }
    read()
    form.addEventListener('input', read)
    form.addEventListener('change', read)
    return () => { form.removeEventListener('input', read); form.removeEventListener('change', read) }
  }, [hasCover])

  const r = input ? analyzeSeo(input) : null
  const level = !r ? 'bad' : r.score >= 80 ? 'good' : r.score >= 50 ? 'ok' : 'bad'
  const desc = input ? (input.metaDescription || input.excerpt || 'Isi deskripsi Google agar teks ini tidak dipilih acak oleh Google.') : ''

  return (
    <section className="panel" ref={ref}>
      <div className="adm-panel-head"><h2>SEO Booster</h2><span className="muted">Dihitung otomatis saat mengetik</span></div>
      <div className="adm-seo-grid">
        <div>
          <label htmlFor="focus_keyword" style={{ marginTop: 0 }}>Kata kunci fokus</label>
          <input id="focus_keyword" name="focus_keyword" defaultValue={defaultKeyword} maxLength={80} placeholder="mis. pijat panggilan denpasar" />
          <p className="muted">Satu frasa yang ingin dimenangkan di Google. Pilih yang spesifik (lokasi + layanan) — lebih mudah naik ke halaman 1 daripada kata umum seperti &quot;pijat&quot;.</p>

          <label>Pratinjau di Google</label>
          <div className="adm-serp">
            <div className="adm-serp-url">www.cridevispa.com › artikel › {input?.slug || 'judul-artikel'}</div>
            <div className="adm-serp-title">{cut(`${input?.title || 'Judul artikel'} | CrideviSPA`, 62)}</div>
            <div className="adm-serp-desc">{cut(desc, 160)}</div>
          </div>
        </div>

        <div>
          {r && (
            <>
              <div className="adm-seo-score">
                <div className={`adm-seo-ring adm-seo-${level}`}>{r.score}</div>
                <div>
                  <strong>{level === 'good' ? 'Bagus — siap bersaing' : level === 'ok' ? 'Lumayan — masih bisa ditingkatkan' : 'Perlu perbaikan'}</strong>
                  <div className="muted">{r.words} kata · perbaiki poin merah dulu, lalu kuning</div>
                </div>
              </div>
              <ul className="adm-checks">
                {r.checks.map(c => <li key={c.id} className={c.level}>{c.text}</li>)}
              </ul>
            </>
          )}
        </div>
      </div>
      <p className="muted" style={{ marginTop: 14 }}>Skor ini mengukur optimasi di halaman. Peringkat Google juga dipengaruhi umur domain, link dari website lain, ulasan Google Business, dan kecepatan situs — tidak ada jaminan halaman 1, tapi skor hijau memberi peluang terbaik.</p>
    </section>
  )
}
