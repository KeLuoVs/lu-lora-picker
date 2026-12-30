# 鹿Lu · LoRA / Anima 生图面板

一个跑在 **DeepSeek Harness（DSH）** 左侧栏里的本地动漫生图插件：LoRA 管理、双语标签、自然语言提示词优化、ComfyUI（Anima）出图、一句话改图、历史记录，以及可以在手机上用的同网 Web 端。

> 仓库只包含插件源码、默认标签示例和安装脚本，**不包含任何 LoRA 模型、生成图片、历史记录、访问口令或个人路径**。插件会自动检测本机 ComfyUI/DSH 路径并生成 `lu_config.json`。

## v1.7.0：真实探测、受管环境与自动准备

- **只读检查**：`node scripts/setup-comfy.mjs --check`（或 `npm run setup-comfy -- --check`）只读输出一份 JSON：ComfyUI 位置、三模型的大小与 SHA-256（每次重算）、Python 依赖探测、以及正在监听的 ComfyUI `/system_stats` + `/object_info` 兼容性（所需节点、模型枚举、采样参数范围）。不取锁、不下载、不改环境、不部署、不启动。
- **只读预演**：`--dry-run` 与 `--check` 同为只读，只输出计划和阻断原因。
- **真正准备**：直接运行 `node scripts/install.mjs`（或在插件目录 `node scripts/setup-comfy.mjs`）。找不到 ComfyUI 时会按硬件选择官方 ComfyUI v0.50.0 Windows portable（NVIDIA / CUDA 12.6 / AMD / Intel / NVIDIA ARM64）或 macOS/Linux 源码 + 隔离 `.venv`；从 `hf-mirror.com` 按固定 revision 下载三份 Anima 模型（含字节数、SHA-256、断点续传、校验后原子发布，绝不覆盖已有文件）。已存在的 ComfyUI 只补缺的模型；自定义文件名存在但不在清单内时仅告警、不下载、不改动，由 `/object_info` 验证。
- **受管 Python**：只会安装/修复本 ComfyUI 目录内新建的 `.venv` 或官方 portable 旁的 `python_embeded`；外部系统 Python 只用于创建隔离环境，绝不直接 `pip install`。安装缺少的 torch 栈与 `requirements.txt` 依赖，不会安装 `comfyui_manager`（`manager_requirements.txt` 可选）。
- **验证后启动**：仅对本机 `http://127.0.0.1/localhost/[::1]` 自动启动；先检查端口是否已有兼容实例并复用，否则选择空闲端口，启动后验证 `/system_stats` 与 `/object_info`。配置为远程 URL 时只检查并复用该服务，检查失败会明确报 `service-unverified`，不会偷偷启动本地服务代替。日志：`<comfyDir>/comfyui_auto.log`。
- **工作流部署**：在 `<comfyDir>/user/default/workflows/Lu_Anima_Base_v1.7.json` 发布标准 Anima 文生图工作流（832×1216、seed 20260170、28 步、CFG 5、`euler_ancestral`/`simple`）；已有相同文件不重写，同名但内容不同则另存带哈希的新文件，绝不覆盖。生成/改图提交到 ComfyUI 的是 API 图，模型名、CLIP、VAE、宽高取自 `lu_config.json`（`model`/`clip`/`vae`/`width`/`height`）。
- **配置写入**：成功后才原子写回 `lu_config.json`，保留未知键、用户标签、口令与自定义目录；首次写回保留原始备份 `lu_config.json.lu-backup`。`--no-start` 仅不启动服务；`--no-provision` 退回旧式仅配置安装；`--no-write-config` 跳过写配置。
- **许可**：Anima 模型由 CircleStone Labs 提供，适用其非商业许可，商用前请另行取得授权。官方 ComfyUI portable 仅提供 Windows 版本。
- **边界**：仓库 CI 与本次发布没有下载完整的数 GB 归档做端到端重装；新 provisioner 的下载/续传/锁/归档失败/隔离环境逻辑由自动化 fixture 测试覆盖。完整 portable 解包、真实 pip 修复与 POSIX 克隆路线请以本机实际运行日志为准。

