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

  const { data: dbBarbers } = await supabase
    .from("barbers")
    .select("id, user_id, barbershop_id, display_name, profiles!barbers_user_id_fkey(first_name, last_name, avatar_url)")
    .eq("is_active", true);

  const barberIds = dbBarbers?.map(b => b.id) ?? [];
  const { data: dbServices } = barberIds.length
    ? await supabase.from("services").select("id, name, barber_id, price, duration_minutes, is_active")
        .in("barber_id", barberIds).eq("is_active", true).order("name")
    : { data: [] };

  const barbers = (dbBarbers ?? []).map(b => ({
    id:     b.id,
    dbId:   b.id,
    userId: b.user_id,
    name:   b.display_name || `${b.profiles?.first_name ?? ""} ${b.profiles?.last_name ?? ""}`.trim(),
    photo:  b.profiles?.avatar_url ?? null,
    rating: null,
  }));

  const services = (dbServices ?? []).map(s => ({
    id: s.id, name: s.name, barberId: s.barber_id, duration: s.duration_minutes, price: s.price,
  }));

  return (
    <AppShell user={user} profile={profile}>
      <ReservarPage barbers={barbers} services={services} clientId={user.id} />
    </AppShell>
  );
}
