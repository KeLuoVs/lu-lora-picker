# 给安装方 Agent 的安装手册

你正在帮用户安装 **鹿Lu（dsh-lu-lora-picker）**：一个运行在 **DeepSeek Harness（DSH）桌面版** 左侧栏里的本地动漫生图插件（LoRA 管理 / 标签 / 一键生成 / 一句话改图 / 历史 / 手机端）。

请直接执行下面的步骤，不需要用户手动改代码。全程不要删除或修改用户的 LoRA 模型、ComfyUI 输出、历史图片或已有插件。

## v1.7.0 变更（先读这一节）

- 运行 `node scripts/install.mjs` 会自动准备环境：探测已有 ComfyUI；没有时 Windows 按显卡下载官方 ComfyUI v0.50.0 portable（NVIDIA / CUDA 12.6 / AMD / Intel / NVIDIA ARM64），macOS/Linux 克隆固定提交并建隔离 `.venv`；按固定 revision 下载三份 Anima 模型（约 5.24 GiB，必要时从 `hf-mirror.com`），校验 SHA-256 后续传，绝不覆盖已有文件。首次安装需较大磁盘余量；不要中断正在进行的下载。
- 先用只读模式看清状态：`node scripts/setup-comfy.mjs --check`（纯 JSON 到 stdout，诊断日志在 stderr）。`--dry-run` 同为只读，不取锁、不下载、不改环境、不部署、不启动、不写配置。
- 只会修复本 ComfyUI 目录内的 `.venv` 或官方 portable 旁的 `python_embeded`。外部系统 Python 仅用于创建隔离环境，**绝不直接 pip 修改**；安装后需要新进程/重启 DSH 才会加载新配置。
- 成功后原子写回 `lu_config.json`，保留未知键、用户标签、口令与自定义目录，原始文件备份为 `lu_config.json.lu-backup`。插件数据目录里的 `tags.json` 只在不存在时复制默认标签。
- 配置为远程 ComfyUI 时只检查，不会自动启动本地服务顶替；检查失败报 `service-unverified`。`--no-start` 只跳过自动启动；`--no-provision` 退回仅定位/写配置（要求已有 ComfyUI）；`--no-write-config` 不写配置。
- 工作流发布到 `<comfyDir>/user/default/workflows/Lu_Anima_Base_v1.7.json`：相同不写，同名不同内容另存带哈希的新文件，绝不覆盖。`workflows/anima-base.api.json`、`workflows/anima-base.ui.json` 为同源内置副本。
- 模型许可是 CircleStone Labs 非商业许可；商用需另行取得授权。
- 实机边界：真实隔离 ComfyUI 上的运行时生成已通过；完整 1.9 GB portable 下载/解包、pip 自动修复与 macOS/Linux 安装路线未在发布机上端到端实跑，由 fixture 测试覆盖。遇到失败请保留日志与退出码，不要把计划或 fixture 结果说成实机成功。

## 0. 先确认环境

- 操作系统：Windows 10/11、macOS、Linux（自动探测/自动启动已跨平台；Windows 用 PowerShell，macOS/Linux 用 ps）
- 已安装 **DeepSeek Harness 桌面版**，并至少打开过一次（这样 `~/.dsh/profiles/desktop/package.json` 才会存在）
- 已安装 **Node.js 22+**：`node --version`
- 用户机器上已有或没有 **ComfyUI** 均可：安装脚本会使用已有目录并按需补齐，或按上述 v1.7.0 规则安装官方发布与 Anima 模型（仓库本身不包含模型或私有配置）

## 1. 获取代码

在用户的 workspace（不要放进 DSH 的 `created-plugins` 或 `~/.dsh` 内部）执行：

```powershell
git clone https://github.com/KeLuoVs/lu-lora-picker.git
cd lu-lora-picker
```

没有 git 时，用 GitHub 的 ZIP 下载地址解压后 `cd` 进目录：

```powershell
Invoke-WebRequest "https://github.com/KeLuoVs/lu-lora-picker/archive/refs/heads/main.zip" -OutFile lu-lora-picker.zip
Expand-Archive lu-lora-picker.zip -DestinationPath .
cd lu-lora-picker-main
```

## 2. 运行安装脚本

```powershell
node scripts/install.mjs
```

脚本会：

- 把插件复制到 `~/.dsh/plugins/dsh-lu-lora-picker`（可用 `--target` 改）
- 通过 `provisionComfy` 定位/安装 ComfyUI，校验三模型、准备受管 Python、部署标准工作流、验证/启动服务，再原子写回 `lu_config.json`
- 复制默认标签到 `~/.dsh/LoraPicker_data/tags.json`
- 把 `dsh-lu-lora-picker` 注册进 `~/.dsh/profiles/desktop`：在 `package.json` 的 `dependencies` 写 `link:`，加入 `dsh.profile.bundles`，并在 `profiles/desktop/node_modules/dsh-lu-lora-picker` 建目录联接（首次备份 `package.json.lu-backup`）

成功时退出码为 `0`，输出包含 `安装完成。` 和 `已注册到 DSH 桌面 profile`。

### 常见退出码与处理

