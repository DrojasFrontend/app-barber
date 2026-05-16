import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import ClientePerfilPage from "@/components/cliente/PerfilPage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, phone, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.user_type !== "cliente") redirect("/");

  // Stats
  const { count: citasCount } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("client_id", user.id);

  const { data: completed } = await supabase
    .from("appointments")
    .select("services(price)")
    .eq("client_id", user.id)
    .eq("status", "completed");

  const gastado = completed?.reduce((s, a) => s + (a.services?.price ?? 0), 0) ?? 0;

  // Favoritos
  const { data: favs } = await supabase
    .from("favorites")
    .select(`barber_id, barbers(id, display_name, profiles!barbers_user_id_fkey(first_name, last_name))`)
    .eq("client_id", user.id);

  const favorites = favs?.map(f => ({
    id: f.barber_id,
    name: f.barbers?.display_name || `${f.barbers?.profiles?.first_name ?? ""} ${f.barbers?.profiles?.last_name ?? ""}`.trim(),
    photo: null,
  })) ?? [];

  const memberSince = new Date(user.created_at).toLocaleDateString("es", { month: "short", year: "numeric" });

  return (
    <AppShell user={user} profile={profile}>
      <ClientePerfilPage
        userId={user.id}
        email={user.email}
        profile={profile}
        stats={{ citas: citasCount ?? 0, gastado }}
        favorites={favorites}
        memberSince={memberSince}
        avatarUrl={profile?.avatar_url ?? null}
      />
    </AppShell>
  );
}
