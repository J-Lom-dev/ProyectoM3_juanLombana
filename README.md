# Anime Multiverse Chat

SPA responsive para conversar con personajes icónicos del anime manteniendo el contexto de la conversación e integrando la API de Google Gemini mediante una Vercel Serverless Function.

- **Autor:** Juan Pablo Lombana Ríos
- **GitHub:** [github.com/J-Lom-dev](https://github.com/J-Lom-dev)
- **Demo en vivo:** [anime-chat-nine.vercel.app](https://anime-chat-nine.vercel.app/)

## Personajes disponibles

| Personaje | Universo | Rol |
| --- | --- | --- |
| **Son Goku** | Dragon Ball | Guerrero Saiyajin de la Tierra |
| **Vegeta** | Dragon Ball | Príncipe de los Saiyajin |
| **Naruto Uzumaki** | Naruto | Ninja de Konoha y futuro Hokage |
| **Monkey D. Luffy** | One Piece | Capitán de los Piratas del Sombrero de Paja |

Cada personaje cuenta con un *system prompt* propio definido en el servidor (`api/functions.js`) para mantener su personalidad, vocabulario y universo sin exponer la lógica ni la clave de API en el cliente.

## Características

- **SPA con enrutamiento propio:** navegación mediante `History API` (`/home`, `/chat`, `/about` y vista de ruta no encontrada), con normalización de rutas e interceptación de enlaces internos.
- **Galería y selector rápido de personajes:** tarjetas interactivas en la página de inicio y barra de cambio rápido en el chat, con indicadores cuando un personaje tiene conversaciones guardadas.
- **Prompts sugeridos:** preguntas iniciales personalizadas por personaje para comenzar a chatear con un clic cuando el historial está vacío.
- **Persistencia en `localStorage`:** historial independiente por personaje (`anime_chat_history_v1_<id>`), saneamiento de mensajes guardados y botón para borrar el historial del personaje activo.
- **Experiencia de chat interactiva:** marcas de tiempo (`HH:MM`), indicador animado de escritura (`Escribiendo...`), envío con `Enter` (y salto de línea con `Shift + Enter`), campo autoajustable de hasta `500` caracteres y botón **Copiar** en cada respuesta.
- **Manejo de errores y reintento:** muestra mensajes de error con el código HTTP devuelto por la API (por ejemplo `429` o `502`) junto con un botón **Reintentar** que conserva el último mensaje fallido.
- **Tema oscuro y claro:** cambio de apariencia persistente en `localStorage`, con notificaciones *toast* y atributos accesibles (`aria-live`, `aria-expanded`, `role="log"`, `role="alert"`).
- **Diseño *responsive mobile-first*:** tipografías `Outfit` y `Plus Jakarta Sans`, variables CSS con efecto *glassmorphism* y menú móvil desplegable que se cierra al hacer clic fuera o presionar `Escape`.
- **Backend seguro y modular:** función serverless en `api/functions.js` conectada a `@google/genai` y servidor HTTP local en `js/server.js` con soporte para archivos estáticos y fallback SPA.
- **Pruebas unitarias:** suite automatizada con **Vitest** y **`jsdom`** para validar utilidades, manejo de personajes, `chat.js` y la función serverless.

## Stack técnico y estructura

- **Frontend:** HTML5, CSS3 puro y JavaScript vanilla (ES Modules).
- **Backend:** Vercel Serverless Functions (`api/functions.js`), servidor local Node.js (`js/server.js`) y SDK `@google/genai`.
- **Testing:** Vitest + `jsdom`.

```text
ProyectoM3_juanLombana/
├── api/
│   └── functions.js       # Serverless Function conectada a Google Gemini AI
├── assets/
│   └── img/               # Avatares de personajes e imagen de fondo
├── css/
│   └── styles.css         # Estilos responsive y temas claro/oscuro
├── js/
│   ├── app.js             # Enrutador SPA, vistas y eventos de UI
│   ├── characters.js      # Metadatos públicos de los personajes
│   ├── chat.js            # Estado del chat, localStorage y llamadas a la API
│   ├── server.js          # Servidor HTTP local para desarrollo
│   └── utils.js           # Validación, sanitización, formato y helpers de Gemini
├── tests/
│   ├── app.test.js        # Pruebas de arquitectura, chat y serverless function
│   └── utils.test.js      # Pruebas de utilidades y validaciones
├── .env.example           # Plantilla de variables de entorno
├── .gitignore
├── index.html
├── package.json
├── vercel.json            # Rewrites para rutas SPA en Vercel
└── vitest.config.js
```

## Requisitos

- **Node.js** 18 o superior
- Una clave de API de Google Gemini (`GEMINI_API_KEY`)

## Instalación y ejecución local

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone https://github.com/J-Lom-dev/ProyectoM3_juanLombana.git
   cd ProyectoM3_juanLombana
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

   Luego abre `http://localhost:3000` en tu navegador. *(También puedes usar `npm run dev` si tienes Vercel CLI instalada.)*

## Pruebas unitarias

```bash
npm run test:run
```

## Despliegue en Vercel

1. Conecta el repositorio de GitHub desde el panel de Vercel (**Project → Settings → Git → Connect Git Repository**). Cada `push` a `main` generará un despliegue automático.
2. Configura la variable de entorno `GEMINI_API_KEY` (y opcionalmente `GEMINI_MODEL`) en **Project Settings → Environment Variables**. El archivo `.env` nunca se sube al repositorio porque está incluido en `.gitignore`; `.env.example` funciona como plantilla sin valores reales.
3. Vercel despliega `api/functions.js` automáticamente como Serverless Function en `/api/functions`, mientras que `vercel.json` se encarga de redirigir las rutas de la SPA hacia `/index.html`.

## Uso de IA en este proyecto

Durante el desarrollo de este proyecto se utilizaron herramientas de IA como asistente de aprendizaje para:

- Organizar la jerarquía de encabezados y secciones en Markdown.
- Corregir errores ortográficos y mejorar la redacción sin alterar el contenido ni el significado original del trabajo realizado.
