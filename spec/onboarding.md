# Onboarding and the interview

Classification: Core. Prerequisites: [host](host.md),
[VM](vm.md) when chosen, the selected engine adapters,
[starter bots](starter-bots.md).

## Purpose

Take a person from a repository link to a harness they trust, in an order that
builds and proves it in small stages, then shows the person the finished app
with their choices applied before handing coordination to its crew. The person
gives the repository to their own agent and says they want their own harness;
the agent interviews them, starts from the published myharness source and edits
only what their answers change. This section owns the
questions asked before anything is installed, the interview pages, their order
and defaults, the stages and their gates, the interview record, the display
name and the Plain bot's name, plus the final shortcut and icon steps. Each
choice section owns its own question and
default; [host](host.md) and [VM](vm.md) own what the host step installs;
[app build](app-build.md) and [app pairing](app-pairing.md) own the app steps.

## Required behaviour

- **R1 — Before anything is installed.** The person's agent on the Mac first
  states, in a few lines, what the harness needs: an Apple Silicon Mac,
  VS Code with Microsoft's Remote - SSH extension (`ms-vscode-remote.remote-ssh`,
  installed separately) to open the bots' files, isolation from the computer
  the person works on, and for the supplied VM its
  memory row for this Mac and a disk file that grows to at most 100 GiB
  ([VM](vm.md) R3). It then asks, in chat, the host-step questions:
  1. `power`: how the bots will be powered: Claude models through Claude Code
     on the person's own login, OpenAI models through Pi signed in with
     ChatGPT, or an API key for a named provider through Pi; one or more. The
     default is both engines: Claude Code for Anthropic models on the person's
     own Claude login and Pi for OpenAI models signed in with ChatGPT, so the
     person can use either family. BYOH still gives no advice between a
     subscription and an API key: either route can be replaced by an
     API key for a named provider through Pi. The answer selects the adapter
     sections ([engine contract](engine-contract.md)) and the terms wording
     their sections own.
  2. `host`: the supplied VM (default) or a Linux machine of the person's own,
     given by its two SSH names ([host](host.md) R3).
  3. `disk_layout` (supplied VM only): one disk (default) or a separate data
     disk, asked only after the trade-off in [VM](vm.md) R4 is explained,
     because the layout is fixed at creation.
  4. `prevent_sleep` (supplied VM only): macOS's prevent-sleep setting on the
     power adapter, pre-selected ([VM](vm.md) R8).

  For the supplied VM the host step also writes the SSH names file and its one
  `Include` line ([VM](vm.md) R5).

  Before page one the record (R5) holds these answers and both SSH names, and
  no credential travels with them; how they reach the host is the person's
  agent's choice.

  Every question shows its default and "go with the defaults" answers all four
  at once. Nothing from the repository runs on the Mac
  except the pinned host step ([VM](vm.md) R2).
