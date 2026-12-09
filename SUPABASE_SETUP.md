# Supabase setup

The catalogue admin uses Supabase Auth, Postgres, Storage, and Realtime. Product writes are authorized by database policies; frontend route checks are only an additional UX gate.

## 1. Create a Supabase project

Create a project in the Supabase dashboard. In SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). This creates the catalogue tables, the public image bucket, RLS policies, and the Realtime publication entry.

The `product-images` bucket is private. The public gallery requests short-lived signed URLs only for paths linked to published products; verified administrators can sign any catalogue image. Only users granted admin membership can insert, update, or delete files. The bucket accepts JPEG, PNG, WEBP, and GIF up to 10 MB per file.

## 2. Configure the application

Copy `.env.example` to `.env.local`, then set the project URL and publishable/anon key from **Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Restart `npm run dev` after changing environment variables. Never put a `service_role` key in a `VITE_` variable, the browser, or source control. The publishable/anon key is intended for browser use because RLS protects the database and storage.

## 3. Create and authorize the first administrator

In **Authentication → Users**, create the administrator account and confirm its UUID. Then run this in SQL Editor, replacing the email with the exact account email:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'admin@example.com'
on conflict (user_id) do nothing;
```

Only add trusted operator accounts to `admin_users`. There is deliberately no public sign-up page and no browser action for granting admin roles. To revoke access, delete the matching row from `public.admin_users` or disable the Auth user.

## 4. Use the panel

Run `npm run dev` and visit `/admin`. Sign in with the authorized account. Product image selection accepts multiple files; replacing images uploads the new files, updates the product record, and removes previous files. Product deletion requires confirmation. Publishing and unpublishing update the live public catalogue immediately.

The public gallery queries only published rows and listens for product changes through Supabase Realtime. If no Supabase environment is configured, the existing bundled catalogue remains as a local preview; the admin panel displays setup guidance and never saves new products to local files or browser storage.

## Access model

- Anonymous and authenticated visitors can select only rows where `published = true`.
- Authenticated users can read unpublished rows and write catalogue data only when their `auth.uid()` is listed in `public.admin_users`.
- Storage object writes and deletes use the same administrator check.
- The image bucket is private; public users can only obtain short-lived URLs for files attached to published products.
- The admin membership table has RLS enabled and grants authenticated users read access only to their own membership row.
