// Idioma inicial. O link tem prioridade sobre a escolha salva e o navegador.
// O primeiro idioma do navegador define a preferência. Os demais usam inglês.
const languageKey = 'kelwin-portfolio-language';
const locale = { pt: 'pt-BR', en: 'en', es: 'es-ES' };
const labels = {
  pt: { open: 'Abrir menu', close: 'Fechar menu', copied: 'E-mail copiado!', selected: 'E-mail selecionado. Use a opção Copiar.' },
  en: { open: 'Open menu', close: 'Close menu', copied: 'Email copied!', selected: 'Email selected. Choose Copy.' },
  es: { open: 'Abrir menú', close: 'Cerrar menú', copied: '¡Correo copiado!', selected: 'Correo seleccionado. Elige Copiar.' }
};

function languageCode(value) {
  const code = (value || '').toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(locale, code) ? code : null;
}

function requestedLanguage() {
  const fromLink = languageCode(new URLSearchParams(location.search).get('lang'));
  if (fromLink) return fromLink;

  try {
    const saved = languageCode(localStorage.getItem(languageKey));
    if (saved) return saved;
  } catch { /* Alguns navegadores bloqueiam o armazenamento local. */ }

  const preferred = navigator.languages?.[0] || navigator.language;
  return languageCode(preferred) || 'en';
}

let activeLanguage = requestedLanguage();

// Menu de navegação no celular
const menu = document.querySelector('#menu');
const menuButton = document.querySelector('.menu-btn');
const header = document.querySelector('.header');
menuButton.hidden = false;

function setMenu(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', labels[activeLanguage][open ? 'close' : 'open']);
}

menuButton.addEventListener('click', event => {
  const open = !menu.classList.contains('open');
  setMenu(open);
  // Quem navega pelo teclado pode seguir pelos links usando Tab.
  if (open && event.detail === 0) menu.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (!menuButton.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});

// Indica a seção que está em leitura. Os links continuam sendo âncoras nativas.
const sections = [...menu.querySelectorAll('a'), document.querySelector('.contact-btn')]
  .map(link => ({ link, section: document.querySelector(link.hash) }));
function updateNavigation() {
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const marker = header.offsetHeight + 90;
  let current = sections[0];
  for (const entry of sections) {
    if (entry.section.getBoundingClientRect().top <= marker || atEnd) current = entry;
  }
  for (const entry of sections) {
    if (entry === current) entry.link.setAttribute('aria-current', 'location');
    else entry.link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
window.addEventListener('load', updateNavigation);
updateNavigation();

// Janelas de projeto. O elemento dialog também aceita Esc e devolve o foco.
document.querySelectorAll('[data-open]').forEach(button => {
  const dialog = document.getElementById(button.dataset.open);
  button.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
});

// O botão usa o e-mail escrito no próprio HTML.
const copyButton = document.querySelector('.copy');
const address = document.querySelector('.email a');
const feedback = document.querySelector('.notice');
let resetNotice;
copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  clearTimeout(resetNotice);
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    feedback.textContent = labels[activeLanguage].copied;
  } catch {
    // Alguns navegadores restringem a área de transferência em arquivos locais.
    const range = document.createRange();
    range.selectNodeContents(address);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = labels[activeLanguage].selected;
  }
  resetNotice = setTimeout(() => { feedback.textContent = ''; }, 3600);
});
document.querySelector('#year').textContent = new Date().getFullYear();

// O HTML contém o texto em português e as traduções em data-en e data-es.
// Guardamos os originais antes da primeira troca para não perder o português.
const languagePicker = document.querySelector('.languages');
const languageButtons = languagePicker.querySelectorAll('[data-lang]');
const translations = [];

for (const attr of [null, 'aria-label', 'alt', 'title', 'content', 'href', 'download']) {
  const suffix = attr ? '-' + attr : '';
  const selector = '[data-en' + suffix + '], [data-es' + suffix + ']';
  for (const element of document.querySelectorAll(selector)) {
    const pt = attr ? element.getAttribute(attr) : element.textContent.trim();
    const en = element.getAttribute('data-en' + suffix) || pt;
    const es = element.getAttribute('data-es' + suffix) || pt;
    translations.push({ element, attr, pt, en, es });
  }
}

function applyLanguage(language) {
  activeLanguage = language;
  document.documentElement.lang = locale[language];
  for (const entry of translations) {
    if (entry.attr) entry.element.setAttribute(entry.attr, entry[language]);
    else entry.element.textContent = entry[language];
  }
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  }
  feedback.textContent = '';
  setMenu(false);
  updateNavigation();
}

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    const language = button.dataset.lang;
    // Preserve o ponto de leitura se o tamanho dos textos mudar.
    const current = sections.find(({ link }) => link.hasAttribute('aria-current'));
    const before = current?.section.getBoundingClientRect().top;
    applyLanguage(language);
    if (current) {
      const offset = current.section.getBoundingClientRect().top - before;
      if (offset) window.scrollBy({ top: offset, behavior: 'instant' });
    }

    try {
      localStorage.setItem(languageKey, language);
    } catch { /* Sem armazenamento disponível, a troca continua funcionando. */ }
    // O HTML portátil também funciona diretamente no disco, sem mudar o nome do arquivo.
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      const url = new URL(location.href);
      url.searchParams.set('lang', language);
      history.replaceState(history.state, '', url);
    }
  });
}
languagePicker.hidden = false;
applyLanguage(activeLanguage);
window.addEventListener('popstate', () => {
  const language = requestedLanguage();
  if (activeLanguage !== language) applyLanguage(language);
});
