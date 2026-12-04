# AI chat widget

One chatbot for any website. Fixed questions are answered straight away; everything else goes to Groq or Gemini.

## Run it on your computer

1. Copy `.env.example` to `.env` and add at least one AI key.
2. Run `npm install`, then `npm run dev`.
3. Open http://localhost:3000/admin to create and edit chatbots.

The settings pages have no login, so they only work with `npm run dev`. They are switched off online. While the dev
server is running, other people on your network may be able to open them.

## Put it online (Vercel)

1. Import the project into Vercel and connect an Upstash Redis database in its Storage tab.
2. Add `AI_PROVIDER` and your AI key as environment variables, then deploy.
3. Copy the two database settings from Vercel into your `.env` and restart `npm run dev`. From then on, changes you save
   at `/admin` go live straight away. Chatbots you made before this step are in `data/sites.json` and are not copied.
4. Set a spending limit with your AI provider. The widget limits each visitor, but it is public.

## Add it to a website

Open the chatbot in `/admin` and follow the Install tab. It covers any website, Shopify and WordPress.

## Change the code

- `widget/`: how the chat looks and behaves. Run `npm run build:widget` after changes.
- `templates/`: the starting point for each type of business.
- `lib/prompt.ts`: the AI rules that always apply.
- `npm test` runs the tests.
