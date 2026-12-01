/** An editorial view header: serif title, one-line subtitle, and an optional primary action on the right. */
export function PageHeader({ eyebrow, title, description, action, strip = false }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode; strip?: boolean }) {
  return (
    <header className={strip ? "page-head page-head--strip" : "page-head"}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
