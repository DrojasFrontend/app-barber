import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import AdminServiciosPage from "@/components/admin/ServiciosAdminPage";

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

  // Todos los barberos de la barbería con sus servicios
  const { data: barbers } = barbershop?.id
    ? await supabase
        .from("barbers")
        .select("id, display_name, is_active")
        .eq("barbershop_id", barbershop.id)
        .order("display_name")
    : { data: [] };

  const barberIds = (barbers ?? []).map(b => b.id);

  const { data: services } = barberIds.length
    ? await supabase
        .from("services")
        .select("*")
        .in("barber_id", barberIds)
        .order("name")
    : { data: [] };

  return (
    <AppShell user={user} profile={profile}>
      <AdminServiciosPage
        barbershop={barbershop ?? null}
        barbers={barbers ?? []}
        services={services ?? []}
      />
    </AppShell>
  );
}
