import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/cn';

/** Emblema da logo (escudo com o carro e o "JR") em miniatura, para cabeçalhos. */
export function BrandMark({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <Image
      src="/logo-mark.webp"
      alt=""
      aria-hidden
      unoptimized
      width={size}
      height={size}
      className={cn('rounded-xl shrink-0 ring-1 ring-gold/60 bg-coal', className)}
    />
  );
}

/** Marca em texto: "JR" na cor da moldura e "Garage Center" na cor de destaque do tema. */
export function BrandName({ className }: { className?: string }) {
  return (
    <span className={cn('font-display tracking-tight truncate', className)}>
      <span className="text-chrome-fg/90">JR </span>
      <span className="text-neon-primary">Garage Center</span>
    </span>
  );
}
