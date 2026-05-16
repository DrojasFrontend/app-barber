"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Search, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

const STATUS_LABEL = { completed: "Completada", no_show: "No-show", cancelled: "Cancelada" };
const STATUS_COLOR = {
  completed: "border-success/40 text-success",
  no_show:   "border-warning/40 text-warning",
  cancelled: "border-destructive/40 text-destructive",
};

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return new Date(Number(y), Number(m) - 1, Number(d))
    .toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

export default function HistorialPage({ nextAppointment, history, barberId }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");

  if (!barberId) {
    return (
      <div className="p-6 md:p-12 max-w-4xl">
        <PageHeader tag="04" title="Completar y ver historial" subtitle="Marca como completada y consulta el historial de citas." />
        <div className="border border-dashed border-border rounded-2xl p-12 text-center text-muted-foreground text-sm">
          Tu cuenta aún no está vinculada a una barbería.
        </div>
      </div>
    );
  }

  const displayHistory = history.map(h => ({
    date:     formatDate(h.scheduled_date),
    service:  h.services?.name ?? "—",
    duration: `${h.services?.duration_minutes ?? "?"} min`,
    price:    h.services?.price ?? 0,
    status:   h.status,
  }));

  const filtered = displayHistory.filter(h =>
    h.service.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total:   displayHistory.length,
    gastado: displayHistory.filter(h => h.status === "completed").reduce((s, h) => s + h.price, 0),
    noshow:  displayHistory.filter(h => h.status === "no_show").length,
  };

  const clientName = `${nextAppointment?.profiles?.first_name ?? ""} ${nextAppointment?.profiles?.last_name ?? ""}`.trim();
  const clientInitials = clientName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  async function handleComplete() {
    if (!nextAppointment) return;
    startTransition(async () => {
      await supabase.from("appointments").update({ status: "completed" }).eq("id", nextAppointment.id);
      router.refresh();
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader tag="04" title="Completar y ver historial" subtitle="Marca como completada y consulta el historial de citas." />

      {/* Cita actual */}
      {nextAppointment ? (
        <div className="bg-card border border-border rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-gradient-gold flex items-center justify-center font-display text-xl text-primary-foreground">
                {clientInitials || "?"}
              </div>
              <div>
                <div className="font-display text-xl">{clientName || "Cliente"}</div>
                <div className="text-xs text-muted-foreground">
                  Cita actual: {nextAppointment.services?.name} · {nextAppointment.scheduled_time?.slice(0, 5) ?? "—"}
                </div>
              </div>
            </div>
            <button
              onClick={handleComplete}
              disabled={isPending}
              className="bg-gradient-gold text-primary-foreground px-5 py-2.5 rounded-xl font-medium flex items-center gap-2 shadow-gold hover:opacity-90 transition disabled:opacity-60"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Marcar completada
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-dashed border-border rounded-2xl p-8 text-center text-muted-foreground text-sm mb-6">
          No hay citas pendientes próximas.
        </div>
      )}

      {/* Historial */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div className="font-display text-lg">Historial de citas</div>
          <label className="flex items-center gap-2 bg-muted border border-border rounded-lg px-3 py-2 text-sm focus-within:border-gold transition">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              placeholder="Buscar servicio…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-transparent outline-none w-32 text-sm placeholder:text-muted-foreground"
            />
          </label>
        </div>

        {/* Mini stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Mini label="Total citas"    value={String(stats.total)} />
          <Mini label="Total ingresos" value={`$${stats.gastado}`} />
          <Mini label="No-shows"       value={String(stats.noshow)} warn={stats.noshow > 0} />
        </div>

        {/* Tabla */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <th className="py-2 pr-4">Fecha</th>
                <th className="pr-4">Servicio</th>
                <th className="pr-4">Duración</th>
                <th className="pr-4">Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">Sin registros.</td>
                </tr>
              )}
              {filtered.map((h, i) => (
                <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/40 transition">
                  <td className="py-3 pr-4 text-muted-foreground whitespace-nowrap">{h.date}</td>
                  <td className="pr-4">{h.service}</td>
                  <td className="pr-4 text-muted-foreground">{h.duration}</td>
                  <td className="pr-4 text-gold font-medium">${h.price}</td>
                  <td>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${STATUS_COLOR[h.status] ?? "border-border text-muted-foreground"}`}>
                      {STATUS_LABEL[h.status] ?? h.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value, warn }) {
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`font-display text-2xl mt-1 ${warn ? "text-warning" : "text-gold"}`}>{value}</div>
    </div>
  );
}
