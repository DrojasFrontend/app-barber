import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import ReservarPage from "@/components/cliente/ReservarPage";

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

  // Bloquear si ya tiene una cita activa
  const { data: activeAppt } = await supabase
    .from("appointments")
    .select("id")
    .eq("client_id", user.id)
    .in("status", ["pending", "confirmed"])
    .limit(1)
    .single();

  if (activeAppt) redirect("/cliente/citas");

  const { data: dbBarbers } = await supabase
    .from("barbers")
    .select("id, user_id, barbershop_id, display_name, profiles!barbers_user_id_fkey(first_name, last_name, avatar_url)")
    .eq("is_active", true);

  const barberIds = dbBarbers?.map(b => b.id) ?? [];

  const [{ data: dbServices }, { data: ratings }] = await Promise.all([
    barberIds.length
      ? supabase.from("services").select("id, name, barber_id, price, duration_minutes, is_active")
          .in("barber_id", barberIds).eq("is_active", true).order("name")
      : Promise.resolve({ data: [] }),
    barberIds.length
      ? supabase.from("barber_ratings").select("barber_id, avg_rating, total_reviews")
          .in("barber_id", barberIds)
      : Promise.resolve({ data: [] }),
  ]);

  const ratingMap = Object.fromEntries((ratings ?? []).map(r => [r.barber_id, r]));

  const barbers = (dbBarbers ?? []).map(b => {
    const r = ratingMap[b.id];
    return {
      id:           b.id,
      dbId:         b.id,
      userId:       b.user_id,
      name:         b.display_name || `${b.profiles?.first_name ?? ""} ${b.profiles?.last_name ?? ""}`.trim(),
      photo:        b.profiles?.avatar_url ?? null,
      rating:       r ? Number(r.avg_rating).toFixed(1) : null,
      reviewsCount: r?.total_reviews ?? 0,
    };
  });

  const services = (dbServices ?? []).map(s => ({
    id: s.id, name: s.name, barberId: s.barber_id, duration: s.duration_minutes, price: s.price,
  }));

  return (
    <AppShell user={user} profile={profile}>
      <ReservarPage barbers={barbers} services={services} clientId={user.id} />
    </AppShell>
  );
}
