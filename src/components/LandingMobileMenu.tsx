"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingMobileMenu() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  function close() { setOpen(false); }

  const drawer = (
    <div className="fixed inset-0 z-[200] flex">
      <div className="absolute inset-0 bg-black/50" onClick={close} />
      <div
        className="relative z-10 ml-auto flex flex-col h-full w-72 max-w-[85vw] shadow-2xl border-l border-border"
        style={{ backgroundColor: "#f8f9ff" }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <span className="text-sm font-semibold" style={{ color: "#1e1b4b" }}>Menu</span>
          <button onClick={close} className="p-2 rounded-lg" style={{ color: "#1e1b4b" }}>
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 px-4 py-6 text-sm">
          <Link href="/catalogo" onClick={close} className="rounded-lg px-4 py-3" style={{ color: "#1e1b4b" }}>
            Catálogo
          </Link>
          <a href="#para-quem" onClick={close} className="rounded-lg px-4 py-3" style={{ color: "#1e1b4b" }}>
            Para quem é
          </a>
          <a href="#indice" onClick={close} className="rounded-lg px-4 py-3" style={{ color: "#1e1b4b" }}>
            Índice de Liquidez
          </a>
          <a href="#como-funciona" onClick={close} className="rounded-lg px-4 py-3" style={{ color: "#1e1b4b" }}>
            Como funciona
          </a>
        </nav>
        <div className="px-4 pb-8 mt-auto flex flex-col gap-3">
          <Link href="/login" onClick={close}>
            <Button variant="outline" className="w-full">Entrar</Button>
          </Link>
          <Link href="/signup" onClick={close}>
            <Button className="w-full">Começar grátis</Button>
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        className="md:hidden p-2 rounded-lg"
        style={{ color: "#1e1b4b" }}
        aria-label="Abrir menu"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-6" />
      </button>

      {mounted && open && createPortal(drawer, document.body)}
    </>
  );
}
