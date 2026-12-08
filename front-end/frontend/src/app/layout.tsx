import { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { ConnectionBanner, Toaster } from '@/components/feedback';
import { THEME_BOOT_SCRIPT } from '@/lib/themes';

// next/font baixa as fontes no build e as serve do próprio domínio (sem requisição ao Google
// no navegador). `display: swap` mostra o texto na fonte do sistema até a fonte carregar.
const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-barlow',
});
const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-barlow-condensed',
});

// As páginas internas só renderizam depois que o AuthGate confirma a sessão (guardada no
// navegador), então não há como validar "instant navigation" no prerender. Opt-out indicado
// pelo guia "authentication-with-cache-components"; o prerender e o streaming continuam iguais.
export const instant = false;

export const metadata: Metadata = {
  title: 'JR Garage Center | Gestão de Oficina Mecânica',
  description:
    'JR Garage Center: agendamentos, ordens de serviço, estoque e financeiro da oficina mecânica em Parauapebas, PA.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0a0d0b',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <head>
        {/* Aplica o tema salvo antes da primeira pintura (evita o "flash" do tema padrão) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body
        className="bg-surface-offwhite text-brand-ink flex flex-col min-h-screen antialiased">
        {/* Navbar/Footer usam usePathname(): com cacheComponents, em rotas com parâmetro dinâmico
            (ex.: /os/[id]) o pathname só existe em runtime e exige um Suspense, senão o build falha.
            Em rotas estáticas o pathname é resolvido no prerender e o fallback nem aparece. */}
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        <Suspense fallback={null}>
          <ConnectionBanner />
        </Suspense>
        <main className="flex-1 min-w-0">
          {/* AuthGate usa usePathname(): mesmo motivo do Suspense acima */}
          <Suspense fallback={null}>
            <AuthGate>{children}</AuthGate>
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
