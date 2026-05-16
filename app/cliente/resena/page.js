import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import ResenaPage from "@/components/cliente/ResenaPage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.user_type !== "cliente") redirect("/");

  // Todas las citas completadas del cliente
  const { data: completedAppts } = await supabase
    .from("appointments")
    .select(`
      id, scheduled_date,
      services(name),
      barbers(id, display_name, profiles!barbers_user_id_fkey(first_name, last_name, avatar_url))
    `)
    .eq("client_id", user.id)
    .eq("status", "completed")
    .order("scheduled_date", { ascending: false })
    .limit(10);

  // IDs de citas que ya tienen reseña
  const apptIds = completedAppts?.map(a => a.id) ?? [];
  const { data: existingReviews } = apptIds.length
    ? await supabase.from("reviews").select("appointment_id").in("appointment_id", apptIds)
    : { data: [] };

  const reviewedIds = new Set((existingReviews ?? []).map(r => r.appointment_id));

  // Citas pendientes de reseña (sin reseña aún)
  const pending = (completedAppts ?? []).filter(a => !reviewedIds.has(a.id));

  return (
    <AppShell user={user} profile={profile}>
      <ResenaPage
        appointments={pending}
        clientId={user.id}
      />
    </AppShell>
  );
}
