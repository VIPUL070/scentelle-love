import { siteConfig } from "@/lib/config";

export function PolicyPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <article className="container-page py-14 sm:py-20">
      <header className="max-w-2xl">
        <h1 className="font-display text-display-md">{title}</h1>
        {intro && <p className="mt-4 text-lg leading-relaxed text-candle-muted">{intro}</p>}
        <p className="mt-3 text-sm text-candle-muted">Last updated {siteConfig.policies.lastUpdated}</p>
      </header>
      <div className="mt-12 max-w-2xl space-y-10">{children}</div>
    </article>
  );
}

export function PolicySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-candle-primary/90 [&_a]:underline [&_a]:underline-offset-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
