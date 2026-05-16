"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Star } from "lucide-react";
import PageHeader from "@/components/PageHeader";

export default function BuscarPage({ barbers, services }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState(null);
  const [minRating, setMinRating] = useState(0);

  const results = useMemo(() => barbers.filter(b => {
    if (q && !b.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter && !b.specialties?.some(s => s.toLowerCase().includes(filter.toLowerCase()))) return false;
    if (b.rating < minRating) return false;
    return true;
  }), [q, filter, minRating, barbers]);

  return (
    <div className="p-6 md:p-12">
      <PageHeader tag="12" title="Buscar barberos" subtitle="Filtra por servicio y calificación. Resultados en tiempo real." />

      {/* Filters */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-6 space-y-4">
        <label className="flex items-center gap-3 bg-muted rounded-xl px-4 py-3 focus-within:ring-1 focus-within:ring-gold/40 transition">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Buscar por nombre…"
            className="bg-transparent flex-1 outline-none text-sm placeholder:text-muted-foreground"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <Chip active={filter === null} onClick={() => setFilter(null)}>Todos</Chip>
          {[...new Map(services.map(s => [s.name, s])).values()].map(s => (
            <Chip key={s.name} active={filter === s.name} onClick={() => setFilter(s.name)}>
              {s.name}
            </Chip>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground">Calificación mín.</span>
          {[0, 3, 4, 4.5].map(v => (
            <Chip key={v} active={minRating === v} onClick={() => setMinRating(v)}>
              {v === 0 ? "Cualquiera" : `${v}★`}
            </Chip>
          ))}
        </div>
      </div>

      <div className="text-xs text-muted-foreground mb-4">
        {results.length} resultado{results.length !== 1 ? "s" : ""}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.length === 0 && (
          <div className="col-span-full border border-dashed border-border rounded-2xl p-12 text-center text-muted-foreground text-sm">
            Sin resultados para tu búsqueda.
          </div>
        )}
        {results.map(b => (
          <div key={b.id} className="bg-card border border-border rounded-2xl overflow-hidden hover:border-gold transition group">
            {b.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.photo} alt={b.name} loading="lazy"
                className="aspect-square w-full object-cover group-hover:scale-105 transition duration-500" />
            ) : (
              <div className="aspect-square w-full bg-gradient-gold flex items-center justify-center font-display text-5xl text-primary-foreground">
                {b.name[0]}
              </div>
            )}
            <div className="p-4">
              <div className="flex items-center justify-between mb-1">
                <div className="font-display text-lg">{b.name}</div>
                {b.rating > 0 && (
                  <div className="flex items-center gap-1 text-xs text-gold">
                    <Star className="h-3 w-3 fill-current" />{b.rating}
                  </div>
                )}
              </div>
              {b.specialties?.length > 0 && (
                <div className="text-xs text-muted-foreground mb-3">{b.specialties.join(" · ")}</div>
              )}
              <div className="flex gap-2 mt-2">
                <Link href={`/cliente/barbero/${b.id}`}
                  className="flex-1 text-center text-xs border border-border rounded-lg py-2 hover:border-gold hover:text-gold transition">
                  Ver perfil
                </Link>
                <Link href={`/cliente/reservar?barber=${b.id}`}
                  className="flex-1 text-center text-xs bg-gradient-gold text-primary-foreground rounded-lg py-2 font-medium hover:opacity-90 transition">
                  Reservar
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Chip({ children, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`text-xs px-3 py-1.5 rounded-full border transition ${
        active
          ? "bg-gradient-gold text-primary-foreground border-transparent"
          : "border-border text-muted-foreground hover:text-foreground hover:border-gold/50"
      }`}>
      {children}
    </button>
  );
}
