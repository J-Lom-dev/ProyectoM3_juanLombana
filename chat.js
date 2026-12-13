import { DEFAULT_CHARACTER_ID, getCharacterById } from './characters.js';
import {
  SELECTED_CHARACTER_KEY,
  formatTimestamp,
  getHistoryStorageKey,
  isValidMessage,
  parseAIResponse,
  sanitizeMessages
} from './utils.js';

const MOCK_REPLIES = {
  goku: [
    '¡Hola! ¡Qué emocionante entrenar juntos! ¿Cuánto poder crees que podemos alcanzar hoy?',
    '¡Genial! Eso suena tan increíble como enfrentar a Vegeta en la habitación del tiempo.',
    '¡Vamos allá! Después de entrenar podríamos ir a comer un buen tazón de arroz y carne.'
  ],
  vegeta: [
    'Hmph, más vale que no me hagas perder el tiempo, insecto. ¡Entrena con disciplina!',
    'Nadie supera el orgullo de un Príncipe Saiyajin, ni siquiera Kakarotto.',
    'Si quieres hacerte más fuerte, deja las excusas y soporta la gravedad aumentada.'
  ],
  naruto: [
    '¡De veras! Nunca retrocedo en mi palabra, ¡ese es mi camino ninja!',
    '¡Dattebayo! Con esfuerzo y mis clones de sombra superaremos cualquier misión de Konoha.',
    '¿Sabes qué ayuda después de entrenar duro? ¡Un gran tazón de ramen en Ichiraku!'
  ],
  luffy: [
    '¡Shishishi! ¡Eso suena a una gran aventura! ¿Tienes carne por ahí?',
    '¡Yo seré el Rey de los Piratas y siempre protegeré a mis nakamas!',
    'No me gustan los planes complicados, ¡subamos al Thousand Sunny y zarpemos!'
  ]
};

let activeCharacterId = DEFAULT_CHARACTER_ID;
let messages = [];
let isSending = false;

function getSafeStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function generateMockReply(characterId, messagesToSend) {
  const lastUserMessage = [...messagesToSend].reverse().find((msg) => msg.role === 'user');
  const text = typeof lastUserMessage?.content === 'string' ? lastUserMessage.content.trim() : '';

  if (text.toLowerCase() === '/error') {
    const error = new Error('Error simulado de conexión con el servicio de IA.');
    error.status = 503;
    throw error;
  }

  const options = MOCK_REPLIES[characterId] || MOCK_REPLIES.goku;
  const index = messagesToSend.length % options.length;
  return options[index];
}

export function initChat() {
  const storage = getSafeStorage();
  const savedCharacter = storage ? storage.getItem(SELECTED_CHARACTER_KEY) : null;
  const character = getCharacterById(savedCharacter, { fallback: true });
  activeCharacterId = character ? character.id : DEFAULT_CHARACTER_ID;
  messages = loadHistoryFromStorage(activeCharacterId);
}

export function getActiveCharacterId() {
  return activeCharacterId;
}

export function getMessages() {
  return [...messages];
}

export function isChatSending() {
  return isSending;
}

export function setActiveCharacter(characterId) {
  const character = getCharacterById(characterId, { fallback: true });
  activeCharacterId = character ? character.id : DEFAULT_CHARACTER_ID;
  const storage = getSafeStorage();
  if (storage) {
    storage.setItem(SELECTED_CHARACTER_KEY, activeCharacterId);
  }
  messages = loadHistoryFromStorage(activeCharacterId);
  return activeCharacterId;
}

export function loadHistoryFromStorage(characterId) {
  const storage = getSafeStorage();
  if (!storage) return [];

  try {
    const stored = storage.getItem(getHistoryStorageKey(characterId));
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return sanitizeMessages(parsed);
  } catch {
    return [];
  }
}

export function saveHistoryToStorage() {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(
      getHistoryStorageKey(activeCharacterId),
      JSON.stringify(sanitizeMessages(messages))
    );
  } catch {
    // Ignorar errores de almacenamiento bloqueado
  }
}

export function hasStoredHistory(characterId) {
  return loadHistoryFromStorage(characterId).length > 0;
}

export function clearHistory(characterId = activeCharacterId) {
  if (characterId === activeCharacterId) {
    messages = [];
  }
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(getHistoryStorageKey(characterId));
    } catch {
      // Ignorar errores de almacenamiento bloqueado
    }
  }
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  helper.select();
  document.execCommand('copy');
  document.body.removeChild(helper);
}

