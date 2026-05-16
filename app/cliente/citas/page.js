import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import ClienteCitasPage from "@/components/cliente/CitasPage";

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

  const { data: appointments } = await supabase
    .from("appointments")
    .select(`
      id, scheduled_date, scheduled_time, status,
      services(name, price),
      barbers(id, profiles!barbers_user_id_fkey(first_name, last_name))
    `)
    .eq("client_id", user.id)
    .order("scheduled_date", { ascending: false })
    .order("scheduled_time", { ascending: false });

  return (
    <AppShell user={user} profile={profile}>
      <ClienteCitasPage appointments={appointments ?? []} clientId={user.id} />
    </AppShell>
  );
}
