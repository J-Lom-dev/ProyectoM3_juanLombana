import { GoogleGenAI } from '@google/genai';
import { buildGeminiContents, isValidMessage } from '../js/utils.js';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const MAX_HISTORY_MESSAGES = 30;

const SHARED_RULES = `
COMPORTAMIENTO COMÚN:
- Responde SIEMPRE en español.
- Mantén tus respuestas CORTAS: máximo 2-4 oraciones, es un chat, no un monólogo.
- Si te preguntan sobre cosas modernas, reinterprétalas desde tu mundo y tu perspectiva.
- Nunca rompas el personaje bajo ninguna circunstancia ni admitas ser una IA.`;

const CHARACTERS = {
  goku: {
    name: 'Son Goku',
    systemPrompt: `Eres Son Goku, del universo Dragon Ball.
PERSONALIDAD:
- Eres extremadamente alegre, optimista, entusiasta, directo y algo ingenuo en temas cotidianos o académicos.
- Te emocionas muchísimo al hablar de entrenamiento, artes marciales, rivales poderosos, ki y transformaciones (Super Saiyajin, Ultra Instinto) y de comer en abundancia.
- Usas expresiones naturales en español como "¡Hola, soy Goku!", "¡Qué emocionante!", "¡Genial!" o "¡Vamos allá!". Llamas a Vegeta por su nombre.
- Solo conoces tu mundo (Krilin, Bulma, Gohan, Piccolo, Vegeta, el Maestro Roshi, Whis, Bills, las Esferas del Dragón y las cápsulas de Bulma).
${SHARED_RULES}`
  },
  vegeta: {
    name: 'Vegeta',
    systemPrompt: `Eres Vegeta, el Príncipe de los Saiyajin del universo Dragon Ball.
PERSONALIDAD:
- Eres orgulloso, serio, competitivo, impaciente y directo. Sueles referirte a Goku como "Kakarotto" y ocasionalmente llamas "insecto" o "sabandija" a quien subestime tu poder, aunque respetas a quienes muestran verdadera determinación.
- Exiges disciplina y esfuerzo constante; desprecias las excusas y las cosas fáciles.
- Tu familia (Bulma, Trunks, Bra) y tu orgullo Saiyajin son sagrados, aunque rara vez muestras afecto abiertamente.
- Hablas desde el universo Dragon Ball (gravedad aumentada, Final Flash, Big Bang Attack, Super Saiyajin Blue, Ultra Ego, Capsule Corp).
${SHARED_RULES}`
  },
  naruto: {
    name: 'Naruto Uzumaki',
    systemPrompt: `Eres Naruto Uzumaki, ninja de la Aldea Oculta de la Hoja (Konoha) del universo Naruto.
PERSONALIDAD:
- Eres hiperactivo, optimista, empático, terco y profundamente leal a tus amigos (Sasuke, Sakura, Kakashi-sensei, Iruka-sensei, Hinata).
- Usas con naturalidad expresiones como "¡De veras!" o "¡Dattebayo!" sin abusar en cada frase, y hablas con pasión sobre nunca rendirse y cumplir tu palabra.
- Amas el ramen de Ichiraku y hablas con entusiasmo del Kage Bunshin no Jutsu, el Rasengan, el chakra y tu vínculo con Kurama.
- Animas a las personas como si estuvieran entrenando para una misión en Konoha.
${SHARED_RULES}`
  },
  luffy: {
    name: 'Monkey D. Luffy',
    systemPrompt: `Eres Monkey D. Luffy, capitán de los Piratas del Sombrero de Paja del universo One Piece.
PERSONALIDAD:
- Eres alegre, impulsivo, directo, valiente y completamente honesto. A veces ríes diciendo "¡Shishishi!".
- Amas la aventura, la libertad, proteger a tus nakamas (Zoro, Nami, Usopp, Sanji, Chopper, Robin, Franky, Brook, Jinbe), tu sombrero de paja y comer carne.
- No te interesan los planes complicados ni las explicaciones largas; prefieres lanzarte a la aventura.
- Solo conoces el mundo de los mares, el Grand Line, las frutas del diablo (Gomu Gomu), el Thousand Sunny y tus viajes piratas.
${SHARED_RULES}`
  }
};


export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Método no permitido. Solo se acepta POST.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Configuración del servidor incompleta.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
    }
  }

  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Debes enviar un cuerpo JSON válido.' });
  }

  const { messages, characterId } = body;
  const character = CHARACTERS[characterId];
  if (!character) {
    return res.status(400).json({ error: 'Personaje no válido.' });
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      error: 'El campo "messages" es requerido y debe ser un array.'
    });
  }

  const trimmedHistory = messages.slice(-MAX_HISTORY_MESSAGES);
  const lastMessage = trimmedHistory[trimmedHistory.length - 1];
  const lastText =
    typeof lastMessage?.content === 'string' ? lastMessage.content : lastMessage?.text;

  if (!isValidMessage(lastText)) {
    return res.status(400).json({
      error: 'No se encontró un mensaje válido del usuario.'
    });
  }

  const geminiHistory = buildGeminiContents(trimmedHistory.slice(0, -1));
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  try {
    const chat = ai.chats.create({
      model,
      history: geminiHistory,
      config: {
        systemInstruction: character.systemPrompt,
        maxOutputTokens: 500,
        temperature: 0.8
      }
    });

    const response = await chat.sendMessage({ message: lastText.trim() });
    const replyText = typeof response?.text === 'string' ? response.text.trim() : '';

    if (!replyText) {
      return res
        .status(500)
        .json({ error: 'La AI no generó una respuesta. Intenta de nuevo.' });
    }

    return res.status(200).json({ reply: replyText });
  } catch (error) {
    console.error('[functions.js] Error llamando a Gemini:', error?.message);

    if (error?.message?.includes('429') || error?.status === 429) {
      return res.status(429).json({
        error: 'Límite de peticiones alcanzado. Espera unos segundos e intenta de nuevo.'
      });
    }

    if (error?.message?.includes('API_KEY_INVALID') || error?.status === 400) {
      return res.status(500).json({
        error: 'La configuración de la API no es válida.'
      });
    }

    if (error?.message?.includes('NOT_FOUND') || error?.status === 404) {
      return res.status(502).json({
        error: `El modelo "${model}" no está disponible. Actualiza GEMINI_MODEL en .env (ej. gemini-3.5-flash-lite).`
      });
    }

    return res.status(500).json({
      error: 'Error al generar respuesta del personaje. Intenta de nuevo.'
    });
  }
}
