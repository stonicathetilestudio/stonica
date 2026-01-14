import { SectionHeading } from "./SectionHeading";

type Testimonial = {
  quote: string;
  name: string;
  role?: string;
  location?: string;
};

type TestimonialsSectionProps = {
  id?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  testimonials: Testimonial[];
};

export function TestimonialsSection({
  id = "testimonials",
  eyebrow = "Testimonials",
  title = "Trusted by homeowners, builders & partners",
  description = "Real feedback that reflects clarity, confidence, and predictable outcomes.",
  testimonials,
}: TestimonialsSectionProps) {
  return (
    <section
      id={id}
      className="scroll-mt-28 bg-[color:var(--surface-2)] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2">
          {testimonials.map((t) => (
            <div
              key={`${t.name}-${t.quote}`}
              className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6"
            >
              <div className="text-sm leading-relaxed text-[color:var(--muted)]">
                “{t.quote}”
              </div>
              <div className="mt-4 text-sm font-medium text-[color:var(--foreground)]">
                {t.name}
              </div>
              {t.role || t.location ? (
                <div className="mt-1 text-xs text-[color:var(--muted)]">
                  {[t.role, t.location].filter(Boolean).join(" • ")}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
