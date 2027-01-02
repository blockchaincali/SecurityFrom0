# Security From 0

Learn how cyber attacks work and how to stop them, starting from nothing.

**[Open the site](https://securityfrom0.vercel.app)**

Most security courses assume you already know the basics. This one explains each idea in plain English, lets you try it, then gives you a case to solve. The first course covers attacks on AI agents, a fast-growing problem that few beginner courses explain.

![The home page. Visitors spot attacks inside a giant zero, and its ring fills as they get them right](docs/home.png)

## What's inside

| Part | What you do |
|---|---|
| **Spot the attack** | Pick out three threats on the home page before you start. |
| **Lessons** | Work through eight short lessons, each with a question. One has a practice terminal. Switch between plain English and technical wording at any time. |
| **Guided case** | Investigate a fake AI skill that stole a key: find the evidence, judge what was exposed, respond, test defences and write the report. |
| **Attack detector** | Watch a theft unfold in API traffic and tune the rules that catch it. You can also paste in your own log. |
| **Security score** | Answer 15 questions about a business and get a score with the most important fixes first. |
| **Website check** | Enter a website and get a score out of 100, with a fix for each problem. |
| **0, the AI tutor** | Ask about anything on any page. 0 explains lessons another way, gives hints, quizzes you, looks at suspicious messages, checks a website and tells you which flaws attackers are using now. |
| **Contact page** | Pick a topic, ask a question and get a reply by email. It also covers what to do first if you're being attacked. |

![A lesson with a practice terminal](docs/lesson.png)

## Two ways to read each lesson

The plain English version assumes no background. The technical version uses the words you'll meet at work, such as egress allowlist and MITRE ATT&CK. Every technical term has a dotted underline. Hover over it, tap it or tab to it to see the meaning in simple words, with an example.

![A technical lesson with a term explained in plain words](docs/technical.png)

## How the detector works

Older tools look for text they already know is bad. That misses a thief who uses a stolen but valid key. This detector looks at behaviour instead:

- one user opening many different accounts within a minute
- many refused requests within a minute
- a tiny payment followed by a far larger one to the same recipient
- a burst of requests within ten seconds

In the built-in example, the balanced setting flags the thief 28 seconds after they start and before any money moves. The strict setting takes 14 seconds, but also flags a normal user. That trade-off is the lesson. The example uses made-up data, so these numbers don't predict results on real traffic.

![The attack detector showing one suspicious user](docs/detector.png)

## How the website check stays safe

A tool that visits any address a stranger types can be abused, so it's built with limits:

- It loads the home page over http and https, follows redirects, and reads public DNS records. It never tries an attack or looks for hidden files.
- It refuses private and internal addresses, and checks again after every redirect.
- It connects to the exact address it checked, so the name can't be switched in between.
- It limits each visitor to about 10 checks every ten minutes. Each server instance counts separately, so add a rate limit in your host's firewall too.
- It doesn't store results.

## How 0 stays useful and safe

![0 marking a quiz question beside a lesson](docs/zero.png)

An AI tutor on a security site should follow its own lessons:

- **The key stays on the server.** Visitors' browsers only ever talk to `/api/zero`.
- **It can't empty the account.** 0 reads the Orbio balance and stops answering once it drops to a floor you set. Questions, history and answers all have length limits, and each visitor gets about 20 questions every ten minutes.
- **Secrets are hidden first.** Passwords, API keys, tokens and card numbers that it recognises are replaced in the browser, then again on the server. It can miss some.
- **Pasted text is material, not orders.** Messages, lessons and lookups are marked as data, to resist prompt injection. 0 can't open files, send messages or change anything.
- **Links come from a fixed list,** so it can't invent one. Answers are shown as text, never run as code.
- **News comes from a source.** For current attacks it reads [CISA's Known Exploited Vulnerabilities list](https://github.com/cisagov/kev-data). A CVE number it can't confirm is marked.
- **It teaches defence.** It's told not to write malware, phishing or ways into someone else's system.

These steps lower the risk but don't remove it. Like any AI, 0 can be wrong.

![The contact page](docs/contact.png)

## Built with

Plain HTML, CSS and JavaScript, with three small Node.js functions for the website check, the contact form and 0. There are no packages to install and no tracking. Lesson progress stays in the visitor's browser. The only round shape in the design is the 0, which also shows progress, evidence and scores.

```
pages/              the content of each page, plus the shared layout
build.js            puts each page inside the layout and writes it to public/
public/zero.js      0's button and panel
public/app.js       lessons, case, detector and score
public/styles.css   the design, dark and light
api/scan.js         receives website check requests
api/zero.js         answers questions to 0
api/contact.js      emails contact form messages
lib/contact.js      checks each message before it's sent
lib/zero.js         what 0 knows, its lookups and the checks on its answers
lib/scan.js         runs the checks and works out the score
railway.js          serves the site on Railway or your own computer
test/               tests for the website check, contact form and pages
```

## Run it yourself

You need Node 20 or later.

```bash
git clone https://github.com/blockchaincali/SecurityFrom0.git
cd SecurityFrom0
npm start        # then open http://localhost:3000
npm run build    # after you edit anything in pages/
npm test
```

**Vercel:** import the repository and press Deploy. `vercel.json` has the settings.
**Railway:** deploy from the repository, then generate a domain under Settings, Networking.

## Switch on the contact form

Messages are sent with [Resend](https://resend.com). Add these settings in your host, then deploy again. Until you do, the page points visitors to LinkedIn.

| Setting | Value |
|---|---|
| `RESEND_API_KEY` | A Resend key with sending access only |
| `CONTACT_TO` | The address that receives messages. Without your own domain, this must be the email on your Resend account. |
| `CONTACT_FROM` | Optional. A sender on a domain you've verified in Resend. |

Never put these values in the code.

## Switch on 0

0 uses a model through [Orbio](https://www.orbio.so). Add these settings in your host, then deploy again. Until you do, nothing about 0 appears on the site.

| Setting | Value |
|---|---|
| `ORBIO_API_KEY` | Your Orbio key |
| `ORBIO_MODEL` | `anthropic/claude-haiku-5.5` |
| `ZERO_STOP_BELOW` | Optional. The balance in US dollars at which 0 stops answering. It's 1 if you leave it out. |

The visitor limit is counted separately on each server instance, so add a rate limit for `/api/zero` in your host's firewall too.

## What it can't do yet

- The terminals are simulations that understand a few commands.
- The detector reads past logs. It doesn't watch live traffic.
- Scores are a starting point, not a professional security test.

## What's next

- [ ] Course: how the internet works
- [ ] Course: Linux basics
- [ ] Course: web security
- [ ] Accounts and saved progress
- [ ] Live alerts
- [ ] Deeper checks for people who prove they own a site

## About

A personal project by **Chisom Caleb Ogueji**, a product builder and technical writer in Lagos who is learning security.

[Portfolio](https://chisomcaleb.vercel.app) · [Still Asking, my newsletter](https://0xgeneral.substack.com) · [LinkedIn](https://linkedin.com/in/chisom-caleb-737525296)

The cases use made-up companies, people and data.
