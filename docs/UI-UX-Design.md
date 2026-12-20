# WordGlimpse · UI/UX 竞品调研与设计报告

**目标版本** 1.1　｜　**设计基线** SP-01 · Sunburst Pop（单主题活力配色）　｜　**修订日期** 2026-12-20

[产品需求](PRD.md)　·　[技术设计](TDD.md)　·　**界面与交互**　·　[实施与验收](Implementation-Plan.md)

首页先回答“今天有什么题”，游戏页优先让玩家看清棋盘与剩余词，结算页提供复习入口。学习信息按需打开，找到单词时不中断下一次选词。

## 1. 竞品证据与设计取舍

调研依据为公开游戏页面、官方帮助、公开游戏截图和交互说明。以下采用公开可核对的功能作为参考，尚未对竞品进行逐设备可用性实验。样本按交互问题选取，无流量排名含义。

| 参考产品 | 能核实的界面与交互 | WordGlimpse 的选择 | 验证任务 |
|---|---|---|---|
| [Arkadium Daily](https://support.arkadium.com/en/support/solutions/articles/44001893323--daily-word-search-how-to-play-scoring) | 日历选题并显示历史进度，未找到词与提示集中在侧区 | 首页直达今日题，历史日历单独进入。词表、提示与棋盘保持可见关联 | 回访用户找到昨日未完成的 Hard 棋盘 |
| [RelaxPlays](https://relaxplays.com/play/word-search/) | 直线吸附、首尾点选、柔和高亮、字号调节 | 拖动与两次点选并存，书写顺序错误时提供一次轻提示 | 单手在小屏选择一条从右向左的长词 |
| [Word Search 365](https://www.wordsearch365.com/) | Classic 中允许选主题、难度或随机题目 | 快速开局沿用最近配置。自选主题时先展示适合的难度 | 从首页开始一局随机 Medium |
| [Word Search Labs](https://wordsearchlabs.com/) | 在编辑区自动预览题目，可调整词与方向 | 内置难度决定方向，导入后预览可用数和错误行 | 粘贴含相同词及标点的列表，修复后开始 |
| [WordSearch.cc](https://wordsearch.cc/) | 尺寸与提示控制，出题时区分可放入和放不下的词 | 明确解释不能加入的原因，按用户最终确认的名单出题 | 导入超长词后能直接修改，未丢失有效输入 |
| [Online Word Search](https://www.online-wordsearch.com/accessibility) | 键盘选首尾、读屏行列播报、用线型区分高亮 | 给棋盘提供可见焦点、状态播报、非颜色标记与可取消选择 | 不用鼠标完成一局，并听到剩余词数 |

**核心取舍**。将首页的每日题和普通续玩分别命名，避免玩家误开新局。将正确选择、已找到单词和揭晓答案用三类外观区分。学习卡只在主动查看时展开。所有正式稿使用原创排版和视觉元素。

## 2. Sunburst Pop 视觉规范 · R01、R11

面向青少年与成年人，采用单一明亮活力模式（移除 Dark / Light 双模式切换），以温暖奶油白画布、纯白立体卡片、深靛蓝文字、电光靛蓝主按钮和 7 色高饱和荧光笔路径构建轻快现代的益智游戏体验。所有插图均使用显式十六进制色值与渐变（避免 `<img>` 中引用 CSS 变量导致渲染异常），并按每日主题分类动态匹配。

### 2.1 语义配色（统一单模式）

| 变量 | 色值 | 使用范围 |
|---|---|---|
| `--surface-page` | #FFFBF2 | 温暖奶油白页面底色 |
| `--surface-card` | #FFFFFF | 纯白棋盘、卡片、弹窗 |
| `--text-primary` | #1E1B4B | 标题、棋盘字母、主要文字（对比度 14.8:1） |
| `--text-muted` | #5B567D | 说明、已找词文字（对比度 6.3:1） |
| `--action-bg` | #5B4BFF | 电光靛蓝主按钮、进度条及选中轮廓 |
| `--action-fg` | #FFFFFF | 主按钮文字（对比度 5.6:1） |
| `--surface-tint` | #F3EEFF | 柔和薰衣草悬停、导航高亮、已找词底色 |
| `--surface-warm` | #FFF2D9 | 阳光金提示按钮、连胜徽章底色 |
| `--divider` | #E6E0F2 | 卡片描边与装饰分隔线 |
| `--control-border` | #C9C1E0 | 次要按钮与输入框轮廓 |
| `--focus-ring` | #FF6B00 | 3px 高可见橘红焦点外圈 |
| `--danger` | #E11D48 | 非法输入、不可恢复操作的文字与标识 |

棋盘路径 `--path-1` 至 `--path-7` 依次轮换：`#6EE7B7`（薄荷绿）、`#FDBA74`（蜜桃橘）、`#7DD3FC`（晴空蓝）、`#F9A8D4`（莓果粉）、`#FDE047`（柠檬黄）、`#C4B5FD`（薰衣草紫）、`#FDA4AF`（珊瑚红）。右侧词表中的已找到单词同步显示对应的同色圆点标记。色觉辅助模式继续支持实线、短划线、点线区分。

### 2.2 字体、图形与间距

| 项目 | 桌面 | 手机与窄屏 |
|---|---|---|
| 品牌与常规页面标题 | Outfit 700 / 800，26 / 44px | 21 / 33px |
| 今日主题 | Outfit 800，48–56px | 36px，长标题允许分行 |
| 二级标题 | Outfit 700 / 800，28px | 24px |
| 正文、数字、控件 | DM Sans 400 / 500 / 700，正文 16px，行高约 1.5 | 正文 16px，次要说明 14px，计时使用等宽数字 |
| 字母 | DM Sans 700 / 800，大写，居中，禁用文本选择 | 标准字号随格宽变化，单独处理大字模式 |
| 间距与圆角 | 4px 间距基数，卡片间距 20–24px，卡片圆角 24px | 卡片间距 12–16px，圆角 18–24px |
| 触控 | 主按钮 46–52px（带 3px 轻拟物按压阴影），按钮命中区至少 44px | 命中区不随屏幕缩小 |

首页今日挑战卡片右侧按主题类别动态展示 6 套原创扁平几何彩色矢量插图（`hero-tech`、`hero-travel`、`hero-nature`、`hero-food`、`hero-culture`、`hero-active`），结算页展示庆祝奖杯徽章（`celebration-badge`）。主题图仅用于氛围点缀，不承载独有操作信息。

## 3. 响应式棋盘与输入 · R03、R11

### 3.1 页面布局

| CSS 视口宽度 | 导航与首页 | 游戏页 |
|---|---|---|
| >980px | 完整导航，内容最大 1120px，今日题横向，三列模式 | 总宽最大 956px，左棋盘右词表，约 1.58∶1 |
| 841–980px | 收紧间距，保留主导航 | 双栏，词表两列 |
| 701–840px | 折叠菜单，保留外观与连续天数 | 平板双栏，词表两列，内容空间不足时优先改为上下布局 |
| 381–700px | 插画置顶，三个模式纵向排列 | 状态栏、棋盘、词表、操作区依次排列，词表最多三列 |
| ≤380px | 收起次要导航，页边距 12px | 词表最多两列，卡片内边距 8px，主操作可换行 |

断点按 CSS 像素判断。两栏无法同时容纳棋盘和 248px 的词表时切换上下布局。长主题、词表和文件名允许完整换行，不能仅通过悬停查看。横屏高度不足时允许纵向滚动，不能使棋盘按钮覆盖字母。底部留出系统安全区。

### 3.2 格子大小与移动

- 用户字号提供 Standard、Large、Extra Large。正文分别按 1、1.125、1.25 倍缩放，最小格边长分别为 24、32、40px。标准字母建议为格宽的 48%，最小 14px、最大 29px。大字档提高字母下限至 17、20px。保留浏览器页面缩放。
- 以实际内宽决定网格是否溢出，计算公式见 TDD 第 4.1 节。320px 屏幕扣除左右各 12px 页边、8px 内边及 1px 边框，内宽为 278px。Medium 每格 27px，棋盘 270px。Expert 每格最小 24px，棋盘 360px，横向需移动 82px。只滚动棋盘视口。
- 完整显示时直接拖选或两点选词。溢出时默认 Move，可平移并轻点首尾。Select 支持拖选。起点移出屏幕后在上方保留 “Starts at A · Row 3, column 2” 和 Cancel。切换模式、放大或旋转不清除已确认的首格，取消未完成的拖动。
- 使用方向键逐格移动，焦点自动滚入视口。Tab 只进入网格一次，第二次离开。Enter 或 Space 指定首尾。Esc 先关闭最上层弹窗，否则取消选择。键盘和两次点选都能完成整局。

### 3.3 棋盘状态优先级

| 触发 | 可见反馈 | 辅助反馈 |
|---|---|---|
| 选择起点、拖动 | 起点描边，合法直线路径预览，松手判定 | 播报起始字符及行列，避免逐帧朗读 |
| 反向误选 | 首次提示 “Start with the first letter.”，清除临时线 | 不扣分，不消耗提示 |
| 正确与重复 | 正确则高亮并划销。重复保留原状态 | “Castle found. 3 words left.”，不重复播报成功 |
| 提示 | 目标格虚线框和起点标记，更新余额 | 余额耗尽显示 “No hints left.”，Zen 不显示余额 |
| 揭晓 | 余词标注 Revealed，使用虚线或图标 | 单独播报自主找到和揭晓的数量 |
| 暂停或后台 | 隐藏字母与词表，显示 Resume | 暂停计时，读屏不可读隐藏内容，显式继续才恢复 |

焦点环位于选择轮廓外层。高亮不得覆盖字母。关闭声音后仍提供文字反馈。减少动效取消粒子、位移和动态滚动，保留即时状态变化。

## 4. 信息架构和操作反馈

| 页面 | 英文入口与操作 | 必须覆盖的状态 |
|---|---|---|
| Home | Daily Challenge、Quick Play、Continue Playing、Browse Themes、My Word Lists | 首访、未完成、已完成、已揭晓、离线准备中 |
| Daily | Today、Previous Days、Choose Difficulty、Play Again | 今天、本地午夜、历史补玩、首局与最佳、无合格最佳 |
| New Game | Classic、Zen、Time Trial、Stopwatch、Countdown、Random Theme、Mixed | 无可用词、保留或替换旧局、五档难度 |
| Board | Words、Hint、Pause、Restart、New Game、Reveal Answers | 未选、预览、错选、已找、交叉、失焦、超时 |
| Results | Review Words、Play Again、Share Result、Share Puzzle | 自行完成、揭晓、超时、复制失败与下载回退 |
| Word card | Listen、Save Word、Look up online | 内置、已收藏、自定义缺字段、无语音、断网或请求失败 |
| My Vocabulary | Saved Words、Remove | 空列表、已收藏、移除后焦点恢复 |
| My Word Lists | Create、Paste、Import、Preview、Edit、Export、Delete | 无效行、重复、词数不足、冲突、取消和成功 |
| Statistics | Games Played、Completion Rate、Personal Best、Current Streak | 尚无数据、无可用最佳、不同模式分组 |
| Settings & Help | Appearance、Text Size、Sound、Reduced Motion、Backup、Restore、How to Play、FAQ | 初次引导、文件损坏、恢复确认、安装支持差异 |

### 4.1 从首页到结算

1. **今日题**显示本地日期、主题、难度、同档进度及 Play、Continue 或 Play Again。Previous Days 打开历史。其他未完成的普通局使用独立入口，显示主题和模式，避免两个含义不明的 Continue。
2. **普通局**从 Quick Play、Browse Themes 或 My Word Lists 开始。Time Trial 打开 Stopwatch / Countdown 选择器。需替换进度时显示 “Replace your unfinished game?”，允许 Keep playing 或 Start new game。新题生成失败回到原局。
3. **局中**模式、难度、进度和适用的时间与积分可见。Hint 菜单列出 Random Hint、First Letter、Targeted Hint。指定提示先选词再确认，关闭不扣次数。单击已找词只打开词卡。
4. **揭晓**使用 “Reveal the remaining words?”。当日每日题补充 “This counts towards today’s streak, but won’t set a personal best.” 历史题给出 “This won’t change your streak or personal best.” 普通计分局省略连续天数，Zen 只说明剩余词会标为揭晓。取消后继续原局。
5. **结算**区分 Completed、Completed · Revealed 和 Time’s up。示例为 “7 found · 3 revealed”。首局、最佳分列，无最佳显示 “No personal best yet”。提供 Review Words、Share Result、Share Puzzle、Play Again。分享前显示内容预览。成绩图不含棋盘答案或词表。

### 4.2 学习和数据操作

- 桌面词卡放在侧栏或对话框，手机使用底部面板。局中打开先遮挡题面并暂停。展示原词、词性、英式 IPA、Listen、英文释义、例句和 Save Word。关闭后显示 Resume。结算复习关闭时焦点返回原单词。
- 在线查询按钮邻近显示 “Only this word will be sent to the dictionary service.” 不点击不发请求。断网保留已输入的字段，朗读不可用仍显示音标。移除生词时焦点移动到下一条或空态。
- 导入顺序为选择格式、预览有效数与冲突、逐行修正或排除、确认保存、选择难度、核对本局名单。列表过长时支持抽取或手选。确认前分开显示会保存的词数和本局会使用的词数。
- 自建题分享预览明确包含哪些词。复制、系统分享和文件下载提供替代路径。备份导入显示当前与待恢复数据摘要，提供 Export current data、Cancel 和 Replace data。默认焦点放在非破坏性操作。

## 5. 偏好、可访问性与异常

### 外观和动效

首次进入采用 System。设置页明确列出 Light、Dark、System，快捷按钮切换至另一种显式主题。只有 System 响应系统明暗变更。设置页提供字号、色觉辅助、声音、减少动效、安装与帮助。平台无全屏或安装能力时隐藏不适用按钮，保留网页操作。首次引导可跳过并从 How to Play 重开。

### 空态与失败恢复

| 场景 | 英文提示示例 | 操作和数据保护 |
|---|---|---|
| 生成中或无法放入 | Preparing your puzzle… / Some words won’t fit. | 可取消或编辑，保留旧局与名单 |
| 无自建列表或收藏 | Create your first word list. / No saved words yet. | 展示创建、导入或学习入口 |
| 离线准备中断 | Offline setup incomplete. | Retry，仍可使用现有完整资源 |
| 本地无法保存 | Changes may be lost when you close this tab. | 显示导出入口，禁止虚假成功通知 |
| 另一标签页已更新 | A newer save is available. | 暂停，允许加载新存档 |
| 恢复失败 | Your current data is unchanged. | 显示错误项，允许重新选择文件 |
| 在线词典不可用 | Couldn’t look up this word. | 关闭或主动 Retry，不自动重发 |
| 链接无效或版本不兼容 | This puzzle can’t be opened. | 回首页，保留当前存档 |
| 分享链接过长 | Share this puzzle as a file. | 下载题目文件 |
| 新版本可用 | Update ready. | 保存后更新或稍后处理，不中断当前局 |

对话框打开后焦点位于标题或安全操作，Tab 保持在对话框内，退出返回触发控件。错误与进度通过可读文本表达，异常内容不由颜色单独传达。

## 6. 评审和交接

- **已完成**。B 方向选定，预览以简化 DOM 脚本检查了五档共 50 条路径及选词、提示、词卡、揭晓和自建词条样例。本轮对设计变量做了数值对比检查。
- **待验证**。浏览器中检查 320px Expert、断点两侧、平板旋转、200% 缩放、长短语、IPA 字形、系统主题切换、路径交叉、键盘与读屏。设计预览的能力和正式规格分开验收，结果记入实施计划。
- **验收参考**。[W3C 文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)、[非文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)、[最小目标尺寸](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) 与 [Grid 键盘交互](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)。
