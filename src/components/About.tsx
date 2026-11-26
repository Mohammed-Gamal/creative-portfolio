import { BookOpen, Dumbbell, Gamepad2, Languages, MapPin } from 'lucide-react';
import { bio, identity } from '../content/profile';
import { Reveal, Section, SectionHeading } from './ui';

const interests = [
  { icon: BookOpen, label: 'Reading', note: 'Papers, and anything with a map in it' },
  { icon: Dumbbell, label: 'Bodybuilding', note: 'Four days a week, no negotiation' },
  { icon: Gamepad2, label: 'Gaming', note: 'Strategy, mostly. Slowly.' },
];

const languages = [
  { name: 'Arabic', level: 'Native' },
  { name: 'English', level: 'Fluent — IELTS, British Council' },
  { name: 'French', level: 'Basic, improving slowly' },
];

export function About() {
  return (
    <Section id="about">
      <SectionHeading
        id="about-title"
        index="01"
        kicker="about"
        title={
          <>
            A forward pass,
            <br />
            <span className="italic text-muted">through me.</span>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        {/* portrait */}
        <Reveal className="md:col-span-2 md:row-span-2">
          <figure className="card group relative h-full overflow-hidden">
            <div className="relative aspect-[4/5] w-full overflow-hidden md:aspect-auto md:h-full md:min-h-[22rem]">
              <img
                src={identity.portrait}
                alt={identity.portraitAlt}
                width={760}
                height={950}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-[center_18%] transition-[filter,transform] duration-700 group-hover:scale-[1.03] group-hover:saturate-100"
                style={{ filter: 'saturate(0.82) contrast(1.04)' }}
              />
              <div
                className="pointer-events-none absolute inset-0 opacity-40 mix-blend-soft-light transition-opacity duration-700 group-hover:opacity-0"
                style={{ background: 'linear-gradient(165deg, var(--c-violet), transparent 48%, var(--c-accent-vivid))' }}
                aria-hidden="true"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/75 to-transparent p-3 font-mono text-[0.6875rem] text-white/85">
                <MapPin size={11} />
                Danube, Vienna — a long way from Ismailia
              </figcaption>
            </div>
          </figure>
        </Reveal>

        {/* bio */}
        <Reveal delay={0.05} className="md:col-span-4">
          <div className="card h-full p-6 sm:p-8">
            <div className="space-y-4 text-[1.0rem] leading-[1.75] text-muted">
              {bio.paragraphs.map((p, i) => (
                <p key={i} className={i === 0 ? 'text-ink' : undefined}>
                  {p}
                </p>
              ))}
            </div>
          </div>
        </Reveal>

        {/* currently */}
        <Reveal delay={0.1} className="md:col-span-2">
          <div className="card h-full p-6">
            <h3 className="mono-label">currently</h3>
            <dl className="mt-4 space-y-3">
              {bio.currently.map((c) => (
                <div key={c.label} className="flex items-baseline gap-3 border-b border-line-soft pb-3 last:border-0 last:pb-0">
                  <dt className="w-20 shrink-0 font-mono text-[0.6875rem] text-dim">{c.label.toLowerCase()}</dt>
                  <dd className="text-sm text-ink">{c.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>

        {/* languages */}
        <Reveal delay={0.14} className="md:col-span-2">
          <div className="card h-full p-6">
            <h3 className="mono-label flex items-center gap-2">
              <Languages size={12} /> languages
            </h3>
            <ul className="mt-4 space-y-3">
              {languages.map((l) => (
                <li key={l.name}>
                  <p className="text-sm text-ink">{l.name}</p>
                  <p className="text-[0.8125rem] text-dim">{l.level}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* off-screen — spans the full width so the grid closes cleanly */}
        <Reveal delay={0.18} className="md:col-span-6">
          <div className="card h-full p-6">
            <h3 className="mono-label">when the laptop closes</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {interests.map(({ icon: Icon, label, note }) => (
                <li key={label} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-line text-accent">
                    <Icon size={14} />
                  </span>
                  <span>
                    <span className="block text-sm text-ink">{label}</span>
                    <span className="block text-[0.8125rem] leading-snug text-dim">{note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
