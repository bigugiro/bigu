"use client";

import { useActionState, useMemo, useState } from "react";
import { Layers } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fmtBRL } from "@/lib/format";
import { criarComboAction, type ComboState } from "@/app/actions/combo";

interface Anuncio {
  id: string;
  titulo: string;
  preco: number;
  desconto_pct: number;
  fornecedor: string;
}

export function NovoComboForm({
  meus,
  outros,
}: {
  meus: Anuncio[];
  outros: Anuncio[];
}) {
  const [state, formAction, pending] = useActionState<ComboState, FormData>(
    criarComboAction,
    {},
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [desconto, setDesconto] = useState(10);

  const todos = useMemo(() => [...meus, ...outros], [meus, outros]);

  const subtotal = useMemo(() => {
    return todos
      .filter((a) => selected.has(a.id))
      .reduce(
        (acc, a) => acc + a.preco * (1 - a.desconto_pct / 100),
        0,
      );
  }, [todos, selected]);

  const precoCombo = subtotal * (1 - desconto / 100);

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="titulo">Título</Label>
          <Input
            id="titulo"
            name="titulo"
            required
            placeholder="Ex.: Kit moda praia verão"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="descricao">Descrição (opcional)</Label>
          <Input
            id="descricao"
            name="descricao"
            placeholder="O que o comprador encontra neste combo"
          />
        </div>
        <div>
          <Label htmlFor="desconto_pct">Desconto do combo (%)</Label>
          <Input
            id="desconto_pct"
            name="desconto_pct"
            type="number"
            min={0}
            max={90}
            value={desconto}
            onChange={(e) => setDesconto(Number(e.target.value) || 0)}
          />
        </div>
        <div className="rounded-2xl border border-border bg-card/40 p-4">
          <p className="text-xs uppercase tracking-widest text-cloud/50">
            Preço final
          </p>
          <p className="mt-1 font-mono text-2xl tabular text-cloud">
            {fmtBRL(precoCombo)}
          </p>
          {subtotal > 0 && desconto > 0 && (
            <p className="font-mono text-xs tabular text-cloud/40 line-through">
              {fmtBRL(subtotal)}
            </p>
          )}
        </div>
      </div>

      <Section title="Meus anúncios" itens={meus} selected={selected} onToggle={toggle} />
      <Section
        title="Outros fornecedores"
        itens={outros}
        selected={selected}
        onToggle={toggle}
      />

      {[...selected].map((id) => (
        <input key={id} type="hidden" name="anuncio_id" value={id} />
      ))}

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          <Layers />
          {pending ? "Salvando..." : `Criar combo (${selected.size} itens)`}
        </Button>
        {state.error && (
          <span className="text-sm text-rose-300">{state.error}</span>
        )}
      </div>
    </form>
  );
}

function Section({
  title,
  itens,
  selected,
  onToggle,
}: {
  title: string;
  itens: Anuncio[];
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  if (itens.length === 0) {
    return (
      <div>
        <h2 className="font-display text-sm font-semibold uppercase tracking-widest text-cloud/70">
          {title}
        </h2>
        <p className="mt-2 text-xs text-cloud/50">
          Nenhum anúncio disponível nesta categoria.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-display text-sm font-semibold uppercase tracking-widest text-cloud/70">
        {title}
      </h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {itens.map((a) => {
          const preco = a.preco * (1 - a.desconto_pct / 100);
          const ativo = selected.has(a.id);
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onToggle(a.id)}
              className={`text-left rounded-xl border p-3 transition-colors ${
                ativo
                  ? "border-teal/60 bg-teal/10"
                  : "border-border bg-card/40 hover:border-teal/40"
              }`}
            >
              <p className="text-sm font-medium text-cloud truncate">{a.titulo}</p>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-cloud/50 truncate">{a.fornecedor}</span>
                <span className="font-mono tabular text-cloud/80">
                  {fmtBRL(preco)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
