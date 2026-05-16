"use client";
import { UserX, AlertTriangle } from "lucide-react";
import PageHeader from "@/components/PageHeader";

export default function NoShowPage({ noShows, stats, hasBarbershop }) {
  const list = hasBarbershop ? noShows : [];
  const displayStats = hasBarbershop
    ? stats
    : { thisMonth: 0, rate: "0.0", reincidentes: 0 };

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader
        tag="13"
        title="No-shows"
        subtitle="Registro de clientes que no llegaron. No afecta su calificación pero sí su historial."
      />

      {!hasBarbershop && (
        <div className="mb-6 border border-border rounded-2xl p-12 text-center text-muted-foreground text-sm">
          Tu cuenta aún no está vinculada a una barbería.
        </div>
      )}

      {hasBarbershop && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <Stat label="Este mes"       value={String(displayStats.thisMonth)} />
            <Stat label="Tasa no-show"   value={`${displayStats.rate}%`} />
            <Stat label="Reincidentes"   value={String(displayStats.reincidentes)} warn={displayStats.reincidentes > 0} />
          </div>

          {/* Table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden mb-6">
            <div className="p-5 border-b border-border flex items-center gap-2">
              <UserX className="h-4 w-4 text-warning" />
              <span className="font-display text-lg">Registro reciente</span>
            </div>

            {list.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-sm">
                Sin no-shows registrados. ¡Excelente!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/30">
                    <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3">Cliente</th>
                      <th className="px-3 py-3">Fecha</th>
                      <th className="px-3 py-3">Servicio</th>
                      <th className="px-3 py-3">No-shows</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((n, i) => (
                      <tr key={i} className="border-t border-border hover:bg-muted/40 transition">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            {n.count >= 2 && <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />}
                            {n.client}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                          {n.date} · {n.time}
                        </td>
                        <td className="px-3 py-3">{n.service}</td>
                        <td className="px-3 py-3">
                          <span className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
                            n.count >= 2
                              ? "border-warning/40 text-warning bg-warning/10"
                              : "border-border text-muted-foreground"
                          }`}>
                            {n.count}×
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Policy notice */}
          <div className="bg-warning/10 border border-warning/30 rounded-2xl p-5 flex gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div className="text-sm">
              <strong>Política:</strong> El no-show no cancela automáticamente futuras citas,
              pero verás una advertencia visual al reservar con clientes reincidentes.
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, warn }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`font-display text-2xl mt-1 ${warn ? "text-warning" : "text-gold"}`}>{value}</div>
    </div>
  );
}