export function appendMessageToDOM(role, content, container, timestamp, { showToast } = {}) {
  const normalizedRole = role === 'user' ? 'user' : 'model';
  const character = getCharacterById(activeCharacterId, { fallback: true });

  const messageEl = document.createElement('article');
  messageEl.className = `message message--${normalizedRole}`;

  if (normalizedRole === 'model' && character) {
    const avatarEl = document.createElement('img');
    avatarEl.className = 'message__avatar';
    avatarEl.src = character.avatar;
    avatarEl.alt = character.name;
    messageEl.appendChild(avatarEl);
  }

  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'message__bubble';

  const textEl = document.createElement('p');
  textEl.className = 'message__text';
  textEl.textContent = content;
  bubbleEl.appendChild(textEl);

  const footerEl = document.createElement('div');
  footerEl.className = 'message__footer';

  const timeEl = document.createElement('span');
  timeEl.textContent = formatTimestamp(timestamp);
  footerEl.appendChild(timeEl);

  if (normalizedRole === 'model') {
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = '📋 Copiar';
    copyBtn.setAttribute('aria-label', 'Copiar respuesta');
    copyBtn.addEventListener('click', async () => {
      try {
        await copyTextToClipboard(content);
        if (showToast) showToast('Respuesta copiada al portapapeles');
      } catch {
        if (showToast) showToast('No se pudo copiar la respuesta');
      }
    });
    footerEl.appendChild(copyBtn);
  }

  bubbleEl.appendChild(footerEl);
  messageEl.appendChild(bubbleEl);
  container.appendChild(messageEl);
  container.scrollTop = container.scrollHeight;
}

/**
 * Renderiza en el DOM todos los mensajes existentes del historial cargado.
 */
export function renderExistingMessages(container, options = {}) {
  messages.forEach((msg) => {
    const role = msg.role === 'user' ? 'user' : 'model';
    appendMessageToDOM(role, msg.content, container, msg.timestamp, options);
  });
}

function showTypingIndicator(container) {
  const character = getCharacterById(activeCharacterId, { fallback: true });
  const wrapper = document.createElement('div');
  wrapper.className = 'message message--model';
  wrapper.id = 'typing-indicator';
  wrapper.setAttribute('aria-live', 'polite');

  if (character) {
    const avatarEl = document.createElement('img');
    avatarEl.className = 'message__avatar';
    avatarEl.src = character.avatar;
    avatarEl.alt = character.name;
    wrapper.appendChild(avatarEl);
  }

  const indicatorEl = document.createElement('div');
  indicatorEl.className = 'typing-indicator';

  const labelEl = document.createElement('span');
  labelEl.textContent = `${character ? character.name : 'Personaje'} está escribiendo`;
  indicatorEl.appendChild(labelEl);

  const dotsEl = document.createElement('span');
  dotsEl.className = 'typing-dots';
  dotsEl.setAttribute('aria-hidden', 'true');
  dotsEl.innerHTML = '<span></span><span></span><span></span>';
  indicatorEl.appendChild(dotsEl);

  wrapper.appendChild(indicatorEl);
  container.appendChild(wrapper);
  container.scrollTop = container.scrollHeight;
  return wrapper;
}

function hideTypingIndicator(el) {
  if (el) el.remove();
}

/**
 * Simula la llamada al backend devolviendo una respuesta local en personaje.
 */
export async function sendToAI(
  messagesToSend,
  { characterId = activeCharacterId, delayMs = 450 } = {}
) {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  const reply = generateMockReply(characterId, messagesToSend);
  return { reply };
}

export async function handleSendMessage(
  text,
  container,
  { onStateChange, onError, showToast, fetchImpl } = {}
) {
  if (isSending || !isValidMessage(text)) return false;

  const trimmed = text.trim();
  const emptyStateEl = container.querySelector('.chat-empty');
  if (emptyStateEl) {
    emptyStateEl.remove();
  }

  if (onError) onError('', '');

  const userTimestamp = Date.now();
  messages.push({ role: 'user', content: trimmed, timestamp: userTimestamp });
  appendMessageToDOM('user', trimmed, container, userTimestamp, { showToast });

  isSending = true;
  if (onStateChange) {
    onStateChange({ isSending: true, hasHistory: messages.length > 0 });
  }

  const typingEl = showTypingIndicator(container);

  try {
    const data = await sendToAI(messages, { fetchImpl });
    hideTypingIndicator(typingEl);

    const replyText = parseAIResponse(data);
    const replyTimestamp = Date.now();
    messages.push({ role: 'model', content: replyText, timestamp: replyTimestamp });
    appendMessageToDOM('model', replyText, container, replyTimestamp, { showToast });
    saveHistoryToStorage();
    return true;
  } catch (error) {
    hideTypingIndicator(typingEl);
    messages.pop();
    const code = error.status ? ` [${error.status}]` : '';
    const message = `${error.message || 'Error al comunicarse con la IA.'}${code}`;
    if (onError) {
      onError(message, trimmed);
    }
    return false;
  } finally {
    isSending = false;
    if (onStateChange) {
      onStateChange({ isSending: false, hasHistory: messages.length > 0 });
    }
  }
}
