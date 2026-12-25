import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { links, nav, layers, stats, experience, projects, skills, beyond } from './content.js';
import { stage } from './stage.js';
import { setSound, play } from './sound.js';

const Scene = lazy(() => import('./Scene.jsx'));

function can3d() {
  if (/[?&]static/.test(location.search)) return false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return false;
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// One entry per jack on the board, in the order they are painted on it.
const fromProject = (name) => { const p = projects.find((x) => x.name.startsWith(name)); return { title: p.name, kind: p.kind, text: [p.text], links: p.links }; };
const fromJob = (name) => { const j = experience.find((x) => x.company.startsWith(name)); return { title: j.company, kind: `${j.role} · ${j.dates}`, text: j.points, links: [] }; };
const jacks = [
  fromProject('EchoSoul'), fromProject('Chess'), fromProject('Vision'), fromProject('FlashDecks'),
  fromProject('Realtime'), fromJob('Escanor'), fromJob('NeuronERP'), fromJob('Alazia'),
  fromJob('Clickites'), fromJob('Spectriv'), fromJob('Harkeswanen'),
  { title: 'Operator', kind: 'Lakshay Jain · New Delhi', text: ['You have reached the operator. I am open to engineering roles. Write to me and I will put you through.'],
    links: [['Email me', `mailto:${links.email}`], ['Résumé', links.resume]] },
];

const Anchor = ({ href, children, ...rest }) => (
  <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})} {...rest}>{children}</a>
);

function Panel({ index, onClose }) {
  const ref = useRef();
  const item = index === null ? null : jacks[index];
  useEffect(() => { const d = ref.current; if (item && !d.open) d.showModal(); else if (!item && d.open) d.close(); }, [item]);
  return (
    <dialog ref={ref} className="panel" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} data-lenis-prevent>
      {item && (
        <div className="panel-body">
          <button className="close" onClick={onClose}>Hang up ✕</button>
          <p className="kicker">Line {String(index + 1).padStart(2, '0')} · {item.kind}</p>
          <h3>{item.title}</h3>
          {item.text.length > 1 ? <ul>{item.text.map((t) => <li key={t}>{t}</li>)}</ul> : <p>{item.text[0]}</p>}
          <p className="row">{item.links.map(([label, href]) => <Anchor key={href} href={href} className="btn">{label}</Anchor>)}</p>
        </div>
      )}
    </dialog>
  );
}

