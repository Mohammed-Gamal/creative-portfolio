import type { ReactNode } from 'react';
import { bio, cvs, featured, identity, publications, skills, socials, timeline } from '../../content/profile';
import type { Repo } from '../../lib/github';
import { prettyRepoName } from '../../lib/github';

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

export type LineKind = 'input' | 'out' | 'ok' | 'warn' | 'err' | 'dim';

export type Ctx = {
  /** Append a line. Commands may call this many times, including after awaits. */
  print: (content: ReactNode, kind?: LineKind) => void;
  clear: () => void;
  /** Scrolls the page to a section and returns whether it existed. */
  navigate: (id: string) => boolean;
  open: (url: string) => void;
  toggleTheme: (to?: 'dark' | 'light') => void;
  theme: 'dark' | 'light';
  repos: Repo[];
  history: string[];
  /** Resolves early if the visitor hit Ctrl-C. */
  sleep: (ms: number) => Promise<void>;
  aborted: () => boolean;
  /** Overlay only — `exit` should close it. */
  close?: () => void;
  isOverlay: boolean;
};

export type Command = {
  name: string;
  aliases?: string[];
  args?: string;
  describe: string;
  /** Hidden commands do not appear in `help`, but `man` still documents them. */
  hidden?: boolean;
  run: (ctx: Ctx, args: string[], raw: string) => void | Promise<void>;
};

/* -------------------------------------------------------------------------- */
/*  Small render helpers                                                       */
/* -------------------------------------------------------------------------- */

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer noopener"
    className="text-accent underline decoration-dotted underline-offset-2 hover:decoration-solid"
  >
    {children}
  </a>
);

const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <span className="flex flex-wrap gap-x-2">
    <span className="inline-block w-28 shrink-0 text-dim">{k}</span>
    <span className="min-w-0 flex-1">{v}</span>
  </span>
);

const Rule = () => <span className="block text-dim">{'─'.repeat(42)}</span>;

/** Years, to one decimal. Used by `uptime` and `neofetch`. */
const ageInYears = () => (Date.now() - Date.parse('2002-01-01T00:00:00Z')) / (365.2425 * 864e5);

const cmdHint = (c: string) => <code className="rounded bg-surface-2 px-1 py-0.5 text-accent">{c}</code>;

/* -------------------------------------------------------------------------- */
/*  Commands                                                                   */
/* -------------------------------------------------------------------------- */

const navCommand = (
  name: string,
  section: string,
  describe: string,
  say: (ctx: Ctx) => void,
  aliases?: string[]
): Command => ({
  name,
  aliases,
  describe,
  run: (ctx) => {
    say(ctx);
    const ok = ctx.navigate(section);
    ctx.print(
      ok ? (
        <span className="text-teal">→ scrolled to #{section}. The terminal is still here when you get back.</span>
      ) : (
        <span>That section is not on this page.</span>
      ),
      ok ? 'ok' : 'err'
    );
  },
});

