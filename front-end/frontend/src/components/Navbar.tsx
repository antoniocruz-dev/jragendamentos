'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Wrench,
  LayoutDashboard,
  ClipboardList,
  Plus,
  Users,
  Package,
  Calendar,
  DollarSign,
  Menu,
  X,
  LogOut,
  UserCog,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { AppModule } from '@/services/permissions';
import { useAuth, clearSession, isClientUser } from '@/services/auth';
import { BrandMark, BrandName } from '@/components/ui/Brand';
import { isOwnLayoutPath, isPublicPath } from '@/components/AuthGate';
import { cn } from '@/lib/cn';
import { ThemeButton } from '@/components/ThemePicker';

type Group = 'Operação' | 'Cadastros' | 'Gestão';
type NavItem = { name: string; href: string; icon: typeof Wrench; module: AppModule; group: Group };

const navItems: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, module: 'DASHBOARD', group: 'Operação' },
  { name: 'Ordens de Serviço', href: '/work-orders', icon: ClipboardList, module: 'WORK_ORDERS', group: 'Operação' },
  // Abrir OS fica só aqui no menu (não há mais botão verde solto nas telas)
  { name: 'Nova Ordem de Serviço', href: '/work-orders/new', icon: Plus, module: 'WORK_ORDERS', group: 'Operação' },
  { name: 'Agendamentos', href: '/appointments', icon: Calendar, module: 'APPOINTMENTS', group: 'Operação' },
  { name: 'Clientes & Veículos', href: '/clients', icon: Users, module: 'CLIENTS', group: 'Cadastros' },
  { name: 'Peças & Serviços', href: '/catalog', icon: Package, module: 'CATALOG', group: 'Cadastros' },
  { name: 'Financeiro', href: '/financial', icon: DollarSign, module: 'FINANCIAL', group: 'Gestão' },
  { name: 'Equipe', href: '/team', icon: UserCog, module: 'TEAM', group: 'Gestão' },
];

const GROUPS: Group[] = ['Operação', 'Cadastros', 'Gestão'];
const NEW_OS_HREF = '/work-orders/new';

/** Item ativo = o de href mais longo que casa com a rota ("Nova OS" não marca "OS" como ativa). */
function activeHref(pathname: string, items: NavItem[]) {
  let best: string | null = null;
  for (const it of items) {
    const match = it.href === '/' ? pathname === '/' : pathname === it.href || pathname.startsWith(`${it.href}/`);
    if (match && (!best || it.href.length > best.length)) best = it.href;
  }
  return best;
}

function initials(name?: string) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function logout() {
  clearSession();
  window.location.assign('/login');
}

// ---------- Menu recolhido (preferência de cada aparelho, guardada no navegador) ----------
const COLLAPSE_KEY = 'jr_sidebar_collapsed';
const COLLAPSE_EVENT = 'jr-sidebar-collapse';

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

