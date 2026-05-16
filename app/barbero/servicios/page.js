import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import ServiciosPage from "@/components/barbero/ServiciosPage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.user_type !== "barbero") redirect("/");

  const { data: barber } = await supabase
    .from("barbers")
    .select("id, barbershop_id")
    .eq("user_id", user.id)
    .single();

  const { data: services } = barber?.id
    ? await supabase
        .from("services")
        .select("*")
        .eq("barber_id", barber.id)
        .order("name")
    : { data: null };

  // Historial de precios de los servicios de este barbero
  const { data: priceHistory } = barber?.id
    ? await supabase
        .from("price_history")
        .select("*, services!inner(name, barber_id)")
        .eq("services.barber_id", barber.id)
        .order("changed_at", { ascending: false })
        .limit(10)
    : { data: null };

  return (
    <AppShell user={user} profile={profile}>
      <ServiciosPage
        services={services ?? []}
        priceHistory={priceHistory ?? []}
        barberId={barber?.id ?? null}
      />
    </AppShell>
  );
}
