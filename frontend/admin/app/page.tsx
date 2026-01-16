import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { ProtectedRoute } from "./components/ProtectedRoute";

export default function Home() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
        <a
          href="#home"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[color:var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[color:var(--foreground)] focus:shadow"
        >
          Skip to content
        </a>

        <SiteHeader />

        <main id="home">
          <section className="relative overflow-hidden bg-[color:var(--brand)] text-[color:var(--on-brand)]">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(199,163,91,0.18),transparent_60%),radial-gradient(circle_at_80%_40%,rgba(255,255,255,0.08),transparent_55%)]" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/10 to-black/35" />
            </div>

            <div className="relative mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
              <p className="mb-4 text-xs font-medium tracking-[0.22em] text-[color:var(--accent)]">
                ADMIN
              </p>
              <h1 className="font-heading text-4xl leading-tight tracking-tight sm:text-5xl">
                STONICA — Admin
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                This admin app uses the same brand theme, fonts, and logo as the main
                website.
              </p>
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </ProtectedRoute>
  );
}
