'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

/** Rodapé discreto da equipe: não compete com o conteúdo nem com a barra inferior do celular. */
export default function Footer() {
  const pathname = usePathname();

  // Oculta o rodapé na tela pública do cliente (/os/[id]), no login e nas áreas com layout próprio
  if (pathname.startsWith('/os/') || pathname === '/login' || /^\/(cliente|mecanico|portal)(\/|$)/.test(pathname)) {
    return null;
  }

  return (
    <footer className="border-t border-line-soft text-brand-steel px-4 sm:px-6 lg:px-8 py-5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 text-xs text-center sm:text-left">
        <p>
          <span className="font-semibold text-brand-graphite">JR Garage Center</span> · Todos os direitos reservados.
        </p>
        <p>
          Desenvolvido por{' '}
          <a
            href="https://www.wolfsoftwares.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-11 sm:min-h-0 font-bold text-brand-graphite underline-offset-2 hover:underline hover:text-neon-deep"
          >
            Wolf Softwares
          </a>
        </p>
      </div>
    </footer>
  );
}
