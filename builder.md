# Build from myharness

The person gives their agent the BYOH URL. BYOH is the specification, conformance
suite and setup instructions; [myharness](https://github.com/Build-Pilled/myharness)
is the ready-to-edit source. Use **BYOH v1.4.0 with myharness v1.0.1**. The
source patch fixes Electron dependency setup; its application code is unchanged
from v1.0.0, on which these behaviour cases were proven. No live comparison with
a second app is needed.

## Start inside the isolated host

Follow [onboarding](spec/onboarding.md) in order. Explain requirements and obtain
the host answers before installing anything. The Mac runs only the pinned host
step; signing in, the interview and source work continue inside the isolated
Linux host. Do not build the harness on the Mac or run the source distribution
on the person's computer as a comparison app.

After handoff, keep the pinned BYOH checkout for the spec, kit and evidence. In
the host, clone the source release with its history intact:

```sh
git clone --branch v1.0.1 https://github.com/Build-Pilled/myharness.git ~/myharness-src
cd ~/myharness-src
git switch -c personal
```

Read its README, the variation map below, and the blueprint's
[verification skill](verify/SKILL.md). Record the interview in
`~/myharness-src/interview.json` as onboarding specifies. Keep v1.0.1 in the
source history: later source releases arrive by Git merge, with conflicts
reviewed against the person's choices and the contract. Do not flatten the
person's copy into a new root or replace their source directory to upgrade it.

## Edit only what the answers change

The published tree carries the complete starting feature set. Keep the chosen
features and remove features the interview declines; the menu selects removals,
not optional modules that must be written from nothing. For all-default answers,
make no source edits beyond the display/name and installation customization the
spec requires. Do not rename the fixed command, resource paths, environment
prefix, users or ports: only the display name and Plain bot name are chosen.

This is a reading map, not an alternative contract:

| Answer or work | Start reading in myharness | Contract |
| --- | --- | --- |
| Display name, desktop identity and Plain name | `packages/app/variants.ts`, `examples/bots/plain/`, `examples/` | [onboarding](spec/onboarding.md), [starter bots](spec/starter-bots.md), [app pairing](spec/app-pairing.md) |
| Power source, models and thinking | `packages/shared/src/engines/`, `packages/app/src/models.tsx`, `packages/app/src/panel.tsx` | [engine contract](spec/engine-contract.md), [model picker](spec/model-picker.md) |
| Supplied VM versus own host | `vm/`, `packages/app/host-build.ts`, `packages/app/electron/` | [host](spec/host.md), [VM](spec/vm.md), [app build](spec/app-build.md) |
| Other editor | `packages/app/electron/`, `packages/app/src/markdown.ts` | [app pairing](spec/app-pairing.md) R9, [shell](spec/ui-shell.md) R6 |
| Look and palette | `packages/app/src/styles.css`, `packages/app/src/config.tsx`, `packages/app/src/ui.tsx` | [look](spec/look-and-palette.md), [UI specifications](ui-specifications/README.md) |
| Window/login behaviour or notifications | `packages/app/electron/host-main.ts`, `packages/app/host-build.ts` | [window behaviour](spec/window-behaviour.md), [notifications](spec/desktop-notifications.md) |
| Conversation export | `packages/app/src/save-conversation.tsx`, `packages/app/src/conversation-export.ts`, `packages/app/electron/save-conversation.ts` | [conversation export](spec/conversation-export.md) |
| VM backup | `vm/` and host-step setup | [VM backup](spec/vm-backup.md) |
| Starter crew, tasks and keeper sign-on | `examples/`, `packages/cli/src/local.ts` | [starter bots](spec/starter-bots.md), [tasks](spec/tasks.md), [onboarding](spec/onboarding.md) |

A different power source, editor or host changes only its variation point and
the applicable case for that choice. Do not quietly substitute another model or
weaken unrelated expectations. The spec and suite remain the public contract;
if the starting source disagrees with them, fix it rather than treating its
observed output as permission to change the requirement.

## Prove, build and hand over

Use disposable homes, ports and caches, real selected engines against the
scripted model, and the real Electron window on the host's virtual display.
Run the stage proofs, the full applicable suite and the separate UI completion
checks. Choice-only export cases run when export is kept; they reuse the kit's
pinned Electron as an offline viewer, not an installed browser prerequisite.
They prove browser behaviour on Linux, not Safari or the Mac installation.

This is a **source-only** distribution, with no prebuilt Mac app. Build in the
isolated Linux host as [app build](spec/app-build.md) specifies. The Mac pulls,
checks Apple's signature verification and installs only on the person's
approval. Source/suite green does not authorize a real login, a live deployment,
repository publication or skipping Mac-only proof. Finish onboarding with the
person's choices applied before showing their app and switching them to its
Firstmate and crew.
