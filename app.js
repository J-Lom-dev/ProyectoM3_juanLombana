import { CHARACTERS, getCharacterById } from './characters.js';

const VALID_ROUTES = ['/home', '/chat', '/about'];
const MAX_MESSAGE_LENGTH = 500;
const THEME_STORAGE_KEY = 'anime_chat_theme_v1';

const routes = {
  '/': renderHome,
  '/home': renderHome,
  '/chat': renderChat,
  '/about': renderAbout
};

let activeCharacterId = CHARACTERS[0]?.id || 'goku';
const sessionMessages = {};
let toastTimeoutId = null;

function escapeHtml(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizePath(path) {
  if (typeof path !== 'string' || path.trim() === '') {
    return '/';
  }
  const clean = path.split('?')[0].split('#')[0];
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean || '/';
}

function formatTime(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date();
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function buildSimulatedReply(character, userText) {
  const snippet = userText.length > 60 ? `${userText.slice(0, 57)}...` : userText;
  return `${character.catchphrase} (Respuesta simulada a: "${snippet}")`;
}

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
      // Ignorar errores de almacenamiento bloqueado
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

  const cardsHtml = CHARACTERS.map((char) => `
      <article class="character-card" style="--card-accent: ${char.accent};">
        <div class="character-card__media">
          <img src="${char.avatar}" alt="${escapeHtml(char.name)}" loading="lazy" />
          <span class="character-card__universe">${escapeHtml(char.universe)}</span>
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
    `).join('');

  app.innerHTML = `
    <section aria-labelledby="gallery-title">
      <div class="section-header">
        <h2 id="gallery-title">Galería de personajes</h2>
        <p>Selecciona un personaje para iniciar una conversación simulada en pantalla.</p>
      </div>
      <div class="character-grid">
        ${cardsHtml}
      </div>
    </section>
  `;

  app.querySelectorAll('[data-start-chat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const charId = btn.getAttribute('data-start-chat');
      const selected = getCharacterById(charId, { fallback: true });
      activeCharacterId = selected ? selected.id : activeCharacterId;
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

function appendSimulatedBubble(container, character, role, content, timestamp) {
  const normalizedRole = role === 'user' ? 'user' : 'model';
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
  timeEl.textContent = formatTime(timestamp);
  footerEl.appendChild(timeEl);

  bubbleEl.appendChild(footerEl);
  messageEl.appendChild(bubbleEl);
  container.appendChild(messageEl);
  container.scrollTop = container.scrollHeight;
}

export function renderChat() {
  const app = document.getElementById('app');
  if (!app) return;

  const character = getCharacterById(activeCharacterId, { fallback: true });
  if (!sessionMessages[character.id]) {
    sessionMessages[character.id] = [];
  }
  const currentMessages = sessionMessages[character.id];

  const switcherHtml = CHARACTERS.map((char) => {
    const activeClass = char.id === character.id ? 'is-active' : '';
    return `
      <button
        type="button"
        class="switcher-pill ${activeClass}"
        data-select-character="${char.id}"
        style="--pill-accent: ${char.accent};"
      >
        <img src="${char.avatar}" alt="${escapeHtml(char.name)}" />
        <span>${escapeHtml(char.name)}</span>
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
                <span id="chat-status-badge" class="status-badge">Modo demo</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            id="clear-history-btn"
            class="btn btn--danger-ghost"
            ${currentMessages.length > 0 ? '' : 'disabled'}
          >
            🗑️ Limpiar chat
          </button>
        </header>

        <div id="chat-messages" class="chat-messages" role="log" aria-live="polite"></div>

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
  const clearBtn = document.getElementById('clear-history-btn');
  const formEl = document.getElementById('chat-form');
  const inputEl = document.getElementById('chat-input');

  function mountEmptyState() {
    const emptyEl = createEmptyStateElement(character);
    emptyEl.querySelectorAll('[data-suggested-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.getAttribute('data-suggested-prompt') || '';
        submitSimulatedMessage(prompt);
      });
    });
    messagesEl.appendChild(emptyEl);
  }

  function submitSimulatedMessage(rawText) {
    const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
    if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return;

    const emptyStateEl = messagesEl.querySelector('.chat-empty');
    if (emptyStateEl) {
      emptyStateEl.remove();
    }

    const userMsg = { role: 'user', content: trimmed, timestamp: Date.now() };
    currentMessages.push(userMsg);
    appendSimulatedBubble(messagesEl, character, 'user', userMsg.content, userMsg.timestamp);

    if (clearBtn) {
      clearBtn.disabled = false;
    }

    const replyMsg = {
      role: 'model',
      content: buildSimulatedReply(character, trimmed),
      timestamp: Date.now()
    };
    currentMessages.push(replyMsg);
    appendSimulatedBubble(messagesEl, character, 'model', replyMsg.content, replyMsg.timestamp);

    if (inputEl) {
      inputEl.style.height = 'auto';
      inputEl.focus();
    }
  }

  if (currentMessages.length === 0) {
    mountEmptyState();
  } else {
    currentMessages.forEach((msg) => {
      appendSimulatedBubble(messagesEl, character, msg.role, msg.content, msg.timestamp);
    });
  }

  app.querySelectorAll('[data-select-character]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.getAttribute('data-select-character');
      if (!nextId || nextId === character.id) return;
      activeCharacterId = nextId;
      renderChat();
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      sessionMessages[character.id] = [];
      showToast(`Conversación de ${character.name} limpiada`);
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
          submitSimulatedMessage(value);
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
      submitSimulatedMessage(value);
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
          En esta primera etapa se construyó la estructura visual completa, la galería de personajes
          y una interacción simulada en pantalla antes de conectar el backend.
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
        <p>Cada tarjeta representa un personaje seleccionable desde la galería o el selector del chat.</p>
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
  setupLinkInterception();
  setupThemeToggle();
  setupNavMenu();
  router();
}
