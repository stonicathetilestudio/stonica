"use client";

import { useMemo, useState } from "react";

type LeadCaptureFormProps = {
  whatsAppNumber: string;
  contactEmail: string;
};

type RoomType =
  | "Living Room"
  | "Bedroom"
  | "Kitchen"
  | "Bathroom"
  | "Balcony"
  | "Other";

export function LeadCaptureForm({
  whatsAppNumber,
  contactEmail,
}: LeadCaptureFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("Living Room");
  const [note, setNote] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitState, setSubmitState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const trimmedPhone = phone.trim();
  const trimmedEmail = email.trim();
  const trimmedCity = city.trim();

  const isEmailValid = useMemo(() => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail.toLowerCase());
  }, [trimmedEmail]);

  const message = useMemo(() => {
    const lines = [
      "Hi STONICA, I want my free tile plan (visualization + estimate).",
      trimmedName ? `Name: ${trimmedName}` : null,
      trimmedPhone ? `Phone: ${trimmedPhone}` : null,
      trimmedEmail ? `Email: ${trimmedEmail}` : null,
      trimmedCity ? `City: ${trimmedCity}` : null,
      roomType ? `Room type: ${roomType}` : null,
      note.trim() ? `Notes: ${note.trim()}` : null,
    ].filter(Boolean);

    return lines.join("\n");
  }, [note, roomType, trimmedCity, trimmedEmail, trimmedName, trimmedPhone]);

  const whatsAppHref = useMemo(() => {
    const base = `https://wa.me/${whatsAppNumber}`;
    return `${base}?text=${encodeURIComponent(message)}`;
  }, [message, whatsAppNumber]);

  const mailtoHref = useMemo(() => {
    const subject = "Free Tile Plan Request";
    const body = message.replace(/\n/g, "\r\n");
    return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [contactEmail, message]);

  const isValid =
    trimmedName.length >= 2 &&
    trimmedCity.length >= 2 &&
    trimmedPhone.length >= 8 &&
    isEmailValid;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8">
      <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[color:var(--accent)]/10 blur-2xl" />
      <div className="relative">
        <p className="text-xs tracking-[0.2em] text-white/60">GET YOUR TILE PLAN</p>
        <p className="mt-4 font-heading text-2xl leading-snug text-white">
          Get a clear estimate.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-white/75">
          Fill this quick form and we’ll guide you with visualization, quantity, and pricing.
        </p>

        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();

            if (!isValid) return;

            if (honeypot.trim().length > 0) return;

            if (submitState === "submitting") return;

            setSubmitState("submitting");
            setSubmitError(null);

            try {
              const res = await fetch("/api/leads", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  name: trimmedName,
                  mobile: trimmedPhone,
                  email: trimmedEmail,
                  city: trimmedCity,
                  note: note.trim(),
                  roomType,
                  honeypot,
                }),
              });

              if (!res.ok) {
                const data = (await res.json().catch(() => null)) as
                  | { error?: string; message?: string }
                  | null;
                const serverError = data?.error ?? "";
                const serverMessage = data?.message ?? "";

                setSubmitState("error");

                if (serverError === "missing_storage") {
                  setSubmitError(
                    "We couldn’t save your request automatically yet. Please send your details on WhatsApp so we can confirm your tile plan.",
                  );
                } else if (serverMessage) {
                  setSubmitError(serverMessage);
                } else {
                  setSubmitError("Could not submit right now. Please try again.");
                }
              }

              if (res.ok) {
                setSubmitState("success");
              }
              window.open(whatsAppHref, "_blank", "noopener,noreferrer");
            } catch {
              setSubmitState("error");
              setSubmitError(
                "Could not submit right now. Please send your details on WhatsApp so we can confirm your tile plan.",
              );
              window.open(whatsAppHref, "_blank", "noopener,noreferrer");
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="sr-only">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                autoComplete="name"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/50 outline-none focus:border-[color:var(--accent)]/70"
              />
            </label>

            <label className="block">
              <span className="sr-only">Phone</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile number"
                autoComplete="tel"
                inputMode="tel"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/50 outline-none focus:border-[color:var(--accent)]/70"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="sr-only">Email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                autoComplete="email"
                inputMode="email"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/50 outline-none focus:border-[color:var(--accent)]/70"
              />
            </label>

            <label className="block">
              <span className="sr-only">City</span>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                autoComplete="address-level2"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/50 outline-none focus:border-[color:var(--accent)]/70"
              />
            </label>
          </div>

          <label className="sr-only">
            <span>Website</span>
            <input
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </label>

          <label className="block">
            <span className="sr-only">Room type</span>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value as RoomType)}
              className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none focus:border-[color:var(--accent)]/70"
            >
              <option className="text-black" value="Living Room">
                Living Room
              </option>
              <option className="text-black" value="Bedroom">
                Bedroom
              </option>
              <option className="text-black" value="Kitchen">
                Kitchen
              </option>
              <option className="text-black" value="Bathroom">
                Bathroom
              </option>
              <option className="text-black" value="Balcony">
                Balcony
              </option>
              <option className="text-black" value="Other">
                Other
              </option>
            </select>
          </label>

          <label className="block">
            <span className="sr-only">Notes</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Room size, preferred tiles, budget, anything helpful"
              rows={3}
              className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:border-[color:var(--accent)]/70"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="submit"
              disabled={!isValid || submitState === "submitting"}
              className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border border-[color:var(--accent)]/60 bg-transparent px-4 text-xs font-medium tracking-wide text-[color:var(--on-brand)] transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)] disabled:cursor-not-allowed disabled:opacity-60 sm:px-7 sm:text-sm"
            >
              {submitState === "submitting" ? "Submitting…" : "Get Free Tile Plan"}
            </button>

            <a
              href={mailtoHref}
              className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium tracking-wide text-white/90 transition-colors hover:bg-white/10 sm:px-7 sm:text-sm"
            >
              Prefer Email
            </a>
          </div>

          {!isValid ? (
            <div className="text-xs text-white/60">
              Enter name, mobile, email, and city to continue.
            </div>
          ) : null}

          {submitState === "error" ? (
            <div className="text-xs text-white/70">
              {submitError ?? "Something went wrong."}
            </div>
          ) : null}

          {submitState === "success" ? (
            <div className="text-xs text-white/70">
              Submitted. We’ll follow up soon.
            </div>
          ) : null}

          <div className="text-xs text-white/55">
            By submitting, you agree to be contacted by STONICA about your request.
          </div>
        </form>
      </div>
    </div>
  );
}
