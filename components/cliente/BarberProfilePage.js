"use client";
import Link from "next/link";
import { Star, Calendar, ArrowLeft } from "lucide-react";

export default function BarberProfilePage({ barber, reviews, services }) {
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : barber.rating ?? "—";

  return (
    <div>
      {/* Hero */}
      <div className="relative h-64 md:h-80 overflow-hidden">
        {barber.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={barber.photo} alt={barber.name}
            className="absolute inset-0 w-full h-full object-cover blur-sm scale-110 opacity-50" />
        ) : (
          <div className="absolute inset-0 bg-gradient-gold opacity-20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        <Link href="/cliente/barberos"
          className="absolute top-6 left-6 flex items-center gap-1 text-xs text-muted-foreground hover:text-gold transition">
          <ArrowLeft className="h-3 w-3" /> Volver al equipo
        </Link>
      </div>

      <div className="p-6 md:p-12 -mt-32 md:-mt-40 relative">

        {/* Barber header */}
        <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6 mb-6 md:mb-10">
          {barber.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={barber.photo} alt={barber.name}
              className="h-28 w-28 md:h-48 md:w-48 rounded-2xl object-cover border-4 border-background shadow-elegant shrink-0" />
          ) : (
            <div className="h-28 w-28 md:h-48 md:w-48 rounded-2xl bg-gradient-gold flex items-center justify-center font-display text-4xl md:text-5xl text-primary-foreground border-4 border-background shadow-elegant shrink-0">
              {barber.name[0]}
            </div>
          )}
          <div className="flex-1">
            <h1 className="font-display text-2xl md:text-4xl">{barber.name}</h1>
            {barber.bio && <p className="text-muted-foreground mt-1 max-w-xl text-sm leading-relaxed">{barber.bio}</p>}
            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
              {avgRating !== "—" && (
                <div className="flex items-center gap-1 text-gold">
                  <Star className="h-4 w-4 fill-current" />
                  {avgRating}
                  <span className="text-muted-foreground">({reviews.length} reseñas)</span>
                </div>
              )}
              {barber.experience > 0 && (
                <div className="text-muted-foreground">{barber.experience} años de experiencia</div>
              )}
              {barber.instagram && (
                <span className="text-muted-foreground flex items-center gap-1">
                  @ {barber.instagram?.replace("@", "")}
                </span>
              )}
            </div>
          </div>
          <Link href={`/cliente/reservar?barber=${barber.id}`}
            className="bg-gradient-gold text-primary-foreground font-medium px-5 py-2.5 md:px-6 md:py-3 rounded-xl shadow-gold inline-flex items-center gap-2 hover:opacity-90 transition shrink-0 self-start md:self-auto">
            <Calendar className="h-4 w-4" /> Reservar
          </Link>
        </div>

        {/* Content grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Services */}
            <Section title="Servicios y precios">
              {services.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin servicios registrados.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {services.filter(s => s.active !== false).map(s => (
                    <div key={s.id} className="flex items-center justify-between bg-muted/50 rounded-xl p-3 border border-border">
                      <div>
                        <div className="font-medium text-sm">{s.name}</div>
                        <div className="text-xs text-muted-foreground">{s.duration} min</div>
                      </div>
                      <div className="font-display text-lg text-gold">${s.price}</div>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {/* Reviews */}
            <Section title={`Reseñas (${reviews.length})`}>
              {reviews.length === 0 ? (
                <div className="text-sm text-muted-foreground">Aún sin reseñas.</div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r, i) => (
                    <div key={r.id ?? i} className="border-b border-border pb-4 last:border-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="font-medium text-sm">{r.client}</div>
                        <div className="flex">
                          {Array.from({ length: 5 }).map((_, j) => (
                            <Star key={j} className={`h-3 w-3 ${j < r.rating ? "text-gold fill-current" : "text-muted-foreground"}`} />
                          ))}
                        </div>
                        <div className="text-[10px] text-muted-foreground ml-auto">{r.date}</div>
                      </div>
                      {r.comment && <p className="text-sm text-muted-foreground mt-1">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </Section>
          </div>

          {/* Reservar */}
          <Section title="¿Listo para reservar?">
            <p className="text-sm text-muted-foreground mb-4">
              Elegí el servicio, día y hora que más te convenga.
            </p>
            <Link href={`/cliente/reservar?barber=${barber.id}`}
              className="w-full flex items-center justify-center gap-2 bg-gradient-gold text-primary-foreground py-3 rounded-xl font-medium shadow-gold hover:opacity-90 transition">
              <Calendar className="h-4 w-4" /> Reservar cita
            </Link>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="font-display text-lg mb-4">{title}</div>
      {children}
    </div>
  );
}
