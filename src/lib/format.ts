export function fmtBRL(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(typeof n === "string" ? Number(n) : n);
}

export const MOTIVO_LABEL: Record<string, string> = {
  ponta_grade: "Ponta de grade",
  sobra_colecao: "Sobra de coleção",
  excesso: "Excesso",
  devolucao: "Devolução",
  lancamento: "Lançamento",
};

export const TIPO_LABEL: Record<string, string> = {
  avulsa: "Avulsa",
  kit: "Kit",
  lote: "Lote",
  combo: "Combo",
};
