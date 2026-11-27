# Supabase integration

- `client.ts` is the active browser client used by auth and enquiry services.
- `types.reference.ts` is the generated type snapshot supplied with the project references. It predates the Priyontor extension migration; regenerate it from the target Supabase project after applying the migrations before using it as a strict `Database` generic.
