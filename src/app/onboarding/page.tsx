import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/Logo";
import { OnboardingForm } from "./OnboardingForm";

export const metadata = { title: "Cadastrar empresa · Bigu" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");

  // Já tem empresa? vai pro app
  const { data: minhas } = await supabase
    .from("membros")
    .select("empresa_id")
    .limit(1);
  if (minhas && minhas.length > 0) redirect("/app");

  return (
    <div className="reef-bg flex-1 flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-xl">
        <Logo size={28} withWordmark />
        <h1 className="font-display mt-10 text-3xl font-semibold tracking-tight text-cloud">
          Cadastre sua empresa
        </h1>
        <p className="mt-2 text-sm text-cloud/70">
          Esses dados ficam visíveis para parceiros nas negociações. Você pode
          ajustar depois nas configurações.
        </p>
        <OnboardingForm />
      </div>
    </div>
  );
}
