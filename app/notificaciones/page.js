import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import NotificacionesPage from "@/components/NotificacionesPage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  const { data: dbNotifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  // Appointments que ya tienen reseña → ocultar botón "Dejar reseña"
  const { data: reviews } = await supabase
    .from("reviews")
    .select("appointment_id")
    .eq("client_id", user.id);

  const reviewedIds = new Set((reviews ?? []).map(r => r.appointment_id).filter(Boolean));

  return (
    <AppShell user={user} profile={profile}>
      <NotificacionesPage
        notifications={dbNotifications ?? []}
        userId={user.id}
        reviewedAppointmentIds={[...reviewedIds]}
      />
    </AppShell>
  );
}
