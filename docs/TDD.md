# WordGlimpse · 技术设计文档

**目标版本** 1.0 GA　｜　**设计基线** GL-01 · Garden Light　｜　**修订日期** 2026-12-17

[产品需求](PRD.md)　·　**技术设计**　·　[界面与交互](UI-UX-Design.md)　·　[实施与验收](Implementation-Plan.md)

本文规定实现接口、持久化和验证方法。玩法与计分使用 [PRD 第 3–5 节](PRD.md) 的规则。颜色和排版数值只在 [UI/UX 第 2–3 节](UI-UX-Design.md) 维护。本文中的接口和目录为开发设计，尚未实现。

## 1. 应用结构

静态单页应用部署至 Cloudflare Pages 自定义域名。浏览器内生成棋盘、判题、计算成绩和保存记录。页面和词库由同一站点提供。运行时外部依赖只允许经评估的公共词典服务，限用户主动查询。禁用所有应用分析、广告 SDK 和第三方追踪。无服务端密钥、账户、数据库或远程成绩服务。

| 层 | 实现方案 | 责任与约束 |
|---|---|---|
| 页面 | React、TypeScript strict、Vite、Tailwind CSS、CSS Variables | 首页、棋盘、词卡、日历、词库、记录、设置、帮助。英式英语文本集中管理 |
| 状态 | React 局部状态与 Zustand | 临时指针状态与持久对局分离。所有输入转为相同的领域事件 |
| 游戏核心 | 纯 TypeScript，耗时生成任务交给 Web Worker | 版本化伪随机数、放置、独立验解、选词、时间、计分。显式输入时钟和种子 |
| 内容 | 静态 JSON 分片、主题清单、学习词典 | 稳定 ID、校验和、内容来源、词义、英式发音信息。构建时检查完整性 |
| 存储 | IndexedDB、LocalStorage | 前者存业务数据，后者限小型偏好。支持结构升级、备份及恢复 |
| 离线 | Web App Manifest、Service Worker、Cache Storage | 首次下载、离线可用指示、按版本升级、失败回退 |
| 工具链 | ESLint、Prettier、Vitest、React Testing Library、Playwright、GitHub Actions | 本地与 CI 复用检查命令，锁定运行时和依赖版本 |

将游戏规则、内容校验、分享编解码和持久化适配器分别置于独立模块。UI 不直接改写统计或随机数状态。浏览器 API 经适配器封装，便于模拟配额不足、离线、不可用语音及跨午夜。

### 1.1 组件职责与依赖方向

| 模块 | 输入与输出 | 唯一职责 |
|---|---|---|
| AppShell、ThemeProvider | 偏好、系统媒体查询、离线状态 → 导航、根属性、状态通知 | 处理启动与外观，不持有游戏分数 |
| HomePage、DailyCalendar、PuzzleSetup | 日期、主题、存档摘要 → Start、Resume、Restart | 区分今日、历史与普通局。旧槽位仅在新题生成成功且确认替换后更新 |
| GamePage、GameToolbar、HintMenu | 当前局与可用动作 → Pause、Continue、RequestHint、Reveal | 根据对局状态开放操作，Zen 不挂载可见的计时和积分控件 |
| BoardViewport、LetterGrid、PathOverlay | 字母、合法方向、已找路径、当前选择 → SelectPath | 视口负责平移，网格负责焦点和命中，SVG 只画路径，不拦截输入 |
| WordList、WordCard、VocabularyPage | 已找到的词或结算名单 → OpenCard、SaveWord、LookupWord | 查词只由明确点击触发，提示与已找词学习入口分离 |
| ResultsPage、StatisticsPage、SharePanel | 只读结算记录 → Replay、SharePuzzle、ShareResult | 复用同一结果投影，不在渲染、分享或刷新时写统计 |
| ListEditor、ImportPreview、RestoreDialog | 不可信文本或文件 → 校验结果、用户确认、原子提交 | 题目文件、词库和全量备份按各自类型解析，禁止自动覆盖 |
| SettingsPage、HelpPage | 已持久化偏好、平台能力 → 修改、导出、安装引导 | 不可用能力给出替代路径，首次引导可重开 |

