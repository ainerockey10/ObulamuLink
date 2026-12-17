import React from 'react';
import { Activity, ArrowRight } from 'lucide-react';
import { classNames } from '../../../lib/utils';

export const SITE_NAV = [
  { key: 'about', label: 'What we are building', hash: '#/about' },
  { key: 'why', label: 'Why it matters', hash: '#/why' },
  { key: 'how', label: 'How it works', hash: '#/how-it-works' },
  { key: 'people', label: 'Who it serves', hash: '#/people' },
  { key: 'roadmap', label: 'Roadmap', hash: '#/roadmap' },
  { key: 'safety', label: 'Safety & privacy', hash: '#/safety' },
];

export function SiteHeader({ active }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-deep/85">
      <div className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <a href="#/" className="flex items-center gap-3" aria-label="ObulamuLink home">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/15">
              <Activity size={21} strokeWidth={2.4} />
            </span>
            <span>
              <span className="block font-display text-title-md font-bold">Obulamu<span className="text-mint">Link</span></span>
              <span className="block text-label-sm font-medium uppercase tracking-[0.2em] text-white/50">Health · Connection · Dignity</span>
            </span>
          </a>

          <div className="flex items-center gap-3">
            <span className="hidden text-label-md text-white/45 xl:block">Phase 1 · Deterministic core</span>
            <a
              href="#/workspaces"
              className="group inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-label-lg transition hover:bg-white hover:text-brand-deep sm:px-5"
            >
              Choose your workspace
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>

        <nav className="thin-scroll mt-3 flex gap-1.5 overflow-x-auto pb-0.5" aria-label="Site pages">
          <a
            href="#/"
            className={classNames(
              'shrink-0 rounded-full px-3 py-1.5 text-label-md transition',
              !active ? 'bg-white/15 text-white' : 'text-white/55 hover:bg-white/10 hover:text-white'
            )}
          >
            Home
          </a>
          {SITE_NAV.map((item) => (
            <a
              key={item.key}
              href={item.hash}
              className={classNames(
                'shrink-0 rounded-full px-3 py-1.5 text-label-md transition',
                active === item.key ? 'bg-white/15 text-white' : 'text-white/55 hover:bg-white/10 hover:text-white'
              )}
            >
              {item.label}
            </a>
          ))}
          <a href="#/contact" className={classNames(
            'shrink-0 rounded-full px-3 py-1.5 text-label-md transition',
            active === 'contact' ? 'bg-white/15 text-white' : 'text-white/55 hover:bg-white/10 hover:text-white'
          )}>
            Get involved
          </a>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#042a30]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-5 px-5 py-9 sm:px-8 lg:px-12">
        <div>
          <p className="font-display text-title-lg">Ready to step into the platform?</p>
          <p className="mt-1 text-body-sm text-white/60">Pick a role to explore its workspace with sample data.</p>
        </div>
        <a href="#/workspaces" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-brand-deep transition hover:bg-mint">
          Choose your workspace <ArrowRight size={17} />
        </a>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-5 text-label-md text-white/45 sm:px-8 lg:px-12">
        <span>ObulamuLink · Health · Connection · Dignity · Phase 1 MVP</span>
        <span>Patient data is never sold, commercialised or monetised.</span>
      </div>
    </footer>
  );
}

export function SiteLayout({ active, eyebrow, title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-brand-deep font-sans text-white">
      <SiteHeader active={active} />
      <main>
        <section className="relative overflow-hidden border-b border-white/10">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: 'radial-gradient(circle at 88% 0%, rgba(8,127,140,0.38), transparent 55%)' }}
          />
          <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:24px_24px]" />
          <div className="relative mx-auto max-w-[1000px] px-5 py-14 sm:px-8 lg:py-20">
            <p className="text-label-sm font-bold uppercase tracking-[0.24em] text-[#F2B544]">{eyebrow}</p>
            <h1 className="mt-3 font-display text-display-sm font-bold sm:text-display-md">{title}</h1>
            {subtitle && <p className="mt-4 max-w-2xl text-body-lg text-white/70">{subtitle}</p>}
          </div>
        </section>
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 lg:py-16">{children}</div>
        <SiteFooter />
      </main>
    </div>
  );
}

export function GlassCard({ children, className }) {
  return (
    <div className={classNames('rounded-2xl border border-white/15 bg-white/[0.06] p-5 ', className)}>
      {children}
    </div>
  );
}
