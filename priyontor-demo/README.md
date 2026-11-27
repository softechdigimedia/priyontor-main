<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/ded55939-3a13-4890-8d55-af954a69a684

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## Admin workspace

The Priyontor admin workspace is available at `/admin`. Apply the Supabase migrations and grant an `admin` or `manager` role as described in [ADMIN_SETUP.md](./ADMIN_SETUP.md). The Metal Rates section is intentionally omitted.