建议工程按 `app/`、`features/`、`domain/`、`adapters/`、`workers/`、`styles/` 和 `assets/` 组织。依赖由页面指向领域接口。领域层不导入 React、Zustand、DOM、存储或网络模块。用例协调器接收事件，调用纯规则函数，提交持久化，再通知视图。Zustand 保存当前可见状态，输入悬停、滚动偏移和拖动预览只存在于组件内。

### 1.2 Garden Light 设计变量

- `styles/tokens.css` 维护语义变量与深浅两套值。Tailwind 主题别名引用同一组 CSS 变量。业务组件禁止硬编码品牌色、为深浅主题复制布局或在 JavaScript 中再维护断点表。
- 映射示例为 `--surface-page`、`--surface-card`、`--text-primary`、`--text-muted`、`--action-bg`、`--action-fg`、`--control-border`、`--divider`、`--focus-ring` 和 `--path-1` 至 `--path-7`。棋盘组件只读取语义变量，成绩图渲染时从同一已解析主题获取颜色。
- 启动前读取经校验的外观镜像。偏好为 system 时根据系统明暗解析，手动 light 或 dark 优先。将有效值写入根元素 data-theme 和 color-scheme，避免首帧闪烁。只有 system 跟随系统变化。根元素另设 data-text-size、data-colour-assist、data-motion。系统或用户任一要求减少动效即生效。
- IndexedDB 的偏好记录为准，LocalStorage 只镜像首屏需要的字段。提交成功后同步镜像并广播，恢复失败不改镜像。读不到持久化数据时回退系统主题和标准字号。外观更新不得改变 puzzleId、attemptId 或重新挂载游戏。

### 1.3 字体与插画

- `assets/fonts/` 同源托管 Fraunces 标题和 DM Sans 正文、数字及字母。优先 WOFF2，常用字重 400、700。使用 font-display: swap，优先加载正文。回退分别为 Georgia / serif 和 system-ui / sans-serif。核对拉丁扩展、英式 IPA、弯引号与重音字符覆盖，缺失字形补本地授权字体。保存许可证和来源。
- `assets/illustrations/` 用稳定主题 ID 找到原创 SVG，提供通用植物插画。定义 viewBox 和保留比例，首页装饰图 aria-hidden，标题和按钮由 HTML 渲染。图标按钮提供独立可读名称。构建检查禁止脚本和外部资源。深色用主题色替换或相应变体。
- 插画失败回退纯色背景，不阻断开局。字体就绪、字号变化或屏幕旋转时重新测量网格，不依赖字形宽度计算字母坐标。装饰资源和关键缓存清单分离，见第 6 节。

## 2. 数据契约

| 实体 | 主键与核心字段 | 约束 |
|---|---|---|
| Lexeme | lexemeId、display、gridForm、partOfSpeech、ipaGB、definition、example、sourceRef | 允许多义词分义项，词库中同一拼写可复用 |
| Theme | themeId、name、category、lexemeIds、origin、revision | 内置只读，自建可修改。主题内按 gridForm 去重 |
| PuzzleSpec | puzzleId、seed、source、themeIds、difficulty、rulesVersion、generatorVersion、contentVersion、dateKey? | 一经开局固定，不引用会被改写的用户词表 |
| BoardSnapshot | spec、grid、targets、allowedDirections、placements | 目标词原文和标准化形式均保存。恢复不依赖在线资源 |
| Attempt | attemptId、puzzleId、mode、status、foundPaths、hintsUsed、activeMs、limitMs?、outcome、score?、revision | 状态从 ready 到 playing，可暂停。结束记录只写入一次 |
| DailyRecord | dateKey + difficulty、activeAttempt、firstResult、bestResult、lastResult | 同一日期不同难度共享主题。首局不可覆盖，最佳允许为空 |
| Profile | preferences、bookmarks、stats、creditedDates、singleSave | 用完成日期集合派生连续天数。偏好与自建词条一并备份 |
| Backup | schemaVersion、appVersion、exportedAt、payload、checksum | 导入先校验版本、大小、字段和引用完整性。无法读取或遇到未知版本时保留原数据 |

