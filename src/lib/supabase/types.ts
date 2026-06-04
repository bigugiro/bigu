// Tipos do schema Bigu.
// TODO: substituir por `supabase gen types typescript` quando o schema estabilizar.

export type EmpresaTipo = "fornecedor" | "comprador" | "ambos";
export type EmpresaStatus = "rascunho" | "ativa" | "suspensa" | "cancelada";
export type EmpresaPlano = "free" | "pro" | "enterprise";
export type MembroPapel =
  | "owner"
  | "admin"
  | "comercial"
  | "financeiro"
  | "estoque"
  | "comprador";
export type MembroStatus = "convidado" | "ativo" | "suspenso";
export type EnderecoTipo = "fiscal" | "entrega" | "coleta";

export interface UsuarioRow {
  id: string;
  auth_uid: string;
  nome: string;
  email: string;
  telefone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}
export interface UsuarioInsert {
  id?: string;
  auth_uid: string;
  nome: string;
  email: string;
  telefone?: string | null;
  avatar_url?: string | null;
}

export interface EmpresaRow {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
  cnpj: string | null;
  tipo: EmpresaTipo;
  regiao_uf: string | null;
  cidade: string | null;
  logo_url: string | null;
  status: EmpresaStatus;
  plano: EmpresaPlano;
  created_at: string;
  updated_at: string;
}
export interface EmpresaInsert {
  id?: string;
  razao_social: string;
  nome_fantasia?: string | null;
  cnpj?: string | null;
  tipo?: EmpresaTipo;
  regiao_uf?: string | null;
  cidade?: string | null;
  logo_url?: string | null;
  status?: EmpresaStatus;
  plano?: EmpresaPlano;
}

export interface MembroRow {
  id: string;
  empresa_id: string;
  usuario_id: string;
  papel: MembroPapel;
  status: MembroStatus;
  created_at: string;
  updated_at: string;
}
export interface MembroInsert {
  id?: string;
  empresa_id: string;
  usuario_id: string;
  papel?: MembroPapel;
  status?: MembroStatus;
}

export interface EnderecoRow {
  id: string;
  empresa_id: string;
  tipo: EnderecoTipo;
  cep: string;
  logradouro: string;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string;
  uf: string;
  ponto_referencia: string | null;
  created_at: string;
  updated_at: string;
}

type Row<T> = {
  Row: T;
  Insert: Partial<T> & Record<string, unknown>;
  Update: Partial<T>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      usuarios: Row<UsuarioRow>;
      empresas: Row<EmpresaRow>;
      membros: Row<MembroRow>;
      enderecos: Row<EnderecoRow>;
    };
    Views: Record<string, never>;
    Functions: {
      minhas_empresas: {
        Args: Record<string, never>;
        Returns: string[];
      };
    };
    Enums: {
      empresa_tipo: EmpresaTipo;
      empresa_status: EmpresaStatus;
      empresa_plano: EmpresaPlano;
      membro_papel: MembroPapel;
      membro_status: MembroStatus;
      endereco_tipo: EnderecoTipo;
    };
    CompositeTypes: Record<string, never>;
  };
}
