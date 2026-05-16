import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import AdminBarberosPage from "@/components/admin/BarberosPage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.user_type !== "admin") redirect("/");

  const { data: barbershop } = await supabase
    .from("barbershops")
    .select("id, name")
    .eq("owner_id", user.id)
    .single();

  const { data: barbers } = barbershop?.id
    ? await supabase
        .from("barbers")
        .select(`
          id, display_name, description, experience_years,
          instagram, is_active, created_at,
          profiles!barbers_user_id_fkey(first_name, last_name, avatar_url),
          services(id)
        `)
        .eq("barbershop_id", barbershop.id)
        .order("created_at")
    : { data: [] };

  // Barberos registrados sin equipo: perfil tipo 'barbero' que no tiene registro en barbers
  const { data: allBarberoProfiles } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, created_at")
    .eq("user_type", "barbero");

  const teamMemberIds = new Set((barbers ?? []).map(b => b.profiles?.id).filter(Boolean));
  // Comparar por user_id de barbers
  const { data: barberUserIds } = barbershop?.id
    ? await supabase.from("barbers").select("user_id").eq("barbershop_id", barbershop.id)
    : { data: [] };
  const inTeam = new Set((barberUserIds ?? []).map(b => b.user_id));

  const pendingBarbers = (allBarberoProfiles ?? [])
    .filter(p => !inTeam.has(p.id))
    .map(p => ({
      id: p.id,
      name: `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() || "Sin nombre",
      createdAt: p.created_at,
    }));

  return (
    <AppShell user={user} profile={profile}>
      <AdminBarberosPage
        barbershop={barbershop ?? null}
        barbers={barbers ?? []}
        pendingBarbers={pendingBarbers}
      />
    </AppShell>
  );
}
