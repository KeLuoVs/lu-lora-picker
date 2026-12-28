# 鹿Lu · LoRA / Anima 生图面板

一个跑在 **DeepSeek Harness（DSH）** 左侧栏里的本地动漫生图插件：LoRA 管理、双语标签、自然语言提示词优化、ComfyUI（Anima）出图、一句话改图、历史记录，以及一个可以在手机上用的同局域网 Web 端。

> 这是个人自用的本地工具源码整理版。仓库只包含插件源码与默认标签示例，**不包含模型、生成图片、历史记录、访问口令或任何个人数据**。

## 功能

- **🎨 LoRA 面板**：扫描本地 `.safetensors`，按角色 / 画风 / 加速 / 其他分类，支持搜索、封面预览、选中/取消、权重滑杆（0–1.5）、删除 LoRA（确认后删文件并清理元数据）
- **🏷 标签集**：内置 208 个中英双语标签（基础、姿势、外貌、表情、服装、场景、镜头、氛围画风、收尾），支持分组/搜索；点一下追加到需求框，再点一次只撤回该标签添加的词
- **⚡ 一键生成**：当前角色 + 画风 + 加速 LoRA 自动组装工作流；提交 ComfyUI 前先由 DSH 当前模型优化提示词；支持男伴独立模板（`1girl + 1boy`）
- **✏️ 一句话改图 / 修图**：Anima img2img；从历史点选/拖入、上传/拍照、生成结果设底图；支持改动幅度、自动局部蒙版、继续改这张。改图不挂角色 LoRA，也不会改动顶部角色槽位
- **🖼 历史记录**：查看大图、单张保存、拖动多选、批量 ZIP 下载、批量永久删除（记录 + 历史副本 + 原图）；下载图片会剥离 PNG 提示词元数据
- **📱 手机端**：独立手机 Web 页面（默认 `0.0.0.0:8787`），访问口令保护；支持选 LoRA、调权重、标签、生图、改图、保存与历史回传
- **自动启动 ComfyUI**：点生成/改图时若 `127.0.0.1:8188` 未响应，自动后台启动 ComfyUI 并等待就绪，日志写入 `comfyui_auto.log`

## 运行要求

- Windows（路径与进程管理面向 Windows；其他系统需自行改路径）
- **DeepSeek Harness** 桌面版，插件环境包含 `webServer`、`llm`、`agentDefaultModel` 服务
- **Node.js 22+**（仅用于构建检查与测试）
- **ComfyUI**（本机运行），以及 Anima 生态相关模型：
  - `models/diffusion_models/anima-base-v1.0.safetensors`
  - `models/text_encoders/qwen_3_06b_base.safetensors`
  - `models/vae/qwen_image_vae.safetensors`
  - 可选：Anima Turbo / 角色 / 画风 LoRA
- Python Pillow / NumPy 等（`lib/auto_edit_mask.py` 自动蒙版脚本使用 ComfyUI 的 `.venv` 运行）

## 默认路径

当前源码的默认路径如下（按实际环境修改对应常量/调用处）：

| 用途 | 默认值 |
|---|---|
| ComfyUI API | `http://127.0.0.1:8188` |
| ComfyUI 目录 | `E:/AI/ComfyUI` |
| ComfyUI Python | `E:/AI/ComfyUI/.venv/Scripts/python.exe` |
| LoRA 目录 | `E:/AI/ComfyUI/models/loras` |
| ComfyUI 输出 / 临时目录 | `E:/AI/ComfyUI/output` / `E:/AI/ComfyUI/temp` |
| 插件数据目录 | `E:/dsh/ark/LoraPicker_data` |
| 当前 LoRA 选择 | `E:/dsh/ark/lora_active.json` |
| 历史索引 / 副本 | `LoraPicker_data/history.json` / `LoraPicker_data/history/` |
| 标签集 | `LoraPicker_data/tags.json` |
| LoRA 元数据 / 封面 | `LoraPicker_data/lora_info.json` / `LoraPicker_data/assets/` |
| 上次生成结果 | `E:/dsh/ark/last_generation.json` |
| 手机端口 / 口令 | `0.0.0.0:8787` / `LoraPicker_data/mobile_token.txt` |
| ComfyUI 自动启动日志 | `E:/AI/ComfyUI/comfyui_auto.log` |

