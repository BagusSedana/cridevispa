import { describe, it, expect } from 'vitest'
import { parsePriceForm, parseTreatmentForm } from './validate'

const fd = (o: Record<string, string>) => { const f = new FormData(); Object.entries(o).forEach(([k, v]) => f.set(k, v)); return f }

describe('parsePriceForm', () => {
  it('accepts minutes + price, ignoring "Rp" and dots', () => {
    expect(parsePriceForm(fd({ duration_minutes: '60', price_idr: 'Rp 250.000' }))).toEqual({ ok: true, data: { duration_minutes: 60, duration_label_id: null, duration_label_en: null, price_idr: 250000 } })
  })
  it('accepts a text label without minutes (packages)', () => {
    const r = parsePriceForm(fd({ duration_minutes: '', duration_label_id: '2,5 jam', duration_label_en: '2.5 hours', price_idr: '650000' }))
    expect(r).toEqual({ ok: true, data: { duration_minutes: null, duration_label_id: '2,5 jam', duration_label_en: '2.5 hours', price_idr: 650000 } })
  })
  it('rejects zero price', () => expect(parsePriceForm(fd({ duration_minutes: '60', price_idr: '0' }))).toEqual({ ok: false, error: 'Harga harus lebih dari 0.' }))
  it('rejects decimals', () => expect(parsePriceForm(fd({ duration_minutes: '60', price_idr: '250000,50' })).ok).toBe(false))
  it('rejects neither minutes nor label', () => expect(parsePriceForm(fd({ duration_minutes: '', price_idr: '1000' }))).toEqual({ ok: false, error: 'Isi durasi (menit) atau label durasi.' }))
})

describe('parseTreatmentForm', () => {
  it('requires a name', () => expect(parseTreatmentForm(fd({ name: ' ', category_id: 'c' }))).toEqual({ ok: false, error: 'Nama treatment wajib diisi.' }))
  it('trims fields and maps empty badges to null', () => {
    const r = parseTreatmentForm(fd({ name: ' Lulur ', category_id: 'c', desc_id: ' a ', desc_en: 'b', badge_id: '', badge_en: '' }))
    expect(r).toEqual({ ok: true, data: { name: 'Lulur', category_id: 'c', desc_id: 'a', desc_en: 'b', icon: null, badge_id: null, badge_en: null } })
  })
})

import { parseArticleForm, validateCoverFile } from './validate'

describe('validateCoverFile', () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], 'a', { type })
  it('accepts a 1 MB jpeg', () => expect(validateCoverFile(file('image/jpeg', 1024 * 1024))).toBeNull())
  it('rejects a pdf', () => expect(validateCoverFile(file('application/pdf', 10))).toBe('Gambar harus JPG, PNG atau WebP.'))
  it('rejects over 2 MB', () => expect(validateCoverFile(file('image/png', 2 * 1024 * 1024 + 1))).toBe('Ukuran gambar maksimal 2 MB.'))
})

describe('parseArticleForm', () => {
  it('derives the slug from the Indonesian title when empty', () => {
    const r = parseArticleForm(fd({ title_id: 'Manfaat Lulur Bali', slug: '' }))
    expect(r.ok && r.data.slug).toBe('manfaat-lulur-bali')
  })
  it('normalizes a typed slug', () => {
    const r = parseArticleForm(fd({ title_id: 'X', slug: 'Pijat Bali!' }))
    expect(r.ok && r.data.slug).toBe('pijat-bali')
  })
  it('requires the Indonesian title', () => expect(parseArticleForm(fd({ title_id: '' }))).toEqual({ ok: false, error: 'Judul (Indonesia) wajib diisi.' }))
})

import { coverPathFromUrl } from './validate'
describe('coverPathFromUrl', () => {
  const base = 'https://xvgngrmjfqqazeijmylx.supabase.co/storage/v1/object/public/article-images/'
  it('extracts our cover path', () => expect(coverPathFromUrl(`${base}covers/1-ab.jpg`)).toBe('covers/1-ab.jpg'))
  it('ignores external URLs and other buckets', () => {
    expect(coverPathFromUrl('https://example.com/a.jpg')).toBeNull()
    expect(coverPathFromUrl('https://x.supabase.co/storage/v1/object/public/other/covers/a.jpg')).toBeNull()
  })
  it('refuses path traversal and nested paths', () => {
    expect(coverPathFromUrl(`${base}covers/../secret.jpg`)).toBeNull()
    expect(coverPathFromUrl(`${base}other/a.jpg`)).toBeNull()
  })
  it('handles empty values', () => expect(coverPathFromUrl(null)).toBeNull())
})

describe('coverPathFromUrl (treatment photos)', () => {
  const base = 'https://xvgngrmjfqqazeijmylx.supabase.co/storage/v1/object/public/article-images/'
  it('accepts treatment photo paths', () => expect(coverPathFromUrl(`${base}treatments/1-ab.webp`)).toBe('treatments/1-ab.webp'))
})
