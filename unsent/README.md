# unsent.

an experimental, mobile-first private writing space. the primary experience is designed for iphone; the same account and entries work on macbook.

## included in this starter

- responsive next.js app with custom visual identity
- email/password sign-up and sign-in through supabase
- private per-user entries protected by row-level security
- create, edit, delete, search, filter, and random-entry flows
- people field and three appearance modes
- pwa manifest and custom svg app icon

## setup

1. create a project at https://supabase.com
2. open the SQL editor and run `supabase/schema.sql`
3. copy `.env.example` to `.env.local` and fill in the project URL and anon key
4. in Supabase Authentication > URL Configuration, add your local URL and deployed Vercel URL to the allowed redirect URLs
5. install dependencies and run:

```bash
npm install
npm run dev
```

6. deploy the project to Vercel by importing its Git repository and adding the same two environment variables.

## important

- never put a Supabase service-role key in this frontend.
- the anon key is intended for client-side use; row-level security is what protects each user's data.
- for production, configure email confirmation and a custom SMTP provider in Supabase.
- this starter uses Supabase Auth's default email confirmation flow. review the auth email template and redirect settings before inviting users.
- the icon is an initial vector identity asset and can be refined later without changing the app architecture.
