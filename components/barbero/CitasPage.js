"use client";
import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Clock, CheckCircle2, UserX, X, Check, RotateCcw, Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

// Genera los próximos 7 días con label y fecha ISO
function buildDays() {
  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().split("T")[0];
    const label = i === 0 ? "Hoy" : i === 1 ? "Mañana"
      : d.toLocaleDateString("es", { weekday: "short" });
    return { iso, label };
  });
}

const DAYS = buildDays();

const STATUS_MAP = {
  pending:   { label: "Pendiente",  color: "text-warning border-warning/40 bg-warning/10" },
  confirmed: { label: "Confirmada", color: "text-gold border-gold/40 bg-gold/10" },
  completed: { label: "Completada", color: "text-success border-success/40 bg-success/10" },
  cancelled: { label: "Cancelada",  color: "text-destructive border-destructive/40 bg-destructive/10" },
  no_show:   { label: "No-show",    color: "text-muted-foreground border-border bg-muted" },
};

function isToday(dateStr) {
  return dateStr === new Date().toISOString().split("T")[0];
}

function isTomorrow(dateStr) {
  return dateStr === new Date(Date.now() + 86400000).toISOString().split("T")[0];
}

export default function CitasPage({ appointments: initialAppointments, barberId }) {
  const router = useRouter();
  const supabase = createClient();
  const [day, setDay] = useState(0);
  const [pending, startTransition] = useTransition();
  const [appointments, setAppointments] = useState(initialAppointments);
  const [newAlert, setNewAlert] = useState(false); // flash cuando llega cita nueva

  // Supabase Realtime — escuchar cambios en citas de este barbero
  useEffect(() => {
    if (!barberId) return;

    async function fetchLatest() {
      const { data } = await supabase
        .from("appointments")
        .select("id, client_id, scheduled_date, scheduled_time, end_time, status, profiles!appointments_client_id_fkey(first_name, last_name), services(name, price)")
        .eq("barber_id", barberId)
        .order("scheduled_date")
        .order("scheduled_time");
      if (data) setAppointments(data);
    }

    const channel = supabase
      .channel(`barber-appointments-${barberId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `barber_id=eq.${barberId}` },
        () => {
          fetchLatest();
          setNewAlert(true);
          setTimeout(() => setNewAlert(false), 4000);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [barberId, supabase]);

  const rawList = appointments;

  const list = rawList.filter(a => a.scheduled_date === DAYS[day].iso);

  const todayList = rawList.filter(a => isToday(a.scheduled_date));

  const stats = {
    hoy: todayList.length,
    semana: rawList.length,
    completadas: rawList.filter(a => a.status === "completed").length,
    ingresos: todayList.filter(a => a.status === "completed").reduce((s, a) => s + (a.services?.price ?? 0), 0),
  };

  async function updateStatus(id, status) {
    startTransition(async () => {
      await supabase.from("appointments").update({ status }).eq("id", id);

      // Notificar al cliente según la acción del barbero
      const appt = rawList.find(a => a.id === id);
      if (appt?.client_id) {
        const serviceName = appt.services?.name ?? "tu servicio";
        const fecha = appt.scheduled_date
          ? new Date(appt.scheduled_date + "T12:00:00").toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" })
          : "";
        const hora = appt.scheduled_time?.slice(0, 5) ?? "";

        const MESSAGES = {
          confirmed: {
            title: "Cita confirmada ✓",
            body:  `Tu cita de ${serviceName} el ${fecha} a las ${hora} fue confirmada. ¡Te esperamos!`,
          },
          cancelled: {
            title: "Cita cancelada",
            body:  `Tu cita de ${serviceName} el ${fecha} a las ${hora} fue cancelada por el barbero.`,
          },
          completed: {
            title: "¡Gracias por tu visita! ⭐",
            body:  `Tu cita de ${serviceName} del ${fecha} fue completada. ¿Cómo estuvo? Dejá tu reseña.`,
          },
          no_show: {
            title: "Cita marcada como no-show",
            body:  `Registramos que no asististe a tu cita de ${serviceName} el ${fecha} a las ${hora}.`,
          },
        };

        const msg = MESSAGES[status];
        if (msg) {
          await supabase.from("notifications").insert({
            user_id: appt.client_id,
            type:    status === "confirmed" ? "cita_confirmada" : status === "cancelled" ? "cita_cancelada" : "cita_completada",
            title:   msg.title,
            body:    msg.body,
            data:    status === "completed" ? { link: "/cliente/resena", appointment_id: id } : null,
          });
        }
      }

      router.refresh();
    });
  }

  return (
    <div className="p-6 md:p-12">
      <PageHeader tag="02" title="Mis citas" subtitle="Tus reservas en tiempo real. Marca completada, no-show o cancela." />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <Stat label="Hoy" value={String(stats.hoy)} />
        <Stat label="Esta semana" value={String(stats.semana)} />
        <Stat label="Completadas" value={String(stats.completadas)} />
        <Stat label="Ingresos hoy" value={`$${stats.ingresos}`} highlight />
      </div>

      {/* Banner nueva cita en tiempo real */}
      {newAlert && (
        <div className="mb-4 border border-gold/40 bg-gold/10 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-gold animate-pulse">
          <Bell className="h-4 w-4 shrink-0" />
          ¡Nueva cita recibida! La lista se actualizó automáticamente.
        </div>
      )}

      {/* Day selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {DAYS.map((d, i) => (
          <button key={d.iso} onClick={() => setDay(i)}
            className={`shrink-0 px-4 py-2 rounded-xl border text-sm transition ${
              day === i ? "border-gold bg-gold/10 text-gold" : "border-border text-muted-foreground hover:border-gold/50"
            }`}>
            {d.label}
          </button>
        ))}
      </div>

      {/* Appointment list */}
      <div className="space-y-2">
        {list.length === 0 && (
          <div className="text-muted-foreground text-sm py-12 text-center border border-dashed border-border rounded-2xl">
            Sin citas para este día.
          </div>
        )}
        {list.map(a => {
          const clientName = `${a.profiles?.first_name ?? ""} ${a.profiles?.last_name ?? ""}`.trim();
          const serviceName = a.services?.name ?? "—";
          const price = a.services?.price ?? 0;
          const time = a.scheduled_time?.slice(0, 5) ?? "—";
          const status = a.status;
          const statusInfo = STATUS_MAP[status] ?? STATUS_MAP.pending;

          return (
            <div key={a.id} className="flex items-center gap-4 bg-card border border-border rounded-2xl p-4 hover:border-gold/50 transition">
              <div className="text-center w-16 shrink-0">
                <div className="font-display text-2xl text-gold">{time}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {isToday(a.scheduled_date) ? "Hoy" : "Mañana"}
                </div>
              </div>
              <div className="h-12 w-px bg-border shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{clientName}</div>
                <div className="text-xs text-muted-foreground">{serviceName} · ${price}</div>
              </div>

              {status === "completed" ? (
                <span className={`text-[10px] px-2 py-1 rounded-full border flex items-center gap-1 ${statusInfo.color}`}>
                  <CheckCircle2 className="h-3 w-3" /> Completada
                </span>
              ) : status === "cancelled" ? (
                <span className={`text-[10px] px-2 py-1 rounded-full border flex items-center gap-1 ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              ) : status === "no_show" ? (
                /* No-show: mostrar badge + opción de reactivar */
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[10px] px-2 py-1 rounded-full border flex items-center gap-1 ${statusInfo.color}`}>
                    No-show
                  </span>
                  <IconBtn title="Reactivar como confirmada" onClick={() => updateStatus(a.id, "confirmed")}>
                    <RotateCcw className="h-3.5 w-3.5" />
                  </IconBtn>
                </div>
              ) : status === "pending" ? (
                /* Cita pendiente: el barbero debe aceptar o rechazar */
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] text-warning border border-warning/40 bg-warning/10 px-2 py-1 rounded-full mr-1">
                    Pendiente
                  </span>
                  <IconBtn title="Aceptar cita" success onClick={() => updateStatus(a.id, "confirmed")}>
                    <Check className="h-4 w-4" />
                  </IconBtn>
                  <IconBtn title="Rechazar cita" danger onClick={() => updateStatus(a.id, "cancelled")}>
                    <X className="h-4 w-4" />
                  </IconBtn>
                </div>
              ) : (
                /* Cita confirmada: completar, no-show o cancelar */
                <div className="flex gap-1 shrink-0">
                  <IconBtn title="Completar" onClick={() => updateStatus(a.id, "completed")}>
                    <CheckCircle2 className="h-4 w-4" />
                  </IconBtn>
                  <IconBtn title="No-show" onClick={() => updateStatus(a.id, "no_show")}>
                    <UserX className="h-4 w-4" />
                  </IconBtn>
                  <IconBtn title="Cancelar" danger onClick={() => updateStatus(a.id, "cancelled")}>
                    <X className="h-4 w-4" />
                  </IconBtn>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 bg-card border border-border rounded-2xl p-4 flex items-center gap-3 text-sm text-muted-foreground">
        <Clock className="h-4 w-4 text-gold" />
        Actualización en tiempo real · {new Date().toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div className={`rounded-2xl p-4 border ${highlight ? "bg-gradient-gold border-transparent text-primary-foreground" : "bg-card border-border"}`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="font-display text-2xl mt-1">{value}</div>
    </div>
  );
}

function IconBtn({ children, title, danger, success, onClick }) {
  return (
    <button title={title} onClick={onClick}
      className={`h-9 w-9 rounded-lg flex items-center justify-center border border-border transition ${
        danger   ? "hover:border-destructive hover:text-destructive" :
        success  ? "hover:border-success hover:text-success" :
                   "hover:border-gold hover:text-gold"
      }`}>
      {children}
    </button>
  );
}
