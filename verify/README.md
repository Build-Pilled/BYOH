# Verification kit

One kit serves the conformance suite and the verification skill. It starts an
isolated copy of a harness with a scripted model, and it drives the real app
window by role and accessible name. It needs Node at the exact version in
`pins.json`, Xvfb, and no npm package. Spec: [verifiability](../spec/verifiability.md).

**Coding agents:** read [the verification skill](SKILL.md) before the host-side
build and for later harness changes. It covers isolation, the drive loop,
evidence and reporting; this page is the command reference. Read it directly
from the pinned blueprint checkout, with no separate skill installation.

| File | What it is |
| --- | --- |
| `SKILL.md` | Instructions for the setup agent and permanent harness keeper, using this same kit. |
| `kit.mjs` | CLI and library: one run directory, the daemon on a free port, the engines pointed at the mock, the app on a private virtual screen, cleanup. |
| `native-targets.mjs`, `native-targets-main.cjs` | Run-owned native launch capture for the bot-menu and chat-link target cases. The real Electron app runs with OS handlers held and deterministic editor transport. |
| `driver.mjs` | The window driver. Controls are found in Chromium's accessibility tree, clicks are hit-tested, input is real. |
| `mock-model.mjs` | One server, two wire formats (OpenAI for Pi, Anthropic for Claude Code), one set of directives. Its header lists them. |
| `fixtures/` | Two scripted replies for `MOCK_REPLY`: callouts and a table. |
| `test/selftest.mjs` | The kit's own test, against `test/stub`, a stub of the harness contract. |
| `test/ui-suite/` | A stub harness, page and `ui-map.json` for proving the window cases of `suite/ui-shell.mjs`; an `app` argument `--mutant=<name>` after `app/main.cjs` breaks one rule on purpose (`fixed-composer`, `no-cap`, `no-reserve`, `tools-expanded`). |

## Check the kit itself

```sh
node verify/test/selftest.mjs
node --test verify/test/removal.mjs
```

It copies the committed tree into a fresh directory with nothing installed and runs
every check there. The first run fetches the pinned Electron into `BYOH_KIT_CACHE`
(default `~/.cache/myharness-kit`). A missing prerequisite fails; nothing is skipped.

## Commands

```sh
node verify/kit.mjs doctor --env                 # host prerequisites, one fix line per failure
node verify/kit.mjs up --harness descriptor.json [--engines pi,claude] [--models N]
                                                 # prints READY with the run directory; both engines by default,
                                                 # and a chosen engine that is not installed fails
node verify/kit.mjs doctor                       # identity and isolation checks of the run
node verify/kit.mjs cli <args>                   # the harness CLI against this run
node verify/kit.mjs api GET /health              # authenticated API call
node verify/kit.mjs engine claude -p "hello"     # the configured engine command, on the mock
node verify/kit.mjs mock [reset]                 # what the model received (second read), or empty it
node verify/kit.mjs app                          # Xvfb + the app, with a loopback testing connection
node verify/kit.mjs ui click button "Send"       # verbs: see the header of driver.mjs
node verify/kit.mjs ui-check /abs/ui-plan.mjs --evidence /abs/new-dir [--sample]   # appearance checks C1-C5; see ui-specifications/checks/README.md
node verify/kit.mjs run scenario.mjs --harness descriptor.json [--engines pi,claude] [--only <case>] [--keep-at <case>] [--evidence <dir>]
                                                 # --engines as for up
node verify/kit.mjs down [--evidence <dir>]      # stop this run, keep its logs, remove its directory
```

### Window commands

All are `node verify/kit.mjs ui --run <dir> <verb> ...`. Names are exact;
`/regex/` matches dynamic names. Multiple matches fail; `--in <role> <name>`
scopes `click` and `hover` to a container. `eval` is for read-only capture,
not for acting on the app.

| Verb and arguments | Result |
| --- | --- |
| `click` / `hover <role> <name> [--in <role> <name>]` | Real pointer input; clicks are hit-tested. |
| `fill <role> <name> <text> [--append]` | Click to focus and type, replacing existing text unless appending. |
| `key <chord>` | Real key press; e.g. `Enter`, `Tab`, `Ctrl+Shift+P`, `Mod+K` (`Mod` is Ctrl on Linux). |
| `wait <role> <name> [--gone] [--state S] [--timeout ms]` | Wait for presence, absence or a state, e.g. `expanded=true`; default timeout 20000 ms. |
| `read <role> <name>` / `focus` | JSON state of a control / identity of the focused control. |
| `tree <file.json>` / `shot <file.png> [<role> <name>]` | JSON accessibility snapshot / PNG window or control screenshot. |
| `select <role> <name> [<end-role> <end-name>]` | Real mouse-drag text selection; prints selected text. |
| `scheme dark\|light` / `size <w> <h>` | Emulated colour scheme / window size. |
| `eval <js>` | Read-only capture, e.g. loaded fonts or computed style. |

