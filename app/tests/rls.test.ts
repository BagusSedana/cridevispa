// Integration test against the real Supabase project. Needs app/.env.local.
import 'dotenv/config'
import { config } from 'dotenv'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'

config({ path: '.env.local' })
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const ready = Boolean(url && anonKey && serviceKey)

describe.skipIf(!ready)('row level security (anon key)', () => {
  const anon = createClient(url, anonKey, { auth: { persistSession: false } })
  const service = createClient(url, serviceKey, { auth: { persistSession: false } })
  const slug = `rls-test-draft-${Date.now()}`
  let categoryId = ''
  let inactiveId = ''
  let inactivePriceId = ''

  beforeAll(async () => {
    const cat = await service.from('categories').upsert({ key: 'rls-test', name_id: 'Tes', name_en: 'Test' }, { onConflict: 'key' }).select('id').single()
    categoryId = cat.data!.id
    const t = await service.from('treatments').insert({ category_id: categoryId, name: `Inactive ${Date.now()}`, is_active: false }).select('id').single()
    inactiveId = t.data!.id
    const p = await service.from('treatment_prices').insert({ treatment_id: inactiveId, duration_minutes: 60, price_idr: 123000 }).select('id').single()
    inactivePriceId = p.data!.id
    await service.from('articles').insert({ slug, title_id: 'Draft', published: false })
  })

  afterAll(async () => {
    await service.from('articles').delete().eq('slug', slug)
    await service.from('treatments').delete().eq('id', inactiveId)
    await service.from('categories').delete().eq('id', categoryId)
  })

  it('positive control: anon key is valid and can read categories', async () => {
    const { data, error } = await anon.from('categories').select('id').eq('id', categoryId)
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
  })
  it('cannot read bookings', async () => {
    const { data } = await anon.from('bookings').select('id')
    expect(data ?? []).toHaveLength(0)
  })
  it('cannot insert bookings', async () => {
    const { error } = await anon.from('bookings').insert({ name: 'x', phone: '6281234567890', booking_date: '2030-01-01', booking_time: '10:00', items: [], total_idr: 0 })
    expect(error).not.toBeNull()
  })
  it('cannot insert treatments', async () => {
    const { error } = await anon.from('treatments').insert({ category_id: categoryId, name: 'Hack' })
    expect(error).not.toBeNull()
  })
  it('does not see unpublished articles', async () => {
    const { data } = await anon.from('articles').select('slug').eq('slug', slug)
    expect(data ?? []).toHaveLength(0)
  })
  it('does not see inactive treatments', async () => {
    const { data } = await anon.from('treatments').select('id').eq('id', inactiveId)
    expect(data ?? []).toHaveLength(0)
  })
  it('does not see prices of inactive treatments', async () => {
    const { data } = await anon.from('treatment_prices').select('id').eq('id', inactivePriceId)
    expect(data ?? []).toHaveLength(0)
  })
  it('cannot update or delete catalog rows (RLS filters them silently)', async () => {
    const { data: before } = await service.from('categories').select('name_id').eq('id', categoryId).single()
    await anon.from('categories').update({ name_id: 'Hacked' }).eq('id', categoryId)
    await anon.from('categories').delete().eq('id', categoryId)
    const { data: after } = await service.from('categories').select('name_id').eq('id', categoryId).single()
    expect(after?.name_id).toBe(before?.name_id)
  })
  it('cannot change prices', async () => {
    const { data: any } = await service.from('treatment_prices').select('id,price_idr').limit(1).single()
    await anon.from('treatment_prices').update({ price_idr: 1 }).eq('id', any!.id)
    const { data: after } = await service.from('treatment_prices').select('price_idr').eq('id', any!.id).single()
    expect(after?.price_idr).toBe(any!.price_idr)
  })
  it('cannot read the admins list', async () => {
    const { data } = await anon.from('admins').select('user_id')
    expect(data ?? []).toHaveLength(0)
  })
  it('cannot upload to the article image bucket', async () => {
    const { error } = await anon.storage.from('article-images').upload(`covers/rls-test-${Date.now()}.txt`, new Blob(['x'], { type: 'text/plain' }))
    expect(error).not.toBeNull()
  })
})