分享只包含重构题目所需的信息。备份包含个人数据，单独导出。删除词库前显示影响范围，已开局的题目通过快照保持可用。恢复时先预览差异、提供当前数据备份，再确认整体替换。代际切换或单次事务确保任何失败都能保留既有可用记录。

### 2.1 存储与迁移

- 分离题目定义、当局操作和历史结果。puzzleId 标识题目，attemptId 标识一次尝试。相同题目重开使用新 attemptId。结果按 attemptId 唯一写入，首局、最佳及统计引用同一份结果。
- 建议对象仓库为 themes、lexemes、snapshots、attempts、results、daily、profile、bookmarks。普通局仅一个活动引用，每日局以日期和难度为复合键。已结算记录与进行中槽位独立。历史日期限制只影响新开补玩。
- 数据库升级先验证旧结构再分步转换。恢复前解析到临时结构，核对文件类型、版本、校验和及外键。确认后同一事务替换业务数据和偏好，最后刷新镜像及界面。校验和只用于发现损坏。备份不含浏览器缓存、临时指针、后台请求或统计标识符。
- 同一活动局多标签写入时比较 revision。旧写入被拒绝后暂停，提示加载最新存档。每次有效操作、前后台切换、暂停和结束都写检查点，计时中另每 5 秒保存有效用时。异常退出后从最后成功检查点暂停恢复，不补计离线时间。存储不可用时标记临时模式，仍允许导出当前可访问数据。

## 3. 棋盘生成与可重现性

1. 展示值保留原文。棋盘值先做 Unicode NFC，移除空格、直或弯撇号、常用连字符。其余字符先检查为 ASCII 英文字母，再转大写，按 gridForm 去重与长度过滤。报告原始行号及错误。选词前按稳定 ID 排序，避开环境相关的本地化排序。
2. 内置主题按各难度最大词数检查可用候选，优先保留至少两套不同组合。普通局生成新种子，重玩复用原快照。
3. 每日主题用本地年月日查找版本化日程。本地日期从年、月、日字段生成 YYYY-MM-DD。以固定起始日的自然日序号轮换冻结的内置主题表，再用日期和难度派生种子。构建期预验发布后一年和此前 30 天。窗口外沿用同一确定性算法，不能依赖联网取日程。保持 1.0 每日题的主题表、生成算法及内容映射兼容。
4. 将版本、日期或普通局种子、主题、难度编码为固定字节序。固定哈希、整数伪随机数算法及洗牌次序，采用 UTF-8 的 JSON 定序数组，SHA-256 前 4 字节按大端读取为 Mulberry32 初态，Fisher–Yates 洗牌。提供跨引擎基准样例。不得在生成中混入当前时间或未指定的随机源。
5. 优先尝试长词，枚举允许的起点和方向，越界或字母冲突即跳过。可共用相同字母。按固定候选顺序回溯，余格填充随机字母。
6. 独立扫描器从全盘按合法方向重找全部目标，检查数量、路径、原词、交叉、重复及家庭友好过滤。遇意外重复拼写时接受所有合法路径，只计一次。
7. 搜索预算以候选步数和重试次数控制，防止因设备速度改变同一题的输出。内置题超限使用预验证的同主题同档种子。自建题超限返回具体建议，不能吞词、卡死或降低难度。撤销任务不写入存档。

Worker 消息包含 requestId 和 PuzzleSpec，成功返回 BoardSnapshot，失败返回可定位的原因及问题词。界面只采纳最近一次未取消的 requestId。初始预算为每轮 50,000 个放置候选、最多 4 轮。超限路径必须有限终止。P3 依据低性能设备模拟和分布测试调校，影响题目输出的修改升级 generatorVersion。

## 4. 输入、计时及计分

### 4.1 可缩放棋盘 · R03、R11

以实际可用内宽 W、行列数 N 和字号对应的最小边长 M 计算。格边长取 max(M, floor(W / N))，棋盘边长为 N 倍格边长。M 和视口间距见界面设计第 3 节。用 ResizeObserver 监听容器，宽度不足时仅棋盘内部滚动。按钮和状态栏始终在滚动区域外。