export default function App() {
  const [three, setThree] = useState(can3d);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(true);
  const [sound, setSoundOn] = useState(false);
  const [panel, setPanel] = useState(null);
  const tags = useRef([]);

  const open = (i) => { stage.jack = i; setPanel(i); play('bell'); };
  const toggleSound = () => { setSound(!sound); setSoundOn(!sound); if (!sound) setTimeout(() => play('bell'), 50); };
  const loaded = (ok) => { if (!ok) setThree(false); setReady(true); };

  useEffect(() => { const t = setTimeout(() => setReady(true), 9000); return () => clearTimeout(t); }, []);

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = still ? null : new Lenis({ autoRaf: true, anchors: true });
    const reveal = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

    let lastY = scrollY;
    const onScroll = () => {
      const h = innerHeight, rect = (id) => document.getElementById(id).getBoundingClientRect();
      const about = rect('about'), paper = rect('paper'), contact = rect('contact');
      stage.speed = scrollY - lastY;
      lastY = scrollY;
      let active = -1;
      document.querySelectorAll('[data-layer]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < h * 0.6 && r.bottom > h * 0.6) active = +el.dataset.layer;
      });
      const first = document.querySelector('[data-layer="0"]').getBoundingClientRect();
      const atContact = contact.top < h * 0.7;
      stage.active = atContact ? -1 : active;
      stage.contact = atContact ? 1 : 0;
      stage.explode = atContact ? 0 : Math.min(1, Math.max(0, (h - first.top) / (h * 0.6)));
      // the paper sections cover the canvas, so stop drawing behind them
      setRunning(paper.top > 0 || paper.bottom < h);
      document.body.classList.toggle('on-paper', paper.top < 70 && paper.bottom > 70);
      document.body.classList.toggle('scrolled', about.top < h * 0.9);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });

    let drag = null;
    const down = (e) => { if (!e.target.closest('a,button,dialog,.card')) drag = { x: e.clientX, from: stage.drag }; };
    const move = (e) => { if (drag) stage.drag = Math.max(-1.6, Math.min(1.6, drag.from + (e.clientX - drag.x) * 0.006)); };
    const up = () => { drag = null; };
    addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => {
      lenis?.destroy(); reveal.disconnect(); removeEventListener('scroll', onScroll);
      removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    };
  }, []);

  const poster = <img className="poster" src="/poster.webp" width="1100" height="1100" alt="A hand-built telephone switchboard with patch cords" />;

  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      {three && (
        <div className={`loader${ready ? ' done' : ''}`} aria-hidden={ready}>
          <p className="kicker">The Exchange</p>
          <p className="count">{Math.round(progress * 100)}<small>%</small></p>
          <p className="kicker">Connecting your call…</p>
        </div>
      )}
      {three && (
        <div className="stage" aria-hidden="true">
          <Guard onFail={() => { setThree(false); setReady(true); }}>
            <Suspense fallback={null}>
              <Scene running={running && panel === null} onProgress={setProgress} onReady={loaded} onJack={open} labels={tags} />
            </Suspense>
          </Guard>
          {layers.map((l, i) => <span key={l.key} className="tag" ref={(el) => { tags.current[i] = el; }}>{l.name}</span>)}
        </div>
      )}

      <header className="top">
        <a className="mark" href="#top">Lakshay Jain</a>
        <nav aria-label="Sections">{nav.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
        <div className="tools">
          {three && <button className="pill" onClick={toggleSound} aria-pressed={sound}>Sound {sound ? 'on' : 'off'}</button>}
          <a className="pill solid" href={links.resume} download>Résumé</a>
        </div>
      </header>

      <main id="top" className={three ? '' : 'static'}>
        <section className="hero wrap">
          {!three && poster}
          <div className="copy">
            <p className="status"><i /> Open to engineering roles</p>
            <h1>Lakshay <em>Jain</em></h1>
            <p className="role">Founder &amp; Engineer at Escanor Labs<span>Forward-deployed · Full-stack · AI · New Delhi</span></p>
            <p className="pitch">I build products end to end and connect the lines between them: the UI, the APIs behind it, and the <em>AI agents</em> and infrastructure underneath.</p>
            <p className="row">
              <a className="btn solid" href="#projects">See the work</a>
              <Anchor className="btn" href={links.github}>GitHub</Anchor>
              <Anchor className="btn" href={links.linkedin}>LinkedIn</Anchor>
            </p>
            {three && <p className="hint">Drag to turn it · tap a jack to connect · try the dial</p>}
          </div>
        </section>

        <div className="wrap">
          <section id="about" className="step">
            <div className="card">
              <p className="kicker">About · open the cabinet</p>
              <h2>Four layers, <em>one</em> operator.</h2>
              <p>Final-year computer science student (GGSIPU, CGPA 9.05) who has been shipping production software alongside the degree. Scroll, and the board comes apart into the layers I work in.</p>
            </div>
          </section>
          {layers.map((l, i) => (
            <section key={l.key} className="step" data-layer={i}>
              <div className="card">
                <p className="kicker">Layer {i + 1} of 4 · {l.name}</p>
                <h2>{l.title}</h2>
                <p>{l.text}</p>
                <ul className="chips">{l.tags.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            </section>
          ))}
        </div>

        <div id="paper">
          <dl className="stats wrap">{stats.map(([n, label]) => <div key={label} className="reveal"><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
          <section id="experience" className="section wrap">
            <p className="kicker">Call log</p>
            <h2>Where I have <em>worked.</em></h2>
            <ol className="log">
              {experience.map((j) => (
                <li key={j.company} className="job reveal">
                  <p className="when">{j.dates}<span>{j.place}</span></p>
                  <div>
                    <h3>{j.company}</h3>
                    <p className="jobrole">{j.role}</p>
                    <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section id="projects" className="section board">
            <div className="wrap">
              <p className="kicker">Open lines</p>
              <h2>Things I <em>built.</em></h2>
              <ul className="grid">
                {projects.map((p, i) => (
                  <li key={p.name} className="project reveal">
                    <p className="kicker"><b /> {p.kind}</p>
                    <h3>{p.name}</h3>
                    <p>{p.text}</p>
                    <ul className="chips">{p.stack.map((t) => <li key={t}>{t}</li>)}</ul>
                    <p className="row">{p.links.map(([label, href]) => <Anchor key={href} href={href}>{label} ↗</Anchor>)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section id="skills" className="section wrap">
            <p className="kicker">Directory</p>
            <h2>What I <em>work with.</em></h2>
            <dl className="directory">{skills.map(([g, list]) => <div key={g} className="reveal"><dt>{g}</dt><dd>{list.join(' · ')}</dd></div>)}</dl>
            <ul className="beyond">
              {beyond.map(([kind, title, text]) => <li key={kind} className="reveal"><p className="kicker">{kind}</p><h3>{title}</h3><p>{text}</p></li>)}
            </ul>
          </section>
        </div>

        <section id="contact" className="contact wrap">
          {!three && poster}
          <div className="copy">
            <p className="kicker">The line is open</p>
            <h2>Put me <em>through.</em></h2>
            <p className="row center">
              <a className="btn solid" href={`mailto:${links.email}`}>{links.email}</a>
              <Anchor className="btn" href={links.github}>GitHub</Anchor>
              <Anchor className="btn" href={links.linkedin}>LinkedIn</Anchor>
              <a className="btn" href={links.resume} download>Download résumé</a>
            </p>
            <ul className="chips jacks" aria-label="Directory of lines">{jacks.map((j, i) => <li key={j.title}><button onClick={() => open(i)}>{j.title}</button></li>)}</ul>
            <footer>© {new Date().getFullYear()} Lakshay Jain · New Delhi · Modelled in Blender, built with React and three.js</footer>
          </div>
        </section>
      </main>
      <Panel index={panel} onClose={() => setPanel(null)} />
    </>
  );
}
