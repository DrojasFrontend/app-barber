export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 md:mb-8 flex items-start justify-between gap-3 flex-wrap">
      <div>
        <h1 className="font-display text-3xl md:text-5xl tracking-editorial">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1.5 md:mt-2 text-sm max-w-lg">{subtitle}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
