import Link from "next/link";

import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { SectionHeading } from "../components/SectionHeading";

type Opening = {
  title: string;
  location: string;
  type: string;
  description: string;
};

const openings: Opening[] = [];

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
      <SiteHeader variant="page" />

      <main>
        <section className="bg-[color:var(--brand)] py-16 text-[color:var(--on-brand)] sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-4 text-xs font-medium tracking-[0.22em] text-[color:var(--accent)]">
                CAREERS
              </p>
              <h1 className="font-heading text-4xl leading-tight tracking-tight sm:text-5xl">
                Build clarity for thousands of homes.
              </h1>
              <p className="mt-6 text-base leading-relaxed text-white/80 sm:text-lg">
                We’re building a studio culture that values calm execution,
                learning fast, and doing the basics exceptionally well.
              </p>
              <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
                <Link
                  href="#openings"
                  className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-7 py-3 text-sm font-medium tracking-wide text-white/90 transition-colors hover:bg-white/10"
                >
                  View openings
                </Link>
                <Link
                  href="/#home"
                  className="inline-flex items-center justify-center rounded-full border border-[color:var(--accent)]/60 bg-transparent px-7 py-3 text-sm font-medium tracking-wide text-[color:var(--on-brand)] transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)]"
                >
                  Learn about STONICA
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Culture"
              title="How we work"
              description="A growth mindset, strong ownership, and a high-trust environment."
            />

            <div className="grid gap-6 lg:grid-cols-3">
              {[
                {
                  title: "Customer-first clarity",
                  body: "We reduce confusion and make decisions feel calm and confident.",
                },
                {
                  title: "High standards on basics",
                  body: "Details matter: communication, follow-ups, timelines, and quality.",
                },
                {
                  title: "Learn fast, improve weekly",
                  body: "We iterate on processes and tools to make outcomes more predictable.",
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
          id="openings"
          className="scroll-mt-28 bg-[color:var(--surface-2)] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Open roles"
              title="Currently no openings"
              description="We’re not hiring right now. If you’d like to be considered in the future, send your profile anyway."
            />

            {openings.length > 0 ? (
              <div className="grid gap-6 lg:grid-cols-2">
                {openings.map((role) => (
                  <div
                    key={role.title}
                    className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="font-heading text-xl">{role.title}</div>
                      <div className="text-xs text-[color:var(--muted)]">
                        {role.location} • {role.type}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                      {role.description}
                    </p>

                    <div className="mt-6">
                      <a
                        href="mailto:stonicathetilestudio@gmail.com?subject=Career%20Application"
                        className="inline-flex items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] px-6 py-2.5 text-sm font-medium text-[color:var(--link)] transition-colors hover:bg-[color:var(--surface)]"
                      >
                        Apply via email
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-3xl rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center">
                <div className="font-heading text-xl">No open roles right now.</div>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                  Send your resume + a short note about what you do best. We’ll keep it on file and reach out when something matches.
                </p>
                <div className="mt-6 flex justify-center">
                  <a
                    href="mailto:stonicathetilestudio@gmail.com?subject=Career%20Application"
                    className="inline-flex items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] px-6 py-2.5 text-sm font-medium text-[color:var(--link)] transition-colors hover:bg-[color:var(--surface)]"
                  >
                    Send via email
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
