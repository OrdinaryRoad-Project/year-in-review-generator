// This script is shared by the website, the editor and stand-alone HTML exports.
(() => {
  const key = 'year-in-review.language';
  const html = document.documentElement;
  const query = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  // A host can provide more interface translations than an offline export.
  const languages = window.YRSiteLanguage?.choices || [['zh-CN', '简体中文'], ['en', 'English']];
  const supported = (value) => languages.some(([code]) => code === value);
  function t(zh, en, tw, ja, ko) {
    switch (html.lang) {
      case 'zh-TW': return tw ?? zh;
      case 'ja': return ja ?? en;
      case 'ko': return ko ?? en;
      case 'en': return en;
      default: return zh;
    }
  }
  let stored;
  try {
    stored = localStorage.getItem(key);
  } catch {
    // Sandboxed previews and some local-file viewers have no storage.
  }
  const requested = [query.get('lang'), hash.get('lang')]
    .map((lang) => window.YRSiteLanguage?.resolve(lang) || lang).find(supported);
  const preferred = [requested, stored, html.dataset.language].find(supported) || 'zh-CN';
  html.lang = preferred;
  function remember(lang) {
    if (window === window.top && /^https?:$/.test(location.protocol)) {
      // The server only needs a language code to render its fictional example.
      document.cookie = 'yr_language=' + lang + '; Path=/; Max-Age=31536000; SameSite=Lax';
    }
    localStorage.setItem(key, lang);
  }
  if (window === window.top && (requested || supported(stored))) {
    try { remember(preferred); } catch {}
  }

  function set(lang, { reload = true } = {}) {
    if (!supported(lang)) return;
    html.lang = lang;
    let persist = false;
    try {
      remember(lang);
      persist = true;
    } catch {}
    const url = new URL(location.href);
    if (url.protocol === 'blob:' || hash.has('lang')) {
      hash.set('lang', lang);
      url.hash = hash.toString();
    }
    if (query.has('lang') || (!persist && !hash.has('lang'))) {
      url.searchParams.set('lang', lang);
    }
    if (url.href !== location.href) {
      try {
        history.replaceState(history.state, '', url);
      } catch {
        if (url.search !== location.search) return location.replace(url.href);
        location.replace(url.href);
      }
    }
    if (reload) location.reload();
  }

  const exclude = 'script,style,textarea,code,pre,[data-no-i18n]';
  const attrs = ['title', 'placeholder', 'aria-label', 'alt'];
  function translate(root, dictionary, { force = false } = {}) {
    if ((!force && html.lang !== 'en') || !root) return;
    const lookup = (text) => {
      const needle = text.trim();
      if (!needle || !Object.hasOwn(dictionary, needle)) return text;
      return text.replace(needle, () => dictionary[needle]);
    };
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const value = lookup(node.data);
        if (value !== node.data) node.data = value;
        return;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.matches(exclude)) return;
        for (const attr of attrs) {
          const old = node.getAttribute(attr);
          if (!old) continue;
          const value = lookup(old);
          if (value !== old) node.setAttribute(attr, value);
        }
      }
      for (const child of node.childNodes) visit(child);
    }
    if (!root.parentElement?.closest(exclude)) visit(root);
  }
  function observe(root, dictionary) {
    const observer = new MutationObserver((changes) => {
      if (html.lang !== 'en') return;
      const nodes = new Set();
      for (const change of changes) {
        if (change.type === 'childList') {
          for (const child of change.addedNodes) nodes.add(child);
        } else nodes.add(change.target);
      }
      for (const node of nodes) {
        if (root.contains(node)) translate(node, dictionary);
      }
      observer.takeRecords();
    });
    translate(root, dictionary);
    observer.observe(root, {
      childList: true, characterData: true, attributes: true,
      attributeFilter: attrs, subtree: true,
    });
    return observer;
  }
  // A dialog occupies the browser's top layer. Keep the menu inside the
  // active dialog so that its items remain focusable in the local library.
  let activeMenu;
  const panels = new WeakMap();
  function closeLanguages() {
    activeMenu?.close();
  }
  function openLanguages(button, choose, first, hovering = false) {
    if (activeMenu?.button === button) {
      activeMenu.keep();
      if (!hovering) activeMenu.activate(first);
      return;
    }
    closeLanguages();
    window.dispatchEvent(new Event('yr-language-open'));
    const dialog = button.closest('dialog');
    // Reuse a departing panel so its CSS transition reverses from the
    // current position if the pointer comes straight back.
    const menu = panels.get(button) || document.createElement('div');
    panels.set(button, menu);
    menu.replaceChildren();
    menu.id = 'yrLanguageMenu';
    menu.className = 'yr-language-menu';
    menu.inert = false;
    menu.removeAttribute('aria-hidden');
    menu.dataset.noI18n = '';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', button.getAttribute('aria-label'));
    const controller = new AbortController();
    const { signal } = controller;
    let timer;
    const keep = () => clearTimeout(timer);
    function leave(event) {
      if (!hovering || event.pointerType !== 'mouse') return;
      keep();
      timer = setTimeout(() => close(), 220);
    }
    function close(restoreFocus = false) {
      if (signal.aborted) return;
      keep();
      controller.abort();
      activeMenu = undefined;
      button.setAttribute('aria-expanded', 'false');
      button.removeAttribute('aria-controls');
      if (restoreFocus) button.focus({ preventScroll: true });
      menu.inert = true;
      menu.setAttribute('aria-hidden', 'true');
      menu.removeAttribute('id');
      menu.classList.remove('yr-menu-open');
      const transitions = menu.getAnimations().map((animation) => animation.finished);
      Promise.allSettled(transitions).then(() => {
        if (menu.inert) menu.remove();
      });
    }
    const items = languages.map(([lang, label]) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.tabIndex = -1;
      item.lang = lang;
      item.textContent = label;
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(lang === html.lang));
      item.onclick = () => {
        close(true);
        if (lang !== html.lang) choose(lang);
      };
      menu.append(item);
      return item;
    });
    if (!menu.isConnected) (dialog || document.body).append(menu);
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-controls', menu.id);
    function position() {
      const rect = button.getBoundingClientRect();
      const h = menu.offsetHeight;
      const below = rect.bottom + 8;
      const y = below + h > innerHeight - 8 ? rect.top - 8 - h : below;
      const x = Math.min(rect.right, html.clientWidth - 8) - menu.offsetWidth;
      menu.style.transformOrigin = y < below ? 'right bottom' : 'right top';
      menu.style.left = Math.max(8, x) + 'px';
      menu.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
    }
    position();
    menu.classList.add('yr-menu-open');
    for (const node of [button, menu]) {
      node.addEventListener('pointerenter', keep, { signal });
      node.addEventListener('pointerleave', leave, { signal });
    }
    window.addEventListener('resize', position, { signal });
    window.addEventListener('scroll', position, { signal, capture: true });
    const outside = (e) => {
      if (!menu.contains(e.target) && !button.contains(e.target)) close();
    };
    document.addEventListener('pointerdown', outside, { signal, capture: true });
    document.addEventListener('focusin', outside, { signal });
    window.addEventListener('blur', () => close(), { signal });
    dialog?.addEventListener('close', () => close(), { signal });
    // Hover deliberately leaves keyboard focus wherever the reader put it.
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close(!hovering);
    }, { signal, capture: true });
    menu.onkeydown = (event) => {
      const i = items.indexOf(document.activeElement);
      const { key } = event;
      if (key === 'Tab') return close(true);
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
      event.preventDefault();
      const step = key === 'ArrowDown' ? 1 : -1;
      const next = key === 'Home' ? 0 : key === 'End' ? items.length - 1 : (i + step + items.length) % items.length;
      items[next].focus();
    };
    function activate(index) {
      keep();
      hovering = false;
      (items[index] || items.find((item) => item.lang === html.lang)).focus({ preventScroll: true });
    }
    activeMenu = { button, close, keep, activate, pinned: () => !hovering };
    if (!hovering) activate(first);
  }
  function languageIcon(button, choose = set) {
    if (!document.getElementById('yrLanguageStyles')) {
      const style = document.createElement('style');
      style.id = 'yrLanguageStyles';
      style.textContent = `
        .yr-language-menu {
          position: fixed; z-index: 2147483647; box-sizing: border-box;
          width: min(176px, calc(100vw - 16px)); max-height: calc(100dvh - 16px);
          overflow: auto; padding: 8px; display: grid; gap: 8px;
          border: 2px solid #142f54; border-radius: 20px; background: #fffcf1;
          box-shadow: 0 3px #142f54, 0 9px 24px #142f5421;
          opacity: 0; transform: translateY(-3px) scale(.93);
        }
        .yr-language-menu.yr-menu-open { opacity: 1; transform: none; }
        @media (prefers-reduced-motion: no-preference) {
          .yr-language-menu {
            transition: opacity 140ms ease, transform 180ms cubic-bezier(.22,.7,.3,1);
          }
        }
        /* Override the host page's raised buttons. Hover must not move the hit area. */
        .yr-language-menu[role=menu] > button[role=menuitemradio] {
          all: unset; box-sizing: border-box; cursor: pointer;
          display: flex; align-items: center; justify-content: space-between;
          min-height: 44px; padding: 0 15px; border-radius: 12px;
          color: #142f54; font: 650 15px/1.35 system-ui, sans-serif;
          background-color: transparent; box-shadow: 0 0 0 0 transparent;
        }
        .yr-language-menu[role=menu] > button[aria-checked=false]:is(:hover,:focus-visible) {
          background-color: #e4eeff; color: #123fa6;
        }
        .yr-language-menu[role=menu] > button[aria-checked=true] {
          background-color: #174bbd; color: white;
        }
        .yr-language-menu[role=menu] > button[aria-checked=true]:hover {
          background-color: #103da3;
        }
        .yr-language-menu[role=menu] > button[role=menuitemradio]:focus-visible {
          box-shadow: 0 0 0 2px #fffcf1, 0 0 0 4px #d34b18;
        }
        .yr-language-menu > button::after {
          content: ''; width: 6px; height: 11px; border: solid currentColor;
          border-width: 0 2px 2px 0; opacity: 0;
          transform: translateY(-2px) rotate(25deg) scale(.65);
        }
        .yr-language-menu.yr-menu-open > button[aria-checked=true]::after {
          opacity: 1; transform: translateY(-2px) rotate(45deg) scale(1);
        }
        @media (prefers-reduced-motion: no-preference) {
          .yr-language-menu[role=menu] > button[role=menuitemradio] {
            transition: background-color 160ms ease, color 160ms ease, box-shadow 150ms ease;
          }
          .yr-language-menu > button::after {
            transition: opacity 140ms ease, transform 190ms cubic-bezier(.2,.75,.25,1);
          }
        }
      `;
      document.head.append(style);
    }
    button.lang = html.lang;
    button.removeAttribute('title');
    button.setAttribute('aria-label', t('选择语言', 'Choose language', '選擇語言', '言語を選択', '언어 선택'));
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');
    button.onpointerenter = (event) => {
      if (event.pointerType === 'mouse' && !event.buttons && matchMedia('(any-hover: hover)').matches)
        openLanguages(button, choose, undefined, true);
    };
    button.onclick = () => {
      if (activeMenu?.button === button && activeMenu.pinned()) activeMenu.close(true);
      else openLanguages(button, choose);
    };
    button.onkeydown = (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      openLanguages(button, choose, event.key === 'ArrowDown' ? 0 : languages.length - 1);
    };
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/></svg>';
  }
  window.YRLocale = {
    get lang() { return html.lang; },
    get en() { return html.lang === 'en'; },
    t,
    set, translate, observe, languageIcon, closeLanguages,
  };
})();
