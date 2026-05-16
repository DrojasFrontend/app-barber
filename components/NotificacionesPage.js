"use client";
import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCircle2, Info, AlertTriangle, Clock, Loader2, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

const PREFS_DEFAULT = [
  { key: "confirm",   label: "Confirmaciones de reserva",    on: true },
  { key: "remind24",  label: "Recordatorio 24 horas antes",  on: true },
  { key: "remind1",   label: "Recordatorio 1 hora antes",    on: true },
  { key: "promo",     label: "Promociones de la barbería",   on: false },
];

function iconFor(type) {
  if (type === "success") return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (type === "warning") return <AlertTriangle className="h-4 w-4 text-warning" />;
  return <Info className="h-4 w-4 text-gold" />;
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs}h`;
  return `Hace ${Math.floor(hrs / 24)}d`;
}

export default function NotificacionesPage({ notifications: initialNotifications, userId, reviewedAppointmentIds = [] }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [prefs, setPrefs] = useState(PREFS_DEFAULT);
  const [notifications, setNotifications] = useState(initialNotifications);

  // Realtime: escuchar nuevas notificaciones para este usuario
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        () => { router.refresh(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId, supabase, router]);

  useEffect(() => { setNotifications(initialNotifications); }, [initialNotifications]);

  // Auto-marcar todas como leídas al abrir la página
  useEffect(() => {
    if (!userId || initialNotifications.length === 0) return;
    const hasUnread = initialNotifications.some(n => !n.read);
    if (!hasUnread) return;
    // Pequeño delay para que el usuario alcance a ver el highlight
    const t = setTimeout(async () => {
      await supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
      router.refresh();
    }, 1500);
    return () => clearTimeout(t);
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const reviewedSet = new Set(reviewedAppointmentIds);

  const list = notifications.map(n => ({
    id:         n.id,
    type:       n.type ?? "info",
    title:      n.title,
    body:       n.body,
    time:       timeAgo(n.created_at),
    read:       n.read,
    link:       n.data?.link ?? null,
    apptId:     n.data?.appointment_id ?? null,
    alreadyReviewed: n.data?.appointment_id ? reviewedSet.has(n.data.appointment_id) : false,
  }));

  const unread = list.filter(n => !n.read).length;

  async function markAllRead() {
    startTransition(async () => {
      await supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
      router.refresh();
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-3xl">
      <PageHeader
        tag="09 · 18"
        title="Notificaciones y recordatorios"
        subtitle="Reservas, cancelaciones, recordatorios 24h y 1h antes de tu cita."
        actions={
          unread > 0 ? (
            <button onClick={markAllRead} disabled={isPending}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-gold border border-border hover:border-gold px-3 py-2 rounded-lg transition">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
              Marcar todo leído
            </button>
          ) : null
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Bell className="h-4 w-4 text-gold" /> Sin leer
          </div>
          <div className="font-display text-2xl mt-1">{unread}</div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-4 w-4 text-gold" /> Total
          </div>
          <div className="font-display text-2xl mt-1">{list.length}</div>
        </div>
      </div>

      {/* Notification list */}
      <div className="space-y-2 mb-8">
        {list.length === 0 && (
          <div className="border border-dashed border-border rounded-2xl p-12 text-center text-muted-foreground text-sm">
            Sin notificaciones.
          </div>
        )}
        {list.map(n => (
          <div key={n.id}
            className={`flex gap-4 bg-card border rounded-2xl p-4 hover:border-gold/50 transition ${
              !n.read ? "border-gold/30 bg-gold/5" : "border-border"
            }`}>
            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
              {iconFor(n.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="font-medium text-sm">{n.title}</div>
                <div className="text-[10px] text-muted-foreground ml-auto shrink-0">{n.time}</div>
              </div>
              <div className="text-sm text-muted-foreground mt-1">{n.body}</div>
              {n.type === "cita_completada" && n.link && !n.alreadyReviewed && (
                <Link href={n.link}
                  className="inline-flex items-center gap-1.5 mt-2 text-xs font-medium text-gold border border-gold/30 bg-gold/5 hover:bg-gold/10 px-3 py-1.5 rounded-lg transition">
                  <Star className="h-3 w-3 fill-current" />
                  Dejar reseña
                </Link>
              )}
              {n.type === "cita_completada" && n.alreadyReviewed && (
                <span className="inline-flex items-center gap-1.5 mt-2 text-xs text-success">
                  <CheckCircle2 className="h-3 w-3" /> Reseña publicada
                </span>
              )}
              {n.type === "nuevo_barbero" && n.link && (
                <Link href={n.link}
                  className="inline-flex items-center gap-1.5 mt-2 text-xs font-medium text-gold border border-gold/30 bg-gold/5 hover:bg-gold/10 px-3 py-1.5 rounded-lg transition">
                  Ir a Barberos → Agregar al equipo
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Preferences */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="font-display text-lg">Preferencias</div>
          <span className="text-[9px] tracking-mono uppercase text-muted-foreground border border-border px-2 py-0.5 rounded-full">Próximamente</span>
        </div>
        {prefs.map(p => (
          <div key={p.key} className="flex items-center justify-between py-3 border-b border-border last:border-0 opacity-50 pointer-events-none">
            <span className="text-sm">{p.label}</span>
            <button
              className={`w-10 h-6 rounded-full p-0.5 transition-colors ${p.on ? "bg-gradient-gold" : "bg-muted"}`}>
              <div className={`h-5 w-5 rounded-full bg-background shadow transition-transform ${p.on ? "translate-x-4" : ""}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
