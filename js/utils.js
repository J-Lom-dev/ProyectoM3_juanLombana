/**
 * Funciones utilitarias puras para validación, parseo de respuestas de IA,
 * routing, formateo de mensajes y transformación de datos para Gemini.
 */

export const VALID_ROUTES = ['/home', '/chat', '/about'];
export const MAX_MESSAGE_LENGTH = 500;
export const HISTORY_STORAGE_PREFIX = 'anime_chat_history_v1_';
export const THEME_STORAGE_KEY = 'anime_chat_theme_v1';
export const SELECTED_CHARACTER_KEY = 'anime_chat_character_v1';

/**
 * Valida que un mensaje del usuario no esté vacío ni exceda el límite permitido.
 */
export function isValidMessage(text) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_MESSAGE_LENGTH;
}

/**
 * Extrae y limpia la propiedad `reply` devuelta por `/api/functions`,
 * entregando un mensaje de respaldo si la respuesta no tiene el formato esperado.
 */
export function parseAIResponse(data) {
  if (!data || typeof data.reply !== 'string' || data.reply.trim().length === 0) {
    return 'No pude procesar la respuesta del personaje.';
  }
  return data.reply.trim();
}

/**
 * Normaliza una ruta preservando la raíz ('/') y eliminando barras finales,
 * parámetros de consulta o fragmentos.
 */
export function normalizePath(path) {
  if (typeof path !== 'string' || path.trim() === '') {
    return '/';
  }
  const clean = path.split('?')[0].split('#')[0];
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean || '/';
}

/**
 * Normaliza una ruta de URL a una de las vistas válidas de la SPA.
 */
export function normalizeRoute(pathname) {
  const clean = normalizePath(pathname);
  if (clean === '/') return '/home';
  return VALID_ROUTES.includes(clean) ? clean : '/home';
}

/**
 * Formatea una marca de tiempo ISO o epoch en hora legible (HH:MM).
 */
export function formatTimestamp(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date();
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Escapa caracteres HTML peligrosos para prevenir inyección al usar plantillas.
 */
export function escapeHtml(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Convierte un historial de mensajes de la app al formato `contents` de Gemini.
 * Acepta mensajes con propiedad `content` (patrón lotr-chat) o `text`.
 */
export function buildGeminiContents(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .map((msg) => {
      if (!msg) return null;
      const rawText = typeof msg.content === 'string' ? msg.content : msg.text;
      if (typeof rawText !== 'string' || rawText.trim().length === 0) return null;
      return {
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: rawText.trim() }]
      };
    })
    .filter(Boolean);
}

/**
 * Extrae el texto de respuesta desde la estructura JSON devuelta por Gemini API.
 * Lanza un error descriptivo si la respuesta fue bloqueada o no contiene texto.
 */
export function extractGeminiReply(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Respuesta inválida del servidor de IA.');
  }

  if (data.error?.message) {
    throw new Error(data.error.message);
  }

  const candidate = Array.isArray(data.candidates) ? data.candidates[0] : null;
  if (!candidate) {
    const blockReason = data.promptFeedback?.blockReason;
    if (blockReason) {
      throw new Error(`La solicitud fue bloqueada por seguridad (${blockReason}).`);
    }
    throw new Error('El modelo no devolvió ninguna respuesta.');
  }

  const parts = candidate.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error('La respuesta del personaje llegó vacía.');
  }

  const text = parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  if (!text) {
    throw new Error('No se pudo extraer texto de la respuesta del modelo.');
  }

  return text;
}

/**
 * Devuelve la clave de localStorage asociada al historial de un personaje.
 */
export function getHistoryStorageKey(characterId) {
  return `${HISTORY_STORAGE_PREFIX}${characterId || 'default'}`;
}

/**
 * Valida y normaliza un arreglo de mensajes recuperado de almacenamiento o payload.
 * Compatibiliza mensajes históricos que tuvieran `text` o `content`.
 */
export function sanitizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return [];
  return rawMessages
    .map((item) => {
      if (!item) return null;
      const role = item.role === 'user' ? 'user' : item.role === 'model' || item.role === 'ai' ? 'model' : null;
      const rawText = typeof item.content === 'string' ? item.content : item.text;
      if (!role || typeof rawText !== 'string' || rawText.trim().length === 0) {
        return null;
      }
      const trimmed = rawText.trim();
      return {
        id:
          typeof item.id === 'string'
            ? item.id
            : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        role,
        content: trimmed,
        timestamp: item.timestamp ?? Date.now()
      };
    })
    .filter(Boolean);
}
