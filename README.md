# Anime Multiverse Chat

SPA responsive para conversar con personajes icónicos del anime manteniendo el contexto de la conversación e integrando la API de Google Gemini mediante una Vercel Serverless Function.

## Personajes disponibles

- **Son Goku** (`goku`) — Dragon Ball
- **Vegeta** (`vegeta`) — Dragon Ball
- **Naruto Uzumaki** (`naruto`) — Naruto
- **Monkey D. Luffy** (`luffy`) — One Piece

## Requisitos

- Node.js 18 o superior
- Una clave de API de Google Gemini (`GEMINI_API_KEY`)

## Instalación y ejecución local

1. Instala las dependencias:
   ```bash
   npm install
   ```
2. Crea el archivo `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Agrega tu `GEMINI_API_KEY` en `.env` (opcionalmente ajusta `GEMINI_MODEL`, por defecto `gemini-3.5-flash-lite`).
4. Inicia el servidor local:
   ```bash
   npm run dev:local
   ```
   Luego abre `http://localhost:3000`.

## Pruebas unitarias

```bash
npm run test:run
```

## Despliegue en Vercel

El proyecto incluye `vercel.json` para rewrites de la SPA y la función serverless en `api/functions.js` (`/api/functions`). Configura `GEMINI_API_KEY` (y opcionalmente `GEMINI_MODEL`) en las variables de entorno del proyecto en Vercel.
