"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { whatsAppHref, WHATSAPP_DISPLAY_NUMBER } from "../lib/site";
import { WhatsAppIcon } from "./Icons";

type SiteHeaderProps = {
  variant?: "home" | "page";
};

export function SiteHeader({ variant = "home" }: SiteHeaderProps) {
  const homeHref = variant === "home" ? "#home" : "/";
  const moreMenuRef = useRef<HTMLDetailsElement | null>(null);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(() => {
    if (!isMoreOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const detailsEl = moreMenuRef.current;
      if (!detailsEl) return;
      if (event.target instanceof Node && detailsEl.contains(event.target)) return;
      setIsMoreOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMoreOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMoreOpen]);

  const navItems =
    variant === "home"
      ? [
          { label: "Home", href: "#home" },
          { label: "About", href: "/about" },
          { label: "Careers", href: "/careers" },
          { label: "Experience", href: "#experience" },
          { label: "Tiles", href: "#tiles" },
          { label: "Visualize", href: "#visualize" },
          { label: "Testimonials", href: "#testimonials" },
          { label: "Visit Studio", href: "#visit" },
        ]
      : [
          { label: "Home", href: "/" },
          { label: "About", href: "/about" },
          { label: "Careers", href: "/careers" },
          { label: "Testimonials", href: "/#testimonials" },
          { label: "Visit Studio", href: "/#visit" },
        ];

  const desktopPrimaryNavItems =
    variant === "home" ? navItems.slice(0, 5) : navItems;
  const desktopOverflowNavItems =
    variant === "home" ? navItems.slice(5) : [];

  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--brand)]/92 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        {variant === "home" ? (
          <a href={homeHref} className="flex items-center gap-3">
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
        ) : (
          <Link href={homeHref} className="flex items-center gap-3">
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
          </Link>
        )}

        <nav aria-label="Primary" className="hidden items-center gap-5 md:flex">
          {desktopPrimaryNavItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-sm text-white/80 transition-colors hover:text-white"
            >
              {item.label}
            </Link>
          ))}

          {desktopOverflowNavItems.length > 0 ? (
            <details
              ref={moreMenuRef}
              open={isMoreOpen}
              onToggle={(event) => {
                const detailsEl = event.currentTarget;
                setIsMoreOpen(detailsEl.open);
              }}
              className="group relative"
            >
              <summary className="cursor-pointer list-none text-sm text-white/80 transition-colors hover:text-white">
                More
              </summary>
              <div className="absolute right-0 mt-3 w-48 rounded-xl border border-white/10 bg-[color:var(--brand)]/95 p-2 shadow-lg backdrop-blur">
                {desktopOverflowNavItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsMoreOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </details>
          ) : null}
        </nav>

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

      <div className="mx-auto max-w-6xl px-5 pb-4 sm:px-8 md:hidden">
        <nav
          aria-label="Primary"
          className="flex gap-5 overflow-x-auto text-sm text-white/80"
        >
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="whitespace-nowrap hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sr-only">WhatsApp: {WHATSAPP_DISPLAY_NUMBER}</div>
      </div>
    </header>
  );
}
