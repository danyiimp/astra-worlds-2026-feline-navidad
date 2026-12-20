> Build notes written by the Codex session during the challenge. Links to local artifacts (output/, full-size demo/, screenshots folders) point at files that are not part of this repository.

# FELINE NAVIDAD · YOU ARE THE TREE

## Round 2 · 2026-12-20

Play the local build at [127.0.0.1:4187](http://127.0.0.1:4187/). To start a new local preview, run `npm run build` followed by `npm run preview`. The game needs WebGL 2. All artwork, geometry and sound are generated locally.

### Play

Protect three glass ornaments through 18 attacks. Newton crouches and wiggles. When his eyes flash, he has picked a branch. Drag or swipe sideways anywhere at launch. A flick or rapid tap throws him off if he grabs a branch. Reversing too often swings the ornaments harder. When the red ornament in the corner starts rocking, give the branches time to settle.

Press and hold to shine the flashlight, then drag the spot. The round flashlight button also lets you start a beam with one tap. Distract Newton during his crouch or early in his leap. Release to recharge. The ring turns mint when he can be distracted again. The last jump still has a surprise for players who aim at the ribbon box.

### Gameplay and rendering

- The tree has six spring-driven sections. Branches, lights, the star and the hooks all follow the bend and twist. A clean dodge freezes the action for 11 simulation steps at 120 Hz, about 92 ms.
- Rug, ottoman, sofa and wardrobe launches use gravity, with body pitch, paw reach and tail motion driven by the flight. The camera follows from the same side throughout all three waves.
- The glass uses clearcoat and a room environment captured by a Three.js `CubeCamera` and filtered by `PMREMGenerator`. It is baked at startup and after graphics context restoration. The room backdrop retains depth for moving objects and lighting.
- The renderer reuses geometry for the wires, batches the small ornaments, caches the shadow map and caps the drawing buffer on dense displays. In a matched 1080p launch the final mesh changes reduced draw calls from 210 to 190. Median time for the pose update went from 0.99 to 0.57 ms on this Mac.

### Gallery

[Opening](screenshots_r2/r2_opening.png) · [Dodge](screenshots_r2/r2_tree_dodge.png) · [Lure](screenshots_r2/r2_flashlight_lure.png) · [Wardrobe](screenshots_r2/r2_wardrobe_leap.png) · [Portrait](screenshots_r2/r2_mobile_view.png) · [Modern Christmas](screenshots_r2/r2_ending.png)

### Walkthrough

[1080p60 master](demo/demo_r2.mp4) · [1080p30 mobile copy](demo/demo_r2_mobile.mp4)

The 81.6-second film follows two playthroughs with real pointer input and the game's own Web Audio. Remotion adds brief gesture traces. The glass and crouch close-ups and selected half-speed shots are specific to the film. Normal play keeps the same camera angle throughout all three waves.

Both files are fast-start H.264 with 48 kHz stereo AAC. The master has 4,896 frames and is 438.52 MB. The mobile copy has 2,448 frames and is 26.47 MB. I checked every video timestamp and compared every decoded frame at reduced resolution to the source recording. Both files passed playback and 18 seeks each in Chrome.

| Time | Moment |
| --- | --- |
| 00:05 | First swipe and close call |
| 00:07 | Light on the rug |
| 00:10 | Branch grab and flick |
| 00:12 | Swinging red glass |
| 00:25 | Modern Christmas |
| 00:30 | Crouch and wiggle |
| 00:44 | Sofa pounce |
| 00:59 | Wardrobe leap |
| 01:17 | Silent Night with all three ornaments |

### Verification

`npm run build` passed. All ten rebuilt files matched the capture build. Playwright drove regular, visible Chrome 159 on Apple M5 Pro with ANGLE Metal. These three runs used the normal game URL, default browser timing and actual mouse or touch events. Each finished the 18 attacks with all three ornaments, then passed replay, pause and resume. Console, WebGL and network error counts were zero.

| Viewport | Input | Mean FPS | Lowest complete second | 95th percentile frame interval |
| --- | --- | ---: | ---: | ---: |
| 1920 × 1080 | Mouse | 59.93 | 56 | 26.7 ms |
| 390 × 844 | Touch, DPR 3 | 60.00 | 59 | 26.5 ms |
| 844 × 390 | Touch, DPR 3 | 60.00 | 59 | 26.8 ms |

Measurements cover about 46 seconds per run, from Play to the ending. The phone sizes use Chrome emulation on the Mac. All 135 complete one-second windows met the 55 FPS floor. Frame intervals varied and heavy competing work caused slower runs during development. A constant 16.7 ms interval and physical phone performance remain unverified.

I also ran a mixed-control playthrough at each size, using game state to time actual mouse and touch input at normal speed. Each run finished with 11 dodges, four shake-offs, three successful lures and all three ornaments. Those runs averaged 60.0, 59.3 and 60.0 FPS respectively.

Separate input checks exercised rotation, flashlight tracking and recharge, midair diversion, rapid taps, wheel gestures and both endings. The measured tree-top swings were 22.35° left and 22.31° right at the first dodge. The capture matched 426 pointer events and 80 logged game events. All 60 repeated source frames occurred during the 12 deliberate hit-stops.

## Round 1 archive · 37b595c

The following entries describe the previous build. Its controls, gallery and walkthrough are preserved here for comparison.

Local continuation of 1219-140321-dec670. Work in the existing Three.js project. No publishing, submissions, social posts or remote Git operations. All times in UTC.

## 2026-12-19 20:55 · Intake

- Preserved the interrupted source and previous screenshots. The old dist predates the last source changes and is unverified.
- A in progress. Inspect HUD, controls, boot, simulation and page, run the source in Chrome, then validate the build and WebGL.
- B through G pending. Upgrade Newton and jump, improve HUD, art-direct the first frame, exercise all phases and endings, measure and optimize 1080p, capture stills and a stereo 60 fps walkthrough, rebuild and verify dist.
- Append a checkpoint and report to the local receiver at 127.0.0.1:8780/api/report after each milestone.

## 2026-12-19 20:59 · A complete

- Local Git baseline 887127c. Kept historical screenshots on disk. No Git remotes. Saved untouched opening in screenshots/check_A_before.png and first leap in screenshots/check_A_runtime.png.
- Audited index.html, main, game, input and HUD. Fixed missing loading overlay, WebGL initialization fallback, stuck keys and gestures on pause or blur, hidden UI on restart and postcard overlap. Added left and right arrow keys and A/D as alternatives to mouse and touch.
- npm run build passed. Playwright drove the local dist at 127.0.0.1:4187 in isolated headless Chrome 159 on Apple M5 Pro Metal. Verified the cover actually appeared, Play, pause/resume, reset, view cycle, sound, lures, drag and release, jingle, all three waves and four outcomes, the full Cinema simulation and touch at 390×844, 844×390, 360×720 and 1280×720. Zero console errors, warnings, page errors and WebGL errors. Simulation used fixed steps for long runs. Logs in output/playwright/A*.log. Local report A confirmed by readback.
- Next B. Preserve the existing rig, camera modes, dynamics and replay while replacing kitten proportions, coat and performance.

## 2026-12-19 21:09 · B in progress

- Reshaped the skull, muzzle, lids, irises, ears, torso and stance. Reworked the tabby pattern, fur lighting, feet, tail and suspended belly. Updated the wind-up, flight pitch, perch, paw contacts, replay state, velocity blur and camera impulse on landing.
- Built and inspected side, portrait, attack, cling, sleep, wardrobe and wire views. Intermediate captures and the one-off Playwright drivers are in output/playwright. The local preview on 4187 serves dist, dev on 5188. The game has kept its own 120 Hz simulation.
- Next check branch contact, visibility of the star and the final A regression pass. Milestone B report still pending.

## 2026-12-19 21:12 · B complete

- Finished paw placement on moving tips, shoulder and leg articulation, damped belly sway, spring-loaded landing, localized flight blur and the impact shake with falling needles. Reinforced the top stem in compression so the star remains visible. This is a sculpted, stylized WebGL cat with fur shells, strand geometry and procedural mackerel markings.
- Built and passed the Chrome regression including four outcomes and Cinema. Recorded all 3 catches at 7 kg. Measured tip-to-paw-midpoint distance below 0.001 scene units at 7.90 s and 68.71 s in the rug game and wardrobe Cinema shots. The sofa uses a separate string grip. Trunk tilt reached 0.52 rad in that wardrobe shot. No console, page or WebGL errors in B_final*.log or the 1080p capture.
- 1920×1080 stills in screenshots/check_B_{Newton,launch,flight,impact}.png. Report B saved and read back. Next C, phone-scale controls and prompts.

## 2026-12-19 21:18 · C complete

- The dodge cue is now 74.7 CSS px at 1920×1080, up from 15. It pulses and shows the direction, switching to a swipe icon on touch. Added cues for preparation, balance, jingle and the box. Increased type and controls throughout the HUD and pause menu.
- Chrome keyboard play followed the indicated arrow with a 0.172 s response. Ten dodges, zero hits, all three heirlooms and Silent Night. Corrected title bounds after the first layout pass. The follow-up covered seven touch and six desktop viewport configurations, 320×568 to 2560×1440. No overlaps in the checked states, console or WebGL errors. Rechecked actual swipe, jingle and ribbon-to-box input at four sizes. Build passed.
- Report C verified. Screenshots in screenshots/check_C_lean.png and check_C_swipe.png, logs in output/playwright/C-{follow,touch,keyboard,gesture}.log. Next D. Capture the evolved scene against check_D_before.png and update both loading plates.

## 2026-12-19 21:30 · D in progress

- Reframed the inside camera and eased into gameplay. Routed wires and foliage away from the hearth, clock and cat. Gave the ruby, fluted gold, frosted emerald and secondary ornaments different optics. Added near-lens bokeh, adaptive focus, film grading and antialiased whiskers. Adjusted title typography and button placement.
- Inspected eight opening candidates and five aspect-specific loading plates. Saved 1080p comparison in screenshots/check_D_before.png and check_D_after.png. Updated index.html to select the matching poster, only one per viewport. Next exercise the new branches and the built cover before report D.

## 2026-12-19 21:31 · D complete

- Confirmed that the regular build without studio mode loaded just one of the five local plates for each of 390×844, 768×1024, 1024×768, 1920×1080 and 2160×920. At 1080p the plate appeared after 65 ms and Chrome reported the live view at 1.98 s in this local sample. Logs in output/playwright/D-cold.log.
- npm run build and the four-ending gameplay regression passed. The visible arrows still led to ten misses and all three heirlooms. Branch 6 still opened the box using touch on all four tested screens. No console, page, network or WebGL errors in D-{audit,touch,follow,cold}.log. Local report D confirmed.
- E next. Measure real 1080p GPU frame delivery, identify expensive passes, preserve visual quality and verify all modes. Frames at or below 16.7 ms and minimal >20 ms outliers are the target. Compare with the same Chrome/Metal settings before and after.

## 2026-12-19 21:42 · E measurement checkpoint

- 1920×1080 at DPR 1, Apple M5 Pro, Chrome 159 ANGLE Metal. The headless browser delivered 22–36 fps across views and only 21.6 fps in the no-WebGL control. In a separate headed Chrome profile the same still-scene stress samples were 115–120 fps. Full play below used default headed Chrome timing, real input and active Web Audio, no uncapping or time stepping.
- Baseline 90 s night on b85692a was 87.95 fps overall, wave means 108.19 / 84.80 / 71.32, p95 20.60 ms. 11 of 90 whole one-second windows below 60. All three heirlooms survived.
- Combined grading and tone mapping, kept 4× MSAA on the scene only and prioritized live reflections by projected size. Repeated the same route at 102.49 fps overall, 105.43 / 101.96 / 100.16 per wave, p95 16.40 ms. 3 of 90 windows below 60, low 54. Runs are sensitive to host workload. Five matching 1080p stills differed by at most 1/255 per RGB channel. The animated HUD was checked separately. Evidence in output/playwright/E-live-base and E-live-1, plus E0-speed and E1-speed for the uncapped GPU diagnostics.
- Full real-time Cinema is running (local log output/playwright/E-film.log, session 90624). Next inspect draw overhead, remaining low windows and normal launch. Report E pending.

## 2026-12-19 22:03 · E complete

- Combined static meshes on the muzzle and independently moving gift parts, instanced toe details, reused limb cross sections. The jump diagnostic fell from 1,034 to 823 and then 654 draw calls. Fixed a second jump after waiting on the title, improved tracking of the sofa launch and wardrobe return, and buffered a second explicit jingle pressed just before cooldown ends while Newton is attached.
- Checked all three waves and the Silent Night, Modern Christmas, Fallen and secret Box routes. Checked restart, pause, controls, sound, 15 combinations of delayed start and input, and jingle intervals of 0.39, 0.48, 0.54 and 0.67 s. 116 s Cinema ran for 115.99 s in headed Chrome, 111.72 fps, 16 camera positions, all 7 cat states, 99 stored replay poses at 100× slowdown, the box and after-credits eyes. No page, console or WebGL errors.
- Latest production-mode run without studio, normal clock, isolated headless Chrome 159 on Apple M5 Pro Metal, DPR 1 and 1920×1080 with frame limiter and GPU VSync disabled. 8,465 frames in 90.83 sampled seconds, 93.19 fps overall. 104.99 / 87.97 / 86.90 across the waves. Frame intervals p50 8.9 ms, p95 23.1 ms, p99 40.7 ms. Two of 90 whole one-second windows below 60, low 48 fps, one stall of 488 ms. Midnight with all three heirlooms. High average, no guarantee of locked 60 on this shared Mac.
- For comparable one-second windows counted from the first sampled frame, the earlier headed baseline had 10 low windows (minimum 29), first optimization had 3 (minimum 46) and Cinema had 1 (minimum 50). The preceding checkpoint used windows from the click instead. A run that switched to Cinema mid-game was discarded. One earlier all-wave run lost the crimson ornament and reached Modern Christmas, prompting the repeat-input fix. Raw time samples in output/playwright/{E-live-base,E-live-1,E-film,E5-game-GPU}/full.json. GPU throughput and visible-window performance are distinct. Roll back the graphics optimizations to b85692a if needed.
- E report verified. Evidence in screenshots/check_E_{midnight,cinema}.png. F in progress. The two-route walkthrough driver in output/playwright/timeline.mjs produced 7,906 simulation frames ending in Silent Night and Box. Next verify the stereo mix and capture the 4K plates and 1080p60 video. Keep the existing app assets local.

## 2026-12-19 22:07 · F capture checkpoint

- 11 PNGs rendered and verified at 3840×2160 in screenshots/final_*.png. Raw drawing buffer checked at 4K. Selected frames are listed in output/playwright/stills4k/frames.json. The 1080p60 pilot decoded correctly, 113 distinct frames and no WebGL or console errors.
- The demo is a recorded playthrough, with additional cameras and a few slow-motion beats. Its first route earns Silent Night, then a second run opens the ribbon box and reaches the extra eyes. Video and sound use the same timeline of 7,906 frames, 60 fps, one or two simulation ticks per output frame. Master schedule in output/playwright/draft/timeline.json. Stereo PCM rendering in output/playwright/sound (session 12660).
- Video recording driver output/playwright/record.mjs writes 10 verified clips and progress.jsonl under output/playwright/movie. It only promotes a clip from .pending.mp4 once ffprobe verifies the count, resolution and rate. Resume after an interruption using RESUME=1 OUT=output/playwright/movie W=1920 H=1080 FLAGS='--disable-frame-rate-limit --disable-gpu-vsync' node output/playwright/use.mjs record against the same local build at port 4187. Next verify the complete video, mux the stereo track and recheck all deliverables before report F.

## 2026-12-19 22:09 · F sound checkpoint

- The in-game score, purr, fire, movement, impacts, bells and box were scheduled against the same events as the video. Verified the full event list and endings match. Offline Web Audio rendered 6,324,800 samples per channel, 48 kHz stereo. Tested excerpts by ear. The mastered AAC mix in output/playwright/sound/game.m4a measured −16.6 LUFS integrated, −1.9 dB true peak and 7.8 LU range.
- Full real-frame export is in session 52030. The log at output/playwright/movie.log reports frame number, stage, camera and duplicate count. Do not start a second recorder if the first is running. Dist is currently the fe3762f game, and the final G rebuild is still required.

## 2026-12-19 22:17 · F review checkpoint

- 15 individual 4K PNGs now include all four endings, clean and titled opening, three action HUDs and detail angles. The selected final_cat_jump is the wardrobe launch at output frame 4375. The selected final_reflection is a macro during Cinema at 26.65 s. The remaining alternate endings were played through on the game clock. Quick visual index in screenshots/final_overview.jpg and the original versus final in screenshots/check_before_after.jpg.
- Muxed and decoded a temporary 1,786-frame excerpt, checked exact PTS spacing through the clip seam, sampled video against direct frames and compared AAC with the source. Full validation still pending. When all ten clips have completed, run python3 output/playwright/mux.py and python3 output/playwright/audiovisual.py. These one-off local tools live outside the game source. No remote or publication step.

## 2026-12-19 22:30 · F walkthrough checkpoint

- Capture session 52030 has passed the midnight success and reached the sleeping cat. Clips 00–07 are verified. Eight repeated source frames at the 105.7 s transition were checked against the intentional fade between the two runs. Keep the 60 Hz timeline intact.
- Validated all 15 PNGs as distinct, readable 3840×2160 images. The local monitor indexes the preview files in ../worlds/feline-navidad, independently of the screenshot paths in POST reports. Its listener was verified on 127.0.0.1:8780. Added eight small previews beside the earlier four without changing them, then read all eight through the monitor.
- After muxing and decoding the final MP4 also run node output/playwright/playback.mjs. The five-point test on the first assembled excerpt passed in Chrome. Final check still required for the complete file. Compare the final rebuilt dist to output/playwright/dist-for-capture.sha256 and check the loopback dashboard with output/playwright/release-check.mjs.

## 2026-12-19 22:34 · F complete

- The final local movie is [demo/demo.mp4](demo/demo.mp4), 431,167,727 bytes. SHA-256 c73f2562ba2db9cec75fe56ac3417b1d8f9449f4049efbc83a45ea21ce746b6f. MP4 with fast start, H.264 High 4.2, 1920×1080 at exactly 60 fps, AAC-LC stereo 48 kHz. Both streams are 131.766667 seconds. Every one of the 7,906 video timestamps was checked at exactly 1/60 s spacing. Fixed-step recording took 1,451.6 s wall time, separate from the real gameplay measurements above.
- Fully decoded the MP4. All 12 sampled visual checks matched direct captures. Stereo AAC matched the scheduled PCM at 12 independent time ranges (correlation 0.990 or higher). Confirmed the fades between runs, before the eyes and into the final title. No extended still frames during action. Play and seek in Chrome passed at 14 points through 130.23 s. Verified the loopback copy and byte-range playback. Evidence in output/playwright/{verified-demo,verified-player,final-media}.json and demo-decoded.jpg.
- Watch the rug at 00:06, sofa at 00:39, wardrobe at 01:09, midnight at 01:41 and the second route at 01:46. No outside footage, music or artwork. The recorded game uses directed camera cuts and selected half-speed action.
- [Overview](screenshots/final_overview.jpg) · [Before and after](screenshots/check_before_after.jpg) · [Opening](screenshots/final_opening.png) · [Launch](screenshots/final_cat_jump.png) · [Wave I](screenshots/final_gameplay_1.png) · [Wave II](screenshots/final_gameplay_2.png) · [Wave III](screenshots/final_gameplay_3.png) · [Midnight](screenshots/final_ending.png)
- Report F verified. G next, clean dist rebuild, local artifact comparison and browser smoke.

## 2026-12-19 22:42 · G verification checkpoint

- Final npm run build passed including tsc --noEmit and Vite. All 10 generated files had the same hashes as the dist used for the demo. Added a static copy for the existing loopback monitor and verified all 10 by HTTP against disk. The project remains the source of truth. No publishing or submission.
- Replayed the final package through its monitor URL. Confirmed four endings, restart, the box on all four touch sizes and browser sound. Full normal-clock games used keyboard input via the visible prompts without a studio parameter. No console, page, network or WebGL errors.
- On the same build the second uncapped headless sample gave 60.52 fps, compared with 93.19 fps in E. A default headed run later gave 30.11 fps, p95 38.0 ms. In a separate focused window with the same default browser timing, 110-frame control samples gave 30.03 fps with the game, 30.04 with the renderer disabled and 29.97 when restored. A blank page delivered 21.95 fps and no frame intervals below 20 ms. This limits the live display claim. The file frame rate is independent of these scheduling conditions. No display, power or browser profile settings were changed.
- Final separate uncapped headed diagnostic in output/playwright/G-throughput.log, session 73127. Check report G and the seven local receipts before closing.

## 2026-12-19 22:44 · G complete

The final playable build, [walkthrough](demo/demo.mp4), [4K gallery](screenshots/final_overview.jpg) and [before / after](screenshots/check_before_after.jpg) are complete. All seven POST reports A through G were acknowledged with HTTP 200 and appeared in the local event log. The world status is done. All artifacts are local. No Git remote, public hosting, submission or social post.

- [Play on this Mac](http://127.0.0.1:8780/worlds/feline-navidad/dist/) · [Watch on this Mac](http://127.0.0.1:8780/worlds/feline-navidad/demo/demo.mp4). The existing loopback monitor serves a verified copy under ../worlds/feline-navidad/. The working build remains in dist/. If the monitor is off, npm run preview serves dist at http://127.0.0.1:4187/.
- Move the mouse, use the arrow keys or A/D, or swipe to lean after the jump. Drag then release a branch to whip. 1/2/3 guide a light. Space or Jingle shakes the tree. P pauses, V cycles cameras, C runs Cinema. Pull the low ornament into the bow and use 1 to lead Newton into the box.
- Final real-time 1080p run in a separate visible Chrome window with --disable-frame-rate-limit and --disable-gpu-vsync averaged 110.43 fps. 9,990 frames over 90.46 s, p50 7.9 ms, p95 18.3 ms, p99 31.8 ms. The three waves averaged 138.25, 96.70 and 96.75 fps. 3 of 90 whole one-second windows below 60, low 50. The default-timing focused window averaged 30.11 fps in the immediately preceding test. Even disabling the renderer in the control test left the callbacks near 30 Hz. Steady 60 live was not established. The constant 60 fps MP4 is independently verified.
- Both of those production runs reached midnight with 3 of 3 intact via actual controls. Final package checks recorded zero console, page, network or WebGL errors. Evidence in output/playwright/G-{build,match,audit,touch,play,visible,cadence,throughput}.log. The monitored copy and the recording build match the SHA-256 manifest for all 10 dist files. All 15 individual PNGs passed integrity and size checks. The demo remains in demo/demo.mp4 and shares its checksum with the local monitor copy.
- Local source and stills are in Git. The generated dist, MP4 and local one-off verification assets under output/playwright are intentionally outside Git. The last game source change is fe3762f.
