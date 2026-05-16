import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import NoShowPage from "@/components/barbero/NoShowPage";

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

  const { data: noShows } = barber
    ? await supabase
        .from("appointments")
        .select(`id, scheduled_date, scheduled_time, profiles!appointments_client_id_fkey(first_name, last_name), services(name)`)
        .eq("barber_id", barber.id)
        .eq("status", "no_show")
        .order("scheduled_date", { ascending: false })
        .limit(20)
    : { data: null };

  // Agrupar por cliente para contar reincidencias
  const grouped = {};
  (noShows ?? []).forEach(a => {
    const name = `${a.profiles?.first_name ?? ""} ${a.profiles?.last_name ?? ""}`.trim();
    if (!grouped[name]) grouped[name] = { name, items: [] };
    grouped[name].items.push(a);
  });

  const noShowList = Object.values(grouped).map(g => ({
    client: g.name,
    date: (() => {
      const [y, m, d] = g.items[0].scheduled_date.split("-");
      return new Date(Number(y), Number(m) - 1, Number(d))
        .toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
    })(),
    time: g.items[0].scheduled_time?.slice(0, 5) ?? "—",
    service: g.items[0].services?.name ?? "—",
    count: g.items.length,
  }));

  const now = new Date();
  const thisMonth = (noShows ?? []).filter(a => {
    const [y, m] = a.scheduled_date.split("-");
    return Number(m) - 1 === now.getMonth() && Number(y) === now.getFullYear();
  }).length;

  const stats = {
    thisMonth,
    rate: noShows?.length ? ((noShows.length / ((noShows.length + 10))) * 100).toFixed(1) : "0.0",
    reincidentes: noShowList.filter(n => n.count >= 2).length,
  };

  return (
    <AppShell user={user} profile={profile}>
      <NoShowPage
        noShows={noShowList}
        stats={stats}
        hasBarbershop={!!barber}
      />
    </AppShell>
  );
}
