"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Scissors } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

export default function AdminServiciosPage({ barbershop, barbers, services: initialServices }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [services, setServices] = useState(initialServices);
  const [filterBarber, setFilterBarber] = useState("all");

  if (!barbershop) {
    return (
      <div className="p-6 md:p-12 max-w-4xl">
        <PageHeader tag="08" title="Servicios" subtitle="Todos los servicios de tu equipo." />
        <div className="border border-warning/30 bg-warning/5 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-warning">
          <AlertCircle className="h-4 w-4 shrink-0" />
          No tenés una barbería configurada. Ve al Dashboard para crearla primero.
        </div>
      </div>
    );
  }

  const barberMap = Object.fromEntries(barbers.map(b => [b.id, b]));

  const filtered = filterBarber === "all"
    ? services
    : services.filter(s => s.barber_id === filterBarber);

  async function toggleActive(s) {
    startTransition(async () => {
      const { data } = await supabase
        .from("services")
        .update({ is_active: !s.is_active })
        .eq("id", s.id)
        .select()
        .single();
      if (data) {
        setServices(prev => prev.map(x => x.id === s.id ? { ...x, is_active: data.is_active } : x));
      }
    });
  }

  // Stats
  const totalActive = services.filter(s => s.is_active).length;
  const totalRevenue = services
    .filter(s => s.is_active)
    .reduce((sum, s) => sum + Number(s.price ?? 0), 0);

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader
        tag="08"
        title="Servicios"
        subtitle={`${barbershop.name} · visión general de todos los servicios del equipo`}
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <StatCard label="Total servicios" value={services.length} />
        <StatCard label="Activos" value={totalActive} highlight />
        <StatCard label="Precio promedio" value={services.length ? `$${(services.reduce((s, x) => s + Number(x.price ?? 0), 0) / services.length).toFixed(0)}` : "$0"} />
      </div>

      {/* Filtro por barbero */}
      {barbers.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
          <FilterBtn active={filterBarber === "all"} onClick={() => setFilterBarber("all")}>
            Todos
          </FilterBtn>
          {barbers.map(b => (
            <FilterBtn key={b.id} active={filterBarber === b.id} onClick={() => setFilterBarber(b.id)}>
              {b.display_name}
            </FilterBtn>
          ))}
        </div>
      )}

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="border border-dashed border-border rounded-2xl p-16 text-center">
          <Scissors className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">
            {services.length === 0
              ? "Aún no hay servicios. Cada barbero gestiona los suyos desde su panel."
              : "Sin servicios para este barbero."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(s => {
            const barber = barberMap[s.barber_id];
            return (
              <div key={s.id}
                className={`bg-card border rounded-2xl p-4 flex items-center gap-4 transition ${
                  s.is_active ? "border-border hover:border-gold/40" : "border-border opacity-50"
                }`}>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{s.name}</span>
                    {!s.is_active && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full border border-border text-muted-foreground bg-muted">
                        Inactivo
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {barber?.display_name ?? "—"} · {s.duration_minutes} min
                  </div>
                  {s.description && (
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">{s.description}</div>
                  )}
                </div>

                {/* Precio */}
                <div className="text-right shrink-0">
                  <div className="font-display text-xl text-gold">${s.price}</div>
                </div>

                {/* Toggle activo */}
                <button
                  disabled={isPending}
                  onClick={() => toggleActive(s)}
                  aria-label={(s.is_active) ? "Desactivar" : "Activar"}
                  className="flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-40 shrink-0">
                  <div className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${s.is_active ? "bg-gold" : "bg-muted-foreground/30"}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${s.is_active ? "translate-x-4" : "translate-x-0.5"}`} />
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        Los precios y servicios son gestionados por cada barbero desde su panel. Aquí podés activar o desactivar cualquier servicio.
      </p>
    </div>
  );
}

function StatCard({ label, value, highlight }) {
  return (
    <div className={`rounded-2xl p-4 border ${highlight ? "bg-gradient-gold border-transparent text-primary-foreground" : "bg-card border-border"}`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="font-display text-2xl mt-1">{value}</div>
    </div>
  );
}

function FilterBtn({ children, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`shrink-0 px-4 py-2 rounded-xl border text-sm transition ${
        active ? "border-gold bg-gold/10 text-gold" : "border-border text-muted-foreground hover:border-gold/50"
      }`}>
      {children}
    </button>
  );
}
