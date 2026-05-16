import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import AdminDashboard from "@/components/admin/AdminDashboard";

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
    .from("barbershops").select("*").eq("owner_id", user.id).single();

  const now       = new Date();
  const today     = now.toISOString().split("T")[0];
  const tomorrow  = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  // Primer y último día del mes actual
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const lastOfMonth  = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

  // Últimos 7 días (para gráfico semanal)
  const sevenDaysAgo = new Date(Date.now() - 6 * 86400000).toISOString().split("T")[0];

  const barbershopId = barbershop?.id ?? "00000000-0000-0000-0000-000000000000";

  // Barberos del equipo
  const { data: barbers } = await supabase
    .from("barbers")
    .select(`id, display_name, is_active, profiles!barbers_user_id_fkey(first_name, last_name, avatar_url)`)
    .eq("barbershop_id", barbershopId)
    .order("created_at");

  const barberIds = barbers?.map(b => b.id) ?? [];

  // Queries paralelas
  const [
    { data: todayAppts },
    { data: monthAppts },
    { data: weekAppts },
    { data: services },
  ] = await Promise.all([
    // Citas de hoy con detalle
    barberIds.length
      ? supabase.from("appointments")
          .select(`id, status, scheduled_time, scheduled_date,
            profiles!appointments_client_id_fkey(first_name, last_name),
            barbers!appointments_barber_id_fkey(display_name, profiles!barbers_user_id_fkey(first_name, last_name)),
            services(name, price)`)
          .in("barber_id", barberIds)
          .eq("scheduled_date", today)
          .order("scheduled_time")
      : { data: [] },

    // Citas del mes (para KPIs)
    barberIds.length
      ? supabase.from("appointments")
          .select("id, status, barber_id, services(price)")
          .in("barber_id", barberIds)
          .gte("scheduled_date", firstOfMonth)
          .lte("scheduled_date", lastOfMonth)
      : { data: [] },

    // Últimos 7 días (para gráfico)
    barberIds.length
      ? supabase.from("appointments")
          .select("id, scheduled_date, status")
          .in("barber_id", barberIds)
          .gte("scheduled_date", sevenDaysAgo)
          .lte("scheduled_date", today)
      : { data: [] },

    // Servicios
    barberIds.length
      ? supabase.from("services").select("id, name, price, duration_minutes, is_active").in("barber_id", barberIds)
      : { data: [] },
  ]);

  // ── KPIs del mes ──
  const completedMonth = monthAppts?.filter(a => a.status === "completed") ?? [];
  const revenueMonth   = completedMonth.reduce((s, a) => s + (a.services?.price ?? 0), 0);
  const cancelledMonth = monthAppts?.filter(a => ["cancelled","no_show"].includes(a.status)).length ?? 0;
  const completionRate = monthAppts?.length
    ? Math.round((completedMonth.length / monthAppts.length) * 100)
    : 0;

  // ── KPIs de hoy ──
  const todayTotal     = todayAppts?.length ?? 0;
  const todayConfirmed = todayAppts?.filter(a => a.status === "confirmed").length ?? 0;
  const todayPending   = todayAppts?.filter(a => a.status === "pending").length ?? 0;
  const revenueToday   = todayAppts
    ?.filter(a => ["confirmed","completed"].includes(a.status))
    .reduce((s, a) => s + (a.services?.price ?? 0), 0) ?? 0;

  // ── Gráfico semanal: citas por día ──
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    const iso = d.toISOString().split("T")[0];
    const count = weekAppts?.filter(a => a.scheduled_date === iso).length ?? 0;
    return {
      iso,
      label: d.toLocaleDateString("es", { weekday: "short" }),
      count,
      isToday: iso === today,
    };
  });

  // ── Ranking de barberos (mes actual) ──
  const barberStats = (barbers ?? []).map(b => {
    const appts    = monthAppts?.filter(a => a.barber_id === b.id) ?? [];
    const done     = appts.filter(a => a.status === "completed");
    const revenue  = done.reduce((s, a) => s + (a.services?.price ?? 0), 0);
    return {
      id:       b.id,
      name:     b.display_name || `${b.profiles?.first_name ?? ""} ${b.profiles?.last_name ?? ""}`.trim(),
      avatar:   b.profiles?.avatar_url ?? null,
      isActive: b.is_active,
      total:    appts.length,
      completed: done.length,
      revenue,
    };
  }).sort((a, b) => b.total - a.total);

  const stats = {
    // Hoy
    todayTotal, todayConfirmed, todayPending, revenueToday,
    // Mes
    monthTotal:     monthAppts?.length ?? 0,
    completedMonth: completedMonth.length,
    cancelledMonth,
    revenueMonth,
    completionRate,
    // Equipo
    totalBarbers:  barbers?.length ?? 0,
    activeBarbers: barbers?.filter(b => b.is_active).length ?? 0,
    totalServices: services?.length ?? 0,
    activeServices: services?.filter(s => s.is_active).length ?? 0,
  };

  return (
    <AppShell user={user} profile={profile}>
      <AdminDashboard
        barbershop={barbershop}
        barbers={barbers ?? []}
        barberStats={barberStats}
        services={services ?? []}
        stats={stats}
        todayAppts={todayAppts ?? []}
        weekDays={weekDays}
        ownerId={user.id}
      />
    </AppShell>
  );
}