- **R2 — Handoff.** When the environment check is green ([host](host.md) R10),
  the agent prints the command that opens a terminal on the host as the bot
  user (`ssh myharness-ssh` for the supplied VM, otherwise the bot SSH name). The
  person signs in there with each engine they chose, using its own sign-in
  ([engine Pi](engine-pi.md), [engine Claude Code](engine-claude-code.md)), and
  starts their agent there with the repository at its pinned tag.
  The pinned tag is the release named in the top-level README. From then on
  the interview, the build and the first chat happen in the host. The agent follows
  the [builder instructions](../builder.md): this blueprint release names the
  myharness source release to clone into `~/myharness-src`, keeping its history.
  The complete starting feature set is retained until interview choices remove
  unwanted features. With defaults, change no source beyond the required names
  and installation customization. Before building, that agent reads the pinned blueprint's [verification skill](../verify/SKILL.md)
  and uses its isolated kit/evidence workflow at the build stages. The suite
  remains the only pass/fail gate for behaviour. The [UI specifications](../ui-specifications/README.md)
  are the separate visual completion requirement, as [the spec index](README.md#what-done-means)
  explains; this adds no stage or real-login permission.
- **R3 — Interview pages.** The interview runs on Lavish pages served from the
  host, through `npx -y lavish-axi@<pinned version>` with its usage data turned
  off, on port 4388, so the page opens in the Mac
  browser at `http://127.0.0.1:4388/...`. For an own host the agent first gives
  the person a one-time forward for that port (`ssh -N -L
  127.0.0.1:4388:127.0.0.1:4388 <bot name>`). An interview page asks four or five
  questions, each with its default visible and a "Go with the defaults" action
  for the whole page. There are two interview pages, followed at the end by the
  finishing page (R11):
  1. Page one, before the first chat: `display_name`, `plain_name` (R6),
     `model`, asked as "Which model should Firstmate run on?", and for the
     supplied VM `vm_memory`, the [VM](vm.md) R3 table with this Mac's row
     selected. Choosing another row gives the person the exact Mac commands to
     run (stop, edit memory, start), because that change happens on the Mac.
     The agent first records page one (R5, `progress` `interview-1`) and only
     then shows those commands, saying that after the restart the person starts
     the agent again in the host and onboarding resumes (R8).
  2. Page two, after the agent proves the UI but before the person sees their
     app (R4): the release-one choices
     in this order, each worded and defaulted by its own section:
     [look and palette](look-and-palette.md), [window behaviour](window-behaviour.md),
     [desktop notifications](desktop-notifications.md),
     [conversation export](conversation-export.md) and [VM backup](vm-backup.md),
     with their follow-up questions. Only choice features the release ships are
     offered; the phone companion is not. Shortcuts are tried and adjusted
     at the end (R11), not offered here as a removal choice.

  The `model` question says that every starter bot gets the same model and any
  bot can be changed later in the [model picker](model-picker.md). Read the
  maintainer-owned [frontier models file](../frontier-models.md) before naming
  any model as a default or an option: only names in that file may be suggested.
  Do not infer current models from the agent's training, an engine's saved
  settings or labels in gallery screenshots. BYOH suggests an intelligent
  frontier model that communicates well, because Firstmate and Bot Maker give
  the most leverage and extra intelligence there pays off most.

  The default is explicit, not an unset model following the engine's native
  default. Use the per-engine default named in the frontier models file:
  Pi's when Pi is selected (including both engines), Claude Code's for a
  Claude-only build. Resolve that display name against the selected engines'
  runtime model catalog and the person's chosen provider/account route. Use only a uniquely
  resolved, available model id; never invent an API id. If the default cannot
  be resolved uniquely or is unavailable on that route, stop and ask the person
  rather than silently substituting an old or unlisted default. Record the
  resolved selection as `model` in R5, including when defaulted, and set it
  explicitly on all four starter bots before first chat. This onboarding
  selection does not change engine contract R1 for other bots with no model.

  Keep the question open-ended, not a full model list. A person's explicit
  request for an unlisted model is allowed; the file restricts the agent's
  suggestions and defaults, not the person's own choice. If their named model
  maps to exactly one available model on the selected route, use it. If it is
  ambiguous, ask for clarification without offering unlisted candidates as
  model options; if unavailable, explain that and ask for another choice.

  Page two's look question offers **Instrument, Lab, Dusk, Paper**, in that
  order, using the [choice-page template](../ui-specifications/choice/index.html).
  Every look has a full live UI sample in the fixed shell and a row showing
  both palettes, type and the four starter marks. Instrument starts selected,
  with the [gallery screenshots](../screenshots/README.md), including
  [dark](../screenshots/hero.png) and [light](../screenshots/main-chat-light.png)
  conversations. Match system/Dark/Light and Still/Motion toggles let the person
  compare; reduced motion disables Motion. Viewing is not choosing. The person
  may choose a row or ask for changes. “Something else?” is describe-your-own
  only, with no Mix or per-row Preview. Proposals cover colour, type, corner
  radius, rule/shadow strength, the seven presentation settings in look-and-palette
  R2, motion and mark drawing without moving a box;
  aim for nothing annoying in 90 days of daily use. Iterate as
  [look and palette](look-and-palette.md) R1 says, never with pictures of the
  person's own app. The other four choices remain plain questions on that
  same page. Both pages have the R10 progress line as their header. Present
  look screenshots at full content width with full-size opening as R1 requires.

  Before giving the person a link to any interview or finishing page, including a revised
  look proposal or shortcut map, the agent checks the actual page it will serve:
  - Syntax-check every executable script, including inline scripts, event
    handlers and any loaded script files, with a JavaScript parser appropriate
    to its script/module context. Refuse raw non-ASCII characters in those
    scripts, including U+2028 and U+2029; encode needed characters with ASCII
    escapes instead. This restricts script source only, not visible prose or
    the Unicode names R6 accepts; do not strip or reject those names.
  - Load the served page in a real browser engine, inspect its console and
    script/load errors, and click-test its controls. Check name validation,
    defaults, choice selection, screenshots and full-size opening, and
    submission/confirmation on disposable form state without recording test
    answers as the person's choices. Static inspection alone is not a click
    test. Fix failures and repeat both checks on the corrected page before
    sharing its link.

  If a shared page later misbehaves, inspect the served page itself, its
  scripts, console and submission response first. Do not blame the person's
  browser or duplicate tabs without evidence from that diagnosis.

  If the page cannot be served, the agent asks the same questions in chat with
  the same defaults and records the answers the same way. For the look, the
  person may explicitly accept the default-look option named Instrument only
  alongside the gallery screenshots. If no such visual can be presented,
  or the person wants a custom look, look selection waits until Lavish works;
  chat fallback never substitutes screenshots of the person's app.
- **R4 — Stages and gates.** Onboarding moves through these states in order;
  each state is entered only when the previous one's proof passes, and a
  failure stays in its state with what failed named. After recording each
  passed proof, proceed to the next state autonomously in the same working
  turn. Do not end a turn merely to announce the next stage, ask for a
  go-ahead at a stage boundary, or wait for the person to say "continue".
  Narrate under R10 while doing the work, not instead of doing it. Diagnose,
  fix and retry failed proofs without skipping them; ask only when the person
  is genuinely needed or a blocker cannot be resolved without their input.

  Person-needed boundaries are the host-step answers and any required Mac
  approval, the host handoff/sign-ins, page one (and a chosen VM-memory
  stop/edit/start), stage 3's explicit real-login go-ahead, page two and look
  acceptance, the person-run rebuild and pairing lines, opening the app and
  confirming connection/first use, Mac-only checks, the final shortcut and icon
  choices (R11), and choosing whether to create the bots' GitHub account (and its account/credential steps if chosen).
  These do not authorize extra real turns, installation or deployment by the
  agent. Agent-only build, mock, messaging, UI and keeper sign-on/scout work
  needs no extra permission between stages. The ordered states are:
  1. `host-step`: R1 answered.
  2. `host-ready`: the host exists and the environment check is green.
  3. `handoff`: R2 done; the agent runs in the host.
  4. `interview-1`: page one answered.
  5. `stage-1-daemon`: the built daemon starts on an isolated instance and
     answers health ([verifiability](verifiability.md)).
  6. `stage-2-mock-chat`: install the starter from the retained BYOH checkout
     with `myharness init --starter /absolute/path/to/BYOH/starter` into the
     selected home; preserve existing files on a resumed setup. Configure the
     selected engines/models and Plain name as required above. The Plain bot
     answers through each selected adapter against the mock model ([starter bots](starter-bots.md) R6).
  7. `stage-3-real-login`: one real turn per selected engine on the person's
     own login, with the person's go-ahead; from here the environment check treats logins as
     required.
  8. `stage-4-messaging`: Firstmate reaches its two crew members and receives
     their replies on the mock model.
  9. `stage-5-ui`: the real app runs on the host's virtual display. Its
     screenshots and other UI evidence are the agent's own proof, not shown to
     the person, including on a failure.
  10. `interview-2`: page two answered, including an accepted look from Lavish
      mockups or explicit acceptance of the pictured default-look option (R3).
  11. `choices-applied`: the setup agent applies the page-two choices in
      `~/myharness-src`, removing declined features and proves the resulting build with the suite. The
      person's app is still not shown to them.
  12. `first-install`: the person pastes the rebuild line ([app build](app-build.md)
      R2); the live daemon runs and the finished app, with choices applied, is
      in `~/Applications`. This is the one initial installation, not an
      installation of defaults followed by another for choices. On this first
      onboarding the line omits the final app-open step; the app stays closed
      until pairing is complete and `first-use` begins (app build R5).
  13. `paired`: the setup agent prints the unchanged pairing line ([app
      pairing](app-pairing.md) R2), with the bot SSH name filled in, and the
      person runs it in Terminal while the app stays closed. The copy succeeds
      and the local token file meets app pairing R3; no token enters the record
      or evidence. Connection is verified when the app opens in `first-use`.
  14. `first-use`: the setup agent tells the person to open the installed app
      after pairing and confirm that it is `connected`; the person opens it
      and reports that confirmation. The person's first window is the finished app with their choices applied.
      They switch to Firstmate under R9, chat and
      see work done. Present the choices' Mac checks here; what the host cannot
      prove stays `mac-pending` until answered.
  15. `keeper-ready`: Firstmate's first job after the switch is to task Bot
      Maker to sign on a harness keeper for `~/myharness-src` from the crewmate
      template. Show the person the brief, overlap check, files and live check
      as they happen. The keeper owns the source from then on and completes
      its small first task: a read-only scout/handover audit of the record and
      source, identifying source/build/test entry points and chosen features,
      running existing safe local checks and reporting the source map plus
      one next-maintenance recommendation to Firstmate. No edits, pull request,
      installation, real-login turn or deploy belongs to this task
      ([starter bots](starter-bots.md) R7).
  16. `bot-account`: the bots' own GitHub account (R7), done or deferred.
  17. `done`: the finishing steps (R11) are accepted.
- **R5 — The interview record.** Answers live in `interview.json` at the root of
  the harness source repository ([app build](app-build.md) R1) and are
  committed with it, so every build uses the answers of its own commit. It is
  UTF-8 JSON, written whole through a temporary file and a rename:
  `{"schema": 1, "progress": "<R4 state>", "answers": {"<id>": <value>},
  "defaulted": ["<id>", ...]}`, where `progress` is the last state passed and
  `defaulted` lists answers taken by default. The ids are those in R1 and R3
  and the ids the choice sections give their questions; the bot and admin SSH
  names are recorded under `host`. The host-step answers and both SSH names
  are in the record before page one (R1). The record holds no credential,
  token or key. Settings that a section stores elsewhere stay there (for
  example `notify` in `myharness.toml`).
- **R6 — Names.** `display_name` is the name the person gives their harness,
  shown throughout the app and as its localized name in Finder, Spotlight and
  Launchpad, never a command or path; the bundle file stays `myharness.app`
  ([app build](app-build.md) R4). Its default is `My Harness`. `plain_name` is
  the display name of the Plain bot, whose id stays `plain`; its default is
  `Plain` ([starter bots](starter-bots.md) R1). Both are accepted when, after trimming
  leading and trailing white space, they hold 1 to 64 characters with no
  control character or line break. An invalid value keeps the page open with
  the reason beside the field and every other answer kept; nothing is written
  until the page is valid. The plain name is written as the Plain bot's
  `bot.toml` `name`, escaped as a TOML string. A later change of the display
  name is a record change and a rebuild; a later change of the Plain bot's name is an
  ordinary bot edit ([config editors](config-editors.md)).
- **R7 — The bots' own GitHub account.** The agent offers to guide the person
  through creating the bots' account: one machine account the person is
  responsible for, using their inbox through a plus address, two-factor
  authentication with an authenticator app, fine-grained tokens scoped to the
  person's chosen repositories, and a profile saying it is an automation account
  they operate; the token is entered on the host with the GitHub CLI as the bot
  user. The default is to do it later, when a bot first needs GitHub; the agent
  says how to ask for it then.
- **R8 — Resuming.** Running onboarding again with an existing record offers
  the recorded answers as the defaults, starts at the first state after
  `progress`, and never resets a home or renames a bot
  ([starter bots](starter-bots.md) E1).


- **R9 — Switch to the harness.** At entry to `first-use` the live daemon is
  running, the app is installed and paired, and the suite is green on that
  build. Only now, after the pairing line has succeeded, the setup agent tells
  the person to open the installed app on the Mac and confirm `connected`.
  The person opens it and reports that confirmation before the switch; the
  setup agent running in the host does not claim to open the desktop app on the Mac itself. A failure
  names the failed proof and does not advance recorded progress. The setup
  agent plainly says it is time to switch from that agent to
  the person's own harness. It prints a complete first message for
  the person to paste to Firstmate in the app, with no unfilled placeholders:
  ask Firstmate to read `~/myharness-src/interview.json`, establish the recorded
  answers and progress, and lead the remaining onboarding from there. The
  message also names the absolute path of the blueprint folder. Firstmate
  writes that path as one MEMORY.md line the first time it reads it, so a
  later R8 resume can find the spec without a new interview field. Both SSH
  names are read from `host` in the interview record, not installed into the
  charter. This is a person message, not a new command or daemon endpoint.
  Read Firstmate's
  address from the [starter table](starter-bots.md) R1.
  The setup agent gives concrete instructions for returning to that existing
  agent on the host; it stays installed. The earlier R2 Mac-to-host handoff is
  not this later switch of coordination point.

  Firstmate uses its seeded resume skill ([starter bots](starter-bots.md) R7)
  to read R5's record rather than ask the person to repeat completed questions
  or pretend its minimal charter contains the answers. Its first reply proves
  that context by identifying actual recorded answers, the last passed state
  and the next unpassed state, opening with the R10 progress line and plain
  what/why narration. First-use work and the remaining gates still
  need their R4 proof; neither a greeting nor the switch alone advances them.
  From this switch onward, the agent in R7 and R8 is Firstmate inside the
  harness. Page two and its choice build are already complete. Firstmate's
  first job is the `keeper-ready` sign-on and scout task (R4); it then leads
  the bots' GitHub account and the finishing steps (R11). Firstmate narrates each
  step under R10. The sign-on
  brief includes the absolute blueprint path and its `verify/SKILL.md`. The
  keeper records that skill path in its project context and uses it for later
  harness changes without a duplicate skill installation or a new gate.
  Resume remains R8's first state after recorded progress; no new interview
  field, reset, privilege or automatic deploy is introduced.

- **R10 — Explain the journey.** From R1 on the Mac through `done`, the setup
  agent, then Firstmate after R9, treats the person as an intern on their first
  day, with no assumed knowledge of BYOH. Every step message opens with the
  plain-text progress line below, followed by one or two plain lines saying
  what is happening now and why it matters to the person. Use it in chat and
  as the header on all Lavish pages, including finishing and look iterations and on
  failure/resume messages. Firstmate's first reply after the switch also opens
  this way ([starter bots](starter-bots.md) R7). These updates do not end the
  working turn at agent-only stage boundaries (R4).

  Whenever handing the person a command or a name, say in plain words what
  the command does, where they run it, what it touches, and what each name
  refers to. Do this beside the command even if its components were introduced
  earlier; the first-mention-only glossary rule below does not remove these
  explanations. Never pass through a bare "next command" from tool output.
  For the supplied VM, explain that `myharness-vm` is the Lima VM instance,
  while `myharness-ssh` in `ssh myharness-ssh` is the SSH name connecting as the bot
  user `myharness-user` inside that VM, and `myharness-admin-ssh` connects as its admin account.
  The bare `myharness` command runs the harness CLI; it is not a Lima instance
  name. A person's chosen display name labels their app, not an SSH connection.
  For example, alongside `ssh myharness-ssh`, say: "Run this in Terminal on your
  Mac to open a shell as the bot user in your VM. Here myharness-ssh is the SSH
  connection name; the Lima VM itself is named myharness-vm."
  Explain the effects and names in the rebuild and pairing lines as well,
  without exposing the token. For an own host, use the actual recorded names
  and explain their roles rather than substituting the supplied VM names.

  For example, after `stage-3-real-login` has passed:
  `▓▓▓▓▓▓▓░░░░░░░░░░ 41% · step 7 of 17 · now: checking the crew can talk · next: proving the window`.
  The number of completed steps is the one-based index of the last passed R4
  state, taken from the existing record's `progress`; percent is that index
  divided by 17, times 100, rounded to the nearest integer. Use 17 character
  cells, one filled per passed state. Before `host-step` passes there is no
  passed state: show 0%, step 0 of 17, and empty cells, without creating a new
  record state. At `done` show 100%, step 17 of 17, all cells filled, and
  `now: setup complete · next: use your harness`. Otherwise `now` names the
  next unpassed state in plain words and `next` the one after it. While working
  on `done`, use `next: use your harness`. A failed proof or interrupted stage
  does not advance the bar. Derive it again on resume; add no field, counter or
  separate progress store to the interview record.

  Introduce each glossary component at its listed R4 state, using its
  one-sentence explanation at first mention. Do not re-explain it later.
  On resume or after the R9 switch, a term whose introduction state has passed
  according to the record's `progress` counts as already explained; derive
  that set from this table, not from shared conversation context or a new
  record field. Re-explaining a term once after an interruption within its own
  introduction state is acceptable. Whenever the default-look option named
  Instrument is offered, name it as an option and show its gallery screenshots
  alongside it; do not assume the person knows that name.

  | Component | Introduction state | First-mention explanation |
  | --- | --- | --- |
  | BYOH | `host-step` | BYOH is the blueprint your agent uses to build and check your own bot workspace. |
  | Harness | `host-step` | Your harness is the workspace where you talk to bots and see the work they do. |
  | Setup agent | `host-step` | Your setup agent is the coding assistant building your harness before its own crew takes over. |
  | Lima | `host-step` | Lima runs the separate Linux computer inside your Mac so the bots do not work in your personal files. |
  | VM | `host-step` | A virtual machine, or VM, is that separate computer inside your Mac, keeping the bots' workspace apart from yours. |
  | Host | `host-step` | The host is the Linux computer running your bots, either our VM or a separate machine you provide. |
  | SSH | `host-step` | SSH is the secure connection your Mac uses to reach that host without exposing the harness to the network. |
  | Daemon | `stage-1-daemon` | The daemon is the background program that keeps your bots, conversations and messages running on the host. |
  | App | `stage-5-ui` | The desktop app is your window into the harness, connecting your Mac to the daemon on the host. |
  | Engine | `host-step` | An engine is the program that connects a bot to its chosen AI model. |
  | Model | `host-step` | A model is the AI doing a bot's thinking and writing, which you can change for each bot later. |
  | Pi | `host-step` | Pi is an engine that connects your bots to OpenAI models or a provider you choose with an API key. |
  | Claude Code | `host-step` | Claude Code is the official engine connecting your bots to Claude on your own login. |
  | Mock model | `stage-2-mock-chat` | The mock model gives scripted replies for safe repeatable checks, without using your real AI account. |
  | Lavish | `interview-1` | Lavish shows the interview as pages in your browser so you can choose comfortably. |
  | Firstmate | `interview-1` | Firstmate is the bot you talk to for coordinating work and getting the right bot to do it. |
  | Bot Maker | `interview-1` | Bot Maker creates and maintains bots so you can add a helper without wiring it up yourself. |
  | Code Reviewer | `stage-4-messaging` | Code Reviewer checks proposed source changes for defects before you decide whether to accept them. |
  | Plain bot | `interview-1` | Your Plain bot answers quick questions and searches the web without managing projects or tasks. |
  | Harness keeper | `keeper-ready` | Your harness keeper will be the bot that owns your harness source and handles its future maintenance. |
  | Interview record | `host-step` | The interview record saves your choices and completed steps so setup can resume without asking everything again. |
  | Suite | `handoff` | The conformance suite is the set of checks that decides whether your built harness meets the blueprint. |
  | Verification kit | `handoff` | The verification kit gathers screenshots and other evidence from a separate test instance so your agent can inspect its work. |
  | Virtual display | `stage-5-ui` | The virtual display lets your agent run and inspect the app on the host without showing you an unfinished window. |
  | Palette | `interview-2` | A palette is the set of colours used throughout the app; a look adds optional typefaces, corner radius, rule/shadow strength, icon family/style, status-indicator shape, callout style, in-flow/floating surface material, button style, selected/hover style and tag style, motion and bot-mark drawing without moving a box or changing how the app works. |
  | Instrument option | `interview-2` | Instrument is the name of the default-look option pictured in the gallery, which you can keep or use as a starting point. |
  | Mockup | `interview-2` | A mockup is a fixed example of the app shell used to compare colour, type, motion and marks, with a short recording or animated preview allowed for motion, not a picture of your own unfinished app. |
  | Pairing | `paired` | Pairing gives the desktop app the owner token it needs to access your daemon without exposing it to other pages. |
  | Owner token | `paired` | The owner token is the secret your app uses to prove it may access the daemon, so it is never put in your interview record. |
  | GitHub | `bot-account` | GitHub stores source and proposed changes, and a separate bot account lets you grant and revoke the bots' access independently of your own. |
  | Pull request | `keeper-ready` | A pull request presents a proposed source change for review before you approve merging it. |
  | Rebuild line | `first-install` | The rebuild line is the command you choose to run to build and install an approved version of your harness. |

- **R11 — Finish with shortcuts and the app icon.** At the end of the build,
  after the app is running and the crew is ready, Firstmate and the harness
  keeper complete these steps before recording `done`:
  1. Show the build's actual Mac keyboard shortcut map on a Lavish page, with
     each key's action and applicable context. Derive it from
     `packages/app/src/keyboard.ts` and related handlers in the person's source;
     do not promise the same action in every pane or text field. The person
     tries the shortcuts in the running app and asks for changes on that page.
     The agent applies the requested source edits, proves the affected behaviour,
     and updates the page to match. Rebuild through [app build](app-build.md)
     when needed and repeat until the person accepts the map. Keeping the
     current shortcuts is the default; no in-app remapping feature is required.
  2. Ask the person to keep the current app icon (default), choose an icon or
     describe one. For a change, produce it with the existing generator in
     `packages/app/icon/build.ts` and `npm run icon` in the source root on the
     Linux host. Follow that folder's README: plain `npm ci` supplies the locked
     Electron rasterizer, and the host needs `xvfb-run` and `xauth` (included in
     the supplied VM). Customize the paired app's host artwork, not just the
     other logo; keep the generator and generated assets together. Show the
     icon and apply requested revisions. Rebuild and install only through the
     usual person-approved app-build and Mac signature-verification flow, then
     have the person confirm the chosen icon in the installed app.

  These are finishing edits to the existing source, not new app settings. An
  accepted default needs no source change. A rebuild here updates the already
  paired app; it does not repeat the initial installation or pairing. The R3
  page checks, serving route and chat fallback apply to this finishing page too.
  While these steps are unfinished, keep the last passed R4 state in the record;
  no new record field or state is needed. Mark `done` only after both are accepted.

## States

```mermaid
---
title: "Onboarding stages and gates"
---
stateDiagram-v2
  state "Legend" as legend {
    lg0: on the Mac
    lg1: setup and page one
    lg2: build stages
    lg3: choices before the app
    lg4: the app
    lg5: after first use
  }
  class lg0 tan
  class lg1 purple
  class lg2 blue
  class lg3 purple
  class lg4 teal
  class lg5 orange
  s0: host-step
  s1: host-ready
  s2: handoff
  s3: interview-1, VM stopped for the memory change
  s4: interview-1
  s5: stage-1-daemon
  s6: stage-2-mock-chat
  s7: stage-3-real-login
  s8: stage-4-messaging
  s9: stage-5-ui
  s10: interview-2
  s11: choices-applied
  s12: first-install
  s13: paired
  s14: first-use
  s15: keeper-ready
  s16: bot-account
  s17: done
  [*] --> s0
  s0 --> s1: the host exists and its check is green
  s1 --> s2: you sign in on the host and start your agent there
  s2 --> s3: you answer page one with another memory row, then run the Mac commands
  s2 --> s4: you answer page one
  s3 --> s4: the VM starts and onboarding resumes
  s4 --> s5: the built daemon answers health
  s5 --> s6: the Plain bot answers on the mock
  s6 --> s7: one real turn per engine, with your go-ahead
  s7 --> s8: Firstmate reaches its crew on the mock
  s8 --> s9: the agent proves the window privately
  s9 --> s10: you choose on Lavish mockups and answer page two
  s10 --> s11: the setup agent builds and proves your choices
  s11 --> s12: you paste the one initial rebuild line
  s12 --> s13: you pair in Terminal while the app stays closed
  s13 --> s14: you open the finished app, report connected, switch to Firstmate and chat
  s14 --> s15: Bot Maker signs on the keeper, which reports its scout
  s15 --> s16: the bots' GitHub account is done or deferred
  s16 --> s17: you accept the shortcut map and app icon
  class s0 tan
  class s1 purple
  class s2 purple
  class s3 purple
  class s4 purple
  class s5 blue
  class s6 blue
  class s7 blue
  class s8 blue
  class s9 blue
  class s10 purple
  class s11 purple
  class s12 teal
  class s13 teal
  class s14 teal
  class s15 orange
  class s16 orange
  class s17 orange
  classDef blue fill:#c3e0ff,color:#1c1c1c
  classDef orange fill:#f0d3bf,color:#1c1c1c
  classDef purple fill:#e3d5ff,color:#1c1c1c
  classDef tan fill:#e5d9ce,color:#1c1c1c
  classDef teal fill:#bfe3df,color:#1c1c1c
```

The supplied VM. The chart hides only the completed-state self-loop. A failed
stage proof stays in its state (R4), so it has no
arrow; on an own host there is no memory change.

## Controls

Not applicable; the interview adds no dedicated app controls. It uses Lavish
pages and chat: the setup agent's, then Firstmate's in the app from R9.

## Edge cases

- **E1 — Invalid name.** A harness or Plain bot display name that is empty after trimming,
  longer than 64 characters or holding a control character is refused with the
  reason, and the person retries on the same page.
- **E2 — Stopping midway.** The record keeps `progress` and the answers so far;
  nothing half-written is left in place of the record.
- **E3 — Host check fails.** An own host that fails the capability check stops
  the setup at `host-step`; the agent offers the supplied VM and never installs
  the harness on the Mac ([host](host.md) E2).
- **E4 — A stage fails.** A failed stage proof stops onboarding in that state,
  names the failed proof and does not skip ahead. Before `first-use`, all
  real-app UI evidence stays agent-only, including on failure; the person gets
  a plain failure summary, not screenshots or other views of their app.
- **E5 — The power answer changes later.** A changed `power` answer changes
  which adapter sections apply; keys of an adapter no longer chosen stop being
  valid configuration ([bots](bots.md) R2), and the change takes effect through
  a rebuild.
- **E6 — Defaults all the way.** The all-defaults path produces both engines
  (Claude Code on the person's Claude login, Pi signed in with ChatGPT), the
  supplied VM with one disk and prevent-sleep on, the display name
  `My Harness`, the Plain bot named `Plain`, the explicit listed starter
  model for the selected route (R3), this Mac's memory row, every choice at
  its section's default and the GitHub
  account deferred. Both engines then need their sign-in before
  `stage-3-real-login`.

| Id | Given | When | Expect |
| --- | --- | --- | --- |
| **T1 — Host answers precede page one** | Host-step answers and both SSH names, no credentials, handed from Mac to host | Before showing page one, inspect the source-root interview record | Record R1 answers and both SSH names in R5 interview.json before page one. Preserve the outcome without requiring a particular transport file/mechanism or sending a credential (R1, R5). |
| **T2 — Memory restart keeps page one** | Supplied VM and page-one answers selecting a different memory row | Before Mac commands, read record; restart as instructed and resume | Keep page one with progress interview-1 before showing stop/edit/start commands. After restart offer recorded defaults and resume at stage-1-daemon, without losing answers/resetting a home (R3, R5, R8). |
| **T3 — Real login is not mock proof** | Each selected engine installed on the chosen host and the person's go-ahead | Prove stage-3-real-login in the real-host rehearsal | One real turn per selected engine uses the person's own native login under adapter terms; do not pass the stage on a mock turn or absent go-ahead. Keep credential/token bytes out of the record/evidence, and a failed proof stays in its stage (R4, R5, E4; [engine Pi](engine-pi.md) R5, R6; [Claude Code](engine-claude-code.md) R6, R7). |
| **T4 — First use switches the coordinator** | Live daemon, installed/paired app, suite green on this build and R5 record | Setup agent gives the hand-over, then the person sends the complete first message to Firstmate | State the switch plainly, give the ready-to-send record/resume request and return-to-setup instructions. Firstmate's seeded skill reads actual answers/progress and first reply proves context/next state. Page two and choices precede the one install and pairing. Complete first-use proof, then keeper sign-on/scout and account inside the harness, preserving R8 resume and all gates (R4, R5, R8, R9; [starter bots](starter-bots.md) R7). |
| **T5 — Narration and progress follow the record** | R1 through done, all Lavish pages and an R9 hand-over/resume | Observe step messages, a failure and a resume in the real-host rehearsal | Open with the plain-text R10 bar and one or two what/why lines; introduce components at their glossary states and derive already-explained terms from progress on resume/switch, with no shared-conversation assumption; one repeat after interruption within the term's own introduction state is acceptable. Show 0/17 before any pass, 7/17 = 41%, and 17/17 = 100%; failure does not advance progress and resume derives it from the record. Firstmate's first reply has the bar; no new record field or progress store (R4, R5, R8–R10). |
| **T6 — First sight is the finished app** | UI stage complete, page two not yet answered | Choose a look, build choices, install once, pair and enter first-use | Keep all actual-app UI evidence agent-only until first-use, failures included. Page two offers Instrument, Lab, Dusk and Paper from the choice-page template, each with a full live sample in the fixed shell; Instrument starts selected with the gallery screenshots; iterate on look proposals without pictures of the person's own app; other choices stay plain questions. If Lavish fails, explicitly accept the default-look option named Instrument alongside the gallery screenshots, or wait for Lavish. Build choices before the sole initial install. The build passes the UI checks on every page beside the suite, a blocking completion requirement that adds no stage; keep the app closed through pairing, then have the person open it at first-use and report connected. The person's first app view has their accepted choices, and the UI check result is shown to them then (R2, R3, R4, R9, E4; [look and palette](look-and-palette.md) R1). |

Proof: `suite/onboarding.mjs` holds the mock stage smokes: daemon health against its discovery file; the Plain bot installed and answering through each selected engine; the installed starter files contain no unresolved placeholders and include NOTICE.md; the crew wired as a led team, with a round trip that records bridges; and the real app on the virtual display showing the bots tree and opening a chat. Evidence: JSON, plus PNG and the accessibility tree for the window. Stage 3 real login, the host step on a fresh Mac, the Lavish pages, narration/progress, the interview record, the first-use hand-over and finishing shortcut/icon steps are not suite cases: check them in the real-host rehearsal, where Mac items stay mac-pending until answered.
