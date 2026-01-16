"use client";

import Image from "next/image";

import { whatsAppHref, WHATSAPP_DISPLAY_NUMBER } from "../lib/site";
import { WhatsAppIcon } from "./Icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--brand)]/92 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="#home" className="flex items-center gap-3">
          <Image
            src="/stonica_logo.JPG"
            alt="STONICA"
            width={44}
            height={44}
            sizes="44px"
            className="h-11 w-11 rounded-full border border-white/10 object-cover"
            priority
          />
          <div className="leading-tight">
            <div className="font-heading text-lg tracking-wide text-[color:var(--on-brand)]">
              STONICA
            </div>
            <div className="text-xs tracking-[0.18em] text-white/70">
              THE TILE STUDIO
            </div>
          </div>
        </a>

        <a
          href={whatsAppHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[color:var(--accent)] transition-colors hover:bg-white/10"
        >
          <WhatsAppIcon className="h-5 w-5" />
        </a>
      </div>

      <div className="sr-only">WhatsApp: {WHATSAPP_DISPLAY_NUMBER}</div>
    </header>
  );
}
