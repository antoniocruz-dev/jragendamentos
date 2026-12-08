'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_THEME, THEMES, THEME_STORAGE_KEY, type ThemeId } from './themes';

export { THEMES, DEFAULT_THEME, type ThemeId, type ThemeOption } from './themes';

const STORAGE_KEY = THEME_STORAGE_KEY;
const EVENT = 'jr-theme-change';

const isThemeId = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

function readTheme(): ThemeId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isThemeId(saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb); // outra aba trocou o tema
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

/** Aplica o tema no <html> e na cor da barra do navegador. */
function applyTheme(id: ThemeId) {
  const root = document.documentElement;
  if (id === DEFAULT_THEME) delete root.dataset.theme;
  else root.dataset.theme = id;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const color = THEMES.find((t) => t.id === id)?.metaColor;
  if (meta && color) meta.content = color;
}

/** Troca o tema com um fade curto nas cores (sem animação para quem pediu menos movimento). */
export function setTheme(id: ThemeId) {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Navegador sem armazenamento: o tema vale só até recarregar a página
  }
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) root.classList.add('theme-switching');
  applyTheme(id);
  window.dispatchEvent(new Event(EVENT));
  if (!reduce) window.setTimeout(() => root.classList.remove('theme-switching'), 400);
}

/** Tema atual (no servidor e na primeira pintura vale o padrão; o script do layout já pintou o certo). */
export function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, () => DEFAULT_THEME);
}