## 🚀 一键安装 直接把链接发给dsh

```text
帮我安装这个 DeepSeek Harness 插件：https://github.com/KeLuoVs/lu-lora-picker
请先阅读仓库里的 AGENTS.md，然后按里面的步骤完成安装并确认结果。
```

dsh会按 [`AGENTS.md`](AGENTS.md) 自动：克隆仓库 → 运行 `node scripts/install.mjs` → 准备/校验 ComfyUI、模型与受管环境 → 验证服务 → 写配置 → 注册到 DSH → 提示重启 DSH。

**手动安装（三行）：**

```powershell
git clone https://github.com/KeLuoVs/lu-lora-picker.git
cd lu-lora-picker
node scripts/install.mjs
```

安装完成后 **重启 DeepSeek Harness**，左侧栏出现「鹿Lu」即可使用。支持参数：

```text
node scripts/install.mjs [--comfy-dir "D:/你的路径/ComfyUI"] [--python PATH]
     [--lora-dir PATH] [--data-dir PATH] [--dsh-home PATH] [--profile desktop]
     [--target PATH] [--port 8787] [--no-mobile] [--no-autostart] [--no-register]
     [--no-provision] [--dry-run] [--no-write-config] [--gpu nvidia|nvidia-cu126|amd|intel|nvidia-arm64]
     [--model FILE] [--clip FILE] [--vae FILE] [--width 832 --height 1216]
```

### 安装脚本做了什么

1. 把插件复制到 `~/.dsh/plugins/dsh-lu-lora-picker`（或 `--target`）
2. 通过 `provisionComfy` 探测已有 ComfyUI；没有时按硬件准备官方 portable 或源码环境；校验三份 Anima 模型、准备隔离 Python 依赖、部署工作流并验证/启动服务
3. 在插件目录写入 `lu_config.json`；把 `data/tags.json` 复制到数据目录（默认 `~/.dsh/LoraPicker_data/`）
4. 把 `dsh-lu-lora-picker` 注册进 DSH 的 `desktop` profile：写入 `package.json` 依赖与 `dsh.profile.bundles`，并创建 `node_modules/dsh-lu-lora-picker` 目录联接（首次会备份原 manifest 为 `package.json.lu-backup`）
5. 非 desktop profile 使用官方 `dsh plugin --profile <name> add link:<目录>` 安装

不再直接要求手工预装 ComfyUI：`node scripts/install.mjs` 会自动准备。若显式 `--comfy-dir` 指向不存在/缺 `main.py` 的目录，会报 `explicit-comfy-missing` 并以退出码 `2` 结束，不会改用其他位置；已有但不同的模型文件会报冲突并保留原文件。

## 运行要求

- Windows 10/11、macOS、Linux（Node 22+；Windows 使用 PowerShell 探测进程，macOS/Linux 使用 `ps`；安装脚本与 ComfyUI 自动启动已跨平台）
- **DeepSeek Harness** 桌面版（需要 `webServer`、`llm`、`agentDefaultModel` 服务；建议较新的 DSH 版本）
- **Node.js 22+**（仅安装/构建/测试用，插件运行时用 DSH 自带 Node）
- **ComfyUI**，建议 venv 位于 `<ComfyUI>/.venv`；以及 Anima 模型（安装脚本会按下面文件名自动探测）：
  - `models/diffusion_models/anima-base-v1.0.safetensors`
  - `models/text_encoders/qwen_3_06b_base.safetensors`
  - `models/vae/qwen_image_vae.safetensors`
