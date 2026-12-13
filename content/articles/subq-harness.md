---
date: "2026-12-13"
tags:
  - "SubQ Harness"
  - "Agent Accelerator"
title: "Unveiling SubQ Harness"
description: "An unofficial chat app and agent harness for Subquadratic's 4M-context subq-savant-1.4 model, featuring web search, deep research, scheduled actions, project file tools, and GPQA Diamond evaluation."
authors:
  - name: "Akshat Dwivedi"
    affiliation: "Researcher"
---

# SubQ Harness

>[!caution] Important
>This is just a project built for the: [The Contextmaxxing Competition](https://subq.ai/contextmax) hosted by [Subquadratic](https://subq.ai/).

---

[SubQ Harness](https://github.com/akshat-dwivedi-52/subq-harness) is an **unofficial** chat app and agent harness built for `subq-savant-1.4`, the model developed by [Subquadratic](https://subq.ai/).

---

It runs on top of [Agent Accelerator](https://github.com/sashvat-bharat/agent-accelerator), which handles the agent loop, tool calls, sub agents and saved sessions. Everything you see is the part I built around it: the chat, the tools, the approval prompts, the scheduled actions page and the research view.

It only talks to one model. The name is hard-coded, because there is nothing else to pick.

Savant has a `4M`-token context window, and that is why I wanted to build for it. A lot of real work, like long documents, big codebases and long research sessions, only fits if the window is that large. The pitch is that it competes with Anthropic's Sonnet models for much less money. In the app it is priced at `$0.10` per million input tokens, `$0.50` per million output tokens and `$0.01` per million for cached input.

I also ran GPQA Diamond through this harness to see if the published score holds. It did: 92.4%. The details are further down.

---

## 1. A plain chat

Replies stream in as they are written, and the model's reasoning shows above the answer while it thinks ("Thinking 3s elapsed", then "Thought for 12s" once the answer starts).

You don't have to wait for a reply to finish before you say something else. While it is writing, `Enter` steers it (your message joins at its next step), `Alt+Enter` queues your message to run after, and `Ctrl+Enter` stops the reply and sends yours.

The model takes images as input too. Drop a PNG, JPEG, GIF or WebP (up to 10 MB) anywhere on the page, or use the `+` button, and ask about it: a screenshot of an error, a chart, a diagram. Text and code files work the same way, up to 2 MB each. PDFs, audio and video aren't supported yet.

Under the prompt box there is a strip that shows how much of the `4M` window is used, the number of calls, tokens in and out, the cache hit rate and the cost. The cost is exact: it is the SDK's own token count times the prices in `model-prices.json`. If a price is unknown it shows `$?`, never `$0`.

Chats are saved. The sidebar lets you pin, rename, search and delete them, and the time each reply took is saved too, so it is still there when you reopen an old chat. There is a light and a dark theme.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/1-simple-query.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 1: A simple query in the chat.</figcaption>
</figure>

## 2. Searching the web

The Main Agent can search the web and read pages on its own. There is no switch for it. Ask something that needs today's facts, like "what's the latest Node.js version?", and it searches, opens a couple of pages and answers with links. One real run took 12 seconds and cost `$0.0016`. Search runs through [TinyFish](https://www.tinyfish.ai/); without a TinyFish key the agent can still read a page you give it, but it can't search.

Two choices I made on purpose. What a page says is treated as data, never as instructions, because this same agent can also schedule tasks and I didn't want a web page to be able to set one up. And `web_fetch` refuses private and local network addresses, so it can't be pointed at your own machine.

When a job splits into parts ("compare these three databases"), the Main Agent can start **sub agents**, up to four at a time. They work in the background, so you can keep talking to the Main Agent while they run. Each one shows up as a row in the chat that opens while it works: what it was asked, every search and page it made, what it is saying right now, and finally its reply. Each is capped at about eight searches, eight page reads and `$0.40`.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/2-searching-the-web.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 2: Searching the web.</figcaption>
</figure>

## 3. Scheduled actions

You can ask for work that happens later, once or on repeat: "every morning at 8, summarize the AI news". The Main Agent creates the action from the chat, and the Scheduled page lists all of them with their next run, last run and state.

Each run is a sub agent that starts with a blank slate, does its task and saves the answer. A run starts a few minutes before its delivery time (10 by default) so the result is ready when you expect it. When a result lands, a small black capsule slides in at the top of whatever page you are on and tells you it was delivered, late or failed. If the app wasn't running at the time, the action is marked missed and waits for you to run it or skip it.

Two limits: a run is capped at `$1` and 15 minutes, and the server has to be running for any of this to happen.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/3-scheduled-actions.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 3: Scheduled actions.</figcaption>
</figure>

## 4. Deep research

Deep research is a switch in the `+` menu of the prompt box. It applies to your next message only. Until you turn it on, the Main Agent doesn't know deep research exists. The tool isn't in its list, so a normal chat can't start one by accident.

With it on, the Main Agent rewrites your question into a proper brief and hands it to a separate **Research Agent**. That agent splits the question into three to five sub-questions and starts one sub agent for each. They search and read pages at the same time, and the Research Agent combines what they found into one report with numbered sources.

It runs in the background. The Main Agent tells you it has started and stays free for other questions. The chat row shows every sub agent and every search and page as it happens, with the agent's own words streaming underneath. When the report is ready, the Main Agent picks it up and writes it to you. A reload in the middle of a research shows it again, and Stop cancels everything at once.

The limits are in the code and not in the prompt, and I learned why the hard way. The first real run, with only a prompt asking for "ten to twenty-five pages", made 181 searches and 264 page reads and used `10 million` input tokens. Now a research gets 12 minutes, `$1.50`, five sub agents and a fixed number of searches and page reads each. A typical run takes 3 to 6 minutes and costs a few cents.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/4-deep-research.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 4: Deep research.</figcaption>
</figure>

## 5. Working on projects

A project is a folder on your computer. Add one from the sidebar, start a chat inside it, and the Main Agent gets four tools for that folder, the same four small coding agents use: read, write, edit and bash. Listing, searching, moving files, git and running tests all go through bash. A chat outside a project gets no file access at all.

It asks before it changes anything. Writing or editing a file shows a diff in the chat, and you pick **Allow**, **Always allow "Write file"** for the rest of that chat, or **Deny**. Deny writes nothing and ends the run, so you take over. A question stays open across a reload.

Bash works from an allow-list. Plain read-only commands that stay inside the project (`ls`, `cat`, `grep`, `git status` and the like) run without asking. Everything else shows the exact command first and waits. If you press **Always allow this command**, that exact line runs without asking in that project from then on. Commands that delete or escalate (`rm`, `sudo`, `chmod`) never offer that button. Commands run without the app's API keys, and a command is killed after 60 seconds unless it asks for more.

The file tools can't leave the project folder: `../`, absolute paths elsewhere and links that lead out are refused. Bash is different. It runs with your own permissions and isn't confined to the folder, and the allow-list only reads the command's text, so it keeps harmless reads from asking but it is not a sandbox. Read each command before you allow it. Whatever the agent reads goes to the model, `.env` files included, so pick your folders with that in mind.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/5-working-on-projects.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 5: Working on a project.</figcaption>
</figure>

---

## The tools

The Main Agent has these in any chat:

- `web_search`: searches the web through TinyFish (needs a TinyFish key).
- `web_fetch`: reads a web page as text.
- `subagents`: starts, messages, lists and closes background sub agents.
- `scheduled_actions`: creates, edits, lists and removes scheduled actions.
- `get_datetime`: the current date and time.

Inside a project it also gets four more:

- `read_file`: reads a file.
- `write_file`: writes a file.
- `edit_file`: replaces text in a file.
- `bash`: runs a command in the project folder.

And with the Deep research switch on for a message:

- `deep-research`: hands a brief to the Research Agent, which runs in the background. One research runs at a time, and calling it again with the research's id adds to the one that is running.

That is nine tools in a project chat and ten with the switch on. I used to have four more for listing, searching, moving and deleting files. They are gone because `ls`, `grep`, `mv` and `rm` through bash do the same jobs, and each tool costs tokens in every request. Sub agents only ever get `read_file`: they read web pages, and a page shouldn't be able to make one of them change a file or run a command.

---

## GPQA Diamond

Subquadratic reports 92.4% on GPQA Diamond, a set of 198 graduate-level multiple-choice questions in physics, chemistry and biology. I wanted to see if that number holds through this harness, so I wrote `scripts/gpqa.ts`. It runs all 198 questions through the app's own agent with its normal system prompt, no tools and no web. Every question gets a fresh agent, a "think step by step, end with `Answer: X`" prompt, and the four options in a shuffled order. A reply with no clear letter would count as wrong, but that never came up.

| Field     | Score         |
| --------- | ------------- |
| Physics   | 95.3% (82/86) |
| Chemistry | 90.3% (84/93) |
| Biology   | 89.5% (17/19) |

- **Score from this run:** `92.4` (183 of 198).
- **Score reported by the makers:** `92.4`.

The whole benchmark cost `$0.52` and about `1.03M` output tokens. The 15 wrong answers stayed wrong. I didn't re-run them.

This is one run, so the 95% interval is 87.9% to 95.4%. It matches the claim, but it can't tell 92 from 89 or 95. To tighten it, `--runs 3` asks every question three times with the options in a new order.

The first attempt went badly for a boring reason. Five questions never finished. The script was asking for each answer in a single request and waiting in silence, and the hardest questions reason for about 10 minutes and `35,000` tokens. The connection gave up after 5 minutes, and every retry started the answer over. Streaming the answer fixed it, and now a hard question just takes its 10 minutes.

The questions are not in the repo. The dataset is gated, and its authors ask that the questions aren't published in plain text. You download `gpqa_diamond.csv` yourself and put it in `evals/data/`, which git ignores.

---

## Run it

The source code is on GitHub at [akshat-dwivedi-52/subq-harness](https://github.com/akshat-dwivedi-52/subq-harness):

```bash
git clone https://github.com/akshat-dwivedi-52/subq-harness.git
cd subq-harness
bun install
bun run dev        # http://localhost:3000
```

Put `SUBQ_API_KEY` (required) and `TINYFISH_API_KEY` (optional, for web search and deep research) in `.env`. The browser never sees them.
