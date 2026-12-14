# Coding AI

A cross-platform coding assistant with a shared React interface, Node.js orchestration engine, optional local Ollama inference, and optional GitHub Models fallback.

## What works without a hosted AI API

- The app starts without a provider token.
- A deterministic static-analysis fallback reports configured code-risk patterns and code metrics.
- Conversation history is stored locally in `data/memory.json`.
- For generative local inference, install Ollama and pull a coding model. The default is `qwen2.5-coder:3b`.
- GitHub Models is an optional hosted fallback when `GITHUB_TOKEN` is configured.

A static analyzer is not an LLM. The offline fallback does not claim to perform open-ended reasoning or train a model.

## Development

Requirements: Node.js 22+.

```bash
npm install
npm install --prefix client
cp .env.example .env
npm run dev
```

Open http://localhost:5173. Backend listens on http://127.0.0.1:3001.

## Local model (optional)

Install Ollama, pull a coding model, and keep its service running:

```bash
ollama pull qwen2.5-coder:3b
```

Set `OLLAMA_BASE_URL` and `OLLAMA_MODEL` in `.env`. No GitHub token is needed for this path.

## Android

The Android app is a Capacitor wrapper around the shared web client. Build the APK with the **Android APK** GitHub Actions workflow. In the app, configure the reachable backend URL (for example, `http://192.168.1.20:3001`) in Settings. The backend must be running on a reachable computer or server; the APK does not contain an on-device LLM.

## Windows

Build the NSIS installer on Windows:

```bash
npm install
npm install --prefix client
npm run build
npx electron-builder --win nsis
```

The Windows app bundles the server and web client. Configure Ollama or GitHub Models in the environment before launch if generative inference is required.

## Tests

```bash
npm test
npm run build
```

## Security notes

- Do not commit `.env` or model tokens.
- The API validates message shape and size, applies a basic in-memory rate limit, and restricts browser origins.
- Do not expose the backend directly to the public internet without TLS, authentication, persistent rate limiting, and deployment hardening.
- Self-upgrade is intentionally not allowed to modify its own source or deploy automatically. Any future code-changing agent must produce reviewable diffs and require explicit human approval.
