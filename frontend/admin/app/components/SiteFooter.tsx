import Image from "next/image";

import { whatsAppHref, WHATSAPP_DISPLAY_NUMBER } from "../lib/site";
import { WhatsAppIcon } from "./Icons";

export function SiteFooter() {
  return (
    <footer className="border-t border-[color:var(--border)] bg-[color:var(--background)]">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <Image
                src="/stonica_logo.JPG"
                alt="STONICA"
                width={44}
                height={44}
                sizes="44px"
                className="h-11 w-11 rounded-full border border-[color:var(--border)] object-cover"
              />
              <div>
                <div className="font-heading text-xl">STONICA</div>
                <div className="text-xs tracking-[0.18em] text-[color:var(--muted)]">
                  THE TILE STUDIO
                </div>
              </div>
            </div>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[color:var(--muted)]">
              Premium tile & interior experience studio for Indian homes everywhere.
              Calm clarity, thoughtful materials, and confident planning.
            </p>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
            <div>
              <div className="text-sm font-medium text-[color:var(--foreground)]">
                Contact
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[color:var(--link)] hover:underline"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[color:var(--accent)]" />
                  WhatsApp
                </a>
                <div className="text-[color:var(--muted)]">
                  Number: {WHATSAPP_DISPLAY_NUMBER}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[color:var(--border)] pt-8 text-xs text-[color:var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <div>© {new Date().getFullYear()} STONICA — The Tile Studio</div>
          <div className="text-[color:var(--muted)]">Premium, calm, trustworthy.</div>
        </div>
      </div>
    </footer>
  );
}
