import Image from "next/image";
import { BeforeAfterSlider } from "./components/BeforeAfterSlider";
import { LeadCaptureForm } from "./components/LeadCaptureForm";
import { SectionHeading } from "./components/SectionHeading";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { TestimonialsSection } from "./components/TestimonialsSection";
import { CONTACT_EMAIL, whatsAppHref, WHATSAPP_NUMBER } from "./lib/site";

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path d="M11.2 4.2a1 1 0 0 1 1.4 0l5.2 5.2a1 1 0 0 1 0 1.4l-5.2 5.2a1 1 0 1 1-1.4-1.4l3.5-3.5H3a1 1 0 1 1 0-2h11.7l-3.5-3.5a1 1 0 0 1 0-1.4Z" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[color:var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:text-[color:var(--foreground)] focus:shadow"
      >
        Skip to content
      </a>

      <SiteHeader variant="home" />

      <main id="home">
        <section className="relative overflow-hidden bg-[color:var(--brand)] text-[color:var(--on-brand)]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(199,163,91,0.18),transparent_60%),radial-gradient(circle_at_80%_40%,rgba(255,255,255,0.08),transparent_55%)]" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/10 to-black/35" />
          </div>

          <div className="relative mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
            <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="mb-4 text-xs font-medium tracking-[0.22em] text-[color:var(--accent)]">
                  PREMIUM • CALM • PERMANENT
                </p>
                <h1 className="font-heading text-4xl leading-tight tracking-tight sm:text-5xl">
                  Design, Estimate &amp; Buy Tiles With Confidence — Not Guesswork
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
                  Stop guessing tile looks and costs — see them in your space first,
                  get real quantities and prices before you order.
                </p>

                <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--accent)]/60 bg-transparent px-7 py-3 text-sm font-medium tracking-wide text-[color:var(--on-brand)] transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)]"
                  >
                    Get Your Free Tile Plan
                    <ArrowRightIcon className="h-4 w-4" />
                  </a>
                  <a
                    href="#visit"
                    className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-7 py-3 text-sm font-medium tracking-wide text-white/90 transition-colors hover:bg-white/10"
                  >
                    Visit the Studio
                  </a>
                </div>

                <div className="mt-12 grid max-w-xl grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-white/5 p-6 sm:grid-cols-3">
                  <div>
                    <div className="text-xs tracking-[0.18em] text-white/60">
                      CLARITY
                    </div>
                    <div className="mt-2 text-sm text-white/85">
                      See choices in your room
                    </div>
                  </div>
                  <div>
                    <div className="text-xs tracking-[0.18em] text-white/60">
                      GUIDANCE
                    </div>
                    <div className="mt-2 text-sm text-white/85">
                      Expert, calm advice
                    </div>
                  </div>
                  <div>
                    <div className="text-xs tracking-[0.18em] text-white/60">
                      CONFIDENCE
                    </div>
                    <div className="mt-2 text-sm text-white/85">
                      Exact cost & quantity
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <LeadCaptureForm
                  whatsAppNumber={WHATSAPP_NUMBER}
                  contactEmail={CONTACT_EMAIL}
                />
              </div>
            </div>
          </div>
        </section>

        <TestimonialsSection
          testimonials={[
            {
              quote:
                "I finally knew exactly what I needed — no surprises later.",
              name: "Rahul",
              location: "India",
            },
            {
              quote:
                "The visualization made it easy to shortlist and stick to the budget.",
              name: "Aditi",
              location: "India",
            },
            {
              quote:
                "Clear planning helped us reduce wastage and finish faster.",
              name: "Builder Partner",
              role: "Construction",
            },
            {
              quote:
                "The shortlist and estimate made coordination with family effortless.",
              name: "Interior Design Client",
              role: "Homeowner",
            },
          ]}
        />

        <section
          id="problem"
          className="scroll-mt-28 bg-[color:var(--surface-2)] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Customer reality"
              title="Why Tile Decisions Go Wrong"
              description="What usually causes delays, extra wastage, and budget surprises — and how you avoid them."
            />

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "You only see samples, not the real room",
                  body: "We visualize tiles in your own space so the look is predictable before you buy.",
                },
                {
                  title: "Costs show up late",
                  body: "You get clear quantity + pricing early, so budget decisions happen upfront.",
                },
                {
                  title: "Too many options, no shortlist",
                  body: "Compare multiple choices quickly and narrow down to what actually fits your home.",
                },
                {
                  title: "Wastage and over-ordering",
                  body: "Accurate planning reduces extra material, rework, and last-minute surprise purchases.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="font-heading text-lg">{card.title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
              {[
                {
                  title: "Visualize in your room",
                  body: "See tiles on your walls & floors before you commit.",
                },
                {
                  title: "Estimate before you order",
                  body: "Know exact quantity & cost early — not after purchase.",
                },
                {
                  title: "Avoid expensive mistakes",
                  body: "Reduce overruns, confusion, and back-and-forth.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="font-heading text-lg">{item.title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              title="Designed in Stone. Built on Trust."
              description="Clear plans, real estimates, and a calm process — so you feel confident before you buy."
            />

            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
              {[
                {
                  title: "100+ rooms visualized",
                  body: "Planning support across real Indian homes.",
                },
                {
                  title: "50+ happy homeowners",
                  body: "Clarity first, decisions second.",
                },
                {
                  title: "Trusted tile planning studio",
                  body: "Focused on predictable outcomes — not showroom guesswork.",
                },
              ].map((stat) => (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="font-heading text-lg">{stat.title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    {stat.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mx-auto mt-10 max-w-4xl rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6">
              <div className="text-xs font-medium tracking-[0.22em] text-[color:var(--accent)]">
                BRANDS WE WORK WITH
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {["Kajaria", "Somany", "Morbi Made", "Trusted Dealers"].map(
                  (brand) => (
                    <div
                      key={brand}
                      className="rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] px-4 py-2 text-sm text-[color:var(--muted)]"
                    >
                      {brand}
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="experience" className="scroll-mt-28 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="The STONICA experience"
              title="The STONICA Way"
              description="A simple four-step process designed to remove uncertainty — without overwhelming you."
            />

            <div className="grid gap-6 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Bring Your Room Photo",
                  body: "A photo is enough to begin."
                },
                {
                  step: "02",
                  title: "Visualize Tiles on Your Actual Space",
                  body: "See proportion, texture, and mood."
                },
                {
                  step: "03",
                  title: "Refine Design with Expert Guidance",
                  body: "Shortlist with calm clarity."
                },
                {
                  step: "04",
                  title: "Get Exact Cost & Quantity",
                  body: "Plan confidently before purchase."
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[color:var(--accent)]/8 blur-xl" />
                  <div className="relative">
                    <div className="text-xs font-medium tracking-[0.22em] text-[color:var(--accent)]">
                      {item.step}
                    </div>
                    <div className="mt-3 font-heading text-lg">{item.title}</div>
                    <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="visualize"
          className="scroll-mt-28 bg-[color:var(--surface-2)] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Visualization"
              title="See Before You Decide"
              description="It should feel like clarity — not technology."
            />

            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <BeforeAfterSlider
                  className="mx-auto max-w-xl"
                  beforeLabel="Room photo"
                  afterLabel="Tile visualization"
                  before={
                    <div className="relative aspect-[4/3] w-full">
                      <Image
                        src="/before.jpeg"
                        alt="Example room photo"
                        fill
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-cover"
                      />
                    </div>
                  }
                  after={
                    <div className="relative aspect-[4/3] w-full">
                      <Image
                        src="/after.jpeg"
                        alt="Example tile visualization overlay"
                        fill
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-cover"
                      />
                    </div>
                  }
                />
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-8">
                  <div className="font-heading text-2xl">
                    Real benefits STONICA delivers
                  </div>
                  <ul className="mt-6 space-y-4 text-sm text-[color:var(--muted)]">
                    <li className="flex gap-3">
                      <span className="mt-2 inline-flex h-2 w-2 flex-none rounded-full bg-[color:var(--accent)]" />
                      See tiles on your walls & floors before buying
                    </li>
                    <li className="flex gap-3">
                      <span className="mt-2 inline-flex h-2 w-2 flex-none rounded-full bg-[color:var(--accent)]" />
                      Know exact quantity & cost before ordering
                    </li>
                    <li className="flex gap-3">
                      <span className="mt-2 inline-flex h-2 w-2 flex-none rounded-full bg-[color:var(--accent)]" />
                      Compare multiple options instantly
                    </li>
                    <li className="flex gap-3">
                      <span className="mt-2 inline-flex h-2 w-2 flex-none rounded-full bg-[color:var(--accent)]" />
                      Reduce overruns and surprises
                    </li>
                  </ul>

                  <div className="mt-8">
                    <a
                      href={whatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-[color:var(--link)]"
                    >
                      Start your custom estimate
                      <ArrowRightIcon className="h-4 w-4 text-[color:var(--accent)]" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="tiles" className="scroll-mt-28 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Materials"
              title="Curated Materials for Thoughtful Homes"
              description="Carefully selected from trusted manufacturers, including Morbi."
            />

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                "Wall Tiles",
                "Floor Tiles",
                "Marble & Large Slabs",
                "Adhesives & Finishing",
                "Sanitary Essentials",
              ].map((name) => (
                <div
                  key={name}
                  className="group rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-7 transition-colors hover:border-[color:var(--accent)]/50"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-heading text-xl">{name}</div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--surface-2)] text-[color:var(--accent)] transition-colors group-hover:bg-[color:var(--accent)] group-hover:text-[color:var(--on-accent)]">
                      <ArrowRightIcon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[color:var(--muted)]">
                    Selected for durability, finish quality, and how it feels in
                    real homes.
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[color:var(--surface-2)] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Local relevance"
              title="Made for Indian Homes Everywhere"
              description="Premium choices should still be practical — for climate, budgets, and long-term durability."
            />

            <div className="grid gap-6 lg:grid-cols-4">
              {[
                {
                  title: "Local climate consideration",
                  body: "We help you choose finishes that age well in real conditions.",
                },
                {
                  title: "Installation practices",
                  body: "Details like adhesive, leveling, and joints matter as much as the tile.",
                },
                {
                  title: "Budget-sensitive planning",
                  body: "Premium doesn’t mean waste. We plan quantities and cost clearly.",
                },
                {
                  title: "Long-term durability",
                  body: "Choices are guided by daily wear — not only showroom shine.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="font-heading text-lg">{item.title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6 text-center text-sm text-[color:var(--muted)]">
              Serving homeowners, builders & interior designers.
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Quietly future-ready"
              title="A Studio That Thinks Ahead"
              description="Small details that make planning easier — now, and for future renovations."
            />

            <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-3">
              {[
                {
                  title: "Saved design versions",
                  body: "Compare options without losing earlier ideas.",
                },
                {
                  title: "WhatsApp-ready proposals",
                  body: "Share shortlists with family, builders, or designers.",
                },
                {
                  title: "Project history",
                  body: "A reference for future repairs or upgrades.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="font-heading text-lg">{item.title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="visit"
          className="scroll-mt-28 bg-[color:var(--brand)] py-20 text-[color:var(--on-brand)] sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-heading text-3xl leading-tight tracking-tight sm:text-4xl">
                Don’t Guess Your Tiles.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/80 sm:text-lg">
                Experience clarity before commitment.
              </p>

              <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--accent)]/70 bg-[color:var(--accent)] px-7 py-3 text-sm font-medium tracking-wide text-[color:var(--on-accent)] transition-colors hover:bg-transparent hover:text-[color:var(--on-brand)]"
                >
                  Get Your Free Tile Plan
                  <ArrowRightIcon className="h-4 w-4" />
                </a>
                <a
                  href="#footer"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-7 py-3 text-sm font-medium tracking-wide text-white/90 transition-colors hover:bg-white/10"
                >
                  Visit STONICA Studio
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
