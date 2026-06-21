import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { SignupForm } from "./SignupForm";

export const metadata = { title: "Criar conta · Bigu" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { tipo } = await searchParams;

  return (
    <div className="reef-bg flex-1 flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex">
          <Logo size={28} withWordmark />
        </Link>
        <h1 className="font-display mt-10 text-3xl font-semibold tracking-tight text-cloud">
          Crie sua conta Bigugiro
        </h1>
        <p className="mt-2 text-sm text-cloud/70">
          Beta gratuito · taxa zero por 90 dias para os primeiros parceiros.
        </p>

        <SignupForm tipoSugerido={tipo} />

        <p className="mt-8 text-sm text-cloud/70">
          Já tem conta?{" "}
          <Link href="/login" className="text-teal hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
