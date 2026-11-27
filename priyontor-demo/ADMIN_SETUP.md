# Priyontor Admin Workspace

The admin workspace is served by the Priyontor storefront at `/admin`. It uses the existing Supabase Auth session and the existing `user_roles` table. No separate admin password or service-role key is introduced.

## Included admin sections

Overview, Products, Categories, Collections, Orders, Customers, Enquiries, Campaigns, Reviews, Coupons, and Store Settings. The Metal Rates section and route are intentionally not included.

## Apply database migrations

From `priyontor-demo/` run:

```bash
supabase db push
```

Or apply the SQL files in `supabase/migrations/` to the linked Supabase project in timestamp order. The new migration is:

`20261126000200_priyontor_admin_workspace.sql`

The base project already defines the catalogue, order, role, review, coupon, banner, tax, and shipping tables. The new migration adds the admin audit log, admin-only enquiry read/manage policy, enquiry status fields, and supporting indexes.

## Grant administrator access

1. Create the administrator account through Supabase Auth (or the storefront's existing sign-up flow).
2. In the Supabase SQL editor, grant the role to that exact account email:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where lower(email) = lower('admin@example.com')
on conflict (user_id, role) do nothing;
```

For a limited staff account, use `'manager'::public.app_role` instead. Only `admin` and `manager` roles can enter the workspace. The `user_roles` table and RLS policies remain the authority; hiding the UI is not treated as access control.

## Environment

Keep the existing Priyontor frontend environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`)

Never place the Supabase service-role key in frontend environment variables. The admin UI uses the anon/publishable key and Supabase RLS.

Open `/admin` on the deployed storefront after the migration and role grant have been applied.