- SVG 路径和网格共享同一个内容容器，viewBox 使用 N × N。以列加 0.5、行加 0.5 为线段中心。用完整棋盘的 getBoundingClientRect 将指针换算到格索引，避免重复叠加滚动量。越界结束取消选择。
- 棋盘可完整显示时，选词区允许直线拖选与双指缩放。溢出时默认平移并允许轻点首尾，明确切换 Select 后可拖选。平移手势超过移动阈值不触发点选。使用 touch-action: pan-x pan-y pinch-zoom 或 pinch-zoom 对应两种模式，手势开始前设置。旋转中止未提交的拖动，保留已经点选的首格索引。
- 拖动吸附到最近的水平、竖直或对角直线。只按输入顺序读取。先查合法路径表，再检查反序是否命中以决定是否显示方向提示。合法路径优先，反序检测永不计分。键盘使用可移动的单一 Tab 焦点和滚动到可见区域。

### 4.2 对局状态与时间

| 事件 | 状态迁移 | 原子效果 |
|---|---|---|
| 生成成功 | generating → ready → playing | 确认槽位替换，持久化快照，棋盘可操作后启动计时 |
| 选择或提示 | playing → playing | 先判断是否已到期，再判题或消耗配额。取消、重复和失败不消耗 |
| 暂停、失焦、词卡、恢复旧局 | playing → paused，旧局直接进入 paused | 隐藏题面，封存有效时长。关闭词卡后仍需显式继续 |
| 继续 | paused → playing | 重新记录单调时钟起点，不重复加入已保存时长 |
| 自行完成、确认揭晓或超时 | playing → finished | 只允许一次终态，分别记录 solved、revealed、timedOut |
| 已结束后重玩 | finished → 新 ready | 保留结果，复用题目，重新分配当局 ID |

- 所有输入经同一 SelectPath 命令。指针取消时不判题。指针与浏览器合成的 click 必须去重。已找路径、提示轨迹和临时选择分别存放，交叉只叠加线条，不混合遮挡字母。
- 以单调时钟累计前台有效用时，计时器只负责刷新显示。失焦、切后台或主动暂停时结算当前区间并存档，恢复后等待继续。倒计时以剩余有效时长判断，结束事件由唯一 attemptId 去重。
- 以单个事务写入对局结果、首次/最佳、当日记账及汇总。多标签页采用记录修订号阻止过期覆盖。切换时区时保留已开始的题目日期，按日历日期计算连续天数，不能用 24 小时差替代。

### 4.3 结算与本地日期 · R05、R06、R13

- 由一个纯函数将当局操作、有效毫秒数、提交日期和规则版本转换成不可变结果。计分公式和最佳比较顺序只取 [PRD 第 4 节](PRD.md)。基础分按整数运算，倍率用十分位整数，最后统一舍入。时间奖励使用整秒，最佳比较用有效毫秒。Zen 的 score 为空。
- 忙碌的事件循环可能延迟刷新。选择、揭晓及暂停在读状态时先核对截止时间，activeMs ≥ limitMs 时超时优先。已结束局忽略后续输入。暂停期间的关闭、旋转和恢复不会延长有效计时。
- 写入结果时，只有 Daily Challenge 且 dateKey 等于结算本地日，结果为 solved 或 revealed 时，才把 dateKey 加入 creditedDates 集合。首次按写入顺序只设一次，最佳仅比较 solved。午夜、恢复前台和时区变化时刷新首页，活动局的 dateKey 不变。
- 校验统计时从 results 重算计数、完成率、平均用时和最佳。用连续自然日遍历 creditedDates，保持跨月、夏令时和午夜的确定性。验算夹具采用 PRD 的 560 分与 380 分两例。

## 5. 学习、文件与分享边界

### 5.1 词卡与内容输入 · R07、R08

