---
date: "2026-12-18"
tags:
  - "SubQ Harness"
  - "Agent Accelerator"
title: "SubQ Harness Revamped"
description: "An unofficial chat app and agent harness for Subquadratic's 4M-context subq-savant-1.4 model, featuring web search, deep research, scheduled actions, project file tools, a sandboxed code mode, and GPQA Diamond evaluation."
authors:
  - name: "Akshat Dwivedi"
    affiliation: "Researcher"
---

# SubQ Harness

> [!caution] Important
> Built as an entry for [The Contextmaxxing Competition](https://subq.ai/contextmax) hosted by [Subquadratic](https://subq.ai/).

[SubQ Harness](https://github.com/akshat-dwivedi-52/subq-harness) is an **unofficial** chat interface and agent workspace built specifically for `subq-savant-1.4`, the model from [Subquadratic](https://subq.ai/).

Under the hood, [Agent Accelerator](https://github.com/sashvat-bharat/agent-accelerator) manages the core agent loop, tool calls, sub-agents, and saved sessions. Everything else (the chat UI, tool integrations, approval prompts, code sandbox, scheduled tasks, and deep research mode) is built around it.

### Why `subq-savant-1.4`?
This app only talks to one hard-coded model because `subq-savant-1.4` is built around a massive **4M-token context window**, which is large enough to hold entire codebases, long documents, and extended research sessions. It aims to rival Anthropic's Sonnet models at a fraction of the price:
* **Input:** `$0.10` per million tokens
* **Output:** `$0.50` per million tokens
* **Cached input:** `$0.01` per million tokens

I also verified Subquadratic's **92.4% GPQA Diamond** benchmark score through this harness (results below).

---

## 1. A Better Chat Experience

* **Live thinking & streaming:** Answers stream in real time while the model's reasoning appears above the reply with a live timer.
* **No waiting around:** You don't have to wait for a response to finish before typing again:
  * `Enter` nudges the model with your message at its next step.
  * `Alt+Enter` queues your message to run right after.
  * `Ctrl+Enter` stops the current reply and sends yours immediately.
* **File & image uploads:** Drag and drop images (PNG, JPEG, GIF, WebP up to 10 MB) or text/code files (up to 2 MB) onto the page, or click `+`. *(PDFs, audio, and video aren't supported yet.)*
* **Exact usage tracking:** A bar under the prompt box shows how much of the 4M context window you've used, along with call counts, cache hit rate, and exact cost calculated from the SDK's token counts.
* **Organized history:** Chats save automatically and can be pinned, renamed, searched, or deleted in the sidebar, with light and dark themes available. For long background jobs, the final message displays the total time spent across all tasks (e.g., *"Worked for 10m 51s"*).

---

## 2. Web Search & Sub-Agents

The Main Agent automatically searches the web and reads pages whenever you ask for up-to-date information, with no toggle required. Search is powered by [TinyFish](https://www.tinyfish.ai/) (without a TinyFish API key, the agent can still read URLs you paste, but it can't search).

For safety, web pages are strictly treated as data rather than instructions so a webpage can't hijack the agent into scheduling tasks, and `web_fetch` blocks local or private network addresses.

When a request breaks into independent parts (like *"compare these three databases"*), the agent can spin up **up to four background sub-agents** at once. You can keep chatting while they work, watch each sub-agent's searches and progress live in the chat, and stay within built-in safety caps (~8 searches, 8 page reads, and `$0.40` per sub-agent).

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/1-searching-the-web.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 1: Searching the web.</figcaption>
</figure>

---

## 3. Scheduled Actions

You can ask the agent to run tasks later, either once or on a schedule (e.g., *"Every morning at 7, remind me to check my X profile"*). The **Scheduled** page tracks upcoming runs, past runs, and their status.

* Each task runs in a fresh sub-agent a few minutes early (10 minutes by default) so the result is ready on time.
* Finished tasks appear as a small notification banner at the top of your screen. If the app was closed at the scheduled time, the task is marked **missed** so you can run or skip it later.
* **Current limits:** Scheduled runs only have access to the clock and the model's built-in knowledge (no web or file access). Each run is capped at `$1` and 15 minutes, and the server must be running for tasks to fire.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/2-scheduled-actions.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 2: Scheduled actions.</figcaption>
</figure>

---

## 4. Deep Research

Deep Research is an opt-in switch inside the `+` menu that applies only to your next message, keeping regular chats from triggering long research jobs by accident.

When enabled, the Main Agent turns your question into a brief and hands it to a dedicated **Research Agent**. That agent splits the topic into 3 to 5 sub-questions, sends out parallel sub-agents to search and read sources, waits for all of them to finish, and combines their findings into a single cited report.

* **Stays out of your way:** Everything runs in the background. You can keep chatting, update the research scope mid-run, reload the page without losing progress, or hit Stop to cancel.
* **Smart limits:** An early version with only prompt-based guidelines burned 10 million tokens across 181 searches. Now, budgets are enforced in code: a `$1.50` cap, up to 5 sub-agents, fixed search/read limits, and no hard time limit so long reports don't get cut off empty-handed.
* **Typical run:** Takes 9 to 14 minutes, uses ~40 searches and 40 page reads, cites 30+ sources, and costs about **5 to 7 cents**.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/3-deep-research.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 3: Deep research.</figcaption>
</figure>

---

## 5. Working on Local Projects

Switch the sidebar from **Agentic Chat** to **Agentic Project** and attach a local folder to let the agent read, write, edit, and run commands inside it. Normal chats outside a project have zero file access.

* **Approval before changes:** Any file write or edit shows a diff in chat where you can click **Allow**, **Always allow**, or **Deny** (which stops the run).
* **Safe command rules:** Read-only commands inside your folder (`ls`, `cat`, `grep`, `git status`, etc.) run automatically. Everything else pauses to show you the exact command first.
* **Smart permissions:** Clicking **Always allow** on a command like `bun install` remembers that command across projects (editable under **Settings → Permissions**). Destructive or privileged commands (`rm`, `sudo`, `chmod`) never offer an "Always allow" button, and shell commands time out after 60 seconds without access to your app API keys.
* **Know the boundaries:** File tools cannot escape the project folder, **but `bash` is not a sandbox**. It runs with your user permissions. Always review commands before approving them, and remember that anything the agent reads (including `.env` files) is sent to the model.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/4-working-on-projects.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 4: Working on a project.</figcaption>
</figure>

---

## 6. Code Mode

Code mode gives the agent a `run_code` tool (a TypeScript REPL) so it can write short programs to solve problems instead of doing tricky math in its head or cluttering the chat with dozens of separate file reads.

* **Faster, cheaper codebase analysis:** On a 147-file project, asking the agent to find unused packages took **31 seconds and ~$0.002**. Its script scanned 132 source files (~190,000 tokens' worth of text), accurately spotted unused packages (`lodash` and `moment`) without being fooled by the English word *"moment"* in comments, and returned only the short final answer.
* **Persistent & parallel:** Variables and functions carry over between calls. Scripts can run read-only tools (`web_search`, `web_fetch`, `get_datetime`, `read_file`) in parallel while keeping large results out of the chat history. Write/change tools (`bash`, `write_file`, scheduling) are blocked inside scripts so they can't bypass approval prompts.
* **Strong sandboxing on Linux:** Scripts run inside `bubblewrap` with no network access, no environment variables, memory/time limits (2 minutes default, up to 10), and a seccomp filter blocking Unix sockets. An optional `files: true` mode grants read-only access to inspect files on your machine while blocking sensitive paths (`~/.ssh`, `~/.gnupg`, browser profiles, `.env` files) and disabling all web tools.
* **Other platforms:** On macOS, Windows, or Linux without `bubblewrap`, the app shows you the full script and asks for permission before running anything.

<figure>
  <video controls>
    <source src="https://cdn.jsdelivr.net/gh/akshat-dwivedi-52/subq-harness@main/videos/5-code-mode.mp4" type="video/mp4" />
  </video>
  <figcaption>Figure 5: Code mode.</figcaption>
</figure>

---

## 7. Editable System Prompt

The Main Agent's behavior is controlled entirely by `SYSTEM-PROMPT.md`. You can edit it directly or customize it inside the app via **Settings → System prompt**. Changes apply to your very next message without restarting, and you can reset to the default anytime.

*Tip:* Keep edits concise. Subtle phrasing changes can cause the model to hide its step-by-step reasoning on certain tasks. You can test if reasoning stays visible after editing by running `scripts/reasoning-rate.ts`.

---

## Available Tools

**In every chat:**
* `web_search`: Search the web via TinyFish (requires a TinyFish key).
* `web_fetch`: Read a web page as plain text.
* `subagents`: Start, message, list, and close background sub-agents.
* `scheduled_actions`: Create, edit, list, and delete scheduled tasks.
* `get_datetime`: Check the current date and time.
* `run_code`: Run TypeScript in a stateful REPL sandbox (requires `bun`).

**Added inside a Project:**
* `read_file`, `write_file`, `edit_file`, and `bash` *(kept lean to save tokens, since `bash` handles listing, searching, and moving files).*

**Added when Deep Research is toggled on:**
* `deep-research`: Sends a research brief to the background Research Agent.

*(Note: Sub-agents only get read-only access and cannot run code or modify files, preventing malicious web pages from triggering unwanted changes.)*

---

## GPQA Diamond Benchmark

To verify Subquadratic's **92.4%** claim on GPQA Diamond (198 graduate-level science questions), I ran all 198 questions through the app's normal agent (`scripts/gpqa.ts`) with no tools, no web access, and shuffled answer choices.

| Field | Score |
| :--- | :--- |
| Physics | 95.3% (82/86) |
| Chemistry | 90.3% (84/93) |
| Biology | 89.5% (17/19) |
| **Total** | **92.4% (183/198)** |

* **Total cost:** `$0.52` (~1.03M output tokens).
* **Lesson learned:** Waiting for a single non-streaming response caused 5-minute timeouts on the hardest questions, which reason for up to 10 minutes (~35,000 tokens). Switching to streaming fixed it.
* **Note:** Because the dataset is gated, `gpqa_diamond.csv` isn't included in the repo. Download it yourself into `evals/data/` to run the script (use `--runs 3` for tighter accuracy).

---

## Run It Yourself

Grab the source code from [akshat-dwivedi-52/subq-harness](https://github.com/akshat-dwivedi-52/subq-harness):

```bash
git clone https://github.com/akshat-dwivedi-52/subq-harness.git
cd subq-harness
bun install
bun run dev        # Opens at http://localhost:3000
```

Add your keys to a `.env` file (kept strictly on the server):
* `SUBQ_API_KEY` *(required)*
* `TINYFISH_API_KEY` *(optional, needed for web search and deep research)*

Make sure `bun` is on your `PATH` for Code mode. On Linux, install `bubblewrap` (`sudo apt install bubblewrap`) to enable the automatic sandbox; otherwise, the app will ask for approval before running any script.