For mock directives and wire endpoints, see the header of `mock-model.mjs`;
`fixtures/` contains `MOCK_REPLY` bodies.

### Run selection and descriptor

A command after `up` finds its run through `--run <dir>`, `BYOH_KIT_DIR`, or the only
run this user has up. For `cli`, `engine` and `ui`, `--run <dir>` goes first; everything
after it belongs to the tool. The descriptor is JSON:
`{"cli": [argv…], "app": [electron, app-path…], "seed": [[cli args]…], "source": "<git dir>", "uiMap": "<absolute path>"}`. `uiMap` is not read by the kit. Use the same mapping JSON as the [appearance checks'](../ui-specifications/checks/README.md) plan (keep one file, not two). The window geometry cases in `suite/ui-shell.mjs` need `composer`, `transcript`, `toolSteps` and `toolResult` for the unnamed conversation boxes; `suite/annotations.mjs` and `suite/messaging.mjs` also need `transcript` for visibility checks. The Tools geometry cases measure the named main landmark directly and need no mapping entry.
The kit appends its own flags after `app[0]`. For each chosen engine it writes a wrapper
into the run, sets `pi` and `claude` in `myharness.toml` to those wrappers, and the wrappers
point the real engine at the mock. Every process of the run (daemon, CLI, app and
engines) sees the same engine state directories (`PI_CODING_AGENT_DIR`, `CLAUDE_CONFIG_DIR`)
inside the run, so the harness can read the native transcripts its engines write. A key that already holds the bare engine name
(`pi = "pi"`, or the one-element list `pi = ["pi"]`) is replaced by the wrapper; any other
existing value is refused, so a seed never loses a setting silently. Engine versions are the harness's to pin; the kit checks
only that the binaries exist. A scenario file exports `{ section, cases: [{ id, title, run(kit) }] }`;
`--keep-at` runs the cases in order up to and including that one and leaves the instance up
for `ui`. An interrupted or failed `run` keeps the logs and the results so far in `--evidence`; a failed `up` prints the last lines of the logs in its error.

## Rules the kit keeps

- A run owns one `myharness-kit-<random>` directory under the system temporary directory. `down` removes that
  directory only after its marker file matches, and signals only processes that carry
  the run's stamp. It never uses a pattern or a process name. It refuses to delete while
  any process still holds a file in the directory.
- The kit decides from files and sockets it can read, never from another tool's text.
- A failing kit is a finding: fix it or report it. Do not route around it, and do not
  edit the kit to make a run pass. Record a local change with its reason.

UI checks: [C5 is marks-only](../ui-specifications/checks/c5-marks-only.md),
not a default-paint leak or reduced-motion check. The seven presentation
settings have no aesthetic checks; C4 contrast and C1/C2 layout purity remain.

### Temporary-directory path length

Chromium uses Unix sockets whose paths must fit the platform limit. Use a short,
unique, real temporary directory for a kit run, not a long checkout path or a
symlink alias. For example, `export TMPDIR=$(mktemp -d /tmp/myharness-verify-XXXXXX)`.
Keep `HOME` and `BYOH_KIT_CACHE` disposable too. After `down` and all runs finish,
`rmdir "$TMPDIR"` removes that one directory only if it is empty. Keep evidence
outside it; never remove other runs' directories by a name pattern.

### Native target observations

The two editor/link target cases temporarily launch the descriptor's actual
Electron app entry through `native-targets.mjs`. This changes no descriptor key
or kit command. The wrapper records `shell.openExternal`, `openPath` and
`showItemInFolder` instead of calling an OS handler. The current editor transport
adapter intercepts only the paired daemon's `POST /host/open-path` request in the
app main process and supplies deterministic no-window/connected responses. It
never discovers a real editor or invokes its CLI. Other app requests, renderer
sandboxing and paired-origin authorization remain unchanged. If a builder changes
the native editor transport, adapt this safety interceptor with it; the observed
URI is still checked against the selected editor and SSH/path contract, not the
transport's internal request sequence.

Each case uses real role/name clicks and saves PNG, accessibility JSON and the
recorded native effects. Raw transport observations are also retained in its
`*-native-targets.json` log. These checks prove the requested targets and blocked
authored schemes, not a successful browser/editor launch or real Mac integration.
The wrapper is removed from the active app command after each observation.

The programmatic driver also supports `drag(from, to)` over named controls, scoped
text selection, and `attachFiles(files, container)` for a single standard browser
file input within a named conversation. Drag/selection use real pointer events.
File upload supplies only run-owned fixtures through CDP, never a native chooser
or OS clipboard, and runs the normal input change handler. No additional kit CLI
command or descriptor key is needed. `eval` remains capture-only for these actions.
