import { CHARACTERS, getCharacterById } from './characters.js';
import {
  clearHistory,
  getActiveCharacterId,
  handleSendMessage,
  hasStoredHistory,
  initChat,
  isChatSending,
  renderExistingMessages,
  setActiveCharacter
} from './chat.js';
import {
  MAX_MESSAGE_LENGTH,
  THEME_STORAGE_KEY,
  escapeHtml,
  normalizePath
} from './utils.js';

const routes = {
  '/': renderHome,
  '/home': renderHome,
  '/chat': renderChat,
  '/about': renderAbout
};

let toastTimeoutId = null;


export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');

  if (toastTimeoutId) {
    clearTimeout(toastTimeoutId);
  }
  toastTimeoutId = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2400);
}

function updateActiveNavLinks(route) {
  const canonical = route === '/' ? '/home' : route;
  document.querySelectorAll('[data-href]').forEach((link) => {
    if (link.classList.contains('nav-link')) {
      const target = link.getAttribute('data-href');
      link.classList.toggle('is-active', target === canonical);
    }
  });
}

function router() {
  const app = document.getElementById('app');
  if (!app) return;

  const path = normalizePath(window.location.pathname);

  if (path !== window.location.pathname) {
    window.history.replaceState(null, '', path + window.location.search);
  }

  updateActiveNavLinks(path);
  const renderFn = routes[path] || renderNotFound;
  renderFn();
}

export function navigateTo(path) {
  const normalized = normalizePath(path);
  if (window.location.pathname === normalized) return;
  window.history.pushState(null, '', normalized);
  router();
}

function setupLinkInterception() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const href = link.getAttribute('data-href') || link.getAttribute('href');
    if (!href || !href.startsWith('/')) return;

    event.preventDefault();
    navigateTo(href);
  });
}

function setupThemeToggle() {
  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;

  function applyTheme(theme, announce = false) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', normalized);
    toggleBtn.textContent = normalized === 'dark' ? '☀️' : '🌙';
    toggleBtn.setAttribute(
      'aria-label',
      normalized === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
    );
    try {
      localStorage.setItem(THEME_STORAGE_KEY, normalized);
    } catch {
 
    }
    if (announce) {
      showToast(normalized === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
    }
  }

  let savedTheme = 'dark';
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
  } catch {
    savedTheme = 'dark';
  }
  applyTheme(savedTheme, false);

  toggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark', true);
  });
}

function setupNavMenu() {
  const btn = document.getElementById('nav-menu-btn');
  const panel = document.getElementById('nav-menu-panel');
  if (!btn || !panel) return;

  function closeMenu() {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menú');
    btn.textContent = '☰';
  }

  function openMenu() {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Cerrar menú');
    btn.textContent = '✕';
  }

  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (panel.hidden) {
      openMenu();
    } else {
      closeMenu();
    }
  });

  panel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', (event) => {
    if (!panel.hidden && !event.target.closest('.nav-menu')) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      closeMenu();
      btn.focus();
    }
  });
}


export function renderHome() {
  const app = document.getElementById('app');
  if (!app) return;

  const cardsHtml = CHARACTERS.map((char) => {
    const savedBadge = hasStoredHistory(char.id)
      ? '<span class="character-card__history-pill">💾 Historial</span>'
      : '';

    return `
      <article class="character-card" style="--card-accent: ${char.accent};">
        <div class="character-card__media">
          <img src="${char.avatar}" alt="${escapeHtml(char.name)}" loading="lazy" />
          <span class="character-card__universe">${escapeHtml(char.universe)}</span>
          ${savedBadge}
        </div>
        <div class="character-card__body">
          <h3 class="character-card__name">${escapeHtml(char.name)}</h3>
          <p class="character-card__role">${escapeHtml(char.title)}</p>
          <p class="character-card__desc">${escapeHtml(char.shortDescription)}</p>
          <blockquote class="character-card__quote">"${escapeHtml(char.catchphrase)}"</blockquote>
          <button
            type="button"
            class="btn btn--primary character-card__cta"
            data-start-chat="${char.id}"
          >
            Chatear con ${escapeHtml(char.name)}
          </button>
        </div>
      </article>
    `;
  }).join('');

  app.innerHTML = `
    <section aria-labelledby="gallery-title">
      <div class="section-header">
        <h2 id="gallery-title">Galería de personajes</h2>
        <p>Selecciona un personaje para abrir una conversación o retomar tu historial guardado.</p>
      </div>
      <div class="character-grid">
        ${cardsHtml}
      </div>
    </section>
  `;

  app.querySelectorAll('[data-start-chat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const charId = btn.getAttribute('data-start-chat');
      setActiveCharacter(charId);
      navigateTo('/chat');
    });
  });
}

