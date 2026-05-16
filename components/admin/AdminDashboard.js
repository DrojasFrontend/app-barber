"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3, Users, Scissors, TrendingUp, Plus, Edit2,
  CheckCircle, Clock, AlertCircle, ChevronRight, Store,
  Calendar, XCircle, Award,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ServiceModal from "./ServiceModal";
import BarberModal from "./BarberModal";
import SetupModal from "./SetupModal";

const STATUS_LABEL = {
  pending:   { label: "Pendiente",  cls: "bg-warning/10 text-warning" },
  confirmed: { label: "Confirmada", cls: "bg-success/10 text-success" },
  completed: { label: "Completada", cls: "bg-muted text-muted-foreground" },
  cancelled: { label: "Cancelada",  cls: "bg-destructive/10 text-destructive" },
  no_show:   { label: "No show",    cls: "bg-muted text-muted-foreground" },
};

export default function AdminDashboard({
  barbershop, barbers, barberStats, services, stats,
  todayAppts, weekDays, ownerId,
}) {
  const router = useRouter();
  const supabase = createClient();
  const [tab, setTab]               = useState("overview");
  const [serviceModal, setServiceModal] = useState(null);
  const [barberModal, setBarberModal]   = useState(false);
  const [setupModal, setSetupModal]     = useState(!barbershop);

  // Realtime: actualizar dashboard cuando cambia cualquier cita del equipo
  useEffect(() => {
    if (!barbershop?.id) return;
    const channel = supabase
      .channel(`admin-dashboard-${barbershop.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => { router.refresh(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [barbershop?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const TABS = [
    { id: "overview",  label: "Resumen",   icon: BarChart3 },
    { id: "today",     label: "Hoy",       icon: Calendar  },
    { id: "barbers",   label: "Equipo",    icon: Users     },
    { id: "services",  label: "Servicios", icon: Scissors  },
  ];

  const maxWeek = Math.max(...weekDays.map(d => d.count), 1);

  return (
    <div className="px-4 py-6 md:p-10 max-w-6xl overflow-x-hidden">

      {/* Header */}
      <div className="mb-6 md:mb-8 flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="text-[10px] tracking-mono uppercase text-gold mb-1.5 md:mb-2">— Panel de control</div>
          <h1 className="font-display text-3xl md:text-5xl tracking-editorial">
            {barbershop?.name ?? "Tu barbería"}
          </h1>
          {barbershop?.address && (
            <p className="text-sm text-muted-foreground mt-1">{barbershop.address}</p>
          )}
        </div>
        <button
          onClick={() => setSetupModal(true)}
          className={`flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-xs md:text-sm transition shrink-0 ${
            barbershop
              ? "border border-border text-muted-foreground hover:border-gold hover:text-gold"
              : "bg-gradient-gold text-primary-foreground shadow-gold hover:opacity-90"
          }`}>
          {barbershop ? <Edit2 className="h-3.5 w-3.5" /> : <Store className="h-4 w-4" />}
          {barbershop ? "Editar" : "Configurar"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl mb-8 overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all whitespace-nowrap ${
                tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}>
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {t.id === "today" && stats.todayPending > 0 && (
                <span className="h-4 w-4 rounded-full bg-warning text-[10px] text-black font-bold flex items-center justify-center">
                  {stats.todayPending}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── RESUMEN ── */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* KPIs hoy */}
          <Section label="Hoy">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <KpiCard label="Citas hoy"     value={stats.todayTotal}    icon={<Calendar className="h-4 w-4" />} sub={`${stats.todayConfirmed} confirmadas`} />
              <KpiCard label="Pendientes"    value={stats.todayPending}  icon={<Clock className="h-4 w-4" />} highlight={stats.todayPending > 0} />
              <KpiCard label="Barberos activos" value={`${stats.activeBarbers}/${stats.totalBarbers}`} icon={<Users className="h-4 w-4" />} />
              <KpiCard label="Ingresos hoy"  value={`$${stats.revenueToday.toLocaleString()}`} icon={<TrendingUp className="h-4 w-4" />} gold />
            </div>
          </Section>

          {/* KPIs mes */}
          <Section label={`Este mes`}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <KpiCard label="Citas totales"  value={stats.monthTotal}       icon={<Calendar className="h-4 w-4" />} />
              <KpiCard label="Completadas"    value={stats.completedMonth}   icon={<CheckCircle className="h-4 w-4" />} sub={`${stats.completionRate}% tasa` } />
              <KpiCard label="Canceladas"     value={stats.cancelledMonth}   icon={<XCircle className="h-4 w-4" />} highlight={stats.cancelledMonth > 0} />
              <KpiCard label="Ingresos mes"   value={`$${stats.revenueMonth.toLocaleString()}`} icon={<TrendingUp className="h-4 w-4" />} gold />
            </div>
          </Section>

          {/* Gráfico semanal */}
          <Section label="Últimos 7 días — citas">
            <div className="bg-card border border-border rounded-2xl p-4 md:p-6">
              <div className="flex items-end gap-2 md:gap-3 h-28 md:h-32">
                {weekDays.map(d => (
                  <div key={d.iso} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono">{d.count || ""}</span>
                    <div className="w-full rounded-t-md transition-all" style={{
                      height: `${Math.max((d.count / maxWeek) * 88, d.count > 0 ? 8 : 2)}px`,
                      background: d.isToday
                        ? "linear-gradient(to top, #c9a227, #e8c04a)"
                        : d.count > 0 ? "hsl(var(--muted-foreground)/0.3)" : "hsl(var(--muted-foreground)/0.1)",
                    }} />
                    <span className={`text-[10px] uppercase ${d.isToday ? "text-gold font-medium" : "text-muted-foreground"}`}>
                      {d.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Section>

          {/* Top barberos */}
          {barberStats.length > 0 && (
            <Section label="Rendimiento del equipo — mes actual">
              <div className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[380px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-5 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Barbero</th>
                      <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Citas</th>
                      <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Completadas</th>
                      <th className="text-right px-5 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barberStats.map((b, i) => (
                      <tr key={b.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            {i === 0 && <Award className="h-3.5 w-3.5 text-gold shrink-0" />}
                            <div className="h-7 w-7 rounded-full overflow-hidden bg-muted flex items-center justify-center text-xs font-medium text-gold shrink-0">
                              {b.avatar
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={b.avatar} alt="" className="w-full h-full object-cover" />
                                : b.name[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium">{b.name}</div>
                              <div className={`text-[10px] ${b.isActive ? "text-success" : "text-muted-foreground"}`}>
                                {b.isActive ? "● Activo" : "○ Inactivo"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{b.total}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="font-mono">{b.completed}</span>
                          {b.total > 0 && (
                            <span className="text-muted-foreground text-xs ml-1">
                              ({Math.round((b.completed / b.total) * 100)}%)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-display text-gold">${b.revenue.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </Section>
          )}

          {!barbershop && (
            <div className="border border-gold/30 bg-gold/5 rounded-xl p-5 flex items-start gap-4">
              <AlertCircle className="h-5 w-5 text-gold shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-sm mb-1">Configura tu barbería</div>
                <p className="text-sm text-muted-foreground">Agrega nombre, dirección y datos para que los clientes puedan encontrarte.</p>
                <button onClick={() => setSetupModal(true)} className="mt-3 text-sm text-gold hover:underline flex items-center gap-1">
                  Comenzar <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── HOY ── */}
      {tab === "today" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6">
            <KpiCard label="Total"      value={stats.todayTotal}    icon={<Calendar className="h-4 w-4" />} />
            <KpiCard label="Pendientes" value={stats.todayPending}  icon={<Clock className="h-4 w-4" />} highlight={stats.todayPending > 0} />
            <KpiCard label="Ingresos"   value={`$${stats.revenueToday.toLocaleString()}`} icon={<TrendingUp className="h-4 w-4" />} gold colSpan />
          </div>

          {todayAppts.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-8 md:p-12 text-center text-muted-foreground text-sm">
              Sin citas programadas para hoy.
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[500px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Hora</th>
                      <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Cliente</th>
                      <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground hidden sm:table-cell">Barbero</th>
                      <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground hidden sm:table-cell">Servicio</th>
                      <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Precio</th>
                      <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayAppts.map(a => {
                      const st = STATUS_LABEL[a.status] ?? { label: a.status, cls: "bg-muted text-muted-foreground" };
                      const clientName = `${a.profiles?.first_name ?? "—"} ${a.profiles?.last_name?.[0] ?? ""}.`;
                      const barberName = a.barbers?.display_name
                        || `${a.barbers?.profiles?.first_name ?? ""} ${a.barbers?.profiles?.last_name?.[0] ?? ""}.`;
                      return (
                        <tr key={a.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition">
                          <td className="px-4 py-3 font-mono text-gold">{a.scheduled_time?.slice(0,5)}</td>
                          <td className="px-4 py-3 font-medium">{clientName}</td>
                          <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{barberName}</td>
                          <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{a.services?.name ?? "—"}</td>
                          <td className="px-4 py-3 text-right font-mono">${a.services?.price ?? 0}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${st.cls}`}>{st.label}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── EQUIPO ── */}
      {tab === "barbers" && (
        <div>
          <div className="flex items-center justify-between mb-5 md:mb-6">
            <div>
              <h2 className="font-display text-xl md:text-2xl">Equipo</h2>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">{barbers.length} barberos · {stats.activeBarbers} activos</p>
            </div>
            <button onClick={() => setBarberModal(true)}
              className="flex items-center gap-1.5 md:gap-2 bg-gradient-gold text-primary-foreground px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-xs md:text-sm font-medium shadow-gold hover:opacity-90 transition shrink-0">
              <Plus className="h-3.5 md:h-4 w-3.5 md:w-4" /> <span className="hidden xs:inline">Agregar </span>barbero
            </button>
          </div>

          {barbers.length === 0 ? (
            <EmptyState icon={<Users className="h-8 w-8 text-muted-foreground" />}
              title="Sin barberos" desc="Agrega barberos a tu equipo."
              action="Agregar primer barbero" onAction={() => setBarberModal(true)} />
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[400px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Barbero</th>
                      <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Citas</th>
                      <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground hidden sm:table-cell">Completadas</th>
                      <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barberStats.map((b, i) => (
                      <tr key={b.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {i === 0 && b.total > 0 && <Award className="h-3.5 w-3.5 text-gold shrink-0" />}
                            <div className="h-7 w-7 rounded-full overflow-hidden bg-muted flex items-center justify-center text-sm font-medium text-gold shrink-0">
                              {b.avatar
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={b.avatar} alt="" className="w-full h-full object-cover" />
                                : b.name[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium text-sm">{b.name}</div>
                              <div className={`text-[10px] ${b.isActive ? "text-success" : "text-muted-foreground"}`}>
                                {b.isActive ? "● Activo" : "○ Inactivo"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{b.total}</td>
                        <td className="px-4 py-3 text-right font-mono hidden sm:table-cell">
                          {b.completed}
                          {b.total > 0 && <span className="text-muted-foreground text-xs ml-1">({Math.round((b.completed / b.total) * 100)}%)</span>}
                        </td>
                        <td className="px-4 py-3 text-right font-display text-gold">${b.revenue.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SERVICIOS ── */}
      {tab === "services" && (
        <div>
          <div className="flex items-center justify-between mb-5 md:mb-6">
            <div>
              <h2 className="font-display text-xl md:text-2xl">Servicios</h2>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">{stats.activeServices} activos · {stats.totalServices} total</p>
            </div>
            <button onClick={() => setServiceModal("new")}
              className="flex items-center gap-1.5 md:gap-2 bg-gradient-gold text-primary-foreground px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-xs md:text-sm font-medium shadow-gold hover:opacity-90 transition shrink-0">
              <Plus className="h-3.5 md:h-4 w-3.5 md:w-4" /> Nuevo
            </button>
          </div>

          {services.length === 0 ? (
            <EmptyState icon={<Scissors className="h-8 w-8 text-muted-foreground" />}
              title="Sin servicios" desc="Agrega servicios con precio y duración."
              action="Agregar primer servicio" onAction={() => setServiceModal("new")} />
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[320px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Servicio</th>
                    <th className="text-right px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Precio</th>
                    <th className="text-left px-4 py-3 text-[10px] tracking-mono uppercase text-muted-foreground">Estado</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {services.map(s => (
                    <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition">
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3 text-right font-display text-gold">${s.price?.toLocaleString() ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full ${s.is_active ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                          {s.is_active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => setServiceModal(s)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-gold hover:bg-gold/10 transition">
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {setupModal  && <SetupModal barbershop={barbershop} ownerId={ownerId} onClose={() => setSetupModal(false)} />}
      {serviceModal && <ServiceModal service={serviceModal === "new" ? null : serviceModal} barberId={barbers[0]?.id ?? null} onClose={() => setServiceModal(null)} />}
      {barberModal  && <BarberModal barbershopId={barbershop?.id} onClose={() => setBarberModal(false)} />}
    </div>
  );
}

/* ── helpers ── */

function Section({ label, children }) {
  return (
    <div>
      <div className="text-[10px] tracking-mono uppercase text-muted-foreground mb-3">{label}</div>
      {children}
    </div>
  );
}

function KpiCard({ label, value, icon, sub, highlight, gold, colSpan }) {
  return (
    <div className={`border rounded-xl p-3 md:p-4 ${gold ? "border-gold/30 bg-gold/5" : "border-border bg-card/40"} ${colSpan ? "col-span-2 md:col-span-1" : ""}`}>
      <div className={`flex items-center gap-2 text-xs mb-2 md:mb-3 ${gold ? "text-gold" : "text-muted-foreground"}`}>
        {icon}
        <span className="tracking-mono uppercase text-[10px]">{label}</span>
      </div>
      <div className={`font-display text-2xl md:text-3xl leading-none ${gold ? "text-gold" : highlight ? "text-warning" : ""}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-muted-foreground mt-1.5 md:mt-2">{sub}</div>}
    </div>
  );
}

function EmptyState({ icon, title, desc, action, onAction }) {
  return (
    <div className="border border-dashed border-border rounded-xl p-8 md:p-12 text-center">
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="font-medium mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">{desc}</p>
      <button onClick={onAction}
        className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-medium shadow-gold hover:opacity-90 transition">
        <Plus className="h-4 w-4" /> {action}
      </button>
    </div>
  );
}
