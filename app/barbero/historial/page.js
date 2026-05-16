import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import HistorialPage from "@/components/barbero/HistorialPage";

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
    .select("id")
    .eq("user_id", user.id)
    .single();

  const today = new Date().toISOString().split("T")[0];

  // Próxima cita pendiente/confirmada
  const { data: nextAppointment } = barber
    ? await supabase
        .from("appointments")
        .select(`id, scheduled_date, scheduled_time, status, services(name, price, duration_minutes), profiles!appointments_client_id_fkey(id, first_name, last_name)`)
        .eq("barber_id", barber.id)
        .in("status", ["pending", "confirmed"])
        .gte("scheduled_date", today)
        .order("scheduled_date")
        .order("scheduled_time")
        .limit(1)
        .single()
    : { data: null };

  // Historial de citas completadas/no-show
  const { data: history } = barber
    ? await supabase
        .from("appointments")
        .select(`id, scheduled_date, scheduled_time, status, services(name, price, duration_minutes), profiles!appointments_client_id_fkey(first_name, last_name)`)
        .eq("barber_id", barber.id)
        .in("status", ["completed", "no_show", "cancelled"])
        .order("scheduled_date", { ascending: false })
        .order("scheduled_time", { ascending: false })
        .limit(30)
    : { data: null };

  return (
    <AppShell user={user} profile={profile}>
      <HistorialPage
        nextAppointment={nextAppointment ?? null}
        history={history ?? []}
        barberId={barber?.id ?? null}
      />
    </AppShell>
  );
}
