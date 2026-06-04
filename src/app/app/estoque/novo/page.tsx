import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NovoProdutoForm } from "./NovoProdutoForm";

export const metadata = { title: "Novo produto · Bigu" };

export default function NovoProdutoPage() {
  return (
    <div className="max-w-2xl">
      <Link href="/app/estoque" className="inline-flex items-center gap-1.5 text-sm text-cloud/60 hover:text-cloud">
        <ArrowLeft className="size-4" />
        Voltar ao estoque
      </Link>
      <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight text-cloud">
        Novo produto
      </h1>
      <p className="mt-2 text-sm text-cloud/70">
        Dados mínimos para começar. Você ajusta o resto depois (mídias, grades,
        coleção, categoria).
      </p>
      <NovoProdutoForm />
      <p className="mt-4 text-xs text-cloud/50">
        O produto começa como <span className="text-cloud/80">rascunho</span> —
        só fica visível em anúncios quando você ativá-lo.
      </p>
      <div className="mt-6">
        <Link href="/app/estoque">
          <Button variant="ghost" size="sm">Cancelar</Button>
        </Link>
      </div>
    </div>
  );
}