- 词卡按用户内容、内置词典的顺序读取。主动点击 Look up online 且有网络时才查询当前缺少数据的词。不得发送所在主题、文件、标识符、整表或历史。服务需支持浏览器跨域、无需私密凭据，明确内容使用范围。失败、取消或断网时不排队重发。仅播放已缓存的授权音频或已确认 localService 为 true 的 en-GB 设备语音。没有合适的发音资源时保留音标并提示。查词请求不走预取和后台同步，不在 Service Worker 缓存第三方响应。
- TXT 支持按行，CSV 正确解析引号、逗号、BOM 与换行，JSON 要求显式结构版本。统一导入预览、非法行反馈和确认。限制文件及解压后大小，用户内容按文本渲染。导出 CSV 防止电子表格公式注入。初始限额为词库文件 2 MiB、每次 5,000 行、单词展示字段 128 字符。导入前标明限额。遇无效行可纠错或明确排除后提交。词库可含超出本档长度的词，生成名单必须通过所选档位检查。

| 输入 | 最小结构 | 失败处理 |
|---|---|---|
| 手动、粘贴、TXT | 每行一个词或用逗号分隔，保留短语内的空格 | 标示行号、原值、标准化后的冲突项 |
| CSV | 首行示例为 `word,definition,example`，只有 word 必填 | 缺列、引号不配对等错误显示在预览区，保留原始输入 |
| JSON 词库 | kind=word-list、schemaVersion、name、entries，词条含 word 及可选 definition、example | 未知版本不导入，允许先导出当前模板 |
| 题目与完整备份 | kind 分别为 puzzle 与 backup，结构相互独立 | 禁止用备份当题目导入或用分享文件替换整个存档 |

### 5.2 分享契约 · R10

- 普通题和每日题分享携带生成版本、题目参数和种子。自建题只带必要词条与布局数据，使用 URL 片段承载版本化题目，发送前显示本次会包含哪些词。编码不提供保密性。以编码后总长 2,000 字符为初始兼容预算，超过时提供题目文件。校验结构、尺寸、内容及支持版本后再开局。自建题默认只试玩，用户主动保存才写入自建主题。
- 成绩图片用本地绘图生成，标记难度、结果、提示数和适用的时间/分数。提供文本、复制、系统分享和图片下载。分享失败不改变本地成绩。

- 同源应用入口通过路径路由识别分享页，题目参数建议放在 `/play#p=…` 中。解析顺序为长度限制、类型和版本、解码后大小、结构、题目合法性。只读取允许字段。内置及混合题按固定版本还原，自定义题按名单和快照独立验解。版本不支持时说明原因，禁止悄悄生成另一题。
- 共享每日题按接收者本地日期重新归类，遵循 PRD 第 6 节。尚未到达本地挑战日期时只以练习打开，不改写今日槽位。成绩文本和图片只读本地结算投影，不分享活跃存档。

## 6. PWA 与交付

### 6.1 资源清单与更新 · R09、R12

| 资源组 | 准备与读取 | 失败和更新 |
|---|---|---|
| 核心外壳 | 同源 HTML、JS、CSS、Worker、图标、Manifest、两套本地字体及必要字形 | 版本清单逐项验证。当前会话允许系统字体回退，核心未齐时不宣称离线就绪 |
| 内置内容 | 全部主题、学习文字、日程规则、必要旧版恢复参数和保底题 | 完整缓存所有分片后才能承诺未访问过的主题可离线开启 |
| 装饰与可选语音 | 本地 SVG、可选音频独立缓存，浏览器语音按能力检测 | 加载失败回退纯色、文字及 IPA。装饰失败不影响核心就绪 |
| 用户数据与查询 | 存档和用户内容只进 IndexedDB，词典调用仅由明确操作发起 | 不把外部词典请求、用户文件、备份及成绩图写入共享静态缓存 |

首次加载先提供可用界面，再缓存应用外壳、内置主题、学习文字和离线资源。仅在所有关键分片校验通过后显示 Offline ready。缓存中断可重试。更新先准备完整新版本，当前局结束或保存后切换。缓存丢失不清空 IndexedDB，旧存档和备份须通过迁移测试。离线状态允许开新局、做每日题、浏览词卡、导入导出和恢复，在线词典不可用时给出英文说明。安装与全屏能力按平台检测，缺失时保留网页玩法。