- 可选：Anima Turbo LoRA（加速）、角色/画风 LoRA；自动局部蒙版需要 Pillow + ultralytics 以及 `models/ultralytics/bbox/face_yolov8m.pt`、`hand_yolov8s.pt`（缺失时改图自动回退整图模式）
- 双人场景（`1girl + 1boy`）不再需要 RS MultiCharacter Sampler：v1.5.0 起统一使用单次生成 + 女角色锚点 + 男角色特征锚点，避免 RS 分区出现多人/不摆姿势的问题。
- 角色库、LoRA 元数据包、角色缩略图已随仓库内置（v1.6.0），陌生电脑无需任何本地数据即可使用；也可选装 Anima Wardrobe V6 插件让角色库自动导入本机 V6 资料与最新缩略图。
- 生成/改图前 DSH 必须选中一个可用模型（用于强制优化提示词）

## 功能

- **角色库 / 角色身份**：把 Anima Wardrobe V6 的角色资料导入本地快照，支持按作品、来源、热度搜索筛选；选中角色后，有已确认角色 LoRA 就自动挂载，没有就用外观锚点（头发、眼睛、服饰等）锁定女主；可切换 自动 / 仅提示词 / 关闭，详情面板可确认或移除 LoRA 关联。
- **男角色特征锚点 + 单次双人策略**：`1girl + 1boy` 场景一律走单次生成：`1girl` + 女角色锚点 → `1boy` + 男角色特征锚点（可在「一键生成」卡里自定义，默认成年男性 / 短黑发 / 深色眼睛 / 阳刚脸 / 精壮身材）→ `hetero, single scene, together, same room, only two people` → 全部姿势、动作、表情标签放最后；负面词追加防多人/防男性女性化约束。
- **LoRA 触发词外观锚点**：当角色 LoRA 的触发词是「裸激活词 + 一段外观描述」两段式时（如 `luluka` + `pink hair, blue eyes, twin braids…`、`akanente` + 外观段），自动两段一起写入提示词，减少发色、瞳色在复杂场景里丢失；多套服装变体类 LoRA 仍只用第一段。
- **标签集预设**：标签集面板内置预设栏——点选几个标签后填名称（可留空自动命名）点「保存预设」；以后从下拉框选中预设点「套用预设」即可一键把所有标签提示词追加进画面需求并高亮；「删除预设」删除当前选中预设。同名保存会更新原预设；预设保存在浏览器 localStorage（`lu-tag-presets`），刷新/重启后保持。
- **内置 LoRA 元数据包 + 自动元数据（v1.6.0）**：`data/lora_meta_pack.json` 随仓库内置 91 个常用 Anima LoRA 的中文名、分类、推荐权重、触发词（按 `.safetensors` 的 SHA-256 匹配，重命名也能命中；退而按文件名匹配），不含模型、封面或私人备注。内置包未收录的新 LoRA 会自动读取模型头部元数据：`modelspec.trigger_phrase` / trained words 直接作为触发词；否则从 `ss_tag_frequency` 训练标签统计里识别主导激活词与高占比外观锚点（发色、瞳色、耳朵/尾巴、服饰等）。你自己的 `lora_info.json` 永远优先于内置包和自动解析。
- **内置角色库与缩略图（v1.6.0）**：`data/characters/catalog.json` + `thumbs/`（2515 个角色、289 个作品、2536 张 WebP 缩略图）随仓库内置，陌生电脑打开「角色库」即可搜索、选择角色并使用外观锚点；本机装有 V6 时启动/刷新仍会优先导入 V6 资料与缩略图。
- **手机端端口自动避让（v1.6.0）**：手机服务启动时若配置端口（默认 8787）被占用，自动顺延尝试 `+1…+10`，仍被占则交给系统分配空闲端口；面板与手机端显示的地址使用实际端口。
- **界面重设计（Impeccable · 常规工具风）**：默认「白天」为冷灰底 + 白卡片 + 钴蓝主色，右上角「白天 / 黑夜」切换并记住选择；宽屏双栏工作台（左：当前槽位 / 一键生成 / 标签集；右：最新成品 → 一句话改图 → 历史记录），LoRA 库 / 角色库在下方整行铺满；最新成品图片高度收紧到 300px，窄屏按任务顺序堆叠；手机网页同步重做并带独立昼夜切换。不再使用金色、渐变、发光、玻璃质感。
- **开发者模式（自由布局）**：点击右上角「开发者」进入自由画布，可拖动 7 个模块（当前槽位 / 一键生成 / 一句话改图 / 标签集 / 最新成品 / 历史记录 / LoRA 库）的位置和大小：拖模块左上角蓝色标签移动，拖右下角蓝色方块改大小，方向键微调（Shift 加速）。布局自动保存到 localStorage；点「完成」退出编辑手柄后自定义布局仍然生效，普通视图、刷新或重启 DSH 后都保持；想回默认排版时进开发者模式点「重置默认布局」。

