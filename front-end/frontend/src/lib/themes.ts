/**
 * Temas de cor do sistema (só dados, sem React: também é usado pelo layout no servidor). Cada tema só redefine as variáveis de cor de globals.css
 * (data-theme no <html>); a escolha fica guardada neste aparelho/navegador.
 */
export type ThemeId = 'verde' | 'dark' | 'clean' | 'dourado' | 'cinza' | 'rosa' | 'marrom';

export interface ThemeOption {
  id: ThemeId;
  label: string;
  description: string;
  /** Cores da miniatura: moldura (menu), fundo da página, cartão, destaque e texto */
  preview: { chrome: string; page: string; card: string; accent: string; ink: string; dark?: boolean };
  /** Cor da barra do navegador no celular (meta theme-color) */
  metaColor: string;
}

export const DEFAULT_THEME: ThemeId = 'verde';

export const THEMES: ThemeOption[] = [
  {
    id: 'verde',
    label: 'Verde',
    description: 'As cores da logo JR',
    preview: { chrome: '#0a0d0b', page: '#f2f4f3', card: '#ffffff', accent: '#3ee01f', ink: '#0c100d' },
    metaColor: '#0a0d0b',
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Escuro, para pouca luz',
    preview: { chrome: '#070908', page: '#0c100e', card: '#141a17', accent: '#3ee01f', ink: '#edf2ef', dark: true },
    metaColor: '#070908',
  },
  {
    id: 'clean',
    label: 'Clean',
    description: 'Branco e minimalista',
    preview: { chrome: '#ffffff', page: '#f7f7f6', card: '#ffffff', accent: '#151917', ink: '#111413' },
    metaColor: '#ffffff',
  },
  {
    id: 'dourado',
    label: 'Dourado',
    description: 'O filete do escudo',
    preview: { chrome: '#13100a', page: '#f6f2e9', card: '#ffffff', accent: '#d6a93e', ink: '#17130a' },
    metaColor: '#13100a',
  },
  {
    id: 'cinza',
    label: 'Cinza',
    description: 'Grafite e aço escovado',
    preview: { chrome: '#171b1f', page: '#f1f3f5', card: '#ffffff', accent: '#9db2c3', ink: '#101418' },
    metaColor: '#171b1f',
  },
  {
    id: 'rosa',
    label: 'Rosa',
    description: 'Vinho e rosa vibrante',
    preview: { chrome: '#22101a', page: '#fbf3f6', card: '#ffffff', accent: '#f26b9b', ink: '#1c0f15' },
    metaColor: '#22101a',
  },
  {
    id: 'marrom',
    label: 'Marrom',
    description: 'Couro, café e caramelo',
    preview: { chrome: '#1c130d', page: '#f6f1eb', card: '#ffffff', accent: '#d99250', ink: '#1b130d' },
    metaColor: '#1c130d',
  },
];

export const THEME_STORAGE_KEY = 'jr_theme';

/**
 * Script executado no <head> antes da primeira pintura: aplica o tema salvo e evita o "flash"
 * do tema padrão ao abrir o sistema. Precisa ser texto puro (roda antes do React).
 */
const META_COLORS = Object.fromEntries(THEMES.map((t) => [t.id, t.metaColor]));

export const THEME_BOOT_SCRIPT = `(function(){try{
var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
var c=${JSON.stringify(META_COLORS)}[t];
if(!c||t===${JSON.stringify(DEFAULT_THEME)})return;
document.documentElement.dataset.theme=t;
var f=function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=c;};
f();document.addEventListener('DOMContentLoaded',f);
}catch(e){}})();`;
