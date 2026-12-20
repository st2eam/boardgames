# Game Engine audio sources

The shared controller in `src/game-engine/ui/gameAudio.tsx` is muted by default. The user enables it with the sound toggle, after which the current pack is preloaded. Every captured click produces one click cue, and each newly received game event produces one mapped feedback cue. Events with the same cue are played through an ordered queue, so a new event never resets a sound that is already playing. Different cues have independent queues and can play at the same time. Event keys include the room/session, action sequence, event index, event type, and payload so repeated transport snapshots do not replay a cue.

## Packs

- `public/audio/game-engine/dune-imperium/` contains Ogg Vorbis AudioClip exports from the user-provided `G:\SteamLibrary\steamapps\common\Dune Imperium\DuneImperium_Data` package. AssetRipper 2.0.0 was used through its local headless export interface. These files are selected from the original AudioClip objects and remain scoped to the Dune Imperium plugin.
- `public/audio/game-engine/default/` contains small generated Ogg fallback cues for the other Game Engine plugins. They are used when a plugin has no dedicated pack.

Dune public events carry `audioCue` metadata from the rules layer. `sendAgent` uses `agent`, reveal and navigation confirmations use `reveal`, commander and troop recruitment use `recruit`, sandworm effects use `sandworm`, spy actions use `spy`, deployment and conflict effects use `combat`, and resource, influence, technology and contract effects use `resource`. The event formatter ignores this metadata, so it remains an audio and replay annotation without changing the visible log.

| Cue | Dune source AudioClip | SHA-256 |
| --- | --- | --- |
| click | `ui-button1` | `3F43615A1D152BB0D5376D99C7DE10334D090E2D82A977A49F1E63F0A9E9AF49` |
| action | `fx-resourcepay-solari` | `CECE271D37CF38C0294B365015429F6CDDD85A6DCB315CBC3EE15E0F75218CAF` |
| agent | `fx-gainagent` | `547D40F37C2B96301622DE76AE39E9786FEAD455EF549A8E6E6F3D35DAAF1123` |
| reveal | `ui-prompt-reveal-open` | `589DC6756253028522E25623CCA0950F867E2BBFAE6B74C52D0161C17475B754` |
| card | `ui-card-whoosh1` | `BAA9D8AE5DADA17BC641D2DEE6F24DDA0285FE55EE5E7602CE8141DEBAF48DE4` |
| recruit | `fx-gaintroop` | `50CE45A213B10D567FFDE3A1A8D7F66728F6309B57C414E84EBAAA3C572028A9` |
| sandworm | `fx-uprising-wormgaintroop` | `85221D594D3DFA3F14EAB527222543276F44594F976C187331C7F0DD5682F9B6` |
| spy | `fx-uprising-placespy` | `18CAC055ABEF273530C70F231912C93E2D4EE1C1BF9C046AA88FAEA1943CF2A2` |
| combat | `fx-conflict-gain-garrison` | `0785146100C2180F90D0E6B2D54487BB2597FE7A2ACFB641FD0C9718DDAA872E` |
| resource | `fx-resourcegain-solari` | `0DD2B2EC14BD8F0AB31D5AD67473044B04D8E57C67E0D2E0AD1BBFD578FDC22C` |
| success | `fx-gainoratory` | `E84318CD4B097342A5DB8EDC6FD29572A105DCC03386129DBA016160A8E6845C` |
| warning | `ui-timer-urgent` | `9EDD13B52DC4506747EBA74DD8883F2AA42219AC7C2A3A186068B7FA34CF563B` |
| victory | `fx-conflict-gain` | `DFE1627914887C276D2E350736E31E137E60B6ED6286522F442E48C3EB0D758B` |
| defeat | `fx-conflict-loss` | `F2591141DAAD22DFF6F3E4F8BD16E5EDDD13AFF312AB3077925577C20A989A09` |
| notification | `ui-modalopen` | `9F675FFF6CBB8D975D1F8213CF82A0E52EAB4B980B8B1EC3EBF7073016BC910C` |
