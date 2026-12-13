import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMessageMock, createChatMock } = vi.hoisted(() => {
  const sendMessage = vi.fn();
  const createChat = vi.fn(() => ({ sendMessage }));
  return { sendMessageMock: sendMessage, createChatMock: createChat };
});

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    constructor() {
      this.chats = { create: createChatMock };
    }
  }
}));

import handler from '../api/functions.js';
import { CHARACTERS, getCharacterById } from '../js/characters.js';
import {
  clearHistory,
  getActiveCharacterId,
  getMessages,
  initChat,
  sendToAI,
  setActiveCharacter
} from '../js/chat.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    }
  };
}

describe('Arquitectura modular: personajes, chat.js y Serverless Function', () => {
  const originalApiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    initChat();
    setActiveCharacter('goku');
    clearHistory('goku');
    sendMessageMock.mockReset();
    createChatMock.mockClear();
  });

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalApiKey;
    clearHistory('goku');
    clearHistory('vegeta');
    vi.restoreAllMocks();
  });

  it('characters.js expone metadatos públicos sin filtrar systemPrompt al cliente', () => {
    expect(CHARACTERS.length).toBeGreaterThanOrEqual(3);
    for (const character of CHARACTERS) {
      expect(character.id).toBeTruthy();
      expect(character.name).toBeTruthy();
      expect(character.systemPrompt).toBeUndefined();
    }
    expect(getCharacterById('vegeta')?.name).toBe('Vegeta');
    expect(getCharacterById('desconocido')).toBeNull();
    expect(getCharacterById('desconocido', { fallback: true })?.id).toBe('goku');
  });

  it('initChat y setActiveCharacter gestionan el personaje activo sin acoplarse al DOM', () => {
    expect(getActiveCharacterId()).toBe('goku');
    setActiveCharacter('naruto');
    expect(getActiveCharacterId()).toBe('naruto');
    expect(getMessages()).toEqual([]);
  });

  it('sendToAI envía POST a /api/functions con characterId e historial y propaga errores HTTP', async () => {
    const okFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ reply: '¡Hola! ¿Listo para entrenar?' })
    });

    const result = await sendToAI([{ role: 'user', content: 'Hola Goku' }], {
      characterId: 'goku',
      fetchImpl: okFetch
    });

    expect(okFetch).toHaveBeenCalledWith(
      '/api/functions',
      expect.objectContaining({ method: 'POST' })
    );
    expect(result.reply).toBe('¡Hola! ¿Listo para entrenar?');

    const failingFetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ error: 'Límite de peticiones alcanzado.' })
    });

    await expect(
      sendToAI([{ role: 'user', content: 'Hola' }], { fetchImpl: failingFetch })
    ).rejects.toMatchObject({
      message: 'Límite de peticiones alcanzado.',
      status: 429
    });
  });

  it('api/functions.js valida método, API key, personaje y usa @google/genai correctamente', async () => {
    const resGet = createMockRes();
    await handler({ method: 'GET' }, resGet);
    expect(resGet.statusCode).toBe(405);

    delete process.env.GEMINI_API_KEY;
    const resNoKey = createMockRes();
    await handler(
      {
        method: 'POST',
        body: { characterId: 'goku', messages: [{ role: 'user', content: 'Hola' }] }
      },
      resNoKey
    );
    expect(resNoKey.statusCode).toBe(500);

    process.env.GEMINI_API_KEY = 'test-key';
    const resBadChar = createMockRes();
    await handler(
      {
        method: 'POST',
        body: { characterId: 'desconocido', messages: [{ role: 'user', content: 'Hola' }] }
      },
      resBadChar
    );
    expect(resBadChar.statusCode).toBe(400);

    sendMessageMock.mockResolvedValueOnce({
      text: '¡Insecto, respeta al Príncipe Saiyajin!'
    });

    const resOk = createMockRes();
    await handler(
      {
        method: 'POST',
        body: {
          characterId: 'vegeta',
          messages: [
            { role: 'user', content: 'Hola' },
            { role: 'model', content: 'Habla rápido.' },
            { role: 'user', content: '¿Cómo estás?' }
          ]
        }
      },
      resOk
    );

    expect(resOk.statusCode).toBe(200);
    expect(resOk.body.reply).toBe('¡Insecto, respeta al Príncipe Saiyajin!');
    expect(createChatMock).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-3.5-flash-lite',
        history: [
          { role: 'user', parts: [{ text: 'Hola' }] },
          { role: 'model', parts: [{ text: 'Habla rápido.' }] }
        ],
        config: expect.objectContaining({
          systemInstruction: expect.stringContaining('Vegeta')
        })
      })
    );
    expect(sendMessageMock).toHaveBeenCalledWith({ message: '¿Cómo estás?' });
  });
});
