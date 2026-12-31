## [@uipath/apollo-react-v7.108.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.107.0...@uipath/apollo-react@7.108.0) (2026-12-31)

### Features

* **apollo-react:** show a stage's run details on a collapsed container header ([253a092](https://github.com/UiPath/apollo-ui/commit/253a09263832af51f99f10af9a50b0eecb5a6a5a))

### Bug Fixes

* **apollo-react:** open parallel bracket on collapsed container ([34fbc76](https://github.com/UiPath/apollo-ui/commit/34fbc76e6802cf6f20ddac9f976ef7302bc48dec))

## [@uipath/apollo-react-v7.107.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.106.0...@uipath/apollo-react@7.107.0) (2026-12-30)

### Features

* **apollo-react:** add remapStageIds for pasting a case stage or its tasks ([aad1912](https://github.com/UiPath/apollo-ui/commit/aad1912af5775287f53bebcb78570d43fc2c622d))
* **apollo-react:** run status, breakpoint, menu and rename on BaseNode rows ([4d1e3ae](https://github.com/UiPath/apollo-ui/commit/4d1e3ae8cde5c981d800d349329b698bf6119dcf))

### Bug Fixes

* **apollo-react:** cache payload and stage copies apart ([d5b16bd](https://github.com/UiPath/apollo-ui/commit/d5b16bde4e9c4d442d84c0495ddc45c25a956d2d))
* **apollo-react:** copy cross-realm and self-referencing stage data once ([d16eac0](https://github.com/UiPath/apollo-ui/commit/d16eac0dc22d345390ed23d1709b89cafac018cc))
* **apollo-react:** copy shared stage objects per place and keep __proto__ keys as data ([341c654](https://github.com/UiPath/apollo-ui/commit/341c654ba4dbc5ebcfca16f850614e39d2bae89f))
* **apollo-react:** drop __proto__ keys from a pasted stage outside payloads ([eebb4cc](https://github.com/UiPath/apollo-ui/commit/eebb4cc3272c1ba1b571e33d5860aaeb78ed8048))
* **apollo-react:** keep shared id lists, array lengths and uncopied task elements on paste ([0d69043](https://github.com/UiPath/apollo-ui/commit/0d69043cb5f4f4a9a4f38c69d2291681f21a62e2))
* **apollo-react:** remap SLA and entry point ids, deep-copy the pasted stage ([4e2e8ab](https://github.com/UiPath/apollo-ui/commit/4e2e8abec87ec7ef9d7fcaf95c8e8a7e85248e22))
* **apollo-react:** remap stage references anywhere and copy without structuredClone ([83eafbf](https://github.com/UiPath/apollo-ui/commit/83eafbf91cfa7552341241eeb7718d688287eb3a))
* **apollo-react:** renew each shared stage object once and drop __proto__ keys ([cd18943](https://github.com/UiPath/apollo-ui/commit/cd189431f753fa5a768ea9f7589f1140ad8d4293))
* **apollo-react:** renew milestones and connector tasks, remap element and task refs on paste ([3837544](https://github.com/UiPath/apollo-ui/commit/3837544c62c138cee042136fc6f95d544dda29ea))
* **apollo-react:** renew SLA and escalation ids per kind, keep __proto__ keys as data ([546a185](https://github.com/UiPath/apollo-ui/commit/546a185de069012d476d2bcd3096ddedd6b5cea3))

## [@uipath/apollo-react-v7.106.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.105.0...@uipath/apollo-react@7.106.0) (2026-12-30)

### Features

* **apollo-react,apollo-wind:** add --apollo-icon-stroke-width ([ebcfa5e](https://github.com/UiPath/apollo-ui/commit/ebcfa5ec86849b260b066ab6f7717f63b593ed40))
* **apollo-react:** build a Case edge a host can drive [MST-17835] ([d2e01b9](https://github.com/UiPath/apollo-ui/commit/d2e01b9e31c4e19775b3185837dcb459a72f58fd))

### Bug Fixes

* **apollo-react:** resolve lucide icons by name on 0.x and 1.x ([f194a75](https://github.com/UiPath/apollo-ui/commit/f194a75a9fb3f20b55d06ea0467ae3692c348a8d))

## [@uipath/apollo-react-v7.105.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.104.0...@uipath/apollo-react@7.105.0) (2026-12-29)

### Features

* **apollo-react:** cards that show parts of a canvas larger (CanvasCallouts) ([ee7cc21](https://github.com/UiPath/apollo-ui/commit/ee7cc21ccb6e8da8cb61c63109a48dc6ae1e3605))
* **apollo-react:** let the user open callouts on a canvas and control them with the keyboard ([320c31f](https://github.com/UiPath/apollo-ui/commit/320c31ff05efa52c328e211597f740a30e36e022))

### Bug Fixes

* **apollo-react:** callouts follow a handle that moves on the canvas ([fdc6e5d](https://github.com/UiPath/apollo-ui/commit/fdc6e5d6486cbd45c607986827c7e7520f06a76b))
* **apollo-react:** connect callouts to their source with a curve ([3330773](https://github.com/UiPath/apollo-ui/commit/3330773e67656f739e4aeaf468c2e207fa9cb004))
* **apollo-react:** make the active callout button readable in the future themes ([ba83033](https://github.com/UiPath/apollo-ui/commit/ba830334fb89bdb602008ddcdb6d0d6fe23cecff))
* **apollo-react:** place callouts by their real size, and show them when their nodes load late ([3a0795d](https://github.com/UiPath/apollo-ui/commit/3a0795d7bfd904e85ad998e377cb7df63bf5014f))
* **apollo-react:** the callout picker leaves Escape to the rest of the app ([d0ca99a](https://github.com/UiPath/apollo-ui/commit/d0ca99a876793a70b1c147999cc4232eb0ce63c0))

## [@uipath/apollo-react-v7.104.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.103.0...@uipath/apollo-react@7.104.0) (2026-12-29)

### Features

* **apollo-react:** show a message on guardrails the organization is not entitled to [PC-6070] ([ff7a42f](https://github.com/UiPath/apollo-ui/commit/ff7a42f8b6ee770330d6018fd5c6b6e95564246a))

## [@uipath/apollo-react-v7.103.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.102.0...@uipath/apollo-react@7.103.0) (2026-12-29)

### Features

* **apollo-react:** opt-in add button on a target handle [MST-19521] ([8ba1d98](https://github.com/UiPath/apollo-ui/commit/8ba1d98f186fa3ba558a2f9650127c377acd9359))

## [@uipath/apollo-react-v7.102.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.101.1...@uipath/apollo-react@7.102.0) (2026-12-29)

### Features

* **apollo-react:** drag to reorder rows of a collapsed ContainerNode ([b104d00](https://github.com/UiPath/apollo-ui/commit/b104d0040417e5b69d9e58cdafeb3317d679f5e2))
* **apollo-react:** draw required-tasks-completed rules as stage task edges ([275653f](https://github.com/UiPath/apollo-ui/commit/275653f5ca1135888bfb99a199c736a62ff36291))
* **apollo-react:** draw stage event rules as event nodes ([ee39523](https://github.com/UiPath/apollo-ui/commit/ee39523882d39eb6be3905d1faf18513bb9d0e81))
* **apollo-react:** section titles and group brackets on collapsed ContainerNode ([021c2b9](https://github.com/UiPath/apollo-ui/commit/021c2b9be204ff184d7567df8115950978701b09))

### Bug Fixes

* **apollo-react:** drop every required-tasks rule once no task is required ([33b6eb9](https://github.com/UiPath/apollo-ui/commit/33b6eb93ef67c708fb0d1384c5203c75bd67a53f))
* **apollo-react:** encode event node owner ids, keep generic event nodes out of tasks ([3556001](https://github.com/UiPath/apollo-ui/commit/355600142590afa4c14a640cf6a56654b8e2bc3a))
* **apollo-react:** keep isRequired as the task's flag, as PO.Frontend does ([10dd782](https://github.com/UiPath/apollo-ui/commit/10dd782b622e753df5fc6403a50c8d529c4ee467))
* **apollo-react:** keep required edges stable across saves, reconnects and deletes ([3fe26d9](https://github.com/UiPath/apollo-ui/commit/3fe26d9b340903219f1c25fc097a76fe13c58485))
* **apollo-react:** let a drawn required edge go alone, keep tasks a kept edge implies ([d9d1cc3](https://github.com/UiPath/apollo-ui/commit/d9d1cc35d8b7a270efe8f6b1582fe1b3764037b1))
* **apollo-react:** read an event node's own rule first, check host event nodes by stageRule ([47b451b](https://github.com/UiPath/apollo-ui/commit/47b451b1a21dbc1521e44184807ef86fd975d4b6))
* **apollo-react:** read only drawn event ids as events, export event helpers ([df68fb4](https://github.com/UiPath/apollo-ui/commit/df68fb489bd7d35fa0c3b50e0d43d9c78e4fccc9))
* **apollo-react:** read stage-rule nodes as events, encode event node ids ([65615d5](https://github.com/UiPath/apollo-ui/commit/65615d566194b50a054ad5a29720fe593a0c9e75))
* **apollo-react:** rewrite only the edited required-tasks rule, keep isRequired ([0fbb1bd](https://github.com/UiPath/apollo-ui/commit/0fbb1bdc7b898c5183596b4ed7f295c038ab5ba3))
* **apollo-react:** treat a required edge moved to the other handle as remove and add ([a0e5163](https://github.com/UiPath/apollo-ui/commit/a0e5163ef6c6edab077a592e9440cc8f5992817d))

## [@uipath/apollo-react-v7.101.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.101.0...@uipath/apollo-react@7.101.1) (2026-12-29)

### Bug Fixes

* **apollo-react:** hide BPMN controls while a label is edited [MST-21135] ([f7f5204](https://github.com/UiPath/apollo-ui/commit/f7f5204728f37b1f3b287451332e15d0b6a3eaf2))
* **apollo-react:** hide BPMN controls while any node is dragged [MST-21128] ([ef63a84](https://github.com/UiPath/apollo-ui/commit/ef63a8468b23c113c711fd65024bb543e21074a5))
* **apollo-react:** start connections only at a side's handle [MST-21129] ([c0e2619](https://github.com/UiPath/apollo-ui/commit/c0e2619ab2cc6f3cc4170d03732efc5c851e4c66))

## [@uipath/apollo-react-v7.101.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.100.1...@uipath/apollo-react@7.101.0) (2026-12-29)

### Features

* **apollo-react:** write a case stage's edited children back to its tasks and rules ([e4d49af](https://github.com/UiPath/apollo-ui/commit/e4d49af752481ca492f0b03282236eae64397bf6))

## [@uipath/apollo-react-v7.100.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.100.0...@uipath/apollo-react@7.100.1) (2026-12-29)

### Bug Fixes

* **apollo-react:** patch sanitize-html and clear pnpm audit advisories ([9bc5310](https://github.com/UiPath/apollo-ui/commit/9bc5310c73f367fdb856a98cce4f8d550a49bc66))

## [@uipath/apollo-react-v7.100.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.99.0...@uipath/apollo-react@7.100.0) (2026-12-28)

### Features

* **apollo-react:** draw a case stage's tasks and rules as child nodes and edges ([9bb4096](https://github.com/UiPath/apollo-ui/commit/9bb40960235c0a6f7cf38d6ab935f6a78bb986fe))

## [@uipath/apollo-react-v7.99.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.98.0...@uipath/apollo-react@7.99.0) (2026-12-25)

### Features

* **apollo-react:** check stage child connections by parent, any node type as a stage task ([9551e94](https://github.com/UiPath/apollo-ui/commit/9551e948ef3327efb3c72a3d40b05e5c9c3b20b4))
* **apollo-react:** collapsed state for ContainerNode ([9b6e0c3](https://github.com/UiPath/apollo-ui/commit/9b6e0c39d329bedba8cae350dee6ce753e02fc49))

## [@uipath/apollo-react-v7.98.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.97.0...@uipath/apollo-react@7.98.0) (2026-12-24)

### Features

* **apollo-react:** add host items after NodePropertyTrigger's built-in menu [MST-21038] ([861202d](https://github.com/UiPath/apollo-ui/commit/861202d1f4580de9c84615eb68c401629f8943da))
* **apollo-react:** float the rule minimap top-left again and let a host turn it off [MST-21038] ([ab4300d](https://github.com/UiPath/apollo-ui/commit/ab4300d76cc30b8450e29146a72325087fa29983)), closes [#1828](https://github.com/UiPath/apollo-ui/issues/1828)

### Bug Fixes

* **apollo-react:** keep NodePropertyTrigger picks shown and its preset buttons off the item's keys ([120c248](https://github.com/UiPath/apollo-ui/commit/120c24837c4d37c1356da184dec02cb5eef98dcc))
* **apollo-react:** reserve the left minimap's scroll padding on its physical side in RTL ([c5013fc](https://github.com/UiPath/apollo-ui/commit/c5013fc1d1f4797bc32e3c281076d015cd2159b8))

## [@uipath/apollo-react-v7.97.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.96.0...@uipath/apollo-react@7.97.0) (2026-12-23)

### Features

* **apollo-react:** float the decision graph's rule minimap launcher top-right [MST-21108] ([67c37ed](https://github.com/UiPath/apollo-ui/commit/67c37edba7973aaebadb39c63dd5d394080061c2))

### Bug Fixes

* **apollo-react:** keep the minimap launcher clear of the scroller's scrollbar ([327d974](https://github.com/UiPath/apollo-ui/commit/327d974174ff9ee1f8db4ec316b6de7032f3b9b5))
* **apollo-react:** measure the minimap launcher's inset from the slot alone ([f4982db](https://github.com/UiPath/apollo-ui/commit/f4982db78c9c36c09f624c171f5afd5bee66af12))

## [@uipath/apollo-react-v7.96.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.95.0...@uipath/apollo-react@7.96.0) (2026-12-22)

### Features

* **apollo-react:** expanded case stage on ContainerNode ([2580032](https://github.com/UiPath/apollo-ui/commit/2580032a9e9377c637039e9c4e61d11c080d955b))

### Bug Fixes

* **apollo-react:** case stage always uses its manifest's handle ids ([b1b05da](https://github.com/UiPath/apollo-ui/commit/b1b05da4fdaad2a82846d872432f229bfe7eece1))
* **apollo-react:** constrain stage rule handles; preview reads per-node handles ([5248807](https://github.com/UiPath/apollo-ui/commit/5248807c05bccbaa81625078b7ac8eb8accc4c5c))
* **apollo-react:** preview cache key tracks per-node handle overrides ([c722858](https://github.com/UiPath/apollo-ui/commit/c7228586bcc3dfdca56f8cb410910fc1eb3e9b9e))
* **apollo-react:** stage defaults to outer input/output when inserted on an edge ([52c84b0](https://github.com/UiPath/apollo-ui/commit/52c84b017e69bf98794e7be57c78087f101e05b2))

## [@uipath/apollo-react-v7.95.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.94.0...@uipath/apollo-react@7.95.0) (2026-12-22)

### Features

* **apollo-react:** case stage task and event child node manifests ([0f578b3](https://github.com/UiPath/apollo-ui/commit/0f578b32d0faacaead8b0fb0d0b241e808a86295))
* **apollo-react:** hidden node manifests stay out of the add-node options ([4916953](https://github.com/UiPath/apollo-ui/commit/491695331df136023b2fc537ec9d8740b32801ee))

### Bug Fixes

* **apollo-react:** stage children carry the case-stage category so stage outputs accept them ([8f882ad](https://github.com/UiPath/apollo-ui/commit/8f882ad72fce9e1b4c910cd751195bc3cada16f9))
* **apollo-react:** stage events never connect into a stage's entry input ([20abce2](https://github.com/UiPath/apollo-ui/commit/20abce261dadef7ebc029b3e8bc81a87bb4c2adb))
* **apollo-react:** stage tasks connect only to tasks and stages ([2523f5f](https://github.com/UiPath/apollo-ui/commit/2523f5f947d4add4b4103005e787d799e60e8fc3))

## [@uipath/apollo-react-v7.94.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.93.0...@uipath/apollo-react@7.94.0) (2026-12-22)

### Features

* **apollo-react:** alwaysVisible option for canvas handles ([027836f](https://github.com/UiPath/apollo-ui/commit/027836f558d468619a61adaa1df760c004257890))
* **apollo-react:** forward handle tone through BaseNode and SmartHandle ([c809502](https://github.com/UiPath/apollo-ui/commit/c80950249e3617bba172b3ed68761e52d152061e))
* **apollo-react:** let any node lead into a case stage and a stage lead to any non-trigger ([f2f079d](https://github.com/UiPath/apollo-ui/commit/f2f079dabcc6bbf308d3c8bf43ea087eeeb9b265))
* **apollo-react:** replace handle tone with a generic marker ([45394e7](https://github.com/UiPath/apollo-ui/commit/45394e7952ef9dcf14865e019d0e2ac5395493e6))
* **apollo-react:** start, complete and exit tones for canvas handles ([a2c50b6](https://github.com/UiPath/apollo-ui/commit/a2c50b6316c5860739fb3c17b05f59c1efeec50c))

### Bug Fixes

* **apollo-react:** alwaysVisible keeps per-handle visible:false in SmartHandle path ([70d4c20](https://github.com/UiPath/apollo-ui/commit/70d4c20afe23d4dba6248fbb48a893fbf1e96d3c))
* **apollo-react:** alwaysVisible respects hidden groups and hover-only labels ([f97acb8](https://github.com/UiPath/apollo-ui/commit/f97acb855123d3bf05baf98176f5b921d37f9ee8))
* **apollo-react:** centre a styled inward notch on its label edge ([1186af8](https://github.com/UiPath/apollo-ui/commit/1186af8749531006f91fca9b181ddefbd9c8d05f))
* **apollo-react:** hidden container groups drop alwaysVisible on inner handles ([5885c1b](https://github.com/UiPath/apollo-ui/commit/5885c1b853984d7ca898ad87ded02d7e2c41bbf6))
* **apollo-react:** hover-only labels of always-shown smart handles ignore connection drags ([4333706](https://github.com/UiPath/apollo-ui/commit/4333706919e61b2f050074709517a1d8329d86b6))
* **apollo-react:** keep SmartHandle label logic unchanged for regular handles ([7a70dee](https://github.com/UiPath/apollo-ui/commit/7a70dee0c5d41964cc5e6e9f03da0b4b6f3a73ad))
* **apollo-react:** keep SmartHandle visibility logic unchanged for regular handles ([b7a5242](https://github.com/UiPath/apollo-ui/commit/b7a5242b3344fe277cf22d8e1659afda1f0f3bdf))
* **apollo-react:** stage output also refuses the generic trigger category ([af26aca](https://github.com/UiPath/apollo-ui/commit/af26aca660a4017cf3b094de0328163d2d3b37a3))
* **apollo-react:** styled notch on outward handles only, above the + stem ([f90958b](https://github.com/UiPath/apollo-ui/commit/f90958b7e9d634b4a71ba7e5f4d3873f5857accf))

## [@uipath/apollo-react-v7.93.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.92.0...@uipath/apollo-react@7.93.0) (2026-12-21)

### Features

* **apollo-react:** add a tooltip to NodeOutputModeSelect [MST-19906] ([281c90d](https://github.com/UiPath/apollo-ui/commit/281c90dbc613fc637699b62e90b98d43b9bcab4b))

### Bug Fixes

* **apollo-react:** name the generated output mode and reword the mode descriptions [MST-19906] ([f9b5cbf](https://github.com/UiPath/apollo-ui/commit/f9b5cbffe17171d2bab4e727c2ddf906e0a4c746))

## [@uipath/apollo-react-v7.92.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.91.1...@uipath/apollo-react@7.92.0) (2026-12-19)

### Features

* **apollo-react:** optional handles on each StageNode task ([e25153d](https://github.com/UiPath/apollo-ui/commit/e25153deac9af6dd4d7a83308b4af176d1683255))
* **apollo-react:** stage tasks get a source handle only ([4923683](https://github.com/UiPath/apollo-ui/commit/4923683a9ecad7051ae75b6a85fe3814ee702195))

### Bug Fixes

* **apollo-react:** lock task handles on read-only stages, re-measure on change ([adcbec1](https://github.com/UiPath/apollo-ui/commit/adcbec17d0f50a37080d9c5c83058011921c189d))
* **apollo-react:** name CaseStageNode's handles with the stage manifest's ids ([f7f74ad](https://github.com/UiPath/apollo-ui/commit/f7f74adcdaafd94102a502cdc9e1c68a912f95ee))
* **apollo-react:** re-measure stage handles when the exception state changes ([ef5bc3b](https://github.com/UiPath/apollo-ui/commit/ef5bc3bcfa844da793e97596fe05cb23b2a37760))
* **apollo-react:** task handles follow canvas mode, node connectable, exception and collapsed tasks ([53d99bd](https://github.com/UiPath/apollo-ui/commit/53d99bda0d481d639f89bae727d81a915e692256))
* **apollo-react:** task handles on event-driven and adhoc tasks, no pointer events while hidden ([3d21b95](https://github.com/UiPath/apollo-ui/commit/3d21b95cf960ce4b5f7c5a583702380735c436a7))
* **apollo-react:** use Tailwind 4 important suffix on task handle classes ([6c22c4f](https://github.com/UiPath/apollo-ui/commit/6c22c4fd49544dcff6059117b1f316c5fe9c7988))

## [@uipath/apollo-react-v7.91.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.91.0...@uipath/apollo-react@7.91.1) (2026-12-19)

### Bug Fixes

* **apollo-react:** keep Wind feedback unrated until its pre-hook proceeds [MST-20892] ([c6bd5ac](https://github.com/UiPath/apollo-ui/commit/c6bd5ac06b1e876082f1c496bb3cbbdfea09618b))

## [@uipath/apollo-react-v7.91.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.90.0...@uipath/apollo-react@7.91.0) (2026-12-18)

### Features

* **apollo-react:** add CaseStageNode, the canvas node for uipath.case.stage ([1c888e3](https://github.com/UiPath/apollo-ui/commit/1c888e3326ac67c25a17835b4f3b3468a0456e6e))

### Bug Fixes

* **apollo-react:** keep CaseStageNode's empty task list when the host returns none ([d00a2d9](https://github.com/UiPath/apollo-ui/commit/d00a2d976d6f3aa160f7c0c6098657fadc24d2dc))

## [@uipath/apollo-react-v7.90.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.89.1...@uipath/apollo-react@7.90.0) (2026-12-18)

### Features

* **apollo-react:** input chip card and "Add input" menu in the Text view ([4aef2a3](https://github.com/UiPath/apollo-ui/commit/4aef2a3dd46d1df167a94ba12d7a95441519b7ab))
* **apollo-react:** make each condition one click target ([7b4f877](https://github.com/UiPath/apollo-ui/commit/7b4f8776861895ca05152e20c3d67187e7e96ecb))
* **apollo-react:** put rule actions under the sentence ([bfe2449](https://github.com/UiPath/apollo-ui/commit/bfe2449916a5dfe6c81ce1a894092dacc28acba1))
* **apollo-react:** show a citation's document, page and text ([a759e4e](https://github.com/UiPath/apollo-ui/commit/a759e4e22b56091c9b89133a635aafb864364744))
* **apollo-react:** show a rule's problem and hint as a line under it ([7489f2e](https://github.com/UiPath/apollo-ui/commit/7489f2e56c971867a0e2530f94985a4fd964b5ac))
* **apollo-react:** show how many rules set an output on its chip card ([ca10db2](https://github.com/UiPath/apollo-ui/commit/ca10db28d91cc8ba87bfbb8d977f3c25903dccaa))

### Bug Fixes

* **apollo-react:** do not count a blank outcome as set ([bd75996](https://github.com/UiPath/apollo-ui/commit/bd759965e2090f299abb72cf5b7897e684da63d6))

## [@uipath/apollo-react-v7.89.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.89.0...@uipath/apollo-react@7.89.1) (2026-12-18)

### Bug Fixes

* **apollo-react:** let flow triggers connect to a case stage ([709fa1b](https://github.com/UiPath/apollo-ui/commit/709fa1bf0e01123178a4b589e3462b1b1bd88e45))

## [@uipath/apollo-react-v7.89.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.88.0...@uipath/apollo-react@7.89.0) (2026-12-17)

### Features

* **apollo-react:** runtime stage header and SLA badges [MST-19680] ([995f504](https://github.com/UiPath/apollo-ui/commit/995f504959f69c2719edbe515de6385bc8b28a6f))

### Bug Fixes

* **apollo-react:** keep live SLA text on running stages that send no duration [MST-19680] ([30870fa](https://github.com/UiPath/apollo-ui/commit/30870fa7e4fbea586190c34f8bc04d304f8273ef))
* **apollo-react:** keep the SLA text off a running stage's header [MST-19680] ([ba323f8](https://github.com/UiPath/apollo-ui/commit/ba323f887de342cb3c1b8863b6307b9744115c59))
* **apollo-react:** let keyboard users read the stage alert badge [MST-19680] ([8bcfc24](https://github.com/UiPath/apollo-ui/commit/8bcfc2438070d728b3dd97081b98162786bbefda))

## [@uipath/apollo-react-v7.88.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.87.0...@uipath/apollo-react@7.88.0) (2026-12-17)

### Features

* **apollo-react:** export APOLLO_PANEL_MIN_WIDTH and hold NodeIOView to it [MST-19906] ([3a9006f](https://github.com/UiPath/apollo-ui/commit/3a9006f9195e25ec86730478e4d89afe52103448))

### Bug Fixes

* **apollo-react:** render NodeIOView beforeContent under the toolbar [MST-19906] ([832ef5d](https://github.com/UiPath/apollo-ui/commit/832ef5d915b9b6b4767f094204c6e939226ff154))
* **apollo-react:** truncate the output mode label and compact NodeIOView tabs [MST-19906] ([fb35a21](https://github.com/UiPath/apollo-ui/commit/fb35a215149d8ad02e6950c66255f27e5411a685))

## [@uipath/apollo-react-v7.87.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.86.0...@uipath/apollo-react@7.87.0) (2026-12-17)

### Features

* **apollo-react:** add DocumentCitationsViewer to decision-table [ECS-2297] ([313efd3](https://github.com/UiPath/apollo-ui/commit/313efd3b3cdcd06696b7e6adfa49158bdd0a7b17))
* **apollo-react:** draw rules as rows with a name and a number ([e066aef](https://github.com/UiPath/apollo-ui/commit/e066aefdc725a573da7f205987def1e57a9faf7c))
* **apollo-react:** quiet token colours in the decision text view ([dd32830](https://github.com/UiPath/apollo-ui/commit/dd3283071707ab27345f289595afe9f08b03a7ad))
* **apollo-react:** sentence-case band labels and a white text view page ([5390d86](https://github.com/UiPath/apollo-ui/commit/5390d8642aa9294dd6d6d2f6466c3f10ca8df03c))
* **apollo-react:** show the hit policy in words after the rule count ([13e8f4d](https://github.com/UiPath/apollo-ui/commit/13e8f4d710f69027664f8ddc8e8fea9be87b8059))

## [@uipath/apollo-react-v7.86.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.85.0...@uipath/apollo-react@7.86.0) (2026-12-17)

### Features

* **apollo-react:** paint changes under review in the decision table ([4d6f2fc](https://github.com/UiPath/apollo-ui/commit/4d6f2fc04dee3925d64c601fb585584d63aa7225))

### Bug Fixes

* **apollo-react:** show a cell's hover message over its text in the decision table ([0bdffca](https://github.com/UiPath/apollo-ui/commit/0bdffcae69b047649563bcb679dbeb8f63f6d47f))

## [@uipath/apollo-react-v7.85.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.84.0...@uipath/apollo-react@7.85.0) (2026-12-16)

### Features

* **apollo-react:** add read-only details rows to GuardrailList ([01bdf95](https://github.com/UiPath/apollo-ui/commit/01bdf95e6dd77475c0e307bdcfa4022f5717610a))
* **apollo-react:** split the details into GuardrailDetails and two wrappers ([2752c7d](https://github.com/UiPath/apollo-ui/commit/2752c7d87e7419a2ff62cc73a74d2cc0a7067ba4))

### Bug Fixes

* **apollo-react:** accept the mask action in GuardrailDetails ([a4f19f7](https://github.com/UiPath/apollo-ui/commit/a4f19f7d9e15099f3f80921533b95e51c1eb0bc6))
* **apollo-react:** explain Agent scope in subagent guardrail details ([e2a6467](https://github.com/UiPath/apollo-ui/commit/e2a64672b2ff63373244b6cfe4c15358ed0234ff))

## [@uipath/apollo-react-v7.84.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.83.4...@uipath/apollo-react@7.84.0) (2026-12-16)

### Features

* **apollo-react:** keep node labels inside fit to screen [MST-18299] ([72cf2fa](https://github.com/UiPath/apollo-ui/commit/72cf2fa1ce6cfbe814c6c2f49b7047225cad6975))

## [@uipath/apollo-react-v7.83.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.83.3...@uipath/apollo-react@7.83.4) (2026-12-15)

### Bug Fixes

* **apollo-react:** keep line breaks in a container's description [MST-19495] ([87d9aed](https://github.com/UiPath/apollo-ui/commit/87d9aed40816425d5cc62d7376781bce9e0dea21))
* **apollo-react:** mark a container's editable title as a label part [MST-19495] ([5b6cc3e](https://github.com/UiPath/apollo-ui/commit/5b6cc3e55c53706e2a70253b114b071dabfd5aba))

## [@uipath/apollo-react-v7.83.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.83.2...@uipath/apollo-react@7.83.3) (2026-12-15)

### Bug Fixes

* **apollo-react:** key each centralized guardrail row apart when two share an id [AL-775] ([fc10220](https://github.com/UiPath/apollo-ui/commit/fc102206a6cc2e1c2767873a0747a12994e0db83))

## [@uipath/apollo-react-v7.83.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.83.1...@uipath/apollo-react@7.83.2) (2026-12-15)

### Bug Fixes

* **apollo-react:** glow outline-drawn nodes like box-shaped ones [MST-18532] ([c619fe1](https://github.com/UiPath/apollo-ui/commit/c619fe1b4c14228ae0bf6acaa2d80e900393e6b5))

## [@uipath/apollo-react-v7.83.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.83.0...@uipath/apollo-react@7.83.1) (2026-12-15)

### Bug Fixes

* **apollo-react:** open the toolbar tooltip of the button under the pointer ([eb7f981](https://github.com/UiPath/apollo-ui/commit/eb7f9810b30b32c811067410be70a36ef2639dd1))

## [@uipath/apollo-react-v7.83.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.82.0...@uipath/apollo-react@7.83.0) (2026-12-11)

### Features

* **apollo-react:** add a renderBelowSearch slot to Toolbox and AddNodePanel ([5b3af51](https://github.com/UiPath/apollo-ui/commit/5b3af511622ed13c626899968e97e5c18fe3b06a))

## [@uipath/apollo-react-v7.81.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.80.0...@uipath/apollo-react@7.81.0) (2026-12-11)

### Features

* **apollo-react:** pass the browsed category path to Toolbox search suggestions ([23c6c4e](https://github.com/UiPath/apollo-ui/commit/23c6c4ea836d40da5e196099e3dc5b99b430741b))

### Bug Fixes

* **apollo-react:** keep the browsed route when Toolbox items refresh ([6130848](https://github.com/UiPath/apollo-ui/commit/6130848fc30db93aa4319bdc49ac3ac3b7bf3dac))

## [@uipath/apollo-react-v7.80.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.79.0...@uipath/apollo-react@7.80.0) (2026-12-11)

### Features

* **apollo-react:** reveal a rule in DecisionGraphText on request [ECS-2260] ([a82b0ac](https://github.com/UiPath/apollo-ui/commit/a82b0ac8af179a028a6cb2ea4c37c61d93ce1419))

### Bug Fixes

* **apollo-react:** label the add-under action "Add required decision" [ECS-2260] ([4a4c708](https://github.com/UiPath/apollo-ui/commit/4a4c708fd910fecdd912f165b4c7e28cd4509836))

## [@uipath/apollo-react-v7.79.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.78.0...@uipath/apollo-react@7.79.0) (2026-12-11)

### Features

* **apollo-react,apollo-wind:** apply the density rule to the remaining components [MST-15066] ([ee48a60](https://github.com/UiPath/apollo-ui/commit/ee48a6045a22ea87213b5af9ac8771ea8b16c027))

### Bug Fixes

* **apollo-wind,apollo-react:** close the compact density gaps from the story audit [MST-20116] ([e0a9452](https://github.com/UiPath/apollo-ui/commit/e0a94520133ab7cf0eb8ebdfc7787e2164f9f962))

## [@uipath/apollo-react-v7.78.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.77.0...@uipath/apollo-react@7.78.0) (2026-12-11)

### Features

* **apollo-react:** draw a BPMN flow's actions in one toolbar [MST-17835] ([0edfa47](https://github.com/UiPath/apollo-ui/commit/0edfa47488889c59bc437686da420d4b1407df42))
* **apollo-react:** let a BPMN host pick which sides of a node can add [MST-17835] ([3d71a19](https://github.com/UiPath/apollo-ui/commit/3d71a1965b6aa95d51cdd01a81ca4305f8e4e992))
* **apollo-react:** let a BPMN host place a control on a flow [MST-17835] ([f381e7a](https://github.com/UiPath/apollo-ui/commit/f381e7a280da921698fe1ab851bf5f2e4a587b6b))
* **apollo-react:** let a BPMN host start label editing [MST-17835] ([5d3bbff](https://github.com/UiPath/apollo-ui/commit/5d3bbffb104679932a1bbdbfc93c509d48d95a6a))
* **apollo-react:** let a BPMN host supply node and flow toolbars [MST-17835] ([58addfa](https://github.com/UiPath/apollo-ui/commit/58addfa29536f8d1400c7f0dca5ea20b63235cdc))
* **apollo-react:** mark why a BPMN flow's route was stored [MST-17835] ([92d554d](https://github.com/UiPath/apollo-ui/commit/92d554db6a2b207e62ff65d9d45f4f7285cbc13a))
* **apollo-react:** put a BPMN node's toolbar and "+" next in keyboard order [MST-17835] ([5db2474](https://github.com/UiPath/apollo-ui/commit/5db24746a5b0f9d2fdf037d61e8611457df27203))
* **apollo-react:** show run, validation and host state on BPMN flows [MST-17835] ([5d77eaa](https://github.com/UiPath/apollo-ui/commit/5d77eaaca33352f13680f7e01da65f53e40fbaf6))

### Bug Fixes

* **apollo-react:** leave BPMN edit mode in a mixed multi-selection [MST-17835] ([7a392f5](https://github.com/UiPath/apollo-ui/commit/7a392f5840a7f5fcd2357691cf950d3f70caf551))

## [@uipath/apollo-react-v7.77.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.76.0...@uipath/apollo-react@7.77.0) (2026-12-10)

### Features

* **apollo-react:** refactor of stage node for less re-renders ([ecfd65e](https://github.com/UiPath/apollo-ui/commit/ecfd65e5fcdcb0d76106c806353bf3a1ea3d8142))

## [@uipath/apollo-react-v7.76.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.75.0...@uipath/apollo-react@7.76.0) (2026-12-10)

### Features

* **apollo-react,apollo-wind,apollo-core:** apply the density rule from the inventory [MST-15066] ([782fd0f](https://github.com/UiPath/apollo-ui/commit/782fd0f83e6e4f9aa7477f4c7186ef262ceb8a4c))
* **apollo-react:** support the Studio Desktop compact density [MST-15066] ([6f7c756](https://github.com/UiPath/apollo-ui/commit/6f7c756774f47a38baaef1cc84aa597cdf7e21a6))

### Bug Fixes

* **apollo-react:** body2 line height follows the host [MST-15066] ([5925ad2](https://github.com/UiPath/apollo-ui/commit/5925ad267b2f4f43c700156aef0801a655a4bd23))
* **apollo-react:** compact icons in the canvas position and suggestion buttons [MST-15066] ([2545009](https://github.com/UiPath/apollo-ui/commit/2545009d75877467b80b23dce7eb252849f88013))
* **apollo-react:** cut the Toolbox icon tile only with a host profile [MST-15066] ([de0d2d0](https://github.com/UiPath/apollo-ui/commit/de0d2d0615d30435098896ca354407f623ae96e4))
* **apollo-react:** give body2 text the host text size [MST-15066] ([2e905bd](https://github.com/UiPath/apollo-ui/commit/2e905bd8f2348eacdc62fffbaa016d1c17cc7a52))
* **apollo-react:** give the Properties box the host control height [MST-15066] ([7536cab](https://github.com/UiPath/apollo-ui/commit/7536cabba6ca7b4bd0491cb9615c8503a905d923))
* **apollo-react:** keep a compact radio and checkbox at the old place in a label [MST-15066] ([4a80ce0](https://github.com/UiPath/apollo-ui/commit/4a80ce0b9da5f06fc685bd0748e38fd1cedbf8f1))
* **apollo-react:** keep the height of the first Toolbox section header at a row scale [MST-15066] ([8dda8d5](https://github.com/UiPath/apollo-ui/commit/8dda8d5a16508e0d781c52b4f13ffcb05f19b56c))
* **apollo-react:** keep the text line in a small text field in a compact host [MST-15066] ([09ec771](https://github.com/UiPath/apollo-ui/commit/09ec771cf5783753257534f52e1857c387002db8))
* **apollo-react:** keep the Toolbox icon tile inside its size with a host profile [MST-15066] ([30d7691](https://github.com/UiPath/apollo-ui/commit/30d769158dac82401585b7badc56fb03e1884104))
* **apollo-react:** let caller styles win over the density values of the MUI theme [MST-15066] ([ed3ed11](https://github.com/UiPath/apollo-ui/commit/ed3ed11c150fa4e9d42f46b60256421363eeb834))
* **apollo-react:** make the node toolbar compact chrome with a host profile [MST-15066] ([714e02c](https://github.com/UiPath/apollo-ui/commit/714e02c5776807cbeb2940ca5f4f573a4225531b))
* **apollo-react:** the Toolbox divider uses the row inset [MST-15066] ([725c5cf](https://github.com/UiPath/apollo-ui/commit/725c5cf95dfec45c9c5bd35c3130284b4c0fe17a))
* **apollo-react:** use the toolbar icon size in compact toolbars [MST-15066] ([1d50174](https://github.com/UiPath/apollo-ui/commit/1d5017475eada6b983b0ba89a152f218032ee9a3))
* **apollo-wind:** keep the root font size in Studio Desktop [MST-15066] ([c43ed65](https://github.com/UiPath/apollo-ui/commit/c43ed650e618c7cc5c84b8f0567a287fd307d8dc))

## [@uipath/apollo-react-v7.75.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.74.0...@uipath/apollo-react@7.75.0) (2026-12-09)

### Features

* **apollo-react:** draw a Toolbox row's details from the row and focus them [MST-19659] ([a627e83](https://github.com/UiPath/apollo-ui/commit/a627e837294fad1aeab6311aae753259c72ff077))
* **apollo-react:** view-only Toolbox rows, a details view and exported row parts [MST-19659] ([a969412](https://github.com/UiPath/apollo-ui/commit/a96941261e35677bcb379063d10a66696bf7ea05))

### Bug Fixes

* **apollo-react:** keep arrow keys for sliders and the highlight off view-only rows [MST-19659] ([4092319](https://github.com/UiPath/apollo-ui/commit/40923194e5b472dc4512a0d6582ca3a6a78f9bd2))
* **apollo-react:** pass both names of checkVisibility's visibility option [MST-19659] ([ede0127](https://github.com/UiPath/apollo-ui/commit/ede0127e1ac7df08aeb9deef3de3f0e90bd7d8ab))
* **apollo-react:** restore the field's active row and mark details arrow targets [MST-19659] ([1ecd6b7](https://github.com/UiPath/apollo-ui/commit/1ecd6b7dadd110852f0dd98d2c2fb0bbf6448e5f))
* **apollo-react:** stop only on focusable marked targets in a details view [MST-19659] ([820ff9b](https://github.com/UiPath/apollo-ui/commit/820ff9b9df1409473fe42c94278ed727dcd0d4fb))

## [@uipath/apollo-react-v7.74.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.73.0...@uipath/apollo-react@7.74.0) (2026-12-09)

### Features

* **apollo-react:** add a non-destructive option to stage task status actions [MST-17734] ([c401086](https://github.com/UiPath/apollo-ui/commit/c401086cf05120a2e8c99b8ef5d40e99c6870cfc))

## [@uipath/apollo-react-v7.73.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.72.0...@uipath/apollo-react@7.73.0) (2026-12-08)

### Features

* **apollo-react:** let a handle label wrap at its spaces ([98fd69e](https://github.com/UiPath/apollo-ui/commit/98fd69e2c9548ff56cebf315779434d5f17be9ba))

### Bug Fixes

* **apollo-react:** restore the ICU 'other' plural keyword in decision-table catalogs ([bb61714](https://github.com/UiPath/apollo-ui/commit/bb61714fbef6d18091e371d110c5ebb1272f72b7))
* **apollo-react:** stop the subagent expand test leaving a requestAnimationFrame loop ([6367e05](https://github.com/UiPath/apollo-ui/commit/6367e05382969e0c039f2a45953b2d8101e70726))

## [@uipath/apollo-react-v7.72.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.71.0...@uipath/apollo-react@7.72.0) (2026-12-08)

### Features

* **apollo-react:** add subagent resources to the agent canvas ([117c4fa](https://github.com/UiPath/apollo-ui/commit/117c4fa172202d16d8509975659741da0922cd38))

## [@uipath/apollo-react-v7.71.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.70.0...@uipath/apollo-react@7.71.0) (2026-12-07)

### Features

* **apollo-react:** add a Toolbox header variant without a title row ([e960461](https://github.com/UiPath/apollo-ui/commit/e960461505e468e70bc2da7b461bb84b72c3b428))
* **apollo-react:** add a trailing slot to Toolbox rows ([0d33b63](https://github.com/UiPath/apollo-ui/commit/0d33b63d996e36ed8d6b48c2a07fc1b3fbc1c83e))
* **apollo-react:** let Toolbox consumers render row tooltips ([8bc7fb9](https://github.com/UiPath/apollo-ui/commit/8bc7fb9b718ea07ba9591ef624395a67fa52b434))
* **apollo-react:** mute bare Toolbox row icons ([f0c31cd](https://github.com/UiPath/apollo-ui/commit/f0c31cd51bcca01420c0dfad363b1e4489ac6f43))
* **apollo-react:** scope the Toolbox search placeholder to the current level ([d7be7f6](https://github.com/UiPath/apollo-ui/commit/d7be7f6018eb56ec07bb54b5358e547a9a9c1817))

## [@uipath/apollo-react-v7.70.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.69.0...@uipath/apollo-react@7.70.0) (2026-12-04)

### Features

* **apollo-react:** add the case stage node manifest ([63e9971](https://github.com/UiPath/apollo-ui/commit/63e99710a646ca5edc3d5b6b024bde018caed475))

## [@uipath/apollo-react-v7.69.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.68.0...@uipath/apollo-react@7.69.0) (2026-12-04)

### Features

* **apollo-react:** BPMN element family [MST-17835] ([3fed8ed](https://github.com/UiPath/apollo-ui/commit/3fed8ed0548b80add8e913937f97c5456995ecff))
* **apollo-react:** opt-in canvas primitives for host-drawn node families [MST-17835] ([a167a00](https://github.com/UiPath/apollo-ui/commit/a167a00321184a7c7bc3b6a2c1592bd01f646a41))

## [@uipath/apollo-react-v7.68.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.67.1...@uipath/apollo-react@7.68.0) (2026-12-04)

### Features

* **apollo-react:** reveal stage task actions on row hover and show stopped tasks [MST-17735] ([435e967](https://github.com/UiPath/apollo-ui/commit/435e967934d34e409ca2ad358048528349a90861))

### Bug Fixes

* **apollo-react:** expose running status as the Stop button description ([4496ecb](https://github.com/UiPath/apollo-ui/commit/4496ecb97818331176afaf85fba5278cbb693988))
* **apollo-react:** include Stopped in the stage element status enum ([5dd357a](https://github.com/UiPath/apollo-ui/commit/5dd357a533811c68c395237eb1edcfcacd13651a))
* **apollo-react:** remove button hover styling from stopped tasks ([46ebdb7](https://github.com/UiPath/apollo-ui/commit/46ebdb707b5dea25759ec6834b2ddbd6c567fc1f))
* **apollo-react:** tint task card borders on Stop hover ([10aaad4](https://github.com/UiPath/apollo-ui/commit/10aaad48335cff02e4096dc48ecb4779bf258a88))

## [@uipath/apollo-react-v7.67.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.67.0...@uipath/apollo-react@7.67.1) (2026-12-04)

### Bug Fixes

* **apollo-react:** label the community BYO hide toggle API response [LLM-4518] ([4d7685b](https://github.com/UiPath/apollo-ui/commit/4d7685b60fa4cee041329496f52ef87c9addad64))
* **apollo-react:** say a BYO delete keeps the connection, label the API response [LLM-4518] ([14d6f55](https://github.com/UiPath/apollo-ui/commit/14d6f55a2cb9ef51fca1e19bba9d48bbc311cf7f))

## [@uipath/apollo-react-v7.67.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.66.0...@uipath/apollo-react@7.67.0) (2026-12-04)

### Features

* **apollo-react:** deprecate exclude runtime constraints in favor of include ([bcdab1c](https://github.com/UiPath/apollo-ui/commit/bcdab1c3776f9dfc111f6833de1063de452feee0))

### Bug Fixes

* **apollo-react:** ship JSDoc in the published declarations ([aa0a73c](https://github.com/UiPath/apollo-ui/commit/aa0a73c33557ff25b7fed19890c941c26f5750f9))

## [@uipath/apollo-react-v7.66.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.65.0...@uipath/apollo-react@7.66.0) (2026-12-04)

### Features

* **apollo-react:** add search-empty suggestions to Toolbox [MST-10528] ([8f9ee57](https://github.com/UiPath/apollo-ui/commit/8f9ee57fc73cab8e372bfc566108ba4d03362ac0))

## [@uipath/apollo-react-v7.65.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.64.0...@uipath/apollo-react@7.65.0) (2026-12-04)

### Features

* **apollo-react:** Expand all opens every section, with empty and loading states [MST-18313] ([32c954c](https://github.com/UiPath/apollo-ui/commit/32c954c60a56769f976df57b95c039680d8b6551))
* **apollo-react:** one keyboard list across the Variables panel sections [MST-18313] ([c979127](https://github.com/UiPath/apollo-ui/commit/c97912798c8cb41d5cde953e2cd6d3df6b8aa7e4))

### Bug Fixes

* **apollo-react:** border tokens, muted text, and a focus ring on panel headers [MST-18313] ([456df6e](https://github.com/UiPath/apollo-ui/commit/456df6e4650b927394f7abda931fcf84a10a6154))
* **apollo-react:** count search matches, name node badges, wait in revealPath [MST-18313] ([5c4b793](https://github.com/UiPath/apollo-ui/commit/5c4b7933071ca4fab339ecaf7d461bf87db3e946))

## [@uipath/apollo-react-v7.64.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.63.2...@uipath/apollo-react@7.64.0) (2026-12-03)

### Features

* **apollo-react:** add stage task status actions [MST-17735] ([a17bc31](https://github.com/UiPath/apollo-ui/commit/a17bc31adc825ef5f98c970ffb279153c05d2899))

## [@uipath/apollo-react-v7.63.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.63.1...@uipath/apollo-react@7.63.2) (2026-12-03)

### Bug Fixes

* **apollo-react:** import rich text editor icons per module ([38d6b77](https://github.com/UiPath/apollo-ui/commit/38d6b771019749b9268b50386a6a8a7d9981df04))
* **apollo-react:** keep canvas floating panels next to their anchor while panning [MST-18772] ([86c4861](https://github.com/UiPath/apollo-ui/commit/86c4861ac7156190541cafb0cf8fffb644fa63ec))

## [@uipath/apollo-react-v7.63.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.63.0...@uipath/apollo-react@7.63.1) (2026-12-03)

### Bug Fixes

* **apollo-react:** fade the handle notch with colours, not opacity [MST-19158] ([49339be](https://github.com/UiPath/apollo-ui/commit/49339be2db8fbe0de069bc4741cf5c43fd695191))

## [@uipath/apollo-react-v7.63.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.62.1...@uipath/apollo-react@7.63.0) (2026-12-03)

### Features

* **apollo-react:** add a By UiPath badge for UiPath-built models ([be30ce6](https://github.com/UiPath/apollo-ui/commit/be30ce6d3cbe4316dedf68f4c60288235d855dc6))

### Bug Fixes

* **apollo-react:** label the UiPathMls vendor as UiPath ([932c350](https://github.com/UiPath/apollo-ui/commit/932c35094e64d9efbe9683016b0f5e57f221f171))

## [@uipath/apollo-react-v7.62.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.62.0...@uipath/apollo-react@7.62.1) (2026-12-03)

### Bug Fixes

* **apollo-react:** keep host locale spelling and fill late switches in ApI18nProvider ([74c1f37](https://github.com/UiPath/apollo-ui/commit/74c1f37813376ee168dcf0254d28ddbfd88f2eab))
* **apollo-react:** match host locales case-insensitively in ApI18nProvider ([ad57f62](https://github.com/UiPath/apollo-ui/commit/ad57f62b7c68e63eb208f32335725234cb05bb17))

## [@uipath/apollo-react-v7.62.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.61.0...@uipath/apollo-react@7.62.0) (2026-12-03)

### Features

* **apollo-react:** add a paused state and click handler to CanvasAutopilotStatus [MST-19227] ([bc21912](https://github.com/UiPath/apollo-ui/commit/bc21912104b761db361a6856feeb471f24535b04))

## [@uipath/apollo-react-v7.61.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.60.2...@uipath/apollo-react@7.61.0) (2026-12-02)

### Features

* **apollo-react:** add executionStartPointVariant for secondary triggers [MST-11943] ([d4c9d7b](https://github.com/UiPath/apollo-ui/commit/d4c9d7b6d2ce6038e35297ce8ad743360dec0649))
* **apollo-react:** swap start point adornment to a lightning bolt [MST-11943] ([8b563af](https://github.com/UiPath/apollo-ui/commit/8b563af5ef3c948174c41931593213adb7029c82))

### Bug Fixes

* **apollo-react:** fill filled bolt with the stroke token [MST-11943] ([3c9f5d9](https://github.com/UiPath/apollo-ui/commit/3c9f5d9cfb25117c02ea9257f5c29ea8cec8b313))

## [@uipath/apollo-react-v7.60.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.60.1...@uipath/apollo-react@7.60.2) (2026-12-02)

### Bug Fixes

* **apollo-react:** build the canvas toolbars' class constants without cn at import ([7ab3e90](https://github.com/UiPath/apollo-ui/commit/7ab3e9089c7f72461476ad9c0f3f5d6c09dcc095))

## [@uipath/apollo-react-v7.60.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.60.0...@uipath/apollo-react@7.60.1) (2026-12-02)

### Bug Fixes

* **apollo-react:** restore the plural and select keywords in de, fr and es-MX [ECS-2241] ([f5677db](https://github.com/UiPath/apollo-ui/commit/f5677dbc8d81d84de2d7e2ed438d480a066b6323))
* **apollo-react:** tell Smartling the decision-table catalog is ICU [ECS-2241] ([ee63386](https://github.com/UiPath/apollo-ui/commit/ee63386367ca7ca338167427bbacc2d74a37f034))

## [@uipath/apollo-react-v7.60.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.59.1...@uipath/apollo-react@7.60.0) (2026-12-02)

### Features

* **apollo-react:** add CanvasAutopilotStatus for canvas toolbars ([93d0677](https://github.com/UiPath/apollo-ui/commit/93d0677ad2ebc75de17a91b5619ec6d8239562af))
* **apollo-react:** animate the Autopilot mark in CanvasAutopilotStatus ([e53aca6](https://github.com/UiPath/apollo-ui/commit/e53aca681957b9c5ec07a12dfb09763dff942e1e))
* **apollo-react:** draw the Autopilot Spark mark in CanvasAutopilotStatus ([ff4e169](https://github.com/UiPath/apollo-ui/commit/ff4e169674a70074af32a76134d16ab2745ad875))
* **apollo-react:** enlarge CanvasAutopilotStatus and accept a custom icon ([029061e](https://github.com/UiPath/apollo-ui/commit/029061e7cb225aa09f1373a03dfbaeff56d69def))

### Bug Fixes

* **apollo-react:** keep the Autopilot draw loop and clear the stroke before it restarts ([0af0910](https://github.com/UiPath/apollo-ui/commit/0af0910423f3228db02d5cb739e5274409aef4d8))
* **apollo-react:** loop the Autopilot mark without a jump and follow reduced-motion changes ([eba1215](https://github.com/UiPath/apollo-ui/commit/eba12156986d71528029053ade00c6399e4934c1))
* **apollo-react:** make CanvasAutopilotStatus focusable when it has a description ([33a1543](https://github.com/UiPath/apollo-ui/commit/33a15438023ece3c5478a6a4c8469478b7dbe978))

## [@uipath/apollo-react-v7.59.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.59.0...@uipath/apollo-react@7.59.1) (2026-12-01)

### Bug Fixes

* **apollo-react:** fit band chips to one row, drop text card collapse, wrap links inline [ECS-2241] ([9841a57](https://github.com/UiPath/apollo-ui/commit/9841a574eb12468e0718946cc268c03df12b3707))
* **apollo-react:** keep the Wind thinking row clear of the action bar in compact mode ([0a8d342](https://github.com/UiPath/apollo-ui/commit/0a8d34225ee34d185b147cccfd0f86be65edc26e))

## [@uipath/apollo-react-v7.59.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.58.1...@uipath/apollo-react@7.59.0) (2026-12-01)

### Features

* **apollo-react:** add a uipath-glyph canvas icon ([56d493e](https://github.com/UiPath/apollo-ui/commit/56d493ee224b52ea5c1558590f90c32e58833305))

## [@uipath/apollo-react-v7.58.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.58.0...@uipath/apollo-react@7.58.1) (2026-11-30)

### Bug Fixes

* **apollo-react:** add the toolbar labels to the canvas English catalog ([6c6b7db](https://github.com/UiPath/apollo-ui/commit/6c6b7dba611905792358f5fc2bd776f852721493))
* **apollo-react:** label the Delete shortcut Del outside macOS ([2531ce0](https://github.com/UiPath/apollo-ui/commit/2531ce06a7fb03dec19d0544a8a9f5b4165f4ffa))
* **apollo-react:** localize the canvas toolbars' default labels ([bb7a857](https://github.com/UiPath/apollo-ui/commit/bb7a857455a98ba50f33098354aca3ce4ab2e9e4))

## [@uipath/apollo-react-v7.58.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.57.0...@uipath/apollo-react@7.58.0) (2026-11-30)

### Features

* **apollo-react:** add a selection toolbar and node align and distribute utilities ([f4c03e3](https://github.com/UiPath/apollo-ui/commit/f4c03e334be01e00dd07c88bd2b8418581409d98))
* **apollo-react:** add formatShortcut and share the canvas's macOS check ([da36c10](https://github.com/UiPath/apollo-ui/commit/da36c109ecd1e31c535660481225a5dfe4f48f1d))

## [@uipath/apollo-react-v7.57.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.56.0...@uipath/apollo-react@7.57.0) (2026-11-30)

### Features

* **apollo-react:** split ProbeCard into a reusable ProbeCardFrame [MST-18906] ([be7102e](https://github.com/UiPath/apollo-ui/commit/be7102e945b1940d258e577df2931bcac32c2ab1))

## [@uipath/apollo-react-v7.56.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.55.0...@uipath/apollo-react@7.56.0) (2026-11-27)

### Features

* **apollo-react:** export prefersReducedMotion and withViewportMotion [MST-18539] ([14040d1](https://github.com/UiPath/apollo-ui/commit/14040d1dc9168b868357cf65653ee32194b57fb4))

### Bug Fixes

* **apollo-react:** accept options without a duration in withViewportMotion ([17dff58](https://github.com/UiPath/apollo-ui/commit/17dff58767abed8e93b87d8226c53b9f50f2486c))

## [@uipath/apollo-react-v7.55.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.54.1...@uipath/apollo-react@7.55.0) (2026-11-26)

### Features

* **apollo-react:** animate node moves and canvas zoom by default [MST-18539] ([5be6625](https://github.com/UiPath/apollo-ui/commit/5be66251df84275692037b4919080d32c12d83e3))

## [@uipath/apollo-react-v7.54.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.54.0...@uipath/apollo-react@7.54.1) (2026-11-26)

### Bug Fixes

* **apollo-react:** drop Nvidia NIM from the BYO dialog [LLM-4518] ([7a8da1a](https://github.com/UiPath/apollo-ui/commit/7a8da1a24b9a88b0e1e80b51c5afc965282f0bce))
* **apollo-react:** word model name errors as AI Trust Layer does [LLM-4518] ([d9ae265](https://github.com/UiPath/apollo-ui/commit/d9ae265252cf375261a73c54f510459c0dca3fbb))

### Reverts

* **apollo-react:** keep the dialog's own model name errors [LLM-4518] ([6a078c3](https://github.com/UiPath/apollo-ui/commit/6a078c39ecd17f3720d3ea848550436fc66c4c53))

## [@uipath/apollo-react-v7.54.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.53.0...@uipath/apollo-react@7.54.0) (2026-11-26)

### Features

* **apollo-react:** let a node manifest cap its description at one line ([1b415b8](https://github.com/UiPath/apollo-ui/commit/1b415b8a836b423301cc8f5c6282324829c5774e))

## [@uipath/apollo-react-v7.53.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.52.0...@uipath/apollo-react@7.53.0) (2026-11-26)

### Features

* **apollo-react:** let a node manifest choose a shadow for dense graphs ([44dce09](https://github.com/UiPath/apollo-ui/commit/44dce0974f82d71d05805d178c9ac8632989cded))

## [@uipath/apollo-react-v7.52.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.51.0...@uipath/apollo-react@7.52.0) (2026-11-26)

### Features

* **apollo-react:** offer a mask action in the guardrail builder [AL-706] ([ec916fd](https://github.com/UiPath/apollo-ui/commit/ec916fdddbf24559f90e1f0fc3dee97df5825150))
* **apollo-react:** require a text detection scope for the mask action [AL-706] ([f4b95e0](https://github.com/UiPath/apollo-ui/commit/f4b95e09c473c002abd30af989f4fd6e9b96c386))

### Bug Fixes

* **apollo-react:** keep host parameter errors through the save-time revalidation [AL-706] ([7fb2af7](https://github.com/UiPath/apollo-ui/commit/7fb2af743f29f3a2c898de8de93d5681d5abd4df))

## [@uipath/apollo-react-v7.51.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.50.0...@uipath/apollo-react@7.51.0) (2026-11-25)

### Features

* **apollo-react:** let a wide node's name take more than one line ([95ffd99](https://github.com/UiPath/apollo-ui/commit/95ffd99f7242859c3d5a6bb2cbbca99c79df9765))

## [@uipath/apollo-react-v7.50.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.49.0...@uipath/apollo-react@7.50.0) (2026-11-25)

### Features

* **apollo-react:** let a node manifest choose a compact icon ([2d1c4fd](https://github.com/UiPath/apollo-ui/commit/2d1c4fd50b0ca88660130e8e34cfb4620beed1a2))

## [@uipath/apollo-react-v7.49.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.48.0...@uipath/apollo-react@7.49.0) (2026-11-25)

### Features

* **apollo-react:** let a node manifest choose its height [MST-18541] ([ebe6e64](https://github.com/UiPath/apollo-ui/commit/ebe6e644eea136086c779e7ce094327731664bbc))

## [@uipath/apollo-react-v7.48.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.47.0...@uipath/apollo-react@7.48.0) (2026-11-25)

### Features

* **apollo-react:** mark the Preview options of a guardrail enum [AL-738] ([4c2dbad](https://github.com/UiPath/apollo-ui/commit/4c2dbad8b19de5b457fba130b5540b1aa323675f))

## [@uipath/apollo-react-v7.47.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.46.1...@uipath/apollo-react@7.47.0) (2026-11-25)

### Features

* **apollo-react:** let the host name the rule name field, show graph mark tooltips [ECS-2139] ([4a91c4b](https://github.com/UiPath/apollo-ui/commit/4a91c4bff6f9d24d030bb16c5df4b3cf77a36937))

## [@uipath/apollo-react-v7.46.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.46.0...@uipath/apollo-react@7.46.1) (2026-11-24)

### Bug Fixes

* **apollo-react:** set the rule drag preview inert from the DOM for React 18 ([7ab9757](https://github.com/UiPath/apollo-ui/commit/7ab9757dce238fb14be0123862c5600a68727fb7))

## [@uipath/apollo-react-v7.46.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.45.0...@uipath/apollo-react@7.46.0) (2026-11-24)

### Features

* **apollo-react:** drag rules to reorder them in the Text view [ECS-2139] ([da91004](https://github.com/UiPath/apollo-ui/commit/da91004decf0dc49c97432d75e4b70832a8105e0))
* **apollo-react:** name a rule in place from its card [ECS-2139] ([e90f2e2](https://github.com/UiPath/apollo-ui/commit/e90f2e24e7f1fce075d50417d04fe6fa90917379))
* **apollo-react:** reach a line's mark message from the keyboard on its glyph [ECS-2139] ([fcd6e26](https://github.com/UiPath/apollo-ui/commit/fcd6e26ce064e22fb827d805be951fd1a9d72a11))

### Bug Fixes

* **apollo-react:** anchor a rule's message to its glyph [ECS-2139] ([d15d3f4](https://github.com/UiPath/apollo-ui/commit/d15d3f4e867d19435aa1f69c33e0c648a53781dc))
* **apollo-react:** centre a rule drag's drop line in its gap with one indicator [ECS-2139] ([1881827](https://github.com/UiPath/apollo-ui/commit/1881827e1a90785673063333d80ddec50f294b6f))
* **apollo-react:** drop a drag where the pointer is released [ECS-2139] ([cea188f](https://github.com/UiPath/apollo-ui/commit/cea188ffea97bcea1894b4e153339ea8025256da))
* **apollo-react:** drop a rule drag where the pointer last moved, as the grid does [ECS-2139] ([4251b95](https://github.com/UiPath/apollo-ui/commit/4251b95c3d62721740d7c88a3752024f5ef4e933))
* **apollo-react:** drop a rule with the host's current move at the card under the pointer [ECS-2139] ([39042d7](https://github.com/UiPath/apollo-ui/commit/39042d77ea456fc5f45d1e066b2cadc26e55c399))
* **apollo-react:** drop at release only for rule drags, leaving the grid as it was [ECS-2139] ([57d3ff7](https://github.com/UiPath/apollo-ui/commit/57d3ff7e6b77551e545d7f2129157012708d486a))
* **apollo-react:** end an unmarked line and a title row at the card edge [ECS-2139] ([b0e3fa1](https://github.com/UiPath/apollo-ui/commit/b0e3fa19e526882fc018c4d8b2e0c40ac0ccd650))
* **apollo-react:** end each card line in one slot and float an unnamed rule's actions [ECS-2139] ([ec0dbd5](https://github.com/UiPath/apollo-ui/commit/ec0dbd50fdd31ad349889ac27540a6e2073eea25))
* **apollo-react:** float a card's actions at its edge unless its first line has a mark [ECS-2139] ([6f410f9](https://github.com/UiPath/apollo-ui/commit/6f410f9e026fc450e34e0d7be75a7b54d2d017a8))
* **apollo-react:** follow a drop gap that moves under a rule drag [ECS-2139] ([9ee7e90](https://github.com/UiPath/apollo-ui/commit/9ee7e902bbed8ba8be0bc6b3b94c47febdfe6cf0))
* **apollo-react:** keep a floating card's actions left of its glyph column [ECS-2139] ([21640cc](https://github.com/UiPath/apollo-ui/commit/21640cc66a5093fd1b382fe91829a69b6644978b))
* **apollo-react:** leave a focused glyph's keys out of cell editing [ECS-2139] ([22a74e9](https://github.com/UiPath/apollo-ui/commit/22a74e967f914b9c9c5ea0398a13560c781d1217))
* **apollo-react:** leave rule deletion to its menu and name the card actions in tooltips [ECS-2139] ([d0b2f7d](https://github.com/UiPath/apollo-ui/commit/d0b2f7daf5cae7f93393237709f7ac4ab178e780))
* **apollo-react:** offer allowed values only on output columns [ECS-2139] ([1aa8052](https://github.com/UiPath/apollo-ui/commit/1aa805225d187f51737c2b4a51f095942c8aa08b))
* **apollo-react:** show a mark's message only while the pointer is on it [ECS-2139] ([2a2d937](https://github.com/UiPath/apollo-ui/commit/2a2d937b82aa5218996a5b55dd8ea060f8a535d0))
* **apollo-react:** size the hit-policy chip as the column chips [ECS-2139] ([44652cf](https://github.com/UiPath/apollo-ui/commit/44652cf2964fde0bc8eab5fa5a01a89441a6c5f6))

## [@uipath/apollo-react-v7.45.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.44.2...@uipath/apollo-react@7.45.0) (2026-11-24)

### Features

* **apollo-react:** add a DMN flow manifest with token tile colours and icons [MST-18545] ([5212f3d](https://github.com/UiPath/apollo-ui/commit/5212f3d3978458961c1a43513ba3fcc9c2f511f4))

### Bug Fixes

* **apollo-react:** keep corner badges inside a pill node's round ends ([f5f6382](https://github.com/UiPath/apollo-ui/commit/f5f6382d60e88a4ed81bc5a08e4e8631733cb35b))

## [@uipath/apollo-react-v7.44.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.44.1...@uipath/apollo-react@7.44.2) (2026-11-24)

### Bug Fixes

* **apollo-react:** draw the canvas dot grid on the snap grid ([5429e93](https://github.com/UiPath/apollo-ui/commit/5429e9325216fcde66d728ed387ab375b28332bf))

## [@uipath/apollo-react-v7.44.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.44.0...@uipath/apollo-react@7.44.1) (2026-11-24)

### Bug Fixes

* **apollo-wind:** make each JsonTree row one screen reader stop [MST-14373] ([92bd3ea](https://github.com/UiPath/apollo-ui/commit/92bd3eaf248e2a9958f9f4b48112d8fd4e535bb0))

## [@uipath/apollo-react-v7.44.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.43.0...@uipath/apollo-react@7.44.0) (2026-11-24)

### Features

* **apollo-react:** label the BYO dialog's model alias step [LLM-4518] ([c7c2d5a](https://github.com/UiPath/apollo-ui/commit/c7c2d5a879352790e3713e448e57deee166fdbef))
* **apollo-react:** switch a saved AWS connection to Bedrock once the user agrees [LLM-4518] ([ea2c2d4](https://github.com/UiPath/apollo-ui/commit/ea2c2d4746a9b78af63f8bcd4bc506b5337670bf))
* **apollo-wind:** keep the BYO dialog's steps in order and try failed loads again [LLM-4518] ([d0bc50f](https://github.com/UiPath/apollo-ui/commit/d0bc50ff3148f4f2bfc973e0b426654f576c6c4f))
* **apollo-wind:** name the button past a BYO failure, retry only what can change [LLM-4518] ([f666d0c](https://github.com/UiPath/apollo-ui/commit/f666d0c06655385bbd52ca1bb6dd3da5e03c30cb))

### Bug Fixes

* **apollo-react:** check a BYO AWS connection's auth type again when switching it [LLM-4518] ([fe12d00](https://github.com/UiPath/apollo-ui/commit/fe12d0025adbdf5c391fdb86245408c09b393848))
* **apollo-react:** connect Bedrock with access keys only, for its runtime [LLM-4518] ([497d15b](https://github.com/UiPath/apollo-ui/commit/497d15b6867f6e32b3788353f5a7cbd05ecbdea2))
* **apollo-react:** leave a saved AWS connection for another service unedited [LLM-4518] ([fe50262](https://github.com/UiPath/apollo-ui/commit/fe502627e00a8de107888ff83d3689094ea77fb1))
* **apollo-react:** never resubmit a BYO AWS connection with an unoffered auth type [LLM-4518] ([8946741](https://github.com/UiPath/apollo-ui/commit/89467419970155a521d6598247e8a22b13f66768))
* **apollo-react:** read a missing BYO auth type as the connector default [LLM-4518] ([a295106](https://github.com/UiPath/apollo-ui/commit/a295106b273656973b9f4a4649b1699c2f33185b))
* **apollo-react:** read a saved BYO connection through a fresh session [LLM-4518] ([8d3bb96](https://github.com/UiPath/apollo-ui/commit/8d3bb968fb6582809363c9065e43ba7cb7cb8552))
* **apollo-react:** read every page of folders in the BYO dialog [LLM-4518] ([38d0bf7](https://github.com/UiPath/apollo-ui/commit/38d0bf78f4ef83ef75b3e5623972e4f75fcaebab))
* **apollo-react:** refuse BYO edits that would stay outside offered folders [LLM-4518] ([32f6d66](https://github.com/UiPath/apollo-ui/commit/32f6d66b70e100e4ffed5c3becbd4fe454971fd1))
* **apollo-react:** save BYO connections only in folders AI Trust Layer allows [LLM-4518] ([a91796e](https://github.com/UiPath/apollo-ui/commit/a91796e03c22116bcbac65b3750cd3ab257e8317))
* **apollo-react:** show the folder guidance in the BYO dialog's message [LLM-4518] ([4922798](https://github.com/UiPath/apollo-ui/commit/49227981d7a8dab915b23e962abfe594cc5fb2fa))
* **apollo-react:** stop guessing from its name which BYO model can be used [LLM-4518] ([75fccc6](https://github.com/UiPath/apollo-ui/commit/75fccc6e6baad9338dcab7571e174d1b03c63ccc))
* **apollo-react:** suggest no retry for a BYO connection refused for good [LLM-4518] ([e404502](https://github.com/UiPath/apollo-ui/commit/e4045028cacdc5552e84adea80d3a934d51adc15))
* **apollo-react:** switch a BYO AWS connection only for an offered auth type [LLM-4518] ([a542da2](https://github.com/UiPath/apollo-ui/commit/a542da2bdb1c9cf845269b5974fca6433e2ec318))
* **apollo-react:** word a BYO AWS connection switch without its setting name [LLM-4518] ([56520ab](https://github.com/UiPath/apollo-ui/commit/56520ab278ad8f31209d80977ce9f821203f5df9))

## [@uipath/apollo-react-v7.43.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.42.0...@uipath/apollo-react@7.43.0) (2026-11-24)

### Features

* **apollo-react:** add setSpacing to the chat service ([5ea00b7](https://github.com/UiPath/apollo-ui/commit/5ea00b7bf37817b35cd69fbf2ef1e5f0adc9eb70))

## [@uipath/apollo-react-v7.42.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.41.1...@uipath/apollo-react@7.42.0) (2026-11-23)

### Features

* **apollo-react:** add Flow's handle "+" to Case stages ([ec85c38](https://github.com/UiPath/apollo-ui/commit/ec85c3858ea89458ed19ab838f3075cf802876d4))

## [@uipath/apollo-react-v7.41.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.41.0...@uipath/apollo-react@7.41.1) (2026-11-23)

### Bug Fixes

* **apollo-react:** build graph text bodies only near the scrollport [ECS-2218] ([7b066f5](https://github.com/UiPath/apollo-ui/commit/7b066f56abe204657f7b9a2bd0b2f21bbb345be3))

## [@uipath/apollo-react-v7.41.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.40.1...@uipath/apollo-react@7.41.0) (2026-11-23)

### Features

* **apollo-react:** decision text view matches design [ECS-2218] ([03d56fb](https://github.com/UiPath/apollo-ui/commit/03d56fbaf68c6e48f0bccfd3a89bdd5ce315b92b))
* **apollo-react:** show a rule's name as its card title [ECS-2218] ([fe72763](https://github.com/UiPath/apollo-ui/commit/fe72763ed7aa1a6d5838370481943f4ea42207c3))

### Bug Fixes

* **apollo-react:** name a titled rule card after its rule name [ECS-2218] ([25cb2cd](https://github.com/UiPath/apollo-ui/commit/25cb2cd34eb13606eec252c0b48ccbd763319d7f))

## [@uipath/apollo-react-v7.40.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.40.0...@uipath/apollo-react@7.40.1) (2026-11-23)

### Bug Fixes

* **l10n:** 2 translation fixes from review ([d1627de](https://github.com/UiPath/apollo-ui/commit/d1627de3b413f59bf739c19859e88c196959d4d9))

## [@uipath/apollo-react-v7.40.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.39.0...@uipath/apollo-react@7.40.0) (2026-11-20)

### Features

* **apollo-react:** show a host image on the Wind chat's first run ([83cb973](https://github.com/UiPath/apollo-ui/commit/83cb9733616476acfb02a3e2ec5164fd606d6138))

## [@uipath/apollo-react-v7.39.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.38.0...@uipath/apollo-react@7.39.0) (2026-11-20)

### Features

* **apollo-react:** show configurable info links in the chat footer ([9ab9f2b](https://github.com/UiPath/apollo-ui/commit/9ab9f2be8ee0172081ec3d142f2b0aa20f084559))

### Bug Fixes

* **apollo-react:** preview complete HTML blocks by default in the Wind chat ([b486591](https://github.com/UiPath/apollo-ui/commit/b4865918aa18eecafdfeced142b03d3defcf8ba2))

## [@uipath/apollo-react-v7.38.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.37.1...@uipath/apollo-react@7.38.0) (2026-11-20)

### Features

* **apollo-react:** keep the rule number chip in the Text views [ECS-2218] ([25edb11](https://github.com/UiPath/apollo-ui/commit/25edb110dd3d8f9a15ab27492862366529abff53))
* **apollo-react:** match the Text views' styling to the Studio Web design [ECS-2218] ([9bc570f](https://github.com/UiPath/apollo-ui/commit/9bc570faae5cba322702d6b02bd3db8632c6d8bf))

### Bug Fixes

* **apollo-react:** show rule numbers only when numbered, as on main [ECS-2218] ([d9f922d](https://github.com/UiPath/apollo-ui/commit/d9f922dc7386d7e89d03984ddc81964af6ff44c1))
* **apollo-react:** test citation names by behaviour [ECS-2220] ([645a418](https://github.com/UiPath/apollo-ui/commit/645a41848183b51a24eb4082c6e9f11beaece03d))

## [@uipath/apollo-react-v7.37.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.37.0...@uipath/apollo-react@7.37.1) (2026-11-20)

### Bug Fixes

* **apollo-react:** hint the read view's citation keys and word citation names as a select [ECS-2220] ([d6c47b6](https://github.com/UiPath/apollo-ui/commit/d6c47b628deee2d6ef728a504cf640211ddfba57))

## [@uipath/apollo-react-v7.37.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.36.0...@uipath/apollo-react@7.37.0) (2026-11-19)

### Features

* **apollo-react:** edit DecisionText cards inside DecisionGraphText [ECS-2217] ([347a474](https://github.com/UiPath/apollo-ui/commit/347a474b1b06a50fff5120e4552b2691ef59dcf5))
* **apollo-react:** optional citations, out of the read-view tab order, named apart [ECS-2150] ([e498203](https://github.com/UiPath/apollo-ui/commit/e498203ea18dc1de9728b0914ac4b86a0b9e75de))
* **apollo-react:** show source citations in DecisionText and DecisionGraphText [ECS-2150] ([e9df2ae](https://github.com/UiPath/apollo-ui/commit/e9df2aeb6c9e5ec99808397dd44fc3d2727002b4))

### Bug Fixes

* **apollo-react:** export liveSelection so graph hosts drop stale selections [ECS-2217] ([e20ca9b](https://github.com/UiPath/apollo-ui/commit/e20ca9b1fbf391f542400513660e68880911744f))
* **apollo-react:** reuse hasStop in liveSelection [ECS-2217] ([7aedcbc](https://github.com/UiPath/apollo-ui/commit/7aedcbc4307c2068badf17ee5929848794391d00))

## [@uipath/apollo-react-v7.36.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.35.0...@uipath/apollo-react@7.36.0) (2026-11-19)

### Features

* **apollo-react:** DecisionText takes undo and redo [ECS-2139] ([102085b](https://github.com/UiPath/apollo-ui/commit/102085b6004728250ff31c50273d8c5664187483))

### Bug Fixes

* **apollo-wind:** animate the canvas glow on a compositor-only ring [ECS-2178] ([8a66349](https://github.com/UiPath/apollo-ui/commit/8a663491752cfa12338402500e5d9c643c78eef0))

## [@uipath/apollo-react-v7.35.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.34.0...@uipath/apollo-react@7.35.0) (2026-11-19)

### Features

* **apollo-react:** reveal a linked decision in place in the graph text view [ECS-2216] ([ee660b2](https://github.com/UiPath/apollo-ui/commit/ee660b23cee61d19c05b0d07baf82ae7d4f57512))

## [@uipath/apollo-react-v7.34.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.33.0...@uipath/apollo-react@7.34.0) (2026-11-19)

### Features

* **apollo-react:** add a notify prop for the Community dialog's confirmation [LLM-4518] ([9c1caed](https://github.com/UiPath/apollo-ui/commit/9c1caed4354fb4ec1f71602c531f84e66ff030dc))
* **apollo-react:** add an inline BYO dialog to ModelPicker for Community [LLM-4518] ([555d955](https://github.com/UiPath/apollo-ui/commit/555d9550893ce8ca04646024282191e90d5700a8))
* **apollo-react:** edit Community BYO models and connections inline [LLM-4518] ([a906835](https://github.com/UiPath/apollo-ui/commit/a9068356c30f4842762834a1eabe250efa8b0084))
* **apollo-react:** match AI Trust Layer's BYO form in the Community dialog [LLM-4518] ([2a754b9](https://github.com/UiPath/apollo-ui/commit/2a754b9b195b552d99b4a2617fce19bc9c56c7bb))

### Bug Fixes

* **apollo-react:** address review findings on the Community BYO picker [LLM-4518] ([9563172](https://github.com/UiPath/apollo-ui/commit/956317221fe967af3d2671c7e27d90c04b62bc3c))
* **apollo-react:** edit every BYO model inline in the Community dialog [LLM-4518] ([326cd82](https://github.com/UiPath/apollo-ui/commit/326cd82d247758503680b99210608181757caa58))
* **apollo-react:** harden Community BYO saves and edits in ModelPicker [LLM-4518] ([f519795](https://github.com/UiPath/apollo-ui/commit/f51979536d26fa1a67c4b0f0ae349a462de3582e))
* **apollo-react:** keep the user's pick and report the saved folder [LLM-4518] ([5cd8bb5](https://github.com/UiPath/apollo-ui/commit/5cd8bb531550b72e0a9ce15ce0dab037b2860f9e))
* **apollo-react:** list more image and video models as not supported [LLM-4518] ([ca7a6e9](https://github.com/UiPath/apollo-ui/commit/ca7a6e98d4cb770da203189133370e1b4734ade5))
* **apollo-react:** look up model names as own properties only [LLM-4518] ([56b935d](https://github.com/UiPath/apollo-ui/commit/56b935d79f8911f163697dba32b9d3300b3ce486))
* **apollo-react:** no edit fallback in Community, require a finished session [LLM-4518] ([e776e42](https://github.com/UiPath/apollo-ui/commit/e776e426ec89327f110d0c03924e9dfa06080810))
* **apollo-react:** read the edited connection's form from its provider [LLM-4518] ([e2eb591](https://github.com/UiPath/apollo-ui/commit/e2eb59180b0e683ab0cb954d35501aabf6739648))
* **apollo-react:** refuse to edit a connection of an unoffered auth type [LLM-4518] ([1c1f59b](https://github.com/UiPath/apollo-ui/commit/1c1f59b9803e9febeadde702fc5f8dd2b7d8a0b1))
* **apollo-react:** select a saved model only from a catalog loaded after the save [LLM-4518] ([ca1f0ed](https://github.com/UiPath/apollo-ui/commit/ca1f0ed814884a17a2dd7c716af57bfd38a40d91))
* **apollo-react:** select a saved model only when the picker offers it [LLM-4518] ([07a1776](https://github.com/UiPath/apollo-ui/commit/07a17760ff5741b7143c52a2f4cc364269121f0a))
* **apollo-react:** select an edited model from the saved folder's catalog [LLM-4518] ([8b17661](https://github.com/UiPath/apollo-ui/commit/8b1766114158af7eee71c750b2afaa07719db3f2))
* **apollo-react:** show the credentials of a single-auth-type connector [LLM-4518] ([8abd5ea](https://github.com/UiPath/apollo-ui/commit/8abd5ea91ba7f8e9bf10f0196d6191a94567d75a))

## [@uipath/apollo-react-v7.33.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.32.0...@uipath/apollo-react@7.33.0) (2026-11-19)

### Features

* **apollo-react:** draw project types with Studio Web's product icons [MST-17191] ([0d2fdaa](https://github.com/UiPath/apollo-ui/commit/0d2fdaab48ab7a79b659507549e6c8b0cc7d2838))

### Bug Fixes

* **apollo-react:** keep the decision table's last-row hover inside the table ([0efd4a3](https://github.com/UiPath/apollo-ui/commit/0efd4a3c6cf743f2213ff588dc53422a36671e51))

## [@uipath/apollo-react-v7.32.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.31.1...@uipath/apollo-react@7.32.0) (2026-11-19)

### Features

* **apollo-react:** export the shared node handle visibility rule [MST-17835] ([b889f90](https://github.com/UiPath/apollo-ui/commit/b889f9082965c2c924696de8dc24093975e9e93c))

## [@uipath/apollo-react-v7.31.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.31.0...@uipath/apollo-react@7.31.1) (2026-11-19)

### Bug Fixes

* **apollo-react:** name the agent type icon on agent nodes [AG-916] ([d1d8abd](https://github.com/UiPath/apollo-ui/commit/d1d8abd414c866045995d63d43b7e4287e0956ed))

## [@uipath/apollo-react-v7.31.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.30.1...@uipath/apollo-react@7.31.0) (2026-11-18)

### Features

* **apollo-react:** act on decisions from the decision graph text view [ECS-2179] ([ebe684f](https://github.com/UiPath/apollo-ui/commit/ebe684fa4d180be51525bfb420f8119764a0f550))

## [@uipath/apollo-react-v7.30.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.30.0...@uipath/apollo-react@7.30.1) (2026-11-18)

### Bug Fixes

* **apollo-react:** extract every decision-table string into the catalog [ECS-2188] ([cd0c96d](https://github.com/UiPath/apollo-ui/commit/cd0c96d6267fc62e0611ca94f2baa2f37cf7e09a))
* **apollo-react:** keep the decision-table catalog tests cheap under coverage [ECS-2188] ([7441f9e](https://github.com/UiPath/apollo-ui/commit/7441f9e20272790e5d8e2dfb3a7e551551836b73))

## [@uipath/apollo-react-v7.30.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.29.0...@uipath/apollo-react@7.30.0) (2026-11-18)

### Features

* **apollo-wind:** edit field rules with ConditionsEditor and RulesEditor [MST-16146] ([959f90d](https://github.com/UiPath/apollo-ui/commit/959f90daefdb390fdc2282816c6e242b606f81cf))

## [@uipath/apollo-react-v7.29.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.28.0...@uipath/apollo-react@7.29.0) (2026-11-18)

### Features

* **apollo-react:** type the graph's logic, marks, targets and expansion as unions [ECS-2139] ([d89cfa6](https://github.com/UiPath/apollo-ui/commit/d89cfa6c7738aad33174a4543e03ee934b51856f))

## [@uipath/apollo-react-v7.28.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.27.0...@uipath/apollo-react@7.28.0) (2026-11-18)

### Features

* **apollo-react:** edit the text view's values in the host's operators [ECS-2139] ([5d2cfb1](https://github.com/UiPath/apollo-ui/commit/5d2cfb118ad928f0e30457f21dbb8c4b1c1e2b27))
* **apollo-react:** keep the typed text and raw held values in the value popover [ECS-2139] ([9b4e5b6](https://github.com/UiPath/apollo-ui/commit/9b4e5b641864ed084508d0637e68deb92865abc3))
* **apollo-react:** word the text view's refusals from the host [ECS-2139] ([7bbe958](https://github.com/UiPath/apollo-ui/commit/7bbe958eb80624226dee8f21d71726fc17436e83))

## [@uipath/apollo-react-v7.27.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.26.0...@uipath/apollo-react@7.27.0) (2026-11-17)

### Features

* **apollo-react:** type the text view's columns in the host's column types [ECS-2139] ([30ae09a](https://github.com/UiPath/apollo-ui/commit/30ae09a1c90fbe87b45dac9298f24e01ae168ce7))
* **apollo-react:** word the text view's hit policy from a host catalog [ECS-2139] ([f73083c](https://github.com/UiPath/apollo-ui/commit/f73083c5b8824cc57b451bc061aeadbc6338e978))

## [@uipath/apollo-react-v7.26.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.25.0...@uipath/apollo-react@7.26.0) (2026-11-17)

### Features

* **apollo-react:** drop the text views' label override props [ECS-2139] ([6347966](https://github.com/UiPath/apollo-ui/commit/63479665d46c96bdcb8427035e757301e04aba09))
* **apollo-react:** map the grid's selection to the text view and back [ECS-2139] ([cf4a795](https://github.com/UiPath/apollo-ui/commit/cf4a79573b7bbb4d203e5a70733dfb249d6f12d3))
* **apollo-react:** pass the text view's mode as one tagged prop [ECS-2139] ([09fb639](https://github.com/UiPath/apollo-ui/commit/09fb639d7f06f977cb14eb3e1da192e385cf6b43))
* **apollo-react:** tag a text selection as a rule or a cell [ECS-2139] ([ee78a81](https://github.com/UiPath/apollo-ui/commit/ee78a811b429b1ba2e631c3276936c8944a7190d))

## [@uipath/apollo-react-v7.25.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.24.1...@uipath/apollo-react@7.25.0) (2026-11-17)

### Features

* **apollo-react:** add a host column-type module for DecisionText [ECS-2139] ([66122dc](https://github.com/UiPath/apollo-ui/commit/66122dcfe5a054da9d8dc505ee60aa09580dd993))
* **apollo-react:** add a polite live region hook for DecisionText [ECS-2139] ([7bd4831](https://github.com/UiPath/apollo-ui/commit/7bd48315f5946227d08bbca55c70f044ce3d1f35))
* **apollo-react:** browse a decision graph's rules from a minimap [ECS-2149] ([8609af3](https://github.com/UiPath/apollo-ui/commit/8609af3c9104d1604425442fa5eef687600de90a))
* **apollo-react:** build the hit-policy menu from a host-typed catalog [ECS-2139] ([bec145e](https://github.com/UiPath/apollo-ui/commit/bec145e8fba8aedc21e272c35c265e68b37d7a1b))

### Bug Fixes

* **apollo-react:** float the minimap launcher top-left as designed [ECS-2149] ([c82b879](https://github.com/UiPath/apollo-ui/commit/c82b8799c07f9cd46dcec6ac95e0e41012586dcc))
* **apollo-react:** focus a popover select's trigger when the host names no target [ECS-2139] ([562b677](https://github.com/UiPath/apollo-ui/commit/562b677bc6d7b45543934cdd6b7ad38856ff214e))
* **apollo-react:** fold minimap search and labels with one case fold [ECS-2149] ([785a54d](https://github.com/UiPath/apollo-ui/commit/785a54d48fbaf173f2a3e6596e401d087b9ff0b5))
* **apollo-react:** give the graph minimap its own toolbar row [ECS-2149] ([40b589c](https://github.com/UiPath/apollo-ui/commit/40b589caab97cb6828955446e1d028aec7492546))
* **apollo-react:** keep the minimap where the reader scrolls it [ECS-2149] ([caca91e](https://github.com/UiPath/apollo-ui/commit/caca91e7d40854662094028862cc3ff35a568f30))
* **apollo-react:** key minimap rows by decision and rule, search every condition [ECS-2149] ([611a4f1](https://github.com/UiPath/apollo-ui/commit/611a4f1cf1967c552f95322ab44077d9c92229c9))
* **apollo-react:** key minimap rows by id so new results remeasure [ECS-2149] ([31668fc](https://github.com/UiPath/apollo-ui/commit/31668fc826a3839f7ff766c54243e7b19b7ed146))
* **apollo-react:** land a far graph reveal in one jump [ECS-2149] ([bf6718e](https://github.com/UiPath/apollo-ui/commit/bf6718e1e8b7eef720ccf8298348fd1f3ac785b1))
* **apollo-react:** leave minimap keys to an IME while it composes [ECS-2149] ([8b45b6b](https://github.com/UiPath/apollo-ui/commit/8b45b6b01f09021abae4b1956be36e28a3ab0681))
* **apollo-react:** match minimap search on the original label, not its lowercase [ECS-2149] ([487270b](https://github.com/UiPath/apollo-ui/commit/487270b7c5dd4bf6bef6e8bcf8caf8c8894b1dce))

## [@uipath/apollo-react-v7.24.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.24.0...@uipath/apollo-react@7.24.1) (2026-11-17)

### Bug Fixes

* **apollo-react:** keep a picked-up stage task's row named by the task ([6124870](https://github.com/UiPath/apollo-ui/commit/61248705509fd69ab2c3fa8c11784c5dea8acda0))
* **apollo-react:** keep canvas node keys from acting on the stage from its tasks ([974af4c](https://github.com/UiPath/apollo-ui/commit/974af4c61e4152591a5030e7cbaa2658d4fd8fa1))
* **apollo-react:** keep keyboard focus on a stage task while it is moved ([88ff18d](https://github.com/UiPath/apollo-ui/commit/88ff18db911c8c73ef4a1c4c8e86a365c6859839))
* **apollo-react:** keep pointer drag and pan off stage tasks whether or not they reorder [MST-12262] ([d728a03](https://github.com/UiPath/apollo-ui/commit/d728a0327320baf9815381042cb326b0600f1087))
* **apollo-react:** keep stage task group keys when a group gains or loses a task [MST-12262] ([4e7d9cc](https://github.com/UiPath/apollo-ui/commit/4e7d9cc93baef38c3ee376b870051ec498fd184e))
* **apollo-react:** key stage task groups by their tasks so reordering keeps focus [MST-12262] ([812568c](https://github.com/UiPath/apollo-ui/commit/812568cae5b531a7e4ebc9c719cd6d0ab29c186a))
* **apollo-react:** let keyboard users open tasks in a stage that cannot be reordered ([9aff20e](https://github.com/UiPath/apollo-ui/commit/9aff20e4e290b4edb2017cfa61344c8551671b28))
* **apollo-react:** make a read-only stage task keyboard-openable only when the host opens tasks ([d96b477](https://github.com/UiPath/apollo-ui/commit/d96b47740ef7fe04f7af5c58b78a8e8ece44a8c0))
* **apollo-react:** open a read-only stage task from its label instead of the card ([7037cde](https://github.com/UiPath/apollo-ui/commit/7037cde91f7adce1b8694460806d7946f761d4ad))
* **apollo-react:** open a stage task once per keypress and show which task has focus ([55b3150](https://github.com/UiPath/apollo-ui/commit/55b3150348f25e04c5040707445bcb2f74bc4ebb))
* **apollo-react:** open a stage task with Enter instead of picking it up ([4b93c2b](https://github.com/UiPath/apollo-ui/commit/4b93c2bfcd385fd17feda0e641f12b48f4680961))
* **apollo-react:** pass the opening event to the stage onTaskClick ([4e6a2a1](https://github.com/UiPath/apollo-ui/commit/4e6a2a167a13a4267ee1f1b1bcd722cba48cf55b))
* **apollo-react:** refocus a dropped stage task after a late host reorder [MST-12262] ([5b5c498](https://github.com/UiPath/apollo-ui/commit/5b5c4985f6b072dc6a70c77ac7e0d1ba1bb0f7c1))
* **apollo-react:** refocus a stage task only after a focused drop commits a reorder [MST-12262] ([511a4c7](https://github.com/UiPath/apollo-ui/commit/511a4c792c1c339d0d7d8570567a53280f09ea00))
* **apollo-react:** tell screen readers how to open and reorder a stage task ([69bf2d2](https://github.com/UiPath/apollo-ui/commit/69bf2d23693a68be8c3fbbc5e808005dca5de529))

## [@uipath/apollo-react-v7.24.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.23.0...@uipath/apollo-react@7.24.0) (2026-11-17)

### Features

* **apollo-react:** open a graph decision on double-click or Alt+Enter [ECS-2149] ([8066436](https://github.com/UiPath/apollo-ui/commit/806643696038b77862587509db092757e88c7129))
* **apollo-react:** read a decision graph as text, one card per decision [ECS-2149] ([2b88f48](https://github.com/UiPath/apollo-ui/commit/2b88f483d1827cf8fa4ebd82b434496ea4c37653))

### Bug Fixes

* **apollo-react:** clip an open graph body to its card's rounded corners [ECS-2149] ([e63648d](https://github.com/UiPath/apollo-ui/commit/e63648d5423ae77839e94bcd33fb870eeda7634d))
* **apollo-react:** focus a far revealed rule in read mode, fold IO batches in order [ECS-2149] ([147f593](https://github.com/UiPath/apollo-ui/commit/147f5931727db49c084a2a5f7d4099a7c9170504))
* **apollo-react:** give graph story bodies every DecisionText edit action [ECS-2149] ([20e7515](https://github.com/UiPath/apollo-ui/commit/20e75151a90be3279f7d356fde87f247b5b5e557))
* **apollo-react:** never scroll when a mark is clicked [ECS-2149] ([a9fbdc3](https://github.com/UiPath/apollo-ui/commit/a9fbdc3892393b438dc15a81fdfd9f13774dc7aa))
* **apollo-react:** scroll from a reference link, flash a far mark target [ECS-2149] ([becdc32](https://github.com/UiPath/apollo-ui/commit/becdc322100d5ea9ea3750ac92c37b994ae62301))
* **apollo-react:** window the graph's decision bodies to the scrollport [ECS-2149] ([3680294](https://github.com/UiPath/apollo-ui/commit/36802946086febb5f3fd50209453460273f4ec7e))

## [@uipath/apollo-react-v7.23.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.22.0...@uipath/apollo-react@7.23.0) (2026-11-17)

### Features

* **apollo-react:** let decision text size to its rules and scroll in an ancestor [ECS-2149] ([4df7911](https://github.com/UiPath/apollo-ui/commit/4df7911e0c6ce283b04ac835425406ae3d2fa13d))

### Bug Fixes

* **apollo-react:** cancel on unmount only an editor that is still unsettled [ECS-2149] ([64fd769](https://github.com/UiPath/apollo-ui/commit/64fd76981547bd052069b158874ffbaeaf602428))
* **apollo-react:** hide the mark tooltip when anything holding the view scrolls [ECS-2149] ([a67191b](https://github.com/UiPath/apollo-ui/commit/a67191b538fb2c9e22bb6ec1965cc1f78f2df8b5))
* **apollo-react:** resolve a percentage scroll-padding-top against the scrollport [ECS-2149] ([52526f6](https://github.com/UiPath/apollo-ui/commit/52526f6006248e2ccf9b1305ccfe3ca3d572f7c8))
* **apollo-react:** reveal rules and stops in a named container with native scrollIntoView [ECS-2149] ([05586b2](https://github.com/UiPath/apollo-ui/commit/05586b20ad915202e7a8858a922ba6e827b42fbc))
* **apollo-react:** rewindow when a decision text spacer enters the named container [ECS-2149] ([56de826](https://github.com/UiPath/apollo-ui/commit/56de82671207edf944ff79bd51a73aba80e16a9c))
* **apollo-react:** take the scroll container from the host and leave unmount to it [ECS-2149] ([c1d51b4](https://github.com/UiPath/apollo-ui/commit/c1d51b463b80a2695877340dce3ee1751ad8f5dc))
* **apollo-react:** track the window height on the page and settle reopened editors [ECS-2149] ([237bbaf](https://github.com/UiPath/apollo-ui/commit/237bbaf9ff811d9a3d4e798a7044b545eb03b3a6))
* **apollo-react:** window decision text against the page when no ancestor scrolls [ECS-2149] ([9443398](https://github.com/UiPath/apollo-ui/commit/9443398f0813cfcbc5a25e0fb4f9e39582cc411f))

## [@uipath/apollo-react-v7.22.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.21.1...@uipath/apollo-react@7.22.0) (2026-11-16)

### Features

* **apollo-react:** show a decision table's changes in the text view [ECS-2153] ([aa083fa](https://github.com/UiPath/apollo-ui/commit/aa083fa7b2ca54ebe188105ea6d025c01a834c96))

### Bug Fixes

* **apollo-react:** bound diff lines, mark valueless conditions, unique fold ids ([faeafeb](https://github.com/UiPath/apollo-ui/commit/faeafeb8f362385f28c7c249e7fe7ec2d1829052))
* **apollo-react:** keep diff values off removed rules and show unshown added values ([2f640fa](https://github.com/UiPath/apollo-ui/commit/2f640fa0e6887dd0dbc02415f53c06d56c8674eb))
* **apollo-react:** key unworded diff lines by change and keep duplicate rule ids apart ([ecc6197](https://github.com/UiPath/apollo-ui/commit/ecc6197e6fe581d87ba4134b7e9ba09d98a947a1))
* **apollo-react:** place removed rules in one linear pass with their own ids ([5a7c136](https://github.com/UiPath/apollo-ui/commit/5a7c1369b7c4b8d74513b9be9adcf275917551f7))

## [@uipath/apollo-react-v7.21.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.21.0...@uipath/apollo-react@7.21.1) (2026-11-16)

### Bug Fixes

* **apollo-react:** expose stage pill tooltips to keyboard and screen readers [MST-12262] [MST-12339] ([7ed73bd](https://github.com/UiPath/apollo-ui/commit/7ed73bdc202a9ae48cebb601ce15aa1a288db9fc))
* **apollo-react:** give the stage pill focus outline the canvas primary colour ([04257d5](https://github.com/UiPath/apollo-ui/commit/04257d5fdcb94f6ca37fd25406d406bcd5f4610c))
* **apollo-react:** keep Escape on a stage pill tooltip from deselecting the stage [MST-12262] ([e9eee24](https://github.com/UiPath/apollo-ui/commit/e9eee2487aa3c428bc69a33033aa5053c4c1fbb7))
* **apollo-react:** keep rich stage pill tooltips out of the hidden description ([231e789](https://github.com/UiPath/apollo-ui/commit/231e7891c3952296c05f5d473d876d4afcbc0b9a))
* **apollo-react:** limit the tooltip Escape containment to the stage pill [MST-12262] ([360f4ce](https://github.com/UiPath/apollo-ui/commit/360f4ce59eca874ac5edb2817997a7939a01b2e3))
* **apollo-react:** treat a blank stage pill tooltip as no tooltip ([8564f71](https://github.com/UiPath/apollo-ui/commit/8564f71886b1b19cfafe1a3d93ffd6e27cac3904))

## [@uipath/apollo-react-v7.20.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.19.1...@uipath/apollo-react@7.20.0) (2026-11-16)

### Features

* **apollo-react:** edit decision text values and columns in popovers [ECS-2141] ([d5a8b61](https://github.com/UiPath/apollo-ui/commit/d5a8b61fd3a75963b07b92d1193e29b4eac98937))
* **apollo-react:** offer a plain text expression editor when the host supplies none [ECS-2159] ([03ba917](https://github.com/UiPath/apollo-ui/commit/03ba9179aa5823001439c11f41af0eb1c463fc1d))
* **apollo-react:** own the expression editor's focus and keys in decision text popovers [ECS-2159] ([298eefb](https://github.com/UiPath/apollo-ui/commit/298eefb88b94f49528ad4fbaad25d42841cad1df))
* **apollo-react:** show a decision text mark's message in a tooltip [ECS-2141] ([7e1ae55](https://github.com/UiPath/apollo-ui/commit/7e1ae556a80a82d46c8b83e74cffb2301ae0f77e))

### Bug Fixes

* **apollo-react:** cancel a decision text popover once its view stops rendering [ECS-2159] ([922d175](https://github.com/UiPath/apollo-ui/commit/922d17560f90fab2b16574c27c33245a43e2b891))
* **apollo-react:** decide a composing Escape from its keydown in a decision text popover [ECS-2159] ([3819da7](https://github.com/UiPath/apollo-ui/commit/3819da796741c80d1e272a3108412286f842e965))
* **apollo-react:** drop the start stop's tabindex while a decision text popover opens [ECS-2159] ([e7dad08](https://github.com/UiPath/apollo-ui/commit/e7dad08bd2f84d530d66268453ff95b336cb00d0))
* **apollo-react:** forward the decision text popover's refs on React 18 [ECS-2159] ([fb3445d](https://github.com/UiPath/apollo-ui/commit/fb3445d15c156cbacf02bf126f4f02725e571c9d))
* **apollo-react:** keep a decision text popover open on Escape while text composes [ECS-2159] ([5c3b79c](https://github.com/UiPath/apollo-ui/commit/5c3b79c460a56869bcb801996830eb96e0993767))
* **apollo-react:** keep Tab cycling inside a decision text popover dialog [ECS-2159] ([41ba49c](https://github.com/UiPath/apollo-ui/commit/41ba49c9563f8552f66945682909d11d4b24c6c2))
* **apollo-react:** keep Tab inside a decision text popover [ECS-2141] ([7a05150](https://github.com/UiPath/apollo-ui/commit/7a051504a3de0a5503d9e18a42c350d43e84494b))
* **apollo-react:** open decision text popovers where checkVisibility is missing [ECS-2159] ([e028909](https://github.com/UiPath/apollo-ui/commit/e028909db9c61ea6bae19029f91ed3d4df9f62bc))
* **apollo-react:** reopen a decision text popover on its first control [ECS-2159] ([7af8b44](https://github.com/UiPath/apollo-ui/commit/7af8b44ea3ac3e06861cf243aa90b67fdac69a2b))
* **apollo-react:** show the value a popover applies, and let Apply take editor text [ECS-2141] ([54fcb9a](https://github.com/UiPath/apollo-ui/commit/54fcb9a6a8b345fe6c374cc6fab4235ed522fd9d))

## [@uipath/apollo-react-v7.19.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.19.0...@uipath/apollo-react@7.19.1) (2026-11-13)

### Bug Fixes

* **apollo-react:** copy the whole streamed reply in the Wind chat [JAR-10393] ([727f765](https://github.com/UiPath/apollo-ui/commit/727f76522e155487b64907d50dffd607ad2899e8))

## [@uipath/apollo-react-v7.19.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.18.0...@uipath/apollo-react@7.19.0) (2026-11-13)

### Features

* **apollo-react:** edit rules in the decision text [ECS-2141] ([da242c3](https://github.com/UiPath/apollo-ui/commit/da242c3f4effac4750e7128a558f421c690d8a64))

### Bug Fixes

* **apollo-react:** commit nothing on a blur after Escape cancels a cell edit [ECS-2141] ([a8d8fbd](https://github.com/UiPath/apollo-ui/commit/a8d8fbd2996fe0e7e07b214dc2821fa61ebc3b00))

## [@uipath/apollo-react-v7.17.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.17.3...@uipath/apollo-react@7.17.4) (2026-11-12)

### Bug Fixes

* **apollo-react:** keep the Wind chat loading skeleton in the message column ([6b45331](https://github.com/UiPath/apollo-ui/commit/6b45331ea4cbfcf0cfe320f043f6b9ce3ac0922b))
* **apollo-react:** lock chat feedback once given, opt in with allowFeedbackChange [MST-18214] ([c65e506](https://github.com/UiPath/apollo-ui/commit/c65e506d0e379858eced327390271d7aa37190ba))
* **apollo-react:** show a conversation the host sets while the chat is mounting [MST-18207] ([8f4cdad](https://github.com/UiPath/apollo-ui/commit/8f4cdad296c0b5efddf4282e555886f1b74c03a7))
* **apollo-react:** show chat history the host sets while the chat is mounting [MST-18207] ([1730baa](https://github.com/UiPath/apollo-ui/commit/1730baa742684da1bd80137693759534295c4508))

## [@uipath/apollo-react-v7.17.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.17.2...@uipath/apollo-react@7.17.3) (2026-11-12)

### Bug Fixes

* **apollo-react:** port decision table drag and inserts, add stories [MST-17527] [MST-17755] ([a9a3581](https://github.com/UiPath/apollo-ui/commit/a9a358117b0071256311ca38cd98e9a65a42ef35))

## [@uipath/apollo-react-v7.17.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.17.1...@uipath/apollo-react@7.17.2) (2026-11-10)

### Bug Fixes

* **apollo-react:** drop the Toolbox section description test [MST-12449] ([206c0c8](https://github.com/UiPath/apollo-ui/commit/206c0c87d6b85822a679557772b6cb93064cf8a6))
* **apollo-react:** name the Toolbox listbox after its title ([6cace97](https://github.com/UiPath/apollo-ui/commit/6cace97f973f0f0f4f3688e3344852cb03e72cf0))
* **apollo-react:** read the section name with each Toolbox option ([254e324](https://github.com/UiPath/apollo-ui/commit/254e324e188be9d0499af281f240f3f2a1364ec6))

## [@uipath/apollo-react-v7.17.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.17.0...@uipath/apollo-react@7.17.1) (2026-11-09)

### Bug Fixes

* **apollo-react:** announce Toolbox search results to screen readers [MST-12439] ([3fefff0](https://github.com/UiPath/apollo-ui/commit/3fefff0631a9290d76eaaecacc30f9f030d6197a))
* **apollo-react:** close the active row tooltip when focus leaves Toolbox search [MST-12421] ([1a9397b](https://github.com/UiPath/apollo-ui/commit/1a9397b8a5c8b151632889493112f638d55b3213))
* **apollo-react:** don't announce no matches while Toolbox items load [MST-12439] ([0f14a1d](https://github.com/UiPath/apollo-ui/commit/0f14a1da5354706e8374547cf5b685d3477f5cd1))
* **apollo-react:** don't repeat the row name in Toolbox icon alt text [MST-12417] ([9ef2d7d](https://github.com/UiPath/apollo-ui/commit/9ef2d7db387fbdeedf8523bcbbfc9d7eb462cfa2))
* **apollo-react:** expose the Toolbox title as a heading [MST-12379] ([92376d3](https://github.com/UiPath/apollo-ui/commit/92376d340d146971af27776c1e6b70cffd81e179))
* **apollo-react:** fit the Toolbox empty state to a capped height [MST-12409] ([3ccb2bd](https://github.com/UiPath/apollo-ui/commit/3ccb2bd5adc4da6ee3d404e3923388731f6d5dd4))
* **apollo-react:** keep the scrolling Toolbox list out of the Tab order [MST-12421] ([7ccb1c1](https://github.com/UiPath/apollo-ui/commit/7ccb1c1d43ea95d7fd44f3765570336691b20e58))
* **apollo-react:** let Tab leave the Toolbox search field [MST-12421] ([662ce3a](https://github.com/UiPath/apollo-ui/commit/662ce3a2781e5cdf07111a729d20b34e53979477))
* **apollo-react:** return focus on Escape only if it was inside the Toolbox [MST-12365] ([197a56d](https://github.com/UiPath/apollo-ui/commit/197a56d76e6c7d2ec4ed578e514b016a13b2ca5d))
* **apollo-react:** return focus to the opener when Escape closes the Toolbox [MST-12365] ([96cd5e4](https://github.com/UiPath/apollo-ui/commit/96cd5e4971da3179b1860395200de1ef45b833c2))

## [@uipath/apollo-react-v7.17.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.16.4...@uipath/apollo-react@7.17.0) (2026-11-06)

### Features

* **apollo-react:** add a milestone chip to the StageNode header [MST-17767] ([5529faa](https://github.com/UiPath/apollo-ui/commit/5529faaf70bcf0ff76c67a4612a034d525fe14fe))
* **apollo-react:** export the stage header chips as StageHeaderChips [MST-17767] ([efb47ff](https://github.com/UiPath/apollo-ui/commit/efb47ff7c40e48bf905b7042c723c4881d8904f6))

## [@uipath/apollo-react-v7.16.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.16.3...@uipath/apollo-react@7.16.4) (2026-11-06)

### Bug Fixes

* **apollo-react:** make the Toolbox tooltip description readable ([4df7452](https://github.com/UiPath/apollo-ui/commit/4df745238fb87630bf515cff37285c17f6f73ea4)), closes [#526069](https://github.com/UiPath/apollo-ui/issues/526069) [#374652](https://github.com/UiPath/apollo-ui/issues/374652)

## [@uipath/apollo-react-v7.16.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.16.2...@uipath/apollo-react@7.16.3) (2026-11-06)

### Bug Fixes

* **apollo-react:** animate ApSkeleton shimmer per element instead of on body [PLT-114121] ([a2bf36a](https://github.com/UiPath/apollo-ui/commit/a2bf36ad85f7e484fd0acc46367ef78f04d29244))
* **apollo-react:** synchronize local transform skeleton shimmer ([70e8ebd](https://github.com/UiPath/apollo-ui/commit/70e8ebd39c892b6248a3556c076cf2424a3018ce))

## [@uipath/apollo-react-v7.16.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.16.1...@uipath/apollo-react@7.16.2) (2026-11-05)

### Bug Fixes

* **apollo-react:** rewrite the Toolbox category announcement without an ICU plural [PLT-113461] ([5c4e7f9](https://github.com/UiPath/apollo-ui/commit/5c4e7f9fbae702ddd56dc059e3f80f2379a5d52f))

## [@uipath/apollo-react-v7.16.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.16.0...@uipath/apollo-react@7.16.1) (2026-11-05)

### Bug Fixes

* **apollo-react:** fit the decision table's columns before revealing it [MST-17760] ([fe329ad](https://github.com/UiPath/apollo-ui/commit/fe329ad63f551e6574d521e9a01b2759da852c4a))

## [@uipath/apollo-react-v7.16.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.15.4...@uipath/apollo-react@7.16.0) (2026-11-05)

### Features

* **apollo-react:** open up NodeVariablesPanel for host-owned sections, rows, expansion and copy ([da634bf](https://github.com/UiPath/apollo-ui/commit/da634bfd3bc27431fc74465d51fb1ac0820314fe))
* **apollo-react:** pass deriveTypeLabel through NodeIOView and NodeVariablesPanel ([5830cc3](https://github.com/UiPath/apollo-ui/commit/5830cc3e0d05fb20294ed9a037797b8b36406080))

### Performance Improvements

* **apollo-react:** memoize NodeVariablesPanel per section ([425a34c](https://github.com/UiPath/apollo-ui/commit/425a34c65f8e5c24795e05fa011c025c07b41d7b))

## [@uipath/apollo-react-v7.15.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.15.3...@uipath/apollo-react@7.15.4) (2026-11-04)

### Bug Fixes

* **apollo-react:** keep dragged edge waypoints on real corners ([eb5323a](https://github.com/UiPath/apollo-ui/commit/eb5323af764eb032fd6658572aafd2f6fa8f4641))

## [@uipath/apollo-react-v7.15.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.15.2...@uipath/apollo-react@7.15.3) (2026-11-04)

### Bug Fixes

* **apollo-react:** say LLM as judge consumes Platform Units or Agent Units [AL-684] ([4bcce4b](https://github.com/UiPath/apollo-ui/commit/4bcce4b353fcae540cdb68859814bd933184673b))

## [@uipath/apollo-react-v7.15.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.15.1...@uipath/apollo-react@7.15.2) (2026-11-03)

### Bug Fixes

* **apollo-react:** address decision table review feedback [MST-17298] ([465195d](https://github.com/UiPath/apollo-ui/commit/465195d6cc88086f152b266c136a67f0ceba62c5))
* **apollo-react:** address the decision table re-review [MST-17298] ([3862600](https://github.com/UiPath/apollo-ui/commit/38626002cc96587921c33f61b3978f41638e91f0))
* **apollo-react:** cover the decision table contract in tests and tighten its docs [MST-17298] ([89b112b](https://github.com/UiPath/apollo-ui/commit/89b112bbbba70953d1e42eb36864633b3bebc8b7))
* **apollo-react:** pin the frozen-right body cell on its own [MST-17298] ([29ae8b2](https://github.com/UiPath/apollo-ui/commit/29ae8b2a2222de6025399925d2c307670f9aa967))
* **apollo-react:** sync the decision table look, corner slot and scroll performance [MST-17298] ([fe639de](https://github.com/UiPath/apollo-ui/commit/fe639de48b09ae1f53fd9f7e5186a8adead2a5f4))

## [@uipath/apollo-react-v7.15.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.15.0...@uipath/apollo-react@7.15.1) (2026-11-03)

### Bug Fixes

* **apollo-react:** keep citation markers out of bare-URL autolinks [JAR-10340] ([68b765e](https://github.com/UiPath/apollo-ui/commit/68b765e1ce6d58c322be7626f8fa96500b2519b5))

## [@uipath/apollo-react-v7.14.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.13.0...@uipath/apollo-react@7.14.0) (2026-11-02)

### Features

* **apollo-react:** let the guardrail builder hide its action and evals toggle [AL-681] ([4cb05f5](https://github.com/UiPath/apollo-ui/commit/4cb05f50ed6329e2c3b1819a3bc4ec5e3a09fb6d))

## [@uipath/apollo-react-v7.13.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.12.1...@uipath/apollo-react@7.13.0) (2026-10-30)

### Features

* **apollo-react:** let BaseNode override config hide toolbar actions per node ([22f6486](https://github.com/UiPath/apollo-ui/commit/22f64864ed43c0b987df916892f79799c691eabb))

### Bug Fixes

* **apollo-react:** drop separators that hidden toolbar actions leave stranded ([347c77b](https://github.com/UiPath/apollo-ui/commit/347c77bf9441251967aad749c5778ff3b02fb9d9))

## [@uipath/apollo-react-v7.12.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.12.0...@uipath/apollo-react@7.12.1) (2026-10-30)

### Bug Fixes

* **apollo-react:** give the stage title the canvas foreground colour ([f793b83](https://github.com/UiPath/apollo-ui/commit/f793b83e320981e53090157bdb1a4b533cddcfdc))

## [@uipath/apollo-react-v7.12.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.11.4...@uipath/apollo-react@7.12.0) (2026-10-30)

### Features

* **apollo-react:** ship the grid's tailwind entry and demo its full affordances [MST-17298] ([accc7ef](https://github.com/UiPath/apollo-ui/commit/accc7efe7b458ff9b041bb9f21a9e92396bb80ec))
* **apollo-react:** the virtualized editing grid at ./grid [MST-17298] ([c5ab10b](https://github.com/UiPath/apollo-ui/commit/c5ab10bb1a3a5c03a8d6fcf1769ab56cbff9852d))
* **apollo-react:** widen the grid barrel to its consumers' real surface [MST-17298] ([0890495](https://github.com/UiPath/apollo-ui/commit/0890495182bbf164ad910cc3d579456109730420))

### Bug Fixes

* **apollo-react:** address the Copilot review on the decision table [MST-17298] ([bf16631](https://github.com/UiPath/apollo-ui/commit/bf166318193e74b9cabeb6f402f928914ae94577))
* **apollo-react:** address the review on the decision table [MST-17298] ([63b0e83](https://github.com/UiPath/apollo-ui/commit/63b0e8363a9328fa63b9005b5ed6127f4e5be9c7))
* **apollo-react:** address the second review pass on the decision table [MST-17298] ([fcf5d88](https://github.com/UiPath/apollo-ui/commit/fcf5d88003561c2ef10928857b75a7207c1cb0cf))
* **apollo-react:** close the review gaps around the grid's packaging and gates [MST-17298] ([86b74ce](https://github.com/UiPath/apollo-ui/commit/86b74ce89c614e275657d5709929725d67303c21))
* **apollo-react:** export the decision table's prop types from the barrel [MST-17298] ([35be379](https://github.com/UiPath/apollo-ui/commit/35be379fb684e1c5226c8d77bd442db8ba8cbd65))
* **apollo-react:** pass the required grid labels in the grid stories [MST-17298] ([ca83f2a](https://github.com/UiPath/apollo-ui/commit/ca83f2afc4ba636afc277d7e98ece2b9e981afef))
* **apollo-react:** prototype-safe width reads and a resize that returns home [MST-17298] ([b56397d](https://github.com/UiPath/apollo-ui/commit/b56397debfa8a7cd0a49db478cb970b8ca810a0e))
* **apollo-react:** scope the styling entry and keep the tsconfig diff minimal [MST-17298] ([c501464](https://github.com/UiPath/apollo-ui/commit/c50146439bbe91f0a9032ae842b5545f8aceb381))
* **apollo-react:** suppress the window-splitter diagnostic on its element [MST-17298] ([4076813](https://github.com/UiPath/apollo-ui/commit/4076813b677f4503f8f650d23d36dbdfc059ee66))
* **repo:** pin @hono/node-server to the version actually vetted [MST-17298] ([2e220d5](https://github.com/UiPath/apollo-ui/commit/2e220d53e9a0d1df01f2f95b4d2a7a51eb3ec499))

## [@uipath/apollo-react-v7.11.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.11.3...@uipath/apollo-react@7.11.4) (2026-10-29)

### Bug Fixes

* **apollo-react:** replace ICU plurals in canvas counts with count-neutral labels ([e94746b](https://github.com/UiPath/apollo-ui/commit/e94746b947d0189d1645de46d6c63b115e6b3376))
* **apollo-react:** replace ICU plurals in Wind chat JSON counts with count-neutral labels ([c00c799](https://github.com/UiPath/apollo-ui/commit/c00c799aef77c77496cd12a487887a9cf1512b3f))

## [@uipath/apollo-react-v7.11.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.11.2...@uipath/apollo-react@7.11.3) (2026-10-29)

### Bug Fixes

* **apollo-react:** fall back to English for untranslated strings and repair canvas plurals ([e62a170](https://github.com/UiPath/apollo-ui/commit/e62a1708643779788422c214190e4df0e92b9fe5))

## [@uipath/apollo-react-v7.11.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.11.1...@uipath/apollo-react@7.11.2) (2026-10-28)

### Bug Fixes

* **apollo-react:** align chat message defaults with the catalog so lingui extract runs ([8ada834](https://github.com/UiPath/apollo-ui/commit/8ada834864f9b56a01aa5bd7fcde163b4c392652))

## [@uipath/apollo-react-v7.11.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.11.0...@uipath/apollo-react@7.11.1) (2026-10-28)

### Bug Fixes

* **apollo-wind:** make the JSON tree an APG treegrid and announce copies [MST-14405] [MST-14488] ([9d224d4](https://github.com/UiPath/apollo-ui/commit/9d224d4dd9de9c7c8de2038907ad72c16ec03028))

## [@uipath/apollo-react-v7.11.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.10.0...@uipath/apollo-react@7.11.0) (2026-10-27)

### Features

* **apollo-react:** palette search and source filter on by default [AL-655] ([021e349](https://github.com/UiPath/apollo-ui/commit/021e349aa647fb0cfb7e271f8292e0827ad38e1b))
* **apollo-react:** search and source filter in the guardrail palette [AL-655] ([b4a49a4](https://github.com/UiPath/apollo-ui/commit/b4a49a48eac79c1a5e61a402b91d5be13f798637))
* **apollo-react:** source dropdown and collapsible groups in the guardrail palette [AL-655] ([268d136](https://github.com/UiPath/apollo-ui/commit/268d136ad51e2080edb0ab7d3a21bce6a7cf3b0b))

### Bug Fixes

* **apollo-react:** hold back the source filter's focus ring after a pointer pick [AL-655] ([6c16cd8](https://github.com/UiPath/apollo-ui/commit/6c16cd8e1629d37a56b7800f90b08e716dc642ca))

## [@uipath/apollo-react-v7.10.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.9.2...@uipath/apollo-react@7.10.0) (2026-10-26)

### Features

* **apollo-react:** mark guardrail preview chips from the definition's isPreview ([430e59d](https://github.com/UiPath/apollo-ui/commit/430e59d906194bb05229bbd877b1bfc488a1f41a)), closes [UiPath/Agents#6800](https://github.com/UiPath/Agents/issues/6800)

## [@uipath/apollo-react-v7.9.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.9.1...@uipath/apollo-react@7.9.2) (2026-10-26)

### Bug Fixes

* **apollo-react:** mint new guardrail ids as uuids [AL-672] ([6c3d860](https://github.com/UiPath/apollo-ui/commit/6c3d8604e67e380d5b968757dba63282d8addb47))

## [@uipath/apollo-react-v7.9.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.9.0...@uipath/apollo-react@7.9.1) (2026-10-26)

### Bug Fixes

* **apollo-react:** announce Toolbox row details and submenus [MST-14409] [MST-14937] ([89464fc](https://github.com/UiPath/apollo-ui/commit/89464fc5c9e8a272d534a805101473124842080c))

## [@uipath/apollo-react-v7.9.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.8.2...@uipath/apollo-react@7.9.0) (2026-10-23)

### Features

* **apollo-react:** show what a centralized guardrail reads on its row ([ddda24c](https://github.com/UiPath/apollo-ui/commit/ddda24c2dd827d795e35dca2ceeef098b7f2b071))

## [@uipath/apollo-react-v7.8.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.8.1...@uipath/apollo-react@7.8.2) (2026-10-22)

### Bug Fixes

* **apollo-react:** stop NodeIOView schema and JSON panels being tab stops ([eda9887](https://github.com/UiPath/apollo-ui/commit/eda988747858ef37275615ba34475356f8fbda02))

## [@uipath/apollo-react-v7.8.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.8.0...@uipath/apollo-react@7.8.1) (2026-10-22)

### Bug Fixes

* **apollo-react:** keep a cleared node name empty instead of the manifest label [MST-17199] ([b797341](https://github.com/UiPath/apollo-ui/commit/b79734134e0b12299ddd4ad60b1e39e8306df21b))

## [@uipath/apollo-react-v7.7.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.6.1...@uipath/apollo-react@7.7.0) (2026-10-21)

### Features

* **apollo-react:** adopt the new apollo-wind chat primitives in the Wind chat ([ee0d2e9](https://github.com/UiPath/apollo-ui/commit/ee0d2e9dad3309003d937c90ce42197ad6be16b1))

### Bug Fixes

* **apollo-react:** keep the Wind chat still when history opens and anchor turns at the top ([7da24d4](https://github.com/UiPath/apollo-ui/commit/7da24d4c43b42dd54c24fc6917656e4dab0b161a))

## [@uipath/apollo-react-v7.5.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.4.0...@uipath/apollo-react@7.5.0) (2026-10-21)

### Features

* **apollo-react:** filter centralized guardrails for genai activities [AL-656] ([83479ab](https://github.com/UiPath/apollo-ui/commit/83479abf0c51a18196688e925a1f32d26d3e038b))

## [@uipath/apollo-react-v7.4.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.3.2...@uipath/apollo-react@7.4.0) (2026-10-20)

### Features

* **apollo-react:** add the Wind chat composer ([6a00ac2](https://github.com/UiPath/apollo-ui/commit/6a00ac2baae5a26a467d2c161fbc2c3b291db852))
* **apollo-react:** add the Wind chat first run, suggestions and thinking state ([536a71c](https://github.com/UiPath/apollo-ui/commit/536a71cc9fba70b8d477cd7dd67b5eaba8a92b31))
* **apollo-react:** add the Wind chat history and settings panels ([91a3841](https://github.com/UiPath/apollo-ui/commit/91a3841419134aa86ab71cae37a7f319198205a1))
* **apollo-react:** add the Wind chat markdown renderer ([3aa9a00](https://github.com/UiPath/apollo-ui/commit/3aa9a00692115450741c76c99aaead51b8076a24))
* **apollo-react:** add the Wind chat message list ([8b94176](https://github.com/UiPath/apollo-ui/commit/8b94176cf12f7ee82322fbe061b698c8f6b8eeb4))
* **apollo-react:** add the Wind chat renderer shell ([91c4b46](https://github.com/UiPath/apollo-ui/commit/91c4b46eca15c342cd0cad92919a4c052add7b76))
* **apollo-react:** add the Wind chat tool-call and tree renderers ([b17cd3c](https://github.com/UiPath/apollo-ui/commit/b17cd3c369bc099d48c0a965d5f33f2024a17977))
* **apollo-react:** document the Wind chat setup and its delivery ([657ced5](https://github.com/UiPath/apollo-ui/commit/657ced50e2a6dce12a08a507c7e7441f1d8ce798))

### Bug Fixes

* **apollo-react:** fix chat history and settings behaviour hosts rely on ([91a9b2f](https://github.com/UiPath/apollo-ui/commit/91a9b2fa26199f502fa7833bd79bc79ce42fea48))

## [@uipath/apollo-react-v7.3.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.3.1...@uipath/apollo-react@7.3.2) (2026-10-19)

### Bug Fixes

* **apollo-react:** share reference chip colors in chat and flow examples ([369594f](https://github.com/UiPath/apollo-ui/commit/369594ff2a86f9b60102c5117d61c86d6cdb0cfd))

## [@uipath/apollo-react-v7.3.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.3.0...@uipath/apollo-react@7.3.1) (2026-10-19)

### Bug Fixes

* **apollo-react:** keep Toolbox rows interactive while a search is pending ([4c83456](https://github.com/UiPath/apollo-ui/commit/4c83456d5e6753065ba5ac70e448fd74844c7843))

## [@uipath/apollo-react-v7.3.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.2.2...@uipath/apollo-react@7.3.0) (2026-10-19)

### Features

* **apollo-react:** classifier question picker and custom questions editor [AL-644] ([a00e0fc](https://github.com/UiPath/apollo-ui/commit/a00e0fc9c3f65ae874ee2831b4e2edc1ea1df676))
* **apollo-react:** compose the classifier editors into the guardrail builder [AL-644] ([267495b](https://github.com/UiPath/apollo-ui/commit/267495bfc513881a016f7cc222c38251b9c2c25b))
* **apollo-react:** curated copy for the classifier guardrail [AL-644] ([1daa452](https://github.com/UiPath/apollo-ui/commit/1daa452923d1d7793610866f7b4aa6d1b6e6e236)), closes [UiPath/Agents#6449](https://github.com/UiPath/Agents/issues/6449)
* **apollo-react:** load the classifier question catalog [AL-644] ([d327daf](https://github.com/UiPath/apollo-ui/commit/d327dafde66fc3c5582a2b152cba556eea16f718))

### Bug Fixes

* **apollo-react:** collapse a guardrail parameter field that renders nothing [AL-644] ([6bfee4f](https://github.com/UiPath/apollo-ui/commit/6bfee4f43725d0361239d30c0ba99f2f39b24da0))
* **apollo-react:** describe an invalid custom question by its error [AL-644] ([9f4858c](https://github.com/UiPath/apollo-ui/commit/9f4858c2a8636faa667a48671f9e4afc750b732b))
* **apollo-react:** keep the classifier editors inside narrow panels [AL-644] ([adfa2f0](https://github.com/UiPath/apollo-ui/commit/adfa2f0d7e2cef9e954e5be7de5de35ded767b1b))
* **apollo-react:** leave a host-rendered threshold map's missing keys unset [AL-644] ([7582b33](https://github.com/UiPath/apollo-ui/commit/7582b333c6934153092a28a2fe2d97f1e224cfba))
* **apollo-react:** show and clear the classifier threshold map's errors [AL-644] ([e6c5643](https://github.com/UiPath/apollo-ui/commit/e6c56432da1c5b731c6d43d511239c5eed245359))
* **apollo-react:** show the severity a score question's threshold actually flags [AL-644] ([099ca27](https://github.com/UiPath/apollo-ui/commit/099ca27463729867dd8003af21860c4f39b8290c))

## [@uipath/apollo-react-v7.2.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.2.1...@uipath/apollo-react@7.2.2) (2026-10-16)

### Bug Fixes

* **apollo-react:** bump katex to 0.18.11 to fix CVE-2026-103923 [PLT-97228] ([a677237](https://github.com/UiPath/apollo-ui/commit/a6772373296033a1caa7526e8e998ac7027503bb))
* **apollo-react:** pin katex 0.18.10 and drop GitHub registry tarball urls [PLT-97228] ([4f47d6c](https://github.com/UiPath/apollo-ui/commit/4f47d6c5a6e0752da779427c9a7266e0243995e5))

## [@uipath/apollo-react-v7.2.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.2.0...@uipath/apollo-react@7.2.1) (2026-10-15)

### Bug Fixes

* **apollo-wind:** QuickFormField expression mode for selects, and a disabled prop ([d5825fa](https://github.com/UiPath/apollo-ui/commit/d5825fa2a41dd7b02fc6c144aebd8964a7abdcf3))

## [@uipath/apollo-react-v7.1.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.1.0...@uipath/apollo-react@7.1.1) (2026-10-14)

### Bug Fixes

* **storybook:** address guidance review feedback ([25424fa](https://github.com/UiPath/apollo-ui/commit/25424fab63495fa899248b8af9ebb95410581c8e))

## [@uipath/apollo-react-v7.1.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@7.0.0...@uipath/apollo-react@7.1.0) (2026-10-14)

### Features

* **apollo-react:** keep the policy's order for the built-in parameters the copy describes ([8ba309f](https://github.com/UiPath/apollo-ui/commit/8ba309fc4396e704dc8cb559b4f41d45344cb4e2))
* **apollo-react:** show built-in centralized guardrail parameters such as Applies to ([e0fa46a](https://github.com/UiPath/apollo-ui/commit/e0fa46a0f427b278ccbd9eb34d0c48cd0b1c477f))

## [@uipath/apollo-react-v6.80.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.79.0...@uipath/apollo-react@6.80.0) (2026-10-12)

### Features

* **apollo-react:** add Variables panel and align all Node Property panels ([963810c](https://github.com/UiPath/apollo-ui/commit/963810c50f371b40dad608ed8bac7fe35eff2965))

## [@uipath/apollo-react-v6.79.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.78.1...@uipath/apollo-react@6.79.0) (2026-10-12)

### Features

* **apollo-react:** mark preview PII entities in the guardrail builder [AL-625] ([b45cb10](https://github.com/UiPath/apollo-ui/commit/b45cb10a64f2568337dd3030261359b3d9dc39a4)), closes [UiPath/Agents#6566](https://github.com/UiPath/Agents/issues/6566)

## [@uipath/apollo-react-v6.78.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.78.0...@uipath/apollo-react@6.78.1) (2026-10-08)

### Bug Fixes

* **apollo-react:** read apollo-wind Json tree parts at render, not import ([bc747b4](https://github.com/UiPath/apollo-ui/commit/bc747b4ee642e97b9a78459da849c82d35210f57))

## [@uipath/apollo-react-v6.78.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.77.4...@uipath/apollo-react@6.78.0) (2026-10-08)

### Features

* **apollo-react:** add ChatRoot, renderer registry and renderer config ([c390bb6](https://github.com/UiPath/apollo-ui/commit/c390bb667fb50b82ee8fecbb6394bc293522ec75))
* **apollo-react:** resolve chat message renderers per chat renderer ([0218702](https://github.com/UiPath/apollo-ui/commit/02187027598dbca34c97f38001423cae43729d26))
* **apollo-react:** run ApChat on ChatRoot with a Material renderer ([edbc927](https://github.com/UiPath/apollo-ui/commit/edbc927d55de8b99f8ce2b1d30e1c26e005584fb))
* **apollo-react:** wire the @uipath/apollo-react/chat subpath ([f57fc6c](https://github.com/UiPath/apollo-ui/commit/f57fc6c72ab5ff90f5e9f5ad0bf891e4a78868f1))

### Bug Fixes

* **apollo-react:** give each chat service its own internal event bus ([2dea53e](https://github.com/UiPath/apollo-ui/commit/2dea53e06ada29825b490ecfaf3e13100f0e7c07))

## [@uipath/apollo-react-v6.77.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.77.3...@uipath/apollo-react@6.77.4) (2026-10-08)

### Bug Fixes

* **apollo-react:** drop embedding-only models in isTextGenerationModel by capability ([7e76227](https://github.com/UiPath/apollo-ui/commit/7e762273b4af25dc6c66e1a9dcf9ac06114e6942))

## [@uipath/apollo-react-v6.77.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.77.2...@uipath/apollo-react@6.77.3) (2026-10-08)

### Bug Fixes

* **apollo-react:** stop the first-run experience clipping its last suggestion [JAR-10042] ([598c2b0](https://github.com/UiPath/apollo-ui/commit/598c2b0ebbaa43f706cb58f2904075adf96cf4d0))

## [@uipath/apollo-react-v6.77.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.77.1...@uipath/apollo-react@6.77.2) (2026-10-08)

### Bug Fixes

* **apollo-react:** align the chat error alert bar icon and text ([399efcf](https://github.com/UiPath/apollo-ui/commit/399efcfeac5c1df1af37bb598ec202d79f62dd32))
* **apollo-react:** drop the new styled paragraph and cover alert alignment ([f542f41](https://github.com/UiPath/apollo-ui/commit/f542f41e77a5ede6f3733b8dc053c2fbf3cbe1f3))

## [@uipath/apollo-react-v6.77.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.77.0...@uipath/apollo-react@6.77.1) (2026-10-07)

### Bug Fixes

* **apollo-wind:** pass path segments to JsonTree pathForCopy ([af07b46](https://github.com/UiPath/apollo-ui/commit/af07b460483548d15d29d44c1a6c64c230896984))

## [@uipath/apollo-react-v6.77.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.76.0...@uipath/apollo-react@6.77.0) (2026-10-07)

### Features

* **apollo-react:** curated copy for the sentiment guardrail [AL-620] ([51f559e](https://github.com/UiPath/apollo-ui/commit/51f559e536c29b3869b922a4e8ebb83b42521564)), closes [UiPath/Agents#6457](https://github.com/UiPath/Agents/issues/6457)
* **apollo-react:** show a built-in guardrail's own parameters in the centralized details [AL-620] ([52c08a7](https://github.com/UiPath/apollo-ui/commit/52c08a7c5f9dbfd1edfc7d17817d2eeeb516bc16))
* **apollo-react:** show no threshold for sentiment's Mixed in the centralized details [AL-620] ([c47f36d](https://github.com/UiPath/apollo-ui/commit/c47f36d4467c55800ef9e6c94ea4f1d7612bd5c4))

## [@uipath/apollo-react-v6.76.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.75.0...@uipath/apollo-react@6.76.0) (2026-10-06)

### Features

* **apollo-react:** add CanvasDiffView for before/after canvas reviews ([2df3eb9](https://github.com/UiPath/apollo-ui/commit/2df3eb91f96c968045310a174ed13a0079bfb38b))

### Bug Fixes

* **apollo-react:** diff CodeDiffView lines with Myers instead of an LCS matrix ([560ff9f](https://github.com/UiPath/apollo-ui/commit/560ff9fcdbc379b85a1eb92151f138173b80bf33))
* **apollo-react:** fit CanvasDiffView panes at 100% and add CodeDiffView ([e21df6a](https://github.com/UiPath/apollo-ui/commit/e21df6a36824b4ee09ba897661a62f22eff84fbc))
* **apollo-react:** import canvas defaults from their constants module ([f881c1c](https://github.com/UiPath/apollo-ui/commit/f881c1cdac3e1871ef3f3a0dc5f824b9aefb39d7))
* **apollo-react:** keep CanvasDiffView viewport ownership in the pane ([4ada836](https://github.com/UiPath/apollo-ui/commit/4ada8368fbf9a4fbb8f57ee8caff7d18022fe3d4))
* **apollo-react:** keep CanvasDiffView's pane projections and initial viewport stable ([f306530](https://github.com/UiPath/apollo-ui/commit/f306530fb771a07200472d51913628c448adf3fe))
* **apollo-react:** let node wrappers suppress the data.suggestionType fallback ([31e4268](https://github.com/UiPath/apollo-ui/commit/31e4268378b72f9581a0b9762f3d7daa0745216b))

## [@uipath/apollo-react-v6.75.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.74.0...@uipath/apollo-react@6.75.0) (2026-10-06)

### Features

* **apollo-react:** per-canvas toolbar store and changed-field highlight in NodePropertyPanel ([b3ec692](https://github.com/UiPath/apollo-ui/commit/b3ec69278e8cb353207313b84cdc9cf472779544))
* **apollo-wind:** add reference marker to Json tree type badge ([f42b40a](https://github.com/UiPath/apollo-ui/commit/f42b40af244b533c60fa625632d560363275a98f))

### Bug Fixes

* **apollo-react:** address toolbar store and changed-field review findings ([d1e7fdb](https://github.com/UiPath/apollo-ui/commit/d1e7fdbeef53ad447be33332a283e3041d3e1e74))
* **apollo-react:** keep the toolbar store on a surviving canvas ([0e3e2be](https://github.com/UiPath/apollo-ui/commit/0e3e2be5d73eb4e47ecf50469f10de0f00ff778f))
* **apollo-react:** one default canvas mode for the toolbar store, and a side-by-side demo ([158a4f6](https://github.com/UiPath/apollo-ui/commit/158a4f6dedead846f21f0a2dd7c21abc1c696729))

## [@uipath/apollo-react-v6.74.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.73.0...@uipath/apollo-react@6.74.0) (2026-10-05)

### Features

* **apollo-react:** add a success variant to the StageNode Ends case badge ([92e90d2](https://github.com/UiPath/apollo-ui/commit/92e90d25dd60137210020ba58d83d7d17ec2e620))

### Bug Fixes

* **apollo-react:** keep StageNode header chips right-aligned without SLA text ([3669aae](https://github.com/UiPath/apollo-ui/commit/3669aae98054aba259b59a17bccb51dcf3703f43))

## [@uipath/apollo-react-v6.73.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.72.0...@uipath/apollo-react@6.73.0) (2026-10-05)

### Features

* **apollo-wind:** move Tree View (Json) into apollo-wind ([ca83670](https://github.com/UiPath/apollo-ui/commit/ca8367072335859c9e164ae0d49d4ce8bf86fa7a))

## [@uipath/apollo-react-v6.72.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.71.0...@uipath/apollo-react@6.72.0) (2026-10-05)

### Features

* **apollo-ui-icons:** redraw the Business Rule icon and add its decision icons [MST-15893] ([ba251f9](https://github.com/UiPath/apollo-ui/commit/ba251f987e960bfc5579c27c33b7b446fcf68a14))

## [@uipath/apollo-react-v6.71.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.70.1...@uipath/apollo-react@6.71.0) (2026-10-05)

### Features

* **apollo-react:** guardrail file-support warning for uninspected formats ([46e81fc](https://github.com/UiPath/apollo-ui/commit/46e81fcfc124cbdc51950311b53274f42cab4ca0))
* **apollo-react:** show guardrail file support under Applies to ([e70a63f](https://github.com/UiPath/apollo-ui/commit/e70a63f49ef1fec703cfa8b0ad0e37bd4a0a55f2))

## [@uipath/apollo-react-v6.70.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.70.0...@uipath/apollo-react@6.70.1) (2026-10-04)

### Bug Fixes

* **apollo-react:** upgrade @xyflow/react to 12.11.6 ([9b40f22](https://github.com/UiPath/apollo-ui/commit/9b40f225646dbdfa9a7e1e99c18c7264ac306f77))

## [@uipath/apollo-react-v6.70.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.69.0...@uipath/apollo-react@6.70.0) (2026-10-03)

### Features

* **apollo-react:** add a customizable ContainerNode with LoopNode as a preset ([c0ce9f3](https://github.com/UiPath/apollo-ui/commit/c0ce9f3c0d67a98e757f9d43ab6085cde4715098))

## [@uipath/apollo-react-v6.69.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.68.0...@uipath/apollo-react@6.69.0) (2026-10-02)

### Features

* **apollo-wind:** align LockableValueField with wind's value modes and strings [MST-15690] ([a598622](https://github.com/UiPath/apollo-ui/commit/a598622aa31b4d0e994128e234e82d35e971b8c5))
* **apollo-wind:** port hitl-schema's LockableValueField widenings [MST-15690] ([b738f6b](https://github.com/UiPath/apollo-ui/commit/b738f6be2ed795704a0e94e16716c63e19c85536))
* **apollo-wind:** rename LockableValueField to QuickFormField [MST-15678] ([2cec6b2](https://github.com/UiPath/apollo-ui/commit/2cec6b2dbad1945f84ffeb0ace958a8f633f1848))

## [@uipath/apollo-react-v6.68.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.67.1...@uipath/apollo-react@6.68.0) (2026-10-02)

### Features

* **apollo-react:** rename JsonTree to Tree View (Json) ([7ec2de4](https://github.com/UiPath/apollo-ui/commit/7ec2de4af0df57669339206fc30e8d1c093059f3))

## [@uipath/apollo-react-v6.67.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.67.0...@uipath/apollo-react@6.67.1) (2026-10-02)

### Bug Fixes

* **apollo-react:** limit unbounded guardrail threshold arrows to 0..1 ([de223c9](https://github.com/UiPath/apollo-ui/commit/de223c91324ed01222dbd8095795324de5e9b10b))

## [@uipath/apollo-react-v6.67.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.66.0...@uipath/apollo-react@6.67.0) (2026-10-02)

### Features

* **apollo-react:** keep AgentFlow toolbar items stable with contextual disabling ([164eb1a](https://github.com/UiPath/apollo-ui/commit/164eb1a005db46ea1297838d9e7cb40c9326d8c9))
* **apollo-react:** modernize AgentFlow canvas toolbars ([815b646](https://github.com/UiPath/apollo-ui/commit/815b64608ac12b144c88f57a5ca0a4e880401cce))
* **apollo-react:** toggle AgentFlow Run button to Stop during a run ([fc6f36c](https://github.com/UiPath/apollo-ui/commit/fc6f36c64e230d160e8cf65e14ba73bd1976d548))

### Bug Fixes

* **apollo-react:** address AgentFlow toolbar PR feedback ([812f666](https://github.com/UiPath/apollo-ui/commit/812f666d1634537746b9ef8ceff19ed52d1b5f6b))
* **apollo-react:** disable AgentFlow undo/redo only on explicit false ([232a245](https://github.com/UiPath/apollo-ui/commit/232a245b16fb19aef34cd8a79f68355e3f31852a))
* **apollo-react:** give AgentFlow story history ref an explicit initial value ([815c5cd](https://github.com/UiPath/apollo-ui/commit/815c5cd90bbbb10c3b4d377e8350cb9b1dd5a577))
* **apollo-react:** keep Stop reachable during runs; base suggestion suppression on panel ([851acae](https://github.com/UiPath/apollo-ui/commit/851acaea8a26469eeaecf6d117ff3fb22b8a159a))
* **apollo-react:** keep Stop reachable with suggestions and make disabled tooltips accessible ([289a678](https://github.com/UiPath/apollo-ui/commit/289a678d61813978ebd32907662b7102c89e4709))
* **apollo-react:** non-breaking translations default and accessible disabled toolbar buttons ([f662d06](https://github.com/UiPath/apollo-ui/commit/f662d062ef618e2a30c02485d7b9d4f2d45980a3))
* **apollo-react:** normalize timeline-visible default so toolbar yields when timeline renders ([967dc8b](https://github.com/UiPath/apollo-ui/commit/967dc8b832e0b201bb20d946c451ec0a0d390ded))
* **apollo-react:** show only one control in the AgentFlow bottom-center region ([50b3998](https://github.com/UiPath/apollo-ui/commit/50b39983165079d8ba6292768bb90da1620a9d98))
* **apollo-react:** suppress hover on soft-disabled toolbar buttons; trim prop docs ([317b2bc](https://github.com/UiPath/apollo-ui/commit/317b2bc8891292af26cf3f31a81c35f9cc8f9567))
* **apollo-react:** surface runDisabledReason only when canRun is false ([d4d3021](https://github.com/UiPath/apollo-ui/commit/d4d30218c23bfdb2837fa14935515ec69deeed83))

## [@uipath/apollo-react-v6.66.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.65.1...@uipath/apollo-react@6.66.0) (2026-10-01)

### Features

* **apollo-react:** show what each guardrail validator reads from files [AL-602] ([55eec07](https://github.com/UiPath/apollo-ui/commit/55eec076557181152801f76040b48a61c21f3c22))

### Bug Fixes

* **apollo-react:** let a host rename one file-format label alone [AL-602] ([5ce14ff](https://github.com/UiPath/apollo-ui/commit/5ce14ffa9f81371a93263c305ab3f5288b7c7e0c))
* **apollo-react:** show file support for a validator with no parameters left [AL-602] ([55d0979](https://github.com/UiPath/apollo-ui/commit/55d097964bf5586cee8cbcf0c2891f0c302d5ad0))

## [@uipath/apollo-react-v6.65.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.65.0...@uipath/apollo-react@6.65.1) (2026-10-01)

### Bug Fixes

* **apollo-react:** rename the GenerateFile built-in tool type to CreateFile ([6638465](https://github.com/UiPath/apollo-ui/commit/6638465f9f11176b02e8a9a728b3ef01ed589491))

## [@uipath/apollo-react-v6.65.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.64.1...@uipath/apollo-react@6.65.0) (2026-09-30)

### Features

* **apollo-react:** carry unmodelled guardrail recipient types through [AL-616] ([8c79a88](https://github.com/UiPath/apollo-ui/commit/8c79a8864cbc35137a2484f5130ef71a53bb118d))
* **apollo-react:** lock a guardrail's single allowed scope [AL-616] ([e1fbaba](https://github.com/UiPath/apollo-ui/commit/e1fbaba356a5b0b2aaea5ffad31712c517f1fdbf))
* **apollo-react:** lock the guardrail escalation recipient type [AL-616] ([25d6c9f](https://github.com/UiPath/apollo-ui/commit/25d6c9fac759e1e1d9b3720ed540e5cfea369aa8))
* **apollo-react:** narrow the guardrail action types offered [AL-616] ([82e3824](https://github.com/UiPath/apollo-ui/commit/82e3824e5d156d0627e3f9b30ba816600a333ebc))
* **apollo-react:** show bring-your-own guardrails as the legacy screens do [AL-616] ([cdd9c22](https://github.com/UiPath/apollo-ui/commit/cdd9c2208912305acd5affdc0fb317b20f5fbe02))

### Bug Fixes

* **apollo-react:** keep filter out of the built-in builder's action types [AL-616] ([d798594](https://github.com/UiPath/apollo-ui/commit/d798594bb9288c89104123e1832e94e841f2f51b))
* **apollo-react:** keep the guardrail label interfaces source-compatible [AL-616] ([bd31bd4](https://github.com/UiPath/apollo-ui/commit/bd31bd4e2a5039125cf876347c49efdd6e965287))
* **apollo-react:** lock a single scope only when it is the whole value [AL-616] ([823a1f5](https://github.com/UiPath/apollo-ui/commit/823a1f5808155b17cdf99bf2984c2e24545a3f11))
* **apollo-react:** return focus when a guardrail builder modal closes [AL-616] ([6def048](https://github.com/UiPath/apollo-ui/commit/6def0486a7e5b4b155166f8fad6677758d9738ff))

## [@uipath/apollo-react-v6.64.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.64.0...@uipath/apollo-react@6.64.1) (2026-09-29)

### Bug Fixes

* **apollo-react:** keep auto-routed loop-back edges from closing into a box ([112b6e5](https://github.com/UiPath/apollo-ui/commit/112b6e5fe61c75c811216627948593fcbffabf1f))

## [@uipath/apollo-react-v6.64.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.63.0...@uipath/apollo-react@6.64.0) (2026-09-29)

### Features

* **apollo-react:** add generate file built-in tool icon to agent canvas ([f60bdac](https://github.com/UiPath/apollo-ui/commit/f60bdac85d06fef1018a8ba6a9cd8f015fe7dcd2))

## [@uipath/apollo-react-v6.63.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.62.0...@uipath/apollo-react@6.63.0) (2026-09-29)

### Features

* **apollo-react:** custom guardrail builder [AL-613] ([2a74a65](https://github.com/UiPath/apollo-ui/commit/2a74a651cbc59431fa70249a8bb73b262e118b97))

## [@uipath/apollo-react-v6.62.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.61.0...@uipath/apollo-react@6.62.0) (2026-09-29)

### Features

* **apollo-react:** let Toolbox open drilled into a category via initialCategoryId ([d6a19eb](https://github.com/UiPath/apollo-ui/commit/d6a19eb9f67f28785b2f3448ec37dc6371cfab91))

## [@uipath/apollo-react-v6.61.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.60.0...@uipath/apollo-react@6.61.0) (2026-09-28)

### Features

* **apollo-react:** add disabledFeatures.stopResponse to hide the chat stop button [JAR-10086] ([a8f5e47](https://github.com/UiPath/apollo-ui/commit/a8f5e4713422b3132ea9fd6a573994d2a6fcda25)), closes [apollo-design-system#5516](https://github.com/UiPath/apollo-design-system/issues/5516)

## [@uipath/apollo-react-v6.60.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.59.0...@uipath/apollo-react@6.60.0) (2026-09-28)

### Features

* **apollo-react:** add the guardrail rules section and filter field selector [AL-581] ([f9e69fc](https://github.com/UiPath/apollo-ui/commit/f9e69fcebe6201cb949d192b9ac12ccdcd6aeed5))
* **apollo-react:** let hosts opt into selection chips on the field pickers [AL-581] ([a0b1492](https://github.com/UiPath/apollo-ui/commit/a0b1492cd47db245425690f4ebfd3f1d818bf3c1))

### Bug Fixes

* **apollo-react:** lay out a rule's fields in one row in wide sections [AL-581] ([0bfa3bd](https://github.com/UiPath/apollo-ui/commit/0bfa3bd6fd4251420c6646282f76b89c5ce12811))
* **apollo-react:** lock the always-enforce switch only on a lone always rule [AL-581] ([b8e0d0a](https://github.com/UiPath/apollo-ui/commit/b8e0d0a296667a5e4557a92d97a695d6aae7e537))
* **apollo-react:** name the field picker's popover and search input [AL-581] ([59dde3f](https://github.com/UiPath/apollo-ui/commit/59dde3f883c29f401f1bd7b3b09b1be743a6c2bb))
* **apollo-react:** report a non-string word value instead of throwing [AL-581] ([0efd308](https://github.com/UiPath/apollo-ui/commit/0efd30881074e30d2e5b2b2476987bf760020112))
* **apollo-react:** report a second always rule as combined [AL-581] ([ddf68a6](https://github.com/UiPath/apollo-ui/commit/ddf68a6406030ad2e6115ab5bc4617b9251dcdfb))
* **apollo-react:** show the filter field error without a schema [AL-581] ([de8a0cc](https://github.com/UiPath/apollo-ui/commit/de8a0cccf86dd6b535e43313d0454a2b964f852e))
* **apollo-react:** summarize picked fields on the trigger instead of chips [AL-581] ([b8edc80](https://github.com/UiPath/apollo-ui/commit/b8edc80385d3aaf0540e85e354e526aec625244d))

## [@uipath/apollo-react-v6.59.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.58.3...@uipath/apollo-react@6.59.0) (2026-09-25)

### Features

* **apollo-react:** export the guardrail scope selector [AL-580] ([014c6dc](https://github.com/UiPath/apollo-ui/commit/014c6dcbcc33d9f76987e0b5aa6889f639f30297))

## [@uipath/apollo-react-v6.58.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.58.2...@uipath/apollo-react@6.58.3) (2026-09-24)

### Bug Fixes

* **apollo-react:** add aria-label to suggestion navigator chevrons ([8628a75](https://github.com/UiPath/apollo-ui/commit/8628a759bee3f188eb2482ed62a43190e146a833))
* **apollo-react:** localize suggestion navigator aria-labels ([f8aaa8a](https://github.com/UiPath/apollo-ui/commit/f8aaa8a93adbbfebcbb9854fdd296cf51a089005))

## [@uipath/apollo-react-v6.58.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.58.1...@uipath/apollo-react@6.58.2) (2026-09-24)

### Bug Fixes

* **apollo-react:** address review feedback on handle add-button aria-label ([95a80b7](https://github.com/UiPath/apollo-ui/commit/95a80b7bb119b2779d8413187c12aabff74d5e0d))
* **apollo-react:** name the handle add-button after its label ([d59300a](https://github.com/UiPath/apollo-ui/commit/d59300aa2eb35fa8eb0a77292a08340c04de1cdc))
* **apollo-react:** wire the handle label into inward add-buttons too ([39d6bcf](https://github.com/UiPath/apollo-ui/commit/39d6bcf613dac5bca856b3524eb15cafb23f2b35))

## [@uipath/apollo-react-v6.58.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.58.0...@uipath/apollo-react@6.58.1) (2026-09-24)

### Bug Fixes

* **apollo-react:** give both cancel statuses a neutral treatment ([a211b42](https://github.com/UiPath/apollo-ui/commit/a211b4296c40b4fc5cd03be1e7238db4e6848fb7))

## [@uipath/apollo-react-v6.58.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.57.0...@uipath/apollo-react@6.58.0) (2026-09-24)

### Features

* **apollo-react:** export the guardrail action and escalation section [AL-579] ([528605d](https://github.com/UiPath/apollo-ui/commit/528605d4e77163d0dabe94f86dce7c00b240d5e8))

### Bug Fixes

* **apollo-react:** give the escalate branch the same section root classes ([f6a3f1c](https://github.com/UiPath/apollo-ui/commit/f6a3f1cc62bc88167ec9d2b7791677d7f3de1932))
* **apollo-react:** top-align the guardrail action section's fields ([0f452c3](https://github.com/UiPath/apollo-ui/commit/0f452c39fd177cc6a484c78e5592094f66b1466e))

## [@uipath/apollo-react-v6.57.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.56.1...@uipath/apollo-react@6.57.0) (2026-09-24)

### Features

* **storybook:** build out the Code Editors pattern pages ([ed19b6c](https://github.com/UiPath/apollo-ui/commit/ed19b6c0332a4c7f95e7713d7a9cfe40464d008a))

### Bug Fixes

* **apollo-react:** disambiguate Node Property Panel editor story names ([f6f5134](https://github.com/UiPath/apollo-ui/commit/f6f5134afb2bb3798e6051b8f4575a6bdbfd573b))

## [@uipath/apollo-react-v6.56.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.56.0...@uipath/apollo-react@6.56.1) (2026-09-23)

### Bug Fixes

* **apollo-react:** finish dap-validation field checks left out of [#1204](https://github.com/UiPath/apollo-ui/issues/1204) ([7feb77d](https://github.com/UiPath/apollo-ui/commit/7feb77d37c576ba5053dd3a5ffea9e3ddbf953fc))

## [@uipath/apollo-react-v6.56.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.55.0...@uipath/apollo-react@6.56.0) (2026-09-23)

### Features

* **apollo-react:** consolidate UX Inventory into the canonical NodePropertyPanel docs ([4a171ac](https://github.com/UiPath/apollo-ui/commit/4a171ace8fda898f6ce3fb26fc8eebf3177b4c24))

### Bug Fixes

* **apollo-react:** address Copilot review feedback on dap-validation notifications ([3fccd22](https://github.com/UiPath/apollo-ui/commit/3fccd2200628f11228d38e4279d381fa3de2710b))
* **apollo-react:** fix Combobox interactivity and Panel anatomy anchor in UI Inventory ([50acdf0](https://github.com/UiPath/apollo-ui/commit/50acdf046705dac9d4369939c6ccd1a979572d7b))
* **apollo-react:** make dap-validation field errors reflect actual field state ([6494b36](https://github.com/UiPath/apollo-ui/commit/6494b3611c0415dbccd9bde38c3202b0b8ac941d))

## [@uipath/apollo-react-v6.55.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.54.0...@uipath/apollo-react@6.55.0) (2026-09-23)

### Features

* **apollo-react:** centralized guardrails section and read-only details [AL-578] ([2008788](https://github.com/UiPath/apollo-ui/commit/2008788b852d0bf6db25d215c5272f9170929d2e))

## [@uipath/apollo-react-v6.54.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.53.0...@uipath/apollo-react@6.54.0) (2026-09-23)

### Features

* **apollo-react:** support outline variant for StageNode Ends case badge ([a05e264](https://github.com/UiPath/apollo-ui/commit/a05e264a16e0220e1e407ca4e2fa1be002c64b2e))

### Bug Fixes

* **apollo-react:** drop redundant comment on StageHeaderChip.variant ([e3065f2](https://github.com/UiPath/apollo-ui/commit/e3065f27b5a83eb73d5fab2ca638616995706dcf))

## [@uipath/apollo-react-v6.53.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.52.0...@uipath/apollo-react@6.53.0) (2026-09-22)

### Features

* **apollo-react:** guardrail remove confirmation dialog [AL-577] ([900408d](https://github.com/UiPath/apollo-ui/commit/900408d47816e75b9c36216bae9781466831e68f))

## [@uipath/apollo-react-v6.52.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.51.0...@uipath/apollo-react@6.52.0) (2026-09-22)

### Features

* **apollo-react:** add-guardrail palette [AL-576] ([0507b41](https://github.com/UiPath/apollo-ui/commit/0507b41d180475c53a33491e35c0c6b6a7156047)), closes [#1139](https://github.com/UiPath/apollo-ui/issues/1139)

## [@uipath/apollo-react-v6.51.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.50.0...@uipath/apollo-react@6.51.0) (2026-09-21)

### Features

* **apollo-react:** add DMN node shapes to BaseNode ([6b92466](https://github.com/UiPath/apollo-ui/commit/6b92466c688638121f05e3eaac6c6f8a600ff626))

### Bug Fixes

* **apollo-react:** address review on the DMN node shapes ([0086823](https://github.com/UiPath/apollo-ui/commit/008682399f01a73996c2a9a03c43e13acb422bd5))
* **apollo-react:** draw node outlines in real pixel space ([d64f0e7](https://github.com/UiPath/apollo-ui/commit/d64f0e70b18266426083ca55734abcef05f001b6))
* **apollo-react:** keep the document wave inside the node box ([783e0db](https://github.com/UiPath/apollo-ui/commit/783e0dbc6245ca39788dcc104470117997bf00f5))
* **apollo-react:** lift an outlined node with the canvas elevation tokens ([5ef4f1b](https://github.com/UiPath/apollo-ui/commit/5ef4f1b8ebd70b6efc27154438eb769dd3f90eb0))
* **apollo-react:** match the DMN reference shapes ([80d519d](https://github.com/UiPath/apollo-ui/commit/80d519d44bd68f58b25c0f2147ff48e4ae566643))
* **apollo-react:** paint the node outline behind its content ([96c48e6](https://github.com/UiPath/apollo-ui/commit/96c48e6210d2f35c61fb209981209ae95580a554))

## [@uipath/apollo-react-v6.50.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.49.0...@uipath/apollo-react@6.50.0) (2026-09-21)

### Features

* **apollo-react:** guardrail list section [AL-575] ([7205775](https://github.com/UiPath/apollo-ui/commit/7205775cac91cc875efaa3bdeb33be4cc374c260)), closes [#6275](https://github.com/UiPath/apollo-ui/issues/6275) [#1139](https://github.com/UiPath/apollo-ui/issues/1139) [apollo-ui#1147](https://github.com/UiPath/apollo-ui/issues/1147) [apollo-ui#1161](https://github.com/UiPath/apollo-ui/issues/1161)

## [@uipath/apollo-react-v6.49.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.48.0...@uipath/apollo-react@6.49.0) (2026-09-21)

### Features

* **apollo-react:** shared guardrail definitions layer and useGuardrailDefinitions [AL-574] ([708eac1](https://github.com/UiPath/apollo-ui/commit/708eac180238524c8bcfd87fcc04b9162299841c)), closes [#1140](https://github.com/UiPath/apollo-ui/issues/1140) [#1147](https://github.com/UiPath/apollo-ui/issues/1147) [#1161](https://github.com/UiPath/apollo-ui/issues/1161)

### Bug Fixes

* **apollo-react:** add an enabled option to useGuardrailDefinitions [AL-574] ([7892925](https://github.com/UiPath/apollo-ui/commit/7892925fb202a138b5c2070b5ad7d7c4ababe991))
* **apollo-react:** harden the guardrail definitions trust boundary [AL-574] ([aeef21f](https://github.com/UiPath/apollo-ui/commit/aeef21f6b10c272d4c47c5fe38e4bed5d3e9a4ba))

## [@uipath/apollo-react-v6.48.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.47.4...@uipath/apollo-react@6.48.0) (2026-09-17)

### Features

* **apollo-wind:** extend inline validation to every field control ([8aebf94](https://github.com/UiPath/apollo-ui/commit/8aebf9458369dbb5c20420665bbb72376bc1bf2a))

## [@uipath/apollo-react-v6.47.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.47.3...@uipath/apollo-react@6.47.4) (2026-09-16)

### Bug Fixes

* **apollo-react:** match the sticky note strikethrough chord [MST-15305] ([207ee65](https://github.com/UiPath/apollo-ui/commit/207ee6558db2abb3c91ac6883fd77f38fa0c9deb))

## [@uipath/apollo-react-v6.47.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.47.2...@uipath/apollo-react@6.47.3) (2026-09-16)

### Bug Fixes

* **apollo-react:** stop sticky note markdown shortcuts from reaching the host ([d36fc03](https://github.com/UiPath/apollo-ui/commit/d36fc03aaa2e5877b270d7781ba1a68859a860bf))

## [@uipath/apollo-react-v6.47.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.47.1...@uipath/apollo-react@6.47.2) (2026-09-16)

### Bug Fixes

* **apollo-react:** remove hover recolor from the Data Fabric node icon ([05efad5](https://github.com/UiPath/apollo-ui/commit/05efad52b9c0a077b8e20b7d8cb7ec8d9dc29d31))

## [@uipath/apollo-react-v6.47.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.47.0...@uipath/apollo-react@6.47.1) (2026-09-16)

### Bug Fixes

* **apollo-react:** keep handle labels next to locked handles [MST-14066] ([8f2313a](https://github.com/UiPath/apollo-ui/commit/8f2313aafd121af41155812f69b8a0bd4cbde2a5))

## [@uipath/apollo-react-v6.47.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.46.0...@uipath/apollo-react@6.47.0) (2026-09-16)

### Features

* **apollo-ui-icons:** add the Maestro product marks with flat variants ([15f1ccf](https://github.com/UiPath/apollo-ui/commit/15f1ccf83d98b2fd9dbc41edac7305f21c0c0531)), closes [#66adff](https://github.com/UiPath/apollo-ui/issues/66adff) [#00489d](https://github.com/UiPath/apollo-ui/issues/00489d)

## [@uipath/apollo-react-v6.46.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.45.3...@uipath/apollo-react@6.46.0) (2026-09-15)

### Features

* **apollo-react:** guardrails component family under canvas ([8f81990](https://github.com/UiPath/apollo-ui/commit/8f81990d6529ecbb6a979e4266733a919c760141))

## [@uipath/apollo-react-v6.45.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.45.2...@uipath/apollo-react@6.45.3) (2026-09-15)

### Bug Fixes

* **apollo-react:** add data-node-part to node label [MST-14013] ([9cdf52a](https://github.com/UiPath/apollo-ui/commit/9cdf52a8b306ba84eeb6f73314effd873e820357))

## [@uipath/apollo-react-v6.45.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.45.1...@uipath/apollo-react@6.45.2) (2026-09-14)

### Bug Fixes

* **apollo-wind:** use an error-contrast token for the metadata-form tab badge ([c4399d8](https://github.com/UiPath/apollo-ui/commit/c4399d83ccafcdadde742e8b2cf1b242863e5701)), closes [#ffffff](https://github.com/UiPath/apollo-ui/issues/ffffff) [#09090b](https://github.com/UiPath/apollo-ui/issues/09090b)

## [@uipath/apollo-react-v6.45.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.45.0...@uipath/apollo-react@6.45.1) (2026-09-14)

### Bug Fixes

* **apollo-react:** keep tool call expanded while a response streams [JAR-9940] ([56d2f61](https://github.com/UiPath/apollo-ui/commit/56d2f61fcfda68cc952a25f4cee7ef210952984b))

## [@uipath/apollo-react-v6.45.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.44.2...@uipath/apollo-react@6.45.0) (2026-09-11)

### Features

* **apollo-react:** apply future styling to the canvas Toolbox ([23dee4c](https://github.com/UiPath/apollo-ui/commit/23dee4cad6b10c917619d3a18c39f8dc8d1c85bb))

### Bug Fixes

* **apollo-react:** float canvas panels above ReactFlow panel chrome ([3558249](https://github.com/UiPath/apollo-ui/commit/355824947ddfcc4fd3b680d4a5b3631773f4bc0f))

## [@uipath/apollo-react-v6.44.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.44.1...@uipath/apollo-react@6.44.2) (2026-09-10)

### Bug Fixes

* **apollo-react:** wrap node description input ([a26912f](https://github.com/UiPath/apollo-ui/commit/a26912f7f7cbeb7a972a169f16fe04a1232cb7a9))

## [@uipath/apollo-react-v6.44.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.44.0...@uipath/apollo-react@6.44.1) (2026-09-10)

### Bug Fixes

* **apollo-react:** flatten large JsonTree values without a spread [MST-15023] ([cd29366](https://github.com/UiPath/apollo-ui/commit/cd29366dedfba9be747bc9556162a08bce6c78df))
* **apollo-react:** subscribe the virtualized JsonTree to its own scroll box [MST-15023] ([870fc2f](https://github.com/UiPath/apollo-ui/commit/870fc2f1c17a3867a659b498d05c00e50fa3081d))

## [@uipath/apollo-react-v6.44.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.43.0...@uipath/apollo-react@6.44.0) (2026-09-10)

### Features

* **apollo-react:** add disabled and wrap to EditableText ([6e9f8dd](https://github.com/UiPath/apollo-ui/commit/6e9f8dd518ce494492558edd356f41f645219eda))

## [@uipath/apollo-react-v6.43.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.42.0...@uipath/apollo-react@6.43.0) (2026-09-09)

### Features

* **apollo-wind:** align modal takeover and run actions ([55b555d](https://github.com/UiPath/apollo-ui/commit/55b555d5a7c390d1a34cb638c9ca78aa223c9f29))

## [@uipath/apollo-react-v6.42.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.41.0...@uipath/apollo-react@6.42.0) (2026-09-07)

### Features

* **apollo-react:** virtualize JsonTree rows behind an opt-in prop ([3f98d39](https://github.com/UiPath/apollo-ui/commit/3f98d3964c862e9a23b788e5e52cc8142c164126))

## [@uipath/apollo-react-v6.41.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.40.0...@uipath/apollo-react@6.41.0) (2026-09-03)

### Features

* **apollo-wind:** add text button variant ([35e243d](https://github.com/UiPath/apollo-ui/commit/35e243d43124ddb3d58a322f7b059a8fd8e7d9d9))

## [@uipath/apollo-react-v6.40.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.39.1...@uipath/apollo-react@6.40.0) (2026-09-03)

### Features

* **apollo-react:** inline-editable node name and description ([9bb7a7d](https://github.com/UiPath/apollo-ui/commit/9bb7a7daf47ed0118f287b3715b7fcc556d56ea8))

## [@uipath/apollo-react-v6.39.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.39.0...@uipath/apollo-react@6.39.1) (2026-09-03)

### Bug Fixes

* **apollo-react:** use MUI CSS classes for color variants ([359d66c](https://github.com/UiPath/apollo-ui/commit/359d66c1c04acffc02f2711361c385dc3c7d5542))

## [@uipath/apollo-react-v6.39.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.38.0...@uipath/apollo-react@6.39.0) (2026-09-02)

### Features

* **apollo-wind:** polish field and inventory patterns ([6e31fb1](https://github.com/UiPath/apollo-ui/commit/6e31fb134f38d6916fdd7d4d84d8cd1713585e26))

## [@uipath/apollo-react-v6.38.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.37.0...@uipath/apollo-react@6.38.0) (2026-09-01)

### Features

* **apollo-wind:** align panel controls and field states ([e48d6d9](https://github.com/UiPath/apollo-ui/commit/e48d6d9bbc73546da0cf4d388e958dd1335e2530))

### Bug Fixes

* **apollo-wind:** align combobox story surfaces ([03a5db9](https://github.com/UiPath/apollo-ui/commit/03a5db9d44e1b426e91adf59727498c3ef391b4f))
* **apollo-wind:** preserve intrinsic icon button sizing ([ea9a534](https://github.com/UiPath/apollo-ui/commit/ea9a534bcb9e04cc74bc6bcccb2813cc670e3115))

## [@uipath/apollo-react-v6.37.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.36.1...@uipath/apollo-react@6.37.0) (2026-08-31)

### Features

* **storybook:** add DAP layout reference ([6f0f7be](https://github.com/UiPath/apollo-ui/commit/6f0f7bed9cb9c7ef819d6a3f84e9cab24ca42801))
* **storybook:** add DAP variable picker ([3fae0cf](https://github.com/UiPath/apollo-ui/commit/3fae0cf0f7a31c1ad91081d33515c8fd19b8f36e))
* **storybook:** split node patterns into focused stories ([93c074e](https://github.com/UiPath/apollo-ui/commit/93c074ed741615cf8d6ba9cc3567ec0c30034d4a))

### Bug Fixes

* **storybook:** address DAP review feedback ([5429717](https://github.com/UiPath/apollo-ui/commit/5429717edec14982c26d1cdb53e61a15c79baecf))
* **storybook:** address review feedback ([e3b6d67](https://github.com/UiPath/apollo-ui/commit/e3b6d674881141d97730c685a6c529fe0017b1cb))
* **storybook:** align DAP field label spacing ([0bbd60c](https://github.com/UiPath/apollo-ui/commit/0bbd60c61d97cc57321791f093337506f5846640))
* **storybook:** align properties row affordance ([93708b1](https://github.com/UiPath/apollo-ui/commit/93708b100b7475b0030b1ab27782441c7747b684))
* **storybook:** refine DAP field controls ([3de8876](https://github.com/UiPath/apollo-ui/commit/3de887608809c7369f04690d77babcdced5884c9))
* **storybook:** resolve DAP review comments ([a6f09a4](https://github.com/UiPath/apollo-ui/commit/a6f09a4bc61d306e6cf6b3ad998a45b1b03612c8))
* **storybook:** restore PR build imports ([7c7dc15](https://github.com/UiPath/apollo-ui/commit/7c7dc157908c147cea81950d33a0ad6278797ad5))
* **storybook:** separate DAP page helper from stories ([7d5b6c8](https://github.com/UiPath/apollo-ui/commit/7d5b6c8f49a57ab743b7bd9a4b105f2abbd8aecb))
* **storybook:** standardize required indicators ([53dbe86](https://github.com/UiPath/apollo-ui/commit/53dbe864247925dbeb886c79290e6c926f2dff9b))
* **storybook:** use shared required labels in DAP panel ([eabe678](https://github.com/UiPath/apollo-ui/commit/eabe6781bb262d1f86dca1282523dd5db1d183a9))

## [@uipath/apollo-react-v6.36.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.36.0...@uipath/apollo-react@6.36.1) (2026-08-31)

### Bug Fixes

* **apollo-react:** follow the unified apollo-wind label treatment ([98b0e46](https://github.com/UiPath/apollo-ui/commit/98b0e46572a2cfb18c2ee67232a48f5eb5569e43))

## [@uipath/apollo-react-v6.36.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.35.0...@uipath/apollo-react@6.36.0) (2026-08-31)

### Features

* **apollo-wind:** unify field label styling ([ba2a0be](https://github.com/UiPath/apollo-ui/commit/ba2a0be74454c8f4301262ca78c14dd07f7cb5f3))

### Bug Fixes

* **apollo-react:** use standard field label styling ([40ff935](https://github.com/UiPath/apollo-ui/commit/40ff935b2b28764d1d3888559ca50b2cc87acc24))
* **apollo-wind:** address accessibility review feedback ([42f25a2](https://github.com/UiPath/apollo-ui/commit/42f25a213bafd314c30e8d3fa094321b3aff3d1d))
* **apollo-wind:** resolve label review feedback ([0b91b09](https://github.com/UiPath/apollo-ui/commit/0b91b09e585c1d535e771efbd3b7b6d9eef42b28))
* **apollo-wind:** standardize required indicators ([a273390](https://github.com/UiPath/apollo-ui/commit/a273390364a806bac36688d93ff7f7327a2f9622))

## [@uipath/apollo-react-v6.35.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.34.0...@uipath/apollo-react@6.35.0) (2026-08-31)

### Features

* **apollo-react:** let consumers title the replace-task toolbox ([283bf10](https://github.com/UiPath/apollo-ui/commit/283bf10486017b5b0236ec4adb7c6026ca1d7143))

### Bug Fixes

* **apollo-react:** fall back to the default replace-task toolbox title on an empty override ([631fe9f](https://github.com/UiPath/apollo-ui/commit/631fe9fd4e561b551bb612c8302dd370cca7321a))

## [@uipath/apollo-react-v6.34.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.33.3...@uipath/apollo-react@6.34.0) (2026-08-28)

### Features

* **apollo-wind:** update value field docs and controls ([40618ca](https://github.com/UiPath/apollo-ui/commit/40618ca997e20e43f7913cecaa139d8b0242db47))

### Bug Fixes

* **apollo-wind:** address Value Field review feedback ([8cba8bb](https://github.com/UiPath/apollo-ui/commit/8cba8bb853a9ae66ec73b7776ea48964e25514c2))
* **apollo-wind:** clarify disabled delete affordances ([f49a54e](https://github.com/UiPath/apollo-ui/commit/f49a54e0bc9089583441311a296111a0d5a46cb6))
* **apollo-wind:** restore lockable value field title ([f1445ce](https://github.com/UiPath/apollo-ui/commit/f1445ce90fe247eab10a1e0da8f290984a17a4a5))

## [@uipath/apollo-react-v6.33.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.33.2...@uipath/apollo-react@6.33.3) (2026-08-28)

### Bug Fixes

* **apollo-wind,apollo-react:** update field indicators and chip colors ([cf025f4](https://github.com/UiPath/apollo-ui/commit/cf025f4137fa19c87306e2f8c28766a1d7320e1e))

## [@uipath/apollo-react-v6.33.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.33.1...@uipath/apollo-react@6.33.2) (2026-08-27)

### Bug Fixes

* **apollo-react:** keep CanvasModeToolbar centered on the visible canvas area ([39a5ef2](https://github.com/UiPath/apollo-ui/commit/39a5ef2e275d1de30cc71baaaa78304f990873b7))

## [@uipath/apollo-react-v6.33.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.33.0...@uipath/apollo-react@6.33.1) (2026-08-27)

### Bug Fixes

* **storybook:** add ring-offset-background to help-trigger focus rings ([d106dac](https://github.com/UiPath/apollo-ui/commit/d106dac2dd37dfce4ea0fa01c063fa7542f1d61a))
* **storybook:** address Copilot review feedback on field guidance page ([973d2b8](https://github.com/UiPath/apollo-ui/commit/973d2b8b4d0f4b203ab9836bd090fc68c1e31ed4))
* **storybook:** set explicit TooltipProvider delayDuration in field guidance ([b89f030](https://github.com/UiPath/apollo-ui/commit/b89f030ac86d096300e6014611d296adfb0b53d2))

## [@uipath/apollo-react-v6.33.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.32.0...@uipath/apollo-react@6.33.0) (2026-08-27)

### Features

* **apollo-react:** let toolbar actions opt out of the read-only lock ([c4e3ba7](https://github.com/UiPath/apollo-ui/commit/c4e3ba7586109469db1f1ec448825af20613ceb6))

## [@uipath/apollo-react-v6.32.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.31.1...@uipath/apollo-react@6.32.0) (2026-08-26)

### Features

* **apollo-wind:** add inline validation to fields ([7847ed7](https://github.com/UiPath/apollo-ui/commit/7847ed72508929a2eebefdc71867755cb1398ea3))

### Bug Fixes

* **apollo-wind:** align remaining review details ([258dbfd](https://github.com/UiPath/apollo-ui/commit/258dbfd1cfa8e1237334d589be4676ef931d1297))

## [@uipath/apollo-react-v6.31.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.31.0...@uipath/apollo-react@6.31.1) (2026-08-25)

### Bug Fixes

* **apollo-react:** keep gallery story links resolvable and theme-aware ([0d53474](https://github.com/UiPath/apollo-ui/commit/0d5347491e83468b90c1b046e8ba5b7e251dd09c))

## [@uipath/apollo-react-v6.31.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.30.3...@uipath/apollo-react@6.31.0) (2026-08-25)

### Features

* **apollo-react:** add standalone and VS Code canvas templates ([a594601](https://github.com/UiPath/apollo-ui/commit/a594601864e153f011a28157db5495691bafbd43))
* **apollo-react:** dock bottom data panels across canvas edges ([1af0b63](https://github.com/UiPath/apollo-ui/commit/1af0b633934129ebee8b52436508a872e09b6e08))

### Bug Fixes

* **apollo-react:** address canvas template review ([343dae9](https://github.com/UiPath/apollo-ui/commit/343dae95fb55d732170417f2847e0f467a66d94d))
* **apollo-react:** address template review feedback ([5b29536](https://github.com/UiPath/apollo-ui/commit/5b29536d1c5c157694625091a6cee2aa02f79823))
* **apollo-react:** align bottom panel drag interactions ([0f08b5a](https://github.com/UiPath/apollo-ui/commit/0f08b5a09aa7574311f9416cdf027ec92e457623))
* **apollo-react:** align template panel interaction contracts ([6e9e28e](https://github.com/UiPath/apollo-ui/commit/6e9e28e6585e1a325ee11249af221574ef0f4006))
* **apollo-react:** align VS Code panel layouts ([1791a02](https://github.com/UiPath/apollo-ui/commit/1791a025c7e223e8c04e6467846563f587266147))
* **apollo-react:** align workbench bottom panel behavior ([d9c7767](https://github.com/UiPath/apollo-ui/commit/d9c7767189cc883805ae1866d7945b833e50d5b0))
* **apollo-react:** anchor panel drag preview to grab point ([db2fee7](https://github.com/UiPath/apollo-ui/commit/db2fee7c2260cb96b78b516a3992e6a61c3b5d7d))
* **apollo-react:** clear stale bottom panel drag state ([f4f23ba](https://github.com/UiPath/apollo-ui/commit/f4f23ba6226401105f6439a744bf0cbf90035eaf))
* **apollo-react:** close template trigger after panel selection ([0a54f6d](https://github.com/UiPath/apollo-ui/commit/0a54f6dde26117e2b07897a44977d5cce9fe5442))
* **apollo-react:** compact standalone panel drag preview ([421f2d8](https://github.com/UiPath/apollo-ui/commit/421f2d8f6240b41a1964b483adb0398d69a0a740))
* **apollo-react:** constrain standalone panel docking to edges ([48e808a](https://github.com/UiPath/apollo-ui/commit/48e808a1ffe528a2cc765826a6a3f648803320da))
* **apollo-react:** hide dockview-owned panel titles ([252292f](https://github.com/UiPath/apollo-ui/commit/252292f99183304f8f58a552efa8e8f745b90e77))
* **apollo-react:** hide panel divider grips until hover ([1e6d446](https://github.com/UiPath/apollo-ui/commit/1e6d446ebf1782aff43043bfe424b66ea6bf2d94))
* **apollo-react:** refine bottom panel resize handle ([8cfd34a](https://github.com/UiPath/apollo-ui/commit/8cfd34a86174dc28b62e286f66cbac852fdad829))
* **apollo-react:** reopen workbench right panel from trigger ([3b697a3](https://github.com/UiPath/apollo-ui/commit/3b697a3f6d1197e2db3d3e7a0f18bf4599cad561))

## [@uipath/apollo-react-v6.30.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.30.2...@uipath/apollo-react@6.30.3) (2026-08-24)

### Bug Fixes

* **apollo-react:** allow registry icons in node output mode dropdown [MST-13618] ([87fa2e7](https://github.com/UiPath/apollo-ui/commit/87fa2e72fb011f03cf0331d183d72594f4ed87c6))

## [@uipath/apollo-react-v6.30.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.30.1...@uipath/apollo-react@6.30.2) (2026-08-24)

### Bug Fixes

* **apollo-react:** list items always show tooltip [MST-13686] ([48c7d80](https://github.com/UiPath/apollo-ui/commit/48c7d80094433479e2f22247f17a305bb7406fc2))

## [@uipath/apollo-react-v6.30.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.30.0...@uipath/apollo-react@6.30.1) (2026-08-24)

### Bug Fixes

* **apollo-react:** hand the mocked-output adornment to consumers [MST-13618] ([d217605](https://github.com/UiPath/apollo-ui/commit/d217605da5fe13eb32a460f0e1cd9f1c35ccb02d))

## [@uipath/apollo-react-v6.30.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.29.0...@uipath/apollo-react@6.30.0) (2026-08-24)

### Features

* **apollo-react:** Adds the ability to rename conversations in the chat history ([12b6595](https://github.com/UiPath/apollo-ui/commit/12b65957315a97c315cf4e5852abe4fd5e6df23d))

### Bug Fixes

* **apollo-react:** formatting and pr comments ([5bd4b2c](https://github.com/UiPath/apollo-ui/commit/5bd4b2c6c1cc53eb5febcefb46197218116114f9))

## [@uipath/apollo-react-v6.29.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.28.0...@uipath/apollo-react@6.29.0) (2026-08-21)

### Features

* **apollo-react:** offer inline collapse on container nodes ([928ab13](https://github.com/UiPath/apollo-ui/commit/928ab13402e9adc0f15e00299f29c6cab9ccc287))

### Bug Fixes

* **apollo-react:** break the manifest/toolbar schema cycle ([5440cbd](https://github.com/UiPath/apollo-ui/commit/5440cbd11f17b6a360c727f712209ad06a0f3d75))

## [@uipath/apollo-react-v6.28.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.27.0...@uipath/apollo-react@6.28.0) (2026-08-21)

### Features

* **apollo-react:** freeze edges between read-only nodes ([06f98dc](https://github.com/UiPath/apollo-ui/commit/06f98dc209f1cfc08aa078ac508d7bb0f87de6a2))

## [@uipath/apollo-react-v6.27.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.26.0...@uipath/apollo-react@6.27.0) (2026-08-20)

### Features

* **apollo-react:** lock specialized canvas node controls ([4e2e8d7](https://github.com/UiPath/apollo-ui/commit/4e2e8d77cf827550d5230536f2f124987190cdb6))

## [@uipath/apollo-react-v6.26.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.25.0...@uipath/apollo-react@6.26.0) (2026-08-20)

### Features

* **apollo-react:** enforce read-only BaseCanvas nodes ([ac4542f](https://github.com/UiPath/apollo-ui/commit/ac4542f91e0d0545320826168a891ac76ea589e9))

## [@uipath/apollo-react-v6.25.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.24.0...@uipath/apollo-react@6.25.0) (2026-08-20)

### Features

* **apollo-react:** add granular read-only node state ([fdad53c](https://github.com/UiPath/apollo-ui/commit/fdad53c6ecba695fd94f0ebab1bbbde7c573e031))

## [@uipath/apollo-react-v6.24.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.23.1...@uipath/apollo-react@6.24.0) (2026-08-20)

### Features

* **apollo-react:** add canvas left sidebar ([f4651de](https://github.com/UiPath/apollo-ui/commit/f4651defcf5131f0a45daccd6f037605e789bf45))
* **apollo-react:** add canvas takeover modal ([b162f78](https://github.com/UiPath/apollo-ui/commit/b162f780748cd4a8449a0ec17c28d3ca56e3efba))

### Bug Fixes

* **apollo-react:** address takeover modal accessibility ([4b37aca](https://github.com/UiPath/apollo-ui/commit/4b37acabbbbecb49c1cfb98ad4983b0cd2693275))
* **apollo-react:** avoid inert sidebar logo action ([a27c944](https://github.com/UiPath/apollo-ui/commit/a27c944e4bd097b691222bc124e85703db445e6b))
* **apollo-react:** preserve aria pressed states ([88c4e5d](https://github.com/UiPath/apollo-ui/commit/88c4e5d1d27f52dd2bc4038a81259ded6ee35d79))
* **repo:** refactor canvas panel templates ([82e8b26](https://github.com/UiPath/apollo-ui/commit/82e8b263b8f04abf77716972e2523e04498c18c5))

## [@uipath/apollo-react-v6.23.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.23.0...@uipath/apollo-react@6.23.1) (2026-08-20)

### Bug Fixes

* **apollo-core:** build bundleless so consumers stop panicking in rspack [PLT-109649] ([102da8b](https://github.com/UiPath/apollo-ui/commit/102da8bd78ea67ae3faff3a2fffa0cd2fb4c99ea))
* **apollo-react:** improve truncation handling in node IO panel ([4870ff3](https://github.com/UiPath/apollo-ui/commit/4870ff3379c30dca8c97b2a367d18d2ab7d870db))

## [@uipath/apollo-react-v6.23.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.22.3...@uipath/apollo-react@6.23.0) (2026-08-19)

### Features

* **apollo-react:** reorder event-triggered and ad hoc stage tasks [MST-13609] ([42e8276](https://github.com/UiPath/apollo-ui/commit/42e827626a52bc342c230afdd3680fecd99b3a09))
* **apollo-react:** show the drag overlay in all three stage sections [MST-13609] ([df48303](https://github.com/UiPath/apollo-ui/commit/df48303549a18724ce404981906202c365536c96))

### Bug Fixes

* **apollo-react:** align flat-section move menu with drag semantics [MST-13609] ([185d39f](https://github.com/UiPath/apollo-ui/commit/185d39f78e15c4d923aec8dc07936cbdb50d6fa1))
* **apollo-react:** bucket stage tasks by their own type so none are lost [MST-13609] ([51a93b2](https://github.com/UiPath/apollo-ui/commit/51a93b28972243c5393f0bab75cd1dfa0d9f62c6))
* **apollo-react:** keep useSortable inside its provider on read-only stages [MST-13609] ([99f2ddf](https://github.com/UiPath/apollo-ui/commit/99f2ddfbfdde1e1c2a732390b04d94a3e744aeb1))
* **apollo-react:** let reorder-only consumers reach the stage task menu [MST-13609] ([f8aeea6](https://github.com/UiPath/apollo-ui/commit/f8aeea6603132f132d5a10b4a0c6f8be45869e0b))
* **apollo-react:** skip DnD contexts when a stage section cannot reorder [MST-13609] ([dd36f05](https://github.com/UiPath/apollo-ui/commit/dd36f05f6edb8d0936e5a1851f001671e486df3e))

### Performance Improvements

* **apollo-react:** hold stage drag offset in a ref instead of state [MST-13609] ([2b2ed85](https://github.com/UiPath/apollo-ui/commit/2b2ed85770b53f3e0642f936664fc11eca906736))

## [@uipath/apollo-react-v6.22.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.22.2...@uipath/apollo-react@6.22.3) (2026-08-18)

### Bug Fixes

* **apollo-react:** disable stage move options at list ends instead of hiding [MST-13609] ([2eaf1ce](https://github.com/UiPath/apollo-ui/commit/2eaf1ced832fa7f81ad23af805b965734a4798f7))

## [@uipath/apollo-react-v6.22.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.22.1...@uipath/apollo-react@6.22.2) (2026-08-18)

### Bug Fixes

* **repo:** upgrade Motion dependencies to v13 ([5390fc4](https://github.com/UiPath/apollo-ui/commit/5390fc4926dbc46f2b19aa70d6ee6ac3f958e0ef))

## [@uipath/apollo-react-v6.22.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.22.0...@uipath/apollo-react@6.22.1) (2026-08-14)

### Bug Fixes

* **apollo-react:** restore the stage task name and run chip tooltips ([da9ab6d](https://github.com/UiPath/apollo-ui/commit/da9ab6d36cfcfbbcd28d6cdc6306abbc809cb04f))
* **apollo-react:** show the exact duration on hover over a stage duration ([9aea219](https://github.com/UiPath/apollo-ui/commit/9aea219e0cb5a6d76d597210857ccebf55e80825))

## [@uipath/apollo-react-v6.22.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.21.0...@uipath/apollo-react@6.22.0) (2026-08-13)

### Features

* **apollo-react:** add canvas bottom panel ([f448209](https://github.com/UiPath/apollo-ui/commit/f448209d7804f1d0ce7e1bf548755471a598c8ee))
* **apollo-react:** align canvas bottom panel consumers ([3744d0f](https://github.com/UiPath/apollo-ui/commit/3744d0f2ecf606b9a2ad9b48d2fe4c3dbf87a630))

### Bug Fixes

* **apollo-react:** address bottom panel review ([4c6338f](https://github.com/UiPath/apollo-ui/commit/4c6338fca712cae35bdab703595d96e095367081))
* **apollo-react:** label hidden canvas panel overlay ([338ddc8](https://github.com/UiPath/apollo-ui/commit/338ddc848a337eb32ee30ff859ac16ce94b2b6a5))

## [@uipath/apollo-react-v6.21.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.20.1...@uipath/apollo-react@6.21.0) (2026-08-13)

### Features

* **apollo-react:** persist edge routing ([ce1101d](https://github.com/UiPath/apollo-ui/commit/ce1101dc5217d58c00c259a3706c43ab4c734e28))

### Bug Fixes

* **apollo-react:** route edges from real handle anchors ([1c00b99](https://github.com/UiPath/apollo-ui/commit/1c00b99935bff1490c6a3ae1bb12baff68154fe5))

## [@uipath/apollo-react-v6.20.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.20.0...@uipath/apollo-react@6.20.1) (2026-08-13)

### Bug Fixes

* **apollo-react:** disambiguate BYO selections by connection id ([66ac354](https://github.com/UiPath/apollo-ui/commit/66ac354159bbb75e78f7a1d683d3c52b04422c91))

## [@uipath/apollo-react-v6.20.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.19.3...@uipath/apollo-react@6.20.0) (2026-08-12)

### Features

* **apollo-react:** add variables from output tree ([9054375](https://github.com/UiPath/apollo-ui/commit/90543758246d9593defcb0078fb9382551eb067e))
* **apollo-react:** collapse excess tree actions ([b0fb374](https://github.com/UiPath/apollo-ui/commit/b0fb374c69e2859f12e8a283fe27160bf488df67))
* **apollo-wind:** add reusable variable picker ([c970c66](https://github.com/UiPath/apollo-ui/commit/c970c668c8dad6f78040ff2b2beefcb99fb29b3e))

### Bug Fixes

* **apollo-react:** align tree menu with trigger ([0219961](https://github.com/UiPath/apollo-ui/commit/02199615e9c2c919321099ba4a84ff58429389a3))
* **apollo-react:** keep open tree action visible ([4b49919](https://github.com/UiPath/apollo-ui/commit/4b4991937d97d58d214262df5eb8cb942849b9e3))
* **apollo-wind:** address variable picker review ([a89cb2a](https://github.com/UiPath/apollo-ui/commit/a89cb2a02b40e46f81fd47ea78082daf137f81e4))

## [@uipath/apollo-react-v6.19.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.19.2...@uipath/apollo-react@6.19.3) (2026-08-11)

### Bug Fixes

* **canvas:** pin TaskMockedChip flask icon size ([2bbd683](https://github.com/UiPath/apollo-ui/commit/2bbd683ab7ede41e58067bdfd1df6f74ff1a1cf3))

## [@uipath/apollo-react-v6.19.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.19.1...@uipath/apollo-react@6.19.2) (2026-08-11)

### Bug Fixes

* **apollo-react:** anchor task mocked chip tooltip on a ref-forwarding trigger ([31d420d](https://github.com/UiPath/apollo-ui/commit/31d420dedae42888aee945dfd0357ac6f7100dd2))

## [@uipath/apollo-react-v6.19.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.19.0...@uipath/apollo-react@6.19.1) (2026-08-10)

### Bug Fixes

* **apollo-react:** improve stage return-edge snapping ([88c6bca](https://github.com/UiPath/apollo-ui/commit/88c6bca69787f55db206f5adff0acd3cbec2c52f))

## [@uipath/apollo-react-v6.19.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.18.0...@uipath/apollo-react@6.19.0) (2026-08-10)

### Features

* **apollo-react:** add mocked chip to stage node tasks ([501e3f0](https://github.com/UiPath/apollo-ui/commit/501e3f01e83b012b5ef857d3c7d4bde2b9736477))

## [@uipath/apollo-react-v6.18.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.17.4...@uipath/apollo-react@6.18.0) (2026-08-10)

### Features

* **apollo-react:** add line jumps to crossing canvas edges ([1e553a2](https://github.com/UiPath/apollo-ui/commit/1e553a23d37c8177f7adad4748788dd8b4997e51))

## [@uipath/apollo-react-v6.17.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.17.3...@uipath/apollo-react@6.17.4) (2026-08-08)

### Bug Fixes

* **apollo-react:** add accessible name to toolbox search clear button ([6d544c6](https://github.com/UiPath/apollo-ui/commit/6d544c6eec48a33c0caa66a54f25a9a82aeed864))

## [@uipath/apollo-react-v6.17.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.17.2...@uipath/apollo-react@6.17.3) (2026-08-07)

### Bug Fixes

* **apollo-react:** exempt field-adornment icon buttons from fixed boxes ([ecec936](https://github.com/UiPath/apollo-ui/commit/ecec9365c1b203f9afe7bad8ab2ca1bbf494626d))
* **apollo-react:** restore apollo-mui5 error colour on form and input labels ([341b64b](https://github.com/UiPath/apollo-ui/commit/341b64b906469a15d9287fbc1bffef896b5b5a93))

## [@uipath/apollo-react-v6.17.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.17.1...@uipath/apollo-react@6.17.2) (2026-08-07)

### Bug Fixes

* **apollo-react:** keep auto-routed canvas edges orthogonal [MST-13255] ([46f2771](https://github.com/UiPath/apollo-ui/commit/46f27713654614106e8ece36bd45ebb0ebcf4528))

## [@uipath/apollo-react-v6.17.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.17.0...@uipath/apollo-react@6.17.1) (2026-08-07)

### Bug Fixes

* **apollo-react:** clear all pnpm audit findings across prod and dev deps ([cefd8df](https://github.com/UiPath/apollo-ui/commit/cefd8df5eecdf9b5425fed6de37c43b5a5aad413))

## [@uipath/apollo-react-v6.17.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.16.5...@uipath/apollo-react@6.17.0) (2026-08-07)

### Features

* **apollo-react:** ModelPicker owns region mapping, BYO delete, and its i18n catalogs ([0538d5f](https://github.com/UiPath/apollo-ui/commit/0538d5f715abc17a56642af7e15b6fcf2930f245)), closes [UiPath/Agents#5858](https://github.com/UiPath/Agents/issues/5858)

## [@uipath/apollo-react-v6.16.5](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.16.4...@uipath/apollo-react@6.16.5) (2026-08-05)

### Bug Fixes

* **apollo-react:** give primary icon buttons a visible focus ring ([9ac3e0f](https://github.com/UiPath/apollo-ui/commit/9ac3e0fcc45187eb4589c664d8216b945d08176b))
* **apollo-react:** give the stage task card its own test id prefix ([02d8cc1](https://github.com/UiPath/apollo-ui/commit/02d8cc19670c45a221797dfc1a8634ea50ea4b6b))
* **apollo-react:** restore compact MuiSwitch geometry ([0545d2b](https://github.com/UiPath/apollo-ui/commit/0545d2b2e39971b96a74c1311db4f385a17a0a2f)), closes [apollo-design-system#5354](https://github.com/UiPath/apollo-design-system/issues/5354)

## [@uipath/apollo-react-v6.16.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.16.3...@uipath/apollo-react@6.16.4) (2026-08-05)

### Bug Fixes

* **apollo-react:** prevent native image drag on URL-based icons ([d5119f8](https://github.com/UiPath/apollo-ui/commit/d5119f88c909d1584a46a5bba4f8e5473691445c))

## [@uipath/apollo-react-v6.16.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.16.2...@uipath/apollo-react@6.16.3) (2026-08-05)

### Bug Fixes

* **apollo-react:** recompute preview connections only when they change ([575064d](https://github.com/UiPath/apollo-ui/commit/575064d25ee688a79232a61fef099d91db244f79))

## [@uipath/apollo-react-v6.16.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.16.1...@uipath/apollo-react@6.16.2) (2026-08-05)

### Bug Fixes

* **apollo-react:** ensure alignment guide ids are unique ([634807f](https://github.com/UiPath/apollo-ui/commit/634807ff0d7c969da8bb2592389d149b67f118af))
* **apollo-react:** preserve shift-click canvas selection ([ef08b20](https://github.com/UiPath/apollo-ui/commit/ef08b20338b5f69c67abb20419d6fae1c516c17b))
* **apollo-react:** restore three-line alignment hinting ([83ef2fa](https://github.com/UiPath/apollo-ui/commit/83ef2fa8d981ea8995624ff3164dc98748df4e42))

## [@uipath/apollo-react-v6.16.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.16.0...@uipath/apollo-react@6.16.1) (2026-08-05)

### Bug Fixes

* **apollo-react:** improve tooltip text contrast ([ec77922](https://github.com/UiPath/apollo-ui/commit/ec7792260a0747588c9e52573f1b7200f259b4df))

## [@uipath/apollo-react-v6.16.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.15.1...@uipath/apollo-react@6.16.0) (2026-08-04)

### Features

* **apollo-react:** officially support early exit status for stages ([6890d1b](https://github.com/UiPath/apollo-ui/commit/6890d1bfd23cabbf3617abf66abaefd06d3d6f07))

### Bug Fixes

* **apollo-react:** add missing execution status label string ([73e1346](https://github.com/UiPath/apollo-ui/commit/73e13463703f4ea8427b3b1c3793bae1a710a43e))
* **apollo-react:** added test ([4bbf045](https://github.com/UiPath/apollo-ui/commit/4bbf045839d26f4269c2c911dbe0049d6043019d))

## [@uipath/apollo-react-v6.15.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.15.0...@uipath/apollo-react@6.15.1) (2026-08-04)

### Bug Fixes

* **apollo-react:** keep ApTextArea required asterisk red [MST-13121] ([0636f46](https://github.com/UiPath/apollo-ui/commit/0636f4685c932e3bc6bfce2d1beed03c95d89f00))
* **apollo-react:** link the ApTextArea label to its textarea with htmlFor [MST-13121] ([edb1747](https://github.com/UiPath/apollo-ui/commit/edb174769c1562d493f3ac71083bffa660051639))
* **apollo-react:** match ApTextArea label styling to ApTextField [MST-13121] ([913d739](https://github.com/UiPath/apollo-ui/commit/913d73945aebdceb78eae8c8ec80c6b22962d95e))
* **apollo-react:** use the themed asterisk colour for ApTextArea [MST-13121] ([d23029b](https://github.com/UiPath/apollo-ui/commit/d23029bb38955115273c1beb9465250667115b3c))

## [@uipath/apollo-react-v6.15.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.14.0...@uipath/apollo-react@6.15.0) (2026-08-04)

### Features

* **apollo-react:** format stage durations narrow, and take a duration label ([5b37139](https://github.com/UiPath/apollo-ui/commit/5b37139c924256b090869d7bf9445f14f53650c3))

## [@uipath/apollo-react-v6.14.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.13.0...@uipath/apollo-react@6.14.0) (2026-08-03)

### Features

* **apollo-react:** ability to add stages rules to stage node, collapsible sections ([331efb3](https://github.com/UiPath/apollo-ui/commit/331efb36d2a02c30d8e18a0d07cb3c31184fa536))
* **apollo-react:** updated tests ([2948016](https://github.com/UiPath/apollo-ui/commit/2948016a30c5b4b2504560ba2f3aa3fc6c70b87f))

### Bug Fixes

* **apollo-react:** another test fix ([fcb2a40](https://github.com/UiPath/apollo-ui/commit/fcb2a409d0832091ef73a437ebef75a6e80b9b61))
* **apollo-react:** another test fix again ([7986746](https://github.com/UiPath/apollo-ui/commit/79867465b42348c047fe30378a27ec14bd48f591))
* **apollo-react:** failing test ([2a53767](https://github.com/UiPath/apollo-ui/commit/2a5376733573f1f4a00d3db061ca07da1a33e444))
* **apollo-react:** feedback from copilot ([71e00ab](https://github.com/UiPath/apollo-ui/commit/71e00ab27e56d2c4f43c414ab38510567a89e010))
* **apollo-react:** lint fix ([9af230e](https://github.com/UiPath/apollo-ui/commit/9af230e6ae1f1cb91fc512b3586de35e48107600))
* **apollo-react:** undo unneeded file change ([0fc0001](https://github.com/UiPath/apollo-ui/commit/0fc0001060c5d47567d08b831b95c65f6a443447))

## [@uipath/apollo-react-v6.13.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.12.2...@uipath/apollo-react@6.13.0) (2026-08-03)

### Features

* **apollo-react:** pulse the breakpoint on the task the run is paused at ([551278c](https://github.com/UiPath/apollo-ui/commit/551278c100076962e2ee63a81f24bfe7f6c20dca)), closes [#989](https://github.com/UiPath/apollo-ui/issues/989)

### Bug Fixes

* **apollo-react:** show a pointer cursor on the breakpoint add/remove marker ([a47efb6](https://github.com/UiPath/apollo-ui/commit/a47efb6dcd046affb88fd611ba604a812238f055))

## [@uipath/apollo-react-v6.12.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.12.1...@uipath/apollo-react@6.12.2) (2026-08-01)

### Bug Fixes

* **apollo-react:** bump sanitize-html to 2.17.6 for XSS fixes ([58aae18](https://github.com/UiPath/apollo-ui/commit/58aae1858d85abbefbd59f2b9aac2a5e4568d48f)), closes [#5501](https://github.com/UiPath/apollo-ui/issues/5501) [#5432](https://github.com/UiPath/apollo-ui/issues/5432)

## [@uipath/apollo-react-v6.12.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.12.0...@uipath/apollo-react@6.12.1) (2026-07-31)

### Bug Fixes

* **apollo-react:** add horizontal padding to BaseNode inline edit inputs [MST-12529] ([c9bd6e2](https://github.com/UiPath/apollo-ui/commit/c9bd6e23b5a698d909a14a652e68e2a5cbc26cf5))

## [@uipath/apollo-react-v6.12.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.11.2...@uipath/apollo-react@6.12.0) (2026-07-31)

### Features

* **apollo-react:** put debug-view breakpoints on the task gutter dot ([48ba3e6](https://github.com/UiPath/apollo-ui/commit/48ba3e6acbe4be342cb5d2dedcb1247f6785218f))
* **apollo-react:** take task and stage duration in milliseconds ([0d70caa](https://github.com/UiPath/apollo-ui/commit/0d70caa6b1bc1a60ad340edf71eea520dea89167))

### Bug Fixes

* **apollo-react:** cap stage duration at its three largest units ([91bcd55](https://github.com/UiPath/apollo-ui/commit/91bcd55450584a7c5c6465d07b187b79e05ca4f3))
* **apollo-react:** constrain stage task metadata spacing ([e2c8dfb](https://github.com/UiPath/apollo-ui/commit/e2c8dfbcaca902fdd7f66acc9ad738c4155c8ad5))
* **apollo-react:** keep every stage task icon in the same 24px box ([54cee43](https://github.com/UiPath/apollo-ui/commit/54cee431539976d15f338a16a3f66521c906abc7))

## [@uipath/apollo-react-v6.11.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.11.1...@uipath/apollo-react@6.11.2) (2026-07-31)

### Bug Fixes

* **apollo-react:** remove background fill from outlined Chip variant [MST-13017] ([d33dd35](https://github.com/UiPath/apollo-ui/commit/d33dd35f058ed95a1ccf00c0d78b8e2740bb8098))

## [@uipath/apollo-react-v6.11.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.11.0...@uipath/apollo-react@6.11.1) (2026-07-31)

### Bug Fixes

* **apollo-react:** address edge label review feedback ([8ee681f](https://github.com/UiPath/apollo-ui/commit/8ee681f106c52e65cbf86b8ffffdd72a5e384305))
* **apollo-react:** complete edge label fallbacks ([ae36c3e](https://github.com/UiPath/apollo-ui/commit/ae36c3ed5121a4152ba23d80fef73dc89aba5ad3))
* **apollo-react:** edge labels lose their background and can render under crossing lines ([5e007b4](https://github.com/UiPath/apollo-ui/commit/5e007b4d4e67fc53e712050cc15301bec9e25a3f))
* **apollo-react:** improve edge label interactions ([4f09dc4](https://github.com/UiPath/apollo-ui/commit/4f09dc43e5e576d1bea4a0c302e15e2c8e9b3cdf))

## [@uipath/apollo-react-v6.11.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.10.0...@uipath/apollo-react@6.11.0) (2026-07-31)

### Features

* **apollo-react:** add alignment guide variant pages for coworker review ([c3ff2ce](https://github.com/UiPath/apollo-ui/commit/c3ff2cead478a4d93c643735b4a9aaa863d10e6d))
* **apollo-react:** add alignment guides drag-hint prototype ([31871d4](https://github.com/UiPath/apollo-ui/commit/31871d4e651c7511bb622ff28754114233baffba))
* **apollo-react:** add multi-select, grid-snap, and equal-spacing variants ([d6fc3db](https://github.com/UiPath/apollo-ui/commit/d6fc3dbbdec620d6a73259f4537a5fb3fb1e8cbb))
* **apollo-react:** finalize canvas alignment guides ([b294fdc](https://github.com/UiPath/apollo-ui/commit/b294fdc7ff6a504742fba73d869cb19e132af1a7))

### Bug Fixes

* **apollo-react:** align nested canvas nodes ([d5ed7a8](https://github.com/UiPath/apollo-ui/commit/d5ed7a83787ae057d7a81b3d7d56694d8bd6d259))
* **apollo-react:** make alignment guide threshold zoom-aware, relocate story ([557ef97](https://github.com/UiPath/apollo-ui/commit/557ef978195307a92c1cc48fdfd9508583e64f82))

## [@uipath/apollo-react-v6.10.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.9.0...@uipath/apollo-react@6.10.0) (2026-07-31)

### Features

* **apollo-react:** add property panel UI inventory ([780f4b6](https://github.com/UiPath/apollo-ui/commit/780f4b6d718166278b9ae49b723ae4d97f393ded))
* **apollo-react:** add reusable panel field pattern ([e47d82b](https://github.com/UiPath/apollo-ui/commit/e47d82b6122a92164513384ffb69ae3eeba4b061))
* **apollo-react:** refine panel UI inventory ([79f9974](https://github.com/UiPath/apollo-ui/commit/79f9974f00b846aa1ef11b0b271cd38ce8c98114))

### Bug Fixes

* **apollo-react:** address panel review feedback ([9ce9b30](https://github.com/UiPath/apollo-ui/commit/9ce9b3085f12886f619e43bb8685d25c2415aeca))

## [@uipath/apollo-react-v6.9.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.8.0...@uipath/apollo-react@6.9.0) (2026-07-29)

### Features

* **apollo-react:** add a2a and context canvas icons ([bd47512](https://github.com/UiPath/apollo-ui/commit/bd4751268967f02890d91c6d7d185fe3c721d06b))

## [@uipath/apollo-react-v6.8.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.7.0...@uipath/apollo-react@6.8.0) (2026-07-29)

### Features

* **apollo-react:** add Patterns TaskIcon type with stacked-cards glyph ([d5bf0c1](https://github.com/UiPath/apollo-ui/commit/d5bf0c1fe996aa52dd22dc31d50e29378575f2c7))

## [@uipath/apollo-react-v6.7.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.6.0...@uipath/apollo-react@6.7.0) (2026-07-28)

### Features

* **apollo-wind:** add lockable value field ([f6fba73](https://github.com/UiPath/apollo-ui/commit/f6fba738d9e5c84c4b400fd0899106fbfc83cd6c))

## [@uipath/apollo-react-v6.6.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.5.0...@uipath/apollo-react@6.6.0) (2026-07-28)

### Features

* **apollo-react:** add data-testids to stage/task node components ([b53d901](https://github.com/UiPath/apollo-ui/commit/b53d901a1f5cd5ba8daa2f05b0522aee9b2783a8))

## [@uipath/apollo-react-v6.5.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.4.0...@uipath/apollo-react@6.5.0) (2026-07-28)

### Features

* **apollo-react:** forward autoComplete through NodePropertyPanel ([da4d76a](https://github.com/UiPath/apollo-ui/commit/da4d76a38efbde4d22919f799e8446fd1210a060))

### Bug Fixes

* **apollo-react:** theme-scoped NodePropertyPanel surface ([b221e74](https://github.com/UiPath/apollo-ui/commit/b221e74da76c822570771b49f1d75279f4aaa969))

## [@uipath/apollo-react-v6.3.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.2.0...@uipath/apollo-react@6.3.0) (2026-07-24)

### Features

* **apollo-react:** collapse stage-node task execution to one line with runs/rework icons ([82016b7](https://github.com/UiPath/apollo-ui/commit/82016b76346a3b688b9eb42bb7cba48327ebd1c2))

### Bug Fixes

* **apollo-react:** add role=img to task runs/rework chips for reliable a11y naming ([db43e29](https://github.com/UiPath/apollo-ui/commit/db43e291310163ec37f1ac00dd354196f0a6373b))
* **apollo-react:** add runs-chip aria-label and correct execution badge/retryCount docs ([7443329](https://github.com/UiPath/apollo-ui/commit/744332928897e8585636393d8940577fa4ee8951))

## [@uipath/apollo-react-v6.2.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.1.0...@uipath/apollo-react@6.2.0) (2026-07-24)

### Features

* **apollo-react:** add NodeIOView + JsonTree schema-aware JSON components ([5de1582](https://github.com/UiPath/apollo-ui/commit/5de15826b8207a5d716ae4edbc84b3d4de63bde2))

## [@uipath/apollo-react-v6.1.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@6.0.0...@uipath/apollo-react@6.1.0) (2026-07-24)

### Features

* **apollo-wind:** always-shown tabs with empty-state + controlled active tab ([a7bfe14](https://github.com/UiPath/apollo-ui/commit/a7bfe14737af315657d31e82ebe1b82167e16f2b))
* **apollo-wind:** pin tab bar under header, scroll only active tab content ([e70cba2](https://github.com/UiPath/apollo-ui/commit/e70cba29bfe8d7f985047f4e28b7f1d8ba2cf01a))
* **apollo-wind:** scrollable tabs, per-tab error badges, plain sections in MetadataForm ([d7a36ac](https://github.com/UiPath/apollo-ui/commit/d7a36ac8e24c595128a602cf115037ed144d5268))

## [@uipath/apollo-react-v5.2.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@5.1.1...@uipath/apollo-react@5.2.0) (2026-07-22)

### Features

* **apollo-react:** always exclude personal folders from the ModelPicker folder switcher ([dda5931](https://github.com/UiPath/apollo-ui/commit/dda5931b23c953bb435ff1b8c004b3f543815179))
* **apollo-react:** ModelPicker shadow-DOM host support + BYO/nav improvements ([be6b8fd](https://github.com/UiPath/apollo-ui/commit/be6b8fd7c89074aefe804da0f4de62cbe68ed0b2)), closes [UiPath/Arima#2659](https://github.com/UiPath/Arima/issues/2659)

## [@uipath/apollo-react-v5.1.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@5.1.0...@uipath/apollo-react@5.1.1) (2026-07-21)

### Bug Fixes

* **apollo-react:** square task status and play icon hover backgrounds ([7646ad4](https://github.com/UiPath/apollo-ui/commit/7646ad4eb74375b5c31d8f49a31476a7df89409f))

## [@uipath/apollo-react-v5.1.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@5.0.2...@uipath/apollo-react@5.1.0) (2026-07-21)

### Features

* **apollo-react:** add task breakpoints to case-management StageNode [MST-12196] ([2e315a1](https://github.com/UiPath/apollo-ui/commit/2e315a170654a0693e27f83199842c99abdac1c9))

## [@uipath/apollo-react-v5.0.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@5.0.1...@uipath/apollo-react@5.0.2) (2026-07-20)

### Bug Fixes

* **apollo-react:** clear node faces so routed edges exit perpendicular [MST-11337] ([d02f221](https://github.com/UiPath/apollo-ui/commit/d02f221fc0005b50998a914d1faceb50540876b8))

## [@uipath/apollo-react-v5.0.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@5.0.0...@uipath/apollo-react@5.0.1) (2026-07-20)

### Bug Fixes

* **apollo-react:** description rendering [MST-11496] ([0966da2](https://github.com/UiPath/apollo-ui/commit/0966da2945dc3d6248fdc2bd439bd8e5992e6547))

## [@uipath/apollo-react-v4.65.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.65.1...@uipath/apollo-react@4.65.2) (2026-07-17)

### Bug Fixes

* **apollo-react:** localize in-progress spinner aria-label [MST-12191] ([479aeb2](https://github.com/UiPath/apollo-ui/commit/479aeb2bc5e0a06ac4cdde8208abe7fdf728ace5))
* **apollo-react:** make in-progress execution spinner info-colored [MST-12191] ([d0feac1](https://github.com/UiPath/apollo-ui/commit/d0feac1b8474cff505de87a385c17ad3692a56fa))
* **apollo-react:** map InProgress to primary via getExecutionStatusColor [MST-12191] ([5afe047](https://github.com/UiPath/apollo-ui/commit/5afe047aacbb2442a7e44df3917fce2b9b293a90))
* **apollo-react:** use primary color and thicker in-progress spinner [MST-12191] ([0a9e5af](https://github.com/UiPath/apollo-ui/commit/0a9e5af3345a7c1fdbbc382b00db208933a75f7c))

## [@uipath/apollo-react-v4.65.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.65.0...@uipath/apollo-react@4.65.1) (2026-07-17)

### Bug Fixes

* **apollo-react:** add romania lang [MST-10307] ([dabc0d7](https://github.com/UiPath/apollo-ui/commit/dabc0d74e3c75387239b6539841fe5b1cd680a61))

## [@uipath/apollo-react-v4.64.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.63.0...@uipath/apollo-react@4.64.0) (2026-07-17)

### Features

* **apollo-react:** add opt-in sticky note media embedding ([e4ba39c](https://github.com/UiPath/apollo-ui/commit/e4ba39c63671f52dacb58fa59e96d52fb180eab5))

### Bug Fixes

* **apollo-react:** harden sticky note media embedding ([7efa010](https://github.com/UiPath/apollo-ui/commit/7efa010a2e9ab9661cdcf570ae9d8fac8d78a0d6))
* **apollo-react:** label embedded videos ([8d31ff4](https://github.com/UiPath/apollo-ui/commit/8d31ff4a701c0678d39170f9000ab529d12af749))
* **apollo-react:** localize embedded video labels ([1e86e47](https://github.com/UiPath/apollo-ui/commit/1e86e477555c35e25583e88367d93a9bfe587113))
* **apollo-react:** preserve markdown image behavior ([9c9b4ee](https://github.com/UiPath/apollo-ui/commit/9c9b4ee281b47ba1d16f0d56bcdc344536b35f7f))
* **apollo-react:** reject invalid marked media ([cd1d67f](https://github.com/UiPath/apollo-ui/commit/cd1d67f8ef4396101dbbba4112c46728f6fe9ac5))

## [@uipath/apollo-react-v4.63.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.62.1...@uipath/apollo-react@4.63.0) (2026-07-16)

### Features

* **apollo-react:** add mcp canvas icon ([97b6ca5](https://github.com/UiPath/apollo-ui/commit/97b6ca5bf81381e7a41b295ab44589ae1653f2d2))

## [@uipath/apollo-react-v4.62.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.62.0...@uipath/apollo-react@4.62.1) (2026-07-16)

### Bug Fixes

* **apollo-react:** make removePreviewFromReactFlow a no-op when no preview is present ([e780e41](https://github.com/UiPath/apollo-ui/commit/e780e410275955466c64b6b68f799bdf89b7925c))

## [@uipath/apollo-react-v4.62.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.61.1...@uipath/apollo-react@4.62.0) (2026-07-16)

### Features

* **apollo-react:** add sticky note editor extensions ([5c29dcd](https://github.com/UiPath/apollo-ui/commit/5c29dcdc9a17078939c4aa50551df74a7bfc723b))
* **apollo-react:** expose sticky note action trigger ([cc8a185](https://github.com/UiPath/apollo-ui/commit/cc8a185a827e5afe0d4ab764e6c716cdfd7c74e3))

### Bug Fixes

* **apollo-react:** address sticky note review feedback ([ea67608](https://github.com/UiPath/apollo-ui/commit/ea67608867cb29365114f768d3d71b585a03bfbb))
* **apollo-react:** harden sticky note editor extensions ([782020f](https://github.com/UiPath/apollo-ui/commit/782020f399ebf9acf8943ae75961de808bf658d3))
* **apollo-react:** preserve safe sticky note links ([34635ac](https://github.com/UiPath/apollo-ui/commit/34635acfc9f5421334e75af985d79d80c1f331c4))
* **apollo-react:** prevent formatting controls from submitting forms ([8907a07](https://github.com/UiPath/apollo-ui/commit/8907a07ae4ad4393aeaa8cd337b0c0443c12fd52))
* **apollo-react:** refresh formats when sticky editor resumes ([fc52bb1](https://github.com/UiPath/apollo-ui/commit/fc52bb11d675cf6e6317f8ccfa8ad99c167df3d3))
* **apollo-react:** validate sticky media metadata tuples ([83c4ebf](https://github.com/UiPath/apollo-ui/commit/83c4ebf440fa98cdca83ef0e2913c3f797f9d493))

## [@uipath/apollo-react-v4.61.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.61.0...@uipath/apollo-react@4.61.1) (2026-07-16)

### Bug Fixes

* **apollo-react:** compute node height from handle count to stop flicker [MST-11677] ([dfcc705](https://github.com/UiPath/apollo-ui/commit/dfcc7053003a9b6915cef1251b9529e88a0d861f))
* **apollo-react:** feed handles computed geometry for stable first-render placement [MST-11677] ([8899095](https://github.com/UiPath/apollo-ui/commit/8899095975848c94871a994044fbd2f8af35c011))
* **apollo-react:** guard zero measured dimensions in node focus viewport [MST-11677] ([059f965](https://github.com/UiPath/apollo-ui/commit/059f965b70ec1f14c6a1356f9a26882217e164c4))

## [@uipath/apollo-react-v4.61.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.60.0...@uipath/apollo-react@4.61.0) (2026-07-16)

### Features

* **apollo-react:** add ModelPicker Material component ([389ac24](https://github.com/UiPath/apollo-ui/commit/389ac24491831c37deb24a9887a4acdd8c7b9d65))
* **apollo-react:** Apollo badge pool for ModelPicker product badges ([9963f89](https://github.com/UiPath/apollo-ui/commit/9963f89e95430c9749acff1bf07ebee7fb61c5db))
* **apollo-react:** display names are Discovery-only in ModelPicker ([0c14a15](https://github.com/UiPath/apollo-ui/commit/0c14a157351a17e918a68f8e99030dab4d6969d6))
* **apollo-react:** ModelPicker display names from the Discovery DTO ([6457737](https://github.com/UiPath/apollo-ui/commit/64577378962081ee4b206a26aaae5645ae2d1ff3))
* **apollo-react:** org-admin gating + LLM-configurations navigation in ModelPicker ([3eb7953](https://github.com/UiPath/apollo-ui/commit/3eb7953a83454543b554225f11620296c6186f29))

### Bug Fixes

* **apollo-react:** address Copilot review findings on ModelPicker ([3389509](https://github.com/UiPath/apollo-ui/commit/33895098e3f7e99f789f99d01e2704f232fa44d0))
* **apollo-react:** make ModelPicker render without Node globals or a MUI theme ([675b40e](https://github.com/UiPath/apollo-ui/commit/675b40e4c98b509bc17040da71a0579d6facf86b))
* **apollo-react:** no Preview chip for models served through BYO connections ([5cf3c16](https://github.com/UiPath/apollo-ui/commit/5cf3c1622a211ad292ae576d9cdeddae9dd2d00f))
* **apollo-react:** product-neutral Recommended copy in ModelPicker ([cbb9528](https://github.com/UiPath/apollo-ui/commit/cbb9528e05f14213df7a35c357b1518ec88af269))
* **apollo-react:** resolve outstanding review findings in ModelPicker ([ebed392](https://github.com/UiPath/apollo-ui/commit/ebed3923129028ac5f1e14a388b17c0e98f9a91f))
* **apollo-react:** theme-independent text color for folder menu items ([5a71e24](https://github.com/UiPath/apollo-ui/commit/5a71e24f0ba5b7c864ee9c569bd1d5b080ac0464))

## [@uipath/apollo-react-v4.60.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.59.3...@uipath/apollo-react@4.60.0) (2026-07-15)

### Features

* **apollo-react:** add LayersArrowUpRightIcon for Read Entity node ([083add1](https://github.com/UiPath/apollo-ui/commit/083add1f3d1ae2e0ca11539f622da931d59ed006))

### Bug Fixes

* **apollo-react:** harden layers-arrow-up-right icon per review ([f0d0123](https://github.com/UiPath/apollo-ui/commit/f0d01230e019a8743b3639f2d16f37dc7af14148))

## [@uipath/apollo-react-v4.59.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.59.2...@uipath/apollo-react@4.59.3) (2026-07-14)

### Bug Fixes

* **apollo-react:** align stage task play button size and spacing with status icons ([48854ff](https://github.com/UiPath/apollo-ui/commit/48854ff225a2e954fde8bcf4b1d361f62171f4a0))
* **apollo-react:** label task play button and drop dead spinner sizing ([930770e](https://github.com/UiPath/apollo-ui/commit/930770ef655440aa58a32e12655dc1f392399c1e))
* **apollo-react:** optically centre stage task entry-condition icon ([fcd34ff](https://github.com/UiPath/apollo-ui/commit/fcd34ffb8f4516e433f374193d83bf83ee04a3f2))
* **apollo-react:** size stage task entry-condition icon by row count ([dd4f21a](https://github.com/UiPath/apollo-ui/commit/dd4f21a73a134d08127b9d67dc5b1ddfb0623278))

## [@uipath/apollo-react-v4.59.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.59.1...@uipath/apollo-react@4.59.2) (2026-07-14)

### Bug Fixes

* **apollo-react:** default add-node search placeholder to "Search nodes" [MST-11831] ([f26195f](https://github.com/UiPath/apollo-ui/commit/f26195f58a05a54f15491f4285412dae5d3f34f9))

## [@uipath/apollo-react-v4.59.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.59.0...@uipath/apollo-react@4.59.1) (2026-07-13)

### Bug Fixes

* **apollo-react:** added stories ([d9e344f](https://github.com/UiPath/apollo-ui/commit/d9e344f5d4425e0a61b5a9d98e2ea861b35361c1))
* **apollo-react:** move required asterisk closer to task name ([281ba6d](https://github.com/UiPath/apollo-ui/commit/281ba6d9de7ad3b10d067b6570b8bc3b24440fef))

## [@uipath/apollo-react-v4.59.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.58.0...@uipath/apollo-react@4.59.0) (2026-07-10)

### Features

* **apollo-react:** densify the add-node panel and enrich toolbox rows ([ce6f776](https://github.com/UiPath/apollo-ui/commit/ce6f776ba7b2e024b87a08f22df056c95491bdd8))

## [@uipath/apollo-react-v4.58.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.57.0...@uipath/apollo-react@4.58.0) (2026-07-08)

### Features

* **apollo-react:** add asterisk for required tasks ([111f830](https://github.com/UiPath/apollo-ui/commit/111f830d64c99a069a88e81620f5add39e663d44))

## [@uipath/apollo-react-v4.57.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.56.0...@uipath/apollo-react@4.57.0) (2026-07-04)

### Features

* **apollo-react:** register case-management canvas icon ([da4ee18](https://github.com/UiPath/apollo-ui/commit/da4ee187aabe50caf11a9f90a2db6afb3fc9569c))

## [@uipath/apollo-react-v4.56.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.55.1...@uipath/apollo-react@4.56.0) (2026-07-02)

### Features

* **apollo-react:** add Input/Output panel prototype with three concept variants ([b1cca20](https://github.com/UiPath/apollo-ui/commit/b1cca20d4152b671c7c3e302e2f8d231f6d77c20))
* **apollo-react:** refine I/O panel prototype with semantic tokens and Apollo Wind components ([d0473fb](https://github.com/UiPath/apollo-ui/commit/d0473fb30674ec2b6ad93cb01af547ffd82a5581)), closes [#2f8a3e](https://github.com/UiPath/apollo-ui/issues/2f8a3e) [#0e7490](https://github.com/UiPath/apollo-ui/issues/0e7490)
* **apollo-react:** refine Input/Output panel prototype UX ([bccdc9b](https://github.com/UiPath/apollo-ui/commit/bccdc9b03476cefdc77c6fa62cb9912d716dd2be))

## [@uipath/apollo-react-v4.55.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.55.0...@uipath/apollo-react@4.55.1) (2026-07-02)

### Bug Fixes

* **apollo-react:** render citation page number in ap-chat ([c323091](https://github.com/UiPath/apollo-ui/commit/c3230919419dac73943a1ad9e7ae8ae802fa0a50))

## [@uipath/apollo-react-v4.55.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.54.4...@uipath/apollo-react@4.55.0) (2026-07-02)

### Features

* **apollo-react:** add property panel alerts story ([2c367c2](https://github.com/UiPath/apollo-ui/commit/2c367c2a9500f4a4183bfc0eec4dd5a808226f57))

## [@uipath/apollo-react-v4.54.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.54.3...@uipath/apollo-react@4.54.4) (2026-07-02)

### Bug Fixes

* **apollo-react:** improve action needed badge affordance ([f1aab46](https://github.com/UiPath/apollo-ui/commit/f1aab46a2ac7177fc24d232e30ae23d0da716e18))

## [@uipath/apollo-react-v4.54.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.54.2...@uipath/apollo-react@4.54.3) (2026-06-30)

### Bug Fixes

* **apollo-react:** update badge label for retryCount ([31cf799](https://github.com/UiPath/apollo-ui/commit/31cf799d69a7444c76bd0ca0dc425b3c34ae54b8))

## [@uipath/apollo-react-v4.54.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.54.1...@uipath/apollo-react@4.54.2) (2026-06-29)

### Bug Fixes

* **apollo-react:** add breathing room around toolbox list focus ring ([a73d98e](https://github.com/UiPath/apollo-ui/commit/a73d98ed705ef9e36fdf5578e3c1b87e50988a3e))

## [@uipath/apollo-react-v4.54.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.54.0...@uipath/apollo-react@4.54.1) (2026-06-29)

### Bug Fixes

* **apollo-react:** show node label fallback tooltips [MST-10975] ([217a2be](https://github.com/UiPath/apollo-ui/commit/217a2befcfc5d42fb75a8edc2a3e9a84e08583c0))

## [@uipath/apollo-react-v4.54.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.53.1...@uipath/apollo-react@4.54.0) (2026-06-27)

### Features

* **apollo-react:** fix format ([d51ace3](https://github.com/UiPath/apollo-ui/commit/d51ace3b7b00e209835bcb0df6082a37db9d68fe))
* **apollo-react:** pass in display mode to ap-tool-call for chat ([5797d44](https://github.com/UiPath/apollo-ui/commit/5797d44a3d92effb1ea11f3fe30f3d50e765f855))

## [@uipath/apollo-react-v4.53.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.53.0...@uipath/apollo-react@4.53.1) (2026-06-26)

### Bug Fixes

* **apollo-react:** avoid canvas story import cycle ([10a1294](https://github.com/UiPath/apollo-ui/commit/10a1294ceaa92e5d2200302f8f6cba965cadf07d))

## [@uipath/apollo-react-v4.53.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.52.1...@uipath/apollo-react@4.53.0) (2026-06-25)

### Features

* **apollo-wind:** add tab overflow navigation ([d95db79](https://github.com/UiPath/apollo-ui/commit/d95db799e7749584e308df7a50202ef5287551c7))

## [@uipath/apollo-react-v4.52.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.52.0...@uipath/apollo-react@4.52.1) (2026-06-24)

### Bug Fixes

* **apollo-react:** align lexical to 0.42 and drop dep-consistency exemption ([636220c](https://github.com/UiPath/apollo-ui/commit/636220c82d0d036ae16d5188329ac3647a23b626))

## [@uipath/apollo-react-v4.52.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.51.0...@uipath/apollo-react@4.52.0) (2026-06-23)

### Features

* **apollo-react:** add Node Property Panel editor stories ([cbdef36](https://github.com/UiPath/apollo-ui/commit/cbdef36cae599feda105668612c3d792ea015ed5))
* **apollo-react:** add NodePropertyPanel editor stories with inline editing ([e63dba9](https://github.com/UiPath/apollo-ui/commit/e63dba90b99dcb5b2663a155ec127767e7b13d98))
* **apollo-react:** add Responsive story with compact panel dropdown tab navigation ([c383cf9](https://github.com/UiPath/apollo-ui/commit/c383cf9eb93824a0af43f16162017ce55fefdb44))
* **apollo-react:** update Editor Inline with Insert popover and mode toggle ([1ccf0ee](https://github.com/UiPath/apollo-ui/commit/1ccf0eef2105d91b18ae51f44f847cb90c8ef397))

### Bug Fixes

* **apollo-react:** address final PR review feedback ([63986df](https://github.com/UiPath/apollo-ui/commit/63986dfd2a1a0142df948d7c1439bc6ee39d5414))
* **apollo-react:** address PR review feedback on NodePropertyPanel ([1c7555e](https://github.com/UiPath/apollo-ui/commit/1c7555e538f689e9db160861d41527633d71b77b))
* **apollo-react:** address second round of PR [#793](https://github.com/UiPath/apollo-ui/issues/793) Copilot feedback ([72d67c1](https://github.com/UiPath/apollo-ui/commit/72d67c159a793bd3f9d1cb27acd08e426c6f4210))
* **apollo-react:** fix ExpressionField status dot token and docstring accuracy ([be0d97c](https://github.com/UiPath/apollo-ui/commit/be0d97cc755fe26915ce72a6e5214821984d515d))
* **apollo-react:** guard getMonacoThemeName against SSR/Node environment ([3858986](https://github.com/UiPath/apollo-ui/commit/3858986edc61a21f2c2d5e280996ea169cc1f25f))
* **apollo-react:** match compact tab text size and reduce responsive story gap ([1fdce1e](https://github.com/UiPath/apollo-ui/commit/1fdce1e5228a0c4a49333b020b6a01b903f36e29))
* **apollo-react:** remove unused onChange from ExpressionField; restore vite 8 in storybook ([f13fd49](https://github.com/UiPath/apollo-ui/commit/f13fd493e9f73f7d801f543248b5e297ea8c9046))
* **apollo-react:** restore NodePropertyPanel borders and fix surface/inset regressions ([6beb42c](https://github.com/UiPath/apollo-ui/commit/6beb42c88af3432d734601c744effd58088d966b))

## [@uipath/apollo-react-v4.51.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.50.0...@uipath/apollo-react@4.51.0) (2026-06-22)

### Features

* **apollo-react:** add hover visibility option for handle labels ([556c528](https://github.com/UiPath/apollo-ui/commit/556c528898b5e66c249dd27848e2747bf2dd63a2))

## [@uipath/apollo-react-v4.50.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.49.0...@uipath/apollo-react@4.50.0) (2026-06-18)

### Features

* **apollo-react:** add ProbeCard canvas component ([425f5ab](https://github.com/UiPath/apollo-ui/commit/425f5ab86dc340145c76f8c5f6f94a420157e408))
* **storybook:** break out Node Flyout Probe into standalone story section ([1d3d495](https://github.com/UiPath/apollo-ui/commit/1d3d495edfab5e84910c94520d0647dedf95ffdd))

### Bug Fixes

* **apollo-react:** only intercept wheel events when ProbeCard handlers are defined ([bc016fe](https://github.com/UiPath/apollo-ui/commit/bc016fea7200de3c8e8b8b452465aa15520860a4))

## [@uipath/apollo-react-v4.49.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.48.4...@uipath/apollo-react@4.49.0) (2026-06-18)

### Features

* **apollo-react:** add NodePropertyPanel canvas component ([80ddaa9](https://github.com/UiPath/apollo-ui/commit/80ddaa9b4c7fce63f7a2eaf4345f7ee36845cfdf))

## [@uipath/apollo-react-v4.48.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.48.3...@uipath/apollo-react@4.48.4) (2026-06-17)

### Performance Improvements

* **apollo-react:** de-duplicate fonts via re-export from apollo-core [MST-11264] ([71cb683](https://github.com/UiPath/apollo-ui/commit/71cb683fa2a3dbc09c27ced8ad70fffd6448f925))

## [@uipath/apollo-react-v4.48.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.48.2...@uipath/apollo-react@4.48.3) (2026-06-17)

### Bug Fixes

* **apollo-react:** correct NodePropertyTrigger popover alignment and gap ([8c7fddd](https://github.com/UiPath/apollo-ui/commit/8c7fdddd2e58975f2bbd62a89248c5059c833f7a))

## [@uipath/apollo-react-v4.48.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.48.0...@uipath/apollo-react@4.48.1) (2026-06-16)

### Bug Fixes

* **apollo-react:** improve canvas overlay performance ([cc285f5](https://github.com/UiPath/apollo-ui/commit/cc285f5cbd2a0e5204125c8d538d45e61b1601cf))
* **apollo-react:** reduce loop drag render churn [MST-11141] ([23eb5fb](https://github.com/UiPath/apollo-ui/commit/23eb5fba112a6bed240639f9437e1af09be2cf36))
* **apollo-react:** skip hidden portal toolbars ([41904f5](https://github.com/UiPath/apollo-ui/commit/41904f55acc970a1e93dc85c4dc1e599ef0db0a3))

## [@uipath/apollo-react-v4.48.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.47.1...@uipath/apollo-react@4.48.0) (2026-06-16)

### Features

* **storybook:** add system-wide introduction landing page and unify getting started docs ([a337586](https://github.com/UiPath/apollo-ui/commit/a337586ff2a77cc616da8b7d084e11298736c5fd))

### Bug Fixes

* **storybook:** address Copilot review comments on PR [#825](https://github.com/UiPath/apollo-ui/issues/825) ([28931f9](https://github.com/UiPath/apollo-ui/commit/28931f9419440e92cb2850686a6041e694998336))
* **storybook:** apply biome formatting to introduction and getting started stories ([c77c391](https://github.com/UiPath/apollo-ui/commit/c77c3916a7ce3f1814fe2fb27a55e6b3ddd823d7))
* **storybook:** handle clipboard write rejection in CodeBlock copy button ([7a7adf3](https://github.com/UiPath/apollo-ui/commit/7a7adf37a48ab6c1ea7907ced66cb0f99c330709))
* **storybook:** remove remaining em dashes from canvas getting started ([5849848](https://github.com/UiPath/apollo-ui/commit/5849848425825d9a7cf88a88d41ad5fc6877dba3))

## [@uipath/apollo-react-v4.47.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.47.0...@uipath/apollo-react@4.47.1) (2026-06-14)

### Bug Fixes

* **apollo-react:** clip loop node matte to remove corner gaps ([d6071d1](https://github.com/UiPath/apollo-ui/commit/d6071d12c38f91f1b5d874fd59e68e6b7dcf7e65))

## [@uipath/apollo-react-v4.47.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.46.0...@uipath/apollo-react@4.47.0) (2026-06-13)

### Features

* **apollo-react:** expose canvas handle positioning utility ([e17d10a](https://github.com/UiPath/apollo-ui/commit/e17d10a90739b8e9311d663d9b1498681d0d73d0))

## [@uipath/apollo-react-v4.46.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.45.1...@uipath/apollo-react@4.46.0) (2026-06-12)

### Features

* **apollo-react:** add unified CanvasEdge with waypoint editing and pluggable routing ([106d268](https://github.com/UiPath/apollo-ui/commit/106d268b54ed4396854559c7f62bf15fc82f4a94))

## [@uipath/apollo-react-v4.45.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.45.0...@uipath/apollo-react@4.45.1) (2026-06-12)

### Bug Fixes

* **apollo-react:** per-preset accessible names on inline preset actions ([b1ed0c8](https://github.com/UiPath/apollo-ui/commit/b1ed0c8251c4dcfcc589a695381614d64dc8a8be))
* **apollo-react:** restore inline preset rename/delete actions in NodePropertyTrigger ([36f1a4d](https://github.com/UiPath/apollo-ui/commit/36f1a4d670da848867713d63a6ce8318dd38d3d9)), closes [#781](https://github.com/UiPath/apollo-ui/issues/781)

## [@uipath/apollo-react-v4.45.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.44.1...@uipath/apollo-react@4.45.0) (2026-06-12)

### Features

* **apollo-react:** add CanvasPropertiesPanel control component ([2ae9275](https://github.com/UiPath/apollo-ui/commit/2ae9275945c95772bb40438357f8a61bd75ee9ef))
* **apollo-react:** add NodePropertyTrigger canvas control component ([133f066](https://github.com/UiPath/apollo-ui/commit/133f06650687b5c2ac7a9559225753ebaa2d31dd))
* **apollo-react:** localize NodePropertyTrigger prefab via useSafeLingui ([6438044](https://github.com/UiPath/apollo-ui/commit/6438044fb4055716747d1977e4283b08b4e38279))
* **apollo-react:** migrate NodePropertiesPanel to Tailwind CSS ([fdd2810](https://github.com/UiPath/apollo-ui/commit/fdd28103a29c687b0ab40cc0fbed9549993d0eb6))
* **apollo-react:** NodePropertyTrigger preset rename affordance ([73e8d90](https://github.com/UiPath/apollo-ui/commit/73e8d902c025f7aa057272af3e2bdcc85a19cadc))
* **storybook:** update Canvas panel IA and rename stories ([51e2c6d](https://github.com/UiPath/apollo-ui/commit/51e2c6dec37973e1809d440a1ce49f86d457a266))

### Bug Fixes

* **apollo-react:** address CalinaCristian review comments on ia-and-panel-nodes ([6ccc721](https://github.com/UiPath/apollo-ui/commit/6ccc721e5be5645e9318e75c1a39de3eee5a05c3))
* **apollo-react:** address Copilot review comments on ia-and-panel-nodes ([5c20073](https://github.com/UiPath/apollo-ui/commit/5c2007309747e97fd5b628ecc89a9a21abe788da))
* **apollo-react:** address Copilot review comments on ia-and-panel-nodes (round 2) ([6baf6c4](https://github.com/UiPath/apollo-ui/commit/6baf6c4f2f94d66d06cf048728a79b719a02d5e9))
* **apollo-react:** address Copilot review comments on ia-and-panel-nodes (round 3) ([e046026](https://github.com/UiPath/apollo-ui/commit/e046026a8933988be9f50258ff4e120d4b97d5b3))
* **apollo-react:** address NodePropertyTrigger review feedback ([5ed6ad2](https://github.com/UiPath/apollo-ui/commit/5ed6ad281755a49114df7c436b6ad4bf9bc91c66))
* **apollo-react:** address PR review comments on ia-and-panel-nodes ([18af431](https://github.com/UiPath/apollo-ui/commit/18af43111c760cc3751a8597442ce1d7f65b65d3))
* **apollo-react:** apply biome formatting to NodePropertyTrigger files ([af6833f](https://github.com/UiPath/apollo-ui/commit/af6833f56bd09c706897fcc79f5edcee3c70aee4))
* **apollo-react:** clamp uncontrolled NodePropertyTrigger selection to current options ([ce8eccb](https://github.com/UiPath/apollo-ui/commit/ce8eccb2c270daaf83b2923b16a79b3dfd4344b7))
* **apollo-react:** replace hard-coded red-500 with canvas error tokens in field components ([f8f7d7d](https://github.com/UiPath/apollo-ui/commit/f8f7d7deed364d36b444a9c9fd07e922802a8050))
* **apollo-react:** tidy NodePropertyTrigger review nits ([d22ec4b](https://github.com/UiPath/apollo-ui/commit/d22ec4ba743927f3f42b20d11f9eb60b3b2e2140))

## [@uipath/apollo-react-v4.44.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.44.0...@uipath/apollo-react@4.44.1) (2026-06-11)

### Bug Fixes

* **apollo-react:** eliminate unnecessary re-renders in StageNode canvas components ([bdd13d3](https://github.com/UiPath/apollo-ui/commit/bdd13d38410f4ce8da3589994957d7ea29d60a56))

## [@uipath/apollo-react-v4.44.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.43.1...@uipath/apollo-react@4.44.0) (2026-06-11)

### Features

* **apollo-react:** add onStatusClick to StageNode header status icon ([1025502](https://github.com/UiPath/apollo-ui/commit/10255026afaffae8ef18098b10278081f09f8471))

## [@uipath/apollo-react-v4.43.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.43.0...@uipath/apollo-react@4.43.1) (2026-06-11)

### Bug Fixes

* **apollo-react:** bump react-syntax-highlighter to ^16.1.1 (ESM fix) ([c2bb006](https://github.com/UiPath/apollo-ui/commit/c2bb00602ce82824e1931f5f6e7ebd5adc67050d))

## [@uipath/apollo-react-v4.43.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.42.0...@uipath/apollo-react@4.43.0) (2026-06-10)

### Features

* **apollo-react:** add future-theming support ([9030f70](https://github.com/UiPath/apollo-ui/commit/9030f705ebfc0ce7be9c9ff0dc33ef5700599918))
* **apollo-react:** add material stories ([69f0de0](https://github.com/UiPath/apollo-ui/commit/69f0de019023ca1bee5c5836aa640a177b8f5eb8))

### Bug Fixes

* **apollo-react:** chat stories ([0d8a960](https://github.com/UiPath/apollo-ui/commit/0d8a960e6ddfd953f48d2a86a062e0d7605ff912))
* **repo:** consistency on versions ([4f7851d](https://github.com/UiPath/apollo-ui/commit/4f7851d4927fa1afb423e0b694d1e4c07b06eb8f))

## [@uipath/apollo-react-v4.41.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.41.0...@uipath/apollo-react@4.41.1) (2026-06-10)

### Bug Fixes

* **apollo-react:** refine node toolbar offsets and add hover bridge [MST-10329] ([d8a85ef](https://github.com/UiPath/apollo-ui/commit/d8a85ef6e487ead41051b9b33243537b76fdbde8))

## [@uipath/apollo-react-v4.41.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.40.0...@uipath/apollo-react@4.41.0) (2026-06-09)

### Features

* **apollo-react:** add Optional and Ends case status badges to StageNode header ([7d9be97](https://github.com/UiPath/apollo-ui/commit/7d9be9731ac3f353d994d2c9517cb5e6812c59d2))

### Bug Fixes

* **apollo-react:** gate status-badge interactivity on onClick and restore exhaustive chip icon map ([3878473](https://github.com/UiPath/apollo-ui/commit/38784734b06f9b0eb5422e7e522abbc357e8a09b))
* **apollo-react:** make status badges interactive with hover and tokenize chip height ([2432b43](https://github.com/UiPath/apollo-ui/commit/2432b4368cabf82182c4eaf1699d756329910078))
* **apollo-react:** model status badges as header chips and grid-align stage card heights ([9acfc99](https://github.com/UiPath/apollo-ui/commit/9acfc99825b8734881c038bb27489e573eb0a26c))

## [@uipath/apollo-react-v4.40.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.39.5...@uipath/apollo-react@4.40.0) (2026-06-08)

### Features

* **apollo-react:** port rich text editor from apollo-design-system ([eb86e2d](https://github.com/UiPath/apollo-ui/commit/eb86e2da3c248b2b6debd5a9987f991073614bef))

### Bug Fixes

* **apollo-react:** address rich text editor review feedback ([53c8074](https://github.com/UiPath/apollo-ui/commit/53c80741950acdd48face652f9c3e72640757ea2))
* **apollo-react:** fix ReDoS in rich text editor table divider regex ([9904e9a](https://github.com/UiPath/apollo-ui/commit/9904e9aab2451a2c4dcdaa8c49f8703154db2f03))
* **apollo-react:** remove duplicate slash in rich text editor URL matcher ([53cf303](https://github.com/UiPath/apollo-ui/commit/53cf303d755ec211ec8342ccc13d2c8e2a93711a))
* **apollo-react:** tidy rich text editor a11y and lint nits from review ([fc8073f](https://github.com/UiPath/apollo-ui/commit/fc8073f4ed3b4911a2d71c94dfa7434ef8a5bfe6))

## [@uipath/apollo-react-v4.39.5](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.39.4...@uipath/apollo-react@4.39.5) (2026-06-08)

### Bug Fixes

* **apollo-react:** keep node toolbar usable on disabled nodes and fix dark-mode prompt preview ([0c3004f](https://github.com/UiPath/apollo-ui/commit/0c3004fa5b0a4b810dce977e8c476b20179a29fb))

## [@uipath/apollo-react-v4.39.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.39.2...@uipath/apollo-react@4.39.3) (2026-06-04)

### Bug Fixes

* **apollo-react:** fixed PR comments ([b4ad548](https://github.com/UiPath/apollo-ui/commit/b4ad5484adf68f6b60265f0566ea7e02683c6c17))
* **apollo-react:** fixed PR comments ([1269459](https://github.com/UiPath/apollo-ui/commit/1269459c1d62d419855ccea7c292a5e7ea356da1))
* **apollo-react:** part 1 adding time left tooltip to time elapsed (including timers) ([c6025e7](https://github.com/UiPath/apollo-ui/commit/c6025e721aa3546fae0dcbda20146b945270adab))

## [@uipath/apollo-react-v4.39.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.39.1...@uipath/apollo-react@4.39.2) (2026-06-04)

### Bug Fixes

* **apollo-react:** harden node props comparator against differing key sets ([6d5cced](https://github.com/UiPath/apollo-ui/commit/6d5ccedd89e08867d9f47287634986f554795c34))

### Performance Improvements

* **apollo-react:** stop child nodes re-rendering when a canvas container is dragged ([5fff761](https://github.com/UiPath/apollo-ui/commit/5fff761329cfa639eae687b477fd1bc032523fc4))

## [@uipath/apollo-react-v4.39.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.39.0...@uipath/apollo-react@4.39.1) (2026-06-04)

### Bug Fixes

* **apollo-react:** flush sticky note edit before resize [MST-10602] ([8ab68e6](https://github.com/UiPath/apollo-ui/commit/8ab68e6a3a9f28f62304e5b8ea177b252d3e6f4d))

## [@uipath/apollo-react-v4.39.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.38.0...@uipath/apollo-react@4.39.0) (2026-06-04)

### Features

* **apollo-react:** manifest opt-out for node elevation shadow ([808ca4d](https://github.com/UiPath/apollo-ui/commit/808ca4d4547ac3df62e5ceb8b70268605e9327e8))
* **apollo-react:** suppressDefaultToolbarActions for manifest-driven nodes ([95ff449](https://github.com/UiPath/apollo-ui/commit/95ff449be91ce496a6bf487a2680b25cfd6f8623))

### Bug Fixes

* **apollo-react:** use zap (lightning) instead of bolt (gear) for case trigger icon ([405e886](https://github.com/UiPath/apollo-ui/commit/405e886c05d468c73cc868f38f0195c9f668cdbb))

## [@uipath/apollo-react-v4.38.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.37.1...@uipath/apollo-react@4.38.0) (2026-06-03)

### Features

* **apollo-react:** add ActionNeeded execution state with Take Action pill ([58f15d7](https://github.com/UiPath/apollo-ui/commit/58f15d7a0418a08dc365d9523284812c66d9d44c))
* **apollo-react:** replace ActionNeeded bottom pill with hover-expand top-right badge ([c17d4e1](https://github.com/UiPath/apollo-ui/commit/c17d4e13593bdd5a668514c37430203be5caf714))
* **storybook:** add center-aligned Take Action pill PoC to Execution States preview canvas ([4444e52](https://github.com/UiPath/apollo-ui/commit/4444e52d3da6c191e8824a9043a2c6ca4c3877c9))
* **storybook:** add Take Action modal to Execution States page ([bd20f8a](https://github.com/UiPath/apollo-ui/commit/bd20f8a629c1c3b6a201537b2a4c584f0588b197))
* **storybook:** add Take Action prototype section to Execution States page ([080d0e5](https://github.com/UiPath/apollo-ui/commit/080d0e5dade26da9cec56cfef100d62eb7342b8e))
* **storybook:** redesign BaseNode Execution States page with doc layout ([f1d6d0c](https://github.com/UiPath/apollo-ui/commit/f1d6d0ca580b7d0268f6eae013b3cba5b77cbf6b))

## [@uipath/apollo-react-v4.37.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.37.0...@uipath/apollo-react@4.37.1) (2026-06-03)

### Bug Fixes

* **apollo-react:** add resize lifecycle callbacks [MST-10602] ([555d137](https://github.com/UiPath/apollo-ui/commit/555d137d9fb2b8b27a319a4051501464431ba6ea))
* **apollo-react:** guard resize end microtasks [MST-10602] ([fc8d746](https://github.com/UiPath/apollo-ui/commit/fc8d74699c95a706ea7680f429a38358ed7ca1ed))
* **apollo-react:** settle sticky note edits before resize [MST-10602] ([d16c152](https://github.com/UiPath/apollo-ui/commit/d16c152b87ed4c77d900b223dd8c1797745e0c7d))

## [@uipath/apollo-react-v4.37.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.36.2...@uipath/apollo-react@4.37.0) (2026-06-02)

### Features

* **apollo-react:** add FunctionProject canvas icon ([31e7096](https://github.com/UiPath/apollo-ui/commit/31e7096e9656c4a5ff76512745b1f0f5e4de1fe8))

## [@uipath/apollo-react-v4.36.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.36.1...@uipath/apollo-react@4.36.2) (2026-06-01)

### Bug Fixes

* **apollo-react:** align stage task group labels with properties panel ([d918280](https://github.com/UiPath/apollo-ui/commit/d9182803a71c3de7359441a1a998f09204b55623))

## [@uipath/apollo-react-v4.36.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.36.0...@uipath/apollo-react@4.36.1) (2026-06-01)

### Bug Fixes

* **apollo-react:** clean up loop node stories ([5400b31](https://github.com/UiPath/apollo-ui/commit/5400b3157b26c64110cbaf1340f6fbc4e3e03754))
* **apollo-react:** make canvas icons honor currentColor ([4f0da84](https://github.com/UiPath/apollo-ui/commit/4f0da84244a41954706d0ae77256d7b9a325e94b))

## [@uipath/apollo-react-v4.36.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.35.0...@uipath/apollo-react@4.36.0) (2026-05-29)

### Features

* **apollo-react:** expose caseFlowManifest + handle hover handlers ([b73d03f](https://github.com/UiPath/apollo-ui/commit/b73d03f0142c4b6c705125a4e78a9f975cbcad90)), closes [#720](https://github.com/UiPath/apollo-ui/issues/720)

## [@uipath/apollo-react-v4.35.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.34.0...@uipath/apollo-react@4.35.0) (2026-05-29)

### Features

* **apollo-react:** add IterationNavigatorPill component and Execution Count story ([c908b68](https://github.com/UiPath/apollo-ui/commit/c908b68f493d064058a6ab7a0b4df82c7aa89a97))

## [@uipath/apollo-react-v4.34.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.33.0...@uipath/apollo-react@4.34.0) (2026-05-28)

### Features

* **storybook:** redesign BaseNode Shapes page with doc layout and IA improvements ([e269af0](https://github.com/UiPath/apollo-ui/commit/e269af05ca8099d21298254d249c5ab6bbb862ad))

## [@uipath/apollo-react-v4.33.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.32.2...@uipath/apollo-react@4.33.0) (2026-05-27)

### Features

* **apollo-react:** add CanvasModeToolbar and CanvasZoomControls components ([70a2801](https://github.com/UiPath/apollo-ui/commit/70a2801c7cbf4fca209f3548809d3cac519117e2))

## [@uipath/apollo-react-v4.32.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.32.1...@uipath/apollo-react@4.32.2) (2026-05-27)

### Bug Fixes

* **apollo-react:** addNodePanel scrolling [MST-9993] ([43523b8](https://github.com/UiPath/apollo-ui/commit/43523b8adffd51812d0a1a8b8751b1bb3bc1e491))

## [@uipath/apollo-react-v4.32.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.32.0...@uipath/apollo-react@4.32.1) (2026-05-27)

### Bug Fixes

* **apollo-react:** add loop node i18n [MST-10256] ([23598e3](https://github.com/UiPath/apollo-ui/commit/23598e3332c0f5cfa1c430458e32ae24d982225f))
* **apollo-react:** address review comments ([aefd6b7](https://github.com/UiPath/apollo-ui/commit/aefd6b7dd40ccbe2ce1429659c3aec1c482f0f44))
* **apollo-react:** format safe lingui fallback values [MST-10256] ([c60ee2a](https://github.com/UiPath/apollo-ui/commit/c60ee2ae7d3955174867503a8a44ab84df8b8e2b))

## [@uipath/apollo-react-v4.32.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.31.1...@uipath/apollo-react@4.32.0) (2026-05-27)

### Features

* **apollo-react:** add stage and task status tooltip [MST-10211] ([9b89d8b](https://github.com/UiPath/apollo-ui/commit/9b89d8bb7ab5e78a3586d07a44c58e49963a9416))

## [@uipath/apollo-react-v4.31.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.31.0...@uipath/apollo-react@4.31.1) (2026-05-27)

### Bug Fixes

* **apollo-react:** optimize loop resize handles [MST-10254] ([a88d9fd](https://github.com/UiPath/apollo-ui/commit/a88d9fd25c9daa730d062f299f2c1ad4e57164d1))

## [@uipath/apollo-react-v4.31.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.30.0...@uipath/apollo-react@4.31.0) (2026-05-26)

### Features

* **apollo-react:** reorganise Canvas Storybook IA to mirror Wind structure ([99437fd](https://github.com/UiPath/apollo-ui/commit/99437fdf3cb6b5d3f5b6306f9e751f900d19bc55))

## [@uipath/apollo-react-v4.30.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.29.1...@uipath/apollo-react@4.30.0) (2026-05-26)

### Features

* **apollo-react:** add getTaskContextMenuItems in stageProps [MST-7548] ([76bce5b](https://github.com/UiPath/apollo-ui/commit/76bce5b05a71733d1537cc69efd828209929127a))

## [@uipath/apollo-react-v4.29.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.29.0...@uipath/apollo-react@4.29.1) (2026-05-26)

### Bug Fixes

* **apollo-react:** center 'No tasks' text on read-only stage ([f46cca9](https://github.com/UiPath/apollo-ui/commit/f46cca9801cb94f4ad8e9fc27f0b354a9f7bd0e8))

## [@uipath/apollo-react-v4.29.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.28.0...@uipath/apollo-react@4.29.0) (2026-05-22)

### Features

* **apollo-react:** snap loop to grid ([5a0b179](https://github.com/UiPath/apollo-ui/commit/5a0b1795f4aca08abec666fcd8d2ff1604853914))

### Bug Fixes

* **apollo-react:** add-node placement parity for containers ([eba3932](https://github.com/UiPath/apollo-ui/commit/eba39325ac388c9ba046308d99c3355f8967e0f2))
* **apollo-react:** address PR feedback on container fit ([ba42dd3](https://github.com/UiPath/apollo-ui/commit/ba42dd3935023f8e5dfa95d26ce8e04f0a5d0bba))
* **apollo-react:** prevent preview shifting container ([dcef1ec](https://github.com/UiPath/apollo-ui/commit/dcef1ec0a61540c2370403aa605d90d4c0406a72))

## [@uipath/apollo-react-v4.28.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.27.0...@uipath/apollo-react@4.28.0) (2026-05-21)

### Features

* **apollo-react:** add Sequential header to StageNode tasks section ([503c4ac](https://github.com/UiPath/apollo-ui/commit/503c4ac2d111eb4bdb93b563816fc7a5dbaf379c))

## [@uipath/apollo-react-v4.27.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.26.2...@uipath/apollo-react@4.27.0) (2026-05-21)

### Features

* **apollo-react:** add case-management trigger node manifest ([3e11cb0](https://github.com/UiPath/apollo-ui/commit/3e11cb0993fe841365bcfb2d93754917d19e660d))
* **apollo-react:** add manifest-driven CaseTrigger story ([4109cb8](https://github.com/UiPath/apollo-ui/commit/4109cb8f68e4ba1d3e77d4c5ed8b92b58e078565))

## [@uipath/apollo-react-v4.26.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.26.1...@uipath/apollo-react@4.26.2) (2026-05-20)

### Bug Fixes

* **apollo-react:** remove case chips add stage complete MST-10116 ([3660f32](https://github.com/UiPath/apollo-ui/commit/3660f321774288965ce88bca6e36a5d4169a2ede))

## [@uipath/apollo-react-v4.26.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.26.0...@uipath/apollo-react@4.26.1) (2026-05-20)

### Bug Fixes

* **apollo-react:** use safeLingui to get fallBack english strings ([2d25460](https://github.com/UiPath/apollo-ui/commit/2d25460686125c7de5678545f7b2fd8d61fe5a0c))

## [@uipath/apollo-react-v4.26.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.25.1...@uipath/apollo-react@4.26.0) (2026-05-19)

### Features

* **apollo-react:** trigger release ([4d402bb](https://github.com/UiPath/apollo-ui/commit/4d402bb89e522a6e64712f916f6b920c5c346557))

## [@uipath/apollo-react-v4.25.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.25.0...@uipath/apollo-react@4.25.1) (2026-05-19)

### Bug Fixes

* **apollo-react:** add aria-label to stage title input ([044553d](https://github.com/UiPath/apollo-ui/commit/044553d214ee9f689b878ccc039b8d6300de86c0))
* **apollo-react:** aria label with var ([e3d5f3a](https://github.com/UiPath/apollo-ui/commit/e3d5f3afb9f40ee8ff6a7632061e19b97b65c9b9))
* **apollo-react:** remove autocomplete and add unique stage name ([b82245a](https://github.com/UiPath/apollo-ui/commit/b82245a204575f5807eff4d37e11bee5fbe2cf36))

## [@uipath/apollo-react-v4.25.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.24.4...@uipath/apollo-react@4.25.0) (2026-05-19)

### Features

* **apollo-react:** add localization to stage nodes strings [MST-9646] ([b1daa79](https://github.com/UiPath/apollo-ui/commit/b1daa79956cda4a5215016ac5b00bc7c4a46b964))
* **apollo-react:** add shared ApLocaleProvider for host-driven locale ([6165dbd](https://github.com/UiPath/apollo-ui/commit/6165dbdc1f486f0c3db64bd7b9e9c79dc0619c3b))
* **apollo-react:** auto-detect host locale in canvas via document.documentElement.lang ([a678a58](https://github.com/UiPath/apollo-ui/commit/a678a58eb5ce745d606bda9fd6431b822d21201a))
* **apollo-react:** display sla status and remaining time in stage node ([bfa8d9b](https://github.com/UiPath/apollo-ui/commit/bfa8d9b9503ac1ce2e130eb120a168e57c885654))

### Bug Fixes

* **apollo-react:** add .lang as locale fallback ([17b4776](https://github.com/UiPath/apollo-ui/commit/17b47764c2f9ed5461f99cef49c851423898ded3))
* **apollo-react:** add loop node iteration navigator ([72dc804](https://github.com/UiPath/apollo-ui/commit/72dc804ff0e2e0f770a50eae91be4d45b73c8b36))
* **apollo-react:** fix loop header adornment spacing [MST-9651] ([cde287a](https://github.com/UiPath/apollo-ui/commit/cde287a98cd2e31312bafd4b1a1cc28f78a2881d))
* **apollo-react:** format props ([581dc46](https://github.com/UiPath/apollo-ui/commit/581dc46cb21540e1d1de14aee6f5ce2c30e653e6))
* **apollo-react:** height flickering [MST-9131] ([ee7a135](https://github.com/UiPath/apollo-ui/commit/ee7a135fc43c495a340be27c0a93b592f461e7de))
* **apollo-react:** hide loop execution adornment ([3860187](https://github.com/UiPath/apollo-ui/commit/38601871e30e7e9c1350d5104a8423c50a6c6d92))
* **apollo-react:** preserve status borders on hover ([e06d2c2](https://github.com/UiPath/apollo-ui/commit/e06d2c2abfd6f148fd673ef2c2743f5a91efedc4))
* **apollo-react:** render placeholder stage tasks with dotted border ([b01f6f4](https://github.com/UiPath/apollo-ui/commit/b01f6f4a40d9f7f1fb4af71702d4581ac3c27ac1))
* **apollo-react:** render user-cancelled execution icon [MST-9651] ([b31a737](https://github.com/UiPath/apollo-ui/commit/b31a737b2e51d3948bd7674a4a9b9910b41a93c6))
* **apollo-react:** shrink NodeToolbar to fit a single action [MST-9559] ([911d746](https://github.com/UiPath/apollo-ui/commit/911d74680a2999222e74844c79195a6bb7908fb2))
* **apollo-react:** stage title focus [MST-9622] ([b1b00a8](https://github.com/UiPath/apollo-ui/commit/b1b00a87510818863d56af70706817c0e908dcd0))
* **apollo-react:** stage title render [MST-9623] [MST-9699] ([72c0573](https://github.com/UiPath/apollo-ui/commit/72c0573e0e395430fa5b13222c483fdf5e53091c))
* **apollo-react:** sticky note loop layering [MST-9649] ([be31dd7](https://github.com/UiPath/apollo-ui/commit/be31dd78dd9ca27f23a86de83797fac2c689415b))
* **apollo-react:** stickyNote style selector [MST-9292] ([b4bf265](https://github.com/UiPath/apollo-ui/commit/b4bf265de90420838e7d3f418cbb6e13b4857569))
* **apollo-react:** update item alignment of sla and chips ([76b042f](https://github.com/UiPath/apollo-ui/commit/76b042ff5d8876ba99657fd6ce5000142b6cdcb1))
* **apollo-react:** update sla icon types ([b37cc74](https://github.com/UiPath/apollo-ui/commit/b37cc741a05813987e4a0d1ae58b214ea70d60ca))
* **apollo-react:** update sla text color ([fd90bf8](https://github.com/UiPath/apollo-ui/commit/fd90bf8cebc7efa8798b4860fd06f14e72a38489))

### Reverts

* Revert "chore(apollo-react): drop execution status from placeholder example" ([f0c429e](https://github.com/UiPath/apollo-ui/commit/f0c429e2e7fc705e97b29a38494d70a6f138fe5c))

## [@uipath/apollo-react-v4.24.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.24.3...@uipath/apollo-react@4.24.4) (2026-05-11)

### Bug Fixes

* **apollo-react:** trigger release ([2af059c](https://github.com/UiPath/apollo-ui/commit/2af059cacd6a8a8b4dc03db4fcd16e969957ad99))

## [@uipath/apollo-react-v4.24.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.24.1...@uipath/apollo-react@4.24.2) (2026-05-10)

### Bug Fixes

* **repo:** security vulnerabilities ([100aaa5](https://github.com/UiPath/apollo-ui/commit/100aaa5ade673e3003e5b9800f3e72ef962e4bc1))

## [@uipath/apollo-react-v4.24.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.24.0...@uipath/apollo-react@4.24.1) (2026-05-08)

### Bug Fixes

* **apollo-react:** remove readonly for seq task + add condition icon ([b9234d2](https://github.com/UiPath/apollo-ui/commit/b9234d2e1c1780c3132db2829f1062c9686a0bfd))

## [@uipath/apollo-react-v4.24.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.23.3...@uipath/apollo-react@4.24.0) (2026-05-08)

### Features

* **storybook:** add Canvas all-components gallery page (Phase 2) ([37490bb](https://github.com/UiPath/apollo-ui/commit/37490bb6529d289a5d85d097c01e2e8201bdad79))

## [@uipath/apollo-react-v4.23.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.23.2...@uipath/apollo-react@4.23.3) (2026-05-08)

### Bug Fixes

* **apollo-react:** add story demo ([46029b8](https://github.com/UiPath/apollo-ui/commit/46029b8add3c56551716d67dd2830169cd1d8efe))
* **apollo-react:** support nested loop outer handle insertion ([43298c1](https://github.com/UiPath/apollo-ui/commit/43298c1ebf95bc3fdf2ba4e8b33e811f3c873948))

## [@uipath/apollo-react-v4.23.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.23.1...@uipath/apollo-react@4.23.2) (2026-05-07)

### Bug Fixes

* **apollo-react:** address review comments ([a033551](https://github.com/UiPath/apollo-ui/commit/a03355121ad75bd88995f0ab3273f5fcae096e0b))
* **apollo-react:** constrain loop resize to body bounds ([970bfad](https://github.com/UiPath/apollo-ui/commit/970bfad1caed0c57052e5b6d6913c44f14db3cd7))

## [@uipath/apollo-react-v4.23.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.23.0...@uipath/apollo-react@4.23.1) (2026-05-07)

### Bug Fixes

* **apollo-react:** exclude sticky notes from hover z-index override ([d0b655c](https://github.com/UiPath/apollo-ui/commit/d0b655c693345668a2131636bec2aaf6c52c6520))

## [@uipath/apollo-react-v4.23.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.22.3...@uipath/apollo-react@4.23.0) (2026-05-07)

### Features

* **apollo-react:** export InitialsBadge from canvas barrel ([fe430ea](https://github.com/UiPath/apollo-ui/commit/fe430ea6375d4be5c144c25cb0d449320a8fcde7))
* **apollo-react:** make manifest display.icon and category.icon optional ([8dacaa0](https://github.com/UiPath/apollo-ui/commit/8dacaa0e27d424fb5db44486b341ff412328598c))
* **apollo-react:** render initials fallback when ListItem has no icon ([7f80ae2](https://github.com/UiPath/apollo-ui/commit/7f80ae2891ed1f21742b5586047ad82d27045cd8))
* **apollo-react:** use the initials fallback for canvas nodes too ([2f91c81](https://github.com/UiPath/apollo-ui/commit/2f91c813554f200a417ed8006e55ae37af77b4d9))

### Bug Fixes

* **apollo-react:** point Default story's no-icon demo at a real iconless manifest ([e340d29](https://github.com/UiPath/apollo-ui/commit/e340d292e40207eb093982038ee3e16907aafc15))

## [@uipath/apollo-react-v4.22.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.22.2...@uipath/apollo-react@4.22.3) (2026-05-06)

### Bug Fixes

* **apollo-react:** scope loop inner handle drops ([f505906](https://github.com/UiPath/apollo-ui/commit/f5059064efa6c0abbc3671e2bac1cbd5d7033652))

## [@uipath/apollo-react-v4.22.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.22.1...@uipath/apollo-react@4.22.2) (2026-05-06)

### Bug Fixes

* **apollo-react:** pass through readonly ([d26805f](https://github.com/UiPath/apollo-ui/commit/d26805fac3ac02861535b87c14f8185a7bff0180))
* **apollo-react:** realign stage node with 16px grid ([0b09a4e](https://github.com/UiPath/apollo-ui/commit/0b09a4e7b89898218282bb1f3ea7dc4664363c0a))

## [@uipath/apollo-react-v4.22.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.22.0...@uipath/apollo-react@4.22.1) (2026-05-05)

### Bug Fixes

* **apollo-react:** cursor type of sticky note in readOnly [MST-9331] ([6e8d218](https://github.com/UiPath/apollo-ui/commit/6e8d218310aa52185e929f868cd9d2ceb7c7f8b5))
* **apollo-react:** cursor type of sticky note in readOnly [MST-9331]# ([3b30f99](https://github.com/UiPath/apollo-ui/commit/3b30f997aecb9cc0a9f7a6d10e4708aa38c5d16f))

## [@uipath/apollo-react-v4.22.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.21.0...@uipath/apollo-react@4.22.0) (2026-05-04)

### Features

* **apollo-react:** add canvasLabel for canvas display, distinct from palette label ([1feaeb0](https://github.com/UiPath/apollo-ui/commit/1feaeb0ffc00b7858aa386541dfdc2729a2ffaa7))

## [@uipath/apollo-react-v4.21.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.20.0...@uipath/apollo-react@4.21.0) (2026-05-04)

### Features

* **apollo-react:** add renderEmptyState prop to ListView/Toolbox/AddNodePanel ([9370eeb](https://github.com/UiPath/apollo-ui/commit/9370eeb279efb13fa4238d53de74a7bb87a760a9))

## [@uipath/apollo-react-v4.20.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.19.0...@uipath/apollo-react@4.20.0) (2026-05-04)

### Features

* **apollo-react:** add readOnly state to stickyNote [MST-9331] ([0e9f96f](https://github.com/UiPath/apollo-ui/commit/0e9f96fa0f321440c4dcf435586fd7b747b93847))

## [@uipath/apollo-react-v4.19.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.18.3...@uipath/apollo-react@4.19.0) (2026-05-01)

### Features

* **apollo-react:** add Toolbox quickActions slot ([59f0ffb](https://github.com/UiPath/apollo-ui/commit/59f0ffbde2364dcf637138f090f9faacebe8366e))

## [@uipath/apollo-react-v4.18.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.18.2...@uipath/apollo-react@4.18.3) (2026-05-01)

### Bug Fixes

* **apollo-react:** address loop resource review gaps ([57bc2da](https://github.com/UiPath/apollo-ui/commit/57bc2da85c73e6d02aa7b601c2900c8ead9bc0b7))
* **apollo-react:** fix loop resource attachment fitting ([31db8f9](https://github.com/UiPath/apollo-ui/commit/31db8f965e3bedfce53b58f5fbd77ed575bcb3be))

## [@uipath/apollo-react-v4.18.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.18.1...@uipath/apollo-react@4.18.2) (2026-05-01)

### Bug Fixes

* **apollo-react:** loop back node positioning ([82ba6db](https://github.com/UiPath/apollo-ui/commit/82ba6db974e63fe7ffa08f69c7fd432b7720edd1))

## [@uipath/apollo-react-v4.18.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.18.0...@uipath/apollo-react@4.18.1) (2026-04-30)

### Bug Fixes

* **apollo-react:** center node created from output of container node ([b07e715](https://github.com/UiPath/apollo-ui/commit/b07e715fbfb6b4763e1957f236d05f00f210cf31))
* **apollo-react:** center nodes created in container ([af0e770](https://github.com/UiPath/apollo-ui/commit/af0e77000985da40727e855ed1b6f3dd6d8eb8d3))
* **apollo-react:** dedupe code, add y push as well for nodes bellow ([4d6669c](https://github.com/UiPath/apollo-ui/commit/4d6669cee7a6567dbd9c7c10c134434a794f4470))
* **apollo-react:** properly shift nodes when inserting in between ([c41aa71](https://github.com/UiPath/apollo-ui/commit/c41aa71893100e056c7462efc17430ea3e7d7844))

## [@uipath/apollo-react-v4.18.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.17.0...@uipath/apollo-react@4.18.0) (2026-04-30)

### Features

* **apollo-react:** support auto expansion of loop container [MST-9193] ([80e05c0](https://github.com/UiPath/apollo-ui/commit/80e05c04b8814aa7f5d1eba36b30902617d98e2a))

### Bug Fixes

* **apollo-react:** address comments ([f343eb3](https://github.com/UiPath/apollo-ui/commit/f343eb3a400d8ee5eba2e763756029276e462bd2))

## [@uipath/apollo-react-v4.17.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.16.1...@uipath/apollo-react@4.17.0) (2026-04-30)

### Features

* **apollo-react:** add ListItem.childrenLoading skeleton API [MST-9224] ([fd1b993](https://github.com/UiPath/apollo-ui/commit/fd1b99369b789f10e1ab4a34fd63c0d9512dd7f3))

### Bug Fixes

* **apollo-react:** address PR review — keyboard nav, a11y, internal marker [MST-9224] ([015e2f7](https://github.com/UiPath/apollo-ui/commit/015e2f71b6291d3e8d6866b73cdf780149fe7067))

## [@uipath/apollo-react-v4.16.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.16.0...@uipath/apollo-react@4.16.1) (2026-04-29)

### Bug Fixes

* **apollo-react:** do not render tooltip with empty content [MST-9144] ([6c31954](https://github.com/UiPath/apollo-ui/commit/6c31954b9780c73e36520abd3c6d616e8be42c3f))

## [@uipath/apollo-react-v4.16.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.15.1...@uipath/apollo-react@4.16.0) (2026-04-29)

### Features

* **apollo-react:** add loop node [MST-8596] ([7624d02](https://github.com/UiPath/apollo-ui/commit/7624d02bdbd8153360f5060898b8167a993ff74b))

### Bug Fixes

* **apollo-react:** address review comments ([7db2ef9](https://github.com/UiPath/apollo-ui/commit/7db2ef905b0ee4eb929aed9ee50ad503144ef202))
* **apollo-react:** update styling to match prototype ([89552d7](https://github.com/UiPath/apollo-ui/commit/89552d76b7cf22d402eb63139f74a0aa31dfe5ca))

## [@uipath/apollo-react-v4.15.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.15.0...@uipath/apollo-react@4.15.1) (2026-04-28)

### Bug Fixes

* **apollo-react:** disable add task button while task is loading [MST-8019][MST-8171] ([1474c13](https://github.com/UiPath/apollo-ui/commit/1474c13e28f200ea068b73fe27efce8dc642dce8))

## [@uipath/apollo-react-v4.15.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.14.1...@uipath/apollo-react@4.15.0) (2026-04-27)

### Features

* **apollo-react:** parameterize sequence edge [AG-1080] ([b5a7e97](https://github.com/UiPath/apollo-ui/commit/b5a7e972375aac1819cf7b115c359544658f7efc))

## [@uipath/apollo-react-v4.14.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.14.0...@uipath/apollo-react@4.14.1) (2026-04-24)

### Bug Fixes

* **apollo-react:** change case NotExecuted to be hourglass ([70c2004](https://github.com/UiPath/apollo-ui/commit/70c2004141b8dced75c1ae945cf4e4e9fbf7f12e))

## [@uipath/apollo-react-v4.14.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.13.1...@uipath/apollo-react@4.14.0) (2026-04-24)

### Features

* **apollo-react:** add STT dictate and voice interaction buttons [JAR-9545] ([50ebb16](https://github.com/UiPath/apollo-ui/commit/50ebb1648384888a373bfcd5987c3cf78b77c972)), closes [UiPath/apollo-design-system#5094](https://github.com/UiPath/apollo-design-system/issues/5094)

### Bug Fixes

* **apollo-react:** address Copilot review feedback on STT/voice buttons ([c0137d6](https://github.com/UiPath/apollo-ui/commit/c0137d64c09b226b5bb3d041211369437e2fcb51))

## [@uipath/apollo-react-v4.13.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.13.0...@uipath/apollo-react@4.13.1) (2026-04-23)

### Bug Fixes

* **apollo-react:** handle and toolbar consistency [MST-8974] ([cd9a34a](https://github.com/UiPath/apollo-ui/commit/cd9a34a0674b3e1fd208f8fb36043860ddb4c445))

## [@uipath/apollo-react-v4.13.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.12.2...@uipath/apollo-react@4.13.0) (2026-04-23)

### Features

* **apollo-react:** stacked node visual treatment [MST-8373] ([792ebc1](https://github.com/UiPath/apollo-ui/commit/792ebc1f480eebfdb885e1b876bb305bb0bdabad))

## [@uipath/apollo-react-v4.12.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.12.1...@uipath/apollo-react@4.12.2) (2026-04-22)

### Bug Fixes

* **apollo-react:** stage node task menu options not respecting index properly ([703993c](https://github.com/UiPath/apollo-ui/commit/703993ccce0d4d744af6f8e13fa67258d5deb9a8))
* **apollo-react:** test fix ([b7c3bb7](https://github.com/UiPath/apollo-ui/commit/b7c3bb70a1ffa588d3ab60c843b101d257f87be3))

## [@uipath/apollo-react-v4.12.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.12.0...@uipath/apollo-react@4.12.1) (2026-04-21)

### Bug Fixes

* **apollo-react:** implement scroll position preservation across navigation branches ([b95c15b](https://github.com/UiPath/apollo-ui/commit/b95c15b508c9d0ed6d4b2e9b82a9b96f57e7eaa9))

## [@uipath/apollo-react-v4.12.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.11.0...@uipath/apollo-react@4.12.0) (2026-04-21)

### Features

* **apollo-react:** add new event-driven section for tasks in a case stage node ([490ac46](https://github.com/UiPath/apollo-ui/commit/490ac460895d92206887152c13dc8240b4edc575))

## [@uipath/apollo-react-v4.11.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.10.0...@uipath/apollo-react@4.11.0) (2026-04-21)

### Features

* **apollo-react:** adapt add button to design ([c6f0a09](https://github.com/UiPath/apollo-ui/commit/c6f0a09fa29a339bef63635d1e4fa86db1ab75d8))
* **apollo-react:** address feedback ([965c777](https://github.com/UiPath/apollo-ui/commit/965c777b740f4c9909959c2e0231c9039670d4e4))
* **apollo-react:** apply proper hover/selected + node toolbar ([8278060](https://github.com/UiPath/apollo-ui/commit/8278060aaee5010978ba172e5c626594e3d6d215))

### Bug Fixes

* **storybook:** colors for icons on dark themes ([dd64889](https://github.com/UiPath/apollo-ui/commit/dd64889f4fdb30789a96367cd15f6e0d52382343))

## [@uipath/apollo-react-v4.10.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.9.0...@uipath/apollo-react@4.10.0) (2026-04-21)

### Features

* **apollo-react:** add ContextIcon for context canvas node ([81ff56d](https://github.com/UiPath/apollo-ui/commit/81ff56dbd636f1ef9e3e2efd4381586dd805dabe))

## [@uipath/apollo-react-v4.9.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.8.1...@uipath/apollo-react@4.9.0) (2026-04-21)

### Features

* **apollo-react:** add canvas background for future ([f337b24](https://github.com/UiPath/apollo-ui/commit/f337b2434377f6bc9aff77c74242c4853af093d8))
* **apollo-react:** add node redesign ([b205e11](https://github.com/UiPath/apollo-ui/commit/b205e11bd3d5236758dfbc044123c90a7b4f200e))

## [@uipath/apollo-react-v4.8.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.8.0...@uipath/apollo-react@4.8.1) (2026-04-21)

### Bug Fixes

* **apollo-react:** make category colors optional ([fb15740](https://github.com/UiPath/apollo-ui/commit/fb1574069274324a3696d6e7d3a00e71f7d4d8c0))

## [@uipath/apollo-react-v4.8.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.7.0...@uipath/apollo-react@4.8.0) (2026-04-21)

### Features

* **apollo-react:** update base node styling [MST-8564] ([1369ce4](https://github.com/UiPath/apollo-ui/commit/1369ce489c78d48f48757473b19ad85d006d1d53))

## [@uipath/apollo-react-v4.7.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.6.3...@uipath/apollo-react@4.7.0) (2026-04-18)

### Features

* **apollo-react:** update base node styling [MST-8564] ([3cc827b](https://github.com/UiPath/apollo-ui/commit/3cc827b79627c9a40224cb7d428b5cfda89bf0de))

## [@uipath/apollo-react-v4.6.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.6.2...@uipath/apollo-react@4.6.3) (2026-04-18)

### Bug Fixes

* **apollo-react:** expose canvas sizing variables ([f826fd1](https://github.com/UiPath/apollo-ui/commit/f826fd1d3a23a0051e479f8b5d99da1d839b8ba3))

## [@uipath/apollo-react-v4.6.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.6.1...@uipath/apollo-react@4.6.2) (2026-04-17)

### Bug Fixes

* **apollo-react:** disable task drag-and-drop when stage is read-only [MST-8778] ([fc20529](https://github.com/UiPath/apollo-ui/commit/fc205291eca3c5636ab626a48dc798dc7f2366fd))

## [@uipath/apollo-react-v4.6.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.6.0...@uipath/apollo-react@4.6.1) (2026-04-16)

### Bug Fixes

* **apollo-react:** remove react flow theme class ([1a8179e](https://github.com/UiPath/apollo-ui/commit/1a8179e5c5cc3f7fae6070451effc7ba0e1ced2c))

## [@uipath/apollo-react-v4.6.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.5.4...@uipath/apollo-react@4.6.0) (2026-04-16)

### Features

* **apollo-react:** expose fallbackAxisSideDirection prop on FloatingCanvasPanel ([8943068](https://github.com/UiPath/apollo-ui/commit/89430688fd0a03116476288296f2ddc650019bf2))

## [@uipath/apollo-react-v4.5.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.5.3...@uipath/apollo-react@4.5.4) (2026-04-16)

### Bug Fixes

* **apollo-react:** disable task three-dot menu while task is loading [MST-8171] ([3d7c637](https://github.com/UiPath/apollo-ui/commit/3d7c637207aab2e2ab279a97c1825ea5caebe5c3))

## [@uipath/apollo-react-v4.5.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.5.1...@uipath/apollo-react@4.5.2) (2026-04-15)

### Bug Fixes

* **apollo-react:** update format ([0c5fb43](https://github.com/UiPath/apollo-ui/commit/0c5fb43ab19f02be2b05f9f5f05e6b809bed7629))
* **apollo-react:** update tool call for different display mode ([6d7de38](https://github.com/UiPath/apollo-ui/commit/6d7de38346f1233429fd7d3f6df62486b9b62b49))

## [@uipath/apollo-react-v4.5.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.5.0...@uipath/apollo-react@4.5.1) (2026-04-15)

### Bug Fixes

* **apollo-react:** CasePlanIcon default size to 16 like other canvas icons ([75ff5b6](https://github.com/UiPath/apollo-ui/commit/75ff5b68d85d0882a2163ec8bf942c8207836404))

## [@uipath/apollo-react-v4.5.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.4.0...@uipath/apollo-react@4.5.0) (2026-04-14)

### Features

* **apollo-react:** add MoreElements and CreateNew TaskIcon types ([6c774ef](https://github.com/UiPath/apollo-ui/commit/6c774ef3d91af55f9aa2e574bdb39114e61b29a5))

## [@uipath/apollo-react-v4.4.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.3.0...@uipath/apollo-react@4.4.0) (2026-04-14)

### Features

* **apollo-react:** add node runtime constraints ([2960e25](https://github.com/UiPath/apollo-ui/commit/2960e2572bbb74a7378f04b2193a97a12019379b))

## [@uipath/apollo-react-v4.3.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.2.0...@uipath/apollo-react@4.3.0) (2026-04-14)

### Features

* **apollo-react:** add CasePlanIcon canvas icon ([ebfc957](https://github.com/UiPath/apollo-ui/commit/ebfc9579fe44f95ed96d17119c649abdab65d850))

## [@uipath/apollo-react-v4.2.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.1.2...@uipath/apollo-react@4.2.0) (2026-04-14)

### Features

* **apollo-react:** add i18n support for canvas components [MST-8210] ([87af4e8](https://github.com/UiPath/apollo-ui/commit/87af4e856bdb612650abe6e77b4c5bae50ea8424))

## [@uipath/apollo-react-v4.1.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.1.1...@uipath/apollo-react@4.1.2) (2026-04-14)

### Bug Fixes

* **apollo-react:** use lucide icons ([760346a](https://github.com/UiPath/apollo-ui/commit/760346a7f2cd31780d7b5237f7df88cf020a39c9))

## [@uipath/apollo-react-v4.1.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.1.0...@uipath/apollo-react@4.1.1) (2026-04-14)

### Bug Fixes

* **apollo-react:** rename uix to canvas-uix + other small improvements ([102f077](https://github.com/UiPath/apollo-ui/commit/102f07734e835ef4f47be611c4df5809e1ca77a4))

## [@uipath/apollo-react-v4.1.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@4.0.0...@uipath/apollo-react@4.1.0) (2026-04-14)

### Features

* **storybook:** unify canvas and wind stories ([07aee51](https://github.com/UiPath/apollo-ui/commit/07aee51674b17925d4bc0738a85cc6a2ff9f34f0))

### Bug Fixes

* **apollo-react:** address comments ([71228ef](https://github.com/UiPath/apollo-ui/commit/71228efc80f66f58d37f8e9436af87e889e292d8))
* **apollo-react:** format ([3ec0ec6](https://github.com/UiPath/apollo-ui/commit/3ec0ec607821cce27f66aca24a8d9ab38082fa46))

## [@uipath/apollo-react-v4.0.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.71.0...@uipath/apollo-react@4.0.0) (2026-04-13)

### ⚠ BREAKING CHANGES

* **apollo-react:** Canvas components now require Tailwind CSS styling
to render correctly. Consumers must integrate one of the supported
patterns documented in `packages/apollo-react/src/canvas/README.md`:

- Standard apps: configure PostCSS with `@uipath/apollo-wind/postcss`
  and `@import "@uipath/apollo-wind/tailwind.css"`.
- Shadow DOM apps: import
  `@uipath/apollo-react/canvas/styles/tailwind.canvas.css?inline` and
  inject into the shadow root with an `apollo-design <theme>` wrapper.

Without this integration, canvas components will render unstyled.

### Features

* **apollo-react:** full canvas wind integration ([f1a0c39](https://github.com/UiPath/apollo-ui/commit/f1a0c399b9fb0308e6f51186e40df4bb674c6c2a))

## [@uipath/apollo-react-v3.71.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.70.3...@uipath/apollo-react@3.71.0) (2026-04-10)

### Features

* **apollo-react:** add Queues and Tools variants to TaskIcon [MST-8108] ([bd7513c](https://github.com/UiPath/apollo-ui/commit/bd7513c2fd704cb9fc3c5c367af5e43ea72507c9))

## [@uipath/apollo-react-v3.70.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.70.2...@uipath/apollo-react@3.70.3) (2026-04-09)

### Bug Fixes

* **apollo-react:** clamp node header and subheader text to prevent overflow ([374b758](https://github.com/UiPath/apollo-ui/commit/374b75872a7a514674ea81a5d2e1b73ad39b5b03))

## [@uipath/apollo-react-v3.70.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.70.0...@uipath/apollo-react@3.70.1) (2026-04-08)

### Bug Fixes

* **apollo-react:** adhoc tasks should be appended on reorder ([070fe6d](https://github.com/UiPath/apollo-ui/commit/070fe6df0869a4652987e35e636aba81b7f482dd))

## [@uipath/apollo-react-v3.70.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.69.1...@uipath/apollo-react@3.70.0) (2026-04-08)

### Features

* **apollo-react:** add necessary callbacks in sticky note node [MST-7963] ([de16054](https://github.com/UiPath/apollo-ui/commit/de160547c57ccc7cdabab7c2759d61383c90cd97))

## [@uipath/apollo-react-v3.69.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.69.0...@uipath/apollo-react@3.69.1) (2026-04-06)

### Bug Fixes

* **apollo-react:** add stage execution states with adhoc play button ([15b76b8](https://github.com/UiPath/apollo-ui/commit/15b76b8e2b57a39cffb238dd564d8ac7c19777b8))

## [@uipath/apollo-react-v3.69.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.68.4...@uipath/apollo-react@3.69.0) (2026-04-06)

### Features

* **apollo-react:** add remark-breaks to sticky note markdown rendering ([09e6b5b](https://github.com/UiPath/apollo-ui/commit/09e6b5becb23df19c2cea5fab1bef3bd117edc4d))

## [@uipath/apollo-react-v3.68.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.68.3...@uipath/apollo-react@3.68.4) (2026-04-06)

### Bug Fixes

* **apollo-react:** address latest stage node perf review comments ([1c327ef](https://github.com/UiPath/apollo-ui/commit/1c327effeb410c77ba15e6fed8f10ef169be64be))
* **apollo-react:** address review comments ([0c038b6](https://github.com/UiPath/apollo-ui/commit/0c038b6d56a482e797c4415a3fb0153836f2ecc1))
* **apollo-react:** improve stage node performance [MST-8122] ([0a3a3eb](https://github.com/UiPath/apollo-ui/commit/0a3a3eb719f1a562962a058e89bac8db97c3ee58))
* **apollo-react:** rebase & resolve conflicts ([b81f506](https://github.com/UiPath/apollo-ui/commit/b81f506256ce0d8097f2d450e8b39ef1bff140e7))

## [@uipath/apollo-react-v3.68.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.68.2...@uipath/apollo-react@3.68.3) (2026-04-04)

### Bug Fixes

* **apollo-react:** refactor adhoc tasks ([943194c](https://github.com/UiPath/apollo-ui/commit/943194ca827542920f672500d21b64e2382b12bc))

## [@uipath/apollo-react-v3.68.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.68.1...@uipath/apollo-react@3.68.2) (2026-04-04)

### Bug Fixes

* **apollo-react:** add data-test id for case E2E ([c0e8efd](https://github.com/UiPath/apollo-ui/commit/c0e8efd0cdfcb5d03b9a3cb8271efd0355cbc4aa))

## [@uipath/apollo-react-v3.68.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.68.0...@uipath/apollo-react@3.68.1) (2026-04-04)

### Bug Fixes

* **apollo-react:** no margin top when only adhoc tasks ([042e0dd](https://github.com/UiPath/apollo-ui/commit/042e0dd25b25991f89b41b7a8b64595e2256670e))

## [@uipath/apollo-react-v3.68.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.67.0...@uipath/apollo-react@3.68.0) (2026-04-03)

### Features

* **apollo-react:** add formatting toolbar to sticky notes ([93bcdc4](https://github.com/UiPath/apollo-ui/commit/93bcdc4968d3525245614faf27c697eddda0a30a))
* **apollo-react:** added platform detection util to StickyNoteNode ([f2cb295](https://github.com/UiPath/apollo-ui/commit/f2cb2956e1b42739218c958fc96ba68450e71b2e))

## [@uipath/apollo-react-v3.67.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.66.1...@uipath/apollo-react@3.67.0) (2026-04-03)

### Features

* **apollo-react:** add markdown formatting utilities for sticky notes ([28018d0](https://github.com/UiPath/apollo-ui/commit/28018d0e74ca1e04554dfd6a45dad7ce8a97b8d1))

## [@uipath/apollo-react-v3.66.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.66.0...@uipath/apollo-react@3.66.1) (2026-04-03)

### Bug Fixes

* **apollo-react:** separate warning styles from paused styles in stage components ([03037b0](https://github.com/UiPath/apollo-ui/commit/03037b0fec5493831c83c2353263a52013ae46ce))

## [@uipath/apollo-react-v3.66.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.65.4...@uipath/apollo-react@3.66.0) (2026-04-03)

### Features

* **apollo-react:** separate ad hoc tasks into dedicated section in stage node ([668632e](https://github.com/UiPath/apollo-ui/commit/668632e019537f4a9a881b196051bde20248b43d))

## [@uipath/apollo-react-v3.65.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.65.3...@uipath/apollo-react@3.65.4) (2026-04-03)

### Bug Fixes

* **apollo-react:** fixed add button alignment and added more story examples ([1739658](https://github.com/UiPath/apollo-ui/commit/1739658c69ebe58e35b1bb35e546adc96fe62cb4))

## [@uipath/apollo-react-v3.65.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.65.2...@uipath/apollo-react@3.65.3) (2026-04-02)

### Bug Fixes

* **apollo-react:** fix format ([03c8295](https://github.com/UiPath/apollo-ui/commit/03c82955aab2fcb0c2ed69ca48779d33972812b4))
* **apollo-react:** update tool call error string output ([1ae9298](https://github.com/UiPath/apollo-ui/commit/1ae9298ce1044df9e9400c1afe5e675ef0c16578))

## [@uipath/apollo-react-v3.65.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.65.1...@uipath/apollo-react@3.65.2) (2026-04-02)

### Bug Fixes

* **apollo-react:** use camelCase JSX attributes in CaseManagementProject icon ([68f0936](https://github.com/UiPath/apollo-ui/commit/68f0936099db8bbcd999cd5159dc38be94010e44))

## [@uipath/apollo-react-v3.65.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.65.0...@uipath/apollo-react@3.65.1) (2026-04-02)

### Bug Fixes

* **apollo-react:** added missing exports for stage header chips ([855995e](https://github.com/UiPath/apollo-ui/commit/855995e938525f696ab7f2ff341cf42116f16010))

## [@uipath/apollo-react-v3.65.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.64.0...@uipath/apollo-react@3.65.0) (2026-04-02)

### Features

* **apollo-react:** add hideParallelOptions prop to StageNode ([bbdbfb2](https://github.com/UiPath/apollo-ui/commit/bbdbfb2cc5e74da8f38e6e45e286825aae528f79))

### Bug Fixes

* **apollo-react:** move hideParallelOptions tests to own describe block ([da39f53](https://github.com/UiPath/apollo-ui/commit/da39f537364187f3eef8a7f62c018ed0b6cda489))

## [@uipath/apollo-react-v3.64.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.63.1...@uipath/apollo-react@3.64.0) (2026-04-02)

### Features

* **apollo-react:** Stage node rule exsistance chips MST-7949 ([2c4c308](https://github.com/UiPath/apollo-ui/commit/2c4c308f9d39742caa802881b9b39609a41cc6d5))

## [@uipath/apollo-react-v3.63.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.63.0...@uipath/apollo-react@3.63.1) (2026-04-01)

### Bug Fixes

* **apollo-react:** allow toolbox to take 100% of parent dimensions ([2923fcf](https://github.com/UiPath/apollo-ui/commit/2923fcfe00b4c8f688a98ab35eec53478aa6a877))

## [@uipath/apollo-react-v3.63.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.62.1...@uipath/apollo-react@3.63.0) (2026-03-31)

### Features

* **apollo-react:** change icon for case management ([7593a85](https://github.com/UiPath/apollo-ui/commit/7593a857d758ab06db2b94df0685d8269a767bd4))

## [@uipath/apollo-react-v3.62.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.62.0...@uipath/apollo-react@3.62.1) (2026-03-31)

### Bug Fixes

* **apollo-react:** disable StageNode add-task button while loading [MST-8019] ([97b2f8c](https://github.com/UiPath/apollo-ui/commit/97b2f8c4ca5217621b76f047c7ad4540377404e6))

## [@uipath/apollo-react-v3.62.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.61.3...@uipath/apollo-react@3.62.0) (2026-03-30)

### Features

* **apollo-react:** add flow project icon ([9f56c26](https://github.com/UiPath/apollo-ui/commit/9f56c26c8004c465c600522d725980095c4055aa))

## [@uipath/apollo-react-v3.61.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.61.2...@uipath/apollo-react@3.61.3) (2026-03-29)

### Bug Fixes

* **apollo-react:** fix zIndex on FloatingCanvasPanel ([df73fc2](https://github.com/UiPath/apollo-ui/commit/df73fc27dc5ea9fe5b64fb0e7bb5c4a5448c88bd))

## [@uipath/apollo-react-v3.61.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.61.1...@uipath/apollo-react@3.61.2) (2026-03-27)

### Bug Fixes

* **apollo-react:** add list and table styles to sticky note markdown preview [MST-7613] ([6d089be](https://github.com/UiPath/apollo-ui/commit/6d089beaba3e192f1efb18e3e60e6754920d098d))

## [@uipath/apollo-react-v3.61.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.61.0...@uipath/apollo-react@3.61.1) (2026-03-27)

### Bug Fixes

* **apollo-react:** adds tooltip to add node panel list item ([da71578](https://github.com/UiPath/apollo-ui/commit/da71578e802567d5319f8bff3e7a0729a26018d2))

## [@uipath/apollo-react-v3.61.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.60.4...@uipath/apollo-react@3.61.0) (2026-03-26)

### Features

* **apollo-react:** add adhoc play button and entry condition icon for tasks ([2857aba](https://github.com/UiPath/apollo-ui/commit/2857aba5ac5c2f56fa54d2eec3d1787665449904))

## [@uipath/apollo-react-v3.60.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.60.3...@uipath/apollo-react@3.60.4) (2026-03-25)

### Bug Fixes

* **ap-chat:** use Unicode-safe base64 encoding for citation data ([5a5dd5e](https://github.com/UiPath/apollo-ui/commit/5a5dd5e901449fbeade3924a613df78b49190a6a))

## [@uipath/apollo-react-v3.60.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.60.2...@uipath/apollo-react@3.60.3) (2026-03-25)

### Bug Fixes

* **apollo-react:** stage title input fills available header width[MST-7791] ([7c9446e](https://github.com/UiPath/apollo-ui/commit/7c9446ed5953589a8e2e4f0b9ebb50aebb4f35db))

## [@uipath/apollo-react-v3.60.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.60.1...@uipath/apollo-react@3.60.2) (2026-03-24)

### Bug Fixes

* **apollo-react:** add Warning state for stages and stage tasks ([3e2bd31](https://github.com/UiPath/apollo-ui/commit/3e2bd318a3c9198fd858f16e911952a2736d34ac))

## [@uipath/apollo-react-v3.60.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.60.0...@uipath/apollo-react@3.60.1) (2026-03-24)

### Bug Fixes

* **apollo-react:** update Remove task to Delete task ([73010e3](https://github.com/UiPath/apollo-ui/commit/73010e33d3c26f11d866706627ef775cd66f3fc2))

## [@uipath/apollo-react-v3.60.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.59.2...@uipath/apollo-react@3.60.0) (2026-03-23)

### Features

* **apollo-wind:** add Logos page with brand and product logo library ([2cda272](https://github.com/UiPath/apollo-ui/commit/2cda272c807356e6e13f0c0f20b3183485561b30))

## [@uipath/apollo-react-v3.59.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.59.1...@uipath/apollo-react@3.59.2) (2026-03-23)

### Bug Fixes

* **apollo-react:** show 'No tasks' text in read-only empty stage nodes ([680669b](https://github.com/UiPath/apollo-ui/commit/680669b754f1295d5fac75b3df4f19a0505f4558))

## [@uipath/apollo-react-v3.59.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.59.0...@uipath/apollo-react@3.59.1) (2026-03-23)

### Bug Fixes

* **apollo-react:** preserve task order when creating parallel group with task below ([c65fa2b](https://github.com/UiPath/apollo-ui/commit/c65fa2b91bb293ac3bf9cecc7c4c4aa4524688d6))

## [@uipath/apollo-react-v3.59.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.58.2...@uipath/apollo-react@3.59.0) (2026-03-20)

### Features

* **apollo-react:** add adornments story and rename to SquareDashedIndicator [MST-7454] ([a1aae5a](https://github.com/UiPath/apollo-ui/commit/a1aae5adc67481a85fe81ce06ffe01dd2a7e41fc))

## [@uipath/apollo-react-v3.58.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.58.1...@uipath/apollo-react@3.58.2) (2026-03-20)

### Bug Fixes

* **apollo-react:** task status icon tooltip [MST-7296] ([e578bf8](https://github.com/UiPath/apollo-ui/commit/e578bf82d33e898c1cc5adefb7886f405a49b12f))

## [@uipath/apollo-react-v3.58.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.58.0...@uipath/apollo-react@3.58.1) (2026-03-19)

### Bug Fixes

* **apollo-react:** improve Toolbox keyboard nav with Space, Tab, and index restore ([5ea1057](https://github.com/UiPath/apollo-ui/commit/5ea105735d4634b079d88f707021cd1e3376736f))

## [@uipath/apollo-react-v3.58.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.57.0...@uipath/apollo-react@3.58.0) (2026-03-19)

### Features

* **apollo-react:** add line break support to sticky notes ([456e35e](https://github.com/UiPath/apollo-ui/commit/456e35e7a1d01cfd54dde3f9bfa21fa5b1271b71))

## [@uipath/apollo-react-v3.57.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.56.0...@uipath/apollo-react@3.57.0) (2026-03-18)

### Features

* **apollo-react:** keydown event for stage node ([ca42a3b](https://github.com/UiPath/apollo-ui/commit/ca42a3b64675fd11ebf75a11da185ce3ade02a82))

## [@uipath/apollo-react-v3.56.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.55.1...@uipath/apollo-react@3.56.0) (2026-03-18)

### Features

* **apollo-react:** add keyboard navigation and focus lock to Toolbox ([fa63bfa](https://github.com/UiPath/apollo-ui/commit/fa63bfa21b70b732a192dc41b47ab43d47b4efb9))

## [@uipath/apollo-react-v3.55.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.55.0...@uipath/apollo-react@3.55.1) (2026-03-18)

### Bug Fixes

* **repo:** run format ([2e7fea6](https://github.com/UiPath/apollo-ui/commit/2e7fea677d51458592a9db1044cb5febdfae08bb))
* **repo:** security vulnerabilities ([1fa7647](https://github.com/UiPath/apollo-ui/commit/1fa7647ebfda6556d46d885e4a6ab9405f17ef1b))

## [@uipath/apollo-react-v3.55.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.54.1...@uipath/apollo-react@3.55.0) (2026-03-17)

### Features

* **apollo-react:** add a2a resource type to Agent Canvas ([a3974e5](https://github.com/UiPath/apollo-ui/commit/a3974e572f9eb9e241688921809604440583708f))

## [@uipath/apollo-react-v3.54.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.54.0...@uipath/apollo-react@3.54.1) (2026-03-17)

### Bug Fixes

* **ci:** vulnerabilities on packages ([9dc7752](https://github.com/UiPath/apollo-ui/commit/9dc7752ca1d9e253ec58e3c2c37c5d124ed73769))

## [@uipath/apollo-react-v3.54.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.53.0...@uipath/apollo-react@3.54.0) (2026-03-16)

### Features

* **apollo-react:** update group node for group node support ([776283a](https://github.com/UiPath/apollo-ui/commit/776283a01ccb98d71cb531d86502125b64d916bb))

## [@uipath/apollo-react-v3.53.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.52.1...@uipath/apollo-react@3.53.0) (2026-03-16)

### Features

* **apollo-react:** add data testid for e2es [MST-7066] ([0d97a39](https://github.com/UiPath/apollo-ui/commit/0d97a39e9b272ba65f71f3dc4c6336b65d0773d4))

## [@uipath/apollo-react-v3.52.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.52.0...@uipath/apollo-react@3.52.1) (2026-03-14)

### Bug Fixes

* **apollo-react:** remove redundant shadow DOM style injection ([7063590](https://github.com/UiPath/apollo-ui/commit/7063590bbbc86ee5df912484b998d9ba1d8f6fdc))

## [@uipath/apollo-react-v3.52.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.51.2...@uipath/apollo-react@3.52.0) (2026-03-13)

### Features

* **apollo-react:** support skeleton loader in BaseNode ([00f4e1a](https://github.com/UiPath/apollo-ui/commit/00f4e1a34e60b36b73ee62f8107c567f5c386dfc))

## [@uipath/apollo-react-v3.51.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.51.1...@uipath/apollo-react@3.51.2) (2026-03-12)

### Bug Fixes

* **apollo-react:** remove back navigation event handler ([70891aa](https://github.com/UiPath/apollo-ui/commit/70891aa16b99185f205119d69ae66b02c456d009))

## [@uipath/apollo-react-v3.51.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.51.0...@uipath/apollo-react@3.51.1) (2026-03-12)

### Bug Fixes

* **apollo-react:** fix tool call status text ([6476de5](https://github.com/UiPath/apollo-ui/commit/6476de5a4a5020b841b950db34fcb765f0d0b12a))

## [@uipath/apollo-react-v3.51.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.50.0...@uipath/apollo-react@3.51.0) (2026-03-11)

### Features

* **apollo-react:** add warning adornments to node ([db253ba](https://github.com/UiPath/apollo-ui/commit/db253baa7d11545171dbe55b30ce773ccc641ef5))

## [@uipath/apollo-react-v3.50.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.49.1...@uipath/apollo-react@3.50.0) (2026-03-09)

### Features

* **apollo-react:** add tooltip to add node icon in flow[MST-6942] ([65a4d8d](https://github.com/UiPath/apollo-ui/commit/65a4d8dfac97a1bdc2a991d5aa9f3d7c4c80f38c))

## [@uipath/apollo-react-v3.49.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.49.0...@uipath/apollo-react@3.49.1) (2026-03-06)

### Bug Fixes

* **apollo-react:** apbutton sx props was completely overriding default ([bda9ff8](https://github.com/UiPath/apollo-ui/commit/bda9ff81e9aa946a6447e13acabc850400191a61))

## [@uipath/apollo-react-v3.49.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.48.2...@uipath/apollo-react@3.49.0) (2026-03-06)

### Features

* **apollo-react:** add tooltip for big names in tooltip [MST-7088] ([728fbda](https://github.com/UiPath/apollo-ui/commit/728fbdae561e4884821b0e0425f9e33b7e3f2c04))

## [@uipath/apollo-react-v3.48.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.48.1...@uipath/apollo-react@3.48.2) (2026-03-06)

### Bug Fixes

* **apollo-react:** canvas colors selector ([84aaadf](https://github.com/UiPath/apollo-ui/commit/84aaadff688b0143839d29cc409d74d8c65ea153))

## [@uipath/apollo-react-v3.48.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.48.0...@uipath/apollo-react@3.48.1) (2026-03-05)

### Bug Fixes

* **apollo-react:** correctly position new nodes on handle with node pre-attached ([6071f12](https://github.com/UiPath/apollo-ui/commit/6071f12a35b224b4dc71d35f429cba279cb8119d))

## [@uipath/apollo-react-v3.48.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.47.2...@uipath/apollo-react@3.48.0) (2026-03-05)

### Features

* **apollo-react:** spread nodes from top/bottom-facing handles horizontally ([81f7b9b](https://github.com/UiPath/apollo-ui/commit/81f7b9b774933f83b6da551b48b66073bed261d5))

### Bug Fixes

* **apollo-react:** move handle to bottom for memory and escalation nodes ([8232cb1](https://github.com/UiPath/apollo-ui/commit/8232cb1558c4b1dab2056a0c223c3aa6ae0e06eb))

## [@uipath/apollo-react-v3.47.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.47.1...@uipath/apollo-react@3.47.2) (2026-03-05)

### Bug Fixes

* **repo:** security vulnerabilities + add skill ([258a535](https://github.com/UiPath/apollo-ui/commit/258a53557628fd1df7845eacbbe0db2e2aedb347))

## [@uipath/apollo-react-v3.47.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.47.0...@uipath/apollo-react@3.47.1) (2026-03-04)

### Bug Fixes

* **apollo-react:** use combination search for add node panel ([f75c997](https://github.com/UiPath/apollo-ui/commit/f75c9976b7a74a16202ed6752a85e12548f74057))

## [@uipath/apollo-react-v3.47.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.46.0...@uipath/apollo-react@3.47.0) (2026-03-04)

### Features

* **apollo-react:** position preview nodes vertically based on handle index ([3de7ebb](https://github.com/UiPath/apollo-ui/commit/3de7ebbe0f7116f94644d47a5146e3d0f665220f))
* **apollo-react:** preview node position now based on origin handle position ([60a35f8](https://github.com/UiPath/apollo-ui/commit/60a35f8a5390a90b7af1ac628b8ba596348bb31e))

### Bug Fixes

* **apollo-react:** increased height offset for preview nodes ([4fc88a5](https://github.com/UiPath/apollo-ui/commit/4fc88a5eeccfd570ffdeced53f84ddd7605a0803))

## [@uipath/apollo-react-v3.46.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.6...@uipath/apollo-react@3.46.0) (2026-03-04)

### Features

* **apollo-react:** add support for validation adornments on node ([9dfd923](https://github.com/UiPath/apollo-ui/commit/9dfd9238cde90c4c9b21c031343574d05ed2212f))

## [@uipath/apollo-react-v3.45.6](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.5...@uipath/apollo-react@3.45.6) (2026-03-03)

### Bug Fixes

* **apollo-react:** prevent cite-end tag when citing text-block ending in url ([32f7851](https://github.com/UiPath/apollo-ui/commit/32f7851f07b9d71c85492f887aa95246049e7069))

## [@uipath/apollo-react-v3.45.5](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.4...@uipath/apollo-react@3.45.5) (2026-03-03)

### Bug Fixes

* **apollo-react:** introduce sankey diagram zoom and scale ([96c8c39](https://github.com/UiPath/apollo-ui/commit/96c8c39fd8f7b0a6df782c0cc6b176764d79ee64))

## [@uipath/apollo-react-v3.45.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.3...@uipath/apollo-react@3.45.4) (2026-03-02)

### Bug Fixes

* **apollo-react:** use icon registry icons for resource node toolbar [AG-771] ([245dd04](https://github.com/UiPath/apollo-ui/commit/245dd04c3caaad60b998b29e774b22bc66d098fe))

## [@uipath/apollo-react-v3.45.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.2...@uipath/apollo-react@3.45.3) (2026-03-02)

### Bug Fixes

* **apollo-react:** var picker bug fixes [PLT-98392][PLT-98392] ([67979fd](https://github.com/UiPath/apollo-ui/commit/67979fdda3be544b2e6ee91c0bf96d89f2cf87e6))

## [@uipath/apollo-react-v3.45.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.1...@uipath/apollo-react@3.45.2) (2026-03-02)

### Bug Fixes

* **apollo-react:** visibility of edge color after debug completion [MST-6924] ([9937438](https://github.com/UiPath/apollo-ui/commit/9937438302c84da1d8d6935f440b6565c270295e))

## [@uipath/apollo-react-v3.45.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.45.0...@uipath/apollo-react@3.45.1) (2026-02-27)

### Bug Fixes

* **apollo-react:** stabilize panOnDrag array reference to prevent unnecessary re-renders ([53c897c](https://github.com/UiPath/apollo-ui/commit/53c897c4806e1772ee2084ca4f5ad1558025d12a))

## [@uipath/apollo-react-v3.45.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.44.3...@uipath/apollo-react@3.45.0) (2026-02-27)

### Features

* **apollo-react:** loading state for toolbox ([f140071](https://github.com/UiPath/apollo-ui/commit/f1400717ac53c9801394b9f32d211c2248268a4d))

## [@uipath/apollo-react-v3.44.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.44.2...@uipath/apollo-react@3.44.3) (2026-02-27)

### Bug Fixes

* **apollo-react:** tigger release ([f9f8a6e](https://github.com/UiPath/apollo-ui/commit/f9f8a6e8e7625e0723d8d3157c409179ab531699))

## [@uipath/apollo-react-v3.44.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.44.1...@uipath/apollo-react@3.44.2) (2026-02-24)

### Bug Fixes

* **apollo-react:** change task context menu labels to sentence case [MST-6888] ([40c9373](https://github.com/UiPath/apollo-ui/commit/40c93736b2ef13e80ef2883e79cc4db66e6b16c1))

## [@uipath/apollo-react-v3.44.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.44.0...@uipath/apollo-react@3.44.1) (2026-02-23)

### Bug Fixes

* **apollo-react:** resolve sankey diagram label overlap ([2f47f0c](https://github.com/UiPath/apollo-ui/commit/2f47f0c9e2f9f36041a02369dfc4388e9408e181))

## [@uipath/apollo-react-v3.44.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.43.0...@uipath/apollo-react@3.44.0) (2026-02-23)

### Features

* **apollo-react:** add label support to SequenceEdge ([d705233](https://github.com/UiPath/apollo-ui/commit/d705233e086aa51e4ce9954660976f4620941b50))

## [@uipath/apollo-react-v3.43.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.42.4...@uipath/apollo-react@3.43.0) (2026-02-23)

### Features

* **apollo-react:** allow connecting artifact handles [AG-753] ([b540906](https://github.com/UiPath/apollo-ui/commit/b5409060d90dce5197a4b2b20490815d31fc8ac0))

## [@uipath/apollo-react-v3.42.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.42.3...@uipath/apollo-react@3.42.4) (2026-02-20)

### Bug Fixes

* **apollo-react:** avoid button handles trigger on label click [MST-6600] ([ddfb43d](https://github.com/UiPath/apollo-ui/commit/ddfb43d288c7649f4d90f9eb67ca6c99fe4ffff6))

## [@uipath/apollo-react-v3.42.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.42.2...@uipath/apollo-react@3.42.3) (2026-02-20)

### Bug Fixes

* **apollo-react:** update items in addnodepanel for dynamic nodes ([2a26b98](https://github.com/UiPath/apollo-ui/commit/2a26b983e5748bdff362d50d5bc66be8ab546b05))

## [@uipath/apollo-react-v3.42.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.42.1...@uipath/apollo-react@3.42.2) (2026-02-19)

### Bug Fixes

* **apollo-react:** handles in flow [MST-6514] ([afcf4e9](https://github.com/UiPath/apollo-ui/commit/afcf4e94a495c8196054da27c7eca8cc7d5e9b6a))

## [@uipath/apollo-react-v3.42.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.42.0...@uipath/apollo-react@3.42.1) (2026-02-19)

### Bug Fixes

* **apollo-react:** sort flattened nodes ([65826a8](https://github.com/UiPath/apollo-ui/commit/65826a84ad18eb1f700206bc0c1e6875154cab31))

## [@uipath/apollo-react-v3.42.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.41.1...@uipath/apollo-react@3.42.0) (2026-02-18)

### Features

* **apollo-react:** support replacing task via properties panel [MST-6319] ([ff5a07d](https://github.com/UiPath/apollo-ui/commit/ff5a07da8bd8fc3e378cc98b81c415a68af52115))

## [@uipath/apollo-react-v3.41.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.41.0...@uipath/apollo-react@3.41.1) (2026-02-18)

### Bug Fixes

* **apollo-react:** increase icon size for URL based icons [MST-6486] ([41b3d45](https://github.com/UiPath/apollo-ui/commit/41b3d45028c2aa6a1624dec0ce218e93fd8799d0))

## [@uipath/apollo-react-v3.41.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.40.0...@uipath/apollo-react@3.41.0) (2026-02-18)

### Features

* **apollo-react:** aria label for add task button ([2a3c38e](https://github.com/UiPath/apollo-ui/commit/2a3c38e089764ed3655be70d295d851d88e92932))

## [@uipath/apollo-react-v3.40.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.39.0...@uipath/apollo-react@3.40.0) (2026-02-18)

### Features

* **apollo-react:** aria label for add task button ([03a97e5](https://github.com/UiPath/apollo-ui/commit/03a97e5a744bc59bde9b6f022408474ca6b441eb))

## [@uipath/apollo-react-v3.39.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.38.0...@uipath/apollo-react@3.39.0) (2026-02-18)

### Features

* **apollo-react:** use icon registry icons for sticky note toolbar [AG-746] ([284d7c7](https://github.com/UiPath/apollo-ui/commit/284d7c712118363ff9c491739bc1a32369864329))

## [@uipath/apollo-react-v3.38.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.37.0...@uipath/apollo-react@3.38.0) (2026-02-18)

### Features

* **apollo-react:** add parentId to nodeSchema ([def75c6](https://github.com/UiPath/apollo-ui/commit/def75c6858aec50f4075c4773ac3c10994c86c25))

## [@uipath/apollo-react-v3.37.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.36.1...@uipath/apollo-react@3.37.0) (2026-02-18)

### Features

* **apollo-react:** add helper to get expanded size [AG-683] ([1c8f5b6](https://github.com/UiPath/apollo-ui/commit/1c8f5b6e6a5dab612f022a571f1ae6770fdb3800))

## [@uipath/apollo-react-v3.36.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.36.0...@uipath/apollo-react@3.36.1) (2026-02-17)

### Bug Fixes

* **apollo-react:** update handle references to use context and add tests for manifest resolver ([49ad070](https://github.com/UiPath/apollo-ui/commit/49ad0704d9ddde5feb75f128fd16d4d882d2db40))

## [@uipath/apollo-react-v3.36.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.35.1...@uipath/apollo-react@3.36.0) (2026-02-17)

### Features

* **apollo-react:** allow passing in error cta to agent flow nodes [AG-700] ([d8466e4](https://github.com/UiPath/apollo-ui/commit/d8466e45ccc80151e69cbe2e61c8d63509e14f02))

## [@uipath/apollo-react-v3.35.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.35.0...@uipath/apollo-react@3.35.1) (2026-02-17)

### Bug Fixes

* **apollo-react:** hide button handle group if nothing to show [AG-740] ([321200d](https://github.com/UiPath/apollo-ui/commit/321200dac0dded7bae34dedb16725747730e9e5a))

## [@uipath/apollo-react-v3.35.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.34.2...@uipath/apollo-react@3.35.0) (2026-02-17)

### Features

* **apollo-react:** add zoomIn/zoomOut options to CanvasPositionControls ([206a64f](https://github.com/UiPath/apollo-ui/commit/206a64f8c9158936b33026b3b40df2ad73710371))

## [@uipath/apollo-react-v3.34.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.34.1...@uipath/apollo-react@3.34.2) (2026-02-17)

### Bug Fixes

* **apollo-react:** nest dynamic handle data under inputs to match resolver context ([9789847](https://github.com/UiPath/apollo-ui/commit/97898471490d5b83c7c3442a8fb68ecacfd67ed6))

## [@uipath/apollo-react-v3.34.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.34.0...@uipath/apollo-react@3.34.1) (2026-02-16)

### Bug Fixes

* **apollo-react:** allow visibility of button handles by base node [MST-6330] ([db66a12](https://github.com/UiPath/apollo-ui/commit/db66a1203db58df91bf40ce38efdb755b5f8ab77))

## [@uipath/apollo-react-v3.34.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.33.2...@uipath/apollo-react@3.34.0) (2026-02-16)

### Features

* **apollo-react:** loading icon for add task button ([224beea](https://github.com/UiPath/apollo-ui/commit/224beeac37421a3245f92a0b32e2aa3d6cae8fa6))

## [@uipath/apollo-react-v3.33.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.33.1...@uipath/apollo-react@3.33.2) (2026-02-14)

### Bug Fixes

* **repo:** security + checks ([9c69ecc](https://github.com/UiPath/apollo-ui/commit/9c69ecc9bfcbb9c77d1945be2b9dfb3e35d91038))

## [@uipath/apollo-react-v3.33.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.33.0...@uipath/apollo-react@3.33.1) (2026-02-14)

### Bug Fixes

* **apollo-react:** cleanup node manifests [PLT-000] ([0877526](https://github.com/UiPath/apollo-ui/commit/08775263de0db198c67189e338066bfbc36250ed))

## [@uipath/apollo-react-v3.33.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.32.1...@uipath/apollo-react@3.33.0) (2026-02-14)

### Features

* **apollo-react:** add collapsed state management for nodes in BaseCanvas [AG-683] ([8244db5](https://github.com/UiPath/apollo-ui/commit/8244db51fcd1e84228e3dcd70520e63d07887e0c))

## [@uipath/apollo-react-v3.32.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.31.0...@uipath/apollo-react@3.32.0) (2026-02-13)

### Features

* **apollo-react:** add icons for agent types ([c615744](https://github.com/UiPath/apollo-ui/commit/c61574478d70feb130c0af1bd8acf51d2b44be57))

## [@uipath/apollo-react-v3.31.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.6...@uipath/apollo-react@3.31.0) (2026-02-13)

### Features

* **apollo-react:** add read-only mode to ap-chat ([b0d4793](https://github.com/UiPath/apollo-ui/commit/b0d4793d991bc3e21531bc9ecda30fdf5592c394))

## [@uipath/apollo-react-v3.30.6](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.5...@uipath/apollo-react@3.30.6) (2026-02-13)

### Bug Fixes

* **apollo-react:** pass transformed node/edges to onNodeAdded ([24f0308](https://github.com/UiPath/apollo-ui/commit/24f0308b1d0ccc1a2083122b249e72c8e48e981b))

## [@uipath/apollo-react-v3.30.5](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.4...@uipath/apollo-react@3.30.5) (2026-02-13)

### Bug Fixes

* **apollo-react:** filter invisible handles in calcuation of spacing [MST-6413] ([59bf294](https://github.com/UiPath/apollo-ui/commit/59bf294d275d6690ef2234630fd9f8ccb17e5bca))

## [@uipath/apollo-react-v3.30.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.3...@uipath/apollo-react@3.30.4) (2026-02-13)

### Bug Fixes

* **apollo-react:** fix text alignment ([3522816](https://github.com/UiPath/apollo-ui/commit/3522816686ac52f63e49062aca3898043b800353))

## [@uipath/apollo-react-v3.30.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.2...@uipath/apollo-react@3.30.3) (2026-02-12)

### Bug Fixes

* **apollo-react:** stage node icon alignment in design time ([3a20bd8](https://github.com/UiPath/apollo-ui/commit/3a20bd892c5f2ab3cc680c68286a816bcb70edd1))

## [@uipath/apollo-react-v3.30.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.1...@uipath/apollo-react@3.30.2) (2026-02-12)

### Bug Fixes

* **apollo-react:** use css vars instead of theme ([bf4524e](https://github.com/UiPath/apollo-ui/commit/bf4524e03346ef0b71a214f5945f3530968a9868))

## [@uipath/apollo-react-v3.30.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.30.0...@uipath/apollo-react@3.30.1) (2026-02-12)

### Bug Fixes

* **apollo-react:** apply dark mode to list rather than rows ([5607495](https://github.com/UiPath/apollo-ui/commit/56074957e519374954cb534e7319417468115a7b))

## [@uipath/apollo-react-v3.30.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.29.2...@uipath/apollo-react@3.30.0) (2026-02-12)

### Features

* **apollo-react:** use provider for component non serializable overrides ([15aadec](https://github.com/UiPath/apollo-ui/commit/15aadec17afddf547d2074954c60c456c8d0ed78))

## [@uipath/apollo-react-v3.29.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.29.1...@uipath/apollo-react@3.29.2) (2026-02-11)

### Bug Fixes

* **apollo-react:** make SuggestionGroupPanel text compact on smaller screen widths [AG-722] ([e67c740](https://github.com/UiPath/apollo-ui/commit/e67c7402c76b9bf76dc5cdcd3ef4291882b4e80f))

## [@uipath/apollo-react-v3.29.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.29.0...@uipath/apollo-react@3.29.1) (2026-02-11)

### Bug Fixes

* **apollo-react:** fix label overlap in sankey diagram ([2bfe807](https://github.com/UiPath/apollo-ui/commit/2bfe807c46efccf1aee9b48dab34b0a49746ba76))

## [@uipath/apollo-react-v3.29.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.28.0...@uipath/apollo-react@3.29.0) (2026-02-11)

### Features

* **apollo-react:** add delete button for sticky notes [AG-720] ([b64be2c](https://github.com/UiPath/apollo-ui/commit/b64be2cae4ba49384874690bf62e1e26939537d2))

## [@uipath/apollo-react-v3.28.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.27.0...@uipath/apollo-react@3.28.0) (2026-02-11)

### Features

* **ap-chat:** variable picker enhancements & fixes [PLT-94777] ([19d144d](https://github.com/UiPath/apollo-ui/commit/19d144d9119ceff7fc55f14b83fb635c69ff28d3))

### Bug Fixes

* **ap-chat:** address copilot review ([ccd541a](https://github.com/UiPath/apollo-ui/commit/ccd541a1eeebbe50c7994c22d028c72b79b4f4f9))

## [@uipath/apollo-react-v3.27.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.26.2...@uipath/apollo-react@3.27.0) (2026-02-10)

### Features

* **repo:** add dual registry publishing support ([50d8edb](https://github.com/UiPath/apollo-ui/commit/50d8edb89071d6915e7f2aec125e172b6d3ba575))

## [@uipath/apollo-react-v3.26.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.26.1...@uipath/apollo-react@3.26.2) (2026-02-10)

### Bug Fixes

* **apollo-react:** fix the viewbox size ([73c3466](https://github.com/UiPath/apollo-ui/commit/73c34667bf6639d133027b941a5a21b731966a49))

## [@uipath/apollo-react-v3.26.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.26.0...@uipath/apollo-react@3.26.1) (2026-02-10)

### Bug Fixes

* **repo:** publish to npm registry ([326b3a3](https://github.com/UiPath/apollo-ui/commit/326b3a35fefafef514b2248c5fd621c9c9befefa))

## [@uipath/apollo-react-v3.26.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.25.1...@uipath/apollo-react@3.26.0) (2026-02-10)

### Features

* **apollo-react:** remove parameters property from BaseNode [AG-726] ([f96a605](https://github.com/UiPath/apollo-ui/commit/f96a605abba6009de95f50cdbfe4fad9e81d888f))

## [@uipath/apollo-react-v3.25.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.25.0...@uipath/apollo-react@3.25.1) (2026-02-10)

### Bug Fixes

* **repo:** security issues ([ab0b537](https://github.com/UiPath/apollo-ui/commit/ab0b537fe3edaea259a42637801c135e9ef08e34))

## [@uipath/apollo-react-v3.25.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.24.2...@uipath/apollo-react@3.25.0) (2026-02-10)

### Features

* **apollo-react:** support pinned output adornment ([4551039](https://github.com/UiPath/apollo-ui/commit/455103920d85dc913b4885b7991ee9e2dc8fea96))

### Bug Fixes

* **apollo-react:** handle dark themed icon backgrounds on nodes ([635fc56](https://github.com/UiPath/apollo-ui/commit/635fc565c12c4d5b38220059c430a38c4c3391c8))

## [@uipath/apollo-react-v3.24.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.24.1...@uipath/apollo-react@3.24.2) (2026-02-10)

### Bug Fixes

* **apollo-react:** no edge toolbar for preview edges ([8f3acd7](https://github.com/UiPath/apollo-ui/commit/8f3acd77cb4d1090e295035f93036350bd02b06a))

## [@uipath/apollo-react-v3.24.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.24.0...@uipath/apollo-react@3.24.1) (2026-02-10)

### Bug Fixes

* **apollo-react:** hide user-prompt in conversational agent (#AG-123) ([58ba775](https://github.com/UiPath/apollo-ui/commit/58ba7757c644b4387fcf32f92fba972188854d1e)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)

## [@uipath/apollo-react-v3.24.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.23.1...@uipath/apollo-react@3.24.0) (2026-02-09)

### Features

* **apollo-react:** added case mgmt as a valid task icon/project (MST-6232) ([faf672d](https://github.com/UiPath/apollo-ui/commit/faf672d2e7d6522cc4a03d4040d28a3b4d43c3eb))

## [@uipath/apollo-react-v3.23.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.23.0...@uipath/apollo-react@3.23.1) (2026-02-09)

### Bug Fixes

* **apollo-react:** show edges for coded agent flow [AG-725] ([e3fbfad](https://github.com/UiPath/apollo-ui/commit/e3fbfad802027b51b11d0cee14753521c449ca45))

## [@uipath/apollo-react-v3.23.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.22.1...@uipath/apollo-react@3.23.0) (2026-02-09)

### Features

* **apollo-react:** add hover persistence for floating panel on agent node ([a42b090](https://github.com/UiPath/apollo-ui/commit/a42b09023d1f0eade32e45f85d99dfbc784025e5))

## [@uipath/apollo-react-v3.22.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.22.0...@uipath/apollo-react@3.22.1) (2026-02-09)

### Bug Fixes

* **apollo-react:** NodeLabel test ([15f3500](https://github.com/UiPath/apollo-ui/commit/15f350070a225024568aeb50ab0662d7a9cbd13f))

## [@uipath/apollo-react-v3.22.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.21.0...@uipath/apollo-react@3.22.0) (2026-02-09)

### Features

* **apollo-react:** move non-serializable props out of BaseNode data props ([016e95f](https://github.com/UiPath/apollo-ui/commit/016e95f47cd16938835353dcf556ab8dd54a8d10))

### Bug Fixes

* **apollo-react:** add task icons for timer & external agent [MST-6451] ([a6cbf40](https://github.com/UiPath/apollo-ui/commit/a6cbf40774f5b5bde8f124a4d4db3d6dd17633e8))
* **apollo-react:** make auto layout synchronous ([9ae3696](https://github.com/UiPath/apollo-ui/commit/9ae3696a2387b89a9722f1a41f81cfe52f56c1a3))
* **apollo-react:** update stage node story ([0e864ba](https://github.com/UiPath/apollo-ui/commit/0e864ba913a05b1824a741d583e7ac414fca275b))

## [@uipath/apollo-react-v3.21.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.20.0...@uipath/apollo-react@3.21.0) (2026-02-09)

### Features

* **apollo-react:** add replace task to stage node in case mgmt [MST-6319] ([39a9b24](https://github.com/UiPath/apollo-ui/commit/39a9b24434108adb775422f03e9dc593a87c43b2))

## [@uipath/apollo-react-v3.20.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.19.4...@uipath/apollo-react@3.20.0) (2026-02-06)

### Features

* **apollo-react:** make empty stage node text clickable [MST-6401] ([cfd7055](https://github.com/UiPath/apollo-ui/commit/cfd7055deaca46e7e510253d9978511b213cfd0f))

### Bug Fixes

* **apollo-react:** fix taskMenu's spacing MST-6400 ([75571fc](https://github.com/UiPath/apollo-ui/commit/75571fce9aff82896a2b09bfef93e215cba0694a))

## [@uipath/apollo-react-v3.19.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.19.3...@uipath/apollo-react@3.19.4) (2026-02-06)

### Bug Fixes

* **apollo-react:** add node panel performance ([c3468e8](https://github.com/UiPath/apollo-ui/commit/c3468e8ba7dca33a85370902fcb87f717aef6a98))

## [@uipath/apollo-react-v3.19.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.19.2...@uipath/apollo-react@3.19.3) (2026-02-06)

### Bug Fixes

* **apollo-react:** add ignoreNodeTypes option to resolveCollisions ([5031df7](https://github.com/UiPath/apollo-ui/commit/5031df7b5893d7ba24a24f542c2175114d84362b))

## [@uipath/apollo-react-v3.19.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.19.1...@uipath/apollo-react@3.19.2) (2026-02-05)

### Bug Fixes

* **apollo-react:** ApModal was missing secondary action disable prop ([c344ff3](https://github.com/UiPath/apollo-ui/commit/c344ff3cd66d738b077644149e9c456f5376442a))

## [@uipath/apollo-react-v3.19.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.19.0...@uipath/apollo-react@3.19.1) (2026-02-04)

### Bug Fixes

* **apollo-react:** read toolbar action handler at click time to avoid stale closures ([9eb44d0](https://github.com/UiPath/apollo-ui/commit/9eb44d0bc1c654f39f1598e3250ca0463d009d4c))

## [@uipath/apollo-react-v3.19.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.18.0...@uipath/apollo-react@3.19.0) (2026-02-04)

### Features

* **ap-chat:** render resource tokens in messages [PLT-86355] ([d056b81](https://github.com/UiPath/apollo-ui/commit/d056b81255662297557ba4ba2cf5137189d618e4))

## [@uipath/apollo-react-v3.18.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.17.3...@uipath/apollo-react@3.18.0) (2026-02-04)

### Features

* **ap-chat:** AP variable picker implementation [PLT-94662][PLT-94663] ([39817c5](https://github.com/UiPath/apollo-ui/commit/39817c5f70fc70c586bebaae8bf246deecd86d5c))

### Bug Fixes

* **ap-chat:** address review comments ([cecfa5f](https://github.com/UiPath/apollo-ui/commit/cecfa5ffeed7398212ebcc84c164eb15f5ad1587))
* **ap-chat:** memoize deps to avoid re-renders & fix skeleton loader causing jumpiness ([61a2a58](https://github.com/UiPath/apollo-ui/commit/61a2a584be547ea00679732d999e69c98881eda7))
* **ap-chat:** pagination fixes + storybook support ([bff40a1](https://github.com/UiPath/apollo-ui/commit/bff40a19131277eb018bcad323acbb806bb05a2d))
* **ap-chat:** skeleton loader for search results ([32db063](https://github.com/UiPath/apollo-ui/commit/32db063f43f6a09b5d49cc2d4d512a1ee4492b01))
* **ap-chat:** support for compact mode; add tooltips & enhance chip UX ([d34735a](https://github.com/UiPath/apollo-ui/commit/d34735addba82ddf8d1a08bed4d5c21ed0355423))

## [@uipath/apollo-react-v3.17.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.17.2...@uipath/apollo-react@3.17.3) (2026-02-03)

### Bug Fixes

* **repo:** more codeql issues ([48776f7](https://github.com/UiPath/apollo-ui/commit/48776f71ec3719e937fe8bbaf2e0524ee4d29f24))

## [@uipath/apollo-react-v3.17.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.17.1...@uipath/apollo-react@3.17.2) (2026-02-03)

### Bug Fixes

* **apollo-react:** initialize base node height only after reactFlow measure [MST-6329] ([a964639](https://github.com/UiPath/apollo-ui/commit/a96463990f39610abc68a877d9989d3589759782))

## [@uipath/apollo-react-v3.17.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.17.0...@uipath/apollo-react@3.17.1) (2026-02-03)

### Bug Fixes

* **apollo-react:** integrate NodeRegistryProvider into AgentFlow [AG-708] ([611deed](https://github.com/UiPath/apollo-ui/commit/611deede2dac3cf213bac60e8645b4e1a8479aed))

## [@uipath/apollo-react-v3.17.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.16.0...@uipath/apollo-react@3.17.0) (2026-02-02)

### Features

* **apollo-react:** add Modal Component to PLT-96037 ([444aa3e](https://github.com/UiPath/apollo-ui/commit/444aa3e723a6405e2c166c67e3667d0b90c731ba))

## [@uipath/apollo-react-v3.16.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.15.0...@uipath/apollo-react@3.16.0) (2026-02-02)

### Features

* **apollo-react:** migrate NewBaseNode to BaseNode [AG-708] ([8384581](https://github.com/UiPath/apollo-ui/commit/8384581479df80430969a39be61d820841b1d0bf))

## [@uipath/apollo-react-v3.15.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.14.0...@uipath/apollo-react@3.15.0) (2026-02-02)

### Features

* **apollo-react:** fix bug (#AG-123) ([c89016d](https://github.com/UiPath/apollo-ui/commit/c89016dac3cb5bf7d3aa27304102c67e74bc4d85)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)

## [@uipath/apollo-react-v3.14.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.13.0...@uipath/apollo-react@3.14.0) (2026-01-30)

### Features

* **apollo-react:** 16 (#AG-123) ([50232f6](https://github.com/UiPath/apollo-ui/commit/50232f68c5915925b016e602a0439a6ff236509f)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** 16 (#AG-123) ([db3e310](https://github.com/UiPath/apollo-ui/commit/db3e3109f81dddc6a896596e1364203a7445d351)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** ff (#AG-123) ([56c7ecb](https://github.com/UiPath/apollo-ui/commit/56c7ecb43626fbd92be258de007bd1c48c1fbaee)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hove (#AG-123) ([d13bdfe](https://github.com/UiPath/apollo-ui/commit/d13bdfe692baad731f38ce1032923604c5672cbe)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hover (#AG-123) ([3311d22](https://github.com/UiPath/apollo-ui/commit/3311d2291670597bad0ad66bdacdecc60af16832)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hover (#AG-123) ([ab78570](https://github.com/UiPath/apollo-ui/commit/ab7857070c1bd44ec0eabd2d1d6d17978392c8f0)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hover (#AG-123) ([26e7715](https://github.com/UiPath/apollo-ui/commit/26e771581dd6bfef005d73bf84211544ca2745eb)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hover (#AG-123) ([d4329e9](https://github.com/UiPath/apollo-ui/commit/d4329e9a82c2b5dc7413aaf3cb45beb188d2abb8)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hover (#AG-123) ([4f06b6a](https://github.com/UiPath/apollo-ui/commit/4f06b6a437525362804f07c26ec6526f3b8b3f40)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** hover (#AG-123) ([1fdcfb5](https://github.com/UiPath/apollo-ui/commit/1fdcfb56b6c2bb723d643274766a4b4e1002e642)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** instruction (#AG-123) ([a08d2ce](https://github.com/UiPath/apollo-ui/commit/a08d2ce0784fef1e79c3b65df03b063b1135dbe9)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** instruction (#AG-123) ([2b4fa6d](https://github.com/UiPath/apollo-ui/commit/2b4fa6d654521d971080af819fd1f43d2fea75eb)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** instruction (#AG-123) ([6a35751](https://github.com/UiPath/apollo-ui/commit/6a3575120862d04644c453b7a45ce77d606b36fd)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** instruction (#AG-123) ([14488f5](https://github.com/UiPath/apollo-ui/commit/14488f5666829233f1a4faf6772f09cd9ccc5ad0)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** instruction (#AG-123) ([fcf1e35](https://github.com/UiPath/apollo-ui/commit/fcf1e35ea10563361ab3ae3685ede6339a299c89)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** style (#AG-123) ([0c027e3](https://github.com/UiPath/apollo-ui/commit/0c027e3ba5256a97435de216ba92959f2ac051dd)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** style (#AG-123) ([4b66074](https://github.com/UiPath/apollo-ui/commit/4b66074309f167b5d39dbe155656c788b793edb9)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** styles (#AG-123) ([bcbac46](https://github.com/UiPath/apollo-ui/commit/bcbac460ba9d7167bc86ce042a6bd856734835be)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** test (#AG-123) ([42ce7f1](https://github.com/UiPath/apollo-ui/commit/42ce7f11c2ad2c9f3fedb0de0cfe96000624bfba)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** test (#AG-123) ([36b564e](https://github.com/UiPath/apollo-ui/commit/36b564eadf84116cb69eaf27a33aa476fcb19bc0)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)

## [@uipath/apollo-react-v3.13.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.12.0...@uipath/apollo-react@3.13.0) (2026-01-30)

### Features

* **apollo-react:** add startPointIndicator ([3f509c4](https://github.com/UiPath/apollo-ui/commit/3f509c40458d38d772e16bab1a91449ff32223db))

## [@uipath/apollo-react-v3.12.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.11.0...@uipath/apollo-react@3.12.0) (2026-01-29)

### Features

* **apollo-react:** implement  ApPopover PLT-95438 ([1b80f55](https://github.com/UiPath/apollo-ui/commit/1b80f5513a4b5151e8eabcde0b9e489d69788aaf))

## [@uipath/apollo-react-v3.11.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.10.2...@uipath/apollo-react@3.11.0) (2026-01-29)

### Features

* **apollo-react:** allow collapsing artifact node parents [AG-683] ([55cbb68](https://github.com/UiPath/apollo-ui/commit/55cbb681d8563e6c2881e9d08a35daaabf10022a))
* **apollo-react:** resolve button handles and toolbar icon ([906877b](https://github.com/UiPath/apollo-ui/commit/906877b13810f67dddfdd5013976ab2aa6f44fb1))

### Bug Fixes

* **apollo-react:** fix some typing ([9349d47](https://github.com/UiPath/apollo-ui/commit/9349d47bc724e1813af74c20b9f8b00f09b3da0f))

## [@uipath/apollo-react-v3.10.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.10.1...@uipath/apollo-react@3.10.2) (2026-01-28)

### Bug Fixes

* **apollo-react:** fallback for broken tool image (#AG-699) ([85c6dc0](https://github.com/UiPath/apollo-ui/commit/85c6dc0dcc862e6d74844a21b6c35b5e5e06fcb0)), closes [#AG-699](https://github.com/UiPath/apollo-ui/issues/AG-699)
* **apollo-react:** fallback for broken tool image (#AG-699) ([7f2315b](https://github.com/UiPath/apollo-ui/commit/7f2315bc51ddccd5cd4334059d6c28578ce6810a)), closes [#AG-699](https://github.com/UiPath/apollo-ui/issues/AG-699)

## [@uipath/apollo-react-v3.10.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.10.0...@uipath/apollo-react@3.10.1) (2026-01-28)

### Bug Fixes

* **apollo-react:** delete vertical-rectangle type and support switch with square [MST-6216] ([fd35d36](https://github.com/UiPath/apollo-ui/commit/fd35d36cc922ef813b05b314180107696f56e2c3))

## [@uipath/apollo-react-v3.10.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.9.2...@uipath/apollo-react@3.10.0) (2026-01-27)

### Features

* **ap-chat:** integrate tiptap editor into ap-chat input component [PLT-94661] ([f3e85cd](https://github.com/UiPath/apollo-ui/commit/f3e85cd29f0806edc313141ba578a2ddc051e761))

## [@uipath/apollo-react-v3.9.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.9.1...@uipath/apollo-react@3.9.2) (2026-01-27)

### Bug Fixes

* **apollo-react:** Add connector task type & icon ([e44bb77](https://github.com/UiPath/apollo-ui/commit/e44bb77a953983fac94056dfee735856facc9e43))

## [@uipath/apollo-react-v3.9.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.9.0...@uipath/apollo-react@3.9.1) (2026-01-27)

### Bug Fixes

* **apollo-react:** linting error ([ea090ec](https://github.com/UiPath/apollo-ui/commit/ea090ec78f31fa9c7d75692f9e3286cbf464a236))

## [@uipath/apollo-react-v3.9.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.8.1...@uipath/apollo-react@3.9.0) (2026-01-26)

### Features

* **apollo-react:** implement ApSankeyDiagram ([8bf9185](https://github.com/UiPath/apollo-ui/commit/8bf91850a974bdccc8ce18f64ad82d949cb3785e))
* **apollo-react:** move ApSankey to material directory ([b3444cd](https://github.com/UiPath/apollo-ui/commit/b3444cd76c7a1da938ff41f68631a8536dd285be))
* **apollo-react:** use CSS-in-JS for ApSankeyDiagram ([dc7ab3b](https://github.com/UiPath/apollo-ui/commit/dc7ab3b4513e051bbefb59842ba043daecc441a7))

## [@uipath/apollo-react-v3.8.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.8.0...@uipath/apollo-react@3.8.1) (2026-01-26)

### Bug Fixes

* **apollo-react:** fix icon width for rectangle nodes [AG-704] ([d21f14b](https://github.com/UiPath/apollo-ui/commit/d21f14bb03032309663cf4aa742abbcc3efc2807))

## [@uipath/apollo-react-v3.8.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.7.0...@uipath/apollo-react@3.8.0) (2026-01-24)

### Features

* **apollo-react:** support category nesting and constraint filtering ([f1f7260](https://github.com/UiPath/apollo-ui/commit/f1f7260a95f9fcd12e005b869fd97690bf217a15))

## [@uipath/apollo-react-v3.7.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.6.0...@uipath/apollo-react@3.7.0) (2026-01-24)

### Features

* **apollo-react:** enhance ApTooltip with callback stability and memoization tests ([e5718de](https://github.com/UiPath/apollo-ui/commit/e5718de34e3e0de4171b184c10df227e5dbd68a5))

## [@uipath/apollo-react-v3.6.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.5.0...@uipath/apollo-react@3.6.0) (2026-01-24)

### Features

* **apollo-react:** expose manifest utils ([49f1313](https://github.com/UiPath/apollo-ui/commit/49f1313c9e72c8cc8d033ffca91a2bbe3d3beaba))

## [@uipath/apollo-react-v3.5.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.4.2...@uipath/apollo-react@3.5.0) (2026-01-23)

### Features

* **apollo-react:** enhancements to StickyNoteNode in AgentFlow [AG-696] ([7cf3afa](https://github.com/UiPath/apollo-ui/commit/7cf3afac1e5fcb00a2a7c20b974038bbdf9d813f))

## [@uipath/apollo-react-v3.4.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.4.1...@uipath/apollo-react@3.4.2) (2026-01-23)

### Bug Fixes

* **apollo-react:** add iconSize props to base node data [MST-6056] ([c25d822](https://github.com/UiPath/apollo-ui/commit/c25d82294b5e9daed8f440cc4a487e1da07d9aa9))

## [@uipath/apollo-react-v3.4.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.4.0...@uipath/apollo-react@3.4.1) (2026-01-23)

### Bug Fixes

* **apollo-react:** tooltips for toolbar actions [MST-6245] ([5119ff8](https://github.com/UiPath/apollo-ui/commit/5119ff888527b555071a0c64ba9f16ad359c8b6c))

## [@uipath/apollo-react-v3.4.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.3.2...@uipath/apollo-react@3.4.0) (2026-01-22)

### Features

* **apollo-react:** add delete conversation prehook in ap-chat ([1cac7b3](https://github.com/UiPath/apollo-ui/commit/1cac7b33f7b9e737478e43d035d5a0283e401417))
* **apollo-react:** fix indentation ([5856e07](https://github.com/UiPath/apollo-ui/commit/5856e07d65bd3c9bcb9850ba1328816deae7618b))

## [@uipath/apollo-react-v3.3.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.3.1...@uipath/apollo-react@3.3.2) (2026-01-22)

### Bug Fixes

* **apollo-react:** design updates ([1d4115e](https://github.com/UiPath/apollo-ui/commit/1d4115ebb97ed47170e31e6bd85e954d6ea935f4))

## [@uipath/apollo-react-v3.3.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.3.0...@uipath/apollo-react@3.3.1) (2026-01-22)

### Bug Fixes

* **repo:** audit issues ([7b081a8](https://github.com/UiPath/apollo-ui/commit/7b081a855d5eb192d47f911406f1815aba24ef1d))

## [@uipath/apollo-react-v3.3.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.2.1...@uipath/apollo-react@3.3.0) (2026-01-22)

### Features

* **apollo-react:** add readOnly attribute to stage node props ([468d421](https://github.com/UiPath/apollo-ui/commit/468d421b58719dc6508e0e96b7e7cd50147765fc))

## [@uipath/apollo-react-v3.2.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.2.0...@uipath/apollo-react@3.2.1) (2026-01-21)

### Bug Fixes

* **apollo-react:** HierarchicalCanvas with initial data handling and improved canvas navigation ([f36674f](https://github.com/UiPath/apollo-ui/commit/f36674f00ae859346693872e3f7fcda9050ba58e))

## [@uipath/apollo-react-v3.2.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.1.0...@uipath/apollo-react@3.2.0) (2026-01-21)

### Features

* **apollo-react:** agent flow resource nodes should be symmetrical [AG-673] ([#166](https://github.com/UiPath/apollo-ui/issues/166)) ([9b9f6ef](https://github.com/UiPath/apollo-ui/commit/9b9f6ef3fa3101d5df28ab071a8bd582440bbe57))
* **apollo-react:** btn (#AG-123) ([2071113](https://github.com/UiPath/apollo-ui/commit/2071113d003da2733438264cc2ffd02779b622e4)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** conflict (#AG-123) ([ee01fd3](https://github.com/UiPath/apollo-ui/commit/ee01fd366d80cfc95e51a90be03cf3b44806f4ef)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)

## [@uipath/apollo-react-v3.1.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.0.3...@uipath/apollo-react@3.1.0) (2026-01-20)

### Features

* **apollo-react:** migrated accordion, button accept styles PLT-94897 ([36febbf](https://github.com/UiPath/apollo-ui/commit/36febbffe8028bad1de9b170b7316efedc659743))

## [@uipath/apollo-react-v3.0.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.0.2...@uipath/apollo-react@3.0.3) (2026-01-17)

### Bug Fixes

* **apollo-react:** stage icons ui ([41d8ce6](https://github.com/UiPath/apollo-ui/commit/41d8ce6bac82bbdfbe00c0666421aecb88c4373e))

## [@uipath/apollo-react-v3.0.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.0.1...@uipath/apollo-react@3.0.2) (2026-01-17)

### Bug Fixes

* **apollo-react:** additional fixes ([7165b5f](https://github.com/UiPath/apollo-ui/commit/7165b5f8305a70274be9d24e93da29b00c847c6f))

## [@uipath/apollo-react-v3.0.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@3.0.0...@uipath/apollo-react@3.0.1) (2026-01-17)

### Bug Fixes

* **apollo-react:** address difference from uix-canvas ([139ab9e](https://github.com/UiPath/apollo-ui/commit/139ab9e1ec767d1f7d262e2356ab691253e8727f))

## [@uipath/apollo-react-v3.0.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.11.5...@uipath/apollo-react@3.0.0) (2026-01-16)

### ⚠ BREAKING CHANGES

* **apollo-react:** the base node is now based off the JSON based node manifest

### Features

* **apollo-react:** json schema based canvas [PLT-6044] ([f91764a](https://github.com/UiPath/apollo-ui/commit/f91764a18eeca8f10ba1fc2a4c5452194b870ba0))

### Bug Fixes

* **angular-playground:** change lint to biome ([a712e8a](https://github.com/UiPath/apollo-ui/commit/a712e8a7e6ae7a31fc7567ee36f6565c6ed6df49))

## [2.11.5](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.11.4...@uipath/apollo-react@2.11.5) (2026-01-14)


### Bug Fixes

* **apollo-react:** Show the menu items on more_vert click ([90f153f](https://github.com/UiPath/apollo-ui/commit/90f153f539c869a082ad3afafa51e478050ece75))
* **apollo-react:** Updated StageNode Task styling [MST-5922] ([1cb52e3](https://github.com/UiPath/apollo-ui/commit/1cb52e3cb399d6d013d3f525776453263b900afc))

## [2.11.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.11.3...@uipath/apollo-react@2.11.4) (2026-01-13)


### Bug Fixes

* **apollo-react:** style changes for task drag overlay ([36f179a](https://github.com/UiPath/apollo-ui/commit/36f179ae168609574ed232ffd0ca8e05d1417bec))

## [2.11.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.11.2...@uipath/apollo-react@2.11.3) (2026-01-13)


### Bug Fixes

* **apollo-react:** hideHandles on execution time ([0d4e856](https://github.com/UiPath/apollo-ui/commit/0d4e856dd2c668b6cb1f4f234b4dccc98e8b14fa))

## [2.11.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.11.1...@uipath/apollo-react@2.11.2) (2026-01-13)


### Bug Fixes

* **apollo-react:** allow styles for ap-typography ([c6491ef](https://github.com/UiPath/apollo-ui/commit/c6491effeef7985bf853a510fd804a5cebe93ad7))


### Features

* **apollo-vertex:** persist shell sidebar state in local storage ([0589961](https://github.com/UiPath/apollo-ui/commit/05899616cccb5359e0c1e1ad3aeaa9c5b2944d15))

## [2.11.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.11.0...@uipath/apollo-react@2.11.1) (2026-01-12)


### Bug Fixes

* **apollo-react:** stage node ui bugs ([9f40341](https://github.com/UiPath/apollo-ui/commit/9f4034137d013b6887f9e6f01f2b15d3ff720d40))

# [2.11.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.10.1...@uipath/apollo-react@2.11.0) (2026-01-12)


### Bug Fixes

* **apollo-wind:** honor grid.span on fields and custom components ([5630f35](https://github.com/UiPath/apollo-ui/commit/5630f350b375b5780be5ece39a9a7a9a7403cc79))


### Features

* **apollo-react:** extract task icon types as component [MST-5923] ([74173bb](https://github.com/UiPath/apollo-ui/commit/74173bb204216465abbb22e88793dee5b2308f3f))

## [2.10.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.10.0...@uipath/apollo-react@2.10.1) (2026-01-08)


### Bug Fixes

* **apollo-react:** update zoom in/out icons per figma design ([32e360f](https://github.com/UiPath/apollo-ui/commit/32e360f7162e8e1e2ec8b87bde9fb3f176298147))

# [2.10.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.9.3...@uipath/apollo-react@2.10.0) (2026-01-07)


### Bug Fixes

* **apollo-react:** address pr comments [MST-5311] ([e573b37](https://github.com/UiPath/apollo-ui/commit/e573b377ec205ad7f7343a9dae956f82c38b09ea))
* **apollo-react:** import linting [MST-5311] ([422a80e](https://github.com/UiPath/apollo-ui/commit/422a80e5a9723e24bf24f144f2d096db8a112aee))
* **apollo-react:** prevent duplicate aria labels in tooltip with multiple children ([c9fe882](https://github.com/UiPath/apollo-ui/commit/c9fe882ef5476e374e307fc2d075e6507888f9b8))
* **apollo-react:** resolve mock test module paths [MST-5311] ([64ca7d7](https://github.com/UiPath/apollo-ui/commit/64ca7d72604c99154185075e9962d130eb21448f))
* **apollo-react:** update custom callback to handle multiple new edges [MST-5311] ([792933a](https://github.com/UiPath/apollo-ui/commit/792933a5117bccc43a25299fe18446d89aa7e6ea))


### Features

* **apollo-react:** copy edge toolbar changes from uix [MST-5311] ([121a59b](https://github.com/UiPath/apollo-ui/commit/121a59b7af8e6c1acc53f1f5a85e27c5a41a8f69))

## [2.9.3](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.9.2...@uipath/apollo-react@2.9.3) (2026-01-07)


### Bug Fixes

* **apollo-react:** trigger node uix updates ([91ea3c3](https://github.com/UiPath/apollo-ui/commit/91ea3c34c9437bf2a6d2654939e5810b3e4a226f))

## [2.9.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.9.1...@uipath/apollo-react@2.9.2) (2026-01-07)


### Bug Fixes

* **apollo-react:** small canvas fixes ([1079cf8](https://github.com/UiPath/apollo-ui/commit/1079cf87dcbc90953e44b7514970e2ac8f9267b9))
* **apollo-vertex:** add theme provider to registry json ([8fb3432](https://github.com/UiPath/apollo-ui/commit/8fb3432538d6bd697fa54652786c4c09c2a07e24))

## [2.9.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.9.0...@uipath/apollo-react@2.9.1) (2026-01-06)

# [2.9.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.8.0...@uipath/apollo-react@2.9.0) (2026-01-06)


### Bug Fixes

* **apollo-react:** adapt StageNode props in NodePropertiesPanel stories with StageNodeWrapper ([9a4444c](https://github.com/UiPath/apollo-ui/commit/9a4444c32cce3cbe18e1bac7142de22c608fdf2c))
* **apollo-react:** add additional StageHandle for bottom target position ([94712e9](https://github.com/UiPath/apollo-ui/commit/94712e96c727ad02832dd61211d5e85ff313276d))
* **apollo-react:** add CanvasBackground component for improved background rendering in BaseCanvas ([a5fcccd](https://github.com/UiPath/apollo-ui/commit/a5fcccd003277a658aceeeb2b531879c5026db43))
* **apollo-react:** add connectable props to StageHandle and adjust source handle positioning ([0c12b26](https://github.com/UiPath/apollo-ui/commit/0c12b262b10fe0399f97f4492715ba3eb4fe2642))
* **apollo-react:** add default args for ExecutionStatusIcon story ([e97719e](https://github.com/UiPath/apollo-ui/commit/e97719e7fd06a179dee4fd434a9f25feff0dde94))
* **apollo-react:** add delay to tooltips [MST-4992] ([#93](https://github.com/UiPath/apollo-ui/issues/93)) ([6deadba](https://github.com/UiPath/apollo-ui/commit/6deadba04e391d49c131d50cf3fd303b23e00cd0))
* **apollo-react:** add delay to tooltips [MST-4992] ([#93](https://github.com/UiPath/apollo-ui/issues/93)) ([ad07886](https://github.com/UiPath/apollo-ui/commit/ad07886f409d2841bfe1444bdd144761b7602f77))
* **apollo-react:** add memo for task dragging style props; bug fix for task movement between adjacent parallel groups ([#154](https://github.com/UiPath/apollo-ui/issues/154)) ([a30b92e](https://github.com/UiPath/apollo-ui/commit/a30b92ea503fae57ae637c5a4d9484b675d28124))
* **apollo-react:** add memory handle to agent node and enhance button handle styling with hover effects ([212d6e0](https://github.com/UiPath/apollo-ui/commit/212d6e0506dad66de2f6c970990d8a2891d4a3a0))
* **apollo-react:** add memory to initialSelectedResource (#AG-501) ([#85](https://github.com/UiPath/apollo-ui/issues/85)) ([5a98543](https://github.com/UiPath/apollo-ui/commit/5a9854322e7ddbd0db8f93be6a44857799604859)), closes [#AG-501](https://github.com/UiPath/apollo-ui/issues/AG-501) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** add missing translations in stageNode storybook ([#153](https://github.com/UiPath/apollo-ui/issues/153)) ([47a0cab](https://github.com/UiPath/apollo-ui/commit/47a0cab30f75dbe1cd14118cd707eaaafab46ea4))
* **apollo-react:** add more padding on bottom in suggestion mode ([#107](https://github.com/UiPath/apollo-ui/issues/107)) ([b048da8](https://github.com/UiPath/apollo-ui/commit/b048da8dd7f407e6e1e1e2176721b3d94932c165))
* **apollo-react:** add smart tooltip prop [PLT-92221] ([#123](https://github.com/UiPath/apollo-ui/issues/123)) ([8cd3e10](https://github.com/UiPath/apollo-ui/commit/8cd3e10707ba25069bc5f9971674b63aa68c9bd7))
* **apollo-react:** add smart tooltip prop [PLT-92221] ([#123](https://github.com/UiPath/apollo-ui/issues/123)) ([35c46a2](https://github.com/UiPath/apollo-ui/commit/35c46a279c24805d3fbcd891b69b37e91a708821))
* **apollo-react:** add suggestion group panel height padding [AG-576] ([#128](https://github.com/UiPath/apollo-ui/issues/128)) ([bd5a9ab](https://github.com/UiPath/apollo-ui/commit/bd5a9ab7557f287f8678feacbdf140b9f6f6cd59))
* **apollo-react:** add task should stop propagation from reaching onstageclick ([#114](https://github.com/UiPath/apollo-ui/issues/114)) ([3127441](https://github.com/UiPath/apollo-ui/commit/3127441991ced7578eaf3f8c0e8547ced5d6ce9e))
* **apollo-react:** add version property to NodeOption and update createDefaultData logic ([f1fbc75](https://github.com/UiPath/apollo-ui/commit/f1fbc75a05b2e7755d792361f7174254f094ce7b))
* **apollo-react:** adjust default offset for new node positioning to improve layout ([cc3a26e](https://github.com/UiPath/apollo-ui/commit/cc3a26e0b34b75ac49728f213f0793b6bf054274))
* **apollo-react:** adjust grid spacing and update BaseNode radius ([#7](https://github.com/UiPath/apollo-ui/issues/7)) ([aef925a](https://github.com/UiPath/apollo-ui/commit/aef925a13b9d025ca7765ae6e6e993ed3e67afa7))
* **apollo-react:** adjust StageHandle positioning and dimensions for better layout ([9437c3f](https://github.com/UiPath/apollo-ui/commit/9437c3fadeb7945d963b760ef5be90ce0ca7e410))
* **apollo-react:** agent default layouts (#AG-608) ([#137](https://github.com/UiPath/apollo-ui/issues/137)) ([4cf4a8c](https://github.com/UiPath/apollo-ui/commit/4cf4a8cee147f2e0b2d02ae6857cd948fa430c1d)), closes [#AG-608](https://github.com/UiPath/apollo-ui/issues/AG-608)
* **apollo-react:** allow delete toolbar for memory ([#92](https://github.com/UiPath/apollo-ui/issues/92)) ([88492bc](https://github.com/UiPath/apollo-ui/commit/88492bc98e08b7b7840826e352c15e7880f535ca))
* **apollo-react:** always show agent node handles ([#80](https://github.com/UiPath/apollo-ui/issues/80)) ([1b800fc](https://github.com/UiPath/apollo-ui/commit/1b800fc67e0d4722a422722e5e718c050ec45d9a))
* **apollo-react:** auto layout of context and model edges intertwining [AG-407] ([#46](https://github.com/UiPath/apollo-ui/issues/46)) ([7074b30](https://github.com/UiPath/apollo-ui/commit/7074b3046bb1f5310aa3ee0bd4b79e8a78a7fe5e))
* **apollo-react:** button handle logic for agent node ([#48](https://github.com/UiPath/apollo-ui/issues/48)) ([19d85b1](https://github.com/UiPath/apollo-ui/commit/19d85b15ff7ba78b793bf748ae27bb8b3727a3b9))
* **apollo-react:** button handle styles and positioning on view mode [AG-401] ([#32](https://github.com/UiPath/apollo-ui/issues/32)) ([a94b718](https://github.com/UiPath/apollo-ui/commit/a94b71895d7b8a2b2e8b74fae43eb1af76ff3439))
* **apollo-react:** center (#AG-411) ([#47](https://github.com/UiPath/apollo-ui/issues/47)) ([e2cfbed](https://github.com/UiPath/apollo-ui/commit/e2cfbedb30296116ef32b62121b2d2a834c5fa08)), closes [#AG-411](https://github.com/UiPath/apollo-ui/issues/AG-411)
* **apollo-react:** change execution status to message [MST-4426] ([#40](https://github.com/UiPath/apollo-ui/issues/40)) ([3c98040](https://github.com/UiPath/apollo-ui/commit/3c980403b41436bd553a79f2af7cea609745ab82))
* **apollo-react:** clean up stories and remove code duplication, add storybook-utils ([#142](https://github.com/UiPath/apollo-ui/issues/142)) ([62ae761](https://github.com/UiPath/apollo-ui/commit/62ae761e06a3ff0beb58ee7f3932abe270058ccc))
* **apollo-react:** cleanup node types registry ([2b877c2](https://github.com/UiPath/apollo-ui/commit/2b877c22430b0e965ffc2c4295031247a17b2b83))
* **apollo-react:** color for reworked duration ([#38](https://github.com/UiPath/apollo-ui/issues/38)) ([937b628](https://github.com/UiPath/apollo-ui/commit/937b628aef11f2b2b9e34ef5d9a662fda08b25fc))
* **apollo-react:** comment ([#56](https://github.com/UiPath/apollo-ui/issues/56)) ([ce914e3](https://github.com/UiPath/apollo-ui/commit/ce914e3d5da7e3c9bae1251b5dbbe8e6a735c48e))
* **apollo-react:** create default data by subtype ([690cf9c](https://github.com/UiPath/apollo-ui/commit/690cf9c7d216790135ad3ae9fa799a4c2b0405b2))
* **apollo-react:** creating virtual nodes by default instead of checking everytime (#AG-123) ([#129](https://github.com/UiPath/apollo-ui/issues/129)) ([3f2329e](https://github.com/UiPath/apollo-ui/commit/3f2329ea73d567765a759d8d5c66445263157ee3)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** deduplicate utilities functions in UIX (#AG-444) ([#60](https://github.com/UiPath/apollo-ui/issues/60)) ([955a026](https://github.com/UiPath/apollo-ui/commit/955a026421f414f20e10156bdcac251d83f8be8b)), closes [#AG-444](https://github.com/UiPath/apollo-ui/issues/AG-444)
* **apollo-react:** delete old agent/resource nodes in uix-platform (#AG-385) ([#50](https://github.com/UiPath/apollo-ui/issues/50)) ([fff372f](https://github.com/UiPath/apollo-ui/commit/fff372fac7ae94b8adc4b313f150fdbf0c47c26b)), closes [#AG-385](https://github.com/UiPath/apollo-ui/issues/AG-385)
* **apollo-react:** delete old agent/resource nodes in uix-platform (#AG-385) ([#50](https://github.com/UiPath/apollo-ui/issues/50)) ([9334505](https://github.com/UiPath/apollo-ui/commit/93345059ebd0915b71ce337f176ca39f525c42f5)), closes [#AG-385](https://github.com/UiPath/apollo-ui/issues/AG-385)
* **apollo-react:** disable context menu in read only scenarios [MST-4592] ([#51](https://github.com/UiPath/apollo-ui/issues/51)) ([49810fb](https://github.com/UiPath/apollo-ui/commit/49810fb37c83825b7927050061de4612bc62fe9e))
* **apollo-react:** don't props drill suggestion group handler ([#95](https://github.com/UiPath/apollo-ui/issues/95)) ([48cc6e3](https://github.com/UiPath/apollo-ui/commit/48cc6e355690cdcfee7c1e2511a7d94b69aeabe6))
* **apollo-react:** enhance BaseCanvas with background toggle, conditional notches, connection events, and hierarchical canvas ([37ce6ac](https://github.com/UiPath/apollo-ui/commit/37ce6ac843820b8e53a63c949fa8c1c0e75ddf48))
* **apollo-react:** enhance BaseCanvas with background toggle, conditional notches, connection events, and hierarchical canvas ([742dc15](https://github.com/UiPath/apollo-ui/commit/742dc15b6ec965870152dcd14ab189998ba10354))
* **apollo-react:** enhance NodeContextMenu interaction and update StageNode stories with menu items ([48cc2dd](https://github.com/UiPath/apollo-ui/commit/48cc2dde4543c5b102ca788c41b6f3a7fc8e8fe9))
* **apollo-react:** error message on hover for stage task [MST-4765] ([#79](https://github.com/UiPath/apollo-ui/issues/79)) ([c2f8768](https://github.com/UiPath/apollo-ui/commit/c2f876823d3e9f2cd8051636283f2c9631b67d9b))
* **apollo-react:** export Edges component in index.ts ([#148](https://github.com/UiPath/apollo-ui/issues/148)) ([0c830d8](https://github.com/UiPath/apollo-ui/commit/0c830d828e89d5d6bee525f8418e5c43905cb107))
* **apollo-react:** export TriggerNode component from index ([dd42f13](https://github.com/UiPath/apollo-ui/commit/dd42f134f272e17b00db318233cf4b919a07db6c))
* **apollo-react:** extend AgentFlowNode and AgentFlowResourceNode types to include extent property ([10af9ce](https://github.com/UiPath/apollo-ui/commit/10af9ce492604686fe52f0747d8133637234a123))
* **apollo-react:** filter memory before adding virtual spacing nodes [AG-531] ([#98](https://github.com/UiPath/apollo-ui/issues/98)) ([f187909](https://github.com/UiPath/apollo-ui/commit/f18790987177b4203f0a2422fb75a01c9869383c))
* **apollo-react:** fit view is too large when no escalation (AG-421) ([#54](https://github.com/UiPath/apollo-ui/issues/54)) ([8706f4d](https://github.com/UiPath/apollo-ui/commit/8706f4d8d14c5ad6d1cea1f09f729280dedbc725))
* **apollo-react:** fitview and autolayout should consider timeline player ([#89](https://github.com/UiPath/apollo-ui/issues/89)) ([ad79769](https://github.com/UiPath/apollo-ui/commit/ad79769d14bb3b3e10375fdfed038642df8706ca)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** fix panning and fit view behavior (#AG-468) ([#65](https://github.com/UiPath/apollo-ui/issues/65)) ([cac7f91](https://github.com/UiPath/apollo-ui/commit/cac7f91e8b40fef5d4a6f37debf6aceb2332df4e)), closes [#AG-468](https://github.com/UiPath/apollo-ui/issues/AG-468)
* **apollo-react:** format ([51ce206](https://github.com/UiPath/apollo-ui/commit/51ce206fb0d255705750dba0af1890ba6361cf6e))
* **apollo-react:** format issue ([30003c8](https://github.com/UiPath/apollo-ui/commit/30003c881cb9d4cd076d12e746228be0c97e208f))
* **apollo-react:** format label display in StageNode component for improved readability ([573170b](https://github.com/UiPath/apollo-ui/commit/573170b778b00073fc9073521b3f26e7f7a5551d))
* **apollo-react:** hide guardrail icon if no guardrails applied [AG-463] ([#62](https://github.com/UiPath/apollo-ui/issues/62)) ([ab35832](https://github.com/UiPath/apollo-ui/commit/ab35832a23223ad1d184976f05748fb868c63b8b))
* **apollo-react:** hide memory nodes, edges, and button handles based of FF props [AG-531] ([#97](https://github.com/UiPath/apollo-ui/issues/97)) ([c43336b](https://github.com/UiPath/apollo-ui/commit/c43336b77e289feebe4cf437dc2ba9ace46a5106))
* **apollo-react:** hide task label scrollbars ([#15](https://github.com/UiPath/apollo-ui/issues/15)) ([837bba9](https://github.com/UiPath/apollo-ui/commit/837bba944537e0c3e273209dc13c1545b4d01e08))
* **apollo-react:** import (#AG-123) ([#43](https://github.com/UiPath/apollo-ui/issues/43)) ([10b4c63](https://github.com/UiPath/apollo-ui/commit/10b4c63bfba2d6a8060370c0caa1c04fb92c0ad0)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** import route(#AG-123) ([#35](https://github.com/UiPath/apollo-ui/issues/35)) ([d709efa](https://github.com/UiPath/apollo-ui/commit/d709efa29651a0af4e3fee2d871170946b501802)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** improve basenode performance, re-renders ([#157](https://github.com/UiPath/apollo-ui/issues/157)) ([d97fa5b](https://github.com/UiPath/apollo-ui/commit/d97fa5bd6e1f7f7f1baae4f56db73e551c1dabd7))
* **apollo-react:** improve StageTitleInput width calculation for multi-language text [MST-5126] ([#111](https://github.com/UiPath/apollo-ui/issues/111)) ([8337532](https://github.com/UiPath/apollo-ui/commit/8337532f81974369c4048c7bf141683c4e1e3ae4))
* **apollo-react:** make CanvasBackgroundProps properties optional ([94226d8](https://github.com/UiPath/apollo-ui/commit/94226d899df2fca0e53941159f78ed9fa6e452b6))
* **apollo-react:** make stage task menu options context sensitive [MST-4536] ([#49](https://github.com/UiPath/apollo-ui/issues/49)) ([5a04fd9](https://github.com/UiPath/apollo-ui/commit/5a04fd97afd668dcd11b76eb848e0b7a0f1fa825))
* **apollo-react:** make useNodeTypeRegistry optional ([b6b2aa3](https://github.com/UiPath/apollo-ui/commit/b6b2aa33b536f643d8b347c1afa7e2523513a2f3))
* **apollo-react:** memo handle configurations in StageNode component ([#144](https://github.com/UiPath/apollo-ui/issues/144)) ([685a672](https://github.com/UiPath/apollo-ui/commit/685a67245166a47aa1142d5ecbaa620e841d08d8))
* **apollo-react:** minimize data object and not have display info in the data (#AG-394) ([#23](https://github.com/UiPath/apollo-ui/issues/23)) ([27a7db8](https://github.com/UiPath/apollo-ui/commit/27a7db802dd3bb8ffe21dde6446873133fd3198b)), closes [#AG-394](https://github.com/UiPath/apollo-ui/issues/AG-394) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372)
* **apollo-react:** move Escalations node from above to below center agent node ([#87](https://github.com/UiPath/apollo-ui/issues/87)) ([8347220](https://github.com/UiPath/apollo-ui/commit/8347220769625a5300a4ec69017fc6ad1861487f)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** node types for getUiPathData in definition ([7637123](https://github.com/UiPath/apollo-ui/commit/7637123ece0c84d4008dfb0698a531375061d561))
* **apollo-react:** on click health score (#AG-123) ([#108](https://github.com/UiPath/apollo-ui/issues/108)) ([2ff579b](https://github.com/UiPath/apollo-ui/commit/2ff579b69aeb01b2209709eb7c303d4abfbb357c)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** pass all nodes in view ([#67](https://github.com/UiPath/apollo-ui/issues/67)) ([49f7194](https://github.com/UiPath/apollo-ui/commit/49f7194dda4bfaa0fd5166b392425803eb876a22))
* **apollo-react:** pass missing draggable props (#AG-597) ([#134](https://github.com/UiPath/apollo-ui/issues/134)) ([7e07ea4](https://github.com/UiPath/apollo-ui/commit/7e07ea44c49f31b57a1a64c43b15e86ad2c3878e)), closes [#AG-597](https://github.com/UiPath/apollo-ui/issues/AG-597) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** performance for onNodesChange handler ([#99](https://github.com/UiPath/apollo-ui/issues/99)) ([d1530a1](https://github.com/UiPath/apollo-ui/commit/d1530a16fc63448f1bdceee05d61e5b04392ae40))
* **apollo-react:** placement of preview node on connect end [MST-5310] ([#136](https://github.com/UiPath/apollo-ui/issues/136)) ([fbb678d](https://github.com/UiPath/apollo-ui/commit/fbb678ddc095ed327ef9ecb715a9de5d0845193e))
* **apollo-react:** preserve nav state when initialItems change [MST-5363] ([#133](https://github.com/UiPath/apollo-ui/issues/133)) ([c303c18](https://github.com/UiPath/apollo-ui/commit/c303c187ac7fcb508f92607426b40a454e40f3ea))
* **apollo-react:** refactorings in stage node [MST-4450] ([#37](https://github.com/UiPath/apollo-ui/issues/37)) ([4ea0b8b](https://github.com/UiPath/apollo-ui/commit/4ea0b8bbd9d0dc322712241673c042906b487885))
* **apollo-react:** remove extra leading + in add task button label ([#117](https://github.com/UiPath/apollo-ui/issues/117)) ([c8d4a3e](https://github.com/UiPath/apollo-ui/commit/c8d4a3e39acc4ef449dba3bb41ea4d7dbc937e36))
* **apollo-react:** remove jittery UI while selecting task [MST-5205] ([#122](https://github.com/UiPath/apollo-ui/issues/122)) ([251fd59](https://github.com/UiPath/apollo-ui/commit/251fd596d570d1d0ccf1e99471b93bc0c5252e35))
* **apollo-react:** remove model node and add health score (#AG-480) ([#78](https://github.com/UiPath/apollo-ui/issues/78)) ([96ec7ef](https://github.com/UiPath/apollo-ui/commit/96ec7effc366a8b1764ad6af21424a73bb16d379)), closes [#AG-480](https://github.com/UiPath/apollo-ui/issues/AG-480)
* **apollo-react:** remove model node and add health score (#AG-480) ([#78](https://github.com/UiPath/apollo-ui/issues/78)) ([23d62db](https://github.com/UiPath/apollo-ui/commit/23d62db354f80e290bfdd9177ca22ed3179f7465)), closes [#AG-480](https://github.com/UiPath/apollo-ui/issues/AG-480)
* **apollo-react:** remove the redundant handle when moving up and down (#AG-123) ([#143](https://github.com/UiPath/apollo-ui/issues/143)) ([bab7765](https://github.com/UiPath/apollo-ui/commit/bab77657951b5f0834f7d174f78c84f230b7b3b2)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** remove unused argTypes from StageNode stories ([1472d69](https://github.com/UiPath/apollo-ui/commit/1472d69f2768c792e73d7fc731cb254fdb37300d))
* **apollo-react:** rename stage from property panel [MST-4615] ([#57](https://github.com/UiPath/apollo-ui/issues/57)) ([29426fc](https://github.com/UiPath/apollo-ui/commit/29426fcbe17b063d40c4902e6b33983da42b057f))
* **apollo-react:** replace hardcoded grid size with constant for consistency in BaseCanvas ([3b6ede1](https://github.com/UiPath/apollo-ui/commit/3b6ede11fd90ba9f980ea14f11d0b957c77a91c4))
* **apollo-react:** reset item state when prop changes ([#110](https://github.com/UiPath/apollo-ui/issues/110)) ([b7303f1](https://github.com/UiPath/apollo-ui/commit/b7303f1da811863ad81c560aaf387ce3acf7d418))
* **apollo-react:** revert stage status to icon instead of text [MST-4769] ([#73](https://github.com/UiPath/apollo-ui/issues/73)) ([573f623](https://github.com/UiPath/apollo-ui/commit/573f62329c6d08dc7d8125a74f62e005dae26f9f))
* **apollo-react:** right click ([#58](https://github.com/UiPath/apollo-ui/issues/58)) ([494ae3d](https://github.com/UiPath/apollo-ui/commit/494ae3ddb1eb221a866c92e5dd6cb5342d8bcda6))
* **apollo-react:** selection on debug mode ([8c77862](https://github.com/UiPath/apollo-ui/commit/8c7786230265f2e23fa9527f6ee9dcb11eaf9959))
* **apollo-react:** set first init animate duration instantly (#AG-123) ([#139](https://github.com/UiPath/apollo-ui/issues/139)) ([97cc78d](https://github.com/UiPath/apollo-ui/commit/97cc78decb5bfd6f92fe9b62dc95e9900f584adf)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** some fix for timeline player ([#42](https://github.com/UiPath/apollo-ui/issues/42)) ([faef9df](https://github.com/UiPath/apollo-ui/commit/faef9df918f693fee66422108ea6eff5138b68ca)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** stage name shouldn't be editable in execution [MST-4452] ([#39](https://github.com/UiPath/apollo-ui/issues/39)) ([349c665](https://github.com/UiPath/apollo-ui/commit/349c665872587ff7dcc15da8903078705758eebb))
* **apollo-react:** stage node handles not correct ids ([#76](https://github.com/UiPath/apollo-ui/issues/76)) ([a10028d](https://github.com/UiPath/apollo-ui/commit/a10028d0c07f5c0f417910670d1a44794a821239))
* **apollo-react:** stage node retry count ([#13](https://github.com/UiPath/apollo-ui/issues/13)) ([4714979](https://github.com/UiPath/apollo-ui/commit/47149793dc953b290de3401c89098a11df86f937))
* **apollo-react:** stage node styling fixes and new stage clicked func ([#109](https://github.com/UiPath/apollo-ui/issues/109)) ([5eab16c](https://github.com/UiPath/apollo-ui/commit/5eab16c4511c844fffcac9a71c8277d2c82fb75c))
* **apollo-react:** stage task toolbox typing and backwards compatibility [MST-000] ([#116](https://github.com/UiPath/apollo-ui/issues/116)) ([4dc68c8](https://github.com/UiPath/apollo-ui/commit/4dc68c85137b2583786100d44fb73d0b194a3cef))
* **apollo-react:** stage title dynamic width [MST-4755] ([#69](https://github.com/UiPath/apollo-ui/issues/69)) ([ff70a4c](https://github.com/UiPath/apollo-ui/commit/ff70a4c534be1c1f2158204cc49920bea20921a9))
* **apollo-react:** timeline player overlap and fit to view should not adjust zooming level ([#115](https://github.com/UiPath/apollo-ui/issues/115)) ([28a1b08](https://github.com/UiPath/apollo-ui/commit/28a1b08f64e34b9744acb00a780ea7517f46c116)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** timelineplayer styles and storybook ([#44](https://github.com/UiPath/apollo-ui/issues/44)) ([5be5c79](https://github.com/UiPath/apollo-ui/commit/5be5c792c85471648100de13028f92d3cccae60b))
* **apollo-react:** top (#AG-123) ([#141](https://github.com/UiPath/apollo-ui/issues/141)) ([e1fcc17](https://github.com/UiPath/apollo-ui/commit/e1fcc17f072399f293dd1cae697b0bbe86c9c0ad)), closes [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** trigger node now uses correct handle element ([#102](https://github.com/UiPath/apollo-ui/issues/102)) ([8cc4fa5](https://github.com/UiPath/apollo-ui/commit/8cc4fa52d0fd5c979849c1817988475936aa6ba2))
* **apollo-react:** update BaseCanvas background styles and add offset to background component ([7a58832](https://github.com/UiPath/apollo-ui/commit/7a5883265ac103db360b4493b629a80915b5a2d7))
* **apollo-react:** update border-radius calculation and allow custom icon in AddNodePreview ([eae0113](https://github.com/UiPath/apollo-ui/commit/eae0113fc53c0c9f61d8031576c6790e51e7d889))
* **apollo-react:** update ButtonHandle tests to include nodeId prop and improve Handle mock ([58f54d6](https://github.com/UiPath/apollo-ui/commit/58f54d6601a572d82182fc0fb540f90544335de3))
* **apollo-react:** update colors to use --uix-canvas colors ([#151](https://github.com/UiPath/apollo-ui/issues/151)) ([8d5796d](https://github.com/UiPath/apollo-ui/commit/8d5796deb572a5791002188efabf36576a0d09d8))
* **apollo-react:** update default offset for new node positioning to provide more space ([cd99d95](https://github.com/UiPath/apollo-ui/commit/cd99d952e83e6e6f992fdb48fc740f0898f07bd5))
* **apollo-react:** update icon to match fusion ([117897f](https://github.com/UiPath/apollo-ui/commit/117897f27d383b7a762c54ae4bb789ad847f5e45))
* **apollo-react:** update IconContainer styles for improved appearance ([21f6b63](https://github.com/UiPath/apollo-ui/commit/21f6b630ffd355572eabcd66bf4f66fc5f0ca11a))
* **apollo-react:** update import path for Edge and Node types from @xyflow/react, redo package-lock ([b46faf4](https://github.com/UiPath/apollo-ui/commit/b46faf4e37587be554ab66b043c49b1c750b68ad))
* **apollo-react:** update import paths for @uipath/uix packages ([fb67fa0](https://github.com/UiPath/apollo-ui/commit/fb67fa0ff060e5616778a692a5a5f3f1b68e657c))
* **apollo-react:** update import paths for @uipath/uix packages ([618f19c](https://github.com/UiPath/apollo-ui/commit/618f19cfa0323100ad34f7920845502dfaacf6cb))
* **apollo-react:** update imports from @xyflow/react to @uipath/uix/xyflow/react ([85a8425](https://github.com/UiPath/apollo-ui/commit/85a84259e049be1c25c4d0f4d88ab6a741f5e5bc))
* **apollo-react:** update logic to prevent moving label on nodes with bottom button handles ([#150](https://github.com/UiPath/apollo-ui/issues/150)) ([52f909b](https://github.com/UiPath/apollo-ui/commit/52f909b1d0ba705b0c7f09679051777a55838987))
* **apollo-react:** update padding in stage node [MST-4399] ([#26](https://github.com/UiPath/apollo-ui/issues/26)) ([f7a3130](https://github.com/UiPath/apollo-ui/commit/f7a31309ea7ae7ec01edf04d8683f05f45e1fbd1))
* **apollo-react:** update preview node and edge identifiers for consistency across components ([18d14b4](https://github.com/UiPath/apollo-ui/commit/18d14b4765e0fbfe54b8cec009ca8937a885f8a0))
* **apollo-react:** update stage node test id ([#120](https://github.com/UiPath/apollo-ui/issues/120)) ([265f2d9](https://github.com/UiPath/apollo-ui/commit/265f2d9137f96381d7eec72c9fbbd8c7ec617715))
* **apollo-react:** update styled component props for consistency in StageHandle and ButtonHandle ([c8ae140](https://github.com/UiPath/apollo-ui/commit/c8ae140d627de311bf6366c55849ba6a49c72790))
* **apollo-react:** update StyledHandle to correctly forward props for better styling control ([58ec000](https://github.com/UiPath/apollo-ui/commit/58ec0007a4469705c64666256e4a5a90eec44819))
* **apollo-react:** update TriggerNode component and stories for responsive sizing ([57fcfed](https://github.com/UiPath/apollo-ui/commit/57fcfedb83ee13ba3f71c3bf71c8a2cde4b0a8a4))
* **apollo-react:** updates categories to have icon and description ([#125](https://github.com/UiPath/apollo-ui/issues/125)) ([0dd3b0a](https://github.com/UiPath/apollo-ui/commit/0dd3b0a5d29f7093d9a84e6248680b4e60817636))
* **apollo-react:** use click event for pane context menu [AG-591] ([7d60c98](https://github.com/UiPath/apollo-ui/commit/7d60c984adb722254d28651925a09d51a6a5bace))
* **apollo-react:** use correct import for core module in new components ([#105](https://github.com/UiPath/apollo-ui/issues/105)) ([811855f](https://github.com/UiPath/apollo-ui/commit/811855ff37b00e3d79ef77592c768757953d09c1))
* **apollo-react:** use index in mapped JSX key ([#77](https://github.com/UiPath/apollo-ui/issues/77)) ([21a5230](https://github.com/UiPath/apollo-ui/commit/21a523022ff14556aea8276004a7dd2a50252bb0))
* **apollo-react:** use newBaseNode ([#52](https://github.com/UiPath/apollo-ui/issues/52)) ([66eaebd](https://github.com/UiPath/apollo-ui/commit/66eaebdb4fb2b886a8c8086986e61f64533de55f))
* **apollo-wind:** radix wrapper components now properly forward refs ([c32b7ea](https://github.com/UiPath/apollo-ui/commit/c32b7ea246ac7871c5dcd19e67e644c209cd6b91))
* **apollo-wind:** remove devtools, and clean up some renames + lint ([fd0ec9b](https://github.com/UiPath/apollo-ui/commit/fd0ec9b1defe5f0bf3374490dd4a46e37108fee0))


### Features

* **apollo-react:** Add AgentNode and StageNode components with associated types and styles ([479765c](https://github.com/UiPath/apollo-ui/commit/479765c416cf52a8a8cd9a2cebd6a6169e2cc00a))
* **apollo-react:** add ArtifactNode component with circular shape and handle configurations ([5d37f9d](https://github.com/UiPath/apollo-ui/commit/5d37f9de1be1997149109bdd6ec584c6a7396523))
* **apollo-react:** add autopilot support via suggestions on canvas [AG-332][AG-333][AG-352] ([#88](https://github.com/UiPath/apollo-ui/issues/88)) ([9849b5a](https://github.com/UiPath/apollo-ui/commit/9849b5a8efc0ae227e83bea7bb44b8dbd0df49cb))
* **apollo-react:** add button handle for agent memory [AG-488] ([#72](https://github.com/UiPath/apollo-ui/issues/72)) ([00d294f](https://github.com/UiPath/apollo-ui/commit/00d294f7399f0d109a48a32982a9278dcb5a6fa8))
* **apollo-react:** add canvas components to project ([e38ba75](https://github.com/UiPath/apollo-ui/commit/e38ba7531a6740ff1f416a430006d43455154bb4))
* **apollo-react:** add coded agent flow (#AG-388) ([#21](https://github.com/UiPath/apollo-ui/issues/21)) ([4f26ff8](https://github.com/UiPath/apollo-ui/commit/4f26ff8c3891d77ea7d1250eb543ec8d2ce2a7c8)), closes [#AG-388](https://github.com/UiPath/apollo-ui/issues/AG-388) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393)
* **apollo-react:** add data transform icon ([ecd9f98](https://github.com/UiPath/apollo-ui/commit/ecd9f988872cf636bf52ae51ba9f87adca3adb70))
* **apollo-react:** add default edge configuration and enhance edge selection UI in BaseCanvas stories ([925bc0b](https://github.com/UiPath/apollo-ui/commit/925bc0b85c7428402105f4f0717434117a0b352f))
* **apollo-react:** add Grid and Stack layout components with responsive properties ([49bfbec](https://github.com/UiPath/apollo-ui/commit/49bfbec3562fd737de6255f7f3c0b58c99a5bcd5))
* **apollo-react:** add Grid and Stack layout components with responsive properties ([ac37b4d](https://github.com/UiPath/apollo-ui/commit/ac37b4dd35001ea5482b023cf0fd34f93cc7fb17))
* **apollo-react:** add load-attachments tool [PC-3261] ([#126](https://github.com/UiPath/apollo-ui/issues/126)) ([8df5c78](https://github.com/UiPath/apollo-ui/commit/8df5c78c23a2090f57c5cb1002980ff654793170))
* **apollo-react:** add memory node and edge [AG-466] ([#61](https://github.com/UiPath/apollo-ui/issues/61)) ([0ea5324](https://github.com/UiPath/apollo-ui/commit/0ea53242c73cc4a588b63b80651d77b3d58a54c6))
* **apollo-react:** add memory node and edge [AG-466] ([#61](https://github.com/UiPath/apollo-ui/issues/61)) ([512a02b](https://github.com/UiPath/apollo-ui/commit/512a02bf7e530fb46235e43df9598f6aeb4f5e2e))
* **apollo-react:** add more icons ([eaf9b16](https://github.com/UiPath/apollo-ui/commit/eaf9b169f34150570b3c4ca2e4a9b7c8c247c7a9))
* **apollo-react:** add new icons (AgentProject, ControlFlowIcon, DecisionIcon, SwitchIcon) and update index export ([fce1b02](https://github.com/UiPath/apollo-ui/commit/fce1b02c2f957b3f4c7e39becb24970eca043912))
* **apollo-react:** add new icons (AgentProject, ControlFlowIcon, DecisionIcon, SwitchIcon) and update index export ([c9719ab](https://github.com/UiPath/apollo-ui/commit/c9719ab9425d68d5288a124d2f9214cb669a0932))
* **apollo-react:** add new node element type for user cancelled. [MST-4869] ([#82](https://github.com/UiPath/apollo-ui/issues/82)) ([f7202f8](https://github.com/UiPath/apollo-ui/commit/f7202f816d7a6ceda3b5830d35b96e8b641fda1c))
* **apollo-react:** add new project icons and update index exports ([56be067](https://github.com/UiPath/apollo-ui/commit/56be0674eff70f74c8e9da512dd306dcf9bdd276))
* **apollo-react:** Add NodePropertiesPanel component for node configuration ([40f78f6](https://github.com/UiPath/apollo-ui/commit/40f78f6bb75a4022a9dbbbe9dcef4013aa01e034))
* **apollo-react:** Add NodePropertiesPanel component for node configuration ([cbd4200](https://github.com/UiPath/apollo-ui/commit/cbd42005b618bc35e50ade6ca7b17adc94aef42b))
* **apollo-react:** add onselectionchange and getuipathdata ([f717939](https://github.com/UiPath/apollo-ui/commit/f7179391b83a4d98ac5863d077a10b6b8aeebd34))
* **apollo-react:** add onTaskClick handler for stage tasks ([#14](https://github.com/UiPath/apollo-ui/issues/14)) ([2103025](https://github.com/UiPath/apollo-ui/commit/2103025ecc1c58da61fd37fe0fe8bc87953a931d))
* **apollo-react:** add organize functionality for agent flow [AG-591] ([068d461](https://github.com/UiPath/apollo-ui/commit/068d461f531824825446424c506fce7828f43171))
* **apollo-react:** add placeholder node to canvas [AG-471] ([#96](https://github.com/UiPath/apollo-ui/issues/96)) ([800d373](https://github.com/UiPath/apollo-ui/commit/800d3737ac347707ee4acba67a486a52a6f91230))
* **apollo-react:** add pre hook for setting new node and edge overrides ([#158](https://github.com/UiPath/apollo-ui/issues/158)) ([1e94923](https://github.com/UiPath/apollo-ui/commit/1e949236ebaaf8cc94a4648d13093dc170b30dd3))
* **apollo-react:** add script task icon ([4233842](https://github.com/UiPath/apollo-ui/commit/42338429989f632ed21251a0a922e7d47da0122f))
* **apollo-react:** add smart handles for opt-in and poc for collapsible node ([#146](https://github.com/UiPath/apollo-ui/issues/146)) ([c0e4361](https://github.com/UiPath/apollo-ui/commit/c0e4361198b8d2229370fffa8d57a1a82b589589))
* **apollo-react:** add StageNode, StageEdge, and StageConnectionEdge components with connection handles and customizable edges ([a1d7427](https://github.com/UiPath/apollo-ui/commit/a1d7427c7e03314af52e2a59d933de598f222dc7))
* **apollo-react:** add Sticky Note Node component with markdown support ([#68](https://github.com/UiPath/apollo-ui/issues/68)) ([5ee94f2](https://github.com/UiPath/apollo-ui/commit/5ee94f24e12b22fbad580a07d20c2dc9d80dc2f0))
* **apollo-react:** add sticky note support to agent flow [AG-482] ([f3032e6](https://github.com/UiPath/apollo-ui/commit/f3032e6051be22d323afa20474d381589d91ddef))
* **apollo-react:** add timeline player (#AG-393) ([#29](https://github.com/UiPath/apollo-ui/issues/29)) ([dee2f0c](https://github.com/UiPath/apollo-ui/commit/dee2f0c24bc7251652ecc593983cb0c875a48adf)), closes [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393)
* **apollo-react:** add timeline player (#AG-393) ([#29](https://github.com/UiPath/apollo-ui/issues/29)) ([6411e74](https://github.com/UiPath/apollo-ui/commit/6411e741956cfec9978e4b76d74c449a9d23f6a8)), closes [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393) [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393)
* **apollo-react:** add tooltip support for resource node name and adornments [AG-483] ([#70](https://github.com/UiPath/apollo-ui/issues/70)) ([f98a1d6](https://github.com/UiPath/apollo-ui/commit/f98a1d6a12117df4613fdc76c6e0e554aa3d6330))
* **apollo-react:** add transform icons ([5e27569](https://github.com/UiPath/apollo-ui/commit/5e27569619314ef693373e703ea9c8f633d7181c))
* **apollo-react:** add TriggerNode component with styles and stories ([1ab15fb](https://github.com/UiPath/apollo-ui/commit/1ab15fb0f31882bddddcfdabfce5d93711ee45bf))
* **apollo-react:** add WithBaseNodes story and enhance StickyNoteNode styles ([#104](https://github.com/UiPath/apollo-ui/issues/104)) ([6a7a254](https://github.com/UiPath/apollo-ui/commit/6a7a254ab529569d6cad8e208eb8608ff0b8b6c9))
* **apollo-react:** added NodeToolbar component with toolbar actions and dropdown functionality ([#36](https://github.com/UiPath/apollo-ui/issues/36)) ([98d8c8e](https://github.com/UiPath/apollo-ui/commit/98d8c8e7de7df57261df7893addc2d52157fe4f1))
* **apollo-react:** adds hook for exporting canvas nodes ([#159](https://github.com/UiPath/apollo-ui/issues/159)) ([14a6233](https://github.com/UiPath/apollo-ui/commit/14a6233c824c4cd9ca9b601a0a3ca0dd4aae7dbc))
* **apollo-react:** allow direct importing of xyflow styles in canvas components [AG-395] ([#22](https://github.com/UiPath/apollo-ui/issues/22)) ([07a6cde](https://github.com/UiPath/apollo-ui/commit/07a6cde56883befe800bdecccab7bdcfe4a94791))
* **apollo-react:** allow disabling of nodes [AG-371] ([#55](https://github.com/UiPath/apollo-ui/issues/55)) ([793b5d0](https://github.com/UiPath/apollo-ui/commit/793b5d0169ae2654c4d1cdb3d436fdaf5bf2ff67))
* **apollo-react:** bundles xyflow in the lib ([#27](https://github.com/UiPath/apollo-ui/issues/27)) ([237df1a](https://github.com/UiPath/apollo-ui/commit/237df1a76b887656858d59f148052afd9e47ee2f))
* **apollo-react:** bundles xyflow in the lib ([#27](https://github.com/UiPath/apollo-ui/issues/27)) ([1af7a8e](https://github.com/UiPath/apollo-ui/commit/1af7a8e1c5849eb91dfc43d174f967d11e50305a))
* **apollo-react:** bundles xyflow in the lib ([#27](https://github.com/UiPath/apollo-ui/issues/27)) ([a3f0c93](https://github.com/UiPath/apollo-ui/commit/a3f0c9397f4f4d7a57ff3a0eaf8b7c53936a60f6))
* **apollo-react:** change trigger node border to 1px ([#10](https://github.com/UiPath/apollo-ui/issues/10)) ([209d2e5](https://github.com/UiPath/apollo-ui/commit/209d2e56e635906d8be378a242e210ff4530e343))
* **apollo-react:** dragging behavior for agent node and resources nodes (#AG-351) ([#127](https://github.com/UiPath/apollo-ui/issues/127)) ([26116a1](https://github.com/UiPath/apollo-ui/commit/26116a13cf890bc022bf45d4d5f3e80fcc1e9966)), closes [#AG-351](https://github.com/UiPath/apollo-ui/issues/AG-351) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123) [#AG-123](https://github.com/UiPath/apollo-ui/issues/AG-123)
* **apollo-react:** enable children for agent flow canvas ([5113a36](https://github.com/UiPath/apollo-ui/commit/5113a36be9556086d2b41d15abccfdf8dd13d768))
* **apollo-react:** enhance AddNodeManager with custom panel support and improve icon handling ([38e3e54](https://github.com/UiPath/apollo-ui/commit/38e3e54ca1784a1b7c758d0cb3850ac46a05a138))
* **apollo-react:** enhance BaseNode and ExecutionStatusIcon components with dynamic height and improved icon rendering ([#24](https://github.com/UiPath/apollo-ui/issues/24)) ([0945a0f](https://github.com/UiPath/apollo-ui/commit/0945a0f3098dc8e7ab5cd405eac83c9a029d76fd))
* **apollo-react:** enhance BaseNode component with customizable dimensions and styles ([758534f](https://github.com/UiPath/apollo-ui/commit/758534f9f0147a36646673b3105c90025af4e2b3))
* **apollo-react:** enhance BaseNode component with dynamic handle visibility and interaction support ([0fb1343](https://github.com/UiPath/apollo-ui/commit/0fb13430b8eda85d329be6ec1b56c43e85aa74bb))
* **apollo-react:** enhance HierarchicalCanvas with animated transitions and mini canvas navigator ([#66](https://github.com/UiPath/apollo-ui/issues/66)) ([f92b606](https://github.com/UiPath/apollo-ui/commit/f92b606182552dd49a83b8d1cef7546eef235a1a))
* **apollo-react:** enhance node and edge management with improved inspector and positioning logic ([202972c](https://github.com/UiPath/apollo-ui/commit/202972c3f997ee1175e0691b10f526e6f49f8ce9))
* **apollo-react:** enhance StageNode component with task icons and exception handling ([7ec61dd](https://github.com/UiPath/apollo-ui/commit/7ec61ddf8a22da4f5deda4df8e74228778ef8f2d))
* **apollo-react:** export (#AG-393) ([#34](https://github.com/UiPath/apollo-ui/issues/34)) ([e49385b](https://github.com/UiPath/apollo-ui/commit/e49385bc62f667cbfd6103ffbe515f0c4a6be022)), closes [#AG-393](https://github.com/UiPath/apollo-ui/issues/AG-393)
* **apollo-react:** export agent canvas ([#18](https://github.com/UiPath/apollo-ui/issues/18)) ([bfcc65f](https://github.com/UiPath/apollo-ui/commit/bfcc65f5eace7d12f6f4999a96c4dff4863f3301))
* **apollo-react:** Implement AddNodePanel component with styles, types, and preview functionality ([8d997cc](https://github.com/UiPath/apollo-ui/commit/8d997cca04c77344c5279e00e0011637ef787aee))
* **apollo-react:** Implement AddNodePanel component with styles, types, and preview functionality ([21b02fe](https://github.com/UiPath/apollo-ui/commit/21b02feed0579e59e785dc0d1245d1edf2dec318))
* **apollo-react:** Implement AddNodePanel component with styles, types, and preview functionality ([f1f76c1](https://github.com/UiPath/apollo-ui/commit/f1f76c111b2dc13c56b1ae7895e0d9ae868b2a09))
* **apollo-react:** implement ButtonHandles component with customizable handles and interactions ([d5687df](https://github.com/UiPath/apollo-ui/commit/d5687df18b85c5a30bc9f0c3c459f1bef5304f77))
* **apollo-react:** implement CanvasEventBus for type-safe global event handling and add related hooks ([1584b19](https://github.com/UiPath/apollo-ui/commit/1584b19d0f06d9a9eb0193bbd9693f90e4196738))
* **apollo-react:** implement Node Registry and Node Types ([09654ea](https://github.com/UiPath/apollo-ui/commit/09654ea0fcd899c781d0c18a62a082c67850f73b))
* **apollo-react:** implement Node Registry and Node Types ([3d96fbe](https://github.com/UiPath/apollo-ui/commit/3d96fbe05e51f3525bc28810d9d975b49f334a7d))
* **apollo-react:** implement NodeContextMenu for enhanced node interactions and context actions ([fe197de](https://github.com/UiPath/apollo-ui/commit/fe197de338ee61da35545bf75c43b230070c8d23))
* **apollo-react:** localize agent button handles [AG-402] ([#41](https://github.com/UiPath/apollo-ui/issues/41)) ([f6de350](https://github.com/UiPath/apollo-ui/commit/f6de350f5f92a4693a4f31a93d8bbf11e4bd0051))
* **apollo-react:** loop node [MST-4838] ([#118](https://github.com/UiPath/apollo-ui/issues/118)) ([205864c](https://github.com/UiPath/apollo-ui/commit/205864c3bd039b7f7ab749b655bd71d169a06517))
* **apollo-react:** loop node [MST-4838] ([#118](https://github.com/UiPath/apollo-ui/issues/118)) ([968b1d2](https://github.com/UiPath/apollo-ui/commit/968b1d2de7413a7b5963676e68b4ea856de92654))
* **apollo-react:** merge remaining overrides from apollo ([9633023](https://github.com/UiPath/apollo-ui/commit/9633023b59b81074c21bc733bdada204ef0bcc96))
* **apollo-react:** migrate Toolbox component from PO [MST-4947] ([#94](https://github.com/UiPath/apollo-ui/issues/94)) ([28086b3](https://github.com/UiPath/apollo-ui/commit/28086b34e81d04455fd786617c78248f63ab8e53))
* **apollo-react:** migrate Toolbox component from PO [MST-4947] ([#94](https://github.com/UiPath/apollo-ui/issues/94)) ([caa0178](https://github.com/UiPath/apollo-ui/commit/caa017829c638132d44e880ab8e16ae07f529a8e))
* **apollo-react:** migrate Toolbox component from PO [MST-4947] ([#94](https://github.com/UiPath/apollo-ui/issues/94)) ([7208604](https://github.com/UiPath/apollo-ui/commit/7208604ac25833885550de830a18f6350800156e))
* **apollo-react:** modified StickyNoteNode to improve color handling and styling, including alpha transparency for backgrounds ([#145](https://github.com/UiPath/apollo-ui/issues/145)) ([58f4afa](https://github.com/UiPath/apollo-ui/commit/58f4afadefcc73dc85f3c13c3c2ec127b62131a4))
* **apollo-react:** new built-in tool icons ([#162](https://github.com/UiPath/apollo-ui/issues/162)) ([9f42107](https://github.com/UiPath/apollo-ui/commit/9f4210776238e317db5ae5ae7cd658f93fda3449))
* **apollo-react:** new selected state for a task in a stage ([#101](https://github.com/UiPath/apollo-ui/issues/101)) ([bbf0fdb](https://github.com/UiPath/apollo-ui/commit/bbf0fdb92c7c639472b5f1a04543e32e999a0fae))
* **apollo-react:** node label editing ([f86503a](https://github.com/UiPath/apollo-ui/commit/f86503acd0882a76d90a94f4cb7f84d8c74d0f93))
* **apollo-react:** pass mode into toolbar [MST-000] ([#121](https://github.com/UiPath/apollo-ui/issues/121)) ([7694310](https://github.com/UiPath/apollo-ui/commit/76943109af30f19932dfe3a1f247e080ccccd43a))
* **apollo-react:** placeholder node enhancements [AG-548] ([#124](https://github.com/UiPath/apollo-ui/issues/124)) ([79bcb05](https://github.com/UiPath/apollo-ui/commit/79bcb05c9257a47b16f12a3fabbb3ee1c60455aa))
* **apollo-react:** port over agents canvas [AG-330] ([#4](https://github.com/UiPath/apollo-ui/issues/4)) ([8ed0304](https://github.com/UiPath/apollo-ui/commit/8ed030432736be1e9fc4eacc7595c2fa5f8418c7))
* **apollo-react:** port over agents canvas [AG-330] ([#4](https://github.com/UiPath/apollo-ui/issues/4)) ([717eef6](https://github.com/UiPath/apollo-ui/commit/717eef65f9f3af8dcd20c63755afdd790fea2d98))
* **apollo-react:** Refactor AddNodePanel and BaseNode components ([7e7b065](https://github.com/UiPath/apollo-ui/commit/7e7b06555d23ff731cc3128e226af798ef4379dd))
* **apollo-react:** rename memory to memorySpace [AG-534] ([#100](https://github.com/UiPath/apollo-ui/issues/100)) ([466589c](https://github.com/UiPath/apollo-ui/commit/466589c41f90d8899a51821de100af6c4fe6976c))
* **apollo-react:** reposition Panel to bottom-left in DefaultStory for improved layout ([8606180](https://github.com/UiPath/apollo-ui/commit/86061802c9082ac4e3c6c6abca183140abb90733))
* **apollo-react:** reusable hook for adding node on connect end [MST-5310] ([#135](https://github.com/UiPath/apollo-ui/issues/135)) ([4bbf402](https://github.com/UiPath/apollo-ui/commit/4bbf402a8d753d8f318fe3daa62eb4fb171dc25d))
* **apollo-react:** show guardrails icon on model node [AG-470] ([#64](https://github.com/UiPath/apollo-ui/issues/64)) ([2113aba](https://github.com/UiPath/apollo-ui/commit/2113aba021d762527cad8eff374f3b33c324e51a))
* **apollo-react:** show mcp icon and execution status highlighting on agent flow nodes ([#30](https://github.com/UiPath/apollo-ui/issues/30)) ([f936853](https://github.com/UiPath/apollo-ui/commit/f93685388e99125998712599ff348966f077a6b0))
* **apollo-react:** show mcp icon and execution status highlighting on agent flow nodes ([#30](https://github.com/UiPath/apollo-ui/issues/30)) ([dbcc829](https://github.com/UiPath/apollo-ui/commit/dbcc829a4b8458762e9c05d9d988b5aaac22dbe7))
* **apollo-react:** show spinner on nodes when processing suggestions ([#103](https://github.com/UiPath/apollo-ui/issues/103)) ([e4f585c](https://github.com/UiPath/apollo-ui/commit/e4f585c09ec26a98b85db251270135e2fa6ff25d))
* **apollo-react:** simplify add node panel and enhance search functionality ([#3](https://github.com/UiPath/apollo-ui/issues/3)) ([53d22ec](https://github.com/UiPath/apollo-ui/commit/53d22ec0a4df3be2cbb3c57bb855c91e8a01264c))
* **apollo-react:** smartly position handles on the nearest grid gap space ([#140](https://github.com/UiPath/apollo-ui/issues/140)) ([9ec72e4](https://github.com/UiPath/apollo-ui/commit/9ec72e43809036fccfeb8876e4a19492d215c2d8))
* **apollo-react:** smartly position handles on the nearest grid gap space ([#140](https://github.com/UiPath/apollo-ui/issues/140)) ([f92a0b7](https://github.com/UiPath/apollo-ui/commit/f92a0b782b0cd76effa961f1fe52225a10d564d2))
* **apollo-react:** stage handles positioned properly now, add offsets for stage handles [MST-4392] ([#28](https://github.com/UiPath/apollo-ui/issues/28)) ([af46be5](https://github.com/UiPath/apollo-ui/commit/af46be5c797d38e119f9f703da0784d8dcdf8067))
* **apollo-react:** stage node sla/escalation icons can now be colored if hit ([#75](https://github.com/UiPath/apollo-ui/issues/75)) ([e15d189](https://github.com/UiPath/apollo-ui/commit/e15d1894c96495efe63dfea924afa24ff66ba4cb))
* **apollo-react:** support detailed node execution state ([b7ceedb](https://github.com/UiPath/apollo-ui/commit/b7ceedbd58d75243691df8eea9bec21152130e87))
* **apollo-react:** support rearranging tasks within a stage from canvas [MST-4273] ([#149](https://github.com/UiPath/apollo-ui/issues/149)) ([ae871e8](https://github.com/UiPath/apollo-ui/commit/ae871e8a4db760265717aa8517297925f421255b))
* **apollo-react:** support rearranging tasks within a stage from canvas [MST-4273] ([#149](https://github.com/UiPath/apollo-ui/issues/149)) ([76a780a](https://github.com/UiPath/apollo-ui/commit/76a780a4698ca46af59adfb50e79761a78369047))
* **apollo-react:** swap context and escalation positions [AG-404] ([#33](https://github.com/UiPath/apollo-ui/issues/33)) ([403ddaf](https://github.com/UiPath/apollo-ui/commit/403ddaf0756e77b7baebcbacd6778942e059d0df))
* **apollo-react:** temp icon fix ([b37157c](https://github.com/UiPath/apollo-ui/commit/b37157cbf03c903b3bb2b0e72bb245d25fb55f6a))
* **apollo-react:** timelineplayer cursor ([#45](https://github.com/UiPath/apollo-ui/issues/45)) ([aeb1dd1](https://github.com/UiPath/apollo-ui/commit/aeb1dd16871320e085f449977208e2e672e5eda7))
* **apollo-react:** toolbar action pinning, toggling, colors ([#152](https://github.com/UiPath/apollo-ui/issues/152)) ([a74ebec](https://github.com/UiPath/apollo-ui/commit/a74ebec548064f2247a196754a44d06897e89a13))
* **apollo-react:** toolbar action pinning, toggling, colors ([#152](https://github.com/UiPath/apollo-ui/issues/152)) ([fab5130](https://github.com/UiPath/apollo-ui/commit/fab51308a5040fbb20f3a136b80e615cfe2cd8fc))
* **apollo-react:** update Agent node [AG-372][AG-373][AG-377] ([#8](https://github.com/UiPath/apollo-ui/issues/8)) ([ab17d3a](https://github.com/UiPath/apollo-ui/commit/ab17d3a4548e9d91c4b6e626834347d7c2dd44db)), closes [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#9](https://github.com/UiPath/apollo-ui/issues/9) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372) [#AG-372](https://github.com/UiPath/apollo-ui/issues/AG-372)
* **apollo-react:** update and localize canvas position control icons [AG-657] ([#147](https://github.com/UiPath/apollo-ui/issues/147)) ([14e75f4](https://github.com/UiPath/apollo-ui/commit/14e75f420cca03be742c5877b257a39f84a49ba8))
* **apollo-react:** update and localize canvas position control icons [AG-657] ([#147](https://github.com/UiPath/apollo-ui/issues/147)) ([8f008d7](https://github.com/UiPath/apollo-ui/commit/8f008d7a732a4523036715ac5a540a4a8d374320))
* **apollo-react:** update color variables to use new uix-canvas theme and updated preview node creation ([#138](https://github.com/UiPath/apollo-ui/issues/138)) ([68094d7](https://github.com/UiPath/apollo-ui/commit/68094d738dbdffaf1b8270758e951cc5f520988f))
* **apollo-react:** update ESLint configuration and scripts for improved linting and type checking ([44381dc](https://github.com/UiPath/apollo-ui/commit/44381dcbdf86a1b6a52ac8bf4d05b6dd2caed08f))
* **apollo-react:** update ESLint configuration and scripts for improved linting and type checking ([f66ecbb](https://github.com/UiPath/apollo-ui/commit/f66ecbb6437f0d05ca3d8c2b3aa801728aac48a5))
* **apollo-react:** update menu options on canvas [MST-4271] ([#17](https://github.com/UiPath/apollo-ui/issues/17)) ([50fd8f9](https://github.com/UiPath/apollo-ui/commit/50fd8f942089107d723b28eaa489fdce9aae7927))
* **apollo-react:** update satage ui in flow design time ([e7204a4](https://github.com/UiPath/apollo-ui/commit/e7204a4abb9a4142bc67babb65b88c065023db37))
* **apollo-react:** update stage add task [MST-5138] ([#106](https://github.com/UiPath/apollo-ui/issues/106)) ([6da8103](https://github.com/UiPath/apollo-ui/commit/6da8103276b75d33d8424e044a08edd449da5a32))
* **apollo-react:** update stage rendering and props ([3521a84](https://github.com/UiPath/apollo-ui/commit/3521a84fbe27abce4f378d3d41062231b54d7da1))
* **apollo-react:** update stage rendering and props ([12a43b6](https://github.com/UiPath/apollo-ui/commit/12a43b6ab8ae81c8bf59cb0aa5e8a9153a22d3ae))
* **apollo-react:** updated sla breached colors and properties ([#81](https://github.com/UiPath/apollo-ui/issues/81)) ([0c094f8](https://github.com/UiPath/apollo-ui/commit/0c094f8e3810fd423ba5007702fdd941a3ec40ae))
* **apollo-react:** updates to case management nodes ui ([#16](https://github.com/UiPath/apollo-ui/issues/16)) ([c35d134](https://github.com/UiPath/apollo-ui/commit/c35d134fae93afaec1545805a5496e5192434ed0))
* **apollo-react:** updates to stage node ui to match latest designs ([#12](https://github.com/UiPath/apollo-ui/issues/12)) ([80a3c9b](https://github.com/UiPath/apollo-ui/commit/80a3c9baa9f1ccf4086939073e07457152c59df8))
* **apollo-react:** use NodeToolBar instead of NodeContextMenu [AG-419] ([#53](https://github.com/UiPath/apollo-ui/issues/53)) ([0e170f0](https://github.com/UiPath/apollo-ui/commit/0e170f0295b6429b41b089cf2b2756d95b49be4e))
* **apollo-react:** use same icon mapping from agent builder for tools only [AG-469] ([#74](https://github.com/UiPath/apollo-ui/issues/74)) ([13c1d73](https://github.com/UiPath/apollo-ui/commit/13c1d73ad009f52bc0d5b400d85e4405639c34da))
* **apollo-react:** use xyflow style css instead of base css ([#25](https://github.com/UiPath/apollo-ui/issues/25)) ([8f079d9](https://github.com/UiPath/apollo-ui/commit/8f079d905715ff862928e27a420d0f28fdb4743d))

# [2.8.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.7.1...@uipath/apollo-react@2.8.0) (2025-12-30)


### Bug Fixes

* **apollo-wind:** release conditions ([ce72652](https://github.com/UiPath/apollo-ui/commit/ce72652cbd20ca32945189e7054a7ad4496399e1))


### Features

* **apollo-react:** add ApButton and also new width variant ([085f513](https://github.com/UiPath/apollo-ui/commit/085f5136bd8fbb4e447788dffe1af9548be2ea22))

## [2.7.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.7.0...@uipath/apollo-react@2.7.1) (2025-12-24)


### Bug Fixes

* **apollo-wind:** add .npmrc file and update component styles for Accordion, DatePicker, and Slider ([ee27a62](https://github.com/UiPath/apollo-ui/commit/ee27a62de627d6fa44913db04d362646f4f912d7))
* **apollo-wind:** add cursor pointer to interactive UI components for better accessibility ([f9f6cbb](https://github.com/UiPath/apollo-ui/commit/f9f6cbb8cc565ddb58a8a4e64f358cdb78eefd2f))
* **apollo-wind:** add custom field components and corresponding stories for MetadataForm ([142c4be](https://github.com/UiPath/apollo-ui/commit/142c4bef497fb686c8d4a7824f1e6ad6424d7d39))
* **apollo-wind:** add more template examples ([59dd639](https://github.com/UiPath/apollo-ui/commit/59dd6396b488a8ce3338abcab03f66367e7f8d3f))
* **apollo-wind:** add release pipeline ([c2c3e17](https://github.com/UiPath/apollo-ui/commit/c2c3e17c648fe07e3a388dba5537a94d0a7e56de))
* **apollo-wind:** add source directive for JavaScript and TypeScript files in globals.css ([6f5a3a8](https://github.com/UiPath/apollo-ui/commit/6f5a3a815a8f3adb9d45f37691848b3805945382))
* **apollo-wind:** clean up theme styles and remove unused CSS files ([e47eab9](https://github.com/UiPath/apollo-ui/commit/e47eab922027434189beb7c5c78be0e8e8c8626c))
* **apollo-wind:** correct destructive color mappings and apply background styles to body ([c53a2d9](https://github.com/UiPath/apollo-ui/commit/c53a2d9397ddbb0e4dac6fde0b7f902098c62f7a))
* **apollo-wind:** fix format ([12f850b](https://github.com/UiPath/apollo-ui/commit/12f850be5cb629a8cd8697883ade560bc41c188d))
* **apollo-wind:** improved organization and layout of foundation ([58d1b95](https://github.com/UiPath/apollo-ui/commit/58d1b95c6d196838f4f50c3a1c2ba8148bd52931))
* **apollo-wind:** lint clean up ([0ebcc13](https://github.com/UiPath/apollo-ui/commit/0ebcc13cb497434b45853b16c90ec3cc81561d94))
* **apollo-wind:** release tokens ([23d7541](https://github.com/UiPath/apollo-ui/commit/23d7541a2f6597cee75bdcc8739eb448d8906b41))
* **apollo-wind:** remove unused imports in flow-editor-layout example ([aeb3cd2](https://github.com/UiPath/apollo-ui/commit/aeb3cd2c9a7d82f093396df7ba79e9b0dde9efdf))
* **apollo-wind:** rename templates to be examples ([2ee47ba](https://github.com/UiPath/apollo-ui/commit/2ee47ba4f5974e216046758f3335ce6ffa7bcf42))
* **apollo-wind:** set defaults for theme and variant in storybook ([4ac5c0c](https://github.com/UiPath/apollo-ui/commit/4ac5c0cf51fafffa865ba366b483a3480f74267a))
* **apollo-wind:** stepper bad layout ([c908cad](https://github.com/UiPath/apollo-ui/commit/c908cad685e81ea7deca5199e45887b47977b4d8))
* **apollo-wind:** storybook ([b446729](https://github.com/UiPath/apollo-ui/commit/b4467297baead13752c63c623df763e96952087f))
* **apollo-wind:** trigger release ([#2](https://github.com/UiPath/apollo-ui/issues/2)) ([f6e3a03](https://github.com/UiPath/apollo-ui/commit/f6e3a03ac369ae8f8409de8a0ca92d7e5f26c630))
* **apollo-wind:** update component categories from 'Forms' to 'Core' in story files ([ceb86d9](https://github.com/UiPath/apollo-ui/commit/ceb86d9866f192564049fb074905ba92e9cf3dd1))
* **apollo-wind:** update component gallery ([d8ecd30](https://github.com/UiPath/apollo-ui/commit/d8ecd30a484910a0342964808faa7409f3bd9443))
* **apollo-wind:** update data table sort button ([3c340b8](https://github.com/UiPath/apollo-ui/commit/3c340b8401f42708602a43304c34c147d17feb57))
* **apollo-wind:** update lock file ([2f0b039](https://github.com/UiPath/apollo-ui/commit/2f0b0396f1ee31565108f4b5103647feadcce213))
* **apollo-wind:** update registry ([3d21d98](https://github.com/UiPath/apollo-ui/commit/3d21d9873cc3ba55c878feb82b15611907cce18a))
* **apollo-wind:** update Select and Textarea components for improved styling and responsiveness; enhance Vite config to conditionally copy Tailwind CSS ([a89c104](https://github.com/UiPath/apollo-ui/commit/a89c10478395053da11dd97afcc10e1ee1133d7b))
* **apollo-wind:** update stories to use Row and Column layout controls ([8625d95](https://github.com/UiPath/apollo-ui/commit/8625d951b4278cad86f2e028557555931245d5de))
* **apollo-wind:** update Tailwind CSS integration and add consumer styles copying ([4da5566](https://github.com/UiPath/apollo-ui/commit/4da5566fa214b4adc766292a837514f02982ae00))
* **apollo-wind:** update version to 1.12.2 and correct tailwind.css path ([97ad8ef](https://github.com/UiPath/apollo-ui/commit/97ad8ef2df2e11bc2538c0a4f2bb5cdd524c3bdc))
* **apollo-wind:** update version to 1.12.3 and remove unused semantic and shadcn color styles ([cb55d9c](https://github.com/UiPath/apollo-ui/commit/cb55d9c4faeff2632ffc24ac7fde2bb53261fe97))


### Features

* **apollo-wind:** add AI Consumer Guide documentation for @uipath/wind design system ([9338639](https://github.com/UiPath/apollo-ui/commit/9338639f4c98e82c40e4249f9bc3aa7268817a0d))
* **apollo-wind:** add AI Consumer Guide documentation for @uipath/wind design system ([e6ff3dd](https://github.com/UiPath/apollo-ui/commit/e6ff3dd2fda9081aa06f4cb90b9da9b2456831ae))
* **apollo-wind:** add ButtonGroup component with various configurations and stories ([2985ad1](https://github.com/UiPath/apollo-ui/commit/2985ad1e6f1119069e0eb117ceb21b297f945e9b))
* **apollo-wind:** add CanvasModeToolbar and CanvasPublishToolbar stories with new components ([90c45e2](https://github.com/UiPath/apollo-ui/commit/90c45e2395e2c11d7aa3981ec1f43c77bc948b70))
* **apollo-wind:** add component gallery stories and enhance grid layout styles ([02bd1a4](https://github.com/UiPath/apollo-ui/commit/02bd1a4a249c77804683b3a7708656fb3d3ad894))
* **apollo-wind:** add component gallery stories and enhance grid layout styles ([0f7a056](https://github.com/UiPath/apollo-ui/commit/0f7a0568394df564298af4aad553ea6dec2a63c4))
* **apollo-wind:** add drawer, spinner controls ([21ca134](https://github.com/UiPath/apollo-ui/commit/21ca13494ae09efc35b720e81f7219a1b6475421))
* **apollo-wind:** add explicit secret ([#1](https://github.com/UiPath/apollo-ui/issues/1)) ([244dbfe](https://github.com/UiPath/apollo-ui/commit/244dbfe3b6608d977847b0376f9575a003536309))
* **apollo-wind:** add field visibility determination and schema serialization tests ([5391f4e](https://github.com/UiPath/apollo-ui/commit/5391f4ed73b06c8987e54329be54121402e3ac23))
* **apollo-wind:** add FlowStartExample component with process options and recent projects display ([42955cc](https://github.com/UiPath/apollo-ui/commit/42955cca5125ae2f126792d87c22d0e5c3153004))
* **apollo-wind:** add Grid, Column, and Row components with responsive layout capabilities ([65efe2e](https://github.com/UiPath/apollo-ui/commit/65efe2e27592c29e9bb9726e39618753bc3122bd))
* **apollo-wind:** Add Localization Guide and enhance accessibility in UI components ([4aba3e9](https://github.com/UiPath/apollo-ui/commit/4aba3e9ba75d16a4f3e750b8c437601d4010c3c3))
* **apollo-wind:** Add Localization Guide and enhance accessibility in UI components ([4f8d63c](https://github.com/UiPath/apollo-ui/commit/4f8d63c22712bd66a36cb8a414723dc24c73023a))
* **apollo-wind:** add some more template ideas ([5b114cc](https://github.com/UiPath/apollo-ui/commit/5b114cc9203ece128dde311dd40ba93b18a233cf))
* **apollo-wind:** enhance ResizableHandle styles and add new background utilities in tailwind.css ([61990f9](https://github.com/UiPath/apollo-ui/commit/61990f9b5aaca3f5d5426a6db78aff59ddcbf23e))
* **apollo-wind:** enhance Slider component to support multiple thumbs based on value or defaultValue ([2aa4034](https://github.com/UiPath/apollo-ui/commit/2aa403403b3a0e3ea5355b5d74e4f982e8eaf4bc))
* **apollo-wind:** implement DateTimePicker component and add stories for usage examples ([7cbddff](https://github.com/UiPath/apollo-ui/commit/7cbddff8e7578225d861bfc0cecf45474e2cf6ab))
* **apollo-wind:** implement forms engine ([884cc16](https://github.com/UiPath/apollo-ui/commit/884cc16bec477f7cdf3b0ff49a59378b7121ebd0))
* **apollo-wind:** implement forms engine ([ad8ba87](https://github.com/UiPath/apollo-ui/commit/ad8ba87e08fe8ff10bce4014395881fd0ed5ab50))
* **apollo-wind:** Initial commit ([e4fb085](https://github.com/UiPath/apollo-ui/commit/e4fb085e0888a7f070d45b98fcc7b4c6cb9b0feb))
* **apollo-wind:** Initial commit ([627f26b](https://github.com/UiPath/apollo-ui/commit/627f26b6161f5507b6f1cbef536f527690fede1f))
* **apollo-wind:** Initial commit ([067f34c](https://github.com/UiPath/apollo-ui/commit/067f34c59f42da737a14e4b7c99b9b1c29c88f7c))
* **apollo-wind:** make uipath theme be default, consolidate styles ([216f9a4](https://github.com/UiPath/apollo-ui/commit/216f9a47474b3e759192741dc80fb08466d4f248))
* **apollo-wind:** reorganize files, and update package exports ([0cc3ce2](https://github.com/UiPath/apollo-ui/commit/0cc3ce2c92144959e1581b2e7b9151418414c7a0))
* **apollo-wind:** update data table features ([d405c34](https://github.com/UiPath/apollo-ui/commit/d405c347659818ac96745390f960928a1b675673))
* **apollo-wind:** update linter, infra ([2124775](https://github.com/UiPath/apollo-ui/commit/21247756185afad19066b8b6f9c2e532b72b4bb3))
* **apollo-wind:** update readme ([f26e4cf](https://github.com/UiPath/apollo-ui/commit/f26e4cf41af36f4a77d23742477fde1eb581f5a3))
* **apollo-wind:** update Switch component styles and add FlowEditorLayout example stories ([63fa621](https://github.com/UiPath/apollo-ui/commit/63fa6215e9c805844661105d6d0137ed9dce69e7))
* **apollo-wind:** update to consume apollo-core colors ([de470b7](https://github.com/UiPath/apollo-ui/commit/de470b76a1bfe31739fc965a7aa8387237f1b52a))
* **apollo-wind:** update to consume apollo-core colors ([c969868](https://github.com/UiPath/apollo-ui/commit/c96986808bf900f1d5a9ffd2002d126eb9a92842))

# [2.7.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.6.1...@uipath/apollo-react@2.7.0) (2025-12-23)


### Bug Fixes

* **apollo-core:** adding jp and kr glyphs to package ([a295a44](https://github.com/UiPath/apollo-ui/commit/a295a444f22c00f524549d28063cebe3e3bf62c9))
* **apollo-core:** adding jp and kr glyphs to package ([7a9738e](https://github.com/UiPath/apollo-ui/commit/7a9738eb80d79c3b3230190a59685b0b0296590a))
* **apollo-core:** adding new splittings for JP, KR and SC ([16b9c42](https://github.com/UiPath/apollo-ui/commit/16b9c42302703da303c327f317efd91583b13d5f))
* **apollo-core:** adding new splittings for JP, KR and SC ([ee1ef3a](https://github.com/UiPath/apollo-ui/commit/ee1ef3abadfbe04c4e895f4f9cc86ee7a4cf2311))
* **apollo-core:** adding new splittings for JP, KR and SC ([6c6aa80](https://github.com/UiPath/apollo-ui/commit/6c6aa8044890095b410d2f81311278c7bf6db396))
* **apollo-core:** adding new splittings for JP, KR and SC ([c865757](https://github.com/UiPath/apollo-ui/commit/c865757abbd6e43d08a4147fecc6d82a81fcd11d))
* **apollo-core:** adding new splittings for JP, KR and SC ([646afed](https://github.com/UiPath/apollo-ui/commit/646afeda21e08756bbda005a8f2b0b62064b5eb7))
* **apollo-core:** adding new splittings for JP, KR and SC ([c021efd](https://github.com/UiPath/apollo-ui/commit/c021efdc229b29c13f6cfe4341e32381d9c9a9e3))
* **apollo-core:** change font display to swap [CNCTT-5083] ([#1188](https://github.com/UiPath/apollo-ui/issues/1188)) ([b6b89e1](https://github.com/UiPath/apollo-ui/commit/b6b89e1ba2565ad90740b775f784d0e4c6730047))
* **apollo-core:** fixing the icons for apollo-fonts [DSGN-1767][DSGN-1766] ([#212](https://github.com/UiPath/apollo-ui/issues/212)) ([3447266](https://github.com/UiPath/apollo-ui/commit/3447266807af89f8bd2c68427ab6c95159bf6b0f))
* **apollo-core:** fixing the icons for apollo-fonts [DSGN-1767][DSGN-1766] ([#212](https://github.com/UiPath/apollo-ui/issues/212)) ([e7609a1](https://github.com/UiPath/apollo-ui/commit/e7609a1a02e48ddbd400697ed03034451946ffb9))
* **apollo-core:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([6dadf78](https://github.com/UiPath/apollo-ui/commit/6dadf7867cc2e891c6033bdc5479aef3fdb55a60))
* **apollo-core:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([cbf3c63](https://github.com/UiPath/apollo-ui/commit/cbf3c633732a4a80b679e37fe832df9030428ba4))
* **apollo-core:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([6561220](https://github.com/UiPath/apollo-ui/commit/6561220984d26a14146592df743d04de332c701e))
* **apollo-core:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([952d1ac](https://github.com/UiPath/apollo-ui/commit/952d1ac11e185f2b16d96f5aea55fc22df2b5ff1))
* **apollo-core:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([79c654f](https://github.com/UiPath/apollo-ui/commit/79c654f20af5e39cb3795a4271345f5108bdcc09))
* **apollo-core:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([3826588](https://github.com/UiPath/apollo-ui/commit/382658876da64d3a21eec469ea65d735e2b9058f))
* **apollo-core:** revert icon styling ([#3198](https://github.com/UiPath/apollo-ui/issues/3198)) ([d793f28](https://github.com/UiPath/apollo-ui/commit/d793f280f7d576bf0f9a5f2b89f9c97ee5ab79b0))
* **apollo-core:** revert icon styling ([#3198](https://github.com/UiPath/apollo-ui/issues/3198)) ([05ac5ed](https://github.com/UiPath/apollo-ui/commit/05ac5ed0657b2fef245178c2bd6f834a61c03629))
* **apollo-fonts:** persist relative urls on generation [PLT-59145] ([#2672](https://github.com/UiPath/apollo-ui/issues/2672)) ([ec1a737](https://github.com/UiPath/apollo-ui/commit/ec1a737422933d6cca44f001f14f38b8250a2168))
* **apollo-fonts:** revertng back naming change ([f624319](https://github.com/UiPath/apollo-ui/commit/f6243191dfcfd0910c95f0dde8b9cb99f52fdd7a))
* **react-playground:** use fonts ([a19c4ca](https://github.com/UiPath/apollo-ui/commit/a19c4ca05f7228e96c23370200f9de9e28812581))


### Features

* **apollo-core:** add poppins full font [PLT-17662] ([#1223](https://github.com/UiPath/apollo-ui/issues/1223)) ([58c58ba](https://github.com/UiPath/apollo-ui/commit/58c58ba0c24ba46d8159a096393e72808965e997))
* **apollo-core:** add poppins full font [PLT-17662] ([#1223](https://github.com/UiPath/apollo-ui/issues/1223)) ([e6b89f1](https://github.com/UiPath/apollo-ui/commit/e6b89f1e16487d008547ec69307e1e5d4a655fe7))
* **apollo-core:** add robot icon ([58eeaef](https://github.com/UiPath/apollo-ui/commit/58eeaef6224b258498c21f8b04aacd1fe6c8c782))
* **apollo-core:** adding fonts to package for onpremise use, added material and apollo icons to the package. ([#120](https://github.com/UiPath/apollo-ui/issues/120)) ([4ab21e2](https://github.com/UiPath/apollo-ui/commit/4ab21e281551f512ba3aeb2c2b37da756aacc767))
* **apollo-core:** adding fonts to package for onpremise use, added material and apollo icons to the package. ([#120](https://github.com/UiPath/apollo-ui/issues/120)) ([5bfef4c](https://github.com/UiPath/apollo-ui/commit/5bfef4cfdd9bb46cc9cd2ba3366be9ad5c4c5c89))
* **apollo-core:** adding fonts to package for onpremise use, added material and apollo icons to the package. ([#120](https://github.com/UiPath/apollo-ui/issues/120)) ([cc3cd87](https://github.com/UiPath/apollo-ui/commit/cc3cd877963fe823caeaeaa3f6e32116e9c95bbc))
* **apollo-core:** adding material icon outlined - [DSGN-1820] ([#214](https://github.com/UiPath/apollo-ui/issues/214)) ([ba66e19](https://github.com/UiPath/apollo-ui/commit/ba66e1910fab4a4d079d23db6982915767eda4db))
* **apollo-core:** adding material icon outlined - [DSGN-1820] ([#214](https://github.com/UiPath/apollo-ui/issues/214)) ([2d4a517](https://github.com/UiPath/apollo-ui/commit/2d4a517b57fd9d16067d7cb0a6eb838fe86a52d7))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([9c12c92](https://github.com/UiPath/apollo-ui/commit/9c12c92ef56405fe68e7203d30b268d7269d7831))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([f556dd5](https://github.com/UiPath/apollo-ui/commit/f556dd51b46904a39d1e0b9a641c05b183ed7cf9))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([c85608f](https://github.com/UiPath/apollo-ui/commit/c85608f07103514e953e9d9c4b1a803ee45f8ead))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([435d28b](https://github.com/UiPath/apollo-ui/commit/435d28b3a46edb5491eaedb9355c3c90b1064d87))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([d2ac8e4](https://github.com/UiPath/apollo-ui/commit/d2ac8e44eb07eff429bcee96127cf3a7bc00d630))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([cf4c76f](https://github.com/UiPath/apollo-ui/commit/cf4c76f66608ef283c7fff288808426481ad003c))
* **apollo-core:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([00103ac](https://github.com/UiPath/apollo-ui/commit/00103ac4eead365c50dd90f30ffd81b8d4c91fe0))
* **apollo-core:** zh-tw font ([e52f4ae](https://github.com/UiPath/apollo-ui/commit/e52f4ae1f25b75949e9e834ad9cd515af4644c19))
* **apollo-core:** zh-tw font ([59f4975](https://github.com/UiPath/apollo-ui/commit/59f4975bac2601a673339a1eac07280ae507f576))
* **apollo-fonts:** add robot icon ([fb088c1](https://github.com/UiPath/apollo-ui/commit/fb088c15df5b2d719d31fca6a9ce02584c13d641))
* **apollo-fonts:** adding fonts to package for onpremise use, added material and apollo icons to the package. ([#120](https://github.com/UiPath/apollo-ui/issues/120)) ([d2df4c7](https://github.com/UiPath/apollo-ui/commit/d2df4c754cb7b5a1da6a78d74f100a26a98314d2))
* **apollo-fonts:** minify css [PLT-38601] ([#1956](https://github.com/UiPath/apollo-ui/issues/1956)) ([0c00ae4](https://github.com/UiPath/apollo-ui/commit/0c00ae41fb1c8269fef2e606635754df3740a5f7))
* **apollo-vertex:** add theme toggle component ([c07f383](https://github.com/UiPath/apollo-ui/commit/c07f383ee3e91837812e569b5d01a26de0f7ef82))

## [2.6.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.6.0...@uipath/apollo-react@2.6.1) (2025-12-20)


### Bug Fixes

* **apollo-react:** attempt to fix translations ([b6d61db](https://github.com/UiPath/apollo-ui/commit/b6d61dbcacf8b06374ad478e6f8c23811b00ba49))

# [2.6.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.5.0...@uipath/apollo-react@2.6.0) (2025-12-20)


### Bug Fixes

* **ap-chat:** build ([3c4c180](https://github.com/UiPath/apollo-ui/commit/3c4c1805de21acb8ad2a97c314b3c4d0fab8fbac))
* **ap-chat:** build & add tests ([682a4bc](https://github.com/UiPath/apollo-ui/commit/682a4bc349ac637650d95a4812e8be30f80018b5))
* **ap-chat:** split into chunks, add analyze ([3c44f53](https://github.com/UiPath/apollo-ui/commit/3c44f53254cc3d4dcca9f73916488b5085f269d1))
* **ap-chat:** theme and disableEmbeddedPortal ([b5d17f4](https://github.com/UiPath/apollo-ui/commit/b5d17f4f00cdad365067fd64578752896f3419f3))
* **apollo-core:** prevent icons export on default ([33ec1e3](https://github.com/UiPath/apollo-ui/commit/33ec1e32555cf8174a42e953f981a0e57b505cb1))
* **apollo-core:** update rslib ([d087926](https://github.com/UiPath/apollo-ui/commit/d087926832141a0d5e40f2a5c44292fb7cb71469))
* **apollo-react:** adapt to shadowDOM, fix missing theming setup ([062091d](https://github.com/UiPath/apollo-ui/commit/062091d109e0c7ee9f1b383facd3f7b2654ef9e6))
* **apollo-react:** add disableEmbeddedPortal prop ([68fdc3b](https://github.com/UiPath/apollo-ui/commit/68fdc3b6eb581b0294ca8c483e96ac74758d6ee6))
* **apollo-react:** add tests, simplify title logic ([3592f50](https://github.com/UiPath/apollo-ui/commit/3592f50ca3aa893910ffc5e1491e135e600d50ab))
* **apollo-react:** address feedback ([44dea26](https://github.com/UiPath/apollo-ui/commit/44dea26287bbd654ed09bde5256d84904cd8b09d))
* **apollo-react:** chat embedded with shadow ([ab2b94b](https://github.com/UiPath/apollo-ui/commit/ab2b94b7f7a0cf01eecdf300398ef352c87f4e81))
* **apollo-react:** consume common tooltip component everywhere ([6be5142](https://github.com/UiPath/apollo-ui/commit/6be514286fac01ff358f5d253cf21fea8c157980))
* **apollo-react:** settings panel in shadow ([5b5a14f](https://github.com/UiPath/apollo-ui/commit/5b5a14fd062acde08f79888cbf28f226a9602e70))
* **apollo-react:** update build, cleanup deps ([bf004b9](https://github.com/UiPath/apollo-ui/commit/bf004b96804888810aaa6c718021c496d5d4fae5))


### Features

* **ap-chat:** add chat web component ([6b5edaf](https://github.com/UiPath/apollo-ui/commit/6b5edaf7d8b7280f74e60b04558f6c21c51e1ef8))
* **ap-chat:** fix web component ([a6ad4c6](https://github.com/UiPath/apollo-ui/commit/a6ad4c6689f4bd0d7fed0e6a02929986d22b98d1))
* **ap-chat:** full isolation in shadowDOM ([03a3093](https://github.com/UiPath/apollo-ui/commit/03a30935765c5e81bc75ae2974b2418eca9c88f8))
* **ap-chat:** rename ap-autopilot-chat to ap-chat ([0e5908e](https://github.com/UiPath/apollo-ui/commit/0e5908e2e98eff5a51a6167a5ab060b9512f419f))
* **apollo-react:** add scheduled callback hook ([160d975](https://github.com/UiPath/apollo-ui/commit/160d975dc9fcaa5ce7ebcd662f523e4a8f73fa8a))
* **apollo-vertex:** theme customizer ([93ba537](https://github.com/UiPath/apollo-ui/commit/93ba53746bd955af6bc3941781785063e17cd2b3))
* **apollo-vertex:** theme selector ([f497259](https://github.com/UiPath/apollo-ui/commit/f497259391b438cd5ad2912f649504a321f1e09b))
* **apollo-vertex:** use design theme ([3cbb040](https://github.com/UiPath/apollo-ui/commit/3cbb040510a220ea784ab7f7cceb9a215386554b))

# [2.5.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.4.1...@uipath/apollo-react@2.5.0) (2025-12-16)


### Bug Fixes

* **apollo-vertex:** add static template to docs page ([a9b0d4f](https://github.com/UiPath/apollo-ui/commit/a9b0d4fb21a079a0496d8e03c1dc49dbdff5a87f))
* **apollo-vertex:** shell installing ([859ab8e](https://github.com/UiPath/apollo-ui/commit/859ab8ee1a1aba22d01e47bbf97116edd01b129d))
* **react-playground:** add vercel.json ([d7c226e](https://github.com/UiPath/apollo-ui/commit/d7c226e8f9e2b85f11e008c77bfabd8335df29c6))


### Features

* **apollo-react:** replace width/height with size ([b88a0b1](https://github.com/UiPath/apollo-ui/commit/b88a0b1eb314b5c0bd2a0f5be8422b0cd6cc0469))

## [2.4.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.4.0...@uipath/apollo-react@2.4.1) (2025-12-11)


### Bug Fixes

* **apollo-react:** badge types ([e978626](https://github.com/UiPath/apollo-ui/commit/e97862629964207def7e206501f836e73df3dc5a))
* **apollo-react:** lingui setup ([7167f3e](https://github.com/UiPath/apollo-ui/commit/7167f3edf35a135c63ba15930f60da223f3837f3))
* **apollo-react:** simplify skeleton ([56f1b78](https://github.com/UiPath/apollo-ui/commit/56f1b78d3fa9245e5477521b62b765228a1d8593))


### Features

* **apollo-vertex:** test release not trigger ([7fc1f46](https://github.com/UiPath/apollo-ui/commit/7fc1f4664af8d65b602ca5a96fc86d6a55103bb9))

# [2.4.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.3.0...@uipath/apollo-react@2.4.0) (2025-12-11)


### Features

* **apollo-vertex:** add shell component to registry ([1d068de](https://github.com/UiPath/apollo-ui/commit/1d068de1764a3dae2439c93e2f629f1f360223a6))
* **apollo-vertex:** add shell layout ([6f699a3](https://github.com/UiPath/apollo-ui/commit/6f699a34ad6bbb03363b8ae2a46831da63a91a1a))
* **apollo-vertex:** auth shell component ([f4f3cbf](https://github.com/UiPath/apollo-ui/commit/f4f3cbfa1df9667508df93b8ca31ad210d35e8d9))

# [2.3.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.2.0...@uipath/apollo-react@2.3.0) (2025-12-11)


### Bug Fixes

* **apollo-react:** actions display consistency ([313a40d](https://github.com/UiPath/apollo-ui/commit/313a40d5f2c38f2588290257c2e39a09cf82d63f))
* **apollo-react:** actions were duplicating ([e48295b](https://github.com/UiPath/apollo-ui/commit/e48295b017151b9bb2fa77cabd824f7abffbb056))
* **apollo-react:** add `data-cy` for autopilot ([#4082](https://github.com/UiPath/apollo-ui/issues/4082)) ([9267fe6](https://github.com/UiPath/apollo-ui/commit/9267fe657457d28bd8850034eed4e36dbaba6869))
* **apollo-react:** add back old tool call widget ([ddd64d2](https://github.com/UiPath/apollo-ui/commit/ddd64d2b44f4c02cbcf379646734a2764cfd9288))
* **apollo-react:** add back old tool call widget ([da5e8eb](https://github.com/UiPath/apollo-ui/commit/da5e8eb7ba0490d52f31011cacbf8d11807505de))
* **apollo-react:** add close and open events ([2a062b5](https://github.com/UiPath/apollo-ui/commit/2a062b5e95fc3f5ad9ae68616b0623eb11618488))
* **apollo-react:** add icon and iconbutton, fix other issues, port assets from custom-icon ([e6be19a](https://github.com/UiPath/apollo-ui/commit/e6be19ac69eece7d9bb205c940020362c87fbf52))
* **apollo-react:** add missing packages ([53a11af](https://github.com/UiPath/apollo-ui/commit/53a11af31bfcdda69e6877777853f9a4872c4a8e))
* **apollo-react:** add svg import support ([d622321](https://github.com/UiPath/apollo-ui/commit/d6223217991ddc4d09cd1c101038c1833723e4b5))
* **apollo-react:** Address accessibility issues of Autopilot Chat component ([#4821](https://github.com/UiPath/apollo-ui/issues/4821)) ([8354604](https://github.com/UiPath/apollo-ui/commit/83546044c6fe0b1b878ab71266162e8008844656))
* **apollo-react:** Address accessibility issues of Autopilot Chat component ([#4821](https://github.com/UiPath/apollo-ui/issues/4821)) ([8b35558](https://github.com/UiPath/apollo-ui/commit/8b35558981c8c2cf056618b37e49fe910582fb8a))
* **apollo-react:** ap-chat sending message via enter during loading [PLT-000] ([#4790](https://github.com/UiPath/apollo-ui/issues/4790)) ([7b7bb91](https://github.com/UiPath/apollo-ui/commit/7b7bb9107e2d1b26bbba6f4477ab1606d15aed28))
* **apollo-react:** attachments disabled cause issues in embedded ([75fb691](https://github.com/UiPath/apollo-ui/commit/75fb6919a9d817c60187a729d27bda7be92bb06f))
* **apollo-react:** autopilot chat docs small fix ([5349a78](https://github.com/UiPath/apollo-ui/commit/5349a789f3b5689e7ffeb4a0042f7bbb5f5a2fcf))
* **apollo-react:** autopilot chat fixes + storybook fixes ([9664415](https://github.com/UiPath/apollo-ui/commit/9664415114fc9754f1b55fe6494b8f4bc06bcfe9))
* **apollo-react:** autopilot chat FRE spacing ([b28e679](https://github.com/UiPath/apollo-ui/commit/b28e679ff154f9c639e849cad9caaa6e31dcdad1))
* **apollo-react:** autopilot chat tooltip color ([b317211](https://github.com/UiPath/apollo-ui/commit/b3172113db8c9e28b694265fd5248acbc299ddaa))
* **apollo-react:** autopilot code display issues ([f0f1cbc](https://github.com/UiPath/apollo-ui/commit/f0f1cbc306f9fc5c466e641694b72e4f36d7306f))
* **apollo-react:** autopilot history width issues ([38a5953](https://github.com/UiPath/apollo-ui/commit/38a59530d14b210120e10a2ccde65964c4eca36f))
* **apollo-react:** autopilot response meta ([9689492](https://github.com/UiPath/apollo-ui/commit/968949203e156ef83b24eb438f9744b9db19239a))
* **apollo-react:** autopilot streaming fix stop response ([ae27cdc](https://github.com/UiPath/apollo-ui/commit/ae27cdc9aa79b927940d070f68027bc9352592ab))
* **apollo-react:** better grouping history, remove redundant useEffects ([2ce9a68](https://github.com/UiPath/apollo-ui/commit/2ce9a68e670686dcc4e862bde0542a4e319a3162))
* **apollo-react:** build issues, generate build ([879c125](https://github.com/UiPath/apollo-ui/commit/879c1252c9d5b208fc11c763b076a35d3ba32b26))
* **apollo-react:** citation not selectable by keyboard (add focus indicator) ([#4592](https://github.com/UiPath/apollo-ui/issues/4592)) ([e6d271f](https://github.com/UiPath/apollo-ui/commit/e6d271f9a95f4b4917aefe65faf9dc4af4de4641))
* **apollo-react:** clear error and loading state on new chat ([5a4f5ee](https://github.com/UiPath/apollo-ui/commit/5a4f5ee101b126f63c0e210b5d5c8ef06eaf38bf))
* **apollo-react:** convert br in table to actual new line ([9be3b19](https://github.com/UiPath/apollo-ui/commit/9be3b19330078746dd745c358e999dc352a205b0))
* **apollo-react:** copy for streamed-in content-parts ([690f00d](https://github.com/UiPath/apollo-ui/commit/690f00d0a3d25517fbef59f67710f63dc53ef010))
* **apollo-react:** copy for streamed-in content-parts ([79d5448](https://github.com/UiPath/apollo-ui/commit/79d54480f00cdb54f4eea9e18ee528a5fa24a03d))
* **apollo-react:** delete conversation behavior ([28927f8](https://github.com/UiPath/apollo-ui/commit/28927f868f3a7804ce967003b443f6c52ea180e1))
* **apollo-react:** disable audio by default ([4a46a5e](https://github.com/UiPath/apollo-ui/commit/4a46a5ef66e827772e385d08788bd109eec0e8e6))
* **apollo-react:** duplicate screenshots proper removal ([d12e28e](https://github.com/UiPath/apollo-ui/commit/d12e28e23e6a197b200935199ccc4de572e3831e))
* **apollo-react:** export all formats for attachments ([83b6573](https://github.com/UiPath/apollo-ui/commit/83b6573c2fa1ac74036b3eba384b2651c6834350))
* **apollo-react:** export all formats for attachments ([3776458](https://github.com/UiPath/apollo-ui/commit/3776458d57279e4ab8087f5d7441e49d6889cee4))
* **apollo-react:** file reader not detecting mime types ([11b8302](https://github.com/UiPath/apollo-ui/commit/11b8302318cda6844392cd3cf52e3f9b8b210ed9))
* **apollo-react:** fix accordion issues ([e5f1046](https://github.com/UiPath/apollo-ui/commit/e5f1046410bd5e387c6d7260560c63dea55d7a56))
* **apollo-react:** fix additional errors ([fc2c6f1](https://github.com/UiPath/apollo-ui/commit/fc2c6f13e4d62d79aae4f4316ebab12e09403e40))
* **apollo-react:** fix code styles ([f92e2a2](https://github.com/UiPath/apollo-ui/commit/f92e2a23fa4a35462d23161cf9aac587ad03b492))
* **apollo-react:** fix console errors, fix scroll behavior ([b232376](https://github.com/UiPath/apollo-ui/commit/b232376834ad72423cb7e835a5a274c12da66e91))
* **apollo-react:** fix error when missing methods ([b750e40](https://github.com/UiPath/apollo-ui/commit/b750e403709d8e7e307fa86bec34d7717dbe3dc8))
* **apollo-react:** fix focus issue in focustrap ([08e15e2](https://github.com/UiPath/apollo-ui/commit/08e15e265a0038a7a55ac3f027f4c28d9647ceeb))
* **apollo-react:** fix paginated chat ([c66563b](https://github.com/UiPath/apollo-ui/commit/c66563beb0ff98d4c13aeb0d35c9b502559fc67b))
* **apollo-react:** fix rendering of table cells with just one char ([#4380](https://github.com/UiPath/apollo-ui/issues/4380)) ([e90a254](https://github.com/UiPath/apollo-ui/commit/e90a2544a887bbc46da4ba39ac4d867795162b68))
* **apollo-react:** FRE width on suggestions ([db2daef](https://github.com/UiPath/apollo-ui/commit/db2daef06e9d4e5d638d377155f4f8ae3de867e6))
* **apollo-react:** fullscreen icons, focuslock issue ([bff5bed](https://github.com/UiPath/apollo-ui/commit/bff5bedec5dc43ac624fd693ddd4944df94d0c15))
* **apollo-react:** getChatModeKey account for localhost ([5bc63de](https://github.com/UiPath/apollo-ui/commit/5bc63decea4f1ac86d02055982b59700e99d7050))
* **apollo-react:** gradient fix for input ([48fcb06](https://github.com/UiPath/apollo-ui/commit/48fcb066b696aed1101edf61199e6141567e0a13))
* **apollo-react:** gradient location input box ([4f50764](https://github.com/UiPath/apollo-ui/commit/4f5076446cd3f0a106989d20ed755bb3a47c5709))
* **apollo-react:** history visual issues ([3b3736a](https://github.com/UiPath/apollo-ui/commit/3b3736a75605fd2e824975ffede0ae4c1d58ff4b))
* **apollo-react:** increase zIndex of drag handle ([920a0b2](https://github.com/UiPath/apollo-ui/commit/920a0b28ef5441e08a45ba0ad648f4c1cf8fa5dd))
* **apollo-react:** inline citation click not passing full source [PLT-86746] ([#4378](https://github.com/UiPath/apollo-ui/issues/4378)) ([625f76a](https://github.com/UiPath/apollo-ui/commit/625f76a014af4f4f3cad5022cf7d31bfdbcd68b2))
* **apollo-react:** local history initialization issue ([ce2a5de](https://github.com/UiPath/apollo-ui/commit/ce2a5de9d4010b4e1ee0df77ec13bdedbd4bf28b))
* **apollo-react:** local history subscriptions ([ca2d474](https://github.com/UiPath/apollo-ui/commit/ca2d47439fe20e20166812e01715723274178343))
* **apollo-react:** markdown for headers ([dd30dc0](https://github.com/UiPath/apollo-ui/commit/dd30dc0c9257318ae66fc9be98bd6f91a2cdc36f))
* **apollo-react:** message copy proper ([eb2d51c](https://github.com/UiPath/apollo-ui/commit/eb2d51cef27231e0ef19ead9fdee2bcc6fcf1cd8))
* **apollo-react:** order list number not showing, fix wheel up ([fb5efbb](https://github.com/UiPath/apollo-ui/commit/fb5efbbe02f77dd93f4a20f7df2dec14636c3f94))
* **apollo-react:** persist initial disabledFeatures ([7660579](https://github.com/UiPath/apollo-ui/commit/76605799fa8731566887fd5509d5599f27fa8a8e))
* **apollo-react:** persist old config on open ([b01ab55](https://github.com/UiPath/apollo-ui/commit/b01ab550217735238b7632ac6622b1559ab2aa19))
* **apollo-react:** prevent error when utils outdated ([d210db8](https://github.com/UiPath/apollo-ui/commit/d210db88d343af5f0e7572532e29bc33c6ed6085))
* **apollo-react:** prevent show loading state if enforced ([2a12ae2](https://github.com/UiPath/apollo-ui/commit/2a12ae20aec7f6df195756d0d3d706496ffa640b))
* **apollo-react:** prevent show loading state if enforced ([fb2d1e1](https://github.com/UiPath/apollo-ui/commit/fb2d1e1a540271d41a42c577aaccb352e4a72b12))
* **apollo-react:** prevent show loading state if enforced ([38ff0ac](https://github.com/UiPath/apollo-ui/commit/38ff0ac695cd63a5ce5bcd6924a3f8f12cc03864))
* **apollo-react:** prevent showing loader when response waiting more ([8dfa6ff](https://github.com/UiPath/apollo-ui/commit/8dfa6ffa95979a4c7b39384c416323e8f6d4c3f6))
* **apollo-react:** proper initialization of states ([76f664e](https://github.com/UiPath/apollo-ui/commit/76f664e6c1fef8b16f1c02fe558af288bf98dfaf))
* **apollo-react:** remove .react extension ([0c5b779](https://github.com/UiPath/apollo-ui/commit/0c5b779269307f2ba803276ee62e8cb16b457857))
* **apollo-react:** Remove apollo-enableAudioChat feature flag ([c47e35b](https://github.com/UiPath/apollo-ui/commit/c47e35b0fc83776f3615f481139e2130597678ec))
* **apollo-react:** remove gradient in FRE ([2269493](https://github.com/UiPath/apollo-ui/commit/2269493508c26f9b6d5605b4faedb4ad0d5baf62))
* **apollo-react:** remove icon and friendlyType from exposed API ([89ee9dc](https://github.com/UiPath/apollo-ui/commit/89ee9dca3fabb0031575439ab7b85356afc5d5ca))
* **apollo-react:** remove icon and friendlyType from exposed API ([37f04bf](https://github.com/UiPath/apollo-ui/commit/37f04bf5593cc4f2ebae4b5ab82b77917caf6721))
* **apollo-react:** remove RawIntlProvider ([#3962](https://github.com/UiPath/apollo-ui/issues/3962)) ([8d31f50](https://github.com/UiPath/apollo-ui/commit/8d31f50a44cca8d3d078fbfe02be56ad3ecf6769))
* **apollo-react:** remove spacing from streaming ([693b5b0](https://github.com/UiPath/apollo-ui/commit/693b5b09b6be42dd82f0be60e747cb512b3b3d6e))
* **apollo-react:** remove unnecessary horizontal scroll bar [JAR-8733] ([#4768](https://github.com/UiPath/apollo-ui/issues/4768)) ([9e4a33c](https://github.com/UiPath/apollo-ui/commit/9e4a33ce9db18cfcf455e611abc26e0674ee9940))
* **apollo-react:** rename tool call widget in autopilot chat ([#4590](https://github.com/UiPath/apollo-ui/issues/4590)) ([82aa8af](https://github.com/UiPath/apollo-ui/commit/82aa8af159f08256e4d1fadbd3c7cc4850cab179))
* **apollo-react:** rename tool call widget in autopilot chat ([#4590](https://github.com/UiPath/apollo-ui/issues/4590)) ([644384b](https://github.com/UiPath/apollo-ui/commit/644384bf553de61a43b06ca3d863eb943d260e36))
* **apollo-react:** replace callbacks with event names to emit ([c18e3f1](https://github.com/UiPath/apollo-ui/commit/c18e3f10bafd62ed24e2ad1b7a9ce32d132099d9))
* **apollo-react:** replace callbacks with event names to emit ([ba3023f](https://github.com/UiPath/apollo-ui/commit/ba3023f6ee8064e6e93f6a9b6f1d8ce71ed1215f))
* **apollo-react:** replace guids for chat mode key ([34657ce](https://github.com/UiPath/apollo-ui/commit/34657ce75b84a7b1bcdfa62ca5072c4de8b1a195))
* **apollo-react:** replace semantic with css vars ([92c7409](https://github.com/UiPath/apollo-ui/commit/92c7409af6d80dceb69a5c5710586253830ce3d4))
* **apollo-react:** reset prompt on send request ([454adb6](https://github.com/UiPath/apollo-ui/commit/454adb6c2d4dab0153e14a3557359b7f1b89e6ba))
* **apollo-react:** resolve accessibility issues for autopilot chat ([#4818](https://github.com/UiPath/apollo-ui/issues/4818)) ([cf48ced](https://github.com/UiPath/apollo-ui/commit/cf48ced456a2c00a6c00aaebf24c4c1def746b13))
* **apollo-react:** response patching issues ([d1c0cb0](https://github.com/UiPath/apollo-ui/commit/d1c0cb064fc3c8913f8891c2f2c778f8849bba45))
* **apollo-react:** scroll button on layout change ([0be718a](https://github.com/UiPath/apollo-ui/commit/0be718a7eeba6e297bb636ee8cc0c6331f0ee0d4))
* **apollo-react:** send attachments event only when changed ([52d0022](https://github.com/UiPath/apollo-ui/commit/52d002237842c879f836ebd98fea2cf571dfe3fb))
* **apollo-react:** suggestions max width ([161e2b9](https://github.com/UiPath/apollo-ui/commit/161e2b99465b3791b53d93f9442fad4c622647a1))
* **apollo-react:** suggestions spacing ([cebe141](https://github.com/UiPath/apollo-ui/commit/cebe141008bd5a8a509d4fb743e96ea228645198))
* **apollo-react:** tooltip position for model picker ([318a49c](https://github.com/UiPath/apollo-ui/commit/318a49cada241e36399479b25fab7cd0c3aaf61a))
* **apollo-react:** ul and ol spacing ([d04595a](https://github.com/UiPath/apollo-ui/commit/d04595adb08949d35177802a1fc5473becf18278))
* **apollo-react:** update docs, check for null, add stream ([b260fe2](https://github.com/UiPath/apollo-ui/commit/b260fe243c08aa713e4dc12714638c3af12185df))
* **apollo-react:** update docs, check for null, add stream ([460aee7](https://github.com/UiPath/apollo-ui/commit/460aee74c89ba6007c82a307d392de06ddfa3781))
* **apollo-react:** update tokens ([67cdb2b](https://github.com/UiPath/apollo-ui/commit/67cdb2b0f2f0a915f2cf0e1baf63ce9bbe0345c6))
* **apollo-react:** update tool call render in autopilot chat ([#4666](https://github.com/UiPath/apollo-ui/issues/4666)) ([9139035](https://github.com/UiPath/apollo-ui/commit/9139035d5bdd8aa285762ccc7d52b215f0b8372f))
* **apollo-react:** update tool call render in autopilot chat ([#4666](https://github.com/UiPath/apollo-ui/issues/4666)) ([f04616c](https://github.com/UiPath/apollo-ui/commit/f04616c7b3d1e5818c73756ac86bda7e58fd6927))
* **apollo-react:** use intercept instead of on handler for autopilot chat loader [PLT-000] ([#3610](https://github.com/UiPath/apollo-ui/issues/3610)) ([c13f2d9](https://github.com/UiPath/apollo-ui/commit/c13f2d9505738525514bf5c7f5a4edf6773bf43f))
* **apollo-react:** use interceptor in local history ([32fe117](https://github.com/UiPath/apollo-ui/commit/32fe1170c447eb9ab56b0666f1244335bee68dc5))
* **apollo-react:** use shadowDOM for trace span and trace tree ([fc62b41](https://github.com/UiPath/apollo-ui/commit/fc62b41c07b343003534f7115ac5398e00440f34))


### Features

* **apollo-react:** adapt to design changes ([4aefc77](https://github.com/UiPath/apollo-ui/commit/4aefc77f264e1a26050195f959b2142098542eea))
* **apollo-react:** add 2 events for loading message customization ([92d0c7b](https://github.com/UiPath/apollo-ui/commit/92d0c7b4a4269137569050ba681a940b1587488a))
* **apollo-react:** add 2 events for loading message customization ([99ba8b5](https://github.com/UiPath/apollo-ui/commit/99ba8b5a352fc385329bf5802b80fe612528ddf8))
* **apollo-react:** add 2 events for loading message customization ([6a73506](https://github.com/UiPath/apollo-ui/commit/6a73506c8dcb98746be99e2a0667803c68b84ca0))
* **apollo-react:** add animation ([ba7699a](https://github.com/UiPath/apollo-ui/commit/ba7699a1a4de399ea50c31e329f5c4776018a7cb))
* **apollo-react:** add animation ([4feaa17](https://github.com/UiPath/apollo-ui/commit/4feaa17c262e1de6549709791de94e170475826c))
* **apollo-react:** add ApTypography component and consume in chat ([55270c4](https://github.com/UiPath/apollo-ui/commit/55270c421b3325f805d7c0e004e024389f90036d))
* **apollo-react:** add attachments loading, refactor attachments event ([91ac29e](https://github.com/UiPath/apollo-ui/commit/91ac29edd8e4e5ca035d21189a8676367cfe7857))
* **apollo-react:** add attachments loading, refactor attachments event ([eba2e07](https://github.com/UiPath/apollo-ui/commit/eba2e077b96f99b519968dd5e4412c0073777e0a))
* **apollo-react:** add attachments loading, refactor attachments event ([cbaf8b1](https://github.com/UiPath/apollo-ui/commit/cbaf8b133603272db306085d833d2420f173fc62))
* **apollo-react:** add autopilot FRE variants [PLT-90698] ([0b77873](https://github.com/UiPath/apollo-ui/commit/0b77873fcd21a134996233137afa330ff56aa2e3))
* **apollo-react:** add autopilot FRE variants [PLT-90698] ([74c1207](https://github.com/UiPath/apollo-ui/commit/74c120751c0f8b9c3935ea1ea37a707bcdd0519b))
* **apollo-react:** add autopilot FRE variants [PLT-90698] ([88fb7cd](https://github.com/UiPath/apollo-ui/commit/88fb7cde5bdfc0a43a7193cdf971ff1c849a6445))
* **apollo-react:** add chunks queue ([e121322](https://github.com/UiPath/apollo-ui/commit/e12132295fc5f4dc136d54612cd8847ac7570eb2))
* **apollo-react:** add components needed for chat ([bd6dd5c](https://github.com/UiPath/apollo-ui/commit/bd6dd5cf5f01eecbd4d655145530a048b3f465b8))
* **apollo-react:** add default & custom actions support ([59b7339](https://github.com/UiPath/apollo-ui/commit/59b7339024dfdfcfc98ceab948c778282b6a4aa9))
* **apollo-react:** add default & custom actions support ([b2ac785](https://github.com/UiPath/apollo-ui/commit/b2ac785239c6dc027d284ca6365951b3e2cb1225))
* **apollo-react:** add disable feedback option ([0809c0d](https://github.com/UiPath/apollo-ui/commit/0809c0dcda51257f5e4dfae0a00a0bb0fdd79d9c))
* **apollo-react:** add disable feedback option ([6cb68d6](https://github.com/UiPath/apollo-ui/commit/6cb68d646cce5eed429c05deb02cd6cd3ed5b1b7))
* **apollo-react:** add feedback prehook in autopilot chat ([#4566](https://github.com/UiPath/apollo-ui/issues/4566)) ([d2b8d32](https://github.com/UiPath/apollo-ui/commit/d2b8d3274a3aa890b6b35bfb1c78d7c2253280ee))
* **apollo-react:** add feedback prehook in autopilot chat ([#4566](https://github.com/UiPath/apollo-ui/issues/4566)) ([8173d3f](https://github.com/UiPath/apollo-ui/commit/8173d3fd0791719c11a3983fa80682ad8c674ebc))
* **apollo-react:** add generic tree renderer for autopilot chat ([#4618](https://github.com/UiPath/apollo-ui/issues/4618)) ([c9a7d5f](https://github.com/UiPath/apollo-ui/commit/c9a7d5f57ed89a1b963fb7d406bf8df47dd05877))
* **apollo-react:** add generic tree renderer for autopilot chat ([#4618](https://github.com/UiPath/apollo-ui/issues/4618)) ([a5456b5](https://github.com/UiPath/apollo-ui/commit/a5456b5b7d620c90f3e5f1aec9fda18c074ddf8d))
* **apollo-react:** add history & localHistory support ([9249849](https://github.com/UiPath/apollo-ui/commit/9249849570a1e7171e6bcf27f7329ef2f4b7027d))
* **apollo-react:** add history & localHistory support ([e8a21ad](https://github.com/UiPath/apollo-ui/commit/e8a21ad7fbc5d89f031190eaf4b4031b8aac1890))
* **apollo-react:** add i18n ([7aa5264](https://github.com/UiPath/apollo-ui/commit/7aa5264b6cf39d460406e1811cab87d567bd8235))
* **apollo-react:** add improvements for loading message customization ([3f7abd9](https://github.com/UiPath/apollo-ui/commit/3f7abd980ebc3ae0bbfad10242f865fa143cb323))
* **apollo-react:** add improvements for loading message customization ([09c14b8](https://github.com/UiPath/apollo-ui/commit/09c14b8ec41a3bfadab6b2caaedf3158ba652607))
* **apollo-react:** add initial first run experience ([eb11332](https://github.com/UiPath/apollo-ui/commit/eb113328f66038eb7c0d4e8285fc0037d68585c2))
* **apollo-react:** add initial first run experience ([12b5fcf](https://github.com/UiPath/apollo-ui/commit/12b5fcfd43fc4b3c11f63e3f9b6068a47ea93f7f))
* **apollo-react:** add loading state / stop response ([cbfb70d](https://github.com/UiPath/apollo-ui/commit/cbfb70d43b903935c91da125da40140e04a265b0))
* **apollo-react:** add mode selection in chat ([bd0eee5](https://github.com/UiPath/apollo-ui/commit/bd0eee51f49661ec2b3ea93c9fc50da361a7d7d9))
* **apollo-react:** add mode selection in chat ([a934596](https://github.com/UiPath/apollo-ui/commit/a93459670c5a24e62eebf023051ee81ce61b5977))
* **apollo-react:** add mode selection in chat ([9a292bd](https://github.com/UiPath/apollo-ui/commit/9a292bd40d69166572d750cd2ffd926da698e913))
* **apollo-react:** add model icon for model selection ([7fb6ffb](https://github.com/UiPath/apollo-ui/commit/7fb6ffbe352bd65d60aa4c97d7029e9c91ca257b))
* **apollo-react:** add model selection picker in autopilot chat ([94ef8a5](https://github.com/UiPath/apollo-ui/commit/94ef8a53b941853dafa8b78bad8a76a8b1a52d04))
* **apollo-react:** add model selection picker in autopilot chat ([523edd5](https://github.com/UiPath/apollo-ui/commit/523edd57b30d2efc903d4f7645078c034037f866))
* **apollo-react:** add model selection picker in autopilot chat ([b5bf988](https://github.com/UiPath/apollo-ui/commit/b5bf988836c6d12cd3ca138aa9a038a96cc1a969))
* **apollo-react:** add new loader for autopilot chat [PLT-78021] ([#3614](https://github.com/UiPath/apollo-ui/issues/3614)) ([d49ca72](https://github.com/UiPath/apollo-ui/commit/d49ca72bc06a6dd2f34351830ec8d18bcf288d36))
* **apollo-react:** add pre-hook actions for chat service [PLT-000] ([#4058](https://github.com/UiPath/apollo-ui/issues/4058)) ([15bb0db](https://github.com/UiPath/apollo-ui/commit/15bb0dbdec1012e698acae408777b3b20331cf6a))
* **apollo-react:** add pre-hook actions for chat service [PLT-000] ([#4058](https://github.com/UiPath/apollo-ui/issues/4058)) ([c28aaa2](https://github.com/UiPath/apollo-ui/commit/c28aaa2b9cec5bbd94d3c6d4d0faccd2b46f62fe))
* **apollo-react:** add pre-hook actions for chat service [PLT-000] ([#4058](https://github.com/UiPath/apollo-ui/issues/4058)) ([0052b73](https://github.com/UiPath/apollo-ui/commit/0052b731fc92ca7d9358d9a62fa6b9e52954d409))
* **apollo-react:** add preview badge ([be1c7ff](https://github.com/UiPath/apollo-ui/commit/be1c7ff963338daa313b2b4f293383149196773c))
* **apollo-react:** add set waiting property on chat ([957c605](https://github.com/UiPath/apollo-ui/commit/957c605b1aa2f0e5404e197b5709b037f015362f))
* **apollo-react:** add set waiting property on chat ([be72135](https://github.com/UiPath/apollo-ui/commit/be72135dc6b826af6c0820e3a04888caf9018e15))
* **apollo-react:** add set waiting property on chat ([462f1e6](https://github.com/UiPath/apollo-ui/commit/462f1e6b4cc40758d88c0076258025a74bbcd388))
* **apollo-react:** add setLoadingMessage documentaion ([805ddcd](https://github.com/UiPath/apollo-ui/commit/805ddcdffce564c894eea8b65638fea9e4c951a9))
* **apollo-react:** Add skeleton loader for when waiting messages to load [PLT-85410] ([#4174](https://github.com/UiPath/apollo-ui/issues/4174)) ([4c5074a](https://github.com/UiPath/apollo-ui/commit/4c5074acb1fdb0868f2b2fd2e3ecc5845943f475))
* **apollo-react:** Add skeleton loader for when waiting messages to load [PLT-85410] ([#4174](https://github.com/UiPath/apollo-ui/issues/4174)) ([c6289d0](https://github.com/UiPath/apollo-ui/commit/c6289d06affa7367655675c82fa95591592f5b97))
* **apollo-react:** add standalone mode ([dc98c81](https://github.com/UiPath/apollo-ui/commit/dc98c8170051f613b2334f33898b11ec2cea300e))
* **apollo-react:** add standalone mode ([3aa52e6](https://github.com/UiPath/apollo-ui/commit/3aa52e69f9edd6f369d782565f2efe165ac0af03))
* **apollo-react:** add standalone mode ([58027fe](https://github.com/UiPath/apollo-ui/commit/58027fe69346a362814fa9fb9ba557173593f3ab))
* **apollo-react:** add stream and fakestream support ([063cd41](https://github.com/UiPath/apollo-ui/commit/063cd41450b10ebd6b23e335f3990a36f9016d19))
* **apollo-react:** add stream and fakestream support ([8c70207](https://github.com/UiPath/apollo-ui/commit/8c70207ffdd89d388c1eec970917f2a506618a7c))
* **apollo-react:** add toCopy, emit group on actions ([f89cbe8](https://github.com/UiPath/apollo-ui/commit/f89cbe86ac0a8d93961267472b90b07756fe1deb))
* **apollo-react:** add toCopy, emit group on actions ([1888b01](https://github.com/UiPath/apollo-ui/commit/1888b016b7456a4afd53853dad7217b8e61dab38))
* **apollo-react:** add toCopy, emit group on actions ([9650fea](https://github.com/UiPath/apollo-ui/commit/9650fea040628941016483b07ff02b85dd043142))
* **apollo-react:** add tool call widget for autopilot chat ([ea0140a](https://github.com/UiPath/apollo-ui/commit/ea0140a32508fa946050b4914de75ef0c1c5b60a))
* **apollo-react:** add tool call widget for autopilot chat ([0e82263](https://github.com/UiPath/apollo-ui/commit/0e82263e379bccc37d0dca884ddfa5483cc160a0))
* **apollo-react:** add tool call widget for autopilot chat ([49987fc](https://github.com/UiPath/apollo-ui/commit/49987fc622647f772314f8318e6ff4293683ccad))
* **apollo-react:** add tooltip in model selection ([5acab21](https://github.com/UiPath/apollo-ui/commit/5acab21cf3cc17b17527faf09229f02758740e36))
* **apollo-react:** added custom font for loading messages ([4d322b7](https://github.com/UiPath/apollo-ui/commit/4d322b7b9ee0373d2d0948e2ff0fe7979b5f9bba))
* **apollo-react:** added more scroll configuration [PLT-90700] ([#4638](https://github.com/UiPath/apollo-ui/issues/4638)) ([55a126a](https://github.com/UiPath/apollo-ui/commit/55a126a5836c5eaecf3391afd888567d8bb9b5c9))
* **apollo-react:** added more scroll configuration [PLT-90700] ([#4638](https://github.com/UiPath/apollo-ui/issues/4638)) ([1251bed](https://github.com/UiPath/apollo-ui/commit/1251bed705a432e8c539fed5ad8aca2574db6221))
* **apollo-react:** added scroll color ([8cfe06e](https://github.com/UiPath/apollo-ui/commit/8cfe06ef1c08ab958cea0ba5cd434027ed3291f8))
* **apollo-react:** added scroll color ([a6e68fa](https://github.com/UiPath/apollo-ui/commit/a6e68faee3fbc0caa214119c17f38f92f71b5fd0))
* **apollo-react:** added scroll color ([2d6161e](https://github.com/UiPath/apollo-ui/commit/2d6161e4e6222fd4ee51ecd5fdca5db5569e6087))
* **apollo-react:** allow configurable attachments ([022906f](https://github.com/UiPath/apollo-ui/commit/022906f35a0533f0f0ae6594e3d41d01c7174032))
* **apollo-react:** allow configurable attachments ([7cb28a7](https://github.com/UiPath/apollo-ui/commit/7cb28a724f0f2271f6af06df005264ed6eee369f))
* **apollo-react:** allow consumers to change autopilot user message bg color ([2593921](https://github.com/UiPath/apollo-ui/commit/259392173eef5275ffbeb6472e33ffd259698caa))
* **apollo-react:** allow disabled close button for non embedded mode ([7f5cb43](https://github.com/UiPath/apollo-ui/commit/7f5cb439de8643ae513985afefc17e6308d5ccbe))
* **apollo-react:** allow messages to not have actions ([#4660](https://github.com/UiPath/apollo-ui/issues/4660)) ([5159091](https://github.com/UiPath/apollo-ui/commit/5159091bcd2096a4e85bbf8746568d7f416830d3))
* **apollo-react:** allow messages to not have actions ([#4660](https://github.com/UiPath/apollo-ui/issues/4660)) ([4fe4033](https://github.com/UiPath/apollo-ui/commit/4fe40339da6fdc6a7b253a7cbb494a888a642174))
* **apollo-react:** allow multiple instances for autopilot ([44a448a](https://github.com/UiPath/apollo-ui/commit/44a448aed43cbba3454b711ef806c82525d2bd58))
* **apollo-react:** allow pasting attachments into input ([6f43f1d](https://github.com/UiPath/apollo-ui/commit/6f43f1daf86815fed75631aff9ae6f7dd014b73e))
* **apollo-react:** allow setting mui5 icon to model picker ([72dde7e](https://github.com/UiPath/apollo-ui/commit/72dde7e19f888c13c2f7da30cb0631f4079bda2a))
* **apollo-react:** allow setting mui5 icon to model picker ([58bb951](https://github.com/UiPath/apollo-ui/commit/58bb951f8315cffd3d4d0eed725342988dbc87bc))
* **apollo-react:** autopilot chat messages pagination support ([ac8c59e](https://github.com/UiPath/apollo-ui/commit/ac8c59e1a7d6b433fe293fe2aeff79d321358a21))
* **apollo-react:** autopilot chat messages pagination support ([0d1c366](https://github.com/UiPath/apollo-ui/commit/0d1c366363447aad11d0f42be12777fee5e540ac))
* **apollo-react:** autopilot chat messages pagination support ([a89f62c](https://github.com/UiPath/apollo-ui/commit/a89f62c986257b3a56876d0b0d0bb4d0c0035e9f))
* **apollo-react:** autopilot chat settings ([468aca4](https://github.com/UiPath/apollo-ui/commit/468aca40564f6d03295bfa82f4ad4c1713d10f14))
* **apollo-react:** autopilot chat settings ([b263fb6](https://github.com/UiPath/apollo-ui/commit/b263fb6ea7f045a16e2bf1cad2cc25c5e1654879))
* **apollo-react:** autopilot chat settings ([e4ef5b4](https://github.com/UiPath/apollo-ui/commit/e4ef5b42bce31d7b2e9138794d9aa74ce0b9826d))
* **apollo-react:** autopilot citations ([1ab28f8](https://github.com/UiPath/apollo-ui/commit/1ab28f87b13215ab8336da677e80768b3de9585f))
* **apollo-react:** autopilot citations ([ac49245](https://github.com/UiPath/apollo-ui/commit/ac4924535582fef5ea1deb3e3c12ea4f1f88925f))
* **apollo-react:** autopilot citations ([cb25ef0](https://github.com/UiPath/apollo-ui/commit/cb25ef0a0f8d7e6b53ba149f88bedf8cb79afb7b))
* **apollo-react:** autopilot compact mode ([7ecca20](https://github.com/UiPath/apollo-ui/commit/7ecca20a1d90a6c2285a13ffebac70b4d9a2fe3e))
* **apollo-react:** autopilot compact mode ([cb5c8e2](https://github.com/UiPath/apollo-ui/commit/cb5c8e20196bc21c650e974e698f22dc599a7222))
* **apollo-react:** autopilot compact mode ([f35fd30](https://github.com/UiPath/apollo-ui/commit/f35fd3004409b23ccfa271377a57811542cd4fc7))
* **apollo-react:** autopilot history pagination support (PLT-90694)(PLT-91027) ([#4602](https://github.com/UiPath/apollo-ui/issues/4602)) ([89deec6](https://github.com/UiPath/apollo-ui/commit/89deec6cab41c09979c8c76b2edd0a43ef76c494))
* **apollo-react:** autopilot history pagination support (PLT-90694)(PLT-91027) ([#4602](https://github.com/UiPath/apollo-ui/issues/4602)) ([32988b0](https://github.com/UiPath/apollo-ui/commit/32988b0414025dd3ea43059d086a7e5290d65ad4))
* **apollo-react:** autopilot history pagination support (PLT-90694)(PLT-91027) ([#4602](https://github.com/UiPath/apollo-ui/issues/4602)) ([b1eafc0](https://github.com/UiPath/apollo-ui/commit/b1eafc0df0c163cfc3986a8a90f3b797b0f747ae))
* **apollo-react:** autopilot message grouping ([5fa158e](https://github.com/UiPath/apollo-ui/commit/5fa158e9fe44f6bf4c8a4239879f447061a8a5a7))
* **apollo-react:** autopilot message grouping ([424a0c2](https://github.com/UiPath/apollo-ui/commit/424a0c2708b42ce36327bd67feaad472547b8f98))
* **apollo-react:** autopilot message grouping ([ff827fe](https://github.com/UiPath/apollo-ui/commit/ff827fe50aa52e8ef69adab6eaf0708e094eac32))
* **apollo-react:** autopilot message sources ([515f6dc](https://github.com/UiPath/apollo-ui/commit/515f6dc80b99b62a3261f4318857edf1a7e14564))
* **apollo-react:** autopilot nested header actions ([cee7840](https://github.com/UiPath/apollo-ui/commit/cee78403b1852c5c9e647104bc48f0d34ebb6a5c))
* **apollo-react:** autopilot nested header actions ([63bd340](https://github.com/UiPath/apollo-ui/commit/63bd3408f0d80bb5624b5a34063260ea9db17834))
* **apollo-react:** autopilot nested header actions ([0d2866c](https://github.com/UiPath/apollo-ui/commit/0d2866cbcb70bb0d5eaa09b7c450e9e5766f4933))
* **apollo-react:** change focus package, fix history ([1f0140c](https://github.com/UiPath/apollo-ui/commit/1f0140cb3f747a6e60a36f5175cb1dfcf6bc54f6))
* **apollo-react:** change focus package, fix history ([a59c704](https://github.com/UiPath/apollo-ui/commit/a59c704cdf624b20fe4a1a30a9ba4ed99ecc4020))
* **apollo-react:** chat service, messageRenderers, markdown, attachments render ([85544e5](https://github.com/UiPath/apollo-ui/commit/85544e555d06773ca9b77b5e37023dbf8a41331e))
* **apollo-react:** chat style improvements, allow hijacking events ([98b2042](https://github.com/UiPath/apollo-ui/commit/98b204231d4c67b2def68bc2e98e9f0cddc46c07))
* **apollo-react:** clear error when valid attachments are sent ([5e6567a](https://github.com/UiPath/apollo-ui/commit/5e6567ae8928408ee0b935a86183d6ba1741ba87))
* **apollo-react:** consume in ap-shell ([ab1423a](https://github.com/UiPath/apollo-ui/commit/ab1423a53d5410993fe451a3f9545e599f21d6ed))
* **apollo-react:** Control ChatMode persistence ([#4474](https://github.com/UiPath/apollo-ui/issues/4474)) ([9d76191](https://github.com/UiPath/apollo-ui/commit/9d761913f681d6d1f4ac2760a88cb9d98c1a8334))
* **apollo-react:** create escalation url banner in autopilot chat ([#4680](https://github.com/UiPath/apollo-ui/issues/4680)) ([0414c35](https://github.com/UiPath/apollo-ui/commit/0414c3541173b7d29beac2475d521a6788de6ded))
* **apollo-react:** create escalation url banner in autopilot chat ([#4680](https://github.com/UiPath/apollo-ui/issues/4680)) ([eb9d2bb](https://github.com/UiPath/apollo-ui/commit/eb9d2bb0f2f7e5b3e43dddeba76bac528f1dade3))
* **apollo-react:** create escalation url banner in autopilot chat ([#4680](https://github.com/UiPath/apollo-ui/issues/4680)) ([9dd52f2](https://github.com/UiPath/apollo-ui/commit/9dd52f2056fb90f18fd68a150ec0de75f3d8cb7f))
* **apollo-react:** customize loading messages in autopilot chat ([0533da0](https://github.com/UiPath/apollo-ui/commit/0533da048a9200bac1e28696fbaf7ebe8e39ec94))
* **apollo-react:** customize loading messages in autopilot chat ([4990e5e](https://github.com/UiPath/apollo-ui/commit/4990e5e1f22e9e5c3e2a792b2fa0079102df1fb2))
* **apollo-react:** customize loading messages in autopilot chat ([dd2399a](https://github.com/UiPath/apollo-ui/commit/dd2399a7d19b7bd96292ce65cbba1ce1c7d9cc39))
* **apollo-react:** disable submit while skeleton ([9488319](https://github.com/UiPath/apollo-ui/commit/9488319c1306ea50607466143ee98aa1a6d2411a))
* **apollo-react:** draggable side-by-side & store position ([81a6fac](https://github.com/UiPath/apollo-ui/commit/81a6facb537c40e25a6c86f581a93664afc53035))
* **apollo-react:** emit attachments when set in prompt ([f13569a](https://github.com/UiPath/apollo-ui/commit/f13569a7a40e9987afc1d54f3535339d983be806))
* **apollo-react:** emit attachments when set in prompt ([cedfa60](https://github.com/UiPath/apollo-ui/commit/cedfa601484d4cb1e76af1e9c9cad53bb69515d1))
* **apollo-react:** enable html preview for autopilot-chat [JAR-8162] ([#4622](https://github.com/UiPath/apollo-ui/issues/4622)) ([e7d8db9](https://github.com/UiPath/apollo-ui/commit/e7d8db91a602118a6cca0f9d7e952d5b12474e7b))
* **apollo-react:** enable html preview for autopilot-chat [JAR-8162] ([#4622](https://github.com/UiPath/apollo-ui/issues/4622)) ([5592e8b](https://github.com/UiPath/apollo-ui/commit/5592e8b683136f6ee9493a5aeb4af6c2558fc211))
* **apollo-react:** enable html preview for autopilot-chat [JAR-8162] ([#4622](https://github.com/UiPath/apollo-ui/issues/4622)) ([f60dcc5](https://github.com/UiPath/apollo-ui/commit/f60dcc57919e69cc8bfd3c6dcb6d5819c7bc8bd0))
* **apollo-react:** expose setShowLoading on chat service to brute force loader ([91fafe8](https://github.com/UiPath/apollo-ui/commit/91fafe802579bee2bd1eef8b18788683e2334dc1))
* **apollo-react:** expose setShowLoading on chat service to brute force loader ([bc99cf3](https://github.com/UiPath/apollo-ui/commit/bc99cf3d637aadc3bb1cbbb0c87080a5951638ac))
* **apollo-react:** expose setShowLoading on chat service to brute force loader ([09166cf](https://github.com/UiPath/apollo-ui/commit/09166cfe429d7ef1d816830c91bc3939e805b482))
* **apollo-react:** expose toggle autoscroll ([4514573](https://github.com/UiPath/apollo-ui/commit/4514573c53af2f4849af5c4da0f575d8fcba141f))
* **apollo-react:** expose toggle autoscroll ([1e0a8bb](https://github.com/UiPath/apollo-ui/commit/1e0a8bbc35e8a434363ff0d2458aa32f0b6c6a09))
* **apollo-react:** expose toggle autoscroll ([c3ebcaf](https://github.com/UiPath/apollo-ui/commit/c3ebcaf9a5b37e7f3b4a5cfd99c33d8a970d6492))
* **apollo-react:** fix ap-chat references, build ([ad7d6ff](https://github.com/UiPath/apollo-ui/commit/ad7d6ff9a2419255184159840094358eb466a02d))
* **apollo-react:** fix consumption ([0a55164](https://github.com/UiPath/apollo-ui/commit/0a5516495a7f151c2ca5e591c78f35deead8da33))
* **apollo-react:** fix import paths / tmp remove husky check ([e8cd87a](https://github.com/UiPath/apollo-ui/commit/e8cd87a3deb0ed430b9b396c53ed24638673512b))
* **apollo-react:** Fixing the Autopilot Header UI ([d5299e9](https://github.com/UiPath/apollo-ui/commit/d5299e90a39ead3e8e56053850c4ec898fccdd8d))
* **apollo-react:** Fixing the Autopilot Header UI ([2626a80](https://github.com/UiPath/apollo-ui/commit/2626a80ed863f57c407c1a84a2d0e827c77141e5))
* **apollo-react:** Fixing the Autopilot Header UI ([1098c48](https://github.com/UiPath/apollo-ui/commit/1098c48e3f5989403dd4ca2eda1d1304115f8e56))
* **apollo-react:** fre send on click option ([70f15c2](https://github.com/UiPath/apollo-ui/commit/70f15c2a9f81c81934ecc228d6b245fec531392b))
* **apollo-react:** fre send on click option ([cc08129](https://github.com/UiPath/apollo-ui/commit/cc08129bfa53868e7a2bfcd758a952a45f7fee33))
* **apollo-react:** improve scrolling logic ([5dee534](https://github.com/UiPath/apollo-ui/commit/5dee534a784c9286a562c2d517f488a848106136))
* **apollo-react:** input, attachements, header, actions, dropzone ([44f6db7](https://github.com/UiPath/apollo-ui/commit/44f6db796625bec4f3a5d8f21965a00c65c5269f))
* **apollo-react:** move autopilot service to utils ([85af883](https://github.com/UiPath/apollo-ui/commit/85af883f292ac8674fa74e0ec2d1599838dead86))
* **apollo-react:** move autopilot service to utils ([a69bc4b](https://github.com/UiPath/apollo-ui/commit/a69bc4b43011237b62313a398d41059146d62ad4))
* **apollo-react:** move autopilot service to utils ([a723998](https://github.com/UiPath/apollo-ui/commit/a72399867561714bd25e885241f16ac6089155c9))
* **apollo-react:** only show html preview after streaming is done for autopilot-chat [JAR-8559] ([#4674](https://github.com/UiPath/apollo-ui/issues/4674)) ([993a0f8](https://github.com/UiPath/apollo-ui/commit/993a0f8644a8a2f5613a4a760fd2db93c7359d11))
* **apollo-react:** open/close chat ([43a593e](https://github.com/UiPath/apollo-ui/commit/43a593e1bdd42cc2de4176382143407f32570465))
* **apollo-react:** pass expended property to ApTreeView ([#4644](https://github.com/UiPath/apollo-ui/issues/4644)) ([218974d](https://github.com/UiPath/apollo-ui/commit/218974db30c18dc3598d6327d56a8a1414ac8994))
* **apollo-react:** pass in modelId to setSelectedModel ([c8e8d69](https://github.com/UiPath/apollo-ui/commit/c8e8d69ce272b7326cc27bd32b3d6501dd624fb5))
* **apollo-react:** pass in modelId to setSelectedModel ([e8d5b40](https://github.com/UiPath/apollo-ui/commit/e8d5b40ec2c587812f0bfb2694264e5a38c9efa2))
* **apollo-react:** pass in modelId to setSelectedModel ([55c0df3](https://github.com/UiPath/apollo-ui/commit/55c0df312a966e88ed27714a23f96a0fbadb8877))
* **apollo-react:** pass theme to chat component ([3d66960](https://github.com/UiPath/apollo-ui/commit/3d66960897e466c355c354cbd47c39ad6bc5cbc4))
* **apollo-react:** persist stop response button if more messages ([99b4a9d](https://github.com/UiPath/apollo-ui/commit/99b4a9d1f4e3d98615303a4eb6af73267053bfa6))
* **apollo-react:** persist stop response button if more messages ([56ad31d](https://github.com/UiPath/apollo-ui/commit/56ad31deec2aea1def1f371f61f37eb6d228b27b))
* **apollo-react:** prevent send while loading attachments, add storybook ([b0776b7](https://github.com/UiPath/apollo-ui/commit/b0776b7ba3a8bb3e02e70028d7e78e91ca62c629))
* **apollo-react:** Realtime Voice Chat ([#4198](https://github.com/UiPath/apollo-ui/issues/4198)) ([df5c12c](https://github.com/UiPath/apollo-ui/commit/df5c12ceded890f4cfbc6e7bcb1f038badd0d35b))
* **apollo-react:** Realtime Voice Chat ([#4198](https://github.com/UiPath/apollo-ui/issues/4198)) ([12b94f3](https://github.com/UiPath/apollo-ui/commit/12b94f386d1da748ed9dafaf15a7832e057b53b2))
* **apollo-react:** Realtime Voice Chat ([#4198](https://github.com/UiPath/apollo-ui/issues/4198)) ([01ef2dc](https://github.com/UiPath/apollo-ui/commit/01ef2dc26fd2e7d696252a0f2efe1cac33c017e8))
* **apollo-react:** refactor attachments in messages ([c1a934c](https://github.com/UiPath/apollo-ui/commit/c1a934c4515a83a662258d5c983c5d1b7e2d817a))
* **apollo-react:** refactor history ([117a1ec](https://github.com/UiPath/apollo-ui/commit/117a1ec68be8a70907be7821ac8164231a1ddf1d))
* **apollo-react:** refactor history ([803d01e](https://github.com/UiPath/apollo-ui/commit/803d01e2e1e4fc8eaade29f3c1115637cb17561a))
* **apollo-react:** refactor suggestions in chat ([b6ad963](https://github.com/UiPath/apollo-ui/commit/b6ad9639f111cdafb0e9af7818dcc2ed00e89704))
* **apollo-react:** refactor suggestions in chat ([85d9838](https://github.com/UiPath/apollo-ui/commit/85d983846fe1b6de6327775a4ebaf3e18e474acf))
* **apollo-react:** refactor suggestions in chat ([9d1961e](https://github.com/UiPath/apollo-ui/commit/9d1961e35b1083415557d2bef1f201a042f49f54))
* **apollo-react:** remove old index ([1ee604b](https://github.com/UiPath/apollo-ui/commit/1ee604b6a53d728bda5e3175cb455037b60db469))
* **apollo-react:** revamp autopilot citations to preserve spacings / text-stylings [PLT-86746] ([#4372](https://github.com/UiPath/apollo-ui/issues/4372)) ([116f751](https://github.com/UiPath/apollo-ui/commit/116f7518b5224b818b8a718333169d5c32c44834))
* **apollo-react:** revamp autopilot citations to preserve spacings / text-stylings [PLT-86746] ([#4372](https://github.com/UiPath/apollo-ui/issues/4372)) ([c0c3f3f](https://github.com/UiPath/apollo-ui/commit/c0c3f3fb8c81ec129c2a3e65b41049f67ad9380b))
* **apollo-react:** separate instance for docs chat ([4a7c4c2](https://github.com/UiPath/apollo-ui/commit/4a7c4c2ffeff0a653c45b94557fb3f930585f6d9))
* **apollo-react:** set input focused on suggestion click ([9309da2](https://github.com/UiPath/apollo-ui/commit/9309da26856b9089ddc6402a40f6c6a26e9d64f1))
* **apollo-react:** set input focused on suggestion click ([8f0793a](https://github.com/UiPath/apollo-ui/commit/8f0793a2615ace51797ba8d3ebb0da2266e97e41))
* **apollo-react:** store chat state per route ([12c13df](https://github.com/UiPath/apollo-ui/commit/12c13dfc13582d3b7bc26bafe2167047770d1997))
* **apollo-react:** store models and selectedModel in initial config ([0571f10](https://github.com/UiPath/apollo-ui/commit/0571f10c1d866582023b84c9481c44e6ca24cfab))
* **apollo-react:** store models and selectedModel in initial config ([e8864ed](https://github.com/UiPath/apollo-ui/commit/e8864edc492b45e94d3939983a3e29af46b9c834))
* **apollo-react:** store models and selectedModel in initial config ([b257132](https://github.com/UiPath/apollo-ui/commit/b257132ba1cafc49e1e084184ba4bd585082c7f0))
* **apollo-react:** storybook autopilot ([ad698c2](https://github.com/UiPath/apollo-ui/commit/ad698c28fdf796151f5d043c696dfc6a100b20c5))
* **apollo-react:** table & blockquote redesign ([3fd00e1](https://github.com/UiPath/apollo-ui/commit/3fd00e1c03df6e3da1fe0ce0d0575032f7e3387a))
* **apollo-react:** update docs, add prehook for citations ([2b9da70](https://github.com/UiPath/apollo-ui/commit/2b9da706fd23c70293fb2fc8a96c6e70d6c4022b))
* **apollo-react:** update docs, add prehook for citations ([dabfb71](https://github.com/UiPath/apollo-ui/commit/dabfb71adb2b2a60a7e5f730facb65e9d66798e0))
* **apollo-react:** update header & buttons to match design ([183ac5f](https://github.com/UiPath/apollo-ui/commit/183ac5f7c0c3bf22cbbd942cc4d96e631b1e1a58))
* **apollo-react:** update inline code to match design ([76fff86](https://github.com/UiPath/apollo-ui/commit/76fff86c218e879164130b6671bafe523b201f05))
* **apollo-react:** update loading to match design ([affab62](https://github.com/UiPath/apollo-ui/commit/affab6211ceed40b053c63de57f91382371853a2))
* **apollo-react:** update loading to match design ([e9fdf20](https://github.com/UiPath/apollo-ui/commit/e9fdf200993431740f65762727950a5d9d5f9182))
* **apollo-react:** update messages spacing to match design ([f4f6e50](https://github.com/UiPath/apollo-ui/commit/f4f6e5017e24450f5f506510835adc36c6f64423))
* **apollo-react:** update prompt box & add gradient ([ac08288](https://github.com/UiPath/apollo-ui/commit/ac08288e9bbd88b6d20b37149cec9cde7667a9af))
* **apollo-react:** use popover for model selection ([3647c95](https://github.com/UiPath/apollo-ui/commit/3647c95aa1d02f44ce7ce43470b96ed10ded494d))
* **apollo-react:** use tokens and add translations ([3b88f63](https://github.com/UiPath/apollo-ui/commit/3b88f63a7a9db78f3580c5cb663bfd9a993205f4))
* **apollo-react:** use tokens and add translations ([0555551](https://github.com/UiPath/apollo-ui/commit/055555143df0891e8aadccbfe56dc57f16c90052))
* **react-playground:** add components showcase ([23d6df8](https://github.com/UiPath/apollo-ui/commit/23d6df8246f1f04ddd866ffbb251db276a6cc567))

# [2.2.0](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.1.4...@uipath/apollo-react@2.2.0) (2025-12-09)


### Features

* **apollo-vertex:** add theme provider ([fc4f1b1](https://github.com/UiPath/apollo-ui/commit/fc4f1b1950bf8e9063c493d367b8d67cfe7c805b))

## [2.1.4](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.1.3...@uipath/apollo-react@2.1.4) (2025-12-09)

## [2.1.2](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.1.1...@uipath/apollo-react@2.1.2) (2025-12-05)

## [2.1.1](https://github.com/UiPath/apollo-ui/compare/@uipath/apollo-react@2.1.0...@uipath/apollo-react@2.1.1) (2025-12-05)
