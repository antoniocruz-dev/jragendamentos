'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import type { AppModule } from '@/services/permissions';
import { useAuth, clearSession, isClientUser } from '@/services/auth';
import { BrandMark, BrandName } from '@/components/ui/Brand';
import { isOwnLayoutPath, isPublicPath } from '@/components/AuthGate';
import { cn } from '@/lib/cn';

type Group = 'Operação' | 'Cadastros' | 'Gestão';
type NavItem = { name: string; short: string; href: string; icon: typeof Wrench; module: AppModule; group: Group };

const NEW_OS_HREF = '/work-orders/new';

const navItems: NavItem[] = [
  { name: 'Dashboard', short: 'Início', href: '/', icon: LayoutDashboard, module: 'DASHBOARD', group: 'Operação' },
  { name: 'Ordens de Serviço', short: 'OS', href: '/work-orders', icon: ClipboardList, module: 'WORK_ORDERS', group: 'Operação' },
  { name: 'Agendamentos', short: 'Agenda', href: '/appointments', icon: Calendar, module: 'APPOINTMENTS', group: 'Operação' },
  { name: 'Clientes & Veículos', short: 'Clientes', href: '/clients', icon: Users, module: 'CLIENTS', group: 'Cadastros' },
  { name: 'Peças & Serviços', short: 'Catálogo', href: '/catalog', icon: Package, module: 'CATALOG', group: 'Cadastros' },
  { name: 'Financeiro', short: 'Financeiro', href: '/financial', icon: DollarSign, module: 'FINANCIAL', group: 'Gestão' },
  { name: 'Equipe', short: 'Equipe', href: '/team', icon: UserCog, module: 'TEAM', group: 'Gestão' },
];

const GROUPS: Group[] = ['Operação', 'Cadastros', 'Gestão'];

