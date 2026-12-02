'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/supabase/server'
import { coverPathFromUrl, parsePriceForm, parseTreatmentForm, validateCoverFile } from '@/lib/admin/validate'

export type ActionState = { message: string; ok?: boolean } | null

function refreshPublic(treatmentId?: string) {
  revalidatePath('/', 'layout')
  revalidatePath('/admin/treatments')
  if (treatmentId) revalidatePath(`/admin/treatments/${treatmentId}`)
}

type Db = Awaited<ReturnType<typeof createServerClient>>

/** Upload the optional 'photo' file to the article-images bucket under treatments/. Admin-only reference photo. */
async function uploadPhoto(db: Db, form: FormData): Promise<{ url?: string; error?: string }> {
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0) return {}
  const problem = validateCoverFile(file)
  if (problem) return { error: problem }
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `treatments/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await db.storage.from('article-images').upload(path, file, { contentType: file.type })
  if (error) return { error: 'Upload foto gagal.' }
  return { url: db.storage.from('article-images').getPublicUrl(path).data.publicUrl }
}

/** Delete a photo we uploaded; failures are ignored (an orphaned file is harmless). */
async function removePhoto(db: Db, url: string | null | undefined): Promise<void> {
  const path = coverPathFromUrl(url)
  if (path) await db.storage.from('article-images').remove([path])
}

export async function saveTreatment(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const parsed = parseTreatmentForm(form)
  if (!parsed.ok) return { message: parsed.error }
  const id = String(form.get('id') ?? '')
  const db = await createServerClient()
  const photo = await uploadPhoto(db, form)
  if (photo.error) return { message: photo.error }
  const removeOld = form.get('remove_photo') === 'on'
  const duplicate = { message: 'Nama ini sudah dipakai di kategori yang sama.' }
  if (id) {
    const { data: before } = photo.url || removeOld ? await db.from('treatments').select('image_url').eq('id', id).single() : { data: null }
    const row = { ...parsed.data, ...(photo.url ? { image_url: photo.url } : removeOld ? { image_url: null } : {}) }
    const { error } = await db.from('treatments').update(row).eq('id', id)
    if (error) {
      await removePhoto(db, photo.url)
      return error.code === '23505' ? duplicate : { message: 'Gagal menyimpan.' }
    }
    if (photo.url || removeOld) await removePhoto(db, before?.image_url)
    refreshPublic(id)
    return { message: 'Tersimpan.', ok: true }
  }
  const { data, error } = await db.from('treatments').insert({ ...parsed.data, image_url: photo.url ?? null, sort_order: 999 }).select('id').single()
  if (error) {
    await removePhoto(db, photo.url)
    return error.code === '23505' ? duplicate : { message: 'Gagal menyimpan.' }
  }
  refreshPublic(data.id)
  redirect(`/admin/treatments/${data.id}`)
}

export async function setTreatmentActive(id: string, active: boolean): Promise<void> {
  await requireAdmin()
  const db = await createServerClient()
  const { error } = await db.from('treatments').update({ is_active: active }).eq('id', id)
  if (error) throw new Error('Gagal mengubah status treatment')
  refreshPublic(id)
}

/**
 * Swap sort_order with the neighbour above (-1) or below (+1) inside the same category.
 * Only rows whose position changes are written (normally two). Not a single transaction: if one write
 * fails the order may be briefly off, which the next move repairs; the error is surfaced, never swallowed.
 */
export async function moveTreatment(id: string, direction: -1 | 1): Promise<void> {
  await requireAdmin()
  const db = await createServerClient()
  const { data: me, error: meError } = await db.from('treatments').select('id,category_id').eq('id', id).single()
  if (meError || !me) throw new Error('Treatment tidak ditemukan')
  const { data: list, error: listError } = await db.from('treatments').select('id,sort_order').eq('category_id', me.category_id).order('sort_order').order('name')
  if (listError || !list) throw new Error('Gagal membaca urutan treatment')
  const i = list.findIndex(t => t.id === id)
  const j = i + direction
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  const changed = list.map((t, order) => ({ id: t.id, order, old: t.sort_order })).filter(t => t.order !== t.old)
  const results = await Promise.all(changed.map(t => db.from('treatments').update({ sort_order: t.order }).eq('id', t.id)))
  if (results.some(r => r.error)) throw new Error('Gagal menyimpan urutan treatment')
  refreshPublic()
}

export async function savePrice(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const parsed = parsePriceForm(form)
  if (!parsed.ok) return { message: parsed.error }
  const treatmentId = String(form.get('treatment_id') ?? '')
  const id = String(form.get('id') ?? '')
  const db = await createServerClient()
  const { error } = id
    ? await db.from('treatment_prices').update(parsed.data).eq('id', id)
    : await db.from('treatment_prices').insert({ ...parsed.data, treatment_id: treatmentId, sort_order: 99 })
  if (error) return { message: 'Gagal menyimpan harga.' }
  refreshPublic(treatmentId)
  return { message: 'Harga tersimpan.', ok: true }
}

export async function deletePrice(id: string, treatmentId: string): Promise<void> {
  await requireAdmin()
  const db = await createServerClient()
  const { error } = await db.from('treatment_prices').delete().eq('id', id)
  if (error) throw new Error('Gagal menghapus harga')
  refreshPublic(treatmentId)
}