| 退出码 | 含义 | 处理 |
|---|---|---|
| `2` | 环境准备未完成或被显式路径/空间/依赖阻断 | 读取结构化错误代码（例如 `explicit-comfy-missing`、`insufficient-space`、`unsupported-hardware`、`model-target-conflict`、`busy`），先跑 `node scripts/setup-comfy.mjs --check` 只读诊断；不要删除用户已有文件或改用其他目录冒充成功 |
| `3` | 没找到 `~/.dsh/profiles/desktop/package.json` 或没有 DSH | 请用户先启动一次 DeepSeek Harness 并等主界面加载完成，再重跑脚本 |
| `4` | 非 desktop profile 注册失败 | 确认 DSH 已安装/关闭后重试；或改用 `--profile desktop` |

可选参数（按需）：

```text
--comfy-dir PATH   ComfyUI 根目录（含 main.py）
--python PATH      ComfyUI 的 python.exe
--lora-dir PATH    LoRA 目录（默认 <ComfyUI>/models/loras）
--data-dir PATH    插件数据目录（默认 ~/.dsh/LoraPicker_data）
--port 8787        手机端端口；--no-mobile 彻底关闭手机端
--no-autostart     不让插件自动启动 ComfyUI
--model / --clip / --vae  自定义模型文件名（默认自动探测 anima-base / qwen_3_06b / qwen_image_vae）
```

`--dsh-home`、`--profile`、`--target` 一般不需要动；只有自定义安装位置或测试时才用。

## 3. 确认配置（只读检查）

```powershell
Get-Content "$HOME\.dsh\plugins\dsh-lu-lora-picker\lu_config.json"
```

确认 `comfyDir`、`comfyPython`、`loraDir` 是真实存在的路径，`model` / `clip` / `vae` 是用户 ComfyUI 模型目录里实际存在的文件名。若模型文件名探测不对，重跑安装并加 `--model`、`--clip`、`--vae`。

可选自检（不启动 DSH）：

```powershell
cd "$HOME\.dsh\plugins\dsh-lu-lora-picker"
node scripts/build.mjs      # 应输出 Build verified ... checks（当前 111 项）
node scripts/doctor.mjs     # 安装环境自检（路径/模型/服务/端口/注册）
node --test test/*.test.mjs # 全部通过（含 ComfyUI 准备、生成参数与旧功能回归）
node scripts/setup-comfy.mjs --check   # 只读环境诊断，stdout 为 JSON
```

## 4. 让改动生效

请用户：

1. **完全退出并重新打开 DeepSeek Harness**（仅关闭窗口不一定够，托盘也要退出）。
2. 打开 DSH 后，查看左侧栏是否出现 **鹿Lu** 图标；点开即可看到面板。
3. 在 DSH 里选中一个可用的对话模型（插件生成/改图前会强制调用当前 DSH 模型优化提示词；模型不可用会报错）。
4. 把 `.safetensors` LoRA 放进配置的 `loraDir`（脚本输出里有路径）。仓库内置 `data/lora_meta_pack.json`（91 个常用 LoRA 的中文名/分类/权重/触发词，按 SHA-256 或文件名匹配），其他 LoRA 自动从模型头部元数据解析触发词与外观锚点；也可在 `lora_info.json` 手动补充并覆盖内置结果。
5. 首次点「一键生成」或「开始改图」时，如果 ComfyUI 没开，插件会自动后台启动它（日志：`<comfyDir>/comfyui_auto.log`）；首次冷启动可能需几十秒到一两分钟。

如果重启后左侧栏没有鹿Lu：查看 DSH 的插件/日志页面，确认 profile `package.json` 的 `dsh.profile.bundles` 包含 `dsh-lu-lora-picker`，以及 `profiles/desktop/node_modules/dsh-lu-lora-picker` 指向 `~/.dsh/plugins/dsh-lu-lora-picker`。不要删除 `package.json.lu-backup`。

## 5. 安装完成回报给用户

请用简短的话告诉用户：

- 已安装的插件目录和配置位置
- 需要完全重启 DSH
- 如果 ComfyUI 未就绪，运行 `node scripts/install.mjs` 或 `node scripts/setup-comfy.mjs` 会自动准备；完成后需重启 DSH 才加载新配置
- 手机端（如果启用）：面板底部「📱 手机端」会显示局域网地址与口令；仅在同一局域网使用，不要把口令发给别人。若不用手机端，可在 `lu_config.json` 设 `"mobileEnabled": false`

## 注意

- 仓库的 `data/tags.json` 包含成人向标签，是默认标签库；如果用户不需要，安装后可在 `LoraPicker_data` 里替换。
- 不要把 `lu_config.json`、`mobile_token.txt`、`LoraPicker_data/`、模型或历史图片提交回仓库。
- 安装脚本写插件目录、数据目录的默认标签（仅缺失时）和 profile 注册信息；在显式确认/自动准备流程中，还会在目标 ComfyUI 下安装其官方发行、补齐缺失的三份官方 Anima 模型、准备本目录内的隔离 `.venv`/`python_embeded` 依赖并发布工作流（不覆盖已有不同文件）。自定义模型只校验不替换。不会删除用户已有模型、输出、历史或其他 DSH 插件。

## v1.6.0 备注

- 角色库、角色缩略图、LoRA 元数据包已随仓库内置；对方无需安装 V6 也能使用角色库，无需手写 `lora_info.json` 也能识别内置包里的 LoRA 触发词。
- 本机装有 Anima Wardrobe V6 时角色库仍自动导入 V6 资料；手机端口 8787 被占用会自动换下一个空闲端口。
