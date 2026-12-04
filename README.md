# Build Your Own Harness

![Firstmate conversation with IMPORTANT, CAUTION and NOTE callouts](screenshots/hero.png)

<details>
<summary>See it in the light theme</summary>

![Firstmate conversation in the light theme](screenshots/main-chat-light.png)

</details>

## Vision

Building and maintaining a custom harness is now convenient, fast and cheap.

Harnesses have become a first-class daily workspace: far too important and frequently used for a one-size-fits-all approach.

A harness need not be complicated. A minimal harness is a more capable one. Plain folders and files are all it takes to understand and run it.

Everyone (who wants to) can tailor a harness to their needs, work and ideas.

## Quick start

Give your coding agent a request like one of these:

- "Build me my own harness from github.com/Build-Pilled/BYOH."
- "Build me my own harness from github.com/Build-Pilled/BYOH, but only Pi, no Claude Code."
- "Build me my own harness from github.com/Build-Pilled/BYOH on my own Linux server instead of the VM, and add desktop notifications."

It tells you what the harness needs, sets up the isolated host and asks you a few questions. It starts from [myharness](https://github.com/Build-Pilled/myharness), edits only what your answers change, then builds and tests your harness. Your agent tells you when you can switch over. [Builder instructions and source map](builder.md).

<details>
<summary>See guide</summary>

![Make yourself a harness: your agent guides you through setup, questions, building, installation and your first chat](screenshots/setup-guide.png)

</details>

[View screenshots](screenshots/README.md)

## Release

> **Upgrade warning:** The new resource names are for new installs only; there is no in-place migration. Before installing a release with these names, remove an older installation using **that older release’s own remover**, not the new release’s remover. Save any data you want to keep before removal. The desktop app’s bundle, support folder and identifier are unchanged. Releases v1.2.1 and older predate this naming layout; remove their installs with their own release’s remover.

v1.4.0

Behaviour cases proven on [myharness v1.0.0](https://github.com/Build-Pilled/myharness/tree/v1.0.0). The source is MIT-0, with its third-party notices retained. No prebuilt Mac app is supplied: the agent builds in the isolated Linux host; your Mac pulls, verifies and installs it.

SHA-256 of vm/SHA256SUMS: 94692dffb614747f22365f480daa96c0070c804e591867a445cc86004381527d

## For those who

- dislike bloat
- want to avoid unexpected changes to their harness
- have been working around unwanted harness behaviour
- have been waiting for a feature to be supported
- want control, optionality and portable config files

## What is BYOH?

BYOH is a blueprint for your AI agent to build you a harness: a specification, a test suite and a verification kit. The separate [myharness](https://github.com/Build-Pilled/myharness) repository supplies the ready-to-edit source. Your agent copies its pinned release with history intact, customizes it to your interview answers, checks it against the suite and hands you the source to keep. The spec and suite remain the contract.

You end up with an orchestrator bot (named Firstmate) you talk to. It leads a team of bots that it can create, each one running on Claude Code or Pi. The bots run in a VM, separate from the computer you work on, and you work with them through a desktop app. It has the same shape as Grok Bot, OpenAI Dots and Claude Duet. You choose the name of your harness.

What sets BYOH apart?

- It contains reasons for decisions so you can choose differently. The spec explains its choices, often including what was rejected and why.
- It proves your harness works as intended. The suite runs real Claude Code and Pi processes against a scripted model, with no credentials needed. Your agent can show that the harness it built actually works.
- It sets you up to be the developer and maintainer of your own harness. You may never switch your harness again.

| Folder | What it holds |
| --- | --- |
| `spec/` | One file per feature: the rules, and the reasons behind them |
| `suite/` | Test cases your agent runs against the harness it built |
| `verify/` | The verification skill and shared kit: real-window driving and a scripted model, no credentials needed |
| `vm/` | The virtual machine recipe |
| `starter/` | Firstmate, Bot Maker, Code Reviewer and Plain, a general-purpose bot you can rename |
| `screenshots/` | [Default-look gallery](screenshots/README.md), with the four starter bots |

## Opinions

| BYOH opinion | If you want something different |
| --- | --- |
| Claude Code and Pi are enough. | Have your agent integrate other CLI agents. |
| No permission prompts: they slow you down. Safety comes from the boundary instead: the bots never run on the computer you work on, only in a VM or machine of their own, as their own user, with no shared folders. You approve only the actions that cannot be undone, such as merge, deploy, send and delete. | Have your agent add permission gates. However, the VM is not optional. You can swap our VM for your own Linux machine (see Defaults). |
| One VM shared by all bots. | Have your agent split bots across hosts. |
| The bots get their own GitHub account, so their commits are theirs and your account keeps ownership. You can revoke their access at any time. | Skip it, or decide later during setup. |

## Defaults

| BYOH default | If you have something different |
| --- | --- |
| An Apple Silicon Mac, the only system we prove end to end. | Windows, Linux or an Intel Mac: the spec is plain text and your agent can adapt it (at your own risk). Most of it describes the Linux host the bots run in, which is the same everywhere. What changes is the setup on your side: the VM, the app build, start at login, backup. |
| A Lima VM running Debian 13, sized from your computer's memory (table below). Its disk grows with use, up to 100 GiB, and never shrinks on its own. | Use your own Linux machine (another VM, a VPS, a spare computer) if it passes the host check. We prove only our VM end to end; issues specific to your setup rely on your agent. |
| Both engines: Claude Code on your Claude login, Pi signed in with ChatGPT etc. | Pick one, or use an API key or subscription for a named provider through Pi. |
| An Electron desktop app. | Have your agent build another front end; the app's screen tests then no longer apply. |
| VS Code with Microsoft's Remote SSH extension on your computer. Browse the bots' files over SSH and open file links from the harness app with one click. | For another editor, have your agent change the app's link format; its file-opening screen test then changes with it. |
| No backup by default: deleting the VM deletes your harness data. | Turn on VM backup during setup: your computer pulls a copy into a private repo. See [spec/vm-backup.md](spec/vm-backup.md). |

| Your computer's memory | VM memory | Left for you | Bots working at once |
| --- | --- | --- | --- |
| 8 GB | not recommended (3 GB if you insist; stop the VM when idle) | 5 GB | 1-2 |
| 16 GB | 4 GB | 12 GB | 2-4 |
| 24 GB | 6 GB | 18 GB | 4-8 |
| 32 GB | 8 GB | 24 GB | 8-12 |
| 48 GB or more | 8 GB | 40 GB or more | 8-12 |

The VM holds its memory while it runs. You can resize it later with a restart.

## Credits

The Firstmate idea and implementation are borrowed from Kun Chen's [Firstmate](https://github.com/kunchenguid/firstmate), with gratitude!
Notice: [starter/NOTICE.md](starter/NOTICE.md).

The setup guide is drawn with Kevin Ngo's [statechart-art](https://github.com/kevintngo/statechart-art) (MIT).

## Licence

[MIT-0](LICENSE). The files listed in [starter/NOTICE.md](starter/NOTICE.md) stay under their MIT licence.

## FAQ

<details>
<summary>Is BYOH compliant with Anthropic's and OpenAI's terms of service?</summary>

BYOH runs Claude subscriptions only through the official Claude Code, and OpenAI sign-in only through Pi, which OpenAI lists as a supported integration.

</details>

<details>
<summary>Which coding agent do I need?</summary>

You can use any coding agent, but we recommend one running a frontier model. It starts on your computer, then continues the interview and build inside the isolated Linux host.

</details>

<details>
<summary>Do I need to be a developer? What do I have to do by hand?</summary>

You name your harness, answer a few questions and sign in to each engine you choose (Claude Code on your Claude login, Pi signed in with ChatGPT etc.). Your agent also gives you the setup commands and messages to paste.

</details>

<details>
<summary>Do I need both Anthropic and OpenAI subscriptions?</summary>

No. Both engines are the default, but you can choose just one, or use an API key for a named provider through Pi instead. Claude subscriptions go through Claude Code; ChatGPT sign-in goes through Pi.

</details>

<details>
<summary>With no permission prompts, what stops a bot from doing damage?</summary>

The boundary limits the damage: bots run on a separate machine or VM, as a user without admin rights, with none of your personal folders shared in. They can still read, change, delete or send out anything available to their user, including the harness data and its credentials; this is not a guarantee against damage.

</details>

<details>
<summary>In the default Lima VM setup, can a bot reach my Mac?</summary>

Bots cannot read your Mac's files or keys, and the VM's firewall blocks access to private networks and your Mac's loopback services. There are still trust edges: the desktop app shows content from the bots' side, and app updates run code built from source the bots can change, but nothing new is installed until you approve it.

</details>

<details>
<summary>Will my harness match someone else's?</summary>

Builds start from the same pinned myharness source release, then differ where your answers differ. The source carries the complete starting feature set; your agent removes features you decline. The spec and suite keep behaviour consistent, while your source retains the release in its history for later Git merges.

</details>
