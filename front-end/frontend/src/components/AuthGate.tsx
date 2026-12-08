'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Wrench, ShieldOff } from 'lucide-react';
import { useAuth, updateSessionUser, isClientUser, isMechanicUser, CLIENT_HOME, MECHANIC_HOME, type AuthUser } from '@/services/auth';
import { fetchApi } from '@/services/api';
import { firstAllowedPath, hasModule, moduleForPath } from '@/services/permissions';

export const isAreaPath = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** Áreas com layout próprio (sem a Navbar/rodapé da equipe). */
export function isOwnLayoutPath(pathname: string) {
  return isAreaPath(pathname, '/cliente') || isAreaPath(pathname, '/mecanico') || isAreaPath(pathname, '/portal');
}

/** Rotas acessíveis sem login: a tela de login e o link da OS enviado ao cliente. */
export function isPublicPath(pathname: string) {
  return pathname === '/login' || pathname.startsWith('/os/');
}

/**
 * Protege as páginas internas:
 * - sem sessão da equipe → /login
 * - sem o módulo da página no perfil → aviso (ou a primeira página permitida, no caso do Dashboard)
 * A proteção real está na API; isto evita telas vazias e chamadas que dariam 401/403.
 */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, isAuthenticated, user } = useAuth();
  const isPublic = isPublicPath(pathname);
  const mustLogin = ready && !isPublic && !isAuthenticated;

  // Áreas separadas: cliente só em /cliente; mecânico só em /mecanico; a equipe nas telas internas
  const isClient = isClientUser(user);
  const isMechanic = isMechanicUser(user);
  const inClientArea = isAreaPath(pathname, '/cliente') || isAreaPath(pathname, '/portal');
  const inMechanicArea = isAreaPath(pathname, '/mecanico');
  const requiredModule = moduleForPath(pathname);
  const allowed = isClient
    ? isAreaPath(pathname, '/cliente')
    : isMechanic
      ? inMechanicArea && pathname !== '/mecanico'
      : !inClientArea && !inMechanicArea && hasModule(user?.modules, requiredModule);
  // Fora da própria área: vai direto para a tela inicial (equipe sem Dashboard: primeira tela permitida)
  const fallbackPath = allowed
    ? null
    : isClient
      ? CLIENT_HOME
      : isMechanic
        ? MECHANIC_HOME
        : pathname === '/'
          ? firstAllowedPath(user?.modules)
          : null;

  useEffect(() => {
    if (mustLogin) {
      const here = window.location.pathname + window.location.search;
      // Navegação do próprio app (sem recarregar o site inteiro)
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [mustLogin, router]);

  useEffect(() => {
    if (fallbackPath) router.replace(fallbackPath);
  }, [fallbackPath, router]);

  // Atualiza perfil/módulos uma vez por carregamento (o gestor pode ter mudado as permissões)
  useEffect(() => {
    if (!isAuthenticated || isClient) return;
    fetchApi<AuthUser>('/auth/me')
      .then(updateSessionUser)
      .catch(() => {
        // 401 já redireciona para o login dentro do fetchApi
      });
  }, [isAuthenticated, isClient]);

  if (isPublic) return <>{children}</>;

  if (!ready || !isAuthenticated || fallbackPath) {
    const light = inClientArea || inMechanicArea || isClient || isMechanic;
    return (
      <div
        {...(light ? { 'data-area': '' } : {})}
        className={`min-h-[60vh] flex flex-col items-center justify-center gap-3 ${light ? 'text-brand-steel' : 'text-brand-graphite'}`}
      >
        <Wrench className="w-8 h-8 text-neon-deep animate-spin" />
        <span>Verificando acesso...</span>
      </div>
    );
  }

  if (!allowed) {
    const home = firstAllowedPath(user?.modules);
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="max-w-sm text-center bg-surface-white border border-line-soft rounded-2xl elev-1 p-8 space-y-3">
          <ShieldOff className="w-10 h-10 text-rose-700 mx-auto" />
          <h1 className="text-lg font-bold text-brand-ink">Sem acesso a este módulo</h1>
          <p className="text-sm text-brand-graphite">
            Seu perfil não tem permissão para esta tela. Fale com o Administrador ou o Gerente Geral.
          </p>
          {home && (
            <Link href={home} className="inline-block text-sm font-semibold text-brand-graphite hover:text-brand-graphite">
              Ir para a minha tela inicial
            </Link>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
