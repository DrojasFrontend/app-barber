import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import HorariosPage from "@/components/barbero/HorariosPage";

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

  const { data: schedules } = barber
    ? await supabase
        .from("schedules")
        .select("*")
        .eq("barber_id", barber.id)
    : { data: null };

  // Servicios del barbero para mostrar duraciones
  const { data: services } = barber?.id
    ? await supabase
        .from("services")
        .select("id, name, duration_minutes")
        .eq("barber_id", barber.id)
        .eq("is_active", true)
    : { data: null };

  return (
    <AppShell user={user} profile={profile}>
      <HorariosPage
        schedules={schedules ?? []}
        services={services ?? []}
        barberId={barber?.id ?? null}
      />
    </AppShell>
  );
}
