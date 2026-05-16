import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import DisponibilidadPage from "@/components/barbero/DisponibilidadPage";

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

  // Overrides del próximo mes
  const today = new Date().toISOString().split("T")[0];
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];

  const { data: overrides } = barber
    ? await supabase
        .from("availability_overrides")
        .select("*")
        .eq("barber_id", barber.id)
        .gte("override_date", today)
        .lte("override_date", nextMonth)
    : { data: null };

  return (
    <AppShell user={user} profile={profile}>
      <DisponibilidadPage
        barberId={barber?.id ?? null}
        overrides={overrides ?? []}
      />
    </AppShell>
  );
}