function createEmptyStateElement(character) {
  const wrapper = document.createElement('div');
  wrapper.className = 'chat-empty';
  wrapper.innerHTML = `
    <img class="chat-empty__avatar" src="${character.avatar}" alt="${escapeHtml(character.name)}" />
    <h3>${escapeHtml(character.name)}</h3>
    <p>"${escapeHtml(character.catchphrase)}"</p>
    <div class="prompt-chips">
      ${character.suggestedPrompts
        .map(
          (prompt) =>
            `<button type="button" class="prompt-chip" data-suggested-prompt="${escapeHtml(
              prompt
            )}">${escapeHtml(prompt)}</button>`
        )
        .join('')}
    </div>
  `;
  return wrapper;
}


export function renderChat() {
  const app = document.getElementById('app');
  if (!app) return;

  const character = getCharacterById(getActiveCharacterId(), { fallback: true });
  const initialHasHistory = hasStoredHistory(character.id);

  const switcherHtml = CHARACTERS.map((char) => {
    const activeClass = char.id === character.id ? 'is-active' : '';
    const dot = hasStoredHistory(char.id)
      ? '<span class="switcher-pill__dot" title="Tiene historial guardado"></span>'
      : '';
    return `
      <button
        type="button"
        class="switcher-pill ${activeClass}"
        data-select-character="${char.id}"
        style="--pill-accent: ${char.accent};"
      >
        <img src="${char.avatar}" alt="${escapeHtml(char.name)}" />
        <span>${escapeHtml(char.name)}</span>
        ${dot}
      </button>
    `;
  }).join('');

  app.innerHTML = `
    <section class="chat-layout" style="--char-accent: ${character.accent};">
      <div class="character-switcher" aria-label="Cambiar personaje">
        ${switcherHtml}
      </div>

      <div class="chat-panel">
        <header class="chat-header">
          <div class="chat-header__identity">
            <img class="chat-header__avatar" src="${character.avatar}" alt="${escapeHtml(character.name)}" />
            <div>
              <h1 class="chat-header__name">${escapeHtml(character.name)}</h1>
              <div class="chat-header__meta">
                <span>${escapeHtml(character.universe)}</span>
                <span>·</span>
                <span id="chat-status-badge" class="status-badge">En línea</span>
                <span id="chat-history-badge" class="history-badge" title="Guardado en localStorage" style="display: ${
                  initialHasHistory ? 'inline-block' : 'none'
                };">💾 Historial guardado</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            id="clear-history-btn"
            class="btn btn--danger-ghost"
            ${initialHasHistory ? '' : 'disabled'}
          >
            🗑️ Borrar historial
          </button>
        </header>

        <div id="chat-messages" class="chat-messages" role="log" aria-live="polite"></div>

        <div id="chat-error-container" class="chat-error" role="alert" style="display: none;"></div>

        <form id="chat-form" class="chat-composer">
          <textarea
            id="chat-input"
            class="chat-input"
            rows="1"
            maxlength="${MAX_MESSAGE_LENGTH}"
            placeholder="Escribe un mensaje para ${escapeHtml(character.name)}..."
            aria-label="Mensaje para ${escapeHtml(character.name)}"
          ></textarea>
          <button
            type="submit"
            id="chat-send-btn"
            class="btn btn--primary chat-send-btn"
          >
            Enviar
          </button>
        </form>
      </div>
    </section>
  `;

  const messagesEl = document.getElementById('chat-messages');
  const statusBadgeEl = document.getElementById('chat-status-badge');
  const historyBadgeEl = document.getElementById('chat-history-badge');
  const clearBtn = document.getElementById('clear-history-btn');
  const errorContainerEl = document.getElementById('chat-error-container');
  const formEl = document.getElementById('chat-form');
  const inputEl = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send-btn');

  let lastFailedPrompt = '';

  function syncChatUI({ isSending, hasHistory }) {
    if (statusBadgeEl) {
      statusBadgeEl.textContent = isSending ? 'Escribiendo...' : 'En línea';
      statusBadgeEl.classList.toggle('is-typing', isSending);
    }
    if (historyBadgeEl) {
      historyBadgeEl.style.display = hasHistory ? 'inline-block' : 'none';
    }
    if (clearBtn) {
      clearBtn.disabled = !hasHistory || isSending;
    }
    if (inputEl) {
      inputEl.disabled = isSending;
    }
    if (sendBtn) {
      sendBtn.disabled = isSending;
    }
  }

  function showChatError(errorMessage, failedText = '') {
    lastFailedPrompt = failedText;
    if (!errorMessage) {
      errorContainerEl.style.display = 'none';
      errorContainerEl.innerHTML = '';
      return;
    }

    errorContainerEl.style.display = 'flex';
    errorContainerEl.innerHTML = `
      <span>⚠️ ${escapeHtml(errorMessage)}</span>
      ${
        failedText
          ? '<button type="button" id="retry-btn" class="btn btn--secondary">Reintentar</button>'
          : ''
      }
    `;

    const retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        if (lastFailedPrompt) {
          submitText(lastFailedPrompt);
        }
      });
    }

    if (!hasStoredHistory(character.id) && messagesEl.children.length === 0) {
      mountEmptyState();
    }
    if (failedText && inputEl) {
      inputEl.value = failedText;
      inputEl.focus();
    }
  }

  async function submitText(rawText) {
    const ok = await handleSendMessage(rawText, messagesEl, {
      onStateChange: syncChatUI,
      onError: showChatError,
      showToast
    });
    if (ok && inputEl) {
      inputEl.style.height = 'auto';
      inputEl.focus();
    }
  }

  function mountEmptyState() {
    const emptyEl = createEmptyStateElement(character);
    emptyEl.querySelectorAll('[data-suggested-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.getAttribute('data-suggested-prompt') || '';
        submitText(prompt);
      });
    });
    messagesEl.appendChild(emptyEl);
  }

  renderExistingMessages(messagesEl, { showToast });
  if (!initialHasHistory) {
    mountEmptyState();
  }

  app.querySelectorAll('[data-select-character]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (isChatSending()) return;
      const nextId = btn.getAttribute('data-select-character');
      if (nextId === character.id) return;
      setActiveCharacter(nextId);
      renderChat();
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (isChatSending()) return;
      clearHistory(character.id);
      showToast(`Historial de ${character.name} borrado`);
      renderChat();
    });
  }

  if (inputEl) {
    inputEl.addEventListener('input', () => {
      inputEl.style.height = 'auto';
      inputEl.style.height = `${Math.min(inputEl.scrollHeight, 120)}px`;
    });

    inputEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        const value = inputEl.value;
        if (value.trim()) {
          inputEl.value = '';
          submitText(value);
        }
      }
    });
  }

  if (formEl && inputEl) {
    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = inputEl.value;
      if (!value.trim()) return;
      inputEl.value = '';
      submitText(value);
    });
  }
}


export function renderAbout() {
  const app = document.getElementById('app');
  if (!app) return;

  const charactersBioHtml = CHARACTERS.map(
    (char) => `
      <article class="about-char-item">
        <img src="${char.avatar}" alt="${escapeHtml(char.name)}" loading="lazy" />
        <div>
          <h3>${escapeHtml(char.name)} · ${escapeHtml(char.universe)}</h3>
          <p>${escapeHtml(char.aboutBio)}</p>
        </div>
      </article>
    `
  ).join('');

  app.innerHTML = `
    <section class="about-stack">
      <article class="about-card">
        <h1>Acerca del proyecto</h1>
        <p>
          <strong>Anime Multiverse Chat</strong> es una Single Page Application (SPA) responsive
          desarrollada como Proyecto Integrador del Módulo 3 de <strong>Soy Henry</strong>.
        </p>
        <p>
          Permite conversar con distintos personajes ficticios manteniendo el contexto completo de la
          sesión y resguardando la clave de API de Google Gemini en una Vercel Serverless Function.
        </p>
        <div class="about-credits">
          <h2>Créditos</h2>
          <ul class="credits-list">
            <li>
              <strong>Autor:</strong>
              <span>Juan Pablo Lombana Rios</span>
            </li>
            <li>
              <strong>GitHub:</strong>
              <a href="https://github.com/J-Lom-dev" target="_blank" rel="noopener noreferrer">
                github.com/J-Lom-dev
              </a>
            </li>
            <li>
              <strong>Correo electrónico:</strong>
              <a href="mailto:juan.lombanar@gmail.com">juan.lombanar@gmail.com</a>
            </li>
          </ul>
        </div>
      </article>

      <article class="about-card">
        <h2>Personajes disponibles</h2>
        <p>Cada tarjeta cuenta con un system prompt diseñado en el servidor para respetar su voz y universo.</p>
        <div class="about-characters">
          ${charactersBioHtml}
        </div>
      </article>
    </section>
  `;
}

export function renderNotFound() {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <section class="about-card">
      <h1>Ruta no encontrada</h1>
      <p>La vista que estás buscando no existe dentro de la aplicación.</p>
      <a href="/home" data-href="/home" class="btn btn--primary">Volver al inicio</a>
    </section>
  `;
}

if (typeof document !== 'undefined' && document.getElementById('app')) {
  window.addEventListener('popstate', router);
  initChat();
  setupLinkInterception();
  setupThemeToggle();
  setupNavMenu();
  router();
}