export const COMMANDS: Command[] = [
  /* ------------------------------------------------------------- basics -- */
  {
    name: 'help',
    aliases: ['?', 'commands'],
    describe: 'List what this shell understands',
    run: (ctx) => {
      ctx.print(<span className="text-ink">Commands</span>);
      ctx.print(<Rule />);
      for (const c of COMMANDS.filter((c) => !c.hidden)) {
        ctx.print(
          <span className="flex flex-wrap gap-x-3">
            <span className="inline-block w-24 shrink-0 text-ink">{c.name}</span>
            <span className="min-w-0 flex-1 text-muted">
              {c.describe}
              {c.args ? <span className="text-dim"> · takes {c.args}</span> : null}
            </span>
          </span>
        );
      }
      ctx.print(<span />);
      ctx.print(
        <span className="text-dim">
          Tab completes · ↑ ↓ walk history · Ctrl-L clears · there are {COMMANDS.filter((c) => c.hidden).length} commands
          not on this list
        </span>,
        'dim'
      );
    },
  },
  {
    name: 'whoami',
    describe: 'The short answer',
    run: (ctx) => {
      ctx.print(<span className="text-accent">elfadel</span>);
      ctx.print(
        <span className="text-dim">uid=1002(elfadel) gid=1002(engineers) groups=ml,research,teaching,gym</span>,
        'dim'
      );
      ctx.print(<span />);
      ctx.print(bio.lede);
    },
  },
  navCommand(
    'about',
    'about',
    'Who I am, at more length',
    (ctx) => {
      ctx.print(<span className="text-ink">{identity.name}</span>);
      ctx.print(
        <span className="text-dim">
          {identity.role} · {identity.discipline} · {identity.location}
        </span>,
        'dim'
      );
      ctx.print(<span />);
      ctx.print(bio.paragraphs[0]);
      ctx.print(<span />);
      for (const c of bio.currently) ctx.print(<Row k={c.label.toLowerCase()} v={c.value} />);
      ctx.print(<span />);
    },
    ['bio']
  ),
  navCommand(
    'projects',
    'projects',
    'The work worth showing',
    (ctx) => {
      ctx.print(<span className="text-ink">Featured work</span>);
      ctx.print(<Rule />);
      featured.forEach((f, i) => {
        ctx.print(
          <span>
            <span className="text-accent">[{i + 1}]</span> <span className="text-ink">{f.title}</span>{' '}
            <span className="text-dim">— {f.kind}</span>
          </span>
        );
        ctx.print(<span className="block pl-8 text-muted">{f.summary}</span>);
      });
      ctx.print(<span />);
      ctx.print(
        <span className="text-dim">
          {ctx.repos.length} public repositories in total. {cmdHint('open 2')} opens one on GitHub.
        </span>,
        'dim'
      );
      ctx.print(<span />);
    },
    ['work', 'ls-projects']
  ),
  navCommand(
    'skills',
    'skills',
    'What I actually use',
    (ctx) => {
      const byCluster = new Map<string, string[]>();
      for (const s of skills) byCluster.set(s.cluster, [...(byCluster.get(s.cluster) ?? []), s.name]);
      for (const [cluster, names] of byCluster) ctx.print(<Row k={cluster} v={names.join(', ')} />);
      ctx.print(<span />);
    },
    ['stack']
  ),
  navCommand(
    'research',
    'research',
    'Papers and awards',
    (ctx) => {
      for (const p of publications) {
        ctx.print(<span className="text-ink">{p.title}</span>);
        ctx.print(
          <span className="text-dim">
            {p.venue}, {p.year} · <A href={p.url}>doi:{p.doi}</A>
          </span>
        );
      }
      ctx.print(<span />);
    },
    ['papers', 'publications']
  ),
  navCommand(
    'path',
    'path',
    'Education and teaching, in order',
    (ctx) => {
      for (const t of timeline) ctx.print(<Row k={t.period} v={`${t.title} — ${t.org}`} />);
      ctx.print(<span />);
    },
    ['education', 'experience', 'cv-timeline']
  ),
  navCommand(
    'contact',
    'contact',
    'How to reach me',
    (ctx) => {
      ctx.print(<Row k="email" v={<A href={`mailto:${identity.email}`}>{identity.email}</A>} />);
      for (const s of socials.slice(0, 3)) ctx.print(<Row k={s.label.toLowerCase()} v={<A href={s.url}>{s.handle}</A>} />);
      ctx.print(<span />);
      ctx.print(<span className="text-teal">{identity.availability}</span>, 'ok');
    },
    ['email', 'hire', 'hireme']
  ),
  {
    name: 'github',
    args: '[repo]',
    describe: 'Open my GitHub profile, or one repository',
    run: (ctx, args) => {
      if (args.length) {
        const q = args.join(' ').toLowerCase();
        const hit = ctx.repos.find((r) => r.name.toLowerCase() === q) ?? ctx.repos.find((r) => r.name.toLowerCase().includes(q));
        if (!hit) {
          ctx.print(<span>No repository matching “{args.join(' ')}”. Try {cmdHint('repos')}.</span>, 'err');
          return;
        }
        ctx.print(<span className="text-teal">Opening {hit.name} →</span>, 'ok');
        ctx.open(hit.html_url);
        return;
      }
      ctx.print(
        <span className="text-teal">
          Opening <A href="https://github.com/Mohammed-Gamal">github.com/Mohammed-Gamal</A> in a new tab →
        </span>,
        'ok'
      );
      ctx.open('https://github.com/Mohammed-Gamal');
    },
  },
  {
    name: 'repos',
    args: '[n]',
    describe: 'Most recently pushed repositories',
    run: (ctx, args) => {
      const n = Math.min(25, Math.max(1, Number(args[0]) || 8));
      const list = ctx.repos.slice(0, n);
      if (!list.length) {
        ctx.print('GitHub data is not loaded yet. Give it a second and try again.', 'warn');
        return;
      }
      for (const r of list) {
        ctx.print(
          <span>
            <span className="text-accent">{r.stargazers_count ? `★${r.stargazers_count}` : '  '}</span>{' '}
            <A href={r.html_url}>{r.name}</A>{' '}
            <span className="text-dim">{r.language ?? '—'}</span>
            {r.description ? <span className="text-muted"> · {r.description}</span> : null}
          </span>
        );
      }
      ctx.print(<span className="text-dim">Showing {list.length} of {ctx.repos.length}.</span>, 'dim');
    },
  },
  {
    name: 'open',
    args: '<n|name>',
    describe: 'Open a featured project (by number) or any repo (by name)',
    run: (ctx, args) => {
      if (!args.length) {
        ctx.print(<span>Usage: {cmdHint('open 2')} or {cmdHint('open TUITE')}</span>, 'err');
        return;
      }
      const n = Number(args[0]);
      if (Number.isInteger(n) && n >= 1 && n <= featured.length) {
        const f = featured[n - 1];
        const url = f.repo ? `https://github.com/Mohammed-Gamal/${f.repo}` : f.demo?.url;
        if (!url) {
          ctx.print('That one has no public link — it is described in the Research section.', 'warn');
          return;
        }
        ctx.print(<span className="text-teal">Opening {f.title} →</span>, 'ok');
        ctx.open(url);
        return;
      }
      const q = args.join(' ').toLowerCase();
      const hit = ctx.repos.find((r) => r.name.toLowerCase().includes(q));
      if (!hit) {
        ctx.print(<span>Nothing matches “{args.join(' ')}”.</span>, 'err');
        return;
      }
      ctx.print(<span className="text-teal">Opening {hit.name} →</span>, 'ok');
      ctx.open(hit.html_url);
    },
  },
  {
    name: 'cv',
    args: '[professional|modern|academic]',
    describe: 'Download a CV',
    aliases: ['resume'],
    run: (ctx, args) => {
      const want = (args[0] ?? '').toLowerCase();
      const hit = cvs.find((c) => c.id === want);
      if (hit) {
        ctx.print(<span className="text-teal">Downloading {hit.label} →</span>, 'ok');
        ctx.open(hit.file);
        return;
      }
      ctx.print('Three versions, depending on why you are here:');
      for (const c of cvs) ctx.print(<Row k={c.id} v={<><A href={c.file}>{c.label}</A> <span className="text-dim">— {c.blurb}</span></>} />);
      ctx.print(<span className="text-dim">e.g. {cmdHint('cv professional')}</span>, 'dim');
    },
  },
  {
    name: 'ls',
    args: '[-a]',
    describe: 'List the things you can cat',
    run: (ctx, args) => {
      const all = args.includes('-a') || args.includes('-la') || args.includes('-al');
      const files = ['about.md', 'skills.json', 'projects/', 'research/', 'contact.vcf', 'cv/'];
      if (all) files.push('.secrets', '.bashrc', '.gitconfig');
      ctx.print(<span className="text-ink">{files.join('   ')}</span>);
      if (!all) ctx.print(<span className="text-dim">(there are hidden files, as always)</span>, 'dim');
    },
  },
  {
    name: 'cat',
    args: '<file>',
    describe: 'Print a file',
    run: (ctx, args) => {
      const f = (args[0] ?? '').replace(/^\.\//, '');
      switch (f) {
        case 'about.md':
          ctx.print(<span className="text-ink"># {identity.name}</span>);
          ctx.print(<span />);
          for (const p of bio.paragraphs) {
            ctx.print(<span className="text-muted">{p}</span>);
            ctx.print(<span />);
          }
          return;
        case 'skills.json':
          ctx.print(<span className="text-dim">{'{'}</span>);
          for (const s of skills) ctx.print(<span className="pl-4 text-muted">"{s.name}": "{s.cluster}",</span>);
          ctx.print(<span className="text-dim">{'}'}</span>);
          return;
        case 'contact.vcf':
          ctx.print(<span className="text-dim">BEGIN:VCARD</span>);
          ctx.print(<Row k="FN" v={identity.name} />);
          ctx.print(<Row k="EMAIL" v={<A href={`mailto:${identity.email}`}>{identity.email}</A>} />);
          ctx.print(<Row k="ADR" v={identity.location} />);
          ctx.print(<Row k="URL" v={<A href="https://github.com/Mohammed-Gamal">github.com/Mohammed-Gamal</A>} />);
          ctx.print(<span className="text-dim">END:VCARD</span>);
          return;
        case '.secrets':
          ctx.print('Permission denied — and honestly, you would be disappointed.', 'warn');
          ctx.print(<span className="text-dim">It is a grocery list and a half-finished thesis outline.</span>, 'dim');
          return;
        case '.bashrc':
          ctx.print(<span className="text-dim">alias please='sudo'</span>);
          ctx.print(<span className="text-dim">alias gs='git status'</span>);
          ctx.print(<span className="text-dim">alias py='python3'</span>);
          ctx.print(<span className="text-dim">alias gym='echo "go. now."'</span>);
          return;
        case '.gitconfig':
          ctx.print(<span className="text-dim">[user] name = Mohamed Gamal</span>);
          ctx.print(<span className="text-dim">[commit] gpgsign = true</span>);
          ctx.print(<span className="text-dim">[core] editor = tuite   # see the projects section</span>);
          return;
        case 'projects/':
        case 'projects':
          ctx.print(<span>It is a directory. Try {cmdHint('projects')}.</span>, 'warn');
          return;
        case 'research/':
        case 'research':
          ctx.print(<span>It is a directory. Try {cmdHint('research')}.</span>, 'warn');
          return;
        case 'cv/':
        case 'cv':
          ctx.print(<span>It is a directory. Try {cmdHint('cv')}.</span>, 'warn');
          return;
        default:
          ctx.print(<span>cat: {f || '?'}: No such file or directory</span>, 'err');
      }
    },
  },
  {
    name: 'theme',
    args: '[dark|light]',
    describe: 'Switch the colour scheme',
    run: (ctx, args) => {
      const want = args[0] === 'dark' || args[0] === 'light' ? args[0] : undefined;
      ctx.toggleTheme(want);
      ctx.print(<span className="text-teal">Theme → {want ?? (ctx.theme === 'dark' ? 'light' : 'dark')}</span>, 'ok');
    },
  },
  {
    name: 'clear',
    aliases: ['cls'],
    describe: 'Clear the screen',
    run: (ctx) => ctx.clear(),
  },
  {
    name: 'history',
    describe: 'What you have typed so far',
    run: (ctx) => {
      if (!ctx.history.length) {
        ctx.print(<span className="text-dim">Nothing yet.</span>, 'dim');
        return;
      }
      ctx.history.forEach((h, i) =>
        ctx.print(
          <span>
            <span className="text-dim">{String(i + 1).padStart(3, ' ')}</span> {h}
          </span>
        )
      );
    },
  },
  {
    name: 'man',
    args: '<command>',
    describe: 'Explain one command',
    run: (ctx, args) => {
      const q = (args[0] ?? '').toLowerCase();
      const c = findCommand(q);
      if (!c) {
        ctx.print(<span>No manual entry for “{q || '?'}”.</span>, 'err');
        return;
      }
      ctx.print(<span className="text-ink">{c.name.toUpperCase()}(1)</span>);
      ctx.print(<Row k="name" v={c.name} />);
      if (c.aliases?.length) ctx.print(<Row k="aliases" v={c.aliases.join(', ')} />);
      ctx.print(<Row k="usage" v={`${c.name}${c.args ? ` ${c.args}` : ''}`} />);
      ctx.print(<Row k="purpose" v={c.describe} />);
    },
  },
  {
    name: 'date',
    describe: 'My local time',
    run: (ctx) => {
      const now = new Date().toLocaleString('en-GB', {
        timeZone: identity.timezone,
        dateStyle: 'full',
        timeStyle: 'short',
      });
      ctx.print(
        <span>
          {now} <span className="text-dim">({identity.timezone})</span>
        </span>
      );
    },
  },
  {
    name: 'echo',
    args: '<text>',
    describe: 'Say it back',
    run: (ctx, _args, raw) => ctx.print(raw.replace(/^echo\s*/i, '') || ' '),
  },
  {
    name: 'neofetch',
    describe: 'System information, loosely defined',
    run: (ctx) => {
      const stars = ctx.repos.reduce((n, r) => n + r.stargazers_count, 0);
      const art = [
        '  ▄▄▄▄▄▄   ▄▄   ▄▄ ',
        '  ██▀▀▀▀   ███▄███ ',
        '  ████     ███████ ',
        '  ██▄▄▄▄   ██ ▀ ██ ',
        '  ▀▀▀▀▀▀   ▀▀   ▀▀ ',
      ];
      const info: [string, ReactNode][] = [
        ['user', 'elfadel@portfolio'],
        ['os', 'Windows laptop, Linux habits'],
        ['host', 'University of Debrecen'],
        ['kernel', 'curiosity 6.2.0-generic'],
        ['uptime', `${ageInYears().toFixed(1)} years`],
        ['shell', 'zsh, with too many aliases'],
        ['resolution', '5.0 / 5.0 GPA'],
        ['de', 'PyTorch'],
        ['terminal', 'the one you are typing in'],
        ['cpu', 'caffeine @ 3.2 GHz'],
        ['memory', `${ctx.repos.length} repos · ${stars} stars`],
      ];
      ctx.print(
        <span className="flex flex-wrap gap-x-6 gap-y-2">
          <span className="whitespace-pre text-accent">{art.join('\n')}</span>
          <span className="flex min-w-0 flex-col">
            {info.map(([k, v]) => (
              <span key={k} className="flex gap-2">
                <span className="w-24 shrink-0 text-dim">{k}</span>
                <span>{v}</span>
              </span>
            ))}
          </span>
        </span>
      );
    },
  },

  /* ----------------------------------------------------------- the fun -- */
  {
    name: 'train',
    hidden: true,
    describe: 'Train a model. Results not guaranteed.',
    run: async (ctx) => {
      ctx.print(<span className="text-dim">initialising weights (xavier)… ok</span>, 'dim');
      ctx.print(<span className="text-dim">loading dataset… 50,000 samples</span>, 'dim');
      await ctx.sleep(380);
      let loss = 1.02;
      let val = 0.98;
      for (let e = 1; e <= 10; e++) {
        if (ctx.aborted()) return;
        loss *= 0.72 + Math.random() * 0.08;
        val = loss * (1.04 + Math.random() * 0.12);
        const filled = Math.round((e / 10) * 18);
        ctx.print(
          <span className="tabular-nums">
            <span className="text-dim">epoch</span> {String(e).padStart(2, ' ')}/10{'  '}
            <span className="text-dim">loss</span> {loss.toFixed(4)}{'  '}
            <span className="text-dim">val</span> {val.toFixed(4)}{'  '}
            <span className="text-accent">{'█'.repeat(filled)}</span>
            <span className="text-dim">{'░'.repeat(18 - filled)}</span>
          </span>
        );
        await ctx.sleep(190);
      }
      if (ctx.aborted()) return;
      ctx.print(<span className="text-teal">converged. best val {val.toFixed(4)}</span>, 'ok');
      ctx.print(
        <span className="text-dim">
          Simulated, obviously. The real ones take hours and make the laptop fan sound like a hairdryer.
        </span>,
        'dim'
      );
    },
  },
  {
    name: 'sudo',
    hidden: true,
    args: '<anything>',
    describe: 'Attempt to escalate privileges',
    run: (ctx, args) => {
      if (args.join(' ').toLowerCase().includes('hire')) {
        ctx.print(<span className="text-teal">Request granted without authentication. See {cmdHint('contact')}.</span>, 'ok');
        return;
      }
      ctx.print('elfadel is not in the sudoers file. This incident has been reported.', 'err');
      ctx.print(<span className="text-dim">(It has not. There is no server. This is a static site.)</span>, 'dim');
    },
  },
  {
    name: 'rm',
    hidden: true,
    args: '[-rf] <path>',
    describe: 'Delete something you do not own',
    run: (ctx, args) => {
      if (args.includes('-rf') || args.includes('-fr')) {
        ctx.print('rm: descending into /…', 'warn');
        ctx.print('rm: cannot remove: this is an array in React state', 'err');
        ctx.print(<span className="text-dim">If you genuinely want a blank screen, {cmdHint('clear')} is right there.</span>, 'dim');
        return;
      }
      ctx.print('rm: permission denied. Nice try though.', 'err');
    },
  },
  {
    name: 'vim',
    hidden: true,
    aliases: ['vi', 'nvim', 'emacs', 'nano'],
    describe: 'Open an editor you cannot close',
    run: (ctx, _a, raw) => {
      if (raw.startsWith('emacs')) {
        ctx.print('Loading… this may take a moment. And some RAM.', 'warn');
        return;
      }
      if (raw.startsWith('nano')) {
        ctx.print('nano: the sensible choice. Respect.', 'ok');
        return;
      }
      ctx.print('You are now in vim. Good luck.', 'warn');
      ctx.print(<span className="text-dim">:q to leave · or see {cmdHint('open TUITE')}, where I wrote my own editor instead.</span>, 'dim');
    },
  },
  {
    name: ':q',
    hidden: true,
    aliases: [':q!', ':wq', ':x'],
    describe: 'Escape vim',
    run: (ctx) => ctx.print(<span className="text-teal">You made it out. Most people do not.</span>, 'ok'),
  },
  {
    name: 'exit',
    hidden: true,
    aliases: ['quit', 'logout'],
    describe: 'Leave the shell',
    run: (ctx) => {
      if (ctx.close) {
        ctx.print(<span className="text-dim">Closing…</span>, 'dim');
        window.setTimeout(ctx.close, 260);
        return;
      }
      ctx.print('There is nowhere to exit to. This terminal is part of the page.', 'warn');
      ctx.print(<span className="text-dim">You could scroll, though. Try {cmdHint('contact')}.</span>, 'dim');
    },
  },
  {
    name: 'coffee',
    hidden: true,
    aliases: ['brew'],
    describe: 'Request caffeine',
    run: async (ctx) => {
      ctx.print(<span className="text-dim">brewing…</span>, 'dim');
      await ctx.sleep(600);
      ctx.print(<span className="whitespace-pre text-accent">{'   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----\''}</span>);
      ctx.print('HTTP 418 — I am a teapot. Hardware not found.', 'err');
    },
  },
  {
    name: 'gym',
    hidden: true,
    aliases: ['lift'],
    describe: 'Check on the other hobby',
    run: (ctx) => {
      ctx.print('Current programme: push / pull / legs, four days a week.');
      ctx.print(<span className="text-dim">Current bottleneck: the same one as the thesis — recovery time.</span>, 'dim');
    },
  },
  {
    name: 'fortune',
    hidden: true,
    describe: 'Unsolicited advice',
    run: (ctx) => {
      const lines = [
        'Your model is not overfitting. Your validation split is leaking.',
        'The baseline you did not compute is beating you.',
        'Every dataset is clean until you plot it.',
        'A notebook is not a pipeline, no matter how many cells it has.',
        'The bug is in the data loader. It is always in the data loader.',
        'Write it down now, while you still remember why.',
        'Reproducibility is a love letter to your future self.',
      ];
      ctx.print(<span className="italic text-muted">{lines[Math.floor(Math.random() * lines.length)]}</span>);
    },
  },
  {
    name: '42',
    hidden: true,
    describe: 'The answer',
    run: (ctx) => {
      ctx.print('42.');
      ctx.print(<span className="text-dim">Still looking for the question. {cmdHint('help')} is a start.</span>, 'dim');
    },
  },
  {
    name: 'hello',
    hidden: true,
    aliases: ['hi', 'hey', 'salam', 'szia'],
    describe: 'Say hello',
    run: (ctx, _a, raw) => {
      const greet = raw.startsWith('salam')
        ? 'وعليكم السلام — welcome.'
        : raw.startsWith('szia')
          ? 'Szia! Still working on the rest of the Hungarian.'
          : 'Hello. Good to have you here.';
      ctx.print(<span className="text-teal">{greet}</span>, 'ok');
      ctx.print(<span className="text-dim">{cmdHint('about')} if you want the long version, {cmdHint('contact')} if you want me.</span>, 'dim');
    },
  },
  {
    name: 'cd',
    hidden: true,
    describe: 'Change directory',
    run: (ctx) => ctx.print(<span className="text-dim">There is only one page. You are already home.</span>, 'dim'),
  },
  {
    name: 'pwd',
    hidden: true,
    describe: 'Where am I',
    run: (ctx) => ctx.print('/home/elfadel/portfolio'),
  },
  {
    name: 'uptime',
    hidden: true,
    describe: 'How long this has been running',
    run: (ctx) =>
      ctx.print(
        <span>
          up <span className="text-accent">{ageInYears().toFixed(1)}</span> years, 1 user, load average: thesis, job
          search, deadlifts
        </span>
      ),
  },
  {
    name: 'matrix',
    hidden: true,
    describe: 'Follow the white rabbit',
    run: async (ctx) => {
      const glyphs = 'ｱｲｳｴｵｶｷｸｹｺ0101ﾊﾋﾌﾍﾎ';
      for (let i = 0; i < 7; i++) {
        if (ctx.aborted()) return;
        const row = Array.from({ length: 46 }, () => glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
        ctx.print(<span className="text-teal opacity-80">{row}</span>);
        await ctx.sleep(90);
      }
      ctx.print(<span className="text-dim">…that is enough of that.</span>, 'dim');
    },
  },
  {
    name: 'quran',
    hidden: true,
    describe: 'A project that matters to me',
    run: (ctx) => {
      ctx.print('Quran Voice — radio streams, full recitations from ten reciters, all 114 surahs and daily adhkar.');
      ctx.print(<span className="text-dim">Built because I wanted one that was fast and did not ask for an account.</span>, 'dim');
      ctx.print(<A href="https://github.com/Mohammed-Gamal/Quran-Voice">github.com/Mohammed-Gamal/Quran-Voice</A>);
    },
  },
  {
    name: 'konami',
    hidden: true,
    describe: 'You know the one',
    run: (ctx) => ctx.print(<span className="text-dim">↑ ↑ ↓ ↓ ← → ← → B A — try it on the page, not in here.</span>, 'dim'),
  },
  {
    name: 'make',
    hidden: true,
    args: '<target>',
    describe: 'Build something',
    run: (ctx, args) => {
      if (args.join(' ').includes('sandwich')) {
        ctx.print('What? Make it yourself.', 'err');
        ctx.print(<span className="text-dim">(Try {cmdHint('sudo make me a sandwich')}.)</span>, 'dim');
        return;
      }
      ctx.print(<span>make: *** No rule to make target '{args.join(' ') || '?'}'. Stop.</span>, 'err');
    },
  },
];

/* -------------------------------------------------------------------------- */
/*  Lookup + completion                                                        */
/* -------------------------------------------------------------------------- */

export function findCommand(name: string): Command | undefined {
  const n = name.toLowerCase();
  return COMMANDS.find((c) => c.name === n || c.aliases?.includes(n));
}

export const allNames = () => COMMANDS.flatMap((c) => [c.name, ...(c.aliases ?? [])]);

export function complete(input: string): { value: string; options: string[] } {
  const trimmed = input.trimStart();
  if (trimmed.includes(' ')) {
    // Complete a repo name for the commands that take one.
    const [head, ...rest] = trimmed.split(/\s+/);
    if (['open', 'github', 'cat', 'man'].includes(head.toLowerCase()) && rest.length <= 1) {
      const q = (rest[0] ?? '').toLowerCase();
      const pool =
        head.toLowerCase() === 'man'
          ? allNames()
          : head.toLowerCase() === 'cat'
            ? ['about.md', 'skills.json', 'contact.vcf', '.secrets', '.bashrc', '.gitconfig']
            : [];
      const hits = pool.filter((p) => p.toLowerCase().startsWith(q));
      if (hits.length === 1) return { value: `${head} ${hits[0]} `, options: [] };
      return { value: input, options: hits.slice(0, 12) };
    }
    return { value: input, options: [] };
  }
  const hits = allNames().filter((n) => n.startsWith(trimmed.toLowerCase()));
  if (hits.length === 1) return { value: `${hits[0]} `, options: [] };
  if (hits.length > 1) {
    // Extend to the longest common prefix, like a real shell.
    let prefix = hits[0];
    for (const h of hits) while (!h.startsWith(prefix)) prefix = prefix.slice(0, -1);
    return { value: prefix.length > trimmed.length ? prefix : input, options: hits.slice(0, 14) };
  }
  return { value: input, options: [] };
}

/** Levenshtein-lite: good enough to catch a single typo and suggest a fix. */
export function nearest(name: string): string | undefined {
  const n = name.toLowerCase();
  let best: string | undefined;
  let bestScore = 3;
  for (const candidate of allNames()) {
    const d = distance(n, candidate);
    if (d < bestScore) {
      bestScore = d;
      best = candidate;
    }
  }
  return best;
}

function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
    }
  }
  return prev[b.length];
}

/** The welcome block, printed on first open. */
export function banner(repos: Repo[]): ReactNode[] {
  const recent = repos[0];
  return [
    <span className="text-accent">
      {identity.name.toLowerCase().replace(' ', '-')} — interactive shell <span className="text-dim">v1.0</span>
    </span>,
    <span className="text-dim">
      {identity.role} · {identity.discipline} · {identity.location}
    </span>,
    <span />,
    <span>
      Type {cmdHint('help')} for commands, or jump straight to {cmdHint('projects')}, {cmdHint('skills')} or{' '}
      {cmdHint('contact')} — they scroll the page as well as print.
    </span>,
    recent ? (
      <span className="text-dim">
        Last push: <span className="text-muted">{prettyRepoName(recent.name)}</span>. There are a few hidden commands.
      </span>
    ) : (
      <span className="text-dim">There are a few hidden commands.</span>
    ),
    <span />,
  ];
}
