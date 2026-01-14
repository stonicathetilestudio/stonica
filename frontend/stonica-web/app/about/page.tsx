import Link from "next/link";

import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { SectionHeading } from "../components/SectionHeading";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
      <SiteHeader variant="page" />

      <main>
        <section className="bg-[color:var(--brand)] py-16 text-[color:var(--on-brand)] sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-4 text-xs font-medium tracking-[0.22em] text-[color:var(--accent)]">
                ABOUT STONICA
              </p>
              <h1 className="font-heading text-4xl leading-tight tracking-tight sm:text-5xl">
                Clarity-first tile planning for real homes.
              </h1>
              <p className="mt-6 text-base leading-relaxed text-white/80 sm:text-lg">
                We help homeowners, builders, and interior designers visualize
                tiles in their actual space, estimate quantity and cost early,
                and choose materials with confidence.
              </p>
              <div className="mt-10">
                <Link
                  href="/#home"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-7 py-3 text-sm font-medium tracking-wide text-white/90 transition-colors hover:bg-white/10"
                >
                  Explore the STONICA experience
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="What we do"
              title="We turn tile selection into a predictable decision"
              description="Design, estimate, and buy with fewer surprises — by aligning visuals, quantities, and budget early."
            />

            <div className="grid gap-6 lg:grid-cols-3">
              {[
                {
                  title: "Visualization support",
                  body: "See how tiles look on your walls and floors before ordering.",
                },
                {
                  title: "Early quantity & cost clarity",
                  body: "Get a realistic estimate upfront so decisions stay inside budget.",
                },
                {
                  title: "Guided shortlisting",
                  body: "Reduce option overload with calm, expert guidance.",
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

        <section className="bg-[color:var(--surface-2)] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="The problem"
              title="The industry issues we’re solving"
              description="Tile decisions often go wrong for predictable reasons — we build the process to prevent them."
            />

            <div className="grid gap-6 lg:grid-cols-4">
              {[
                {
                  title: "Samples don’t match real rooms",
                  body: "Small samples in a showroom can’t predict the look in your home lighting and scale.",
                },
                {
                  title: "Late-stage budget shocks",
                  body: "Prices and quantities discovered too late force compromises and rework.",
                },
                {
                  title: "Too many options",
                  body: "Without structured shortlisting, decisions become slow and stressful.",
                },
                {
                  title: "Wastage and over-ordering",
                  body: "Inaccurate planning causes extra cost, delays, and leftover materials.",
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
              eyebrow="Differentiation"
              title="Why STONICA is different"
              description="Not just a showroom — a planning studio built around outcomes."
            />

            <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2">
              {[
                {
                  title: "Clarity-first process",
                  body: "We optimize for predictable results, not just variety.",
                },
                {
                  title: "Calm guidance",
                  body: "A structured approach that reduces decision fatigue.",
                },
                {
                  title: "Practical local relevance",
                  body: "Recommendations grounded in real usage and real conditions.",
                },
                {
                  title: "Trustworthy planning",
                  body: "Early estimates so you avoid expensive changes later.",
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

        <section className="bg-[color:var(--surface-2)] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Founders & leadership"
              title="People behind STONICA"
              description="Add names, background, and expertise to build trust."
            />

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  name: "Founder Name",
                  role: "Founder & CEO",
                  body: "Add a short background: industry experience, design/retail expertise, or operational strengths.",
                },
                {
                  name: "Co-Founder Name",
                  role: "Co-Founder",
                  body: "Add a short background: technology, sales, operations, or partnerships.",
                },
                {
                  name: "Leadership Name",
                  role: "Studio Lead",
                  body: "Add a short background: execution, customer success, or design guidance.",
                },
              ].map((person) => (
                <div
                  key={person.name}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                >
                  <div className="font-heading text-lg">{person.name}</div>
                  <div className="mt-1 text-xs tracking-wide text-[color:var(--muted)]">
                    {person.role}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    {person.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Vision"
              title="A long-term mission to remove guesswork from building"
              description="We aim to redefine how material decisions are made — from intuition-driven to clarity-driven."
            />

            <div className="mx-auto max-w-4xl rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-8">
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <div className="font-heading text-xl">Our vision</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    To become the most trusted tile planning studio — where every
                    homeowner can see, estimate, and choose materials confidently
                    before purchase.
                  </p>
                </div>
                <div>
                  <div className="font-heading text-xl">Our mission</div>
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                    Build a simple, reliable process that makes tile decisions
                    predictable: visualization, guided shortlisting, and early
                    cost clarity.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
