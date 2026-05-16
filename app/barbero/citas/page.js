import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import CitasPage from "@/components/barbero/CitasPage";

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

  // Obtener el registro de barber
  const { data: barber } = await supabase
    .from("barbers")
    .select("id")
    .eq("user_id", user.id)
    .single();

  // Citas de hoy y los próximos 7 días
  const today = new Date().toISOString().split("T")[0];
  const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];

  const { data: appointments } = barber
    ? await supabase
        .from("appointments")
        .select(`
          id, client_id, scheduled_date, scheduled_time, end_time, status,
          services(name, price, duration_minutes),
          profiles!appointments_client_id_fkey(first_name, last_name)
        `)
        .eq("barber_id", barber.id)
        .gte("scheduled_date", today)
        .lte("scheduled_date", weekAhead)
        .order("scheduled_date")
        .order("scheduled_time")
    : { data: null };

  return (
    <AppShell user={user} profile={profile}>
      <CitasPage appointments={appointments ?? []} barberId={barber?.id ?? null} />
    </AppShell>
  );
}
