import { useEffect, useState } from 'react'
import { ArrowLeft, Eye, EyeOff, ImagePlus, LogOut, Pencil, Plus, Save, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { createProduct, deleteProduct, importBundledProducts, listAdminProducts, setProductPublished, updateProduct } from '../lib/products'
import { products as bundledProducts } from '../data/products'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import './admin.css'

const productCategories = ['Bangles', 'Bali', 'Rings', 'Earrings', 'Bracelets']

export default function AdminApp() {
  const [user, setUser] = useState(null)
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(isSupabaseConfigured)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!supabase) return undefined
    let mounted = true

    const verifySession = async (session) => {
      if (!mounted) return
      if (!session) {
        setUser(null)
        setAuthorized(false)
        setChecking(false)
        return
      }

      setChecking(true)
      setUser(session.user)
      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (!mounted) return
      if (error || !data) {
        setAuthorized(false)
        setNotice(error ? `Could not verify admin access: ${error.message}` : 'This account is not authorized to administer the catalogue.')
        await supabase.auth.signOut()
      } else {
        setAuthorized(true)
        setNotice('')
      }
      setChecking(false)
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setNotice(error.message)
      verifySession(data?.session ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      Promise.resolve().then(() => verifySession(session))
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (!isSupabaseConfigured) return <SetupRequired />
  if (checking) return <AdminMessage>Verifying administrator access...</AdminMessage>
  if (!authorized || !user) {
    return <AdminLogin notice={notice} onNotice={setNotice} />
  }
  return <AdminDashboard user={user} onSignedOut={() => { setAuthorized(false); setUser(null) }} />
}

function SetupRequired() {
  return (
    <main className="admin-shell">
      <section className="admin-message-panel">
        <a className="admin-back" href="/"><ArrowLeft size={17} /> Return to showcase</a>
        <ShieldCheck size={30} />
        <p className="admin-kicker">DISHA IMITATION + DI JEWELLERY</p>
        <h1>Connect Supabase to enable administration</h1>
        <p>The admin route is ready, but this project has no Supabase credentials configured. Run <code>supabase/schema.sql</code> in the Supabase SQL Editor, copy <code>.env.example</code> to <code>.env.local</code>, and add the project URL and publishable key.</p>
        <p className="admin-setup-note">Then create an Auth user and grant its UUID in <code>public.admin_users</code>. Full instructions: <strong>SUPABASE_SETUP.md</strong>.</p>
        <small>Credentials belong in a local <code>.env</code> file and must never include a service-role key.</small>
      </section>
    </main>
  )
}

function AdminMessage({ children, inline = false }) {
  if (inline) return <div className="admin-inline-loading"><span className="admin-spinner" />{children}</div>
  return <main className="admin-shell"><div className="admin-loading"><span className="admin-spinner" />{children}</div></main>
}

function AdminLogin({ notice, onNotice }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    onNotice('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      onNotice(error.message)
      setBusy(false)
    }
  }

  return (
    <main className="admin-shell">
      <section className="admin-login-panel">
        <a className="admin-back" href="/"><ArrowLeft size={17} /> Return to showcase</a>
        <div className="admin-emblem"><ShieldCheck size={24} /></div>
        <p className="admin-kicker">PRIVATE CATALOGUE MANAGEMENT</p>
        <h1>Administrator sign in</h1>
        <p className="admin-intro">Sign in with an authorized Supabase account to manage the jewellery catalogue.</p>
        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {notice && <p className="admin-error" role="alert">{notice}</p>}
          <button className="admin-button admin-button-primary" type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in securely'}</button>
        </form>
        <p className="admin-login-footnote">Administrator access is granted by the project owner in Supabase.</p>
      </section>
    </main>
  )
}

function AdminDashboard({ user, onSignedOut }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(null)
  const [editorProduct, setEditorProduct] = useState(undefined)

  async function refresh() {
    setLoading(true)
    setLoadError('')
    try {
      setItems(await listAdminProducts())
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  async function handleSave(values) {
    setSaving(true)
    setNotice('')
    try {
      if (editorProduct) await updateProduct(editorProduct, values)
      else await createProduct(values)
      setEditorProduct(undefined)
      setNotice(editorProduct ? 'Product changes saved.' : 'Product added to the catalogue.')
      await refresh()
    } catch (error) {
      setNotice(`Could not save product: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  async function handleImportBundledProducts() {
    if (!window.confirm(`Import any missing bundled products (${bundledProducts.length} total) to Supabase? Existing name/category matches will be skipped.`)) return

    setImporting(true)
    setNotice('')
    setImportProgress({ total: bundledProducts.length, processed: 0, imported: 0, skipped: 0, errors: [], current: '' })
    try {
      const result = await importBundledProducts(setImportProgress)
      setImportProgress(result)
      setNotice(`Import finished: ${result.imported} uploaded, ${result.skipped} already present, ${result.errors.length} failed.`)
      await refresh()
    } catch (error) {
      setNotice(`Could not import bundled products: ${error.message}`)
    } finally {
      setImporting(false)
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete “${product.name}” and its stored images? This cannot be undone.`)) return
    setNotice('')
    try {
      await deleteProduct(product)
      setNotice('Product deleted.')
      await refresh()
    } catch (error) {
      setNotice(`Could not delete product: ${error.message}`)
      await refresh()
    }
  }

  async function handlePublish(product) {
    setNotice('')
    try {
      await setProductPublished(product.id, !product.published)
      setItems((current) => current.map((item) => item.id === product.id ? { ...item, published: !product.published } : item))
      setNotice(product.published ? 'Product is now unpublished.' : 'Product is now published.')
    } catch (error) {
      setNotice(`Could not update publication status: ${error.message}`)
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut()
    if (error) setNotice(`Could not sign out: ${error.message}`)
    else onSignedOut()
  }

  const publishedCount = items.filter((item) => item.published).length

  return (
    <main className="admin-dashboard">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/">DI <span>CATALOGUE</span></a>
        <div className="admin-user-menu"><span>{user.email}</span><button type="button" className="admin-button admin-button-quiet" onClick={handleSignOut}><LogOut size={16} />Sign out</button></div>
      </header>
      <div className="admin-content">
        <div className="admin-page-heading">
          <div><p className="admin-kicker">MANAGEMENT</p><h1>Product catalogue</h1><p>Manage the live public jewellery collection.</p></div>
          <a className="admin-button admin-button-quiet" href="/"><ArrowLeft size={16} />View showcase</a>
        </div>
        <section className="admin-stats" aria-label="Catalogue totals">
          <div><span>Total products</span><strong>{items.length}</strong></div>
          <div><span>Published</span><strong>{publishedCount}</strong></div>
          <div><span>Unpublished</span><strong>{items.length - publishedCount}</strong></div>
        </section>
        {(notice || loadError) && <p className={loadError || notice.startsWith('Could not') || notice.includes('failed') ? 'admin-alert admin-alert-error' : 'admin-alert'} role="status">{loadError || notice}</p>}
        {importProgress && (
          <section className="admin-import-progress" aria-live="polite" aria-label="Bundled product import progress">
            <div className="admin-import-progress-heading"><strong>{importing ? 'Importing bundled products' : 'Bundled product import'}</strong><span>{importProgress.processed} / {importProgress.total}</span></div>
            <progress max={importProgress.total} value={importProgress.processed} />
            <p>{importProgress.imported} uploaded · {importProgress.skipped} skipped · {importProgress.errors.length} failed{importProgress.current && importing ? ` · ${importProgress.current}` : ''}</p>
            {importProgress.errors.length > 0 && <ul>{importProgress.errors.map((error) => <li key={`${error.name}-${error.message}`}><strong>{error.name}:</strong> {error.message}</li>)}</ul>}
          </section>
        )}
        {editorProduct !== undefined && (
          <ProductEditor
            key={editorProduct?.id ?? 'new-product'}
            product={editorProduct}
            busy={saving}
            onCancel={() => setEditorProduct(undefined)}
            onSave={handleSave}
          />
        )}
        <section className="admin-products-section">
          <div className="admin-section-heading"><div><h2>Products</h2><p>Only published products appear in the public collection.</p></div><div className="admin-heading-actions"><button type="button" className="admin-button admin-button-quiet admin-import-button" disabled={importing || loading} onClick={handleImportBundledProducts}><Upload size={16} />{importing ? 'Importing...' : 'Import bundled products'}</button><button type="button" className="admin-button admin-button-primary" onClick={() => setEditorProduct(null)}><Plus size={17} />Add product</button></div></div>
          {loading ? <AdminMessage inline>Loading products...</AdminMessage> : loadError ? <div className="admin-empty">Products could not be loaded. Check Supabase setup and RLS policies.</div> : items.length ? (
            <div className="admin-product-list">
              {items.map((product) => (
                <article className="admin-product-row" key={product.id}>
                  {product.image ? <img className="admin-product-thumb" src={product.image} alt="" /> : <div className="admin-product-thumb admin-product-placeholder"><ImagePlus size={20} /></div>}
                  <div className="admin-product-info"><div className="admin-product-title"><h3>{product.name}</h3><span className={product.published ? 'admin-status published' : 'admin-status'}>{product.published ? 'Published' : 'Unpublished'}</span></div><p>{product.category} · {product.images.length} image{product.images.length === 1 ? '' : 's'}</p><p className="admin-product-description">{product.description || 'No description'}</p></div>
                  <div className="admin-product-actions">
                    <button type="button" className="admin-icon-button" title="Edit product" aria-label={`Edit ${product.name}`} onClick={() => setEditorProduct(product)}><Pencil size={17} /></button>
                    <button type="button" className="admin-button admin-button-small" onClick={() => handlePublish(product)}>{product.published ? <><EyeOff size={15} />Unpublish</> : <><Eye size={15} />Publish</>}</button>
                    <button type="button" className="admin-icon-button danger" title="Delete product" aria-label={`Delete ${product.name}`} onClick={() => handleDelete(product)}><Trash2 size={17} /></button>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="admin-empty">No products yet. Add a product and publish it when it is ready.</div>}
        </section>
      </div>
    </main>
  )
}

function ProductEditor({ product, busy, onCancel, onSave }) {
  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [category, setCategory] = useState(product?.category ?? productCategories[0])
  const [published, setPublished] = useState(product?.published ?? false)
  const [files, setFiles] = useState([])
  const [validationError, setValidationError] = useState('')

  function submit(event) {
    event.preventDefault()
    if (!product && files.length === 0) {
      setValidationError('Select at least one product image.')
      return
    }
    setValidationError('')
    onSave({ name, description, category, published, files })
  }

  return (
    <section className="admin-editor" aria-labelledby="product-editor-heading">
      <div className="admin-editor-heading"><div><p className="admin-kicker">{product ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</p><h2 id="product-editor-heading">{product ? 'Update product details' : 'Add to the collection'}</h2></div><button type="button" className="admin-icon-button" aria-label="Close product form" onClick={onCancel}><X size={19} /></button></div>
      <form className="admin-product-form" onSubmit={submit}>
        <label>Product name<input maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Floral Kundan Bangles" /></label>
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{productCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="admin-field-full">Description<textarea rows={3} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the design and details." /></label>
        <div className="admin-field-full admin-upload-field">
          <label htmlFor="product-images">Product images {product ? '(select files to replace all current images)' : '(select one or more)'}</label>
          <label className="admin-dropzone" htmlFor="product-images"><Upload size={19} /><span>{files.length ? `${files.length} image${files.length === 1 ? '' : 's'} selected` : 'Choose JPG, PNG, WEBP, or GIF images'}</span><input id="product-images" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /></label>
          {product?.images?.length > 0 && !files.length && <div className="admin-current-images">{product.images.map((image, index) => <img src={image} alt={`Current product image ${index + 1}`} key={image} />)}</div>}
          {files.length > 0 && <p className="admin-file-summary">{files.map((file) => file.name).join(', ')}</p>}
        </div>
        <label className="admin-publish-toggle"><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /><span><strong>Published</strong><small>Visible in the public collection immediately after saving.</small></span></label>
        {validationError && <p className="admin-error admin-field-full" role="alert">{validationError}</p>}
        <div className="admin-form-actions admin-field-full"><button type="button" className="admin-button admin-button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="admin-button admin-button-primary" disabled={busy}>{busy ? 'Saving...' : <><Save size={16} />{product ? 'Save changes' : 'Create product'}</>}</button></div>
      </form>
    </section>
  )
}
