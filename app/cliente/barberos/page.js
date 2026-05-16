import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BarberosPage from "@/components/cliente/BarberosPage";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  const { data: dbBarbers } = await supabase
    .from("barbers")
    .select(`
      id, display_name, description, experience_years, instagram,
      profiles!barbers_user_id_fkey(first_name, last_name, avatar_url)
    `)
    .eq("is_active", true)
    .order("created_at");

  const barberIds = (dbBarbers ?? []).map(b => b.id);

  const [{ data: ratings }, { data: dbServices }] = await Promise.all([
    supabase.from("barber_ratings").select("barber_id, avg_rating, total_reviews"),
    barberIds.length
      ? supabase.from("services").select("barber_id, name").in("barber_id", barberIds).eq("is_active", true)
      : Promise.resolve({ data: [] }),
  ]);

  const ratingMap = Object.fromEntries((ratings ?? []).map(r => [r.barber_id, r]));

  // Agrupar servicios por barbero
  const servicesMap = (dbServices ?? []).reduce((acc, s) => {
    if (!acc[s.barber_id]) acc[s.barber_id] = [];
    acc[s.barber_id].push(s.name);
    return acc;
  }, {});

  const barbers = (dbBarbers ?? []).map(b => {
    const r = ratingMap[b.id];
    return {
      id:           b.id,
      name:         b.display_name || `${b.profiles?.first_name ?? ""} ${b.profiles?.last_name ?? ""}`.trim(),
      photo:        b.profiles?.avatar_url ?? null,
      rating:       r ? Number(r.avg_rating).toFixed(1) : 0,
      reviewsCount: r?.total_reviews ?? 0,
      experience:   b.experience_years ?? 0,
      bio:          b.description ?? "",
      specialties:  servicesMap[b.id] ?? [],
    };
  });

  return (
    <AppShell user={user} profile={profile}>
      <BarberosPage barbers={barbers} />
    </AppShell>
  );
}
