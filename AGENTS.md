# 给安装方 Agent 的安装手册

你正在帮用户安装 **鹿Lu（dsh-lu-lora-picker）**：一个运行在 **DeepSeek Harness（DSH）桌面版** 左侧栏里的本地动漫生图插件（LoRA 管理 / 标签 / 一键生成 / 一句话改图 / 历史 / 手机端）。

请直接执行下面的步骤，不需要用户手动改代码。全程不要删除或修改用户的 LoRA 模型、ComfyUI 输出、历史图片或已有插件。

## 0. 先确认环境

- 操作系统：Windows 10/11、macOS、Linux（自动探测/自动启动已跨平台；Windows 用 PowerShell，macOS/Linux 用 ps）
- 已安装 **DeepSeek Harness 桌面版**，并至少打开过一次（这样 `~/.dsh/profiles/desktop/package.json` 才会存在）
- 已安装 **Node.js 22+**：`node --version`
- 用户机器上已有 **ComfyUI**（有 `main.py` 的目录）以及 Anima 相关模型；**本仓库不包含模型，也不需要你下载任何模型**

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
- 自动找 ComfyUI、Python、模型文件，写 `~/.dsh/plugins/dsh-lu-lora-picker/lu_config.json`
- 复制默认标签到 `~/.dsh/LoraPicker_data/tags.json`
- 把 `dsh-lu-lora-picker` 注册进 `~/.dsh/profiles/desktop`：在 `package.json` 的 `dependencies` 写 `link:`，加入 `dsh.profile.bundles`，并在 `profiles/desktop/node_modules/dsh-lu-lora-picker` 建目录联接（首次备份 `package.json.lu-backup`）

成功时退出码为 `0`，输出包含 `安装完成。` 和 `已注册到 DSH 桌面 profile`。

### 常见退出码与处理

| 退出码 | 含义 | 处理 |
|---|---|---|
| `2` | 没找到含 `main.py` 的 ComfyUI 目录 | 在磁盘上搜索 `main.py`（例如 `Get-ChildItem C:\,D:\,E:\,F:\ -Directory -Filter ComfyUI -ErrorAction SilentlyContinue` 或让用户告知路径），然后重跑：`node scripts/install.mjs --comfy-dir "实际/ComfyUI路径"` |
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
node scripts/build.mjs      # 应输出 Build verified ... checks（98 项）
node scripts/doctor.mjs     # 安装环境自检（路径/模型/服务/端口/注册）
node --test test/*.test.mjs # 应显示 74 tests / 74 pass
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
- 如果没装 ComfyUI / 缺 Anima 模型，插件面板能打开但生成会失败，需要补装模型
- 手机端（如果启用）：面板底部「📱 手机端」会显示局域网地址与口令；仅在同一局域网使用，不要把口令发给别人。若不用手机端，可在 `lu_config.json` 设 `"mobileEnabled": false`

## 注意

- 仓库的 `data/tags.json` 包含成人向标签，是默认标签库；如果用户不需要，安装后可在 `LoraPicker_data` 里替换。
- 不要把 `lu_config.json`、`mobile_token.txt`、`LoraPicker_data/`、模型或历史图片提交回仓库。
- 安装脚本只写 `~/.dsh/plugins/dsh-lu-lora-picker`、`~/.dsh/LoraPicker_data` 和 `~/.dsh/profiles/desktop` 下的注册信息；不会碰其他 DSH 插件或 ComfyUI 文件。

## v1.6.0 备注

- 角色库、角色缩略图、LoRA 元数据包已随仓库内置；对方无需安装 V6 也能使用角色库，无需手写 `lora_info.json` 也能识别内置包里的 LoRA 触发词。
- 本机装有 Anima Wardrobe V6 时角色库仍自动导入 V6 资料；手机端口 8787 被占用会自动换下一个空闲端口。
