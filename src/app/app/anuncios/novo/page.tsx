import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { NovoAnuncioForm } from "./NovoAnuncioForm";

export const metadata = { title: "Novo anúncio · Bigu" };

export default async function NovoAnuncioPage() {
  const supabase = await createClient();
  const { data: produtos } = await supabase
    .from("produtos")
    .select("id, sku, titulo")
    .order("titulo")
    .limit(200);

  return (
    <div className="max-w-2xl">
      <Link href="/app/anuncios" className="inline-flex items-center gap-1.5 text-sm text-cloud/60 hover:text-cloud">
        <ArrowLeft className="size-4" />
        Voltar aos anúncios
      </Link>
      <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight text-cloud">
        Novo anúncio
      </h1>
      <p className="mt-2 text-sm text-cloud/70">
        Anúncio começa como <span className="text-cloud/90">rascunho</span>. Publique depois de revisar.
      </p>

      {!produtos || produtos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/30 p-8 text-center">
          <p className="text-cloud/80">
            Você precisa cadastrar pelo menos um produto antes de anunciar.
          </p>
          <div className="mt-4">
            <Link href="/app/estoque/novo">
              <Button>Cadastrar produto</Button>
            </Link>
          </div>
        </div>
      ) : (
        <NovoAnuncioForm
          produtos={
            produtos as Array<{ id: string; sku: string; titulo: string }>
          }
        />
      )}
    </div>
  );
}
