import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { classNames } from '../../lib/utils';

const slides = [
  {
    image: '/images/triage-vitals.jpg',
    step: '01',
    role: 'At the triage desk',
    title: 'A vital sign becomes a record.',
    body: 'A nurse takes blood pressure at a field clinic. That reading is captured with a timestamp, so the doctor starts with context instead of guesswork.',
  },
  {
    image: '/images/bedside-consult.jpg',
    step: '02',
    role: 'At the bedside',
    title: 'A consultation that keeps its story.',
    body: 'A clinician checks on a patient at the bedside. The observation flows into the encounter, where the doctor reviews, edits and signs the note.',
  },
  {
    image: '/images/maternal-care.jpg',
    fit: 'cover',
    focus: '50% 45%',
    step: '03',
    role: 'In skilled hands',
    title: 'Technology serves the human touch.',
    body: 'Midwives provide skilled, compassionate care. ObulamuLink is built around their judgement — never replacing it, always supporting it.',
  },
];

// The picture is shown on its own for five seconds before the words slide up.
const OBSERVE_MS = 5000;
const SLIDE_MS = 10500;

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [captionVisible, setCaptionVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(!document.hidden);

  // Don't run animations or timers in tabs the user isn't looking at.
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!tabVisible) return undefined;
    setCaptionVisible(false);
    const reveal = setTimeout(() => setCaptionVisible(true), OBSERVE_MS);
    return () => clearTimeout(reveal);
  }, [index, tabVisible]);

  useEffect(() => {
    if (paused || !tabVisible) return undefined;
    const advance = setTimeout(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(advance);
  }, [paused, index, tabVisible]);

  const go = (direction) => setIndex((i) => (i + direction + slides.length) % slides.length);
  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); go(1); }
  };

  const active = slides[index];

  return (
    <section className="relative overflow-hidden" onKeyDown={onKeyDown}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 85% 0%, rgba(8,127,140,0.42), transparent 55%), radial-gradient(circle at 0% 100%, rgba(21,150,106,0.18), transparent 55%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:24px_24px]" />

      <div className="relative mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:gap-12 lg:px-12 lg:py-14">
        {/* LEFT — the words, with the slider captions and controls */}
        <div className="flex flex-col justify-center">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-label-sm font-bold uppercase tracking-[0.2em] text-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F2B544]" />
            Uganda · Outpatient care
          </span>

          <h1 className="mt-6 font-display text-display-sm font-bold sm:text-display-md lg:text-display-lg">
            Care that connects <span className="font-editorial italic text-[#F2B544]">every step</span> of the journey.
          </h1>

          <p className="mt-5 max-w-lg text-body-lg text-white/75">
            A human-centred digital health platform for Uganda's outpatient care — from booking and triage to consultation, dispensing and transparent medicine prices.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#/workspaces"
              className="inline-flex items-center gap-2 rounded-lg bg-[#F2B544] px-5 py-3 text-sm font-bold text-[#172B36] shadow-lg transition hover:brightness-105"
            >
              Choose your workspace <span aria-hidden="true">→</span>
            </a>
            <a
              href="#care-in-action"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20"
            >
              See care in action
            </a>
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            {['Reliable before intelligent', 'Dignity first', 'Consent-led sharing'].map((tag) => (
              <span key={tag} className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-label-sm font-semibold tracking-wide text-white/85">
                {tag}
              </span>
            ))}
          </div>

          {/* Reserved space — the caption starts here and travels to the picture */}
          <div className="mt-8 min-h-[150px]" aria-hidden="true" />

          {/* Slider controls stay with the words */}
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous moment"
              className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/25"
            >
              <ChevronLeft size={17} />
            </button>
            <div className="flex items-center gap-2">
              {slides.map((slide, i) => (
                <button
                  key={slide.step}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show moment ${i + 1}`}
                  aria-current={i === index}
                  className={classNames(
                    'h-1.5 rounded-full transition-all duration-300',
                    i === index ? 'w-8 bg-[#F2B544]' : 'w-1.5 bg-white/30 hover:bg-white/60'
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-white/10 text-white/90 transition hover:bg-white/25"
            >
              {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next moment"
              className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/25"
            >
              <ChevronRight size={17} />
            </button>
            <span className="ml-1 text-label-sm font-bold uppercase tracking-[0.18em] text-white/45">Step {active.step} / 03</span>
          </div>
        </div>

        {/* RIGHT — the whole picture, with no frame, no crop and no overlay */}
        <div id="care-in-action" className="relative flex min-h-[340px] items-center justify-center sm:min-h-[440px] lg:min-h-[560px]">
          {slides.map((slide, i) => (
            <div
              key={slide.step}
              aria-hidden={i !== index}
              className={classNames(
                'absolute inset-0 flex items-center justify-center transition-opacity duration-700 ease-out',
                i === index ? 'opacity-100' : 'opacity-0'
              )}
            >
              <img
                src={slide.image}
                alt={slide.role}
                className={classNames(
                  'transition-transform duration-[9000ms] ease-out',
                  slide.fit === 'cover' ? 'h-full w-full object-cover' : 'max-h-full max-w-full object-contain',
                  i === index && slide.fit === 'cover' ? 'scale-105' : ''
                )}
                style={{ objectPosition: slide.focus || 'center' }}
                draggable="false"
              />
            </div>
          ))}
        </div>

        {/* Caption travels from the words to the picture, arriving translucent */}
        <div
          aria-live="polite"
          role="region"
          aria-roledescription="carousel"
          aria-label="Moments from outpatient care"
          className={classNames(
            'absolute z-20 w-[min(380px,88vw)] rounded-xl px-5 py-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.25)] transition-all duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
            captionVisible
              ? 'left-[5%] bottom-[6%] translate-y-0 opacity-100 border border-white/20 bg-white/[0.10] backdrop-blur-xl lg:left-[53%] lg:bottom-[12%]'
              : 'pointer-events-none left-[5%] bottom-[44%] translate-y-6 opacity-0 border border-white/25 bg-white/[0.16] backdrop-blur-2xl lg:left-[7%] lg:bottom-[12%]'
          )}
        >
          <span className="mb-1.5 block h-px w-8 bg-[#F2B544]/80" />
          <p className="font-editorial text-title-sm italic text-[#F2B544]">{active.role}</p>
          <h2 className="mt-1 font-display text-title-md font-bold text-white">
            {active.title}
          </h2>
          <p className="mt-1.5 text-body-sm text-white/85">{active.body}</p>
        </div>
      </div>
    </section>
  );
}
