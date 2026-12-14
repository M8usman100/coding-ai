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

The Android app is a Capacitor wrapper around the shared web client. Run the **Android APK** GitHub Actions workflow and download its `coding-ai-android-debug-apk` artifact. The APK is a debug build for testing, not a Play Store-signed release.

The Android client needs a backend running on a computer or server. Set `HOST=0.0.0.0` in the backend environment, keep the phone and computer on the same trusted Wi-Fi network, and enter the computer's LAN address in app Settings (for example, `http://192.168.1.20:3001`). Allow port 3001 through the computer firewall. Do not expose this unauthenticated development backend to the public internet.

The APK does not contain an on-device LLM. Local inference runs through Ollama on the connected computer.

## Windows

The **Windows Desktop** GitHub Actions workflow builds a separate NSIS installer. Download its `coding-ai-windows-installer` artifact. The desktop app bundles the server and web client and starts the backend locally.

For a local Windows build:

```powershell
npm install
npm install --prefix client
npm run build
npx electron-builder --win nsis
```

Install Ollama separately if local generative inference is required.

## Tests

```bash
npm test
npm run build
```

## Security notes

- Do not commit `.env` or model tokens.
- The API validates message shape and size, applies a basic in-memory rate limit, and restricts browser origins.
- The rate limiter is per-process and is not a replacement for authentication or a production gateway.
- Do not expose the backend directly to the public internet without TLS, authentication, persistent rate limiting, and deployment hardening.
- Self-upgrade is intentionally not allowed to modify its own source or deploy automatically. Any future code-changing agent must produce reviewable diffs and require explicit human approval.
