"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingMobileMenu() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="md:hidden p-2 rounded-lg text-cloud/70 hover:text-cloud hover:bg-muted"
        aria-label="Abrir menu"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative flex flex-col bg-ink h-full w-72 max-w-[85vw] shadow-2xl">
            <div className="flex items-center justify-end px-4 py-4 border-b border-border">
              <button onClick={() => setOpen(false)} className="p-2 rounded-lg text-cloud/70 hover:bg-muted">
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1 px-4 py-6 text-sm">
              <Link href="/catalogo" onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 text-cloud/80 hover:text-cloud hover:bg-muted">
                Catálogo
              </Link>
              <a href="#para-quem" onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 text-cloud/80 hover:text-cloud hover:bg-muted">
                Para quem é
              </a>
              <a href="#indice" onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 text-cloud/80 hover:text-cloud hover:bg-muted">
                Índice de Liquidez
              </a>
              <a href="#como-funciona" onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 text-cloud/80 hover:text-cloud hover:bg-muted">
                Como funciona
              </a>
            </nav>
            <div className="px-4 pb-8 mt-auto flex flex-col gap-3">
              <Link href="/login" onClick={() => setOpen(false)}>
                <Button variant="outline" className="w-full">Entrar</Button>
              </Link>
              <Link href="/signup" onClick={() => setOpen(false)}>
                <Button className="w-full">Começar grátis</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
