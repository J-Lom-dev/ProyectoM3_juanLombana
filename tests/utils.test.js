import { describe, expect, it } from 'vitest';
import {
  buildGeminiContents,
  escapeHtml,
  extractGeminiReply,
  formatTimestamp,
  getHistoryStorageKey,
  isValidMessage,
  normalizePath,
  normalizeRoute,
  parseAIResponse,
  sanitizeMessages
} from '../js/utils.js';

describe('utils.js — validación, parseo de IA, routing y transformaciones', () => {
  it('isValidMessage valida mensajes vacíos, nulos, válidos y límite de 500 caracteres', () => {
    expect(isValidMessage('Hola Goku')).toBe(true);
    expect(isValidMessage('')).toBe(false);
    expect(isValidMessage('   ')).toBe(false);
    expect(isValidMessage(null)).toBe(false);
    expect(isValidMessage('a'.repeat(501))).toBe(false);
  });

  it('parseAIResponse extrae la respuesta o retorna fallback seguro', () => {
    expect(parseAIResponse({ reply: '  ¡Hola, soy Goku!  ' })).toBe('¡Hola, soy Goku!');
    expect(parseAIResponse({})).toBe('No pude procesar la respuesta del personaje.');
    expect(parseAIResponse(null)).toBe('No pude procesar la respuesta del personaje.');
    expect(parseAIResponse({ reply: 123 })).toBe('No pude procesar la respuesta del personaje.');
  });

  it('normalizePath y normalizeRoute limpian barras finales, query strings y rutas inválidas', () => {
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('/chat/')).toBe('/chat');
    expect(normalizePath('/about/?ref=nav')).toBe('/about');

    expect(normalizeRoute('/')).toBe('/home');
    expect(normalizeRoute('')).toBe('/home');
    expect(normalizeRoute('/home/')).toBe('/home');
    expect(normalizeRoute('/chat?character=goku')).toBe('/chat');
    expect(normalizeRoute('/about#info')).toBe('/about');
    expect(normalizeRoute('/ruta-inexistente')).toBe('/home');
  });

  it('buildGeminiContents transforma mensajes (content o text) al formato de Gemini', () => {
    const input = [
      { role: 'user', content: '  Hola Goku  ' },
      { role: 'model', text: '¡Hola! ¿Cómo estás?' },
      { role: 'user', content: '   ' },
      null
    ];

    expect(buildGeminiContents(input)).toEqual([
      { role: 'user', parts: [{ text: 'Hola Goku' }] },
      { role: 'model', parts: [{ text: '¡Hola! ¿Cómo estás?' }] }
    ]);
  });

  it('extractGeminiReply extrae la respuesta o lanza errores descriptivos', () => {
    const mockResponse = {
      candidates: [
        {
          content: {
            parts: [{ text: '¡Hola! ' }, { text: 'Soy Goku.' }]
          }
        }
      ]
    };

    expect(extractGeminiReply(mockResponse)).toBe('¡Hola! Soy Goku.');
    expect(() =>
      extractGeminiReply({ promptFeedback: { blockReason: 'SAFETY' } })
    ).toThrow(/bloqueada por seguridad/i);
    expect(() => extractGeminiReply({ candidates: [] })).toThrow(/no devolvió/i);
  });

  it('escapeHtml y sanitizeMessages limpian contenido potencialmente inseguro o inválido', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );

    const result = sanitizeMessages([
      { id: '1', role: 'user', content: 'Hola', timestamp: 1700000000000 },
      { id: '2', role: 'ai', text: '¡Hola!', timestamp: 1700000001000 },
      { id: '3', role: 'system', content: 'Inválido' },
      { id: '4', role: 'model', content: '   ' }
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: '1', role: 'user', content: 'Hola' });
    expect(result[1]).toMatchObject({ id: '2', role: 'model', content: '¡Hola!' });
  });

  it('formatTimestamp y getHistoryStorageKey devuelven formatos consistentes', () => {
    expect(formatTimestamp('invalid-date')).toBe('--:--');
    expect(formatTimestamp('2026-01-01T14:35:00.000Z')).toMatch(/^\d{2}:\d{2}$/);
    expect(getHistoryStorageKey('naruto')).toBe('anime_chat_history_v1_naruto');
  });
});
