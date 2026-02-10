"use client";

import Link from "next/link";

import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Benchmarks", href: "#benchmarks" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export function LandingNavbar() {
  return (
    <header className="fixed top-0 z-50 w-full">
      <div className="glass-heavy border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-3.5 lg:px-10">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex h-7 w-7 items-center justify-center">
              <div className="absolute inset-0 rounded-md bg-accent/15 transition group-hover:bg-accent/25" />
              <div className="relative h-2 w-2 rounded-[3px] bg-accent" />
            </div>
            <span className="font-[var(--font-sora)] text-[13px] font-semibold tracking-[-0.02em] text-txt-1">
              ForecastMe
            </span>
          </Link>

          {/* Nav links */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-txt-2 transition hover:bg-white/[0.03] hover:text-txt-1"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Auth */}
          <div className="flex items-center gap-3">
            <SignedOut>
              <SignInButton mode="modal">
                <button className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-txt-2 transition hover:text-txt-1 cursor-pointer">
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="group flex items-center gap-2 rounded-lg bg-accent/10 px-4 py-2 text-[13px] font-semibold text-accent transition hover:bg-accent/15 cursor-pointer">
                  Get Started
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition group-hover:translate-x-0.5">
                    <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </SignUpButton>
            </SignedOut>

            <SignedIn>
              <Link
                href="/workspace"
                className="group flex items-center gap-2 rounded-lg bg-accent/10 px-4 py-2 text-[13px] font-semibold text-accent transition hover:bg-accent/15"
              >
                Open Workspace
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition group-hover:translate-x-0.5">
                  <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-8 h-8",
                  },
                }}
              />
            </SignedIn>
          </div>
        </div>
      </div>
    </header>
  );
}
