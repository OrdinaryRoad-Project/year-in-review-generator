[简体中文](README.md) · **繁體中文** · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

<h1 align="center">
  <img src="docs/images/header.png" width="100%" alt="互動年報產生器 · Year in Review Generator · 海邊電台">
</h1>

<p align="center"><strong>跟著音樂回顧這一年與 AI 的對話，再拆開一封寫給你的年末來信。</strong></p>

**一封寫給你的年末來信。** 如果你同意讓助手根據對話寫信，它會陪你回顧當時做了哪些選擇、後來有了什麼改變，再從這些經歷出發，寫下對你來年的期盼。

[OrdinaryRoad.fun](https://ordinaryroad.fun/) · [年度回放](https://ordinaryroad.fun/year-in-review?lang=zh-TW) · [試閱範例](https://ordinaryroad.fun/year-in-review/demo?lang=zh-TW) · [登入後匯入年報](https://ordinaryroad.fun/year-in-review/reports?lang=zh-TW#upload-report)

<p align="center">
  <a href="#先看一份完整範例"><strong>先看範例</strong></a>　·　
  <a href="year-in-review-generator.html">離線產生器</a>　·　
  <a href="docs/agent-guide.md">Agent 指南</a>　·　
  <a href="docs/formats.md">匯入格式</a>　·　
  <a href="docs/components.md">元件圖鑒</a>　·　
  <a href="docs/deployment.md">部署 Pages</a>
</p>

## 做同款年報

網站支援簡體中文、繁體中文、英文、日文和韓文。獨立離線產生器和命令列目前提供簡體中文和英文。下文沿用簡體中文版的按鈕名稱。

**讓助手製作。** 把下方這段話傳給你正在使用的 AI 助手。想指定年份或工具，可以在後面補上年份或工具名稱。

```text
請用 https://github.com/OrdinaryRoad-Project/year-in-review-generator 幫我製作一份同款 AI 年報。
```

如果只傳上面這句話，助手會問一次：「我可以讀你今年在這個工具裡傳送的訊息，為你寫一封專屬的年末來信，並分析你的協作角色和 MBTI 傾向嗎？也可以只在本機做統計，附上一封根據數字寫成的短箋。」你可以只同意其中幾項，例如只寫信。已經選過，助手就不會再問。

預設依你所在時區的當年統計，只使用你已授權的目前工具紀錄。找不到紀錄時，助手會請你選取該工具的匯出檔。若要合併本機所有已授權來源，請註明「這台電腦上的所有工具」。

**年度羅盤。** 授權文字分析後，助手會根據你在對話中的選擇說明協作角色和 MBTI 傾向。直接匯入離線產生器時，程式會依本機規則分析。MBTI 優先採用你自述的類型，也可依四組跨日一致的偏好提供趣味建議。線索不足或矛盾時留白。協作風格只看時段、節奏、對話長度和工具數。若要略過協作角色和 MBTI 分析，可取消勾選文字分析，或加上 `--no-profiles`。

**用瀏覽器製作。** 在[離線產生器檔案頁](year-in-review-generator.html)點 **Download raw file**，連按兩下下載的 HTML。[試用虛構範例](#先看一份完整範例)後，在「多工具导入」選取檔案，點「生成并预览」，核對後點「下载年报 HTML」。

**離線製作免費。** 本機統計和範本回信無需帳號、模型或 API 金鑰。你可以自己寫信，也可挑選願意分享的內容交給 AI 起草。助手的費用和資料處理方式依所選服務而定。

<details>
<summary>給接到請求的 Agent</summary>

若授權範圍不明，請在讀取訊息或製作年報前，代入實際年份和工具名稱，按上例詢問一次，等對方答覆後再開始。指定年份、工具或檔案本身不代表同意讀取訊息內容。使用者已表明選擇時，不再重問，只按授權用途處理。

獲准寫信後，先讀[年末來信提示詞](docs/letter-prompt.md)的原文和補充。回顧這一年獲准使用的對話，從具體經歷寫出你的觀察和對來年的期盼。可以提出不同看法，篇幅和寫法由你決定。範本會自動加上署名。匯入原始紀錄時加上 `--letter private/letter.txt`。若只獲准寫信，另加 `--no-profiles`。已有定稿就保留原信，未獲准寫信且沒有定稿時保留統計短箋。

已有本機資料夾就直接使用，否則複製儲存庫或解壓縮原始碼。按[製作指南](docs/agent-guide.md)用 Node.js 20+ 執行 `node run.mjs`，無需安裝相依套件。介面支援 `--lang zh-CN`（預設）和 `--lang en`。繁體中文要求請以繁體中文撰寫文案和信件。

只使用現有授權範圍內的資料。單一工具用 `--only-agent` 指定實際工具名稱，原始紀錄用 `--year` 指定年份。加上 `--summary` 核對來源與訊息數。

獲准分析協作角色或 MBTI 後，親自比對對話中的選擇，只寫有依據的 `roles` 和 `mbti`，簡述依據，不引用原文。有結論時加上 `--profiles private/profiles.json`。兩項都缺乏依據或僅授權統計時使用 `--no-profiles`。只做統計時，優先使用配套文案和統計，或經授權讓本機程式統計匯出檔案，不將訊息原文交給 AI 模型。協作風格由程式依統計計算。

先交付本機 HTML 連結，說明來源、日期、時區和資料缺漏，再附上選用的[官網匯入](https://ordinaryroad.fun/year-in-review/reports?lang=zh-TW#upload-report)連結。使用者自行預覽並授權儲存統計，助手不代傳。

</details>

<p align="center">
  <img src="docs/images/journey.png" width="31%" alt="夕陽下的車窗和一天裡的訊息分布">
  <img src="docs/images/balloon.png" width="31%" alt="熱氣球飛入全年日曆的轉場">
  <img src="docs/images/letter.png" width="31%" alt="在原頁拆開的年末來信">
</p>

<p align="center"><em>海邊電台 · 主線場景隨紀錄變化，B 面最多有 8 種年度特寫。圖中使用虛構資料。</em></p>

**一直往下滾就好。** 手機上用手指向上滑，電腦上用滾輪往下滾。車窗橫移、羅盤轉圈時，手指都不用換方向。想重看一段，往回滾就行。也可以在系統設定裡開啟「减少动态效果」。[看看轉場怎麼做](docs/components.md#连续转场)

**挑一句夾進回信。** 在虛構範例的歌單裡選「写给听众的信」，點「翻到 11 月 ↗」，再點迴紋針。你可以去拆信，也可以點左上角回歌單。這一句可以替換或取下，重新整理後選擇就會清空。[試試從不同章節回看故事](docs/usage.md#回看故事与月度短句)

## 先看一份完整範例

**瀏覽器**　開啟下載的 [year-in-review-generator.html](year-in-review-generator.html)，在預覽裡向上滑動或向下捲動，先看看範例年報。下載的這個檔案可以重複製作年報。點「下载年报 HTML」後得到的另一個檔案才是你的成品。

**先選語言。** 點產生器右上角的地球圖示，在簡體中文和英文之間切換。製作時的語言決定自動文案和回信。閱讀成品時，點底部的 **ⓘ**，在「语言 / Language」中切換介面，原有文案和信件會保留。

換成自己的記錄時，在「多工具导入」中一次選好所有檔案，核對年份與關鍵字。想放入自己寫的信或 AI 起草的回信，將定稿貼到信件欄，每行一段。留空就用自動短箋。詳見[使用手冊](docs/usage.md#浏览器制作)。

想留一份方便回看，可以在產生前勾選「生成后将这份年报存入本机个人中心」。[個人中心](docs/usage.md#个人中心)也支援批次匯入舊報告。報告只儲存在目前瀏覽器，登入後也不會同步到雲端。

**命令列**　複製儲存庫，或在 GitHub 點 **Code → Download ZIP** 並解壓。在包含 `run.mjs` 的目錄用 Node.js 20+ 執行以下命令，無需 `npm install`。請保留根目錄的離線產生器，命令列會從中讀取範本和素材。

```sh
node run.mjs --lang zh-CN --config examples/report.json --stats examples/stats.json --out dist/demo.html
```

在瀏覽器開啟 `dist/demo.html`，就能看到來自 **4 個工具、89 個活躍日、2,037 條虛構訊息**的年報。[英文範例](README.en.md#try-the-demo)使用 `--lang en` 和配套的 `report.en.json`、`stats.en.json`。

<details>
<summary><strong>展開查看離線產生器和更多交互畫面</strong></summary>

![離線產生器與虛構範例的即時預覽](docs/images/studio.png)

<p align="center">
  <img src="docs/images/channels.png" width="31%" alt="用收音機切換多個工具">
  <img src="docs/images/calendar.png" width="31%" alt="點選星期查看全年分布">
  <img src="docs/images/tokens.png" width="31%" alt="按月查看已記錄的 Token">
</p>

</details>

## 換成你自己的記錄

| 手上的資料 | 怎樣製作 |
| --- | --- |
| ChatGPT、Claude Code、Codex、Copilot CLI、Gemini CLI、OpenCode、WorkBuddy | 如有壓縮檔先解壓，再選擇[支援的匯出檔案](docs/formats.md#直接导入)，可以混用多個來源。 |
| 其他助手、筆記或自建工具 | 匯入通用聊天 JSON，或轉換成[一行一條的標準記錄](docs/usage.md#有原始记录)。填入帶時區的時間 `time` 和使用者文字 `text`。使用 `--only-agent` 時，每筆記錄的 `agent` 還要填入指定工具名稱。 |
| 已經整理好的統計和文案 | 選擇「导入文案与统计」，按[文案範例](examples/report.json)和[統計範例](examples/stats.json)匯入，無需提供原始對話。 |
| 只能聊天、不能操作本機的助手 | 讓助手給出離線產生器連結和匯入方法。記錄留在自己的電腦上。 |

**幾個工具可以放進同一份年報。** 例如，同一天用一個工具傳了 3 則訊息、用另一個工具傳了 2 則，年報會顯示 **1 個活躍日、5 則訊息**。在「对话声道」裡仍能分開看。如果只有其中一個工具提供 Token 資料，總量就只包含該工具記錄的用量。

**用命令列匯入原始紀錄時必須指定 `--year`。** 以下示範如何統計單一工具的紀錄。請換成實際工具名稱、年份和解壓後的匯出檔路徑。每個檔案用一個 `--input`。只有明確要求合併多個工具時，才省略 `--only-agent`。

```sh
node run.mjs --lang zh-CN --only-agent "TOOL_NAME" --year 2026 --input private/chat.jsonl --out dist/my.html --summary
```

製作英文版時改用 `--lang en`。兩種語言的預設年度詞和檢索詞不同。要對照兩版的統計，請明確指定相同的 `--word` 和 `--terms`。

瀏覽器的「多工具导入」預填本機目前年份，固定按 UTC+8 統計。命令列預設也用 UTC+8，可用 `--offset` 指定固定偏移分鐘數，例如 `--offset=-300` 表示 UTC−5。匯入配套文案和統計時，年份與時區取自文案，已有統計不會重新計算。詳見[命令列與自訂回信](docs/usage.md#命令行)。

**年報會依你的紀錄選擇要呈現的頁面。** 只用一個工具，就會略過「对话声道」的工具比較。沒有 Token 用量紀錄，就會省略用量頁和 B 面的 Token 特寫。自動統計時，年度詞沒出現就會略過年度單曲。三組關鍵字中至少有兩組符合，才會顯示歌單頁。詳見[統計口徑](docs/usage.md#统计口径)。

如果看到「Token 用量提示」，請核對[受影響的記錄](docs/formats.md#codex-的混合记录与缺失字段)。提示僅在本機顯示，不會附在下載的年報裡。

## 把這一年裝進收藏櫃

點日曆上的一天，看它變成車站的一盞燈。列車駛過四季，往後的旅程裡，你還會撿到車票、打字機和一封蓋著郵戳的信。首次開啟時，右上角只有音樂開關。隨著你往下讀，「藏品」「目录」和「B 面」會陸續解鎖。瀏覽器允許本機儲存時，會為每份年報記住閱讀位置和已解鎖的入口。重新整理後可以接著讀，從頭再聽也保留這些入口。

<p align="center">
  <img src="docs/images/compass.png" width="30%" alt="轉動羅盤，查看四個方位的統計依據">
  <img src="docs/images/collection.png" width="30%" alt="選中燈塔，回看連續活躍日">
  <img src="docs/images/card-editor.png" width="30%" alt="在原處選擇藏品、修改卡片標題">
</p>

**跟著範例沿海岸走一圈。** 點選小時，車窗外的風箏、白帆和燈塔會隨天色更換。繼續往下滾，唱機自動換碟，熱氣球和火箭朝相反的方向橫穿畫面。到了訊號儀，旋鈕升起，變成羅盤。也可以從[章節入口](docs/usage.md#回看故事与月度短句)直達喜歡的場景。

**試試年度羅盤。** 往下滾，指針依次轉過「職務側寫」、MBTI 和「協作風格」。產生年報時，有依據的結果會寫入離線 HTML。若未列出角色，可以從八個角色中自選一個，也可以略過。瀏覽時自選的角色與 MBTI 只在本次檢視時保留，不會改寫檔案或上傳。

在範例中選 ENFP，再切到「岗位侧写」，就能看到「ENFP 型电台总制作人」。你可以自行選擇 16 型中的一種，也可以還原年報中的建議。[了解三項側寫的依據](docs/agent-guide.md#三项侧写如何生成)

**翻看藏品。** 繼續往下滾，紀念物會從展櫃一側依次滑入，旁邊的文字會講起它們的來歷。往回滾就能重看上一件。選中燈塔，點「回看这一幕」，就能回到記錄連續活躍天數的章節。看完最後一件再往下滾，展櫃會縮到右上角。之後點「藏品」就能重新展開，點「返回」接著讀剛才那一幕。

**自訂藏品卡。** 挑選物件，改寫標題，分別決定是否印上 MBTI、角色和風格。完整的 MBTI 和年報原有的角色預設勾選。自選角色和風格需另行勾選。PNG 省去推測和角色的理由、原話、回信與精確用量。**完整年報 HTML 仍保留側寫理由**，分享前請先[檢查內容](docs/usage.md#隐私与分享)。

## 翻到 B 面

**先裝飾海報。** 相機吐出的海報落穩後，右上角的「目录」就解鎖了。點「[装饰海报](docs/usage.md#装饰年度海报)」，換一幅插畫，給自己寫個稱號，從收藏櫃挑幾件紀念物貼上去。切到「数据」選 1–3 項統計，也可以全部隱藏。檢查預覽後分享 PNG，整份個人年報 HTML 留給自己。

海報和藏品卡下方都印有遊戲手把圖示和 OrdinaryRoad.fun 網址。

**聽聽背面的電台。** 停留約兩秒，或在手機上再上滑一次、電腦上再下滾一次，海報右下角就會不時掀起。第一次點紙角或海報翻面，提示就會停止，右上角解鎖「B 面」。上下捲動或點紙背上的刻度切換[年度特寫](docs/components.md#b-面)，小船背後的天色隨調頻進度變化。點「返回」或按 `Esc` 翻回正面，這時才會看到「翻到 B 面」按鈕。

![B 面的夜航電台和年度特寫](docs/images/highlights.png)

## 邀朋友一起看流星

滑到 B 面節目單末尾，點「好友匹配 · 排行」，再點「体验三位示例好友」。離線也能比較雙人契合度和全員共同節奏，按活躍日、最長連續天數或晚間訊息占比查看好友排行，再寫一句留言，儲存航行合照。

**離線看範例榜。** 點「全球排行」查看虛構暱稱和成績。你的數值單獨顯示在「我的记录」，不會上傳或排進範例榜。

<p align="center">
  <img src="docs/images/crew.png" width="310" alt="手機上的好友航線，使用虛構資料比較節奏與排行">
</p>

### 官網社群版的可選連網功能

GitHub 下載版和 GitHub Pages 都在瀏覽器本機產生報告。儲存到本機不會上傳統計。上傳統計需連網並登入官網。

在離線年報的 B 面點「登录与回看」→「我的年报」，或開啟[官網匯入](https://ordinaryroad.fun/year-in-review/reports?lang=zh-TW#upload-report)。登入後選取年報 HTML，預覽並勾選要上傳的統計。職務側寫、MBTI 和協作風格預設不勾選，選取後只儲存類型代碼。原始檔、對話、回信和側寫理由都留在本機。

**線上邀請好友。** 雙方各自儲存同一年的每日和完整分時統計，在[我的年報](https://ordinaryroad.fun/year-in-review/reports?lang=zh-TW#friends)選「好友配對」。按下「授權並產生好友碼」，將 6 碼好友碼私下傳給朋友。好友碼 24 小時內有效，可隨時撤銷。

**也想比較側寫？** 雙方各自在匯入時儲存想比較的項目，再於好友配對時勾選同意比較。只有兩人都同意才會顯示共同項目的比對結果，不公開任何一方的類型。略過這一步也能比較活動節奏。上傳摘要、好友配對和公開上榜都要分別授權。

**合併不同工具的年報。** 在[我的年報](https://ordinaryroad.fun/year-in-review/reports?lang=zh-TW#upload-report)選擇年報 HTML 或統計 JSON。核對後點「同意並上傳統計」，勾選同年、同時區、有每日統計且工具不重複的報告，點「合併並儲存」。同一天只計一個活躍日，原統計仍保留。

**線上查看真實排行。** 首頁依公開成績列出年份、工具和指標。在自己的年報裡也能查看已儲存的活躍日曆與常用模型，並用有資料的指標開啟新榜單。僅查看榜單無需上傳。想參加時，先上傳統計摘要，再選擇工具和指標，設定 Fun 暱稱，勾選同意向所有訪客公開暱稱、預設頭像和這一項成績後點「用暱稱上榜」。匿名成績不顯示你的暱稱或頭像。可隨時點「退出此榜」。[了解匹配演算法與分享範圍](docs/usage.md#好友匹配与排行) [查看公開排行榜](https://ordinaryroad.fun/year-in-review?lang=zh-TW#world)

## 隱私與發布

- 產生器在本機處理所選檔案。年報會內嵌統計、來源名、關鍵字、文案和信件。**分享前請先開啟成品檢查**，尤其是手寫引語、信件和海報。見[隱私與分享](docs/usage.md#隐私与分享)。
- 個人輸入放入 `private/`，成品放入 `dist/`，兩者預設由 Git 忽略。不要把個人檔案放入 `examples/` 或發到 Issue。敏感問題按[安全說明](SECURITY.md)報告。
- 按[部署指南](docs/deployment.md)啟用 GitHub Pages 並選擇 GitHub Actions 作為發布來源後，推送到 `main` 會觸發[自動檢查與部署](.github/workflows/pages.yml)。靜態網站只發布線上產生器、離線產生器和虛構範例。私有儲存庫的 Pages 網站也可能公開可見。

## 參與開發

[貢獻指南](CONTRIBUTING.md)包含開發環境、目錄分工和測試方法。歡迎補充新的匯出格式、特寫元件和虛構測試案例。

| 想修改什麼 | 從這裡開始 |
| --- | --- |
| 資料接入與統計 | [scripts/](scripts/) · [schema/](schema/) · [examples/](examples/) |
| 動畫、插畫與元件 | [src/](src/) · [src/components/](src/components/) · [assets/](assets/README.md) |
| 離線編輯器與驗證 | [studio/](studio/) · [tests/](tests/) · [文件](docs/) |

## 授權與聲明

原創程式碼和文件採用 [MIT](LICENSE)，允許重複使用、修改與商用，須保留版權和授權聲明。

**預設插畫、材質和配樂僅可隨產生器及年報（含配套海報）非商用使用、分享**，不授權單獨分發。分享時請保留來源和授權說明。商用前請[替換預設素材](assets/README.md#更换插画和配乐)及含有這些素材的預覽圖，更新署名並重新打包。GSAP、字型等另依各自授權，見[第三方與素材聲明](THIRD_PARTY_NOTICES.md)。

匯入內容的權利歸相應權利人。專案與列出的工具和平臺無隸屬或代言關係。