- **🎨 LoRA 面板**：扫描 `loraDir` 下 `.safetensors`，按角色 / 画风 / 加速 / 其他分类，支持搜索、封面预览、选中/取消、权重滑杆（0–1.5）、删除 LoRA（确认后删模型文件并清理 `lora_info.json`）
- **🏷 标签集**：208 个中英双语标签（基础/姿势/外貌/表情/服装/场景/镜头/氛围画风/收尾），支持分组/搜索；点一下追加到需求框，再点一次只撤回该标签加的词
- **⚡ 一键生成**：当前角色 + 画风 + 加速 LoRA 组装 ComfyUI 工作流；提交前由 DSH 当前模型优化提示词（失败不会提交）；支持男伴独立模板（`1girl + 1boy` 自动分离主体）
- **紧凑输入框 + 吸顶快捷输入栏**：主输入框缩小为两行；当页面向下滚动（例如翻标签集）导致主输入框离开视野时，顶部会自动出现吸顶的快捷输入栏（与主输入框共享同一份内容，可继续点标签追加、输入、回车/Ctrl+Enter 或点「生成」直接出图），滚回顶部自动隐藏。
- **双人场景（单次生成）**：不再使用 RS 分区采样（实测分区要么两人站着不动、要么互相补出伴侣变成 3–4 人）；`1girl + 1boy` 自动组装女角色锚点 + 男角色锚点 + 共享场景 + 动作标签，画面里只有两个人，姿势由动作标签直接驱动。`regional` 参数仍被接受但不再启用 RS。
- **✏️ 一句话改图 / 修图**：Anima img2img，可从历史/拖入/上传/拍照设底图，自动局部蒙版 + 提示词优化；**改图不挂角色 LoRA，也不修改顶部角色槽位**，只沿用画风 + 加速
- **直接拖历史图改图**：按住任意历史缩略图直接往上拖到「一句话改图」卡片，松开即设为底图（拖动时显示缩略图幽灵，卡片高亮并提示“松开鼠标”；上方卡片不在视野时会自动向上滚动）。在缩略图之间横向拖动仍是框选多张，按住 Shift/Ctrl 拖动仍是追加选择；无需再找右下角小图标。
- **🖼 历史记录**：大图查看、单张保存、拖动多选、批量 ZIP 下载、批量永久删除（记录 + 历史副本 + 原图）；导出的 PNG 会剥离提示词元数据
- **📱 手机端**：`http://<电脑局域网IP>:8787/`，口令保护（`LoraPicker_data/mobile_token.txt`）；支持选 LoRA/调权重、角色库 / 角色身份、标签集、生图、改图、查看/保存历史、删除历史图片（带缩略图预览的确认弹窗，删除后手机端与电脑端同步移除）
- **自动启动 ComfyUI**：点生成/改图时如果 `127.0.0.1:8188` 没响应，后台自动启动并等待就绪（日志 `<ComfyUI>/comfyui_auto.log`；Windows / macOS / Linux 均支持；仅在 ComfyUI 支持 `--disable-pinned-memory` 时才带该参数）

## 配置（`lu_config.json`）

