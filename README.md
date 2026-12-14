# Coding AI

A browser-based coding assistant built with React, Node.js, Express, and GitHub Models.

## Setup

1. Install dependencies:
   ```bash
   npm install
   npm install --prefix client
   ```
2. Copy `.env.example` to `.env` and set `GITHUB_TOKEN`.
3. Start development mode:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173`.

## Production

```bash
npm run build
npm start
```

The production app is served at `http://localhost:3001`.
