import { supabase } from './supabase'
import { products as bundledProducts } from '../data/products'

const bucket = 'product-images'
const fields = 'id, name, description, category, image_paths, published, created_at, updated_at'
const signedUrlCache = new Map()

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured. Follow SUPABASE_SETUP.md to connect the project.')
  return supabase
}

async function toProduct(row) {
  const client = assertClient()
  const imagePaths = row.image_paths ?? []
  const now = Date.now()
  const uncachedPaths = [...new Set(imagePaths)].filter((path) => {
    const cached = signedUrlCache.get(path)
    return !cached || cached.expiresAt - now < 300000
  })

  if (uncachedPaths.length) {
    const { data, error } = await client.storage.from(bucket).createSignedUrls(uncachedPaths, 3600)
    if (error) throw error
    for (const item of data) {
      if (item.error || !item.signedUrl) throw new Error(item.error?.message ?? 'Could not sign a product image URL.')
      signedUrlCache.set(item.path, { url: item.signedUrl, expiresAt: now + 3300000 })
    }
  }
  const images = imagePaths.map((path) => signedUrlCache.get(path)?.url).filter(Boolean)
  return {
    ...row,
    imagePaths,
    images,
    image: images[0] ?? '',
  }
}

export async function listPublishedProducts() {
  const client = assertClient()
  const { data, error } = await client.from('products').select(fields).eq('published', true).order('created_at', { ascending: false })
  if (error) throw error
  return Promise.all(data.map(toProduct))
}

export async function listAdminProducts() {
  const client = assertClient()
  const { data, error } = await client.from('products').select(fields).order('created_at', { ascending: false })
  if (error) throw error
  return Promise.all(data.map(toProduct))
}

async function uploadImages(productId, files) {
  const client = assertClient()
  const uploadedPaths = []

  try {
    for (const file of files) {
      const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-')
      const path = `${productId}/${crypto.randomUUID()}-${safeName}`
      const { error } = await client.storage.from(bucket).upload(path, file, {
        cacheControl: '3600',
        contentType: file.type || undefined,
        upsert: false,
      })
      if (error) throw error
      uploadedPaths.push(path)
    }
  } catch (error) {
    if (uploadedPaths.length) await client.storage.from(bucket).remove(uploadedPaths)
    throw error
  }

  return uploadedPaths
}

export async function createProduct({ name, description, category, published, files }) {
  const client = assertClient()
  const id = crypto.randomUUID()
  const imagePaths = await uploadImages(id, files)
  const { data, error } = await client.from('products').insert({
    id,
    name: name.trim(),
    description: description.trim(),
    category,
    image_paths: imagePaths,
    published,
  }).select(fields).single()

  if (error) {
    await client.storage.from(bucket).remove(imagePaths)
    throw error
  }
  return toProduct(data)
}

export async function importBundledProducts(onProgress = () => {}) {
  const client = assertClient()
  const { data: existingProducts, error } = await client.from('products').select('name, category')
  if (error) throw error

  const existingNames = new Set(existingProducts.map(({ name }) => name.trim().toLocaleLowerCase()))
  const results = { total: bundledProducts.length, processed: 0, imported: 0, skipped: 0, errors: [] }
  onProgress({ ...results, current: '' })

  for (const product of bundledProducts) {
    const nameKey = product.name.trim().toLocaleLowerCase()
    if (existingNames.has(nameKey)) {
      results.skipped += 1
      results.processed += 1
      onProgress({ ...results, current: product.name })
      continue
    }

    try {
      const response = await fetch(product.image)
      if (!response.ok) throw new Error(`Could not read bundled image (${response.status}).`)
      const blob = await response.blob()
      const imageName = decodeURIComponent(product.image.split('/').pop())
      const file = new File([blob], imageName, { type: blob.type || 'image/jpeg' })

      await createProduct({
        name: product.name,
        description: product.description ?? '',
        category: product.category,
        published: true,
        files: [file],
      })
      existingNames.add(nameKey)
      results.imported += 1
    } catch (error) {
      results.errors.push({ name: product.name, message: error.message })
    }

    results.processed += 1
    onProgress({ ...results, errors: [...results.errors], current: product.name })
  }

  return results
}

export async function updateProduct(product, { name, description, category, published, files }) {
  const client = assertClient()
  const newPaths = files.length ? await uploadImages(product.id, files) : product.imagePaths
  const { data, error } = await client.from('products').update({
    name: name.trim(),
    description: description.trim(),
    category,
    image_paths: newPaths,
    published,
  }).eq('id', product.id).select(fields).single()

  if (error) {
    if (files.length) await client.storage.from(bucket).remove(newPaths)
    throw error
  }

  if (files.length && product.imagePaths.length) {
    const { error: cleanupError } = await client.storage.from(bucket).remove(product.imagePaths)
    if (cleanupError) console.error('Product was updated but old image cleanup failed:', cleanupError)
  }
  return toProduct(data)
}

export async function deleteProduct(product) {
  const client = assertClient()
  const { error } = await client.from('products').delete().eq('id', product.id)
  if (error) throw error
  if (product.imagePaths.length) {
    const { error: cleanupError } = await client.storage.from(bucket).remove(product.imagePaths)
    if (cleanupError) throw new Error(`Product deleted, but old image cleanup failed: ${cleanupError.message}`)
  }
}

export async function setProductPublished(productId, published) {
  const client = assertClient()
  const { data, error } = await client.from('products').update({ published }).eq('id', productId).select(fields).single()
  if (error) throw error
  return toProduct(data)
}

export async function subscribeToPublishedProducts(onChange) {
  const client = assertClient()
  const channel = client.channel('public-products-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, onChange)
    .subscribe()
  return () => client.removeChannel(channel)
}
