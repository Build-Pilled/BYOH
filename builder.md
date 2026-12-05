# Build from myharness

The person gives their agent the BYOH URL. BYOH is the specification, conformance
suite and setup instructions; [myharness](https://github.com/Build-Pilled/myharness)
is the ready-to-edit source. Use **BYOH v1.4.1 with myharness v1.0.3**. The
source patches fix Electron dependency setup and enable icon generation on the
Linux build host; running-app behaviour is unchanged from v1.0.0, on which these
behaviour cases were proven. No live comparison with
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
git clone --branch v1.0.3 https://github.com/Build-Pilled/myharness.git ~/myharness-src
cd ~/myharness-src
git switch -c personal
```

The clone command above names the currently released pair. The external-starter
workflow below requires the next source release; do not apply it to v1.0.3,
which uses the earlier initialization command. Keep the current release pair
until the next source release is available.

For the external-starter workflow, keep the BYOH checkout in the isolated host
as well as this source checkout. The starter crew lives only in BYOH. Initialize
the selected harness home with an explicit path before the Plain/crew proofs:

```sh
myharness init --starter /absolute/path/to/BYOH/starter
```

Replace the path with that retained checkout's `starter/` folder and select
`MYHARNESS_HOME` as usual. No crew is bundled or downloaded by the code repo.
This copies missing files, executable bits and the single home-root notice;
repeating it preserves edits. Configure names and chosen engines/models in the
installed home, not in a removed source-side example folder.

Read its README, the variation map below, and the blueprint's
[verification skill](verify/SKILL.md). Record the interview in
`~/myharness-src/interview.json` as onboarding specifies. Keep v1.0.3 in the
source history: later source releases arrive by Git merge, with conflicts
reviewed against the person's choices and the contract. Do not flatten the
person's copy into a new root or replace their source directory to upgrade it.

## Edit only what the answers change

The published tree carries the complete starting feature set. Keep the chosen
features and remove features the interview declines; the menu selects removals,
not optional modules that must be written from nothing. For all-default answers,
make no source edits beyond the display/name and installation customization the
spec requires; the finishing steps below offer changes only if the person wants them. Do not rename the fixed command, resource paths, environment
prefix, users or ports: only the display name and Plain bot name are chosen.

This is a reading map, not an alternative contract:

| Answer or work | Start reading | Contract |
| --- | --- | --- |
| Display name, desktop identity and Plain name | myharness `packages/app/variants.ts`; BYOH `starter/bots/plain/` and installed home | [onboarding](spec/onboarding.md), [starter bots](spec/starter-bots.md), [app pairing](spec/app-pairing.md) |
| Power source, models and thinking | `packages/shared/src/engines/`, `packages/app/src/models.tsx`, `packages/app/src/panel.tsx` | [engine contract](spec/engine-contract.md), [model picker](spec/model-picker.md) |
| Supplied VM versus own host | `vm/`, `packages/app/host-build.ts`, `packages/app/electron/` | [host](spec/host.md), [VM](spec/vm.md), [app build](spec/app-build.md) |
| Other editor | `packages/app/electron/`, `packages/app/src/markdown.ts` | [app pairing](spec/app-pairing.md) R9, [shell](spec/ui-shell.md) R6 |
| Look and palette | `packages/app/src/styles.css`, `packages/app/src/config.tsx`, `packages/app/src/ui.tsx` | [look](spec/look-and-palette.md), [UI specifications](ui-specifications/README.md) |
| Window/login behaviour or notifications | `packages/app/electron/host-main.ts`, `packages/app/host-build.ts` | [window behaviour](spec/window-behaviour.md), [notifications](spec/desktop-notifications.md) |
| Conversation export | `packages/app/src/save-conversation.tsx`, `packages/app/src/conversation-export.ts`, `packages/app/electron/save-conversation.ts` | [conversation export](spec/conversation-export.md) |
| VM backup | `vm/` and host-step setup | [VM backup](spec/vm-backup.md) |
| Starter crew, tasks and keeper sign-on | BYOH `starter/`, installed home; myharness `packages/cli/src/local.ts` | [starter bots](spec/starter-bots.md), [tasks](spec/tasks.md), [onboarding](spec/onboarding.md) |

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

## Finish with shortcuts and the app icon

At the end of the build, with the paired app running and the crew ready, complete
[onboarding R11](spec/onboarding.md#required-behaviour) before marking setup done:

1. **Try the shortcuts.** On a Lavish page, show the actual Mac keyboard map for
   this build: keys, actions and where they apply. Read
   `packages/app/src/keyboard.ts` and the related event handlers rather than
   guessing a universal map. Have the person try the shortcuts in the running
   app and request changes on that page. Apply their requested changes in the
   source, recheck the affected behaviour, rebuild through the approved app
   flow as needed, and update the page to match. Repeat until they accept it;
   keeping the current shortcuts is the default. This is a guided source edit,
   not a new in-app shortcut editor.
2. **Choose the app icon.** Ask the person to keep the current icon (default),
   choose one or describe what they want. For a change, edit
   `packages/app/icon/build.ts` following its README, including the host artwork
   used by the paired app. Run `npm run icon` from `~/myharness-src` on the Linux
   host after plain `npm ci`; it uses the locked Electron and the host's
   `xvfb-run`/`xauth`, not Mac build tools. Show the result, iterate if asked, and
   keep the generator with its generated assets. Rebuild in the host and use
   the usual person-approved Mac pull and Apple signature verification before
   installation. Confirm the chosen icon in the installed app.

Firstmate leads these final steps with the harness keeper. A finishing rebuild
is an update to the already paired app, not a second initial setup or permission
for an automatic install. No change is needed when the person keeps both defaults.