安装器会生成在插件目录；也可以直接编辑该文件后重启 DSH。**环境变量覆盖配置**：

| 配置键 | 环境变量 | 说明 |
|---|---|---|
| `comfyDir` | `LU_COMFY_DIR` / `COMFYUI_DIR` | ComfyUI 根目录（含 `main.py`） |
| `comfyUrl` | `LU_COMFY_URL` / `COMFYUI_URL` | 默认 `http://127.0.0.1:8188`，仅允许本机回环地址 |
| `comfyPython` | `LU_COMFY_PYTHON` | ComfyUI 的 Python（默认 `<comfyDir>/.venv/Scripts/python.exe`） |
| `comfyOutputDir` / `comfyTempDir` | `LU_COMFY_OUTPUT_DIR` / `LU_COMFY_TEMP_DIR` | 默认 `<comfyDir>/output`、`<comfyDir>/temp` |
| `loraDir` | `LU_LORA_DIR` | 默认 `<comfyDir>/models/loras` |
| `dataDir` | `LU_DATA_DIR` | 历史、`lora_info.json`、封面、口令、配置数据；默认 `~/.dsh/LoraPicker_data` |
| `activeFile` / `lastResultFile` | `LU_ACTIVE_FILE` / `LU_LAST_RESULT_FILE` | 当前 LoRA 选择 / 上次生成结果；默认在 `dataDir` 下 |
| `tagsFile` | — | 默认 `dataDir/tags.json`，不存在时回退插件自带 `data/tags.json` |
| `model` / `clip` / `vae` | `LU_MODEL` / `LU_CLIP` / `LU_VAE` | Anima 模型文件名（默认自动探测） |
| `width` / `height` | `LU_WIDTH` / `LU_HEIGHT` | 默认 `832 × 1216` |
| `mobileEnabled` / `mobileHost` / `mobilePort` | `LU_MOBILE_HOST` / `LU_MOBILE_PORT` | 默认开启、`0.0.0.0`、`8787` |
| `autoStartComfy` | `LU_AUTOSTART_COMFY` | 默认 `true`；设 `false` 关闭自动启动 |

`lu_config.json` 与 `data/` 运行数据已在 `.gitignore` 中，不会被提交。

**LoRA 元数据**：`<dataDir>/lora_info.json` 记录每个 LoRA 的中文名、分类、推荐权重、触发词、封面、说明。没有条目的 `.safetensors` 仍会列出但显示未分类；可自行按已有格式补充，或直接使用面板的 LoRA 扫描/选择/删除功能。

## 手机端

- 手机与电脑在同一局域网（同一路由器的 Wi‑Fi / 网线均可）
- 打开鹿Lu面板底部 **📱 手机端** 卡片查看访问地址与口令；手机浏览器输入口令后可使用
- 手机端走局域网明文 HTTP，只适合可信网络；不要把 8787 暴露到公网；口令泄露时删除 `mobile_token.txt` 并重载插件轮换
- 想彻底关闭手机端：`lu_config.json` 设 `"mobileEnabled": false`（或启动加 `--no-mobile`）

## 强制提示词优化

每次生成/改图都会先调用 DSH 当前选中的模型（`ctx.llm` + `ctx.agentDefaultModel`）优化提示词，再提交 ComfyUI；优化器不可用、报错、超时或返回空内容时直接报错，**不会退回原始提示词提交**。若当前模型是云端服务，文本会按 DSH 正常模型请求发送给对应提供方。结果卡片/历史可展开「优化后提示词」。

## 安全说明

