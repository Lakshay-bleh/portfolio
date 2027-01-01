// Writes the one-minute case pages (work/*.html). They need no script and no WebGL. Runs before every build.
import fs from 'node:fs'
const SITE = 'https://lakshay-jain.vercel.app'
const CASES = [
  { slug: 'athena', name: 'Athena', duck: 9, bg: '#27a9ee', ink: '#04264f', big: '#04264f',
    line: 'Grab a window with your hand. Drop it on your phone.', kind: 'Open source project', stack: 'Python, Java for Android, MediaPipe hand tracking',
    problem: 'Moving what you are doing from a laptop to a phone means mailing yourself a link, then finding your place again.',
    what: ['Make a fist at the laptop and the window comes with your hand. Open your hand at the phone and it lands there.', 'What lands is the same page at the same place, the same second of the video, or the file itself. A picture of the screen is only the last resort.', 'It goes the other way too, from phone to laptop.'],
    hard: ['Two cameras see one hand. Which screen do you mean?', 'The bigger hand is not the answer: a phone under your nose always sees a huge one. So each camera scores how directly the palm faces it, compared with what that camera usually sees. The other screen has to win by 15 percent for 80 milliseconds before the window moves over.', 'An opening hand also looks bigger than a fist, so only fists count when choosing.'],
    flows: [['One throw', ['Cameras|Laptop and phone both look for your hand, each on its own device', 'Fist or palm|21 points on the hand decide', 'Which screen|The one the palm faces wins', 'Open hand|The other screen opens the same thing'], 'Laptop and phone talk directly over Wi-Fi, encrypted, with a new key for each throw. No server, no account.']],
    note: 'It is an early version for Linux laptops and Android phones, built around one desk.',
    links: [['Try a throw in your browser', 'https://athena.escanor.in/?from=portfolio#try'], ['Read the code', 'https://github.com/Lakshay-bleh/Athena'], ['The two-camera problem, in full', 'https://building-athena.hashnode.dev/two-cameras-see-my-hand-which-screen-do-i-mean']] },
  { slug: 'siaara', name: 'SIAARA', duck: 5, bg: '#0c5a33', ink: '#fff', big: '#8be35a',
    line: 'An AI that makes and takes sales calls.', kind: 'Clickites, Nov 2025 – Jan 2026', stack: 'Twilio, Deepgram, Whisper, Azure Speech, OpenAI, Gemini, WebSockets',
    problem: 'On the phone, silence sounds like a dropped call. A voice agent has to listen, think and speak before the caller says “hello?” again.',
    what: ['I built the backend: it places and answers the calls, and runs the conversation.', 'Prompt routing, which gives each moment of a call the right instructions.', 'Call logs, and a test-call setup to try a change before a customer hears it.'],
    hard: ['The wait before each reply.', 'Done one after another, every step adds its own pause: hear everything, then think, then speak. I streamed all three over WebSockets, so each one starts on the first pieces of the one before. Then I tuned the Azure voice.'],
    flows: [['One reply', ['Caller|Twilio carries the call', 'Ears|Deepgram or Whisper turns speech into text', 'Brain|The router picks the prompt, OpenAI or Gemini answers', 'Voice|Azure Speech says it'], 'Speech, answer and voice are streamed, piece by piece, over WebSockets.']],
    note: 'The code belongs to the company, so there is none to show here.', links: [] },
  { slug: 'erp-search', name: 'ERP search', duck: 3, bg: '#3c1c96', ink: '#fff', big: '#b69cff',
    line: 'Half a million tokens of Oracle manuals, answered with sources.', kind: 'NeuronERP, Feb 2026 – Jun 2026', stack: 'RAG, embeddings, MCP',
    problem: 'Ask a general AI about Oracle ERP and it may guess. The answer is in the documentation, which is about 500K tokens long and keeps changing.',
    what: ['A search system over the Oracle ERP documentation: scraping, parsing, chunking, embedding and search.', 'An MCP server on top, so AI agents can look things up themselves and say where the answer came from.', 'A nightly job that keeps it current.'],
    hard: ['Keeping it true.', 'Documentation changes without telling anyone. Indexing all of it again every night is wasteful, and not doing it makes the answers quietly go stale. So the nightly job reads the docs again, finds what changed, and re-indexes only those parts.'],
    flows: [['One question', ['Agent|Asks through the MCP server', 'Search|Finds the closest passages', 'Passages|Come back with their source', 'Answer|Written from those, source included']], ['Every night', ['Read again|Scrape the docs', 'Compare|Find what changed', 'Re-index|Only the changed parts'], 'Nobody has to remember to do it.']],
    note: 'The code belongs to the company, so there is none to show here.', links: [] },
  { slug: 'escanor', name: 'Escanor', duck: 2, bg: '#00786f', ink: '#fff', big: '#8ff0cd',
    line: 'AI agents with 250+ tools, and a brake.', kind: 'Escanor Labs, Sep 2026 – Present', stack: 'FastAPI, MongoDB, MCP, AWS, Electron, Flutter',
    problem: 'An app breaks while you are away from your desk. An AI could fix it, but only if it can reach your tools, and nobody wants it loose in their production database.',
    what: ['MCP servers that give AI agents access to 250+ services: GitHub, AWS, Stripe, databases, monitoring.', 'An auto-fix pipeline that spots a failing site or app, writes a patch, checks it against tests and ships it.', 'The product around them, built with one teammate: a desktop app, an Android app and the backend on AWS.'],
    hard: ['Giving an agent enough access to help, but not enough to hurt.', 'Every device gets its own key. Any risky write stops and waits for a person to say yes.'],
    flows: [['One request', ['Agent|Wants something from a service', 'Key|Belongs to this one device', 'Brake|A risky write waits for your yes', 'Service|Gets the request']], ['One fix', ['Alarm|A site or app is failing', 'Patch|An LLM writes it', 'Tests|The patch has to face them', 'Ship|The fix goes live'], 'The AI can run on your own machine, with your own API key, or on hosted models.']],
    links: [['Visit Escanor', 'https://www.escanor.in']] },
]
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const flow = ([title, steps, foot]) => `<figure><figcaption>${title}</figcaption><ol class="flow">${steps.map(s => { const [a, b] = s.split('|'); return `<li><b>${a}</b><span>${esc(b)}</span></li>` }).join('')}</ol>${foot ? `<p>${esc(foot)}</p>` : ''}</figure>`
const page = (c, i) => { const next = CASES[(i + 1) % CASES.length], title = `${c.name}: ${c.line}`, d = esc(c.problem); return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${c.name}, by Lakshay Jain</title>
<meta name="description" content="${c.line} ${d}">
<meta name="theme-color" content="${c.bg}">
<link rel="canonical" href="${SITE}/work/${c.slug}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="How it works, in one minute. By Lakshay Jain.">
<meta property="og:type" content="article">
<meta property="og:url" content="${SITE}/work/${c.slug}">
<meta property="og:image" content="${SITE}/work/${c.slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/src/case.css">
</head>
<body style="--bg:${c.bg};--ink:${c.ink};--big:${c.big}">
<a class="to" href="#main">Skip to the text</a>
<div class="hero"><header><a href="/">Lakshay Jain</a><nav aria-label="Site"><a href="/#projects">Projects</a><a href="/Lakshay_Jain_Resume.pdf">Résumé</a></nav></header>
<div class="head"><div><h1>${c.name}</h1><p class="line">${c.line}</p><p class="kind">${c.kind}</p></div><img src="${c.slug === 'athena' ? '/work/hand' : '/still/' + c.duck}.webp" alt="" width="380" height="310" fetchpriority="high"></div></div>
<main id="main">
<section><h2>The problem</h2><p>${d}</p></section>
<section><h2>${c.slug === 'athena' ? 'What it does' : 'What I built'}</h2><ul>${c.what.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
<section class="wide"><h2>How it works</h2>${c.flows.map(flow).join('')}</section>
<section><h2>The hard part</h2><p class="lead">${esc(c.hard[0])}</p>${c.hard.slice(1).map(x => `<p>${esc(x)}</p>`).join('')}</section>
<section><h2>Made with</h2><p>${c.stack}</p>${c.note ? `<p class="small">${c.note}</p>` : ''}</section>
${c.links.length ? `<section><h2>See it</h2><ul class="links">${c.links.map(([t, u]) => `<li><a href="${u}">${t}</a></li>`).join('')}</ul></section>` : ''}
</main>
<footer><p>Ask me about it: <a href="mailto:jlakshay05@gmail.com">jlakshay05@gmail.com</a></p><p>Next: <a href="/work/${next.slug}">${next.name}</a></p><p><a href="/">Back to the duck</a></p></footer>
</body>
</html>
` }
fs.mkdirSync('work', { recursive: true })
CASES.forEach((c, i) => fs.writeFileSync(`work/${c.slug}.html`, page(c, i)))
