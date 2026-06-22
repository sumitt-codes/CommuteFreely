TRAVELBUDDY is a light-themed city commute assistant with landing, city selection, metro maps, and curated demo travel plans.

## Getting Started

### 1) Install

```bash
npm install
```

### 2) Configure environment variables

Create `.env.local`:

```bash
NEXT_PUBLIC_GOOGLE_API_KEY=your_google_api_key_here
GEMINI_API_KEY=your_api_key_here
```

`NEXT_PUBLIC_GOOGLE_API_KEY` is optional (autocomplete).  
`/api/generateRoute` uses curated demo route data from `lib/routesData.ts`.

### 3) Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Supported Cities

- Bengaluru
- Delhi
- Hyderabad

## API

- `POST /api/route`
- Body: `{ "from": string, "to": string, "mode": string }`
- Returns a structured journey response with totals + timeline steps.
- `POST /api/generateRoute`
- Body: `{ "from": string, "to": string, "city": string }`
- Returns curated JSON route data used to build timeline and route cards.

## Deploy

Deployed on Vercel as a unified Next.js App Router project.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```
