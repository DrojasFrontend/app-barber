"use client";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Scissors, Quote } from "lucide-react";


const HERO_ACTIONS = {
  cliente: [
    { href: "/cliente/reservar", label: "Reservar una cita", primary: true },
    { href: "/cliente/barberos", label: "Ver barberos",       primary: false },
  ],
  barbero: [
    { href: "/barbero/citas",    label: "Ver mis citas",      primary: true },
    { href: "/barbero/horarios", label: "Mis horarios",       primary: false },
  ],
  admin: [
    { href: "/admin/dashboard",  label: "Dashboard",          primary: true },
    { href: "/admin/barberos",   label: "Mi equipo",          primary: false },
  ],
};

export default function HomePage({ userType = "cliente" }) {
  const actions = HERO_ACTIONS[userType] ?? HERO_ACTIONS.cliente;
  return (
    <div>
      {/* Hero editorial */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-radial-gold opacity-60 pointer-events-none" />
        <div className="absolute inset-0 bg-noise opacity-40 pointer-events-none" />

        <div className="relative grid md:grid-cols-12 gap-0 min-h-[88vh] border-b border-border">
          {/* Left: editorial copy */}
          <div className="md:col-span-7 flex flex-col justify-between p-8 md:p-16">
            <div className="flex items-center gap-3 text-[10px] tracking-mono uppercase text-muted-foreground">
              <span className="text-gold">●</span> Navaja Barber Co.
              <span className="opacity-40">/</span>
              Est. 2026
            </div>

            <div className="my-12 md:my-0">
              <h1 className="font-display text-[14vw] md:text-[9rem] leading-[0.85] tracking-editorial">
                Navaja<span className="text-gold italic">.</span>
              </h1>
              <p className="font-display italic text-2xl md:text-3xl text-gold-soft mt-4 leading-tight">
                El oficio antiguo, <br />conducido por una agenda nueva.
              </p>
              <p className="text-muted-foreground mt-8 max-w-md text-base leading-relaxed">
                Una aplicación para barberías modernas: reservas en tiempo real,
                horarios por barbero, reseñas verificadas y un panel para el dueño.
              </p>

              <div className="mt-10 flex flex-wrap gap-3">
                {actions.map((a) =>
                  a.primary ? (
                    <Link key={a.href} href={a.href}
                      className="group inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-6 py-3 rounded-md text-sm font-medium shadow-gold hover:shadow-elegant transition">
                      {a.label}
                      <ArrowUpRight className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                    </Link>
                  ) : (
                    <Link key={a.href} href={a.href}
                      className="inline-flex items-center gap-2 border border-border px-6 py-3 rounded-md text-sm hover:border-gold hover:text-gold transition">
                      {a.label}
                    </Link>
                  )
                )}
              </div>
            </div>

            <div className="pt-8 border-t border-border">
              <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
                Reservas en tiempo real · Gestión de horarios · Reseñas verificadas · Panel para el dueño
              </p>
            </div>
          </div>

          {/* Right: hero image */}
          <div className="md:col-span-5 relative min-h-[420px]">
            <Image
              src="/hero-barber.jpg"
              alt="Barbería Navaja"
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-br from-background/40 via-transparent to-background/80" />
            <div className="absolute inset-0 border-l border-border" />
            <div className="absolute bottom-8 left-8 right-8 backdrop-blur-md bg-card/60 border border-border rounded-md p-5">
              <Quote className="h-4 w-4 text-gold mb-2" />
              <p className="font-display italic text-lg leading-snug">
                &ldquo;Una buena barbería se reconoce por dos cosas: el silencio del corte y el orden de su agenda.&rdquo;
              </p>
              <div className="mt-3 text-[10px] tracking-mono uppercase text-muted-foreground">
                — Don Rafael, maestro barbero
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Footer */}
      <footer className="border-t border-border px-6 md:px-16 py-8 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Scissors className="h-3.5 w-3.5 text-gold" />
          <span className="text-[10px] tracking-mono uppercase text-muted-foreground">
            Navaja Barber Co. · Est. 2026
          </span>
        </div>
        <p className="text-[10px] tracking-mono uppercase text-muted-foreground">
          Tu cita, tu tiempo, tu barbero.
        </p>
      </footer>
    </div>
  );
}