默认路径主要位于：

- `lib/store.js`：`DEFAULT_LOCATIONS`
- `lib/generate.js`：`DEFAULT_GENERATION`
- `lib/comfy-launcher.js`：`COMFY_DIR` / `COMFY_PYTHON` / `COMFY_LOG_FILE`
- `lib/tags.js`、`lib/folders.js`、`lib/mobile.js`、`lib/history.js`、`lib/optimize.js`
- `client.js`：提示文案中的路径（仅展示用）
- `index.js`：组装各 store / generator / mobile server

## 安装 / 加载

1. 在 DSH 中把这套文件作为一个本地插件加载（开发模式/本地插件目录）。`package.json` 与 `cordis.patch.yml` 里的包名是当前 DSH profile 的本地包名，如在另一台 DSH 上安装，需要让两者保持成对一致，并在 DSH 里启用。
2. 准备数据目录 `E:/dsh/ark/LoraPicker_data/`（或改代码里的路径）：
   ```powershell
   mkdir E:/dsh/ark/LoraPicker_data
   Copy-Item data/tags.json E:/dsh/ark/LoraPicker_data/tags.json
   ```
   `lora_info.json` 可按 `LoraPicker_data/lora_info.json` 的格式自行维护（至少需要 `title`、`category`、`weight` 等字段；没有元数据的 LoRA 会显示为未分类）。
3. 启动 ComfyUI（也可以不手动启动：插件会在第一次生成/改图时自动拉起），确保 DSH 中选中了可用模型（提示词优化和手机端生成都会用到）。
4. 重启/重载 DSH 插件，左侧栏出现 **鹿Lu**。

## 开发与测试

```powershell
npm test          # node --test test/*.test.mjs
npm run build     # node scripts/build.mjs
```

当前本地基线：**51 项测试通过**，构建检查 **81 项通过**。

## 目录结构

```text
index.js                  DSH 宿主入口：加载各 store、生成器、手机端服务
client.js                 DSH 客户端面板（React createElement，无外部依赖）
cordis.patch.yml          DSH 插件注入声明
lib/
  store.js                LoRA 扫描、选择、权重、删除
  tags.js                 标签集读取
  generate.js             Anima txt2img / img2img 工作流与任务
  optimize.js             通过 DSH 当前模型优化生成/改图提示词
  history.js              历史索引、图片副本、PNG 元数据剥离
  zip.js                  store-only ZIP 打包
  mobile.js               手机端网页 + 口令鉴权 API
  comfy-launcher.js       ComfyUI 未启动时自动拉起
  auto_mask.js / auto_edit_mask.py  改图自动局部蒙版
  folders.js / http.js / ...        路由与本地文件夹打开
data/tags.json            208 个默认双语标签示例
scripts/build.mjs         构建检查
test/                     自动化测试
```

## 安全说明

- DSH 接口挂在 `/api/lora-picker-...` 下，由 DSH 的登录态保护；手机端独立服务除登录页外全部要求 `X-Lu-Token` / `token` 访问口令（随机生成，保存在 `mobile_token.txt`）。
- 手机端只适合**可信局域网**（明文 HTTP），不要把 8787 映射到公网；口令泄露后删除 `mobile_token.txt` 并重载插件即可轮换。
- 生成的下载图片会移除 PNG 中的 `tEXt/zTXt/iTXt/tIME/eXIf` 元数据；ComfyUI 原始输出文件仍在本机保留元数据。
- 提示词优化会通过 DSH 当前选中的模型 provider/model 发送一次请求（若为云端模型，文本会按 DSH 正常模型请求发送给对应提供方）。
- 本地 `LoraPicker_data/`、历史、访问口令、模型与图片均为本机明文文件，不应提交进 Git。

## 已知限制

- 手机端面向触屏：选 LoRA/权重/标签、查看与点选历史、上传拍照、生图、改图与下载；删除历史和删除 LoRA 仍在桌面端完成。
- 本项目的“一句话改图”基于 Anima img2img + 自动蒙版 + 提示词优化，不是独立指令编辑大模型；复杂多人换装可能需要多试几次或继续改图。
- LoRA/ComfyUI 路径、默认模型名与 DSH 本地包名与本机部署强绑定，迁移到其他机器需要先改这些配置。
