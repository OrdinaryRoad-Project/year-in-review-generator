[简体中文](README.md) · [繁體中文](README.zh-TW.md) · **English** · [日本語](README.ja.md) · [한국어](README.ko.md)

<h1 align="center">
  <img src="docs/images/header-en.png" width="100%" alt="Year in Review Generator · Seaside Radio">
</h1>

<p align="center"><strong>Scroll through a year of AI conversations set to music, then open a year-end letter addressed to you.</strong></p>

**A letter about your year.** With your permission, your assistant looks back over the year’s conversations. It might tell you what changed its mind about you, where it sees things differently or what it hopes to hear from you next year.

[OrdinaryRoad.fun](https://ordinaryroad.fun/) · [Year in Review](https://ordinaryroad.fun/year-in-review?lang=en) · [Try the demo](https://ordinaryroad.fun/year-in-review/demo?lang=en) · [Sign in to import a report](https://ordinaryroad.fun/year-in-review/reports?lang=en#upload-report)

<p align="center">
  <a href="#try-the-demo"><strong>Try the demo</strong></a> ·
  <a href="year-in-review-generator.html">Offline generator</a> ·
  <a href="docs/agent-guide.en.md">Agent guide</a> ·
  <a href="docs/formats.md">Import formats</a> ·
  <a href="docs/components.md">Gallery</a> ·
  <a href="docs/deployment.md">GitHub Pages</a>
</p>

## Make your own

The website supports Simplified Chinese, Traditional Chinese, English, Japanese and Korean. The standalone offline generator and CLI offer Simplified Chinese and English.

**Ask an assistant.** Send the text below to the AI assistant you’re using. Add the year or tool names if you want to specify them.

```text
Please use https://github.com/OrdinaryRoad-Project/year-in-review-generator to make me an AI year in review like this one.
```

If you send just that line, the assistant asks once before it starts.

> May I read the messages you sent in this tool this year to write you a personal year-end letter and reflect on your collaboration role and MBTI tendencies? You can also choose local counts only, with a short note based on the numbers.

You can choose individual parts, such as the letter alone. If you’ve already made your choice, the assistant skips the question.

By default, the assistant uses the current year in your time zone and only the records you’ve authorized in the current tool. If it finds no records, it asks you to select an export from that tool. To combine all authorized sources, specify “all tools on this computer”.

**Annual compass.** With your permission, the assistant explains how choices in your chats suggest a role and MBTI preferences. Direct imports use local rules. The offline generator uses your stated MBTI type or suggests one when all four preferences agree across multiple days. Missing or conflicting evidence leaves the field blank. Work style uses only timing, pace, chat length and tool count. To skip role and MBTI analysis, turn off text analysis or pass `--no-profiles`.

**Use your browser.** Select **Download raw file** on the [offline generator page](year-in-review-generator.html) and open the downloaded HTML. [Try the demo](#try-the-demo), then select your files under **Import chats**. Choose **Preview**, check the numbers and select **Download HTML**.

**Offline generation is free.** Local stats and template letters require no account, AI model or API key. Write your own letter or share selected details with an assistant for a draft. Fees and data handling depend on the service.

<details>
<summary>Instructions for agents</summary>

If the user’s choice is unclear, ask the question above once, using the actual tool name and reporting year. Wait for an answer before reading messages, counting records or generating the report. Choosing a tool, year or file does not authorize you to read the messages. If the user has already chosen, proceed without asking again. Use the messages only for the parts they approved.

Use the local folder, clone the repository or extract the source ZIP. Follow the [agent guide](docs/agent-guide.en.md) and run `node run.mjs` locally with Node.js 20+. No dependencies are needed. Use `--lang en` for English or `--lang zh-CN` for Simplified Chinese.

Stay within existing permissions. For one tool, pass its exact name with `--only-agent`. For raw records, pass the year with `--year`. Use `--summary` to check sources and message counts.

When the user opts into a letter, read the [original prompt and additions](docs/letter-prompt.md) and follow the [writing guide](docs/agent-guide.en.md#customize-the-writing-on-request). Draw on specific moments across the approved period. Share an observation, even a disagreement, and a hope for the coming year. Choose your own structure. The template adds the signature. For raw imports, add `--letter private/letter.txt`. For a paired story, update `letter.paragraphs` and `dataNote`. Verify that the finished HTML contains the letter. For a letter alone, add `--no-profiles`. Preserve any final draft the user supplied. Otherwise, keep the automatic note unless the user opted into a personal letter.

With permission to analyze a role or MBTI preferences, compare the user’s choices across conversations. Write only authorized, supported `roles` and `mbti` findings with brief reasons and no quotes. Pass the file with `--profiles private/profiles.json`. Use `--no-profiles` if neither finding has enough evidence or only stats are authorized. For stats alone, use a matching story and stats pair with an automatic note or have the local CLI count authorized exports. Keep raw messages out of the assistant’s context. The generator calculates work style from statistics.

Keep files on the user’s device. Share the local HTML link first, then the sources, dates, UTC offset and gaps. Offer the [optional import page](https://ordinaryroad.fun/year-in-review/reports?lang=en#upload-report). Let users preview and approve their own uploads.

</details>

<p align="center">
  <img src="docs/images/en/journey.webp" width="31%" alt="A train window at sunset frames the hourly message chart">
  <img src="docs/images/en/balloon.webp" width="31%" alt="A hot air balloon floats over the activity calendar">
  <img src="docs/images/en/letter.webp" width="31%" alt="The year-end letter unfolds in place">
</p>

<p align="center"><em>Seaside Radio · The scenes and up to 8 highlights on Side B depend on your records. All previews use fictional data.</em></p>

**Keep scrolling down.** Swipe up on a phone or scroll down with a mouse. The view pans along the tracks and the compass turns as you go. Keep the same gesture throughout, even when the scenery moves sideways. Scroll back to replay a moment, or enable reduced motion in your device settings. [Explore the transitions](docs/components.md#连续转场)

**Clip a line to your letter.** In the demo, choose **Fan mail** in the English playlist, tap **Go to Nov ↗** to revisit November, then tap the paper clip. Open the letter or return to the playlist from the top left. You can replace or remove the line. Refreshing clears your choice. [Explore the story links](docs/usage.md#回看故事与月度短句)

## Try the demo

**In your browser** — Open the downloaded [year-in-review-generator.html](year-in-review-generator.html) and scroll through the **Fictional demo**. Keep this file to make more reports. **Download HTML** saves your finished report as a separate file.

**Choose a language.** Use the globe at the top right to switch between English and Simplified Chinese before generating the text and letter. In a finished report, use **ⓘ → Language** at the bottom to switch the interface while keeping the original writing. Some guides are in Chinese.

Under **Import chats**, choose all your exports together and check the year and keywords. To include a letter you wrote or drafted with AI, paste the final text into the letter field, one paragraph per line. Leave it blank for an automatic note. See the [browser guide](docs/usage.md#浏览器制作).

To keep a copy in your browser, check **Save a copy in My reports on this device** before generating the report. Open [My reports](docs/usage.md#个人中心) to import several older reports at once. Reports stay in this browser, with no cloud sync even when you sign in.

**From the command line** — Clone the repository or choose **Code → Download ZIP** on GitHub and extract the archive. With Node.js 20 or later, run this command in the folder containing `run.mjs`. You can skip `npm install`. Keep the bundled HTML in place because the CLI reads its template and assets.

```sh
node run.mjs --lang en --config examples/report.en.json --stats examples/stats.en.json --out dist/demo.html
```

Open `dist/demo.html` in a browser. The sample covers **4 tools, 89 active days and 2,037 fictional messages**.

<details>
<summary><strong>See the offline generator and more interactions</strong></summary>

![The offline generator with a live preview of the fictional report](docs/images/en/studio.webp)

<p align="center">
  <img src="docs/images/en/channels.webp" width="31%" alt="Tune the radio to switch between tools">
  <img src="docs/images/en/calendar.webp" width="31%" alt="Select a weekday to highlight it across the year">
  <img src="docs/images/en/tokens.webp" width="31%" alt="Explore recorded token usage by month">
</p>

</details>

## Bring your own data

| What you have                                                                       | How to use it                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ChatGPT, Claude Code, Codex, Copilot CLI, Gemini CLI, OpenCode or WorkBuddy exports | Unzip any archives and select the [supported export files](docs/formats.md#直接导入). You can mix sources.                                                                                                                                                 |
| Other assistants, notes or custom tools                                             | Import generic chat JSON or use [one JSON object per line](docs/usage.md#有原始记录). Each record needs a timestamp with a time zone (`time`) and the user’s message (`text`). With `--only-agent`, also set `agent` on every record to the selected tool. |
| A summary and your own writing                                                      | Choose **Story and stats**. Use the [report text](examples/report.en.json) and [statistics](examples/stats.en.json) examples as templates. No raw conversations required.                                                                                  |
| A chat-only assistant                                                               | Ask it for the offline generator link and import instructions. Select the files locally in your browser.                                                                                                                                                   |

**The CLI requires `--year` for raw records.** This example covers one tool. Replace the tool name, year and path with your own. Unzip exports first and pass `--input` once per file. Omit `--only-agent` only when explicitly combining tools.

```sh
node run.mjs --lang en --only-agent "TOOL_NAME" --year 2026 --input private/chat.jsonl --out dist/my.html --summary
```

Run `node run.mjs --lang en --help` for the full option list. The default language is `zh-CN`. The English setting uses `My notes` as the source, `Go` as the annual word and 12 English search terms. To compare reports across languages, use the same `--word`, `--terms`, year and UTC offset in both. The word can be up to 3 characters long. Supply 12 different comma-separated terms of up to 5 characters each.

**Choose the language before generating.** This sets the automatic story and letter. To supply your own letter, use `--letter private/letter.txt` with raw records. Use UTF-8 and put each paragraph on its own line. In the finished report, tap **ⓘ** at the bottom and use **语言 / Language** to change the interface. Your story, names and letter stay in their original language.

If you send 3 messages in one tool and 2 in another on the same day, the report shows **1 active day and 5 messages**. Use **Channels** to view each tool separately. If only one tool records token usage, the total covers just that tool.

The browser and CLI share the same renderer. **Import chats** starts with the current year on your device and groups messages by day at UTC+8. The CLI also defaults to UTC+8. Use `--offset` to set a fixed offset in minutes, such as `--offset=-300` for UTC−5. When you import a report and its matching statistics, both tools use the year and offset in the report file and keep the supplied counts. See [CLI options and custom letters](docs/usage.md#命令行).

**Your records determine which pages appear.** A report for one tool skips the comparison in **Channels**. If your records contain no token counts, the report skips both the usage page and the token highlight on Side B. In an automatic report, the song appears only if your word of the year occurs in your messages. The playlist page needs matches in at least two of the three keyword groups. See [how the numbers are calculated](docs/usage.md#统计口径).

If you see **Token usage notes**, check the [import details](docs/formats.md#codex-的混合记录与缺失字段) before sharing. The notice stays in the local editor or terminal and is omitted from the downloaded report.

## Collect your year

Pick a day on the calendar and watch it turn into a station light. Follow the train through the seasons. On your first visit, the top right shows only the music switch. As you explore, you unlock **Items**, **Menu** and **Side B**. When local storage is available, the browser remembers your place and unlocked shortcuts for each report across reloads. Starting over keeps those shortcuts.

<p align="center">
  <img src="docs/images/en/compass.webp" width="30%" alt="Turn the compass to see the evidence for each reading">
  <img src="docs/images/en/collection.webp" width="30%" alt="A lighthouse records a run of active days">
  <img src="docs/images/en/card-editor.webp" width="30%" alt="Pick keepsakes and edit the card title in place">
</p>

**Take the coastal route in the demo.** Pick an hour to change the light outside the train window. Scroll through the records to change playlists. Follow a balloon and a rocket across the screen in opposite directions. Keep scrolling to lift the tuning knob out of the instrument and watch it turn into a compass. Use the [chapter links](docs/usage.md#回看故事与月度短句) to jump to a favorite scene.

**Try the annual compass.** Scroll down through **Role**, MBTI and **Work style**. The generator saves supported results in your offline HTML. If no role is listed, pick one of eight roles or skip it. Role and MBTI choices made while reading last only until you reload or close the report. They never change the file or upload anything.

In the demo, choose ENFP and open **Role** to see it paired with Producer. You can choose any of the 16 types or restore the original suggestion. [How the three profiles work](docs/agent-guide.en.md#what-goes-into-the-three-profiles)

**Browse your collection.** Scroll down to see each keepsake slide into view as its caption flips over. Scroll up to see the previous one. Select the lighthouse and tap **Revisit** to look back at your streak. Scroll past the last keepsake and the cabinet shrinks into the top right. Tap **Items** to reopen it, then **Back** to pick up where you left off.

**Make a keepsake card.** Select **Edit card** to edit the title, pick items and toggle MBTI, role and style separately. A complete MBTI type and a role supplied with the report are on by default. Check the boxes to include a role you added yourself or your work style. The PNG omits the explanations, quotes, letters and exact usage numbers. **The full HTML report retains the explanations.** [Check before sharing](docs/usage.md#隐私与分享).

## Flip to Side B

**Make the poster yours.** When the printed poster settles into place, **Menu** unlocks in the top right. Select [**Edit poster**](docs/usage.md#装饰年度海报). Pick an illustration, write a title and add stickers from your collection. Use **Stats** to print one to three metrics or hide them all. Check the preview, share the PNG and keep the full HTML report private.

The poster and keepsake card both show a gamepad and OrdinaryRoad.fun along the bottom.

**Tune in on the reverse side.** Pause for about two seconds, swipe up again on a phone or scroll down again on a computer. The bottom right corner lifts periodically. Tap the corner or the poster to reveal Night radio. The hint stops and the **Side B** shortcut unlocks in the top right. Scroll through the [highlights](docs/components.md#b-面) or tap a mark on the dial to see the sky change behind the boat. Select **Back** or press `Esc` to flip back. The **Side B** button appears on the front only after that first flip.

![Side B radio and annual highlights](docs/images/en/highlights.webp)

## Watch the meteor shower with friends

Scroll to the end of the Side B program list. Select **Friends & rankings**, then **Try 3 demo friends**. Even offline, you can compare pairs and the whole group, rank active days, longest streaks or evening message share, and save an illustrated group portrait with a note.

**Browse offline.** Select **Global rankings** to see a demo leaderboard with fictional names and scores. Your value appears separately under **My record**. It stays on your device and is excluded from the demo leaderboard.

<p align="center">
  <img src="docs/images/en/crew.webp" width="310" alt="The friends panel on a phone with fictional activity comparisons and rankings">
</p>

### Optional online features on the official community site

Both the GitHub download and GitHub Pages editor run in your browser. Saving locally keeps your stats on your device. Uploading stats requires an internet connection and an account on the official site.

From Side B of your offline report, choose **Sign in & revisit → My reports**, or open the [official import page](https://ordinaryroad.fun/year-in-review/reports?lang=en#upload-report). Sign in, select the report HTML and review which stats to upload. Role, MBTI and collaboration style start unchecked. Selecting one saves only its code. The file, chats, letter and explanations stay on your device.

**Invite a friend online.** Both friends save daily and complete hourly counts for the same year. In [My reports](https://ordinaryroad.fun/year-in-review/reports?lang=en#friends), choose **Match friends**, then **Allow and create code**. Share the six-character code privately. It expires after 24 hours and you can revoke it sooner.

**Want to compare profiles too?** Each friend saves the desired fields at import and checks the comparison box when matching. Only when both opt in will you see which shared fields match. Neither person’s types are published. You can still compare activity patterns without profiles. Saving a summary, matching with friends and joining a public ranking each require separate consent.

**Combine reports.** In your online account, select report HTML or stats JSON files. Review the summaries and select **Agree and upload stats**. Choose reports with daily counts for different tools with the same year and UTC offset, then select **Merge and save**. The combined summary counts each active date once and keeps the originals.

**Explore live rankings.** The site lists years, tools and metrics with published scores. Your report also shows saved activity and model preferences. You can start a ranking for any available metric. Browsing requires no upload. To participate, upload a summary, choose a tool and metric, set your Fun nickname and agree to share your nickname, preset avatar and score for that metric with all visitors. Select **Join with nickname**. Anonymous entries hide your nickname and avatar. Use **Leave ranking** at any time. [See how matching and sharing work](docs/usage.md#好友匹配与排行). [Browse public rankings](https://ordinaryroad.fun/year-in-review?lang=en#world)

## Privacy and publishing

- The generator processes selected files locally. The HTML includes statistics, source names, keywords, report text and your letter. **Open the finished report before sharing it.** Check quotes, the letter and the poster for personal details. See the [sharing checklist](docs/usage.md#隐私与分享).
- Keep personal inputs in `private/` and generated reports in `dist/`. Git ignores both directories by default. Keep real records out of `examples/` and public issues. Follow the [security policy](SECURITY.md) for sensitive reports.
- To host the generator, [enable GitHub Pages](docs/deployment.md) and select **GitHub Actions** as the source. Pushes to `main` then trigger [checks and deployment](.github/workflows/pages.yml). The static site includes only the online generator, offline download and fictional demo. A Pages site can be public even when its repository is private.

## Contributing

The development commands also accept `--lang en` or `--lang zh-CN`. With dependencies installed, run `npm run build -- --lang en --out dist/demo-en.html` for the English demo. Use `npm run generate -- --lang en --help` for raw imports or `npm run stats -- --lang en --help` for statistics only.

The [contributing guide](CONTRIBUTING.md) covers setup, project structure and tests. We welcome import adapters, new highlights and test cases built from fictional records.

| Area                                    | Start here                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| Imports and statistics                  | [scripts/](scripts/) · [schema/](schema/) · [examples/](examples/)              |
| Animation, artwork and components       | [src/](src/) · [src/components/](src/components/) · [assets/](assets/README.md) |
| Offline editor, tests and documentation | [studio/](studio/) · [tests/](tests/) · [docs/](docs/)                          |

## License and credits

The original code and documentation are available under the [MIT License](LICENSE), including for commercial use. Retain the copyright and license notices when redistributing copies or substantial portions.

**The bundled illustrations, texture and soundtrack are for noncommercial use and sharing only as part of the generator, its reports and their accompanying posters.** Keep the credits and license notices. Separate redistribution is excluded. For commercial use, [replace the default assets](assets/README.md#更换插画和配乐) and any previews that contain them, update the credits and rebuild the package. GSAP, fonts and other third-party components have their own terms. See [third-party notices and asset permissions](THIRD_PARTY_NOTICES.md).

Rights to imported content remain with the respective rights holders. This independent project has no affiliation with or endorsement from the tools and platforms named here.
