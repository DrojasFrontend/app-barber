"use client";
import Link from "next/link";
import { Star } from "lucide-react";
import PageHeader from "@/components/PageHeader";

export default function BarberosPage({ barbers }) {
  return (
    <div className="p-6 md:p-12">
      <PageHeader tag="10" title="Nuestro equipo" subtitle="Cada barbero gestiona su propia agenda, servicios y reseñas." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {barbers.length === 0 && (
          <div className="col-span-full text-center py-16 text-muted-foreground">
            <p className="text-sm">No hay barberos disponibles por el momento.</p>
          </div>
        )}
        {barbers.map(b => (
          <Link key={b.id} href={`/cliente/barbero/${b.id}`}
            className="group flex gap-4 bg-card border border-border rounded-2xl p-4 hover:border-gold transition shadow-elegant">
            {b.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.photo} alt={b.name} loading="lazy"
                className="h-32 w-32 rounded-xl object-cover shrink-0" />
            ) : (
              <div className="h-32 w-32 rounded-xl bg-gradient-gold flex items-center justify-center font-display text-3xl text-primary-foreground shrink-0">
                {b.name[0]}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="font-display text-xl">{b.name}</div>
                {b.rating > 0 && (
                  <div className="ml-auto flex items-center gap-1 text-xs text-gold">
                    <Star className="h-3 w-3 fill-current" />{b.rating}
                  </div>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {b.experience > 0 && `${b.experience} años`}
                {b.reviewsCount > 0 && ` · ${b.reviewsCount} reseñas`}
              </div>
              {b.bio && (
                <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{b.bio}</p>
              )}
              {b.specialties?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {b.specialties.map(s => (
                    <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