- DSH 路由 `/api/lora-picker-e96f84ac` 位于 DSH 登录态之后（`auth: 'required'`）
- 手机端只暴露 `state / loras / cover / select / weight / tags / characters / character-thumb / identity / edit/upload / edit-input / edit / generate / job / image / history-image / history (DELETE)`，全部要求访问口令（`X-Lu-Token` 或 `token` 参数）；不含删除 LoRA、打开文件夹等桌面能力
- 下载/保存的图片会移除 PNG 中的 `tEXt/zTXt/iTXt/tIME/eXIf` 元数据；ComfyUI 原始输出文件仍带元数据
- 自动启动 ComfyUI 只运行固定路径 `<comfyPython>` + 固定参数，不经 shell；面板运行时只访问你配置的 ComfyUI 与 DSH 模型。外部网络请求只发生在显式执行的安装/`setup-comfy.mjs` 准备流程（上游发布页、PyPI、Hugging Face 镜像）
- 本仓库的标签示例含成人向标签，请按你所在地区/平台规则使用与分发

## 开发与测试

```powershell
npm test          # node --test test/*.test.mjs，覆盖 ComfyUI 准备/续传/锁/工作流/生成参数
npm run build     # node scripts/build.mjs
npm run doctor    # node scripts/doctor.mjs，安装后环境自检（路径/模型/服务/端口/注册）
npm run setup-comfy -- --check   # 只读探测并输出 JSON（不取锁、不下载、不写入）
node scripts/install.mjs   # 或安装到本机 DSH
```

目录结构：

```text
index.js                    DSH 宿主入口（读取配置、创建各 store / 生成器 / 手机服务）
client.js                   DSH 左侧栏面板（React createElement，无第三方依赖）
cordis.patch.yml            DSH bundle patch（id: dsh-lu-lora-picker:lora-picker）
lib/
  config.js                 可移植配置：lu_config.json + 环境变量 + 自动探测
  store.js                  LoRA 扫描、选择、权重、删除
  tags.js                   标签集读取
  generate.js               Anima txt2img / img2img 工作流与任务
  characters.js             角色库导入、身份解析、提示词锚点守卫（无 V6 时回退内置角色库）
  lora_meta.js              内置元数据包 + safetensors 头部触发词/外观锚点自动解析
  optimize.js               DSH 当前模型提示词优化（生成/改图强制经过）
  history.js / zip.js       历史索引、副本、原图清理、PNG 元数据剥离、ZIP
  mobile.js                 手机端网页 + 口令 API
  comfy-launcher.js         ComfyUI 自动启动与就绪探测
  auto_mask.js / auto_edit_mask.py  改图自动局部蒙版
  folders.js / http.js      本地路由、打开图片文件夹
data/tags.json              208 个默认双语标签示例
data/lora_meta_pack.json    内置 LoRA 元数据包（91 条，按 SHA-256/文件名匹配）
data/characters/            内置角色目录（catalog.json）与 WebP 缩略图
scripts/install.mjs         一键安装脚本（别人 Agent 使用的入口）
scripts/build.mjs           构建检查
scripts/doctor.mjs          安装环境自检（node scripts/doctor.mjs）
test/                       自动化测试
AGENTS.md                   给安装方 Agent 的逐步安装手册
```

## 已知限制

- 改图基于 Anima img2img + 自动蒙版 + 提示词优化，不是独立指令编辑大模型；复杂多人换装可能需要多试几次或继续改图
- 改图基于 Anima img2img + 自动蒙版 + 提示词优化，不是独立指令编辑大模型；复杂多人换装可能需要多试几次或继续改图
- 仓库不附带模型文件或模型封面图；LoRA 触发词/画风效果取决于模型本身。内置元数据包覆盖 91 个常用 Anima LoRA，其他 LoRA 由模型头部元数据自动解析（无显式触发词时按训练标签频率启发式推断，可能不准确，可在 `lora_info.json` 的 `triggers` 手动补充并覆盖）
- 角色库内置目录来自 Anima Wardrobe V6 的公开角色资料（文字 + 缩略图），本机若安装 V6 会自动改用本机 V6 的更新版本
- 自动启动 ComfyUI 首次冷启动需加载模型，第一张可能明显偏慢；可用 `node scripts/setup-comfy.mjs` 补齐官方 Anima 三模型，或用自己的模型文件名并在 `/object_info` 中核对可用性
