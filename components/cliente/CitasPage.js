"use client";
import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, X, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

const STATUS_MAP = {
  pending:   { label: "Pendiente",  color: "bg-warning/20 text-warning border-warning/40" },
  confirmed: { label: "Confirmada", color: "bg-gold/20 text-gold border-gold/40" },
  completed: { label: "Completada", color: "bg-success/20 text-success border-success/40" },
  cancelled: { label: "Cancelada",  color: "bg-destructive/20 text-destructive border-destructive/40" },
  no_show:   { label: "No-show",    color: "bg-warning/20 text-warning border-warning/40" },
};

const TABS = [
  { id: "proximas", label: "Próximas" },
  { id: "pasadas",  label: "Pasadas"  },
  { id: "todas",    label: "Todas"    },
];

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return new Date(Number(y), Number(m) - 1, Number(d))
    .toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" });
}

export default function ClienteCitasPage({ appointments: initialAppointments, clientId }) {
  const router = useRouter();
  const supabase = createClient();
  const [tab, setTab] = useState("proximas");
  const [cancelId, setCancelId] = useState(null);
  const [isPending, startTransition] = useTransition();
  const [appointments, setAppointments] = useState(initialAppointments);

  // Realtime: cuando el barbero cambia el estado de una cita, el cliente lo ve al instante
  useEffect(() => {
    if (!clientId) return;
    const channel = supabase
      .channel(`client-appointments-${clientId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "appointments", filter: `client_id=eq.${clientId}` },
        () => { router.refresh(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [clientId, supabase, router]);

  useEffect(() => { setAppointments(initialAppointments); }, [initialAppointments]);

  const rawList = appointments.map(a => ({
    id:         a.id,
    service:    a.services?.name ?? "—",
    date:       formatDate(a.scheduled_date),
    time:       a.scheduled_time?.slice(0, 5) ?? "—",
    status:     a.status,
    price:      a.services?.price ?? 0,
    avatarUrl:  a.barbers?.profiles?.avatar_url ?? null,
    barberName: a.barbers?.profiles
      ? `${a.barbers.profiles.first_name ?? ""} ${a.barbers.profiles.last_name ?? ""}`.trim()
      : (a.barbers?.display_name ?? "—"),
  }));

  // Bloquear nueva reserva si ya tiene una cita activa
  const hasActiveAppointment = rawList.some(a =>
    ["pending", "confirmed"].includes(a.status)
  );

  const filtered = rawList.filter(a => {
    if (tab === "proximas") return a.status === "confirmed" || a.status === "pending";
    if (tab === "pasadas")  return a.status !== "confirmed" && a.status !== "pending";
    return true;
  });

  async function handleCancel() {
    if (!cancelId) { setCancelId(null); return; }
    startTransition(async () => {
      await supabase.from("appointments").update({ status: "cancelled" }).eq("id", cancelId);
      setCancelId(null);
      router.refresh();
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader tag="05" title="Mis citas" subtitle="Tu historial completo. Cancela citas futuras sin penalidad." />

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit mb-6">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`text-xs px-4 py-2 rounded-lg transition ${
              tab === t.id ? "bg-gradient-gold text-primary-foreground font-medium" : "text-muted-foreground hover:text-foreground"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="bg-card border border-border rounded-2xl p-12 text-center text-muted-foreground">
            {appointments.length === 0
              ? "Todavía no tenés citas registradas."
              : "No hay citas en esta vista."}
            <Link href="/cliente/reservar" className="block mt-3 text-gold text-sm hover:underline">
              Reservar ahora →
            </Link>
          </div>
        )}
        {filtered.map(a => {
          const statusInfo = STATUS_MAP[a.status] ?? STATUS_MAP.pending;
          return (
            <div key={a.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4 hover:border-gold/40 transition">
              {a.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.avatarUrl} alt="" loading="lazy" className="h-14 w-14 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="h-14 w-14 rounded-xl bg-muted flex items-center justify-center text-lg font-display text-gold shrink-0">
                  {(a.barberName ?? "B")[0].toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-medium">{a.service}</div>
                <div className="text-xs text-muted-foreground">
                  con {a.barberName} · {a.date} · {a.time}
                </div>
              </div>
              <span className={`text-[10px] px-2 py-1 rounded-full border shrink-0 ${statusInfo.color}`}>
                {statusInfo.label}
              </span>
              <div className="font-display text-lg text-gold w-14 text-right shrink-0">${a.price}</div>
              {(a.status === "confirmed" || a.status === "pending") && (
                <button onClick={() => setCancelId(a.id)}
                  className="p-2 text-muted-foreground hover:text-destructive transition shrink-0" title="Cancelar">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8">
        {hasActiveAppointment ? (
          <div className="inline-flex flex-col gap-1">
            <button disabled
              className="inline-flex items-center gap-2 bg-muted text-muted-foreground px-5 py-3 rounded-xl font-medium cursor-not-allowed opacity-60">
              <Calendar className="h-4 w-4" /> Reservar nueva cita
            </button>
            <p className="text-xs text-muted-foreground mt-1">
              Ya tenés una cita activa. Cancelala o esperá a que se resuelva para reservar de nuevo.
            </p>
          </div>
        ) : (
          <Link href="/cliente/reservar"
            className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-3 rounded-xl font-medium shadow-gold hover:opacity-90 transition">
            <Calendar className="h-4 w-4" /> Reservar nueva cita
          </Link>
        )}
      </div>

      {/* Cancel modal */}
      {cancelId && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-elegant">
            <div className="font-display text-xl mb-2">¿Cancelar cita?</div>
            <p className="text-sm text-muted-foreground mb-6">Sin penalidad. Tu barbero recibirá una notificación.</p>
            <div className="flex gap-2">
              <button onClick={() => setCancelId(null)}
                className="flex-1 border border-border py-2.5 rounded-xl text-sm hover:border-gold transition">
                Volver
              </button>
              <button onClick={handleCancel} disabled={isPending}
                className="flex-1 bg-destructive text-destructive-foreground py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 transition">
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Sí, cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