/** Item ativo = o de href mais longo que casa com a rota. "Nova OS" não marca "OS" como ativa. */
function activeHref(pathname: string, items: NavItem[]) {
  if (pathname === NEW_OS_HREF) return NEW_OS_HREF;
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

/**
 * Navegação da equipe (mobile first):
 * - celular/tablet (< lg): barra superior com a marca e o avatar (abre a gaveta) + barra inferior com
 *   quatro atalhos, "Nova OS" em destaque no centro (a ação mais frequente, ao alcance do polegar) e "Menu";
 * - notebook/desktop (lg+): barra lateral fixa com rótulos visíveis e módulos agrupados, para nunca
 *   depender só de ícones (o menu antigo de ícones obrigava a passar o mouse para descobrir o destino).
 */
export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  // Fecha a gaveta ao trocar de rota (ex.: voltar do navegador com ela aberta)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setIsOpen(false);
  }
  // Função estável: o efeito da gaveta (foco e trava de rolagem) não roda de novo a cada render
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  if (isPublicPath(pathname) || isOwnLayoutPath(pathname)) return null;

  const isClient = isClientUser(user);
  const visibleItems: NavItem[] = isClient
    ? [{ name: 'Minha área', short: 'Início', href: '/cliente', icon: Home, module: 'DASHBOARD', group: 'Operação' }]
    : navItems.filter((item) => user?.modules?.includes(item.module));
  const canCreateOs = !isClient && !!user?.modules?.includes('WORK_ORDERS');
  const current = activeHref(pathname, visibleItems);
  const home = isClient ? '/cliente' : '/';

  return (
    <>
      {/* ---------- Celular/tablet: barra superior ---------- */}
      <header className="lg:hidden brand-header text-white shadow-md sticky top-0 z-50 pt-[env(safe-area-inset-top)]">
        <div className="px-4 flex items-center justify-between gap-3 h-14">
          <Link href={home} className="flex items-center gap-2.5 min-w-0 rounded-lg">
            <BrandMark size={36} className="w-9 h-9" />
            <BrandName className="text-base" />
          </Link>
          <button
            onClick={() => setIsOpen(true)}
            className="shrink-0 -mr-1.5 w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-white/10"
            aria-label={`Abrir menu${user ? ` de ${user.name}` : ''}`}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
          >
            <span aria-hidden className="w-9 h-9 rounded-full bg-neon-primary text-brand-ink text-sm font-bold inline-flex items-center justify-center ring-2 ring-gold/60">
              {initials(user?.name)}
            </span>
          </button>
        </div>
      </header>

      {/* ---------- Notebook/desktop: barra lateral ---------- */}
      <aside
        data-sidebar
        className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-carbon text-white border-r border-white/5"
        aria-label="Navegação principal"
      >
        <Link href={home} className="flex items-center gap-3 px-5 h-20 shrink-0 border-b border-white/10">
          <BrandMark size={44} className="w-11 h-11" />
          <BrandName className="text-lg leading-none" />
        </Link>

        {canCreateOs && (
          <div className="px-4 pt-5">
            <Link
              href={NEW_OS_HREF}
              aria-current={current === NEW_OS_HREF ? 'page' : undefined}
              className="flex items-center justify-center gap-2 min-h-11 rounded-xl bg-neon-primary text-brand-ink font-bold text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.2),0_8px_20px_-8px_rgba(62,224,31,0.7)] transition-[transform,background-color] duration-200 hover:bg-neon-soft active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-soft focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
            >
              <Plus className="w-4 h-4" strokeWidth={3} />
              Nova Ordem de Serviço
            </Link>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Módulos">
          <NavGroups items={visibleItems} current={current} variant="dark" />
        </nav>

        {user && (
          <div className="shrink-0 border-t border-white/10 p-3">
            <div className="flex items-center gap-3 px-2 py-2">
              <span aria-hidden className="w-9 h-9 shrink-0 rounded-full bg-brand-graphite text-silver-soft text-sm font-bold inline-flex items-center justify-center ring-1 ring-gold/50">
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-sm font-semibold truncate">{user.name}</p>
                <p className="text-xs text-silver/70 truncate">{user.email}</p>
              </div>
              <button
                onClick={logout}
                className="shrink-0 w-10 h-10 inline-flex items-center justify-center rounded-lg text-silver hover:text-white hover:bg-white/10"
                aria-label="Sair do sistema"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* ---------- Celular/tablet: barra inferior ---------- */}
      {visibleItems.length > 0 && (
        <BottomNav items={visibleItems} current={current} canCreateOs={canCreateOs} onMenu={() => setIsOpen(true)} menuOpen={isOpen} />
      )}

      {isOpen && <Drawer items={visibleItems} current={current} canCreateOs={canCreateOs} onClose={closeDrawer} />}
    </>
  );
}

/** Módulos agrupados por área de trabalho (só mostra os grupos com algum item permitido). */
function NavGroups({
  items,
  current,
  variant,
  onNavigate,
}: {
  items: NavItem[];
  current: string | null;
  variant: 'dark' | 'light';
  onNavigate?: () => void;
}) {
  return (
    <>
      {GROUPS.map((group) => {
        const groupItems = items.filter((i) => i.group === group);
        if (!groupItems.length) return null;
        return (
          <div key={group}>
            <p className={cn('eyebrow px-3 mb-2', variant === 'dark' ? 'text-gold-soft/80' : 'text-gold-deep')}>{group}</p>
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
                      className={cn(
                        'group relative flex items-center gap-3 min-h-11 px-3 rounded-xl text-sm font-medium transition-colors duration-150',
                        variant === 'dark'
                          ? active
                            ? 'bg-white/10 text-white font-semibold'
                            : 'text-silver hover:text-white hover:bg-white/5'
                          : active
                            ? 'bg-neon-muted text-brand-ink font-semibold'
                            : 'text-brand-graphite hover:bg-surface-muted hover:text-brand-ink',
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
                      <Icon className={cn('w-5 h-5 shrink-0', active && (variant === 'dark' ? 'text-neon-primary' : 'text-neon-deep'))} />
                      <span className="truncate">{item.name}</span>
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

function BottomNav({
  items,
  current,
  canCreateOs,
  onMenu,
  menuOpen,
}: {
  items: NavItem[];
  current: string | null;
  canCreateOs: boolean;
  onMenu: () => void;
  menuOpen: boolean;
}) {
  // Com "Nova OS": 2 atalhos | Nova OS | 1 atalho | Menu. Sem: 4 atalhos | Menu.
  const shortcuts = items.slice(0, canCreateOs ? 3 : 4);
  const left = canCreateOs ? shortcuts.slice(0, 2) : shortcuts;
  const right = canCreateOs ? shortcuts.slice(2) : [];
  const fillers = Math.max(0, (canCreateOs ? 3 : 4) - shortcuts.length);

  return (
    <nav
      data-bottom-nav
      aria-label="Atalhos"
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-surface-white/95 backdrop-blur-md border-t border-line shadow-[0_-6px_20px_rgba(11,14,12,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5 max-w-lg mx-auto h-16">
        {left.map((item) => (
          <BottomLink key={item.href} item={item} active={current === item.href} />
        ))}
        {canCreateOs && (
          <li className="flex items-start justify-center">
            <Link
              href={NEW_OS_HREF}
              aria-current={current === NEW_OS_HREF ? 'page' : undefined}
              className="-mt-5 flex flex-col items-center gap-1 text-[11px] font-bold text-brand-ink focus-visible:outline-none group"
            >
              <span
                aria-hidden
                className="w-14 h-14 rounded-2xl bg-neon-primary text-brand-ink inline-flex items-center justify-center ring-4 ring-surface-white shadow-[0_8px_18px_-6px_rgba(23,135,10,0.65)] transition-transform duration-150 group-active:scale-95 group-focus-visible:ring-neon-deep"
              >
                <Plus className="w-6 h-6" strokeWidth={3} />
              </span>
              Nova OS
            </Link>
          </li>
        )}
        {right.map((item) => (
          <BottomLink key={item.href} item={item} active={current === item.href} />
        ))}
        {Array.from({ length: fillers }).map((_, i) => (
          <li key={`gap-${i}`} aria-hidden />
        ))}
        <li>
          <button
            onClick={onMenu}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            className="w-full h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-brand-steel active:text-brand-ink"
          >
            <Menu className="w-5 h-5" />
            Menu
          </button>
        </li>
      </ul>
    </nav>
  );
}

function BottomLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative h-full flex flex-col items-center justify-center gap-1 min-w-0 px-1 text-[11px] font-semibold transition-colors',
          active ? 'text-brand-ink' : 'text-brand-steel active:text-brand-ink',
        )}
      >
        {/* Pílula atrás do ícone ativo (padrão de barra inferior: forma + cor) */}
        <span
          aria-hidden
          className={cn(
            'w-12 h-7 rounded-full inline-flex items-center justify-center transition-colors duration-200',
            active ? 'bg-neon-muted text-neon-deep' : 'bg-transparent',
          )}
        >
          <Icon className="w-5 h-5" />
        </span>
        <span className="truncate max-w-full">{item.short}</span>
      </Link>
    </li>
  );
}

function Drawer({
  items,
  current,
  canCreateOs,
  onClose,
}: {
  items: NavItem[];
  current: string | null;
  canCreateOs: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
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
        className="absolute inset-0 bg-brand-ink/55 backdrop-blur-[2px] animate-backdrop-in"
        aria-label="Fechar menu"
        onClick={onClose}
      />
      <aside
        ref={panel}
        className="absolute right-0 top-0 h-full w-[86%] max-w-sm bg-surface-white shadow-2xl flex flex-col animate-drawer-in"
      >
        <div className="bg-carbon text-white px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-4 flex items-start gap-3">
          <span aria-hidden className="w-11 h-11 shrink-0 rounded-full bg-neon-primary text-brand-ink font-bold inline-flex items-center justify-center ring-2 ring-gold/60">
            {initials(user?.name)}
          </span>
          <div className="min-w-0 flex-1 leading-tight pt-0.5">
            <p className="font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-silver/80 truncate">
              {user?.accessCode ? `Código ${user.accessCode} · ` : ''}
              {user?.email}
            </p>
          </div>
          <button
            ref={closeBtn}
            onClick={onClose}
            className="shrink-0 -mr-1.5 -mt-1 w-11 h-11 inline-flex items-center justify-center rounded-xl text-white hover:bg-white/10"
            aria-label="Fechar menu"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {canCreateOs && (
          <div className="px-4 pt-4">
            <Link
              href={NEW_OS_HREF}
              onClick={onClose}
              className="flex items-center justify-center gap-2 min-h-12 rounded-xl bg-neon-primary text-brand-ink font-bold text-sm active:scale-[0.98] transition-transform"
            >
              <Plus className="w-4 h-4" strokeWidth={3} />
              Nova Ordem de Serviço
            </Link>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-5 space-y-6" aria-label="Todos os módulos">
          <NavGroups items={items} current={current} variant="light" onNavigate={onClose} />
        </nav>

        {user && (
          <div className="p-3 border-t border-line-soft pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 min-h-12 px-3 rounded-xl text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              <LogOut className="w-5 h-5" />
              Sair do sistema
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
