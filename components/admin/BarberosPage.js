"use client";
import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit2, Power, Loader2, CheckCircle2, X, AlertCircle, Scissors } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";
import BarberModal from "@/components/admin/BarberModal";

export default function AdminBarberosPage({ barbershop, barbers: initialBarbers, pendingBarbers = [] }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  const [barbers, setBarbers] = useState(initialBarbers);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editId, setEditId] = useState(null);     // id del barbero en edición inline
  const [editForm, setEditForm] = useState({});
  const [saved, setSaved] = useState(null);        // id del barbero que acaba de guardarse

  // Sincronizar cuando router.refresh() trae nuevos datos del servidor
  useEffect(() => { setBarbers(initialBarbers); }, [initialBarbers]);

  // Realtime: detectar nuevo perfil registrado (puede ser barbero) → actualizar banner pendientes
  // Sin filtro para evitar problemas con tipos enum en Supabase Realtime
  useEffect(() => {
    const channel = supabase
      .channel("admin-barberos-profiles")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "profiles" },
        (payload) => {
          // Solo refrescar si el perfil insertado es de tipo barbero
          if (payload.new?.user_type === "barbero") router.refresh();
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!barbershop) {
    return (
      <div className="p-6 md:p-12 max-w-4xl">
        <PageHeader tag="10" title="Equipo de barberos" subtitle="Gestiona quién forma parte de tu equipo." />
        <div className="border border-warning/30 bg-warning/5 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-warning">
          <AlertCircle className="h-4 w-4 shrink-0" />
          No tenés una barbería configurada. Ve al Dashboard para crearla primero.
        </div>
      </div>
    );
  }

  function openEdit(b) {
    setEditId(b.id);
    setEditForm({
      display_name:     b.display_name ?? "",
      description:      b.description ?? "",
      experience_years: String(b.experience_years ?? 0),
    });
    setSaved(null);
  }

  function cancelEdit() { setEditId(null); }

  async function handleSaveEdit(id) {
    startTransition(async () => {
      const { data, error } = await supabase
        .from("barbers")
        .update({
          display_name:     editForm.display_name.trim(),
          description:      editForm.description.trim() || null,
          experience_years: parseInt(editForm.experience_years) || 0,
        })
        .eq("id", id)
        .select()
        .single();

      if (!error && data) {
        setBarbers(prev => prev.map(b => b.id === id ? { ...b, ...data } : b));
        setSaved(id);
        setEditId(null);
        router.refresh();
      }
    });
  }

  async function toggleActive(b) {
    startTransition(async () => {
      const { data, error } = await supabase
        .from("barbers")
        .update({ is_active: !b.is_active })
        .eq("id", b.id)
        .select()
        .single();
      if (error) {
        console.error("toggleActive error:", error.message);
        return;
      }
      if (data) {
        setBarbers(prev => prev.map(x => x.id === b.id ? { ...x, is_active: data.is_active } : x));
        router.refresh();
      }
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader
        tag="10"
        title="Equipo de barberos"
        subtitle={`${barbershop.name} · ${barbers.length} barbero${barbers.length !== 1 ? "s" : ""} registrado${barbers.length !== 1 ? "s" : ""}`}
        actions={
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-gradient-gold text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium shadow-gold hover:opacity-90 transition">
            <Plus className="h-4 w-4" /> Agregar barbero
          </button>
        }
      />

      {/* Banner barberos pendientes de agregar */}
      {pendingBarbers.length > 0 && (
        <div className="mb-6 border border-gold/40 bg-gold/5 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gold mb-3">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {pendingBarbers.length === 1
              ? "1 barbero registrado espera ser agregado al equipo"
              : `${pendingBarbers.length} barberos registrados esperan ser agregados al equipo`}
          </div>
          <div className="space-y-2">
            {pendingBarbers.map(p => (
              <div key={p.id} className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-2.5">
                <div>
                  <span className="text-sm font-medium">{p.name}</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    · Registrado {new Date(p.createdAt).toLocaleDateString("es", { day: "numeric", month: "short" })}
                  </span>
                </div>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="text-xs text-gold border border-gold/30 bg-gold/5 hover:bg-gold/10 px-3 py-1.5 rounded-lg transition">
                  Agregar →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <StatCard label="Total" value={barbers.length} />
        <StatCard label="Activos" value={barbers.filter(b => b.is_active).length} highlight />
        <StatCard label="Inactivos" value={barbers.filter(b => !b.is_active).length} />
      </div>

      {/* Lista */}
      {barbers.length === 0 ? (
        <div className="border border-dashed border-border rounded-2xl p-8 md:p-16 text-center">
          <Scissors className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm mb-4">Sin barberos aún. Agregá el primero.</p>
          <button onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium shadow-gold hover:opacity-90 transition">
            <Plus className="h-4 w-4" /> Agregar barbero
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {barbers.map(b => (
            <div key={b.id}
              className={`bg-card border rounded-2xl p-5 transition ${
                b.is_active ? "border-border hover:border-gold/40" : "border-border opacity-60"
              }`}>

              {editId === b.id ? (
                /* Modo edición inline */
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <InlineField label="Nombre público">
                      <input
                        value={editForm.display_name}
                        onChange={e => setEditForm(f => ({ ...f, display_name: e.target.value }))}
                        className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm outline-none focus:border-gold transition"
                      />
                    </InlineField>
                    <InlineField label="Años de experiencia">
                      <input
                        type="number" min="0"
                        value={editForm.experience_years}
                        onChange={e => setEditForm(f => ({ ...f, experience_years: e.target.value }))}
                        className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm outline-none focus:border-gold transition"
                      />
                    </InlineField>
                  </div>
                  <InlineField label="Biografía">
                    <textarea
                      rows={2}
                      value={editForm.description}
                      onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                      className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm outline-none focus:border-gold transition resize-none"
                    />
                  </InlineField>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleSaveEdit(b.id)}
                      disabled={isPending}
                      className="flex items-center gap-1.5 bg-gradient-gold text-primary-foreground px-4 py-2 rounded-xl text-xs font-medium shadow-gold hover:opacity-90 transition disabled:opacity-50">
                      {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Guardar
                    </button>
                    <button onClick={cancelEdit}
                      className="px-4 py-2 rounded-xl text-xs border border-border text-muted-foreground hover:border-gold transition">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                /* Vista normal */
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-gradient-gold flex items-center justify-center text-primary-foreground font-display text-xl shrink-0">
                    {b.profiles?.avatar_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={b.profiles.avatar_url} alt="" className="w-full h-full object-cover" />
                      : (b.display_name?.[0] ?? "B")}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{b.display_name}</span>
                      {saved === b.id && (
                        <span className="text-[10px] text-success flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Guardado
                        </span>
                      )}
                      <span className={`text-[9px] px-2 py-0.5 rounded-full border ${
                        b.is_active
                          ? "text-success border-success/40 bg-success/10"
                          : "text-muted-foreground border-border bg-muted"
                      }`}>
                        {b.is_active ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">
                      {b.description ?? "Sin biografía"} · {b.experience_years ?? 0} años de exp.
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1">
                      {b.services?.length ?? 0} servicio{(b.services?.length ?? 0) !== 1 ? "s" : ""}
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(b)}
                      title="Editar"
                      className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:border-gold hover:text-gold transition">
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => toggleActive(b)}
                      disabled={isPending}
                      title={b.is_active ? "Desactivar" : "Activar"}
                      className={`h-9 w-9 rounded-lg border flex items-center justify-center transition disabled:opacity-40 ${
                        b.is_active
                          ? "border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                          : "border-border text-muted-foreground hover:border-success hover:text-success"
                      }`}>
                      <Power className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal agregar */}
      {showAddModal && (
        <BarberModal
          barbershopId={barbershop.id}
          onClose={() => { setShowAddModal(false); router.refresh(); }}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, highlight }) {
  return (
    <div className={`rounded-2xl p-4 border ${highlight ? "bg-gradient-gold border-transparent text-primary-foreground" : "bg-card border-border"}`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="font-display text-3xl mt-1">{value}</div>
    </div>
  );
}

function InlineField({ label, children }) {
  return (
    <div>
      <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">{label}</label>
      {children}
    </div>
  );
}