function subscribeCollapsed(cb: () => void) {
  window.addEventListener(COLLAPSE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(COLLAPSE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

function setCollapsed(value: boolean) {
  try {
    window.localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0');
  } catch {
    // Navegador sem armazenamento (aba anônima, bloqueio): o menu só não lembra a escolha
  }
  window.dispatchEvent(new Event(COLLAPSE_EVENT));
}

/** No servidor e na primeira pintura o menu vem aberto; depois segue a preferência salva. */
function useCollapsed() {
  return useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
}

/**
 * Navegação da equipe, a mesma em todas as telas:
 * - notebook/desktop (lg+): barra lateral escura fixa à esquerda, com módulos agrupados e rótulos;
 *   pode ser recolhida para só os ícones (o nome aparece ao passar o mouse);
 * - celular/tablet (< lg): o mesmo menu abre como gaveta pela esquerda, por um único botão
 *   flutuante no canto inferior direito (ao alcance do polegar).
 */
export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();
  const collapsed = useCollapsed();

  // Fecha a gaveta ao trocar de rota (ex.: voltar do navegador com ela aberta)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setIsOpen(false);
  }
  // Função estável: o efeito da gaveta (foco e trava de rolagem) não roda de novo a cada render
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  if (isOwnLayoutPath(pathname)) return null;
  const isClient = isClientUser(user);
  // Link da OS (/os/:id) é público: o cliente vê sem menu; a equipe logada vê com o menu
  if (isPublicPath(pathname) && (!pathname.startsWith('/os/') || !user || isClient)) return null;

  const visibleItems: NavItem[] = isClient
    ? [{ name: 'Minha área', href: '/cliente', icon: Home, module: 'DASHBOARD', group: 'Operação' }]
    : navItems.filter((item) => user?.modules?.includes(item.module));
  const current = activeHref(pathname, visibleItems);
  const home = isClient ? '/cliente' : '/';

  return (
    <>
      {/* ---------- Notebook/desktop: barra lateral ---------- */}
      <aside
        data-sidebar={collapsed ? 'collapsed' : 'expanded'}
        className={cn(
          'hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col bg-carbon text-chrome-fg border-r border-chrome-fg/10 transition-[width] duration-200',
          collapsed ? 'w-20' : 'w-64',
        )}
        aria-label="Navegação principal"
      >
        <div className={cn('flex items-center shrink-0 border-b border-chrome-fg/10', collapsed ? 'flex-col justify-center gap-2 px-2 py-3' : 'h-20 gap-2 pl-4 pr-2')}>
          <Link href={home} className={cn('flex items-center gap-2.5 min-w-0 rounded-lg', !collapsed && 'flex-1')} aria-label="Início" title={collapsed ? 'Início' : undefined}>
            <BrandMark size={44} className={collapsed ? 'w-10 h-10' : 'w-10 h-10 shrink-0'} />
            {!collapsed && <BrandName className="text-base leading-none" />}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="shrink-0 w-9 h-9 inline-flex items-center justify-center rounded-lg text-chrome-muted hover:text-chrome-fg hover:bg-chrome-fg/10"
            aria-label={collapsed ? 'Abrir menu lateral' : 'Recolher menu lateral'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Abrir menu' : 'Recolher menu'}
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        </div>

        <nav className={cn('flex-1 overflow-y-auto py-5 space-y-6', collapsed ? 'px-2' : 'px-3')} aria-label="Módulos">
          <NavGroups items={visibleItems} current={current} collapsed={collapsed} />
        </nav>

        {user && <UserFooter collapsed={collapsed} />}
      </aside>

      {/* ---------- Celular/tablet: botão do menu no canto inferior direito ---------- */}
      <button
        type="button"
        data-menu-fab
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed z-50 right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] w-14 h-14 rounded-2xl bg-carbon text-chrome-fg inline-flex items-center justify-center ring-2 ring-neon-primary/70 shadow-[0_10px_24px_-8px_rgba(11,14,12,0.7)] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon-soft"
        aria-label="Abrir menu"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <Menu className="w-6 h-6" />
      </button>

      {isOpen && <Drawer items={visibleItems} current={current} home={home} onClose={closeDrawer} />}
    </>
  );
}

/** Módulos agrupados por área de trabalho (só mostra os grupos com algum item permitido). */
function NavGroups({
  items,
  current,
  collapsed = false,
  onNavigate,
}: {
  items: NavItem[];
  current: string | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <>
      {GROUPS.map((group) => {
        const groupItems = items.filter((i) => i.group === group);
        if (!groupItems.length) return null;
        return (
          <div key={group}>
            {collapsed ? (
              <>
                <p className="sr-only">{group}</p>
                <hr aria-hidden className="mx-3 mb-2 border-chrome-fg/10" />
              </>
            ) : (
              <p className="eyebrow px-3 mb-2 text-chrome-gold">{group}</p>
            )}
            <ul className="space-y-0.5">
              {groupItems.map((item) => {
                const Icon = item.icon;
                const active = current === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.name : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 min-h-11 rounded-xl text-sm font-medium transition-colors duration-150',
                        collapsed ? 'justify-center px-0' : 'px-3',
                        active ? 'bg-chrome-fg/10 text-chrome-fg font-semibold' : 'text-chrome-muted hover:text-chrome-fg hover:bg-chrome-fg/5',
                      )}
                    >
                      {/* Marcador de página atual: forma + cor, não só cor */}
                      <span
                        aria-hidden
                        className={cn(
                          'absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-neon-primary transition-opacity',
                          active ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      {item.href === NEW_OS_HREF ? (
                        // "Nova OS" é a ação mais usada do menu: ícone no selo da cor de destaque
                        <span className="grid place-items-center w-6 h-6 -mx-0.5 shrink-0 rounded-lg bg-neon-primary transition-transform group-hover:scale-110">
                          <Icon className="w-4 h-4" strokeWidth={3} />
                        </span>
                      ) : (
                        <Icon className={cn('w-5 h-5 shrink-0 transition-colors', active && 'text-neon-primary')} />
                      )}
                      <span className={collapsed ? 'sr-only' : 'truncate'}>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </>
  );
}

/** Rodapé com quem está logado e o botão Sair. */
function UserFooter({ collapsed = false }: { collapsed?: boolean }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="shrink-0 border-t border-chrome-fg/10 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3 space-y-1">
      <ThemeButton iconOnly={collapsed} className={collapsed ? 'mx-auto flex' : 'w-full'} />
      <div className={cn('flex items-center gap-3 px-2 py-2 rounded-xl bg-chrome-fg/5', collapsed && 'flex-col px-0 bg-transparent')}>
        <span
          aria-hidden
          title={collapsed ? user.name : undefined}
          className="w-9 h-9 shrink-0 rounded-full bg-chrome-fg/10 text-chrome-fg text-sm font-bold inline-flex items-center justify-center ring-1 ring-gold/50"
        >
          {initials(user.name)}
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-chrome-muted truncate">
              {user.accessCode ? `Código ${user.accessCode} · ` : ''}
              {user.email}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          className="shrink-0 w-10 h-10 inline-flex items-center justify-center rounded-lg text-chrome-muted hover:text-chrome-fg hover:bg-chrome-fg/10"
          aria-label="Sair do sistema"
          title="Sair"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/** Celular/tablet: o mesmo menu lateral, como gaveta que entra pela esquerda. */
function Drawer({
  items,
  current,
  home,
  onClose,
}: {
  items: NavItem[];
  current: string | null;
  home: string;
  onClose: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // Esc fecha, a rolagem do fundo trava, o foco entra na gaveta e volta ao botão que a abriu.
  // Tab circula dentro da gaveta (padrão de diálogo modal).
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !panel.current) return;
      const focusables = panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="lg:hidden fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Menu">
      <button
        tabIndex={-1}
        className="absolute inset-0 bg-scrim/55 backdrop-blur-sm animate-backdrop-in"
        aria-label="Fechar menu"
        onClick={onClose}
      />
      <aside
        ref={panel}
        className="absolute left-0 top-0 h-full w-[86%] max-w-xs bg-carbon text-chrome-fg shadow-2xl flex flex-col animate-drawer-in-left"
      >
        <div className="flex items-center gap-3 pl-5 pr-3 h-20 pt-[env(safe-area-inset-top)] shrink-0 border-b border-chrome-fg/10 box-content">
          <Link href={home} onClick={onClose} className="flex items-center gap-3 min-w-0 flex-1 rounded-lg">
            <BrandMark size={44} className="w-11 h-11" />
            <BrandName className="text-lg leading-none" />
          </Link>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            className="shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-xl text-chrome-fg hover:bg-chrome-fg/10"
            aria-label="Fechar menu"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-5 space-y-6" aria-label="Todos os módulos">
          <NavGroups items={items} current={current} onNavigate={onClose} />
        </nav>

        <UserFooter />
      </aside>
    </div>
  );
}