资源状态为 preparing、ready、incomplete、updateAvailable。Service Worker 以版本号隔离候选缓存和当前缓存，版本清单校验失败保留旧版。离线导航回退到同版本应用外壳，静态资源请求不回退 HTML。重新打开时检查关键资源，清理旧缓存前确认无旧页面使用。禁止未保存的对局被更新强制刷新。

### 6.2 生产流程

GitHub main 为生产分支。推送前在干净工作区验证同一提交、锁文件与构建参数。Cloudflare Pages 自动构建并绑定自定义域名。GitHub Actions 对推送再次验证，不能依赖事后检查阻止已经触发的自动部署。生产故障优先回到前一个已验证生产部署，随后同步修正 main。首次上线没有可回滚部署时准备静态维护页和修复后重新发布流程。回退前兼顾已升级的本地数据与 Service Worker。

配置 Cloudflare Pages 的生产构建为锁文件安装、类型检查、内容校验和 Vite 生产构建，输出 `dist/`。仓库 README、docs、设计预览和测试样本均不得打包进站点。发布前检查应用根路径、分享深链、缓存更新和 MIME 类型。域名迁移前提示原站用户导出备份。

## 7. 验收边界与技术核对

| 项目 | 标准 |
|---|---|
| 手机与电脑 | Windows 的 Chrome、Edge、Firefox，macOS 的 Safari、Chrome、Firefox，Android 的 Chrome、Samsung Internet，iOS 和 iPadOS 的 Safari、Chrome。按 GA 时最近两个主要版本登记 |
| 设备模拟 | Playwright Chromium、Firefox、WebKit，宽度 320、360、375、390、430、768、820、1024、1180、1280、1366、1440、1920、2560 像素。另测触控及横竖屏 |
| 证据范围 | 发布以模拟测试为准，真机可选。分别列出真实版本实测、引擎模拟和未验证项，禁止把 WebKit 通过写成全部 Safari 版本实测 |
| 自动化与质量 | 游戏核心行覆盖率 ≥95%，整体 ≥85%。单元、集成、核心 E2E、至少 10,000 局验证。无严重或高优先级缺陷、无正常路径控制台错误 |
| 可访问性和质量 | WCAG 2.2 AA 为目标，另做键盘、焦点、读屏、缩放检查。Lighthouse Performance ≥90、Accessibility ≥95、SEO ≥95。首页和游戏页使用生产构建、固定视口与冷缓存，桌面及移动各运行三次取中位数 |

### 测试分工

- Vitest 负责方向、棋盘、时钟、分值、连续天数、标准化、导入校验及备份迁移。覆盖率包含未被测试导入的生产源文件，排除静态内容、类型声明和测试夹具。
- React Testing Library 负责焦点管理、主题偏好、提示配额、词卡查询授权、导入预览和失败状态。适配器分别模拟网络、语音、存储、时区和配额。
- Playwright 负责 [实施计划第 4 节](Implementation-Plan.md) 的核心流程。三个引擎各跑代表性手机、平板、桌面尺寸，再覆盖全部 14 档视口及断点两侧。PWA 安装能力单独记录，不能把浏览器不提供安装视为对局故障。
- 组件截图覆盖浅色、深色、交叉词、错误和焦点。按普通文字至少 4.5∶1、必要的控件边界和状态标记至少 3∶1 核验。键盘任务另行核验，不用综合分替代。结果按提交、浏览器版本、视口、主题和种子归档。

### 官方参考

- [Playwright 浏览器及 WebKit 边界](https://playwright.dev/docs/browsers#webkit)
- [MDN 的 PWA 安装能力说明](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- [Cloudflare Pages Git 集成](https://developers.cloudflare.com/pages/configuration/git-integration/) 与 [生产回滚](https://developers.cloudflare.com/pages/configuration/rollbacks/)
- [MDN 触摸手势控制](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) 与 [本地合成语音识别](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)

依赖版本、词典服务、词库来源与生产域名在对应阶段核实。本文描述计划，不代表已经运行测试或配置部署。
