window.__ModuleLoader__.load({
  id: 'dsh-lu-lora-picker',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const PLUGIN = 'dsh-lu-lora-picker';
    const PANEL_ID = PLUGIN + ':lora-picker';
    const API = '/api/lora-picker-e96f84ac';
    const NS = 'lora-picker-e96f84ac';
    const SEARCH_ID = 'lora-picker-search';
    const SLOT_KEYS = ['character', 'style', 'accelerator'];
    const EMPTY_ACTIVE = Object.freeze({ character: null, style: null, accelerator: null });
    const EMPTY_LIST = Object.freeze([]);

    const STRINGS = {
      zh: {
        navLabel: '鹿Lu',
        panelTitle: '鹿Lu',
        subtitle: '{count} 个模型',
        subtitleBase: '本地模型库',
        backToChat: '返回对话',
        refresh: '刷新',
        refreshing: '扫描中…',
        retry: '重试',
        searchLabel: '搜索 LoRA',
        searchPlaceholder: '搜索中文名、分类、触发词或文件名…',
        clearSearch: '清除搜索',
        categoryFilter: '按分类筛选',
        'category.all': '全部',
        'category.character': '角色',
        'category.style': '画风',
        'category.accelerator': '加速',
        'category.other': '其他',
        hoverPreview: '悬停预览',
        tabsLabel: '切换 LoRA / 标签集',
        tabLora: 'LoRA',
        tabPose: '姿势',
        poseSubtitle: '{count} 个姿势 · 点卡片一键选择并保存',
        poseSubtitleBase: '点卡片一键选择当前性爱姿势，选择自动保存',
        currentPose: '当前姿势',
        noPoseSelected: '尚未选择姿势',
        poseSearchPlaceholder: '搜索姿势名、分组、标签或说明…',
        poseSearchLabel: '搜索姿势',
        poseTotalCount: '共 {total} 个姿势',
        poseRefreshedMessage: '扫描完成，共发现 {count} 个姿势。',
        generateLabel: '画面需求',
        generatePlaceholder: '描述画面：场景、服装、表情、镜头…',
        generateButton: '一键生成',
        generatingButton: '生成中…',
        generateHint: '自动带入上面三个槽位：角色 + 画风 + 加速；提交前先经 DSH 当前模型优化提示词，再交给 ComfyUI。',
        quickPromptPlaceholder: '画面需求…',
        quickGenerate: '⚡ 生成',
        quickGenerating: '生成中…',
        generateEmptyInput: '先输入你的画面需求，再点一键生成。',
        generateQueued: '已提交，正在排队…',
        generateDoneTitle: '生成完成',
        generateErrorTitle: '生成失败',
        generateViewFull: '查看大图',
        generateDetails: '本次提示词',
        generateNoSlots: '还没选 LoRA，将只按文字生成。',
        heteroGuardTag: '男伴独立模板',
        regionalTag: '分区采样',
        themeDayLabel: '白天',
        themeNightLabel: '黑夜',
        themeToNightHint: '切换到黑夜模式',
        themeToDayHint: '切换到白天模式',
        regionalModeLabel: '双人分区',
        regionalModeHint: '1girl + 1boy 且选了角色 LoRA 时自动用 RS 分区采样：角色 LoRA 只作用于女孩区域；未安装 RS 节点时自动回退普通模式。',
        tabTags: '标签集',
        tagTitle: '标签集',
        tagHint: '点一下添加，再点取消',
        tagSearchPlaceholder: '搜索标签（中文 / 英文 / 提示词）…',
        tagSearchLabel: '搜索标签',
        tagTotalCount: '共 {total} 个标签',
        tagFilter: '按标签分组筛选',
        tagEmptyTitle: '标签集为空',
        tagEmptyHint: '在 LoraPicker_data/tags.json 添加标签后点刷新。',
        tagLoadErrorTitle: '无法读取标签集',
        tagLoadErrorHint: '请检查 LoraPicker_data/tags.json 是否存在且为有效 JSON。',
        tagNoResultsTitle: '没有找到匹配的标签',
        tagNoResultsHint: '可搜索中文名、英文提示词或分组。',
        tagDataSource: '标签集  LoraPicker_data/tags.json  ·  点击追加到画面需求',
        historyTitle: '历史记录',
        historyCount: '共 {count} 张',
        historyExpand: '展开',
        historyCollapse: '收起',
        historyEmpty: '还没有生成记录，点一次「一键生成」就会出现在这里。',
        historyLoading: '正在读取历史记录…',
        historyLoadError: '读取历史记录失败：{message}',
        historyViewerTitle: '历史生成',
        historyOlder: '‹ 更早',
        historyNewer: '更新 ›',
        saveImage: '保存图片',
        close: '关闭',
        deleteRecord: '删除记录',
        deleteImage: '删除这张历史图片',
        deleteConfirmTitle: '删除这条历史记录？',
        deleteConfirmText: '记录、历史副本和对应的原图文件会一起删除，无法恢复；已另存到其他位置的文件不受影响。',
        deleteCancel: '取消',
        deleteConfirm: '删除',
        deletingHistory: '删除中…',
        weightSliderLabel: '{slot} LoRA 权重：{title}',
        weightSaveFailed: '保存权重失败：{message}',
        deleteLora: '删除 LoRA',
        deleteLoraTitle: '删除这个 LoRA？',
        deleteLoraText: '会永久删除模型文件「{filename}」，同时从 lora_info.json 和当前槽位里移除；无法恢复。',
        deleteLoraConfirm: '删除 LoRA',
        deletingLora: '删除中…',
        loraDeletedMessage: '已删除 LoRA：「{title}」。',
        loraDeleteFailed: '删除 LoRA 失败：{message}',
        editSectionTitle: '✏️ 一句话改图 / 修图',
        editHint: '先选一张图：从历史大图点「✏️ 改图」、直接把历史缩略图或生成结果拖到这里，或点下面上传。改图不挂角色 LoRA（也不动顶部角色槽位），只用画风 + 加速；改图要求先经 DSH 当前模型优化再交给 ComfyUI。',
        editUpload: '📁 选择图片上传',
        editUploading: '上传中…',
        editNoSource: '未选择底图 · 拖入历史图或上传',
        editSourceHistory: '来自历史',
        editSourceUpload: '本地上传',
        editSourceGenerated: '生成结果',
        editClearSource: '移除底图',
        editInstructionLabel: '怎么改？',
        editInstructionPlaceholder: '描述想怎么改，如：换白色毛衣、樱花背景、去掉水印',
        editStrengthLabel: '改动幅度',
        editStrengthHint: '小一点更像原图（0.3–0.45 适合修图/微调）；大一点改动更明显（0.55–0.7 适合换装/换背景）。',
        editStart: '✨ 开始改图',
        editStarting: '提交中…',
        editInProgress: '正在改图…',
        editResultTitle: '改图结果',
        editDoneMessage: '改图完成，已加入历史记录。',
        editContinue: '✏️ 以这张继续改',
        editThisImage: '改图',
        editBadge: '改图',
        editUploadFailed: '上传图片失败：{message}',
        editNoImage: '请先选择或上传一张要改的图片。',
        editNoInstruction: '请先写一句话想怎么改。',
        editPreviewAlt: '改图底图',
        editResultAlt: '改图结果',
        editDropHint: '松开鼠标：把这张图设为改图底图',
        dragToEditHint: '按住拖到上方「一句话改图」卡片，即可设为改图底图',
        optimizedTag: '✨ 提示词已优化',
        optimizedPrompt: '优化后提示词',
        mobileTitle: '📱 手机端',
        mobileHint: '手机和电脑连同一个 Wi‑Fi：在手机浏览器打开下面的地址，输入访问口令，就能发消息让电脑跑图，结果图片会直接回传到手机。',
        mobileAddress: '手机访问地址',
        mobileToken: '访问口令',
        mobileNotRunning: '手机端服务未启动：{error}',
        mobileStarting: '正在启动手机端服务…',
        mobileHelp: '使用说明',
        mobileFirewallHint: '如果手机打不开：请确认手机和电脑在同一个 Wi‑Fi，并在 Windows 防火墙允许 Node / DeepSeek Harness 的 8787 端口（专用网络）。',
        mobileTokenWarn: '访问口令相当于密码，不要发到公开群或截图外传；手机端只暴露生成与查看接口，且必须带口令。',
        mobilePort: '端口',
        historyDragHint: '拖到改图卡片设为底图 · 横向拖动多选',
        historySelectedCount: '已选 {count} 张',
        historyDownloadSelected: '下载所选（ZIP）',
        historyDownloading: '打包中…',
        historyDeleteSelected: '删除所选',
        historyClearSelection: '取消选择',
        deleteBatchTitle: '删除选中的 {count} 条历史记录？',
        imageFolderLabel: '图片',
        openOutputFolder: '原图文件夹',
        openHistoryFolder: '历史副本',
        openOutputFolderHint: '在资源管理器中打开原图文件夹（ComfyUI/output/Anima）',
        openHistoryFolderHint: '在资源管理器中打开历史副本文件夹（LoraPicker_data/history）',
        openFolderFailed: '打开文件夹失败：{message}',
        deleteBatchText: '选中的 {count} 条记录、历史副本和对应原图文件会一起删除，无法恢复；已另存到其他位置的文件不受影响。',
        poseFilter: '按姿势分组筛选',
        setPose: '设为当前姿势',
        poseSavedMessage: '已切换姿势：「{label}」，并写入 pose_active.json。',
        poseSelectionFailed: '切换姿势失败：{message}',
        poseEmptyTitle: '姿势库为空',
        poseEmptyHint: '在 poses.json 添加姿势后点刷新即可。',
        poseLoadErrorTitle: '无法读取姿势数据',
        poseLoadErrorHint: '请检查 poses.json 是否存在且可读，然后重试。',
        poseNoResultsTitle: '没有找到匹配的姿势',
        poseNoResultsHint: '可搜索姿势名、分组、标签或说明。',
        poseDataSource: '姿势库  poses.json  ·  选择写入  pose_active.json',
        'poseWarning.poses-missing': '未找到 poses.json，姿势库为空。',
        'poseWarning.poses-unavailable': '无法读取 poses.json，姿势库暂时为空。',
        'poseWarning.poses-invalid': 'poses.json 格式无效，姿势库暂时为空。',
        'poseWarning.poses-entry-invalid': 'poses.json 中有个别姿势条目格式无效，已跳过。',
        'poseWarning.pose-active-invalid': 'pose_active.json 中的姿势选择无效，已忽略。',
        'poseWarning.pose-active-unreadable': '无法读取 pose_active.json，当前显示为未选择。',
        activeHeading: '当前槽位',
        'slot.character': '角色',
        'slot.style': '画风',
        'slot.accelerator': '加速',
        'slot.pose': '姿势',
        notSelected: '尚未选择',
        weightLabel: '推荐权重',
        weightUnknown: '—',
        triggers: '触发词',
        triggerSegments: '{count} 段',
        noTriggers: '无需触发词',
        triggersUnlisted: '触发词未收录',
        setAs: '设为当前{slot}',
        'current.character': '当前角色',
        'current.style': '当前画风',
        'current.accelerator': '当前加速',
        saving: '保存中…',
        savedMessage: '已切换{slot}：「{title}」，并写入 lora_active.json。',
        clearedMessage: '已取消{slot}，其他槽位保持不变。',
        clickToClear: '再点取消',
        poseClearedMessage: '已取消当前姿势，其他槽位保持不变。',
        refreshedMessage: '扫描完成，共发现 {count} 个 LoRA。',
        selectionFailed: '切换失败：{message}',
        loadErrorTitle: '无法读取 LoRA 数据',
        loadErrorHint: '请检查模型目录和 lora_info.json 是否存在且可读，然后重试。',
        resultCount: '显示 {shown} / {total} 个',
        totalCount: '共 {total} 个 LoRA',
        unlisted: '未收录',
        categoryUnlisted: '分类未收录',
        unavailable: '暂不可选',
        coverAlt: '{title} 的封面',
        fallbackCover: '{title} 的默认封面',
        fallbackCaption: '暂无封面',
        emptyTitle: '模型目录中还没有 LoRA',
        emptyHint: '把 .safetensors 文件放进 ComfyUI/models/loras 后，点刷新即可发现。',
        noResultsTitle: '没有找到匹配的 LoRA',
        noResultsHint: '可搜索中文名、分类、触发词或文件名，多个关键词用空格分隔。',
        dataSource: '模型目录  ComfyUI/models/loras  ·  选择写入  lora_active.json',
        loading: '正在扫描 LoRA 目录…',
        'warning.metadata-missing': '未找到 lora_info.json；未收录的 LoRA 只显示文件名，补齐元数据后刷新即可。',
        'warning.metadata-unavailable': '无法读取 lora_info.json；当前只展示扫描到的模型文件。',
        'warning.metadata-invalid': 'lora_info.json 格式无效；当前只展示扫描到的模型文件。',
        'warning.metadata-entry-invalid': 'lora_info.json 中有个别条目格式无效，这些条目按未收录显示。',
        'warning.active-invalid': 'lora_active.json 中有无效的选择记录，已忽略；再次选择后会写入有效格式。',
        'warning.active-unreadable': '无法读取 lora_active.json，当前显示为未选择；选择后仍会尝试保存。',
        'warning.subdirectory-unreadable': '模型目录中有子目录无法读取，列表可能不完整。',
        'error.network': '无法连接到本地服务，请确认应用仍在运行。',
        'error.http': '本地服务返回了 HTTP {status}。',
        'error.not-json': '本地服务返回了无法识别的内容。',
        'error.unauthorized': '登录会话已失效，请刷新页面后重试。',
        'error.forbidden': '当前会话没有权限访问本地数据。',
        'error.loras-unavailable': '找不到模型目录 ComfyUI/models/loras，或无法读取。',
        'error.not-found': '这个 LoRA 已不在模型目录中，请刷新后重试。',
        'error.unclassified': '它的分类不属于角色、画风或加速，暂时不能切换。',
        'error.metadata-missing': '它还没有在 lora_info.json 中收录分类与推荐权重，暂时不能切换。',
        'error.weight-missing': 'lora_info.json 中没有它的数字推荐权重，暂时不能切换。',
        'error.active-write-failed': '无法写入 lora_active.json，请检查目录权限或文件占用。',
        'error.poses-unavailable': '姿势库不可用，请检查 poses.json。',
        'error.pose-active-write-failed': '无法写入 pose_active.json，请检查目录权限或文件占用。',
        'error.empty-request': '先输入你的画面需求，再点一键生成。',
        'error.generate-busy': '上一张还在生成中，请等它完成后再点。',
        'error.generate-unavailable': '生成服务未就绪，请稍后重试。',
        'error.comfy-unavailable': '连不上 ComfyUI（127.0.0.1:8188）。请先启动 ComfyUI，再点一键生成。',
        'error.comfy-timeout': 'ComfyUI 响应超时，请稍后重试。',
        'error.no-result': 'ComfyUI 任务结束了，但没有返回图片。',
        'error.generate-failed': '生成失败，请稍后重试。',
        'error.delete-failed': '删除 LoRA 文件失败，文件可能正被占用，请稍后重试。',
        'error.slot-empty': '这个槽位还没有选 LoRA，先选一个再调权重。',
        'error.history-not-found': '这条历史记录已经不存在了，可能已被删除。',
        'error.history-write-failed': '写入历史记录失败，请检查 LoraPicker_data 目录权限。',
        'error.tags-unavailable': '标签集不可用，请检查 LoraPicker_data/tags.json。',
        'error.tags-invalid': '标签集文件不是有效的 JSON。',
        'error.invalid-request': '请求参数无效。',
        'error.invalid-json': '请求内容不是有效的 JSON。',
        'error.payload-too-large': '请求内容过大。',
        'error.method-not-allowed': '本地服务不支持这个请求方式。',
        'error.internal-error': '插件遇到了未预期的问题，请稍后重试。',
        'error.unknown': '发生未知错误，请稍后重试。',
      },
      en: {
        navLabel: '鹿Lu',
        panelTitle: '鹿Lu',
        subtitle: '{count} models',
        subtitleBase: 'Local models',
        backToChat: 'Back to chat',
        refresh: 'Refresh',
        refreshing: 'Scanning…',
        retry: 'Retry',
        searchLabel: 'Search LoRAs',
        searchPlaceholder: 'Search names, categories, triggers, or filenames…',
        clearSearch: 'Clear search',
        categoryFilter: 'Filter by category',
        'category.all': 'All',
        'category.character': 'Character',
        'category.style': 'Style',
        'category.accelerator': 'Accelerator',
        'category.other': 'Other',
        hoverPreview: 'Hover preview',
        tabsLabel: 'Switch LoRA / Tags',
        tabLora: 'LoRA',
        tabPose: 'Pose',
        poseSubtitle: '{count} poses · pick a card to switch and save',
        poseSubtitleBase: 'Pick a card to choose the current sex pose. Choices save automatically.',
        currentPose: 'Current pose',
        noPoseSelected: 'No pose selected',
        poseSearchPlaceholder: 'Search pose names, groups, tags, or notes…',
        poseSearchLabel: 'Search poses',
        poseTotalCount: '{total} poses in library',
        poseRefreshedMessage: 'Scan complete: {count} poses found.',
        generateLabel: 'Scene request',
        generatePlaceholder: 'Describe your scene: setting, outfit, expression, camera…',
        generateButton: 'Generate now',
        generatingButton: 'Generating…',
        generateHint: 'Uses character + style + accelerator slots. The prompt is optimized by the current DSH model before being sent to ComfyUI.',
        quickPromptPlaceholder: 'Describe the scene…',
        quickGenerate: '⚡ Generate',
        quickGenerating: 'Generating…',
        generateEmptyInput: 'Enter what you want to generate, then click Generate now.',
        generateQueued: 'Submitted and queued…',
        generateDoneTitle: 'Generation complete',
        generateErrorTitle: 'Generation failed',
        generateViewFull: 'Open full image',
        generateDetails: 'Prompt used',
        generateNoSlots: 'No LoRA selected yet; generation will use your text only.',
        heteroGuardTag: 'separate male template',
        regionalTag: 'regional sampling',
        themeDayLabel: 'Light',
        themeNightLabel: 'Dark',
        themeToNightHint: 'Switch to night mode',
        themeToDayHint: 'Switch to day mode',
        regionalModeLabel: 'Two-character regions',
        regionalModeHint: 'For 1girl + 1boy scenes with a character LoRA, uses RS regional sampling so the LoRA only applies to the girl region. Falls back to normal mode if the RS nodes are missing.',
        tabTags: 'Tags',
        tagTitle: 'Tag set',
        tagHint: 'Tap to add, tap again to remove',
        tagSearchPlaceholder: 'Search tags (Chinese / English / prompt)…',
        tagSearchLabel: 'Search tags',
        tagTotalCount: '{total} tags in library',
        tagFilter: 'Filter tags by group',
        tagEmptyTitle: 'The tag library is empty',
        tagEmptyHint: 'Add tags to LoraPicker_data/tags.json, then click Refresh.',
        tagLoadErrorTitle: 'Could not load the tag library',
        tagLoadErrorHint: 'Check that LoraPicker_data/tags.json exists and is valid JSON.',
        tagNoResultsTitle: 'No tags match your search',
        tagNoResultsHint: 'Search Chinese names, English prompts, or groups.',
        tagDataSource: 'Tags  LoraPicker_data/tags.json  ·  click to append to Scene request',
        historyTitle: 'History',
        historyCount: '{count} images',
        historyExpand: 'Show',
        historyCollapse: 'Hide',
        historyEmpty: 'No generations yet. Click Generate now and the result will show up here.',
        historyLoading: 'Loading history…',
        historyLoadError: 'Could not load history: {message}',
        historyViewerTitle: 'Generation history',
        historyOlder: '‹ Older',
        historyNewer: 'Newer ›',
        saveImage: 'Save image',
        close: 'Close',
        deleteRecord: 'Delete record',
        deleteImage: 'Delete this history image',
        deleteConfirmTitle: 'Delete this history record?',
        deleteConfirmText: 'The record, its history copy and the original output file will be removed permanently. Copies you saved elsewhere are not affected.',
        deleteCancel: 'Cancel',
        deleteConfirm: 'Delete',
        deletingHistory: 'Deleting…',
        weightSliderLabel: '{slot} LoRA weight: {title}',
        weightSaveFailed: 'Could not save the weight: {message}',
        deleteLora: 'Delete LoRA',
        deleteLoraTitle: 'Delete this LoRA?',
        deleteLoraText: 'The model file “{filename}” will be permanently deleted, removed from lora_info.json and cleared from any active slot. This cannot be undone.',
        deleteLoraConfirm: 'Delete LoRA',
        deletingLora: 'Deleting…',
        loraDeletedMessage: 'Deleted LoRA: “{title}”.',
        loraDeleteFailed: 'Could not delete the LoRA: {message}',
        editSectionTitle: '✏️ One-sentence image edit / retouch',
        editHint: 'Pick a source image: click “✏️ Edit” in a history viewer, drag a history thumbnail or generated result here, or upload below. Edits never apply or change the character LoRA (only style + accelerator), and the edit request is optimized by the current DSH model before ComfyUI.',
        editUpload: '📁 Upload an image',
        editUploading: 'Uploading…',
        editNoSource: 'No source image · drag a history item or upload',
        editSourceHistory: 'From history',
        editSourceUpload: 'Local upload',
        editSourceGenerated: 'Generated result',
        editClearSource: 'Remove source',
        editInstructionLabel: 'What should change?',
        editInstructionPlaceholder: 'Describe the change: outfit, background, lighting, retouch…',
        editStrengthLabel: 'Edit strength',
        editStrengthHint: 'Lower keeps more of the original (0.3–0.45 for retouching); higher changes more (0.55–0.7 for outfits/backgrounds).',
        editStart: '✨ Start editing',
        editStarting: 'Submitting…',
        editInProgress: 'Editing…',
        editResultTitle: 'Edit result',
        editDoneMessage: 'Edit finished and added to history.',
        editContinue: '✏️ Edit this result again',
        editThisImage: 'Edit',
        editBadge: 'Edit',
        editUploadFailed: 'Could not upload the image: {message}',
        editNoImage: 'Choose or upload a source image first.',
        editNoInstruction: 'Write a sentence describing the change first.',
        editPreviewAlt: 'Edit source',
        editResultAlt: 'Edit result',
        editDropHint: 'Drop to use this image as the edit source',
        dragToEditHint: 'Drag into the “One-sentence image edit” card to use as the source image',
        optimizedTag: '✨ prompt optimized',
        optimizedPrompt: 'Optimized prompt',
        mobileTitle: '📱 Phone',
        mobileHint: 'Connect your phone to the same Wi‑Fi: open the address below in the phone browser, enter the access token, then send a prompt. The PC runs ComfyUI and the result comes straight back to the phone.',
        mobileAddress: 'Phone address',
        mobileToken: 'Access token',
        mobileNotRunning: 'Mobile companion is not running: {error}',
        mobileStarting: 'Starting the mobile companion…',
        mobileHelp: 'How to use',
        mobileFirewallHint: 'If the phone cannot connect: make sure phone and PC are on the same Wi‑Fi, then allow Node / DeepSeek Harness port 8787 in Windows Firewall (Private network).',
        mobileTokenWarn: 'The access token is a password: do not post it publicly or share screenshots of it. The mobile side exposes only generation/view endpoints and requires this token.',
        mobilePort: 'Port',
        historyDragHint: 'Drag up to edit · drag sideways to multi-select',
        historySelectedCount: '{count} selected',
        historyDownloadSelected: 'Download selected (ZIP)',
        historyDownloading: 'Zipping…',
        historyDeleteSelected: 'Delete selected',
        historyClearSelection: 'Clear selection',
        deleteBatchTitle: 'Delete {count} selected history records?',
        imageFolderLabel: 'Images',
        openOutputFolder: 'Outputs',
        openHistoryFolder: 'History',
        openOutputFolderHint: 'Open the original outputs folder (ComfyUI/output/Anima) in Explorer',
        openHistoryFolderHint: 'Open the history copies folder (LoraPicker_data/history) in Explorer',
        openFolderFailed: 'Could not open the folder: {message}',
        deleteBatchText: 'The {count} selected records, their history copies and original output files will be removed permanently. Copies you saved elsewhere are not affected.',
        poseFilter: 'Filter poses by group',
        setPose: 'Use this pose',
        poseSavedMessage: 'Switched pose: “{label}”. Saved to pose_active.json.',
        poseSelectionFailed: 'Could not switch pose: {message}',
        poseEmptyTitle: 'No poses in the library',
        poseEmptyHint: 'Add poses to poses.json, then click Refresh.',
        poseLoadErrorTitle: 'Could not load pose data',
        poseLoadErrorHint: 'Check that poses.json exists and is readable, then retry.',
        poseNoResultsTitle: 'No poses match your search',
        poseNoResultsHint: 'Search pose names, groups, tags, or notes.',
        poseDataSource: 'Poses  poses.json  ·  Selection file  pose_active.json',
        'poseWarning.poses-missing': 'poses.json was not found, so the pose library is empty.',
        'poseWarning.poses-unavailable': 'poses.json could not be read, so the pose library is empty.',
        'poseWarning.poses-invalid': 'poses.json is not valid pose data, so the pose library is empty.',
        'poseWarning.poses-entry-invalid': 'Some pose entries in poses.json were malformed and have been skipped.',
        'poseWarning.pose-active-invalid': 'The pose selection in pose_active.json was invalid and has been ignored.',
        'poseWarning.pose-active-unreadable': 'pose_active.json could not be read, so the current pose shows as empty.',
        activeHeading: 'Current slots',
        'slot.character': 'Character',
        'slot.style': 'Style',
        'slot.accelerator': 'Accelerator',
        'slot.pose': 'Pose',
        notSelected: 'Not selected',
        weightLabel: 'Suggested weight',
        weightUnknown: '—',
        triggers: 'Trigger words',
        triggerSegments: '{count} segments',
        noTriggers: 'No trigger words',
        triggersUnlisted: 'Trigger words not catalogued',
        setAs: 'Use as {slot}',
        'current.character': 'Current character',
        'current.style': 'Current style',
        'current.accelerator': 'Current accelerator',
        saving: 'Saving…',
        savedMessage: 'Switched {slot}: “{title}”. Saved to lora_active.json.',
        clearedMessage: 'Cleared the current {slot}. Other slots are unchanged.',
        clickToClear: 'click again to clear',
        poseClearedMessage: 'Cleared the current pose. Other slots are unchanged.',
        refreshedMessage: 'Scan complete: {count} LoRAs found.',
        selectionFailed: 'Could not switch: {message}',
        loadErrorTitle: 'Could not load LoRA data',
        loadErrorHint: 'Check that the model folder and lora_info.json exist and are readable, then retry.',
        resultCount: 'Showing {shown} of {total}',
        totalCount: '{total} LoRAs in library',
        unlisted: 'Not listed',
        categoryUnlisted: 'No category',
        unavailable: 'Unavailable',
        coverAlt: 'Cover for {title}',
        fallbackCover: 'Placeholder cover for {title}',
        fallbackCaption: 'No cover available',
        emptyTitle: 'No LoRAs in the model folder yet',
        emptyHint: 'Put .safetensors files in ComfyUI/models/loras, then click Refresh.',
        noResultsTitle: 'No LoRAs match your search',
        noResultsHint: 'Search names, categories, trigger words, or filenames. Separate multiple terms with spaces.',
        dataSource: 'Models  ComfyUI/models/loras  ·  Selection file  lora_active.json',
        loading: 'Scanning the LoRA folder…',
        'warning.metadata-missing': 'lora_info.json was not found. LoRAs without metadata show their filename only; add metadata and refresh.',
        'warning.metadata-unavailable': 'lora_info.json could not be read. Only scanned model files are shown.',
        'warning.metadata-invalid': 'lora_info.json is not valid metadata. Only scanned model files are shown.',
        'warning.metadata-entry-invalid': 'Some entries in lora_info.json are malformed and are shown as not listed.',
        'warning.active-invalid': 'Some selections in lora_active.json were invalid and have been ignored. Choosing again writes a valid file.',
        'warning.active-unreadable': 'lora_active.json could not be read, so the slots show as empty. Choosing will still try to save.',
        'warning.subdirectory-unreadable': 'A subfolder of the model directory could not be read, so the list may be incomplete.',
        'error.network': 'Could not reach the local service. Check that the application is still running.',
        'error.http': 'The local service returned HTTP {status}.',
        'error.not-json': 'The local service returned an unrecognised response.',
        'error.unauthorized': 'Your sign-in session has expired. Refresh the page and retry.',
        'error.forbidden': 'This session is not allowed to access the local data.',
        'error.loras-unavailable': 'The model folder ComfyUI/models/loras is missing or unreadable.',
        'error.not-found': 'This LoRA is no longer in the model folder. Refresh and retry.',
        'error.unclassified': 'Its category does not map to the character, style, or accelerator slot, so it cannot be selected.',
        'error.metadata-missing': 'It has no category or suggested weight in lora_info.json yet, so it cannot be selected.',
        'error.weight-missing': 'lora_info.json has no numeric suggested weight for it, so it cannot be selected.',
        'error.active-write-failed': 'Could not write lora_active.json. Check folder permissions and whether the file is locked.',
        'error.poses-unavailable': 'Pose data is unavailable. Check poses.json.',
        'error.pose-active-write-failed': 'Could not write pose_active.json. Check folder permissions and whether the file is locked.',
        'error.empty-request': 'Enter what you want to generate, then click Generate now.',
        'error.generate-busy': 'Another image is still generating. Wait for it to finish first.',
        'error.generate-unavailable': 'Generation is not ready yet. Try again in a moment.',
        'error.comfy-unavailable': 'Cannot reach ComfyUI at 127.0.0.1:8188. Start ComfyUI, then click Generate now.',
        'error.comfy-timeout': 'ComfyUI timed out. Try again in a moment.',
        'error.no-result': 'The ComfyUI job finished without returning an image.',
        'error.generate-failed': 'Generation failed. Try again in a moment.',
        'error.delete-failed': 'Could not delete the LoRA file; it may be in use. Try again in a moment.',
        'error.slot-empty': 'This slot has no LoRA selected yet. Pick one before changing its weight.',
        'error.history-not-found': 'This history record no longer exists; it may already have been deleted.',
        'error.history-write-failed': 'Could not update the history index. Check permissions for LoraPicker_data.',
        'error.tags-unavailable': 'Tag library is unavailable. Check LoraPicker_data/tags.json.',
        'error.tags-invalid': 'The tag library file is not valid JSON.',
        'error.invalid-request': 'The request parameters are invalid.',
        'error.invalid-json': 'The request body is not valid JSON.',
        'error.payload-too-large': 'The request body is too large.',
        'error.method-not-allowed': 'The local service does not support this request method.',
        'error.internal-error': 'The plugin hit an unexpected problem. Try again in a moment.',
        'error.unknown': 'Something went wrong. Try again in a moment.',
      },
    };

    const CSS = `
.lp-root {
  box-sizing: border-box;
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.lp-root *, .lp-root *::before, .lp-root *::after { box-sizing: border-box; }
.lp-root button, .lp-root input { font: inherit; }
.lp-quickBar { position: sticky; top: 0; z-index: 80; display: none; align-items: flex-end; gap: 8px; margin: 0 0 12px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 14px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 8px 24px rgba(0, 0, 0, .32); }
.lp-quickBar[data-visible="true"] { display: flex; }
.lp-quickIcon { flex: none; align-self: center; font-size: 15px; line-height: 1; }
.lp-quickInput { flex: 1 1 auto; min-width: 0; height: 40px; min-height: 40px; max-height: 96px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; outline: none; resize: none; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; }
.lp-quickInput::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.lp-quickInput:focus { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent); }
.lp-quickInput:disabled { opacity: .68; cursor: progress; }
.lp-quickBtn { flex: none; min-height: 40px; padding: 0 14px; border-radius: 10px; font-size: 13px; white-space: nowrap; }
.lp-shell { width: 100%; max-width: 1280px; margin: 0 auto; padding: clamp(18px, 3vw, 30px) clamp(16px, 3vw, 32px) 30px; }
.lp-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.lp-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 18px; }
.lp-heading { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
.lp-brandRow { display: flex; align-items: center; gap: 12px; min-width: 0; }
.lp-brandMark { display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 42px; flex: none; border-radius: 13px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); }
.lp-title { margin: 0; font-size: clamp(22px, 2.1vw, 28px); line-height: 1.22; font-weight: 680; letter-spacing: -0.025em; color: var(--dsw-alias-label-primary); }
.lp-subtitle { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.6; }
.lp-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 39px; padding: 0 15px; border-radius: 11px; border: 1px solid transparent; font-size: 13.5px; font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer; transition: background-color .16s ease, border-color .16s ease, transform .16s ease, opacity .16s ease; }
.lp-btn:focus-visible, .lp-card:focus-visible, .lp-clear:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.lp-btnGhost { color: var(--dsw-alias-label-primary); background: transparent; border-color: var(--dsw-alias-border-l2); }
.lp-btnGhost:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-border-l3); }
.lp-btnPrimary { color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-brand-primary); border-color: transparent; }
.lp-btnPrimary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.lp-btn:active:not(:disabled) { transform: translateY(1px); }
.lp-btn:disabled { cursor: progress; opacity: .68; }
.lp-spinner { display: inline-block; width: 15px; height: 15px; flex: none; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: lpSpin .72s linear infinite; }
@keyframes lpSpin { to { transform: rotate(360deg); } }
.lp-activeSection { margin-bottom: 23px; }
.lp-activeHead { display: flex; align-items: center; gap: 8px; margin: 0 0 10px 2px; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; font-weight: 650; letter-spacing: .075em; text-transform: uppercase; }
.lp-activeGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 215px), 1fr)); gap: 12px; }
.lp-activeTile { display: flex; align-items: center; gap: 11px; width: 100%; min-width: 0; margin: 0; padding: 12px 13px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 15px; background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; text-align: left; cursor: pointer; transition: border-color .2s ease, background-color .2s ease; }
.lp-activeTile:hover { border-color: var(--dsw-alias-border-l4); }
.lp-activeTile { flex-direction: column; align-items: stretch; gap: 8px; cursor: default; }
.lp-activeTop { display: flex; align-items: center; gap: 11px; min-width: 0; }
.lp-weightControl { display: flex; align-items: center; gap: 8px; padding-left: 47px; }
.lp-weightSlider { flex: 1 1 auto; min-width: 0; height: 4px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); cursor: pointer; }
.lp-weightValue { flex: none; min-width: 34px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-variant-numeric: tabular-nums; text-align: right; }
.lp-activeTile[data-filled="true"] { border-color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); }
.lp-activeIcon { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; flex: none; border-radius: 11px; color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-skeleton); }
.lp-activeTile[data-filled="true"] .lp-activeIcon { color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-bg-layer-1); }
.lp-activeText { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.lp-activeLabel { color: var(--dsw-alias-label-tertiary); font-size: 11px; font-weight: 600; letter-spacing: .04em; }
.lp-activeTitle { color: var(--dsw-alias-label-primary); font-size: 13.5px; font-weight: 620; line-height: 1.45; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-activeTile[data-filled="false"] .lp-activeTitle { color: var(--dsw-alias-label-tertiary); font-weight: 500; }
.lp-activeWeight { flex: none; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 650; line-height: 1.45; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lp-warningList { display: flex; flex-direction: column; gap: 8px; margin-bottom: 15px; }
.lp-warning { display: flex; align-items: flex-start; gap: 9px; padding: 10px 13px; border: 1px solid var(--dsw-alias-border-l2); border-left: 3px solid var(--dsw-alias-state-warn-primary); border-radius: 11px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
.lp-warningIcon { display: inline-flex; flex: none; margin-top: 1px; color: var(--dsw-alias-state-warn-label); }
.lp-notice { display: flex; align-items: flex-start; gap: 9px; padding: 11px 14px; margin-bottom: 15px; border: 1px solid transparent; border-radius: 12px; color: var(--dsw-alias-label-primary); font-size: 13.5px; line-height: 1.55; overflow-wrap: anywhere; }
.lp-notice[data-kind="success"] { background: var(--dsw-alias-state-success-tertiary); border-color: var(--dsw-alias-state-success-primary); }
.lp-notice[data-kind="error"] { background: var(--dsw-alias-interactive-bg-hover-danger); border-color: var(--dsw-alias-state-error-secondary); }
.lp-noticeIcon { display: inline-flex; flex: none; margin-top: 1px; color: var(--dsw-alias-state-success-primary); }
.lp-notice[data-kind="error"] .lp-noticeIcon { color: var(--dsw-alias-state-error-primary); }
.lp-toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 9px; }
.lp-search { position: relative; display: flex; align-items: center; flex: 1 1 260px; min-width: 0; }
.lp-searchIcon { position: absolute; left: 13px; display: inline-flex; color: var(--dsw-alias-label-tertiary); pointer-events: none; }
.lp-searchInput { width: 100%; height: 38px; padding: 0 40px 0 37px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 11px; outline: none; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; transition: border-color .16s ease, box-shadow .16s ease, background-color .16s ease; }
.lp-searchInput::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.lp-searchInput:hover { border-color: var(--dsw-alias-border-l3); }
.lp-searchInput:focus { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent); }
.lp-clear { position: absolute; right: 7px; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.lp-clear:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.lp-count { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.5; font-variant-numeric: tabular-nums; white-space: nowrap; padding: 0 2px; }
.lp-filters { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 0 0 11px; }
.lp-chip { display: inline-flex; align-items: center; gap: 5px; min-height: 28px; padding: 3px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; line-height: 1.3; cursor: pointer; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }
.lp-chip:hover { border-color: var(--dsw-alias-border-l4); color: var(--dsw-alias-label-primary); }
.lp-chip[data-active="true"] { border-color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-state-business-primary); }
.lp-chipCount { color: inherit; font-size: 11px; font-weight: 500; opacity: .68; font-variant-numeric: tabular-nums; }
.lp-tabs { display: inline-flex; align-items: center; gap: 4px; padding: 3px; margin: 0 0 15px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.lp-tab { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 4px 14px; border: 0; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 620; line-height: 1.3; cursor: pointer; transition: background-color .15s ease, color .15s ease; }
.lp-tab:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.lp-tab[data-active="true"] { background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-state-business-primary); }
.lp-tabCount { padding: 1px 6px; border-radius: 999px; background: var(--dsw-alias-bg-skeleton); color: inherit; font-size: 10.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
.lp-generateCard { display: flex; flex-direction: column; gap: 6px; margin: 0 0 12px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.lp-generateHead { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 12px; }
.lp-generateTitle { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 660; line-height: 1.4; }
.lp-generateHint { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.5; }
.lp-generateInput { display: block; width: 100%; min-height: 48px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 11px; outline: none; resize: vertical; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.55; transition: border-color .15s ease, box-shadow .15s ease; }
.lp-generateInput::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.lp-generateInput:hover:not(:disabled) { border-color: var(--dsw-alias-border-l3); }
.lp-generateInput:focus { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent); }
.lp-generateInput:disabled { opacity: .68; cursor: progress; }
.lp-generateActions { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lp-generateMetaRow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; min-width: 0; }
.lp-regionalToggle { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--dsw-alias-label-secondary); cursor: pointer; user-select: none; white-space: nowrap; }
.lp-regionalToggle input { width: 14px; height: 14px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); cursor: pointer; }
.lp-regionalToggle input:disabled { cursor: progress; opacity: .6; }
.lp-generatePhase { display: inline-flex; align-items: center; gap: 6px; min-height: 18px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.lp-generatePhase .lp-spinner { width: 12px; height: 12px; border-width: 1.6px; }
.lp-generateBtn { min-height: 36px; padding: 0 16px; border-radius: 10px; font-size: 13px; }
.lp-genError { display: flex; align-items: flex-start; gap: 7px; padding: 8px 10px; border: 1px solid var(--dsw-alias-state-error-secondary); border-radius: 10px; background: var(--dsw-alias-interactive-bg-hover-danger); color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }
.lp-genError > svg { flex: none; margin-top: 1px; }
.lp-genResult { display: flex; align-items: flex-start; gap: 14px; flex-wrap: wrap; margin-top: 3px; padding-top: 10px; border-top: 1px dashed var(--dsw-alias-border-l2); }
.lp-genImageWrap { display: flex; flex: 0 1 auto; justify-content: center; width: min(100%, 230px); max-height: 350px; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 11px; background: var(--dsw-alias-bg-skeleton); }
.lp-genImage { display: block; width: 100%; height: auto; max-height: 350px; object-fit: contain; }
.lp-genResultBody { display: flex; flex: 1 1 220px; flex-direction: column; gap: 6px; min-width: 0; }
.lp-genDone { display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-state-business-primary); font-size: 13px; font-weight: 650; }
.lp-genMeta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
.lp-genLink { align-self: flex-start; color: var(--dsw-alias-state-business-primary); font-size: 12px; text-decoration: underline; text-underline-offset: 2px; }
.lp-genDetails { color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.lp-genDetails summary { cursor: pointer; color: var(--dsw-alias-label-tertiary); font-weight: 600; }
.lp-genDetails pre { max-height: 140px; margin: 6px 0 0; padding: 8px 10px; overflow: auto; border-radius: 8px; background: var(--dsw-alias-bg-skeleton); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
.lp-genLinks { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lp-genSave { min-height: 30px; padding: 0 11px; border-radius: 8px; font-size: 12px; text-decoration: none; }
.lp-historySection { margin: 0 0 16px; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); }
.lp-historyHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lp-historyHeading { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.lp-historyTitle { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 660; line-height: 1.4; }
.lp-historyCount { color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 1.5; }
.lp-historyTools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.lp-historyToggle { min-height: 28px; padding: 0 10px; border-radius: 8px; font-size: 11.5px; }
.lp-historyEmpty { padding: 10px 2px 2px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.6; }
.lp-historyGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: 8px; margin-top: 10px; }
.lp-historyGrid { user-select: none; -webkit-user-select: none; }
.lp-historyItem[data-selected="true"] .lp-historyThumb { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 2px var(--dsw-alias-state-business-primary); }
.lp-historyCheck { position: absolute; left: 5px; bottom: 5px; display: inline-flex; align-items: center; justify-content: center; width: 19px; height: 19px; border-radius: 50%; background: var(--dsw-alias-state-business-primary); color: #211306; font-size: 11px; font-weight: 800; line-height: 1; pointer-events: none; box-shadow: 0 2px 8px rgba(0, 0, 0, .45); }
.lp-historyHint { margin: 8px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.55; }
.lp-historyBulk { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 10px; padding: 8px 10px; border: 1px solid var(--dsw-alias-state-business-primary); border-radius: 10px; background: var(--dsw-alias-state-business-tertiary); }
.lp-historyBulkCount { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 650; }
.lp-historyBulkActions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.lp-bulkBtn { min-height: 28px; padding: 0 10px; border-radius: 8px; font-size: 11.5px; }
.lp-bulkDanger { color: var(--dsw-alias-state-error-primary); }
.lp-bulkDanger:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-interactive-bg-hover-danger); }
.lp-historyMarquee { position: fixed; z-index: 950; border: 1px solid var(--dsw-alias-state-business-primary); border-radius: 4px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); pointer-events: none; }
.lp-historyItem { position: relative; min-width: 0; }
.lp-historyThumb { display: block; width: 100%; aspect-ratio: 2 / 3; padding: 0; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--dsw-alias-bg-skeleton); cursor: pointer; transition: transform .15s ease, border-color .15s ease, box-shadow .15s ease; }
.lp-historyThumb:hover { transform: translateY(-1px); border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 8px 18px -12px rgba(0, 0, 0, .8); }
.lp-historyThumb:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.lp-historyThumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.lp-historySave { position: absolute; right: 5px; top: 5px; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border: 1px solid rgba(255, 255, 255, .24); border-radius: 7px; background: rgba(8, 11, 17, .72); color: #fff; font-size: 13px; font-weight: 700; line-height: 1; text-decoration: none; opacity: 0; transition: opacity .15s ease, background .15s ease; backdrop-filter: blur(4px); }
.lp-historyItem:hover .lp-historySave, .lp-historySave:focus-visible { opacity: 1; }
.lp-historySave:hover { background: var(--dsw-alias-state-business-primary); color: #211306; border-color: transparent; }
.lp-dragSource { cursor: grab; }
.lp-dragSource:active { cursor: grabbing; }
.lp-editCard[data-dragover="true"] { border-color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent); }
.lp-editDropHint { display: flex; align-items: center; justify-content: center; min-height: 34px; padding: 6px 10px; border: 1px dashed var(--dsw-alias-state-business-primary); border-radius: 10px; background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-state-business-primary); font-size: 12px; font-weight: 650; text-align: center; }
.lp-historyDelete { position: absolute; left: 5px; top: 5px; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 1px solid rgba(255, 255, 255, .24); border-radius: 7px; background: rgba(8, 11, 17, .72); color: #fff; font: inherit; font-size: 13px; line-height: 1; cursor: pointer; opacity: 0; transition: opacity .15s ease, background .15s ease; backdrop-filter: blur(4px); }
.lp-historyItem:hover .lp-historyDelete, .lp-historyDelete:focus-visible { opacity: 1; }
.lp-historyDelete:hover { background: #d94048; color: #fff; border-color: transparent; }
.lp-genDelete { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 1; white-space: nowrap; cursor: pointer; transition: border-color .15s ease, color .15s ease, background-color .15s ease; }
.lp-genDelete:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-interactive-bg-hover-danger); color: var(--dsw-alias-state-error-primary); }
.lp-genDelete:disabled { opacity: .6; cursor: progress; }
.lp-genEdit { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.lp-genEdit:hover { border-color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-state-business-primary); }
.lp-confirmBackdrop { position: fixed; inset: 0; z-index: 1200; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(3, 6, 10, .72); backdrop-filter: blur(3px); }
.lp-confirm { display: flex; flex-direction: column; gap: 10px; width: min(100%, 390px); padding: 16px 16px 14px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 24px 70px rgba(0, 0, 0, .65); }
.lp-confirmTitle { font-size: 15px; font-weight: 680; line-height: 1.4; }
.lp-confirmText { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.lp-confirmPreview { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }
.lp-confirmPreview img { display: block; flex: none; width: 52px; height: 72px; object-fit: cover; border-radius: 6px; background: var(--dsw-alias-bg-skeleton); }
.lp-confirmPreviewText { display: flex; flex-direction: column; gap: 3px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.lp-confirmPreviewTitle { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 620; }
.lp-confirmActions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-top: 2px; }
.lp-confirmActions .lp-btn { min-height: 32px; padding: 0 13px; border-radius: 9px; font-size: 12.5px; }
.lp-btnDanger { color: #fff; background: #d94048; border-color: transparent; }
.lp-btnDanger:hover:not(:disabled) { background: #e3575f; }
.lp-btnDanger:disabled { opacity: .65; cursor: progress; }
.lp-viewerBackdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(3, 6, 10, .82); backdrop-filter: blur(4px); }
.lp-viewer { display: flex; gap: 16px; width: min(100%, 1040px); max-height: min(90vh, 900px); padding: 14px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 18px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 24px 80px rgba(0, 0, 0, .6); }
.lp-viewerMedia { position: relative; display: flex; flex: 1 1 auto; align-items: center; justify-content: center; min-width: 0; max-height: calc(90vh - 28px); overflow: hidden; border-radius: 12px; background: #080b11; }
.lp-viewerImg { display: block; width: auto; height: auto; max-width: 100%; max-height: calc(90vh - 28px); object-fit: contain; }
.lp-viewerNav { position: absolute; top: 50%; transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 52px; border: 1px solid rgba(255, 255, 255, .18); border-radius: 10px; background: rgba(8, 11, 17, .66); color: #fff; font-size: 26px; line-height: 1; cursor: pointer; backdrop-filter: blur(4px); }
.lp-viewerNav:hover:not(:disabled) { background: rgba(8, 11, 17, .9); border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-state-business-primary); }
.lp-viewerNav:disabled { opacity: .22; cursor: not-allowed; }
.lp-viewerOlder { left: 10px; }
.lp-viewerNewer { right: 10px; }
.lp-viewerSide { display: flex; flex: 0 0 300px; flex-direction: column; gap: 9px; min-width: 0; padding: 4px 2px; overflow-y: auto; }
.lp-viewerTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.lp-viewerClose { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 1px solid var(--dsw-alias-border-l3); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; line-height: 1; cursor: pointer; }
.lp-viewerClose:hover { border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-state-business-primary); }
.lp-viewerTitle { color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 680; line-height: 1.4; }
.lp-viewerTime { color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.lp-viewerActions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 2px 0 4px; }
.lp-viewerPrompt { margin: 0; padding: 8px 10px; max-height: 240px; overflow: auto; border-radius: 8px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
.lp-poseCard { display: flex; flex-direction: column; gap: 6px; width: 100%; min-width: 0; margin: 0; padding: 10px 11px 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background-color .18s ease; }
.lp-poseCard:hover:not(:disabled) { transform: translateY(-1px); border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-bg-layer-2); box-shadow: 0 10px 24px -18px color-mix(in srgb, var(--dsw-alias-label-primary) 48%, transparent); }
.lp-poseCard:active:not(:disabled) { transform: translateY(0); }
.lp-poseCard[data-selected="true"] { border-color: var(--dsw-alias-state-business-primary); background: linear-gradient(180deg, var(--dsw-alias-state-business-tertiary), var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary); }
.lp-poseCard:disabled { cursor: progress; opacity: .72; }
.lp-poseCard:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.lp-poseTop { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.lp-poseGroup { display: inline-flex; align-items: center; min-height: 20px; padding: 2px 7px; border-radius: 999px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 600; line-height: 1.3; white-space: nowrap; }
.lp-poseHint { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-poseCard[data-selected="true"] .lp-poseHint { color: var(--dsw-alias-state-business-primary); font-weight: 650; }
.lp-poseTitle { color: var(--dsw-alias-label-primary); font-size: 14.5px; font-weight: 660; line-height: 1.35; letter-spacing: -0.01em; overflow-wrap: anywhere; }
.lp-poseTags { display: -webkit-box; padding: 5px 7px; border-radius: 7px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10.5px; line-height: 1.5; overflow-wrap: anywhere; word-break: break-word; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-poseNote { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-poseFoot { display: flex; align-items: center; justify-content: flex-end; min-height: 18px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; }
.lp-poseSaving { display: inline-flex; align-items: center; gap: 5px; }
.lp-tagHint { margin: 0 0 10px; padding: 8px 10px; border-radius: 9px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; }
.lp-tagGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 8px; }
.lp-tagChip { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; margin: 0; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; transition: border-color .15s ease, background-color .15s ease, transform .1s ease; }
.lp-tagChip:hover { transform: translateY(-1px); border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-bg-layer-2); }
.lp-tagChip:active { transform: translateY(0); }
.lp-tagChip:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.lp-tagChip[data-active="true"] { border-color: var(--dsw-alias-state-business-primary); background: linear-gradient(180deg, var(--dsw-alias-state-business-tertiary), var(--dsw-alias-bg-layer-1)); }
.lp-tagZh { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 650; line-height: 1.4; overflow-wrap: anywhere; }
.lp-tagChip[data-active="true"] .lp-tagZh { color: var(--dsw-alias-state-business-primary); }
.lp-tagPrompt { display: -webkit-box; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10.5px; line-height: 1.45; overflow-wrap: anywhere; word-break: break-word; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-tagChip[data-active="true"] .lp-tagPrompt { color: var(--dsw-alias-label-primary); }
.lp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); gap: 12px; align-items: stretch; }
.lp-card { position: relative; display: flex; flex-direction: column; width: 100%; min-width: 0; margin: 0; padding: 0; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background-color .18s ease; isolation: isolate; }
.lp-card:hover:not(:disabled) { transform: translateY(-1px); border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-bg-layer-2); box-shadow: 0 10px 24px -18px color-mix(in srgb, var(--dsw-alias-label-primary) 48%, transparent); }
.lp-card:active:not(:disabled) { transform: translateY(0); }
.lp-card[data-selected="true"] { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary), 0 18px 38px -25px color-mix(in srgb, var(--dsw-alias-state-business-primary) 62%, transparent); }
.lp-card[data-selected="true"]:hover:not(:disabled) { border-color: var(--dsw-alias-state-business-primary); }
.lp-card:disabled { cursor: not-allowed; }
.lp-card[data-actionable="true"]:disabled { cursor: progress; }
.lp-card[data-actionable="false"] { opacity: .82; }
.lp-cardWrap { position: relative; display: flex; min-width: 0; }
.lp-cardWrap > .lp-card { height: 100%; }
.lp-cardDelete { position: absolute; left: 7px; top: 7px; z-index: 9; display: inline-flex; align-items: center; justify-content: center; width: 27px; height: 27px; padding: 0; border: 1px solid rgba(255, 255, 255, .25); border-radius: 8px; background: rgba(8, 11, 17, .78); color: #fff; font: inherit; font-size: 13px; line-height: 1; cursor: pointer; opacity: 0; transition: opacity .15s ease, background .15s ease, border-color .15s ease; backdrop-filter: blur(4px); }
.lp-cardWrap:hover .lp-cardDelete, .lp-cardDelete:focus-visible { opacity: 1; }
.lp-cardDelete:hover { background: #d94048; border-color: transparent; }
.lp-hoverPreview { position: absolute; inset: 0; z-index: 6; display: flex; align-items: center; justify-content: center; overflow: hidden; border-radius: inherit; background: #0d1624; opacity: 0; pointer-events: none; transition: opacity .16s ease; }
.lp-card:hover .lp-hoverPreview, .lp-card:focus-visible .lp-hoverPreview { opacity: 1; }
.lp-hoverPreviewImg { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 24%; }
.lp-hoverTag { position: absolute; left: 8px; bottom: 8px; z-index: 2; padding: 2px 7px; border-radius: 999px; background: rgba(0, 0, 0, .62); color: #fff; font-size: 10px; font-weight: 600; line-height: 1.5; }
.lp-selectedBadge, .lp-unlistedBadge { position: absolute; top: 12px; z-index: 2; display: inline-flex; align-items: center; gap: 5px; padding: 5px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 650; line-height: 1.25; white-space: nowrap; backdrop-filter: blur(8px); }
.lp-selectedBadge { right: 12px; border: 1px solid var(--dsw-alias-state-business-primary); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-state-business-primary); }
.lp-unlistedBadge { left: 12px; border: 1px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.lp-fallback { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 15px; width: 100%; height: 100%; overflow: hidden; color: var(--lp-accent); background: radial-gradient(circle at 20% 14%, color-mix(in srgb, var(--lp-accent) 46%, transparent), transparent 48%), radial-gradient(circle at 86% 90%, color-mix(in srgb, var(--lp-accent) 25%, transparent), transparent 52%), #0d1624; }
.lp-fallback::before { content: ""; position: absolute; top: -24%; right: -23%; width: 78%; aspect-ratio: 1; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--lp-accent) 42%, transparent); box-shadow: 0 0 0 22px color-mix(in srgb, var(--lp-accent) 8%, transparent), 0 0 0 46px color-mix(in srgb, var(--lp-accent) 5%, transparent); pointer-events: none; }
.lp-fallback::after { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(122deg, transparent 0 19px, color-mix(in srgb, var(--lp-accent) 7%, transparent) 19px 20px); opacity: .65; pointer-events: none; }
.lp-fallbackGlyph { position: relative; z-index: 1; width: 45%; height: auto; filter: drop-shadow(0 10px 20px color-mix(in srgb, var(--lp-accent) 38%, transparent)); }
.lp-fallbackCaption { position: relative; z-index: 1; max-width: 82%; color: #f0f6ff; font-size: 12px; font-weight: 600; letter-spacing: .08em; line-height: 1.4; text-align: center; text-shadow: 0 2px 12px rgba(0, 0, 0, .4); }
.lp-cardBody { display: flex; flex: 1; flex-direction: column; gap: 6px; min-width: 0; padding: 10px 11px 9px; }
.lp-cardTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.lp-category { display: inline-flex; align-items: center; min-width: 0; min-height: 20px; padding: 2px 7px; border-radius: 999px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.lp-weight { display: inline-flex; align-items: baseline; gap: 4px; flex: none; padding: 2px 7px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 11px; font-weight: 650; line-height: 1.3; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lp-weightLabel { color: var(--dsw-alias-label-tertiary); font-size: 10px; font-weight: 500; }
.lp-cardTitle { color: var(--dsw-alias-label-primary); font-size: 14.5px; font-weight: 660; line-height: 1.35; letter-spacing: -0.012em; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-note { margin-top: -2px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.lp-triggers { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.lp-sectionLabel { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; color: var(--dsw-alias-label-tertiary); font-size: 10px; font-weight: 650; letter-spacing: .05em; line-height: 1.4; }
.lp-triggerCount { font-weight: 500; letter-spacing: .01em; }
.lp-triggerList { display: flex; flex-direction: column; gap: 4px; }
.lp-trigger { display: -webkit-box; padding: 5px 7px; border-radius: 7px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10.5px; line-height: 1.5; letter-spacing: -0.01em; overflow-wrap: anywhere; word-break: break-word; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-muted { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.5; }
.lp-filename { display: flex; align-items: center; gap: 5px; min-width: 0; margin-top: auto; padding-top: 6px; border-top: 1px dashed var(--dsw-alias-border-l2); color: var(--dsw-alias-label-tertiary); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10px; line-height: 1.45; }
.lp-filename > svg { flex: none; opacity: .85; }
.lp-filename > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lp-cardFooter { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 18px; }
.lp-slotHint { display: inline-flex; align-items: center; gap: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 620; }
.lp-card[data-selected="true"] .lp-slotHint { color: var(--dsw-alias-state-business-primary); }
.lp-card[data-actionable="false"] .lp-slotHint { color: var(--dsw-alias-label-tertiary); font-weight: 500; }
.lp-saving { display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.lp-saving .lp-spinner { width: 12px; height: 12px; border-width: 1.6px; }
.lp-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 290px; padding: 50px 24px; border: 1px dashed var(--dsw-alias-border-l3); border-radius: 20px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); text-align: center; }
.lp-stateIcon { display: inline-flex; align-items: center; justify-content: center; width: 52px; height: 52px; margin-bottom: 4px; border-radius: 16px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-tertiary); }
.lp-state[data-kind="error"] .lp-stateIcon { color: var(--dsw-alias-state-error-primary); }
.lp-stateTitle { color: var(--dsw-alias-label-primary); font-size: 17px; font-weight: 650; line-height: 1.45; }
.lp-stateText { max-width: 480px; margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.7; overflow-wrap: anywhere; }
.lp-state .lp-btn { margin-top: 10px; }
.lp-skeletonGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); gap: 12px; }
.lp-skeletonCard { overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.lp-skeletonBlock { display: block; border-radius: 7px; background: var(--dsw-alias-bg-skeleton); animation: lpPulse 1.55s ease-in-out infinite; }
.lp-skeletonBody { display: flex; flex-direction: column; gap: 8px; padding: 11px; }
.lp-skeletonLine { height: 10px; width: 100%; }
.lp-skeletonLine[data-w="short"] { width: 32%; height: 9px; }
.lp-skeletonLine[data-w="title"] { width: 68%; height: 15px; margin-top: 1px; }
.lp-skeletonLine[data-w="tall"] { height: 36px; margin-top: 2px; }
.lp-skeletonLine[data-w="medium"] { width: 82%; }
@keyframes lpPulse { 0%, 100% { opacity: .48; } 50% { opacity: 1; } }
.lp-editCard { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, var(--dsw-alias-border-l2)); }
.lp-editSourceRow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lp-editSourceThumb { width: 70px; height: 88px; flex: none; object-fit: cover; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-skeleton); }
.lp-editSourceInfo { display: flex; flex: 1 1 220px; flex-direction: column; gap: 4px; min-width: 0; }
.lp-editSourceName { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.lp-editSourceBadge { align-self: flex-start; display: inline-flex; align-items: center; min-height: 18px; padding: 1px 7px; border-radius: 999px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-secondary); font-size: 10px; font-weight: 650; }
.lp-editSourceEmpty { flex: 1 1 240px; min-width: 0; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 1.5; }
.lp-editControls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lp-editStrength { display: flex; align-items: center; gap: 8px; flex: 1 1 260px; min-width: 210px; }
.lp-editStrengthLabel { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.lp-editStrength input[type="range"] { flex: 1; min-width: 90px; accent-color: var(--dsw-alias-state-business-primary); }
.lp-editStrengthVal { min-width: 36px; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 650; text-align: right; font-variant-numeric: tabular-nums; }
.lp-editStrengthHint { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.5; }
.lp-editInput { min-height: 46px; }
.lp-editResultActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lp-editResultActions .lp-btn { min-height: 32px; padding: 0 11px; border-radius: 9px; font-size: 12px; }
.lp-editBadge { display: inline-flex; align-items: center; min-height: 19px; padding: 1px 7px; border-radius: 999px; background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-state-business-primary); font-size: 10.5px; font-weight: 650; margin-right: 6px; }
.lp-mobileCard { display: flex; flex-direction: column; gap: 8px; margin: 14px 0 0; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); }
.lp-mobileUrls { display: flex; flex-direction: column; gap: 4px; }
.lp-mobileLabel { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 600; }
.lp-mobileUrl { color: var(--dsw-alias-state-business-primary); font-family: ui-monospace, "SFMono-Regular", Consolas, monospace; font-size: 12px; line-height: 1.5; text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
.lp-mobileTokenRow { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.lp-mobileCode { padding: 3px 8px; border-radius: 7px; background: var(--dsw-alias-bg-skeleton); color: var(--dsw-alias-label-primary); font-family: ui-monospace, "SFMono-Regular", Consolas, monospace; font-size: 11.5px; overflow-wrap: anywhere; user-select: all; }
.lp-mobileWarn { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.5; overflow-wrap: anywhere; }
.lp-mobileHelp { margin-top: 2px; }
.lp-mobileHelp summary { cursor: pointer; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1.5; user-select: none; }
.lp-mobileHelp .lp-mobileWarn { display: block; margin-top: 4px; }
.lp-historyThumb { cursor: grab; }
.lp-historyThumb:active { cursor: grabbing; }
.lp-editDragGhost { position: fixed; z-index: 99999; width: 72px; height: 90px; margin: -45px 0 0 -36px; overflow: hidden; pointer-events: none; opacity: .94; transform: rotate(-2deg); border: 2px solid var(--dsw-alias-state-business-primary); border-radius: 10px; background: #0b121d; box-shadow: 0 12px 28px rgba(0, 0, 0, .5); }
.lp-editDragGhost img { display: block; width: 100%; height: 100%; object-fit: cover; }
.lp-footer { margin-top: 26px; padding-top: 15px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 1.65; overflow-wrap: anywhere; }
.lp-folderBar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.lp-folderLabel { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; line-height: 1.5; }
.lp-folderBtn { min-height: 28px; padding: 0 10px; border-radius: 8px; font-size: 11.5px; }
.lp-folderPath { color: var(--dsw-alias-label-tertiary); font-family: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-size: 10.5px; line-height: 1.5; overflow-wrap: anywhere; }
@media (max-width: 760px) {
  .lp-cardDelete { opacity: 1; }
  .lp-shell { padding: 22px 16px 30px; }
  .lp-header { align-items: flex-start; gap: 16px; margin-bottom: 22px; }
  .lp-actions { width: 100%; }
  .lp-actions .lp-btn { flex: 1; }
  .lp-activeGrid { grid-template-columns: 1fr; }
  .lp-toolbar { gap: 10px; }
  .lp-count { width: 100%; padding-left: 2px; }
  .lp-grid, .lp-skeletonGrid { gap: 10px; }
  .lp-historyGrid { grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 7px; }
  .lp-historySave { opacity: 1; }
  .lp-historyDelete { opacity: 1; }
  .lp-viewerBackdrop { padding: 10px; }
  .lp-viewer { flex-direction: column; max-height: 92vh; overflow-y: auto; gap: 10px; padding: 10px; }
  .lp-viewerMedia { flex: 0 0 auto; max-height: 55vh; }
  .lp-viewerImg { max-height: 55vh; }
  .lp-viewerSide { flex: 1 1 auto; overflow: visible; }
}
@media (max-width: 420px) {
  .lp-brandMark { width: 38px; height: 38px; border-radius: 12px; }
  .lp-title { font-size: 23px; }
  .lp-cardTitle { font-size: 13.5px; }
  .lp-cardBody { padding: 9px 10px 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .lp-btn, .lp-card, .lp-hoverPreviewImg, .lp-activeTile { transition: none !important; }
  .lp-card:hover:not(:disabled) { transform: none !important; }
  .lp-skeletonBlock { animation: none; }
  .lp-spinner { animation-duration: 1.8s; }
}

/* ============================================================
   NOCTURNE ATELIER — premium skin (dark obsidian + champagne gold)
   Scoped entirely to .lp-root; functional layout stays untouched.
   ============================================================ */
.lp-root {
  color-scheme: dark;
  --lp-ink: #07090d;
  --lp-ivory: #f3eee2;
  --lp-ivory-dim: rgba(243, 238, 226, .64);
  --lp-ivory-faint: rgba(243, 238, 226, .40);
  --lp-gold: #e8c27a;
  --lp-gold-hi: #f8e5b8;
  --lp-gold-lo: #c79a4e;
  --lp-line: rgba(255, 255, 255, .075);
  --lp-line-strong: rgba(255, 255, 255, .13);
  --lp-glass: linear-gradient(165deg, rgba(255, 255, 255, .055) 0%, rgba(255, 255, 255, .022) 42%, rgba(255, 255, 255, .012) 100%);
  --dsw-alias-bg-base: #07090d;
  --dsw-alias-bg-layer-1: #10131b;
  --dsw-alias-bg-layer-2: #151924;
  --dsw-alias-bg-skeleton: rgba(255, 255, 255, .05);
  --dsw-alias-border-l1: rgba(255, 255, 255, .055);
  --dsw-alias-border-l2: rgba(255, 255, 255, .085);
  --dsw-alias-border-l3: rgba(255, 255, 255, .14);
  --dsw-alias-border-l4: rgba(255, 255, 255, .22);
  --dsw-alias-label-primary: #f3eee2;
  --dsw-alias-label-secondary: rgba(243, 238, 226, .64);
  --dsw-alias-label-tertiary: rgba(243, 238, 226, .41);
  --dsw-alias-label-primary-foreground: #1c1408;
  --dsw-alias-brand-primary: #e8c27a;
  --dsw-alias-button-primary-hover: #f2d59a;
  --dsw-alias-state-business-primary: #e8c27a;
  --dsw-alias-state-business-tertiary: rgba(232, 194, 122, .12);
  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, .055);
  --dsw-alias-interactive-bg-hover-danger: rgba(224, 96, 96, .12);
  --dsw-alias-state-error-primary: #ff9d98;
  --dsw-alias-state-error-secondary: rgba(255, 130, 124, .36);
  --dsw-alias-state-success-primary: #9bd8b4;
  --dsw-alias-state-success-tertiary: rgba(155, 216, 180, .10);
  --dsw-alias-state-warn-primary: #e8c27a;
  --dsw-alias-state-warn-label: #f0d193;
  background:
    radial-gradient(1100px 520px at 8% -6%, rgba(232, 194, 122, .11), transparent 62%),
    radial-gradient(900px 480px at 102% -4%, rgba(108, 128, 196, .09), transparent 58%),
    radial-gradient(800px 500px at 50% 112%, rgba(232, 194, 122, .045), transparent 60%),
    linear-gradient(180deg, #090b11 0%, #0a0d14 42%, #07090d 100%);
  background-attachment: local;
  scrollbar-width: thin;
  scrollbar-color: rgba(232, 194, 122, .32) transparent;
}
.lp-root::selection, .lp-root ::selection { background: rgba(232, 194, 122, .30); color: #fffaf0; }
.lp-root::-webkit-scrollbar { width: 10px; }
.lp-root::-webkit-scrollbar-track { background: transparent; }
.lp-root::-webkit-scrollbar-thumb { background: linear-gradient(180deg, rgba(232, 194, 122, .38), rgba(232, 194, 122, .16)); border: 3px solid transparent; background-clip: padding-box; border-radius: 999px; }
.lp-root::-webkit-scrollbar-thumb:hover { background: linear-gradient(180deg, rgba(232, 194, 122, .58), rgba(232, 194, 122, .3)); background-clip: padding-box; border: 3px solid transparent; }

/* ---------- shell & masthead ---------- */
.lp-root .lp-shell { max-width: 1240px; padding: clamp(24px, 3.4vw, 40px) clamp(18px, 3vw, 36px) 44px; }
.lp-root .lp-header { align-items: center; gap: 22px; margin-bottom: 28px; padding-bottom: 22px; border-bottom: 1px solid rgba(255, 255, 255, .065); }
.lp-root .lp-heading { gap: 10px; }
.lp-root .lp-brandRow { gap: 15px; }
.lp-root .lp-brandMark { width: 50px; height: 50px; border-radius: 16px; background: linear-gradient(150deg, rgba(232, 194, 122, .24), rgba(232, 194, 122, .04) 55%, rgba(255, 255, 255, .03)); border: 1px solid rgba(232, 194, 122, .38); box-shadow: 0 14px 34px -16px rgba(232, 194, 122, .55), inset 0 1px 0 rgba(255, 255, 255, .22); }
.lp-root .lp-title { font-family: "Palatino Linotype", "Book Antiqua", "Iowan Old Style", Georgia, "STZhongsong", "SimSun", serif; font-size: clamp(28px, 2.6vw, 36px); font-weight: 600; letter-spacing: .04em; background: linear-gradient(112deg, #fff8e9 0%, #f4dfb0 38%, #d8ae62 78%, #f0d7a0 100%); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; filter: drop-shadow(0 2px 12px rgba(232, 194, 122, .16)); }
.lp-root .lp-subtitle { color: rgba(243, 238, 226, .46); font-size: 11.5px; letter-spacing: .16em; text-transform: uppercase; padding-left: 2px; }
.lp-root .lp-actions { gap: 9px; }

/* ---------- buttons ---------- */
.lp-root .lp-btn { min-height: 40px; padding: 0 17px; border-radius: 12px; font-size: 13px; font-weight: 600; letter-spacing: .015em; transition: background .22s ease, border-color .22s ease, color .22s ease, box-shadow .22s ease, transform .22s cubic-bezier(.2, .8, .2, 1), opacity .2s ease; }
.lp-root .lp-btnGhost { color: rgba(243, 238, 226, .82); background: rgba(255, 255, 255, .028); border-color: rgba(255, 255, 255, .10); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .05); }
.lp-root .lp-btnGhost:hover:not(:disabled) { background: rgba(255, 255, 255, .065); border-color: rgba(232, 194, 122, .42); color: #fff8ea; }
.lp-root .lp-btnPrimary { color: #1b1307; background: linear-gradient(135deg, #f9e8bf 0%, #e8c27a 46%, #cfa155 100%); border: 1px solid rgba(255, 255, 255, .24); box-shadow: 0 10px 26px -12px rgba(232, 194, 122, .62), inset 0 1px 0 rgba(255, 255, 255, .5), inset 0 -1px 0 rgba(120, 80, 20, .25); font-weight: 700; }
.lp-root .lp-btnPrimary:hover:not(:disabled) { background: linear-gradient(135deg, #fff1cf 0%, #f1d191 46%, #d9ae62 100%); box-shadow: 0 14px 32px -12px rgba(232, 194, 122, .78), inset 0 1px 0 rgba(255, 255, 255, .6); transform: translateY(-1px); }
.lp-root .lp-btnPrimary:active:not(:disabled) { transform: translateY(0) scale(.985); }
.lp-root .lp-btn:active:not(:disabled) { transform: translateY(0) scale(.985); }
.lp-root .lp-btn:disabled { opacity: .5; }
.lp-root .lp-btn:focus-visible, .lp-root .lp-card:focus-visible, .lp-root .lp-clear:focus-visible, .lp-root .lp-tagChip:focus-visible, .lp-root .lp-historyThumb:focus-visible { outline: 2px solid rgba(232, 194, 122, .85); outline-offset: 2px; }

/* ---------- quick prompt bar ---------- */
.lp-root .lp-quickBar { gap: 10px; margin-bottom: 16px; padding: 9px 11px; border: 1px solid rgba(232, 194, 122, .30); border-radius: 18px; background: rgba(11, 14, 21, .86); backdrop-filter: blur(20px) saturate(140%); -webkit-backdrop-filter: blur(20px) saturate(140%); box-shadow: 0 20px 44px -18px rgba(0, 0, 0, .8), inset 0 1px 0 rgba(255, 255, 255, .08); }
.lp-root .lp-quickIcon { color: var(--lp-gold); filter: drop-shadow(0 0 8px rgba(232, 194, 122, .5)); }
.lp-root .lp-quickInput { height: 42px; min-height: 42px; padding: 9px 13px; border-radius: 12px; background: rgba(4, 6, 10, .55); border-color: rgba(255, 255, 255, .08); font-size: 13px; }
.lp-root .lp-quickInput:focus { border-color: rgba(232, 194, 122, .7); box-shadow: 0 0 0 3px rgba(232, 194, 122, .18), inset 0 1px 2px rgba(0, 0, 0, .4); }
.lp-root .lp-quickBtn { min-height: 42px; padding: 0 20px; border-radius: 12px; }

/* ---------- active slots ---------- */
.lp-root .lp-activeSection { margin-bottom: 26px; }
.lp-root .lp-activeHead { gap: 10px; margin: 0 0 12px 2px; color: rgba(232, 194, 122, .72); font-size: 10.5px; font-weight: 700; letter-spacing: .22em; text-transform: uppercase; }
.lp-root .lp-activeHead::before { content: ""; width: 18px; height: 1px; background: linear-gradient(90deg, rgba(232, 194, 122, .9), transparent); }
.lp-root .lp-activeGrid { gap: 14px; }
.lp-root .lp-activeTile { gap: 11px; padding: 14px 15px 13px; border: 1px solid rgba(255, 255, 255, .075); border-radius: 20px; background: var(--lp-glass); box-shadow: 0 20px 44px -36px rgba(0, 0, 0, .95), inset 0 1px 0 rgba(255, 255, 255, .055); backdrop-filter: blur(14px); transition: border-color .25s ease, box-shadow .25s ease, background .25s ease, transform .25s ease; }
.lp-root .lp-activeTile:hover { transform: translateY(-2px); border-color: rgba(255, 255, 255, .15); }
.lp-root .lp-activeTile[data-filled="true"] { border-color: rgba(232, 194, 122, .48); background: linear-gradient(155deg, rgba(232, 194, 122, .17) 0%, rgba(232, 194, 122, .05) 46%, rgba(255, 255, 255, .02) 100%); box-shadow: 0 26px 46px -30px rgba(232, 194, 122, .42), inset 0 1px 0 rgba(255, 255, 255, .12); }
.lp-root .lp-activeIcon { width: 38px; height: 38px; border-radius: 12px; background: rgba(255, 255, 255, .05); color: rgba(243, 238, 226, .45); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06); }
.lp-root .lp-activeTile[data-filled="true"] .lp-activeIcon { background: linear-gradient(140deg, #f7e3b8, #d9ad62); color: #1b1307; box-shadow: 0 8px 18px -8px rgba(232, 194, 122, .65), inset 0 1px 0 rgba(255, 255, 255, .45); }
.lp-root .lp-activeLabel { color: rgba(243, 238, 226, .46); font-size: 10.5px; font-weight: 650; letter-spacing: .16em; text-transform: uppercase; }
.lp-root .lp-activeTitle { font-size: 13.5px; font-weight: 600; letter-spacing: .01em; }
.lp-root .lp-activeWeight { padding: 3px 9px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, .10); background: rgba(0, 0, 0, .25); color: rgba(243, 238, 226, .72); font-size: 11.5px; font-weight: 650; }
.lp-root .lp-activeTile[data-filled="true"] .lp-activeWeight { border-color: rgba(232, 194, 122, .42); background: rgba(232, 194, 122, .12); color: #f6dfae; }
.lp-root .lp-weightControl { padding-left: 49px; }
.lp-root .lp-weightSlider, .lp-root .lp-editStrength input[type="range"] { accent-color: #e8c27a; }

/* ---------- glass panels: generate / edit / history / mobile ---------- */
.lp-root .lp-generateCard, .lp-root .lp-historySection, .lp-root .lp-mobileCard { position: relative; margin: 0 0 16px; padding: 16px 18px 15px; border: 1px solid rgba(255, 255, 255, .075); border-radius: 22px; background: var(--lp-glass); box-shadow: 0 28px 56px -40px rgba(0, 0, 0, .95), inset 0 1px 0 rgba(255, 255, 255, .055); backdrop-filter: blur(16px); }
.lp-root .lp-generateCard { gap: 9px; }
.lp-root .lp-generateCard:not(.lp-editCard) { border-color: rgba(232, 194, 122, .20); }
.lp-root .lp-editCard { border-color: rgba(255, 255, 255, .085); background: linear-gradient(165deg, rgba(160, 176, 214, .06) 0%, rgba(255, 255, 255, .022) 40%, rgba(255, 255, 255, .012) 100%); }
.lp-root .lp-editCard[data-dragover="true"] { border-color: rgba(232, 194, 122, .8); background: linear-gradient(160deg, rgba(232, 194, 122, .15), rgba(232, 194, 122, .04)); box-shadow: 0 0 0 2px rgba(232, 194, 122, .25), 0 24px 46px -26px rgba(232, 194, 122, .45); }
.lp-root .lp-generateTitle { display: inline-flex; align-items: center; gap: 2px; color: #f6ecd4; font-size: 13px; font-weight: 680; letter-spacing: .06em; }
.lp-root .lp-historyTitle { color: #f6ecd4; font-size: 13px; font-weight: 680; letter-spacing: .06em; }
.lp-root .lp-historyCount { color: rgba(232, 194, 122, .62); font-size: 11px; letter-spacing: .06em; }
.lp-root .lp-generateHint, .lp-root .lp-historyHint, .lp-root .lp-muted { color: rgba(243, 238, 226, .4); }
.lp-root .lp-generateInput { padding: 11px 14px; border: 1px solid rgba(255, 255, 255, .085); border-radius: 14px; background: rgba(4, 6, 10, .5); color: var(--lp-ivory); font-size: 13.5px; line-height: 1.6; box-shadow: inset 0 1px 3px rgba(0, 0, 0, .35); transition: border-color .2s ease, box-shadow .2s ease, background .2s ease; }
.lp-root .lp-generateInput::placeholder { color: rgba(243, 238, 226, .30); }
.lp-root .lp-generateInput:hover:not(:disabled) { border-color: rgba(255, 255, 255, .16); }
.lp-root .lp-generateInput:focus { border-color: rgba(232, 194, 122, .72); background: rgba(6, 8, 12, .62); box-shadow: 0 0 0 3px rgba(232, 194, 122, .16), inset 0 1px 3px rgba(0, 0, 0, .35); }
.lp-root .lp-generateActions { gap: 12px; margin-top: 1px; }
.lp-root .lp-generatePhase { color: rgba(243, 238, 226, .48); font-size: 11.5px; letter-spacing: .02em; }
.lp-root .lp-generateBtn { min-height: 40px; padding: 0 22px; border-radius: 12px; font-size: 13.5px; letter-spacing: .03em; }
.lp-root .lp-regionalToggle { gap: 7px; color: rgba(243, 238, 226, .58); font-size: 11.5px; letter-spacing: .02em; }
.lp-root .lp-regionalToggle input { accent-color: #e8c27a; }
.lp-root .lp-genResult { margin-top: 4px; padding-top: 14px; border-top: 1px solid rgba(255, 255, 255, .07); gap: 16px; }
.lp-root .lp-genImageWrap { border-radius: 14px; border-color: rgba(255, 255, 255, .1); box-shadow: 0 20px 40px -24px rgba(0, 0, 0, .9); }
.lp-root .lp-genDone { color: var(--lp-gold); letter-spacing: .03em; }
.lp-root .lp-genMeta { color: rgba(243, 238, 226, .52); }
.lp-root .lp-genLink { color: #e8c27a; text-decoration-color: rgba(232, 194, 122, .45); }
.lp-root .lp-genDetails summary { color: rgba(232, 194, 122, .7); letter-spacing: .02em; }
.lp-root .lp-genDetails pre, .lp-root .lp-viewerPrompt { border: 1px solid rgba(255, 255, 255, .055); border-radius: 10px; background: rgba(0, 0, 0, .3); color: rgba(243, 238, 226, .62); }
.lp-root .lp-genSave { min-height: 32px; padding: 0 13px; border-radius: 10px; text-decoration: none; }
.lp-root .lp-genDelete, .lp-root .lp-genEdit { min-height: 32px; border-radius: 10px; border-color: rgba(255, 255, 255, .10); color: rgba(243, 238, 226, .62); background: rgba(255, 255, 255, .025); }
.lp-root .lp-genEdit:hover { border-color: rgba(232, 194, 122, .5); background: rgba(232, 194, 122, .10); color: #f6dfae; }
.lp-root .lp-editSourceThumb { border-radius: 12px; border-color: rgba(255, 255, 255, .12); box-shadow: 0 10px 22px -14px rgba(0, 0, 0, .9); }
.lp-root .lp-editSourceBadge, .lp-root .lp-editBadge, .lp-root .lp-category, .lp-root .lp-poseGroup { border: 1px solid rgba(255, 255, 255, .07); background: rgba(255, 255, 255, .045); color: rgba(243, 238, 226, .56); }
.lp-root .lp-editSourceName { color: rgba(243, 238, 226, .46); }
.lp-root .lp-editSourceEmpty { color: rgba(243, 238, 226, .36); }
.lp-root .lp-editStrengthLabel { color: rgba(243, 238, 226, .56); letter-spacing: .02em; }
.lp-root .lp-editStrengthVal { color: #f6dfae; }
.lp-root .lp-editDropHint { border-radius: 12px; border: 1px dashed rgba(232, 194, 122, .7); background: rgba(232, 194, 122, .1); color: #f6dfae; letter-spacing: .03em; }

/* ---------- history ---------- */
.lp-root .lp-historyTools { gap: 7px; }
.lp-root .lp-folderBtn, .lp-root .lp-historyToggle { min-height: 30px; padding: 0 12px; border-radius: 999px; font-size: 11.5px; font-weight: 550; }
.lp-root .lp-historyGrid { gap: 10px; margin-top: 12px; }
.lp-root .lp-historyThumb { border-radius: 13px; border: 1px solid rgba(255, 255, 255, .09); box-shadow: 0 12px 24px -18px rgba(0, 0, 0, .9); transition: transform .25s cubic-bezier(.2, .8, .2, 1), border-color .25s ease, box-shadow .25s ease; }
.lp-root .lp-historyThumb:hover { transform: translateY(-3px) scale(1.02); border-color: rgba(232, 194, 122, .65); box-shadow: 0 20px 34px -16px rgba(0, 0, 0, .9), 0 0 0 1px rgba(232, 194, 122, .35); }
.lp-root .lp-historyItem[data-selected="true"] .lp-historyThumb { border-color: rgba(232, 194, 122, .95); box-shadow: 0 0 0 2px rgba(232, 194, 122, .85), 0 16px 30px -14px rgba(232, 194, 122, .45); }
.lp-root .lp-historyCheck { background: linear-gradient(140deg, #f9e8bf, #d9ad62); color: #1b1307; box-shadow: 0 4px 12px rgba(0, 0, 0, .5); }
.lp-root .lp-historyBulk { border-radius: 13px; border-color: rgba(232, 194, 122, .36); background: rgba(232, 194, 122, .08); }
.lp-root .lp-historySave, .lp-root .lp-historyDelete { border-radius: 9px; background: rgba(6, 8, 12, .72); border-color: rgba(255, 255, 255, .18); }
.lp-root .lp-historySave:hover { background: linear-gradient(140deg, #f9e8bf, #d9ad62); color: #1b1307; }
.lp-root .lp-historyMarquee { border-radius: 6px; border-color: rgba(232, 194, 122, .9); background: rgba(232, 194, 122, .14); }
.lp-root .lp-editDragGhost { border-radius: 13px; border: 2px solid rgba(232, 194, 122, .95); box-shadow: 0 20px 40px -12px rgba(0, 0, 0, .8), 0 0 0 4px rgba(232, 194, 122, .16); }

/* ---------- tabs / search / chips ---------- */
.lp-root .lp-tabs { display: flex; width: fit-content; gap: 4px; padding: 4px; margin: 0 0 16px; border: 1px solid rgba(255, 255, 255, .075); border-radius: 999px; background: rgba(255, 255, 255, .035); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04), 0 16px 34px -28px rgba(0, 0, 0, .95); backdrop-filter: blur(12px); }
.lp-root .lp-tab { min-height: 34px; padding: 5px 20px; border-radius: 999px; color: rgba(243, 238, 226, .55); font-size: 12.5px; font-weight: 600; letter-spacing: .04em; transition: background .22s ease, color .22s ease, box-shadow .22s ease; }
.lp-root .lp-tab:hover { color: #f8f1e2; background: rgba(255, 255, 255, .05); }
.lp-root .lp-tab[data-active="true"] { background: linear-gradient(135deg, #f9e8bf 0%, #e6be74 55%, #cfa155 100%); color: #1b1307; font-weight: 700; box-shadow: 0 10px 22px -12px rgba(232, 194, 122, .65), inset 0 1px 0 rgba(255, 255, 255, .45); }
.lp-root .lp-tabCount { background: rgba(0, 0, 0, .18); color: inherit; padding: 1px 7px; font-size: 10px; font-weight: 650; }
.lp-root .lp-tab[data-active="true"] .lp-tabCount { background: rgba(27, 19, 7, .16); }
.lp-root .lp-toolbar { gap: 14px; margin-bottom: 12px; }
.lp-root .lp-searchInput { height: 42px; padding: 0 42px 0 40px; border: 1px solid rgba(255, 255, 255, .085); border-radius: 14px; background: rgba(255, 255, 255, .035); color: var(--lp-ivory); font-size: 13px; box-shadow: inset 0 1px 2px rgba(0, 0, 0, .22); }
.lp-root .lp-searchInput::placeholder { color: rgba(243, 238, 226, .32); }
.lp-root .lp-searchInput:hover { border-color: rgba(255, 255, 255, .16); }
.lp-root .lp-searchInput:focus { border-color: rgba(232, 194, 122, .7); background: rgba(6, 8, 12, .5); box-shadow: 0 0 0 3px rgba(232, 194, 122, .15); }
.lp-root .lp-searchIcon { color: rgba(232, 194, 122, .62); }
.lp-root .lp-count { color: rgba(243, 238, 226, .38); font-size: 11.5px; letter-spacing: .02em; }
.lp-root .lp-filters { gap: 7px; margin-bottom: 14px; }
.lp-root .lp-chip { min-height: 30px; padding: 4px 13px; border: 1px solid rgba(255, 255, 255, .085); border-radius: 999px; background: rgba(255, 255, 255, .028); color: rgba(243, 238, 226, .55); font-size: 12px; font-weight: 550; letter-spacing: .01em; transition: background .2s ease, border-color .2s ease, color .2s ease; }
.lp-root .lp-chip:hover { border-color: rgba(232, 194, 122, .38); color: #f8f1e2; background: rgba(255, 255, 255, .05); }
.lp-root .lp-chip[data-active="true"] { border-color: rgba(232, 194, 122, .62); background: rgba(232, 194, 122, .13); color: #f6dfae; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06); }
.lp-root .lp-chipCount { opacity: .58; }

/* ---------- LoRA cards ---------- */
.lp-root .lp-grid, .lp-root .lp-skeletonGrid { gap: 14px; }
.lp-root .lp-card { border: 1px solid rgba(255, 255, 255, .075); border-radius: 19px; background: linear-gradient(170deg, rgba(255, 255, 255, .05) 0%, rgba(255, 255, 255, .022) 46%, rgba(255, 255, 255, .012) 100%); box-shadow: 0 22px 46px -36px rgba(0, 0, 0, .95), inset 0 1px 0 rgba(255, 255, 255, .05); transition: transform .28s cubic-bezier(.2, .8, .2, 1), border-color .28s ease, box-shadow .28s ease, background .28s ease; }
.lp-root .lp-card:hover:not(:disabled) { transform: translateY(-4px); border-color: rgba(232, 194, 122, .42); background: linear-gradient(170deg, rgba(255, 255, 255, .068) 0%, rgba(232, 194, 122, .045) 46%, rgba(255, 255, 255, .018) 100%); box-shadow: 0 30px 54px -28px rgba(0, 0, 0, .95), 0 0 0 1px rgba(232, 194, 122, .16); }
.lp-root .lp-card[data-selected="true"] { border-color: rgba(232, 194, 122, .78); background: linear-gradient(170deg, rgba(232, 194, 122, .14) 0%, rgba(232, 194, 122, .045) 44%, rgba(255, 255, 255, .018) 100%); box-shadow: 0 0 0 1px rgba(232, 194, 122, .62), 0 28px 52px -28px rgba(232, 194, 122, .45), inset 0 1px 0 rgba(255, 255, 255, .10); }
.lp-root .lp-card[data-selected="true"]:hover:not(:disabled) { border-color: rgba(232, 194, 122, .9); }
.lp-root .lp-card[data-actionable="false"] { opacity: .72; }
.lp-root .lp-cardBody { gap: 7px; padding: 12px 13px 11px; }
.lp-root .lp-category { min-height: 21px; padding: 3px 9px; border-radius: 999px; background: rgba(255, 255, 255, .045); color: rgba(235, 216, 178, .74); font-size: 10px; font-weight: 600; letter-spacing: .05em; }
.lp-root .lp-weight { padding: 2px 9px; border: 1px solid rgba(232, 194, 122, .30); border-radius: 999px; background: rgba(232, 194, 122, .09); color: #f1d9a8; font-size: 10.5px; font-weight: 650; }
.lp-root .lp-weightLabel { color: rgba(232, 194, 122, .55); font-size: 9.5px; }
.lp-root .lp-cardTitle { color: #f6f1e6; font-size: 14.5px; font-weight: 620; line-height: 1.4; letter-spacing: .005em; }
.lp-root .lp-note { color: rgba(243, 238, 226, .46); }
.lp-root .lp-sectionLabel { color: rgba(232, 194, 122, .55); font-size: 9.5px; font-weight: 650; letter-spacing: .14em; text-transform: uppercase; }
.lp-root .lp-trigger { padding: 6px 9px; border: 1px solid rgba(255, 255, 255, .05); border-radius: 9px; background: rgba(0, 0, 0, .26); color: rgba(243, 238, 226, .55); font-size: 10.5px; }
.lp-root .lp-filename { border-top: 1px solid rgba(255, 255, 255, .06); color: rgba(243, 238, 226, .32); font-size: 10px; }
.lp-root .lp-slotHint { color: rgba(243, 238, 226, .52); font-weight: 600; letter-spacing: .02em; }
.lp-root .lp-card[data-selected="true"] .lp-slotHint { color: #f3d59c; }
.lp-root .lp-selectedBadge { top: 11px; right: 11px; border: 1px solid rgba(255, 255, 255, .25); background: linear-gradient(135deg, #f9e8bf, #e0b467); color: #1b1307; font-weight: 700; letter-spacing: .02em; box-shadow: 0 8px 18px -8px rgba(232, 194, 122, .65); }
.lp-root .lp-unlistedBadge { border-color: rgba(255, 255, 255, .14); background: rgba(8, 10, 15, .72); color: rgba(243, 238, 226, .7); }
.lp-root .lp-hoverPreview { background: #080a0f; }
.lp-root .lp-cardDelete { border-radius: 9px; background: rgba(6, 8, 12, .78); border-color: rgba(255, 255, 255, .18); }
.lp-root .lp-fallback { background: radial-gradient(circle at 22% 12%, rgba(232, 194, 122, .38), transparent 50%), radial-gradient(circle at 85% 88%, rgba(120, 140, 200, .18), transparent 52%), #0c0f16; }
.lp-root .lp-fallbackCaption { color: #f4ead6; letter-spacing: .1em; }

/* ---------- tags ---------- */
.lp-root .lp-tagHint { display: inline-block; margin: 0 0 12px; padding: 6px 13px; border: 1px solid rgba(255, 255, 255, .06); border-radius: 999px; background: rgba(255, 255, 255, .028); color: rgba(243, 238, 226, .44); font-size: 11px; letter-spacing: .02em; }
.lp-root .lp-tagGrid { gap: 10px; }
.lp-root .lp-tagChip { gap: 4px; padding: 10px 12px; border: 1px solid rgba(255, 255, 255, .075); border-radius: 15px; background: linear-gradient(170deg, rgba(255, 255, 255, .05), rgba(255, 255, 255, .02)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04); transition: transform .22s cubic-bezier(.2, .8, .2, 1), border-color .22s ease, background .22s ease, box-shadow .22s ease; }
.lp-root .lp-tagChip:hover { transform: translateY(-2px); border-color: rgba(232, 194, 122, .42); background: linear-gradient(170deg, rgba(232, 194, 122, .09), rgba(255, 255, 255, .022)); box-shadow: 0 16px 30px -24px rgba(0, 0, 0, .9); }
.lp-root .lp-tagChip[data-active="true"] { border-color: rgba(232, 194, 122, .72); background: linear-gradient(155deg, rgba(232, 194, 122, .20), rgba(232, 194, 122, .05) 55%, rgba(255, 255, 255, .02)); box-shadow: 0 0 0 1px rgba(232, 194, 122, .35), 0 18px 34px -24px rgba(232, 194, 122, .55), inset 0 1px 0 rgba(255, 255, 255, .10); }
.lp-root .lp-tagZh { color: #f4efe4; font-size: 13px; font-weight: 600; letter-spacing: .01em; }
.lp-root .lp-tagChip[data-active="true"] .lp-tagZh { color: #f6dfae; }
.lp-root .lp-tagPrompt { color: rgba(243, 238, 226, .40); font-size: 10.5px; }
.lp-root .lp-tagChip[data-active="true"] .lp-tagPrompt { color: rgba(243, 238, 226, .68); }

/* ---------- states, warnings, notices ---------- */
.lp-root .lp-state { border: 1px dashed rgba(255, 255, 255, .14); border-radius: 22px; background: rgba(255, 255, 255, .025); }
.lp-root .lp-stateIcon { border-radius: 16px; background: rgba(232, 194, 122, .1); color: var(--lp-gold); }
.lp-root .lp-stateTitle { color: #f6f1e6; font-weight: 600; letter-spacing: .02em; }
.lp-root .lp-stateText { color: rgba(243, 238, 226, .5); }
.lp-root .lp-notice, .lp-root .lp-warning, .lp-root .lp-genError { border-radius: 14px; }
.lp-root .lp-warning { background: rgba(255, 255, 255, .03); border-color: rgba(255, 255, 255, .075); border-left-color: rgba(232, 194, 122, .75); color: rgba(243, 238, 226, .64); }
.lp-root .lp-notice[data-kind="success"] { background: rgba(155, 216, 180, .09); border-color: rgba(155, 216, 180, .28); }
.lp-root .lp-notice[data-kind="error"], .lp-root .lp-genError { background: rgba(224, 96, 96, .1); border-color: rgba(255, 130, 124, .28); color: #ffb3ad; }

/* ---------- mobile card ---------- */
.lp-root .lp-mobileCard { margin-top: 18px; gap: 9px; }
.lp-root .lp-mobileUrl { color: var(--lp-gold); text-decoration-color: rgba(232, 194, 122, .4); }
.lp-root .lp-mobileCode { border: 1px solid rgba(232, 194, 122, .24); border-radius: 9px; background: rgba(232, 194, 122, .08); color: #f3d9a4; padding: 4px 10px; }
.lp-root .lp-mobileLabel { color: rgba(243, 238, 226, .5); font-size: 11px; letter-spacing: .03em; }
.lp-root .lp-mobileHelp summary { color: rgba(243, 238, 226, .4); }
.lp-root .lp-mobileWarn { color: rgba(243, 238, 226, .4); }

/* ---------- modals ---------- */
.lp-root .lp-viewerBackdrop, .lp-root .lp-confirmBackdrop { background: rgba(3, 4, 8, .8); backdrop-filter: blur(10px); }
.lp-root .lp-viewer, .lp-root .lp-confirm { border: 1px solid rgba(232, 194, 122, .20); border-radius: 24px; background: linear-gradient(170deg, #12161f 0%, #0c0f16 60%, #0a0c12 100%); box-shadow: 0 44px 120px -30px rgba(0, 0, 0, .9), inset 0 1px 0 rgba(255, 255, 255, .07); }
.lp-root .lp-viewer { padding: 16px; gap: 18px; }
.lp-root .lp-confirm { padding: 20px 20px 17px; gap: 12px; }
.lp-root .lp-viewerMedia { border-radius: 16px; background: #04060a; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .05); }
.lp-root .lp-viewerTitle, .lp-root .lp-confirmTitle { color: #f6ecd4; letter-spacing: .02em; }
.lp-root .lp-confirmText, .lp-root .lp-confirmPreviewText, .lp-root .lp-viewerTime { color: rgba(243, 238, 226, .52); }
.lp-root .lp-confirmPreview { border-color: rgba(255, 255, 255, .075); border-radius: 13px; background: rgba(255, 255, 255, .03); }
.lp-root .lp-confirmPreview img { border-radius: 8px; }
.lp-root .lp-confirmPreviewTitle { color: #f4efe4; }
.lp-root .lp-viewerClose { border-radius: 10px; border-color: rgba(255, 255, 255, .12); background: rgba(255, 255, 255, .05); }
.lp-root .lp-viewerNav { border-radius: 12px; background: rgba(6, 8, 12, .68); border-color: rgba(255, 255, 255, .16); }
.lp-root .lp-btnDanger { background: linear-gradient(135deg, #e46a64, #c94a4a); border-color: rgba(255, 255, 255, .15); color: #fff; }
.lp-root .lp-btnDanger:hover:not(:disabled) { background: linear-gradient(135deg, #f07d77, #d85a5a); }

/* ---------- misc ---------- */
.lp-root .lp-spinner { border-color: rgba(232, 194, 122, .85); border-right-color: transparent; }
.lp-root .lp-btnPrimary .lp-spinner { border-color: rgba(27, 19, 7, .75); border-right-color: transparent; }
.lp-root .lp-viewerPrompt::-webkit-scrollbar, .lp-root .lp-genDetails pre::-webkit-scrollbar { width: 6px; height: 6px; }
.lp-root .lp-viewerPrompt::-webkit-scrollbar-thumb, .lp-root .lp-genDetails pre::-webkit-scrollbar-thumb { background: rgba(232, 194, 122, .3); border-radius: 999px; }

@media (max-width: 760px) {
  .lp-root .lp-shell { padding: 22px 15px 34px; }
  .lp-root .lp-header { margin-bottom: 22px; padding-bottom: 18px; }
  .lp-root .lp-title { font-size: 28px; }
  .lp-root .lp-generateCard, .lp-root .lp-historySection, .lp-root .lp-mobileCard { padding: 13px 13px 12px; border-radius: 18px; }
  .lp-root .lp-activeTile { border-radius: 17px; }
  .lp-root .lp-card, .lp-root .lp-tagChip { border-radius: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .lp-root *, .lp-root *::before, .lp-root *::after { transition: none !important; animation: none !important; }
  .lp-root .lp-card:hover:not(:disabled), .lp-root .lp-historyThumb:hover, .lp-root .lp-activeTile:hover, .lp-root .lp-tagChip:hover, .lp-root .lp-btnPrimary:hover:not(:disabled) { transform: none !important; }
}

/* ============================================================
   NOCTURNE ATELIER — DAYLIGHT ("白天模式")
   Warm porcelain / ivory surfaces, ink text, burnished gold accents.
   ============================================================ */
.lp-root[data-lp-theme="day"] {
  color-scheme: light;
  --lp-ink: #2b2418;
  --lp-ivory: #2b2418;
  --lp-ivory-dim: rgba(70, 56, 34, .72);
  --lp-ivory-faint: rgba(90, 74, 50, .52);
  --lp-gold: #9a6b22;
  --lp-gold-hi: #b8862e;
  --lp-gold-lo: #7d5314;
  --lp-line: rgba(120, 95, 55, .16);
  --lp-line-strong: rgba(120, 95, 55, .26);
  --lp-glass: linear-gradient(168deg, rgba(255, 255, 255, .92) 0%, rgba(255, 252, 245, .82) 46%, rgba(250, 244, 232, .78) 100%);
  --dsw-alias-bg-base: #f6f1e7;
  --dsw-alias-bg-layer-1: #fffdf8;
  --dsw-alias-bg-layer-2: #faf5ea;
  --dsw-alias-bg-skeleton: rgba(120, 95, 55, .08);
  --dsw-alias-border-l1: rgba(120, 95, 55, .12);
  --dsw-alias-border-l2: rgba(120, 95, 55, .18);
  --dsw-alias-border-l3: rgba(120, 95, 55, .26);
  --dsw-alias-border-l4: rgba(120, 95, 55, .38);
  --dsw-alias-label-primary: #2b2418;
  --dsw-alias-label-secondary: rgba(70, 56, 34, .74);
  --dsw-alias-label-tertiary: rgba(90, 74, 50, .58);
  --dsw-alias-label-primary-foreground: #1b1307;
  --dsw-alias-brand-primary: #b8863a;
  --dsw-alias-button-primary-hover: #c9973f;
  --dsw-alias-state-business-primary: #a9792e;
  --dsw-alias-state-business-tertiary: rgba(200, 155, 70, .16);
  --dsw-alias-interactive-bg-hover: rgba(120, 95, 55, .08);
  --dsw-alias-interactive-bg-hover-danger: rgba(200, 70, 60, .10);
  --dsw-alias-state-error-primary: #b6453e;
  --dsw-alias-state-error-secondary: rgba(182, 69, 62, .35);
  --dsw-alias-state-success-primary: #3c8a63;
  --dsw-alias-state-success-tertiary: rgba(60, 138, 99, .10);
  --dsw-alias-state-warn-primary: #b8863a;
  --dsw-alias-state-warn-label: #9a6b22;
  background:
    radial-gradient(1100px 520px at 8% -6%, rgba(232, 190, 110, .22), transparent 62%),
    radial-gradient(900px 480px at 102% -4%, rgba(150, 175, 210, .20), transparent 58%),
    radial-gradient(800px 500px at 50% 112%, rgba(232, 190, 110, .12), transparent 60%),
    linear-gradient(180deg, #fcf9f2 0%, #f7f2e8 45%, #f2ece0 100%);
  scrollbar-color: rgba(154, 107, 34, .38) transparent;
}
.lp-root[data-lp-theme="day"]::selection,
.lp-root[data-lp-theme="day"] ::selection { background: rgba(184, 134, 58, .24); color: #2b2418; }
.lp-root[data-lp-theme="day"]::-webkit-scrollbar-thumb { background: linear-gradient(180deg, rgba(154, 107, 34, .42), rgba(154, 107, 34, .18)); background-clip: padding-box; border: 3px solid transparent; }
.lp-root[data-lp-theme="day"]::-webkit-scrollbar-thumb:hover { background: linear-gradient(180deg, rgba(154, 107, 34, .62), rgba(154, 107, 34, .34)); background-clip: padding-box; border: 3px solid transparent; }

/* masthead */
.lp-root[data-lp-theme="day"] .lp-header { border-bottom-color: rgba(120, 95, 55, .16); }
.lp-root[data-lp-theme="day"] .lp-brandMark { background: linear-gradient(150deg, #fffdf8, #f6ecd8 60%, #eddbb8); border-color: rgba(169, 121, 46, .42); box-shadow: 0 14px 30px -16px rgba(154, 107, 34, .55), inset 0 1px 0 rgba(255, 255, 255, .9); }
.lp-root[data-lp-theme="day"] .lp-title { background: linear-gradient(112deg, #3c2d18 0%, #6d4c1e 42%, #a9792e 82%, #7d5314 100%); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; filter: drop-shadow(0 1px 0 rgba(255, 255, 255, .7)); }
.lp-root[data-lp-theme="day"] .lp-subtitle { color: rgba(90, 72, 44, .62); }
.lp-root[data-lp-theme="day"] .lp-themeToggle { min-width: 88px; border-color: rgba(169, 121, 46, .34); background: rgba(255, 253, 248, .7); color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-themeToggle:hover:not(:disabled) { background: #fffdf8; border-color: rgba(169, 121, 46, .62); color: #5a3c0e; }

/* buttons */
.lp-root[data-lp-theme="day"] .lp-btnGhost { color: #4a3a20; background: rgba(255, 253, 248, .6); border-color: rgba(120, 95, 55, .22); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .85), 0 6px 16px -14px rgba(90, 70, 35, .45); }
.lp-root[data-lp-theme="day"] .lp-btnGhost:hover:not(:disabled) { background: #fffdf8; border-color: rgba(169, 121, 46, .55); color: #2b2418; }
.lp-root[data-lp-theme="day"] .lp-btnPrimary { color: #1b1307; background: linear-gradient(135deg, #f7e3b2 0%, #e4b96c 46%, #c8964a 100%); border-color: rgba(255, 255, 255, .55); box-shadow: 0 12px 26px -14px rgba(170, 115, 35, .7), inset 0 1px 0 rgba(255, 255, 255, .75), inset 0 -1px 0 rgba(120, 80, 20, .22); }
.lp-root[data-lp-theme="day"] .lp-btnPrimary:hover:not(:disabled) { background: linear-gradient(135deg, #fbe9bd 0%, #ecc57c 46%, #d2a257 100%); box-shadow: 0 16px 32px -14px rgba(170, 115, 35, .8), inset 0 1px 0 rgba(255, 255, 255, .85); }
.lp-root[data-lp-theme="day"] .lp-btnDanger { color: #fff; background: linear-gradient(135deg, #dd6a5e, #c04a41); border-color: rgba(255, 255, 255, .4); }
.lp-root[data-lp-theme="day"] .lp-btnDanger:hover:not(:disabled) { background: linear-gradient(135deg, #ea7b6f, #cf554c); }

/* quick prompt bar */
.lp-root[data-lp-theme="day"] .lp-quickBar { border-color: rgba(169, 121, 46, .32); background: rgba(255, 253, 248, .90); box-shadow: 0 20px 44px -20px rgba(90, 70, 35, .42), inset 0 1px 0 rgba(255, 255, 255, .95); }
.lp-root[data-lp-theme="day"] .lp-quickIcon { color: #a9792e; filter: drop-shadow(0 0 6px rgba(232, 190, 110, .6)); }
.lp-root[data-lp-theme="day"] .lp-quickInput { background: rgba(255, 255, 255, .86); border-color: rgba(120, 95, 55, .20); color: #2b2418; box-shadow: inset 0 1px 2px rgba(120, 95, 55, .10); }
.lp-root[data-lp-theme="day"] .lp-quickInput::placeholder { color: rgba(110, 90, 60, .5); }
.lp-root[data-lp-theme="day"] .lp-quickInput:focus { border-color: rgba(169, 121, 46, .72); box-shadow: 0 0 0 3px rgba(232, 190, 110, .28), inset 0 1px 2px rgba(120, 95, 55, .08); }

/* active slots */
.lp-root[data-lp-theme="day"] .lp-activeHead { color: #9a6b22; }
.lp-root[data-lp-theme="day"] .lp-activeHead::before { background: linear-gradient(90deg, rgba(154, 107, 34, .9), transparent); }
.lp-root[data-lp-theme="day"] .lp-activeTile { border-color: rgba(120, 95, 55, .16); background: var(--lp-glass); box-shadow: 0 22px 44px -36px rgba(90, 70, 35, .5), inset 0 1px 0 rgba(255, 255, 255, .9); }
.lp-root[data-lp-theme="day"] .lp-activeTile:hover { border-color: rgba(169, 121, 46, .42); }
.lp-root[data-lp-theme="day"] .lp-activeTile[data-filled="true"] { border-color: rgba(169, 121, 46, .62); background: linear-gradient(155deg, #fffdf8 0%, #fbf0d9 48%, #f6e6c6 100%); box-shadow: 0 24px 44px -30px rgba(154, 107, 34, .55), inset 0 1px 0 rgba(255, 255, 255, .95); }
.lp-root[data-lp-theme="day"] .lp-activeIcon { background: rgba(120, 95, 55, .08); color: rgba(90, 72, 44, .55); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .7); }
.lp-root[data-lp-theme="day"] .lp-activeTile[data-filled="true"] .lp-activeIcon { background: linear-gradient(140deg, #f7e3b2, #d9a856); color: #2b1c06; box-shadow: 0 8px 16px -9px rgba(154, 107, 34, .7), inset 0 1px 0 rgba(255, 255, 255, .6); }
.lp-root[data-lp-theme="day"] .lp-activeLabel { color: rgba(100, 80, 50, .62); }
.lp-root[data-lp-theme="day"] .lp-activeTitle { color: #2b2418; }
.lp-root[data-lp-theme="day"] .lp-activeTile[data-filled="false"] .lp-activeTitle { color: rgba(90, 72, 44, .62); }
.lp-root[data-lp-theme="day"] .lp-activeWeight { border-color: rgba(120, 95, 55, .22); background: rgba(255, 255, 255, .55); color: #5a4423; }
.lp-root[data-lp-theme="day"] .lp-activeTile[data-filled="true"] .lp-activeWeight { border-color: rgba(169, 121, 46, .5); background: rgba(232, 190, 110, .28); color: #6b460f; }

/* panels */
.lp-root[data-lp-theme="day"] .lp-generateCard,
.lp-root[data-lp-theme="day"] .lp-historySection,
.lp-root[data-lp-theme="day"] .lp-mobileCard { border-color: rgba(120, 95, 55, .16); background: var(--lp-glass); box-shadow: 0 28px 52px -38px rgba(90, 70, 35, .45), inset 0 1px 0 rgba(255, 255, 255, .92); }
.lp-root[data-lp-theme="day"] .lp-generateCard:not(.lp-editCard) { border-color: rgba(169, 121, 46, .30); }
.lp-root[data-lp-theme="day"] .lp-editCard { border-color: rgba(120, 95, 55, .16); background: linear-gradient(165deg, rgba(255, 255, 255, .94) 0%, rgba(248, 247, 246, .86) 45%, rgba(244, 242, 238, .82) 100%); }
.lp-root[data-lp-theme="day"] .lp-editCard[data-dragover="true"] { border-color: rgba(169, 121, 46, .85); background: linear-gradient(160deg, #fffaf0, #f9edd6); box-shadow: 0 0 0 2px rgba(232, 190, 110, .45), 0 24px 44px -26px rgba(154, 107, 34, .5); }
.lp-root[data-lp-theme="day"] .lp-generateTitle,
.lp-root[data-lp-theme="day"] .lp-historyTitle { color: #3a2c17; }
.lp-root[data-lp-theme="day"] .lp-historyCount { color: #9a6b22; }
.lp-root[data-lp-theme="day"] .lp-generateHint,
.lp-root[data-lp-theme="day"] .lp-historyHint,
.lp-root[data-lp-theme="day"] .lp-muted { color: rgba(100, 82, 52, .56); }
.lp-root[data-lp-theme="day"] .lp-generateInput { border-color: rgba(120, 95, 55, .20); background: rgba(255, 255, 255, .82); color: #2b2418; box-shadow: inset 0 1px 3px rgba(120, 95, 55, .10); }
.lp-root[data-lp-theme="day"] .lp-generateInput::placeholder { color: rgba(110, 90, 60, .5); }
.lp-root[data-lp-theme="day"] .lp-generateInput:hover:not(:disabled) { border-color: rgba(120, 95, 55, .32); }
.lp-root[data-lp-theme="day"] .lp-generateInput:focus { border-color: rgba(169, 121, 46, .72); background: #fffefb; box-shadow: 0 0 0 3px rgba(232, 190, 110, .30), inset 0 1px 3px rgba(120, 95, 55, .08); }
.lp-root[data-lp-theme="day"] .lp-generatePhase { color: rgba(100, 82, 52, .62); }
.lp-root[data-lp-theme="day"] .lp-regionalToggle { color: rgba(90, 72, 44, .78); }
.lp-root[data-lp-theme="day"] .lp-regionalToggle input { accent-color: #a9792e; }
.lp-root[data-lp-theme="day"] .lp-genResult { border-top-color: rgba(120, 95, 55, .16); }
.lp-root[data-lp-theme="day"] .lp-genImageWrap { border-color: rgba(120, 95, 55, .2); box-shadow: 0 20px 36px -24px rgba(90, 70, 35, .55); }
.lp-root[data-lp-theme="day"] .lp-genDone { color: #8a5f1c; }
.lp-root[data-lp-theme="day"] .lp-genMeta { color: rgba(90, 72, 44, .7); }
.lp-root[data-lp-theme="day"] .lp-genLink { color: #8a5a18; text-decoration-color: rgba(138, 90, 24, .45); }
.lp-root[data-lp-theme="day"] .lp-genDetails { color: rgba(90, 72, 44, .78); }
.lp-root[data-lp-theme="day"] .lp-genDetails summary { color: #8a5f1c; }
.lp-root[data-lp-theme="day"] .lp-genDetails pre,
.lp-root[data-lp-theme="day"] .lp-viewerPrompt { border-color: rgba(120, 95, 55, .14); background: #f8f2e7; color: #5a4a32; }
.lp-root[data-lp-theme="day"] .lp-genDelete { border-color: rgba(120, 95, 55, .22); color: #6b5a3e; background: rgba(255, 255, 255, .5); }
.lp-root[data-lp-theme="day"] .lp-genEdit { border-color: rgba(120, 95, 55, .22); color: #6b5a3e; background: rgba(255, 255, 255, .5); }
.lp-root[data-lp-theme="day"] .lp-genEdit:hover { border-color: rgba(169, 121, 46, .55); background: #fbf1dd; color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-editSourceThumb { border-color: rgba(120, 95, 55, .22); box-shadow: 0 12px 22px -14px rgba(90, 70, 35, .5); }
.lp-root[data-lp-theme="day"] .lp-editSourceBadge,
.lp-root[data-lp-theme="day"] .lp-editBadge,
.lp-root[data-lp-theme="day"] .lp-category,
.lp-root[data-lp-theme="day"] .lp-poseGroup { border-color: rgba(120, 95, 55, .16); background: rgba(245, 239, 226, .9); color: #6b5a3e; }
.lp-root[data-lp-theme="day"] .lp-editSourceName { color: rgba(90, 72, 44, .66); }
.lp-root[data-lp-theme="day"] .lp-editSourceEmpty { color: rgba(100, 82, 52, .55); }
.lp-root[data-lp-theme="day"] .lp-editStrengthLabel { color: rgba(90, 72, 44, .8); }
.lp-root[data-lp-theme="day"] .lp-editStrengthVal { color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-editDropHint { border-color: rgba(169, 121, 46, .75); background: #fbf1dd; color: #7d5314; }

/* history */
.lp-root[data-lp-theme="day"] .lp-historyThumb { border-color: rgba(120, 95, 55, .2); box-shadow: 0 12px 22px -18px rgba(90, 70, 35, .55); }
.lp-root[data-lp-theme="day"] .lp-historyThumb:hover { border-color: rgba(169, 121, 46, .75); box-shadow: 0 18px 30px -16px rgba(90, 70, 35, .5), 0 0 0 1px rgba(169, 121, 46, .35); }
.lp-root[data-lp-theme="day"] .lp-historyItem[data-selected="true"] .lp-historyThumb { border-color: #a9792e; box-shadow: 0 0 0 2px rgba(169, 121, 46, .85), 0 16px 28px -14px rgba(154, 107, 34, .55); }
.lp-root[data-lp-theme="day"] .lp-historyCheck { background: linear-gradient(140deg, #f7e3b2, #d9a856); color: #2b1c06; box-shadow: 0 4px 10px rgba(90, 70, 35, .35); }
.lp-root[data-lp-theme="day"] .lp-historyBulk { border-color: rgba(169, 121, 46, .45); background: rgba(232, 190, 110, .22); }
.lp-root[data-lp-theme="day"] .lp-historyBulkCount { color: #3a2c17; }
.lp-root[data-lp-theme="day"] .lp-historySave,
.lp-root[data-lp-theme="day"] .lp-historyDelete { background: rgba(255, 253, 248, .86); border-color: rgba(120, 95, 55, .22); color: #3a2c17; box-shadow: 0 4px 10px rgba(90, 70, 35, .18); }
.lp-root[data-lp-theme="day"] .lp-historySave:hover { background: linear-gradient(140deg, #f7e3b2, #d9a856); color: #2b1c06; }
.lp-root[data-lp-theme="day"] .lp-historyDelete:hover { background: #c94a41; color: #fff; }
.lp-root[data-lp-theme="day"] .lp-historyMarquee { border-color: rgba(169, 121, 46, .9); background: rgba(232, 190, 110, .22); }
.lp-root[data-lp-theme="day"] .lp-editDragGhost { border-color: #c8964a; box-shadow: 0 18px 36px -12px rgba(90, 70, 35, .55), 0 0 0 4px rgba(232, 190, 110, .3); }

/* tabs / search / chips */
.lp-root[data-lp-theme="day"] .lp-tabs { border-color: rgba(120, 95, 55, .18); background: rgba(255, 253, 248, .72); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 16px 30px -26px rgba(90, 70, 35, .5); }
.lp-root[data-lp-theme="day"] .lp-tab { color: rgba(90, 72, 44, .78); }
.lp-root[data-lp-theme="day"] .lp-tab:hover { color: #2b2418; background: rgba(120, 95, 55, .08); }
.lp-root[data-lp-theme="day"] .lp-tab[data-active="true"] { background: linear-gradient(135deg, #f7e3b2 0%, #e4b96c 55%, #c8964a 100%); color: #241705; box-shadow: 0 10px 20px -12px rgba(154, 107, 34, .65), inset 0 1px 0 rgba(255, 255, 255, .6); }
.lp-root[data-lp-theme="day"] .lp-tabCount { background: rgba(120, 95, 55, .14); }
.lp-root[data-lp-theme="day"] .lp-tab[data-active="true"] .lp-tabCount { background: rgba(43, 28, 6, .14); }
.lp-root[data-lp-theme="day"] .lp-searchInput { border-color: rgba(120, 95, 55, .2); background: rgba(255, 255, 255, .72); color: #2b2418; box-shadow: inset 0 1px 2px rgba(120, 95, 55, .08); }
.lp-root[data-lp-theme="day"] .lp-searchInput::placeholder { color: rgba(110, 90, 60, .5); }
.lp-root[data-lp-theme="day"] .lp-searchInput:hover { border-color: rgba(120, 95, 55, .34); }
.lp-root[data-lp-theme="day"] .lp-searchInput:focus { border-color: rgba(169, 121, 46, .72); background: #fffefb; box-shadow: 0 0 0 3px rgba(232, 190, 110, .3); }
.lp-root[data-lp-theme="day"] .lp-searchIcon { color: #9a6b22; }
.lp-root[data-lp-theme="day"] .lp-count { color: rgba(100, 82, 52, .62); }
.lp-root[data-lp-theme="day"] .lp-chip { border-color: rgba(120, 95, 55, .2); background: rgba(255, 253, 248, .62); color: rgba(90, 72, 44, .78); }
.lp-root[data-lp-theme="day"] .lp-chip:hover { border-color: rgba(169, 121, 46, .5); color: #2b2418; background: #fffdf8; }
.lp-root[data-lp-theme="day"] .lp-chip[data-active="true"] { border-color: rgba(169, 121, 46, .7); background: #f8ecd4; color: #7d5314; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .7); }

/* LoRA cards */
.lp-root[data-lp-theme="day"] .lp-card { border-color: rgba(120, 95, 55, .16); background: linear-gradient(170deg, rgba(255, 255, 255, .95) 0%, rgba(255, 252, 246, .88) 46%, rgba(250, 245, 235, .84) 100%); box-shadow: 0 22px 42px -34px rgba(90, 70, 35, .55), inset 0 1px 0 rgba(255, 255, 255, .95); }
.lp-root[data-lp-theme="day"] .lp-card:hover:not(:disabled) { border-color: rgba(169, 121, 46, .55); background: linear-gradient(170deg, #ffffff 0%, #fffaf0 48%, #fdf5e4 100%); box-shadow: 0 30px 50px -28px rgba(90, 70, 35, .5), 0 0 0 1px rgba(169, 121, 46, .2); }
.lp-root[data-lp-theme="day"] .lp-card[data-selected="true"] { border-color: rgba(169, 121, 46, .82); background: linear-gradient(170deg, #fffefb 0%, #fcf2dd 46%, #f8ead0 100%); box-shadow: 0 0 0 1px rgba(169, 121, 46, .62), 0 26px 46px -28px rgba(154, 107, 34, .55), inset 0 1px 0 rgba(255, 255, 255, .95); }
.lp-root[data-lp-theme="day"] .lp-card[data-selected="true"]:hover:not(:disabled) { border-color: #a9792e; }
.lp-root[data-lp-theme="day"] .lp-category { color: #8a6428; }
.lp-root[data-lp-theme="day"] .lp-weight { border-color: rgba(169, 121, 46, .42); background: rgba(232, 190, 110, .24); color: #7a5314; }
.lp-root[data-lp-theme="day"] .lp-weightLabel { color: rgba(122, 83, 20, .7); }
.lp-root[data-lp-theme="day"] .lp-cardTitle { color: #2b2418; }
.lp-root[data-lp-theme="day"] .lp-note { color: rgba(90, 72, 44, .62); }
.lp-root[data-lp-theme="day"] .lp-sectionLabel { color: rgba(138, 100, 40, .8); }
.lp-root[data-lp-theme="day"] .lp-trigger { border-color: rgba(120, 95, 55, .12); background: #f7f1e6; color: #5f513c; }
.lp-root[data-lp-theme="day"] .lp-filename { border-top-color: rgba(120, 95, 55, .14); color: rgba(100, 82, 52, .56); }
.lp-root[data-lp-theme="day"] .lp-slotHint { color: rgba(90, 72, 44, .72); }
.lp-root[data-lp-theme="day"] .lp-card[data-selected="true"] .lp-slotHint { color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-selectedBadge { border-color: rgba(255, 255, 255, .55); background: linear-gradient(135deg, #f7e3b2, #d9a856); color: #2b1c06; box-shadow: 0 8px 16px -8px rgba(154, 107, 34, .6); }
.lp-root[data-lp-theme="day"] .lp-unlistedBadge { border-color: rgba(120, 95, 55, .2); background: rgba(255, 253, 248, .88); color: #5a4a32; }
.lp-root[data-lp-theme="day"] .lp-hoverPreview { background: #f4eee3; }
.lp-root[data-lp-theme="day"] .lp-cardDelete { background: rgba(255, 253, 248, .86); border-color: rgba(120, 95, 55, .22); color: #3a2c17; }
.lp-root[data-lp-theme="day"] .lp-cardDelete:hover { background: #c94a41; color: #fff; }
.lp-root[data-lp-theme="day"] .lp-fallback { background: radial-gradient(circle at 22% 12%, rgba(232, 190, 110, .55), transparent 52%), radial-gradient(circle at 85% 88%, rgba(150, 175, 210, .30), transparent 54%), #f3ead9; }
.lp-root[data-lp-theme="day"] .lp-fallbackCaption { color: #5a4423; text-shadow: 0 1px 0 rgba(255, 255, 255, .6); }
.lp-root[data-lp-theme="day"] .lp-fallbackGlyph { filter: drop-shadow(0 10px 18px rgba(154, 107, 34, .28)); }

/* tags */
.lp-root[data-lp-theme="day"] .lp-tagHint { border-color: rgba(120, 95, 55, .16); background: rgba(255, 253, 248, .66); color: rgba(100, 82, 52, .7); }
.lp-root[data-lp-theme="day"] .lp-tagChip { border-color: rgba(120, 95, 55, .16); background: linear-gradient(170deg, rgba(255, 255, 255, .95), rgba(252, 248, 240, .86)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 14px 26px -26px rgba(90, 70, 35, .5); }
.lp-root[data-lp-theme="day"] .lp-tagChip:hover { border-color: rgba(169, 121, 46, .55); background: linear-gradient(170deg, #ffffff, #fff8ea); box-shadow: 0 16px 28px -24px rgba(90, 70, 35, .45); }
.lp-root[data-lp-theme="day"] .lp-tagChip[data-active="true"] { border-color: rgba(169, 121, 46, .8); background: linear-gradient(155deg, #fffdf8, #fbf0d9 55%, #f7e6c4); box-shadow: 0 0 0 1px rgba(169, 121, 46, .42), 0 18px 30px -24px rgba(154, 107, 34, .55), inset 0 1px 0 rgba(255, 255, 255, .95); }
.lp-root[data-lp-theme="day"] .lp-tagZh { color: #2b2418; }
.lp-root[data-lp-theme="day"] .lp-tagChip[data-active="true"] .lp-tagZh { color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-tagPrompt { color: rgba(100, 82, 52, .6); }
.lp-root[data-lp-theme="day"] .lp-tagChip[data-active="true"] .lp-tagPrompt { color: #6b5030; }

/* states, notices */
.lp-root[data-lp-theme="day"] .lp-state { border-color: rgba(120, 95, 55, .26); background: rgba(255, 253, 248, .6); color: rgba(90, 72, 44, .78); }
.lp-root[data-lp-theme="day"] .lp-stateIcon { background: rgba(232, 190, 110, .26); color: #9a6b22; }
.lp-root[data-lp-theme="day"] .lp-stateTitle { color: #2b2418; }
.lp-root[data-lp-theme="day"] .lp-stateText { color: rgba(90, 72, 44, .7); }
.lp-root[data-lp-theme="day"] .lp-warning { border-color: rgba(120, 95, 55, .16); border-left-color: #c8964a; background: rgba(255, 253, 248, .7); color: #5a4a32; }
.lp-root[data-lp-theme="day"] .lp-notice[data-kind="success"] { background: rgba(60, 138, 99, .10); border-color: rgba(60, 138, 99, .3); color: #2d5a42; }
.lp-root[data-lp-theme="day"] .lp-notice[data-kind="error"],
.lp-root[data-lp-theme="day"] .lp-genError { background: rgba(200, 70, 60, .08); border-color: rgba(182, 69, 62, .3); color: #a33c34; }
.lp-root[data-lp-theme="day"] .lp-notice { color: #3a2c17; }

/* mobile card */
.lp-root[data-lp-theme="day"] .lp-mobileUrl { color: #8a5a18; text-decoration-color: rgba(138, 90, 24, .45); }
.lp-root[data-lp-theme="day"] .lp-mobileCode { border-color: rgba(169, 121, 46, .35); background: rgba(232, 190, 110, .24); color: #6b460f; }
.lp-root[data-lp-theme="day"] .lp-mobileLabel { color: rgba(90, 72, 44, .72); }
.lp-root[data-lp-theme="day"] .lp-mobileHelp summary,
.lp-root[data-lp-theme="day"] .lp-mobileWarn { color: rgba(90, 72, 44, .62); }

/* modals */
.lp-root[data-lp-theme="day"] .lp-viewerBackdrop,
.lp-root[data-lp-theme="day"] .lp-confirmBackdrop { background: rgba(70, 58, 40, .32); backdrop-filter: blur(10px); }
.lp-root[data-lp-theme="day"] .lp-viewer,
.lp-root[data-lp-theme="day"] .lp-confirm { border-color: rgba(169, 121, 46, .30); background: linear-gradient(170deg, #fffefb 0%, #fbf6ec 60%, #f6eedf 100%); box-shadow: 0 40px 100px -34px rgba(80, 60, 30, .45), inset 0 1px 0 rgba(255, 255, 255, .95); }
.lp-root[data-lp-theme="day"] .lp-viewerMedia { background: #f2ece1; box-shadow: inset 0 0 0 1px rgba(120, 95, 55, .10); }
.lp-root[data-lp-theme="day"] .lp-viewerTitle,
.lp-root[data-lp-theme="day"] .lp-confirmTitle { color: #3a2c17; }
.lp-root[data-lp-theme="day"] .lp-confirmText,
.lp-root[data-lp-theme="day"] .lp-confirmPreviewText,
.lp-root[data-lp-theme="day"] .lp-viewerTime { color: rgba(90, 72, 44, .72); }
.lp-root[data-lp-theme="day"] .lp-confirmPreview { border-color: rgba(120, 95, 55, .16); background: rgba(255, 255, 255, .62); }
.lp-root[data-lp-theme="day"] .lp-confirmPreviewTitle { color: #2b2418; }
.lp-root[data-lp-theme="day"] .lp-viewerClose { border-color: rgba(120, 95, 55, .24); background: rgba(255, 255, 255, .7); color: #3a2c17; }
.lp-root[data-lp-theme="day"] .lp-viewerClose:hover { border-color: #a9792e; color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-viewerNav { background: rgba(255, 253, 248, .82); border-color: rgba(120, 95, 55, .24); color: #3a2c17; }
.lp-root[data-lp-theme="day"] .lp-viewerNav:hover:not(:disabled) { background: #fffdf8; border-color: #a9792e; color: #7d5314; }
.lp-root[data-lp-theme="day"] .lp-viewerNav:disabled { opacity: .35; }

/* spinners / scrollbars */
.lp-root[data-lp-theme="day"] .lp-spinner { border-color: rgba(154, 107, 34, .85); border-right-color: transparent; }
.lp-root[data-lp-theme="day"] .lp-btnPrimary .lp-spinner { border-color: rgba(27, 19, 7, .75); border-right-color: transparent; }
.lp-root[data-lp-theme="day"] .lp-viewerPrompt::-webkit-scrollbar-thumb,
.lp-root[data-lp-theme="day"] .lp-genDetails pre::-webkit-scrollbar-thumb { background: rgba(154, 107, 34, .35); }
.lp-root .lp-themeToggle { min-width: 88px; padding: 0 13px; gap: 6px; }
`;

    function formatWeight(weight) {
      if (typeof weight !== 'number' || !Number.isFinite(weight)) return '—';
      return Number.isInteger(weight) ? weight.toFixed(1) : String(weight);
    }

    function displayTitle(item) {
      return item.title || item.filename;
    }

    function formatDateTime(value) {
      const date = value ? new Date(value) : null;
      if (!date || Number.isNaN(date.getTime())) return '';
      const pad = (number) => String(number).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    }

    function categoryBucket(item) {
      const category = typeof item.category === 'string' ? item.category : '';
      if (category.startsWith('角色')) return 'character';
      if (category.startsWith('画风')) return 'style';
      if (category.startsWith('加速')) return 'accelerator';
      return 'other';
    }

    function splitPromptTokens(text) {
      return String(text || '').split(/[,，\n]/u).map((token) => token.trim()).filter(Boolean);
    }

    function appendTagPrompt(text, prompt) {
      const base = String(text || '').trim();
      const existing = new Set(splitPromptTokens(base).map((token) => token.toLowerCase()));
      const missing = [];
      for (const token of splitPromptTokens(prompt)) {
        const key = token.toLowerCase();
        if (existing.has(key)) continue;
        existing.add(key);
        missing.push(token);
      }
      if (missing.length === 0) return text;
      if (base === '') return missing.join(', ');
      return /[,，]\s*$/u.test(base) ? `${base} ${missing.join(', ')}` : `${base}, ${missing.join(', ')}`;
    }

    function removePromptTokens(text, removableKeys) {
      if (!text || removableKeys.size === 0) return text;
      const tokens = String(text).split(/[\n,，]+/u).map((token) => token.trim()).filter(Boolean);
      const kept = tokens.filter((token) => !removableKeys.has(token.toLowerCase()));
      if (kept.length === tokens.length) return text;
      return kept.join(', ');
    }

    function isActionable(item) {
      return typeof item.slot === 'string' && typeof item.weight === 'number' && Number.isFinite(item.weight);
    }

    function unavailableReason(item) {
      if (!item.metadataFound) return 'metadata-missing';
      if (item.slot === null) return 'unclassified';
      return 'weight-missing';
    }

    class ApiFailure extends Error {
      constructor(code, message, status) {
        super(message || code);
        this.name = 'ApiFailure';
        this.code = code;
        this.status = status;
      }
    }

    async function apiRequest(path, options) {
      let response;
      try {
        response = await fetch(API + path, {
          credentials: 'same-origin',
          cache: 'no-store',
          ...options,
        });
      } catch (error) {
        if (error && error.name === 'AbortError') throw error;
        throw new ApiFailure('network', error && error.message, 0);
      }
      let data = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.toLowerCase().includes('application/json')) {
        try {
          data = await response.json();
        } catch {
          data = null;
        }
      }
      if (!response.ok) {
        const fallback = response.status === 401 ? 'unauthorized' : response.status === 403 ? 'forbidden' : 'http';
        const code = data && data.error && typeof data.error.code === 'string' ? data.error.code : fallback;
        const message = data && data.error && typeof data.error.message === 'string' ? data.error.message : '';
        throw new ApiFailure(code, message, response.status);
      }
      if (data === null || typeof data !== 'object') {
        throw new ApiFailure('not-json', '', response.status);
      }
      if (data.ok === false) {
        throw new ApiFailure(data.error && data.error.code || 'internal-error', data.error && data.error.message || '', response.status);
      }
      return data;
    }

    async function apiDownload(path, options) {
      let response;
      try {
        response = await fetch(API + path, {
          credentials: 'same-origin',
          cache: 'no-store',
          ...options,
        });
      } catch (error) {
        if (error && error.name === 'AbortError') throw error;
        throw new ApiFailure('network', error && error.message, 0);
      }
      if (!response.ok) {
        let data = null;
        try { data = await response.json(); } catch {}
        const code = data && data.error && typeof data.error.code === 'string' ? data.error.code : (response.status === 401 ? 'unauthorized' : response.status === 403 ? 'forbidden' : 'http');
        const message = data && data.error && typeof data.error.message === 'string' ? data.error.message : '';
        throw new ApiFailure(code, message, response.status);
      }
      const disposition = response.headers.get('content-disposition') || '';
      const match = /filename="([^"]+)"/u.exec(disposition);
      return {
        blob: await response.blob(),
        filename: match ? match[1] : 'Lu_history.zip',
      };
    }

    function localizeError(error, t) {
      const code = error && typeof error.code === 'string' ? error.code : 'unknown';
      if (code === 'network') return t('error.network');
      if (code === 'http') return t('error.http', { status: error.status || '—' });
      const key = 'error.' + code;
      const translated = t(key);
      if (translated !== key) return translated;
      return error && error.message ? error.message : t('error.unknown');
    }

    function Icon({ name, size = 18, className, style }) {
      const props = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        className,
        style,
      };
      switch (name) {
        case 'refresh':
          return h('svg', props,
            h('path', { d: 'M20 11.2a8.2 8.2 0 0 0-14.7-4.1L4 9' }),
            h('path', { d: 'M4 4.5V9h4.5' }),
            h('path', { d: 'M4 12.8a8.2 8.2 0 0 0 14.7 4.1L20 15' }),
            h('path', { d: 'M20 19.5V15h-4.5' }),
          );
        case 'arrowLeft':
          return h('svg', props, h('path', { d: 'M19 12H5' }), h('path', { d: 'm11 18-6-6 6-6' }));
        case 'search':
          return h('svg', props, h('circle', { cx: 11, cy: 11, r: 7 }), h('path', { d: 'm20 20-3.3-3.3' }));
        case 'x':
          return h('svg', props, h('path', { d: 'M6 6l12 12M18 6 6 18' }));
        case 'check':
          return h('svg', props, h('path', { d: 'm5 12.2 4.2 4.2L19 6.5' }));
        case 'user':
          return h('svg', props, h('circle', { cx: 12, cy: 8, r: 3.5 }), h('path', { d: 'M4.8 20c.9-3.8 3.3-5.4 7.2-5.4s6.3 1.6 7.2 5.4' }));
        case 'palette':
          return h('svg', props,
            h('path', { d: 'M12 3a9 9 0 1 0 0 18h1.4a1.7 1.7 0 0 0 1.2-2.9 1.7 1.7 0 0 1 1.2-2.9H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z' }),
            h('circle', { cx: 7.7, cy: 11.2, r: 1.05, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 10.4, cy: 7.4, r: 1.05, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 14.5, cy: 7.3, r: 1.05, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 17.2, cy: 10.2, r: 1.05, fill: 'currentColor', stroke: 'none' }),
          );
        case 'bolt':
          return h('svg', props, h('path', { d: 'M13 2.5 4.8 13.6h6.1l-1 7.9 9.3-12.3h-6.3l.1-6.7Z', fill: 'currentColor', stroke: 'none' }));
        case 'warning':
          return h('svg', props,
            h('path', { d: 'M12 3.8 2.9 19.2h18.2L12 3.8Z' }),
            h('path', { d: 'M12 9.2v4.6' }),
            h('circle', { cx: 12, cy: 16.6, r: 0.85, fill: 'currentColor', stroke: 'none' }),
          );
        case 'file':
          return h('svg', props,
            h('path', { d: 'M14 2H6.8A1.8 1.8 0 0 0 5 3.8v16.4A1.8 1.8 0 0 0 6.8 22h10.4a1.8 1.8 0 0 0 1.8-1.8V7l-5-5Z' }),
            h('path', { d: 'M14 2v5h5' }),
          );
        case 'sparkles':
          return h('svg', props,
            h('path', { d: 'm12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z' }),
            h('path', { d: 'm19 15 .6 2.1L21.7 18l-2.1.6L19 21l-.6-2.4L16.3 18l2.1-.9L19 15Z' }),
          );
        case 'sun':
          return h('svg', props,
            h('circle', { cx: 12, cy: 12, r: 4 }),
            h('path', { d: 'M12 2.4v2.2M12 19.4v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.4 12h2.2M19.4 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6' }),
          );
        case 'moon':
          return h('svg', props, h('path', { d: 'M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z' }));
        case 'info':
        default:
          return h('svg', props,
            h('circle', { cx: 12, cy: 12, r: 9 }),
            h('path', { d: 'M12 10.6V17' }),
            h('circle', { cx: 12, cy: 7.3, r: 0.9, fill: 'currentColor', stroke: 'none' }),
          );
      }
    }

    function SlotIcon({ slot, size = 16 }) {
      const name = slot === 'character' ? 'user' : slot === 'style' ? 'palette' : slot === 'accelerator' ? 'bolt' : 'sparkles';
      return h(Icon, { name, size });
    }

    function BrandMark({ size = 36 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 36 36',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block' },
      },
      h('rect', { x: 5.5, y: 9, width: 15, height: 21, rx: 4.5, fill: '#91a8ff', transform: 'rotate(-10 13 19.5)' }),
      h('rect', { x: 13, y: 6, width: 17, height: 23, rx: 4.5, fill: '#2b9db5' }),
      h('path', { d: 'M17.2 15h8.6M17.2 19.2h5.6', stroke: '#f5faff', strokeWidth: 2.2, strokeLinecap: 'round' }),
      h('circle', { cx: 25.3, cy: 24.2, r: 2.05, fill: '#ffd166' }),
      );
    }

    function FallbackCover({ item, t }) {
      const accent = item.accent || '#7aa7ff';
      const turbo = item.slot === 'accelerator' || (typeof item.category === 'string' && item.category.startsWith('加速'));
      const label = displayTitle(item);
      return h('span', {
        className: 'lp-fallback',
        style: { '--lp-accent': accent },
        role: 'img',
        'aria-label': t('fallbackCover', { title: label }),
      },
      turbo
        ? h('svg', { className: 'lp-fallbackGlyph', viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' },
          h('circle', { key: 'outer', cx: 60, cy: 58, r: 43, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.24, strokeWidth: 1.5, strokeDasharray: '4 7' }),
          h('circle', { key: 'inner', cx: 60, cy: 58, r: 33, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.35, strokeWidth: 1.6 }),
          h('path', { key: 'bolt', d: 'M64 26 39 61h17l-3 32 29-43H62l2-24Z', fill: 'currentColor', stroke: 'none' }),
        )
        : h('svg', { className: 'lp-fallbackGlyph', viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' },
          h('rect', { key: 'back', x: 34, y: 25, width: 41, height: 58, rx: 11, fill: 'currentColor', opacity: 0.24, transform: 'rotate(-12 54.5 54)' }),
          h('rect', { key: 'front', x: 47, y: 30, width: 44, height: 62, rx: 11, fill: 'currentColor', opacity: 0.9 }),
          h('path', { key: 'line1', d: 'M57 49h24M57 59h16', fill: 'none', stroke: '#0c1624', strokeWidth: 4, strokeLinecap: 'round' }),
          h('circle', { key: 'dot', cx: 79, cy: 78, r: 4.2, fill: '#0c1624' }),
        ),
      h('span', { className: 'lp-fallbackCaption', 'aria-hidden': 'true' }, t('fallbackCaption')),
      );
    }

    function LoraCard({ item, selected, actionable, saving, waiting, t, onSelect, onDelete }) {
      const [imageFailed, setImageFailed] = useState(false);
      useEffect(() => {
        setImageFailed(false);
      }, [item.coverUrl]);
      const titleText = displayTitle(item);
      const useFallback = !item.coverUrl || imageFailed;
      const unavailable = actionable ? null : unavailableReason(item);
      const selectedHint = selected && item.slot ? t('current.' + item.slot) + ' · ' + t('clickToClear') : null;
      const tooltip = actionable
        ? (selectedHint || t('setAs', { slot: t('slot.' + item.slot) }))
        : t(unavailable);
      const weightText = formatWeight(item.weight);
      return h('div', { className: 'lp-cardWrap' },
      h('button', {
        type: 'button',
        className: 'lp-card',
        disabled: !actionable || waiting,
        'data-selected': selected ? 'true' : 'false',
        'data-actionable': actionable ? 'true' : 'false',
        'data-slot': item.slot || 'unlisted',
        'aria-pressed': actionable ? (selected ? 'true' : 'false') : undefined,
        'aria-busy': saving ? 'true' : undefined,
        title: tooltip,
        onClick: () => onSelect(item),
      },
      h('span', { className: 'lp-cardBody' },
        h('span', { className: 'lp-cardTop' },
          h('span', { className: 'lp-category' }, item.category || t('categoryUnlisted')),
          item.weight === null
            ? h('span', { className: 'lp-weight' }, t('weightUnknown'))
            : h('span', { className: 'lp-weight' },
              h('span', { className: 'lp-weightLabel' }, t('weightLabel')),
              weightText,
            ),
        ),
        h('span', { className: 'lp-cardTitle' }, titleText),
        item.note ? h('span', { className: 'lp-note', title: item.note }, item.note) : null,
        h('span', { className: 'lp-triggers' },
          h('span', { className: 'lp-sectionLabel' },
            t('triggers'),
            item.triggers && item.triggers.length > 1
              ? h('span', { className: 'lp-triggerCount' }, ' · ' + t('triggerSegments', { count: item.triggers.length }))
              : null,
          ),
          item.triggers === null
            ? h('span', { className: 'lp-muted' }, t('triggersUnlisted'))
            : item.triggers.length === 0
              ? h('span', { className: 'lp-muted' }, t('noTriggers'))
              : h('span', { className: 'lp-triggerList' },
                h('span', {
                  className: 'lp-trigger',
                  title: item.triggers.join('\n— — —\n'),
                }, item.triggers[0]),
              ),
        ),
        h('span', { className: 'lp-filename', title: item.filename }, h(Icon, { name: 'file', size: 12 }), h('span', null, item.filename)),
        h('span', { className: 'lp-cardFooter' },
          h('span', { className: 'lp-slotHint' },
            actionable
              ? (selected ? h(Icon, { name: 'check', size: 14 }) : h(SlotIcon, { slot: item.slot, size: 14 }))
              : h(Icon, { name: 'info', size: 14 }),
            actionable
              ? (selectedHint || t('setAs', { slot: t('slot.' + item.slot) }))
              : (item.metadataFound ? t('unavailable') : t('unlisted')),
          ),
          saving ? h('span', { className: 'lp-saving' }, h('span', { className: 'lp-spinner' }), t('saving')) : null,
        ),
      ),
      h('span', { className: 'lp-hoverPreview', 'aria-hidden': 'true' },
        useFallback
          ? h(FallbackCover, { item, t })
          : h('img', {
            className: 'lp-hoverPreviewImg',
            src: item.coverUrl,
            alt: '',
            loading: 'lazy',
            draggable: false,
            onError: () => setImageFailed(true),
          }),
        h('span', { className: 'lp-hoverTag' }, t('hoverPreview')),
      ),
      ),
      h('button', {
        type: 'button',
        className: 'lp-cardDelete',
        title: t('deleteLora'),
        'aria-label': t('deleteLora') + ': ' + titleText,
        onClick: (event) => { event.stopPropagation(); onDelete(item); },
      }, '🗑'),
      );
    }

    function TagChip({ tag, active, onPick, t }) {
      return h('button', {
        type: 'button',
        className: 'lp-tagChip',
        'data-active': active ? 'true' : 'false',
        'aria-pressed': active ? 'true' : 'false',
        title: tag.zh + ' — ' + tag.prompt + (active ? ' · ' + t('clickToClear') : ''),
        onClick: () => onPick(tag),
      },
      h('span', { className: 'lp-tagZh' }, tag.zh),
      h('span', { className: 'lp-tagPrompt' }, tag.prompt),
      );
    }

    function SkeletonGrid() {
      return h('div', { className: 'lp-skeletonGrid', 'aria-hidden': 'true' },
        [0, 1, 2, 3, 4, 5].map((index) => h('div', { key: index, className: 'lp-skeletonCard' },
          h('span', { className: 'lp-skeletonBody' },
            h('span', { className: 'lp-skeletonBlock lp-skeletonLine', 'data-w': 'short' }),
            h('span', { className: 'lp-skeletonBlock lp-skeletonLine', 'data-w': 'title' }),
            h('span', { className: 'lp-skeletonBlock lp-skeletonLine', 'data-w': 'medium' }),
            h('span', { className: 'lp-skeletonBlock lp-skeletonLine', 'data-w': 'tall' }),
          ),
        )),
      );
    }

    function LoraPanel({ onBack, t }) {
      const [snapshot, setSnapshot] = useState(null);
      const [loading, setLoading] = useState(true);
      const [refreshing, setRefreshing] = useState(false);
      const [loadError, setLoadError] = useState(null);
      const [notice, setNotice] = useState(null);
      const [query, setQuery] = useState('');
      const [category, setCategory] = useState('all');
      const [busyFile, setBusyFile] = useState(null);
      const [view, setView] = useState('lora');
      const [tagSnapshot, setTagSnapshot] = useState(null);
      const [tagLoading, setTagLoading] = useState(true);
      const [tagRefreshing, setTagRefreshing] = useState(false);
      const [tagLoadError, setTagLoadError] = useState(null);
      const [tagGroup, setTagGroup] = useState('基础');
      const [requestText, setRequestText] = useState('');
      const [regionalMode, setRegionalMode] = useState(true);
      const [showQuickPrompt, setShowQuickPrompt] = useState(false);
      const [theme, setTheme] = useState(() => {
        try {
          const saved = window.localStorage.getItem('lu-theme');
          if (saved === 'day' || saved === 'night') return saved;
        } catch {}
        return 'day';
      });
      const [activeTagOwners, setActiveTagOwners] = useState({});
      const [job, setJob] = useState(null);
      const [generateBusy, setGenerateBusy] = useState(false);
      const [generateError, setGenerateError] = useState(null);
      const [history, setHistory] = useState([]);
      const [historyLoading, setHistoryLoading] = useState(true);
      const [historyError, setHistoryError] = useState(null);
      const [historyOpen, setHistoryOpen] = useState(true);
      const [historyViewer, setHistoryViewer] = useState(null);
      const [historyDeleteId, setHistoryDeleteId] = useState(null);
      const [deletingHistoryId, setDeletingHistoryId] = useState(null);
      const [historySelected, setHistorySelected] = useState(() => new Set());
      const [historyMarquee, setHistoryMarquee] = useState(null);
      const [historyEditDrag, setHistoryEditDrag] = useState(null);
      const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
      const [batchDownloading, setBatchDownloading] = useState(false);
      const [deletingBatch, setDeletingBatch] = useState(false);
      const [loraDeleteItem, setLoraDeleteItem] = useState(null);
      const [deletingLora, setDeletingLora] = useState(false);
      const [editText, setEditText] = useState('');
      const [editStrength, setEditStrength] = useState(0.55);
      const [editSource, setEditSource] = useState(null);
      const [editJob, setEditJob] = useState(null);
      const [editGenerating, setEditGenerating] = useState(false);
      const [editError, setEditError] = useState(null);
      const [editUploading, setEditUploading] = useState(false);
      const [editDragOver, setEditDragOver] = useState(false);
      const [mobileInfo, setMobileInfo] = useState(null);
      const aliveRef = useRef(true);
      const abortRef = useRef(null);
      const tagAbortRef = useRef(null);
      const weightTimersRef = useRef({});
      const historyGridRef = useRef(null);
      const suppressHistoryClickRef = useRef(false);
      const editFileInputRef = useRef(null);
      const editSectionRef = useRef(null);
      const rootRef = useRef(null);
      const generateInputRef = useRef(null);

      useEffect(() => {
        try { window.localStorage.setItem('lu-theme', theme); } catch {}
      }, [theme]);

      useEffect(() => {
        aliveRef.current = true;
        return () => {
          aliveRef.current = false;
          if (abortRef.current) abortRef.current.abort();
          if (tagAbortRef.current) tagAbortRef.current.abort();
          for (const timer of Object.values(weightTimersRef.current)) clearTimeout(timer);
          weightTimersRef.current = {};
        };
      }, []);

      useEffect(() => {
        const root = rootRef.current;
        const input = generateInputRef.current;
        if (!root || !input) return undefined;
        let raf = 0;
        const update = () => {
          raf = 0;
          const rootRect = root.getBoundingClientRect();
          const rect = input.getBoundingClientRect();
          setShowQuickPrompt(rect.bottom < rootRect.top + 4 || rect.top > rootRect.bottom - 4);
        };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
        root.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        update();
        return () => {
          root.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
          if (raf) cancelAnimationFrame(raf);
        };
      }, []);

      const loadInventory = useCallback(async (manual) => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        if (manual) {
          setRefreshing(true);
          setNotice(null);
        } else {
          setLoading(true);
          setLoadError(null);
        }
        try {
          const data = await apiRequest('/inventory', { signal: controller.signal });
          if (!aliveRef.current || controller.signal.aborted) return;
          setSnapshot({
            items: Array.isArray(data.items) ? data.items : [],
            active: data.active && typeof data.active === 'object' ? data.active : EMPTY_ACTIVE,
            warnings: Array.isArray(data.warnings) ? data.warnings : [],
            total: typeof data.total === 'number' ? data.total : (Array.isArray(data.items) ? data.items.length : 0),
          });
          setLoadError(null);
          if (manual) {
            setNotice({ kind: 'success', text: t('refreshedMessage', { count: typeof data.total === 'number' ? data.total : 0 }) });
          }
        } catch (error) {
          if ((error && error.name === 'AbortError') || controller.signal.aborted || !aliveRef.current) return;
          const message = localizeError(error, t);
          if (manual) setNotice({ kind: 'error', text: message });
          else setLoadError(message);
        } finally {
          if (!controller.signal.aborted && aliveRef.current) {
            if (manual) setRefreshing(false);
            else setLoading(false);
          }
        }
      }, [t]);

      useEffect(() => {
        loadInventory(false);
      }, [loadInventory]);

      const loadMobileInfo = useCallback(async () => {
        try {
          const data = await apiRequest('/mobile-info');
          if (aliveRef.current) setMobileInfo(data.mobile && typeof data.mobile === 'object' ? data.mobile : null);
        } catch {
          if (aliveRef.current) setMobileInfo({ running: false, urls: [], token: '', error: 'unavailable' });
        }
      }, []);

      useEffect(() => {
        loadMobileInfo();
      }, [loadMobileInfo]);

      const loadTags = useCallback(async (manual) => {
        if (tagAbortRef.current) tagAbortRef.current.abort();
        const controller = new AbortController();
        tagAbortRef.current = controller;
        if (manual) setTagRefreshing(true);
        setTagLoading(true);
        setTagLoadError(null);
        try {
          const data = await apiRequest('/tags', { signal: controller.signal });
          if (!aliveRef.current || controller.signal.aborted) return;
          setTagSnapshot({
            tags: Array.isArray(data.tags) ? data.tags : [],
            groups: Array.isArray(data.groups) ? data.groups : [],
            total: typeof data.total === 'number' ? data.total : (Array.isArray(data.tags) ? data.tags.length : 0),
          });
          setTagLoadError(null);
        } catch (error) {
          if ((error && error.name === 'AbortError') || controller.signal.aborted || !aliveRef.current) return;
          const message = localizeError(error, t);
          setTagLoadError(message);
        } finally {
          if (!controller.signal.aborted && aliveRef.current) {
            setTagLoading(false);
            if (manual) setTagRefreshing(false);
          }
        }
      }, [t]);

      useEffect(() => {
        loadTags(false);
      }, [loadTags]);

      const loadHistory = useCallback(async () => {
        setHistoryLoading(true);
        try {
          const data = await apiRequest('/history');
          if (!aliveRef.current) return;
          setHistory(Array.isArray(data.items) ? data.items : []);
          setHistoryError(null);
        } catch (error) {
          if (aliveRef.current) setHistoryError(localizeError(error, t));
        } finally {
          if (aliveRef.current) setHistoryLoading(false);
        }
      }, [t]);

      useEffect(() => {
        loadHistory();
      }, [loadHistory]);

      useEffect(() => {
        setHistorySelected((previous) => {
          if (previous.size === 0) return previous;
          const valid = new Set(history.map((record) => record.id));
          const next = new Set([...previous].filter((id) => valid.has(id)));
          return next.size === previous.size ? previous : next;
        });
      }, [history]);

      const items = snapshot ? snapshot.items : EMPTY_LIST;
      const active = snapshot && snapshot.active ? snapshot.active : EMPTY_ACTIVE;
      const warnings = snapshot ? snapshot.warnings : EMPTY_LIST;
      const categoryCounts = useMemo(() => {
        const counts = { all: items.length, character: 0, style: 0, accelerator: 0, other: 0 };
        for (const item of items) counts[categoryBucket(item)] += 1;
        return counts;
      }, [items]);
      const categoryKeys = useMemo(
        () => ['all', 'character', 'style', 'accelerator', 'other'].filter((key) => key === 'all' || categoryCounts[key] > 0),
        [categoryCounts],
      );
      useEffect(() => {
        if (snapshot !== null && category !== 'all' && !categoryKeys.includes(category)) {
          setCategory('all');
        }
      }, [snapshot, category, categoryKeys]);
      const normalizedQuery = query.trim().toLowerCase();
      const visibleItems = useMemo(() => {
        const terms = normalizedQuery === '' ? [] : normalizedQuery.split(/\s+/).filter(Boolean);
        return items.filter((item) => {
          if (category !== 'all' && categoryBucket(item) !== category) return false;
          if (terms.length === 0) return true;
          const haystack = [
            item.title,
            item.category,
            item.filename,
            item.name,
            item.note,
            ...(Array.isArray(item.triggers) ? item.triggers : []),
          ].filter((value) => typeof value === 'string' && value !== '').join('\n').toLowerCase();
          return terms.every((term) => haystack.includes(term));
        });
      }, [items, normalizedQuery, category]);

      const tagItems = tagSnapshot ? tagSnapshot.tags : EMPTY_LIST;
      const tagGroupCounts = useMemo(() => {
        const counts = { all: tagItems.length };
        for (const tag of tagItems) counts[tag.group] = (counts[tag.group] || 0) + 1;
        return counts;
      }, [tagItems]);
      const tagGroupKeys = useMemo(
        () => ['all', ...((tagSnapshot && Array.isArray(tagSnapshot.groups)) ? tagSnapshot.groups : Object.keys(tagGroupCounts).filter((key) => key !== 'all'))],
        [tagSnapshot, tagGroupCounts],
      );
      useEffect(() => {
        if (tagSnapshot !== null && tagGroup !== 'all' && !tagGroupKeys.includes(tagGroup)) {
          setTagGroup(tagGroupKeys[1] || 'all');
        }
      }, [tagSnapshot, tagGroup, tagGroupKeys]);
      const visibleTags = useMemo(() => {
        const terms = normalizedQuery === '' ? [] : normalizedQuery.split(/\s+/).filter(Boolean);
        return tagItems.filter((tag) => {
          if (terms.length === 0 && tagGroup !== 'all' && tag.group !== tagGroup) return false;
          if (terms.length === 0) return true;
          const haystack = [tag.zh, tag.en, tag.prompt, tag.group, tag.note, tag.id]
            .filter((value) => typeof value === 'string' && value !== '').join('\n').toLowerCase();
          return terms.every((term) => haystack.includes(term));
        });
      }, [tagItems, normalizedQuery, tagGroup]);

      function toggleTag(tag) {
        const isActive = Object.prototype.hasOwnProperty.call(activeTagOwners, tag.id);
        if (isActive) {
          const owned = activeTagOwners[tag.id] || [];
          const stillOwnedByOthers = new Set();
          for (const [id, keys] of Object.entries(activeTagOwners)) {
            if (id === tag.id) continue;
            for (const key of keys) stillOwnedByOthers.add(key);
          }
          const removable = new Set(owned.filter((key) => !stillOwnedByOthers.has(key)));
          setRequestText((current) => removePromptTokens(current, removable));
          const next = { ...activeTagOwners };
          delete next[tag.id];
          setActiveTagOwners(next);
          return;
        }
        const present = new Set(splitPromptTokens(requestText).map((token) => token.toLowerCase()));
        const addedKeys = [];
        for (const token of splitPromptTokens(tag.prompt)) {
          const key = token.toLowerCase();
          if (present.has(key)) continue;
          present.add(key);
          addedKeys.push(key);
        }
        setRequestText((current) => appendTagPrompt(current, tag.prompt));
        setActiveTagOwners({ ...activeTagOwners, [tag.id]: addedKeys });
      }

      useEffect(() => {
        const activeIds = Object.keys(activeTagOwners);
        if (activeIds.length === 0) return;
        if (requestText.trim() === '') {
          setActiveTagOwners({});
          return;
        }
        const present = new Set(splitPromptTokens(requestText).map((token) => token.toLowerCase()));
        let changed = false;
        const next = {};
        for (const [id, owned] of Object.entries(activeTagOwners)) {
          if (owned.length === 0) {
            const tag = tagItems.find((item) => item.id === id);
            if (tag && splitPromptTokens(tag.prompt).some((token) => present.has(token.toLowerCase()))) next[id] = owned;
            else changed = true;
            continue;
          }
          if (owned.some((key) => present.has(key))) next[id] = owned;
          else changed = true;
        }
        if (changed) setActiveTagOwners(next);
      }, [requestText, activeTagOwners, tagItems]);

      async function handleSelect(item) {
        if (busyFile !== null || refreshing || !isActionable(item)) return;
        if (item.slot && weightTimersRef.current[item.slot]) {
          clearTimeout(weightTimersRef.current[item.slot]);
          delete weightTimersRef.current[item.slot];
        }
        setBusyFile(item.filename);
        setNotice(null);
        try {
          const data = await apiRequest('/select', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: item.filename }),
          });
          if (!aliveRef.current) return;
          setSnapshot((previous) => previous === null ? previous : {
            ...previous,
            active: data.active && typeof data.active === 'object' ? data.active : previous.active,
            warnings: previous.warnings.filter((code) => code !== 'active-invalid'),
          });
          const deselected = data.deselected === true || data.selected === null;
          setNotice({
            kind: 'success',
            text: deselected
              ? t('clearedMessage', { slot: t('slot.' + item.slot) })
              : t('savedMessage', { slot: t('slot.' + item.slot), title: displayTitle(item) }),
          });
        } catch (error) {
          if (!aliveRef.current) return;
          setNotice({ kind: 'error', text: t('selectionFailed', { message: localizeError(error, t) }) });
        } finally {
          if (aliveRef.current) setBusyFile((current) => current === item.filename ? null : current);
        }
      }

      function updateWeightLocal(slot, rawValue) {
        const weight = Math.round(Number(rawValue) * 100) / 100;
        if (!Number.isFinite(weight) || weight < 0 || weight > 2) return;
        setSnapshot((previous) => {
          if (previous === null || !previous.active || !previous.active[slot]) return previous;
          return {
            ...previous,
            active: { ...previous.active, [slot]: { ...previous.active[slot], weight } },
          };
        });
        if (weightTimersRef.current[slot]) clearTimeout(weightTimersRef.current[slot]);
        weightTimersRef.current[slot] = setTimeout(async () => {
          delete weightTimersRef.current[slot];
          try {
            const data = await apiRequest('/weight', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ slot, weight }),
            });
            if (!aliveRef.current) return;
            if (data && data.active && typeof data.active === 'object') {
              setSnapshot((previous) => previous === null ? previous : { ...previous, active: data.active });
            }
          } catch (error) {
            if (!aliveRef.current) return;
            setNotice({ kind: 'error', text: t('weightSaveFailed', { message: localizeError(error, t) }) });
            loadInventory(false);
          }
        }, 250);
      }

      function toggleHistorySelection(id) {
        setHistorySelected((previous) => {
          const next = new Set(previous);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
      }

      function handleHistoryPointerDown(event) {
        if (event.button !== 0) return;
        const target = event.target;
        if (target && typeof target.closest === 'function' && target.closest('.lp-historySave, .lp-historyDelete')) return;
        const grid = historyGridRef.current;
        if (!grid || history.length === 0) return;
        const itemEl = target && typeof target.closest === 'function' ? target.closest('.lp-historyItem[data-id]') : null;
        const record = itemEl ? history.find((entry) => entry.id === itemEl.dataset.id) : null;
        const image = record && Array.isArray(record.images) ? record.images[0] : null;
        const additive = event.shiftKey || event.ctrlKey || event.metaKey;
        const base = additive ? new Set(historySelected) : new Set();
        const gridRect = grid.getBoundingClientRect();
        const startX = event.clientX;
        const startY = event.clientY;
        let moved = false;
        let editMode = false;
        let lastX = startX;
        let lastY = startY;
        let scrollRaf = 0;
        const scrollEl = grid.closest('.lp-root');
        const canDrop = () => !editGenerating && !editUploading;
        const isOverEdit = (x, y) => {
          const el = document.elementFromPoint(x, y);
          return Boolean(el && typeof el.closest === 'function' && el.closest('.lp-editCard'));
        };
        const stopAutoScroll = () => {
          if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
        };
        const autoScrollTick = () => {
          scrollRaf = 0;
          if (!editMode || !scrollEl) return;
          const container = scrollEl.getBoundingClientRect();
          const edge = 72;
          let delta = 0;
          if (lastY < container.top + edge) delta = -Math.ceil((container.top + edge - lastY) / 5) - 4;
          else if (lastY > container.bottom - edge) delta = Math.ceil((lastY - (container.bottom - edge)) / 5) + 4;
          if (delta !== 0) {
            const before = scrollEl.scrollTop;
            scrollEl.scrollTop = Math.max(0, Math.min(scrollEl.scrollHeight - scrollEl.clientHeight, before + delta));
            if (scrollEl.scrollTop !== before) setEditDragOver(isOverEdit(lastX, lastY) && canDrop());
            if (!isOverEdit(lastX, lastY)) scrollRaf = requestAnimationFrame(autoScrollTick);
          }
        };
        const updateGhost = (x, y) => {
          setHistoryEditDrag({ x, y, url: image.url, filename: image.filename || 'history.png' });
          setEditDragOver(isOverEdit(x, y) && canDrop());
        };
        const onMove = (moveEvent) => {
          lastX = moveEvent.clientX;
          lastY = moveEvent.clientY;
          const dx = lastX - startX;
          const dy = lastY - startY;
          if (!moved && Math.hypot(dx, dy) < 5) return;
          if (!editMode && !additive && record && image && lastY < gridRect.top - 4) {
            // Pulled straight up out of the history grid: switch from marquee to "drag to edit".
            editMode = true;
            moved = true;
            setHistoryMarquee(null);
            setHistorySelected(new Set(base));
            updateGhost(lastX, lastY);
            if (scrollEl && !scrollRaf && !isOverEdit(lastX, lastY)) scrollRaf = requestAnimationFrame(autoScrollTick);
            if (moveEvent.cancelable) moveEvent.preventDefault();
            return;
          }
          if (editMode) {
            updateGhost(lastX, lastY);
            if (scrollEl && !scrollRaf && !isOverEdit(lastX, lastY)) scrollRaf = requestAnimationFrame(autoScrollTick);
            if (moveEvent.cancelable) moveEvent.preventDefault();
            return;
          }
          moved = true;
          const left = Math.min(startX, lastX);
          const top = Math.min(startY, lastY);
          const width = Math.abs(dx);
          const height = Math.abs(dy);
          setHistoryMarquee({ left, top, width, height });
          const hits = new Set(base);
          const items = grid.querySelectorAll('.lp-historyItem[data-id]');
          for (const item of items) {
            const rect = item.getBoundingClientRect();
            if (rect.left < left + width && rect.right > left && rect.top < top + height && rect.bottom > top) hits.add(item.dataset.id);
          }
          setHistorySelected(hits);
          if (moveEvent.cancelable) moveEvent.preventDefault();
        };
        const finish = (finishEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', finish);
          window.removeEventListener('pointercancel', finish);
          stopAutoScroll();
          setHistoryMarquee(null);
          setHistoryEditDrag(null);
          setEditDragOver(false);
          if (editMode && finishEvent && finishEvent.type === 'pointerup' && record && image
            && isOverEdit(finishEvent.clientX, finishEvent.clientY) && canDrop()) {
            setEditSource({ kind: 'history', id: record.id, url: image.url, filename: image.filename || 'history.png' });
            setEditJob(null);
            setEditError(null);
            setNotice(null);
            setHistoryViewer(null);
          }
          if (moved) {
            suppressHistoryClickRef.current = true;
            setTimeout(() => { suppressHistoryClickRef.current = false; }, 140);
          }
        };
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);
      }

      async function handleDownloadSelected() {
        if (historySelected.size === 0 || batchDownloading) return;
        const ids = history.filter((record) => historySelected.has(record.id)).map((record) => record.id);
        if (ids.length === 0) return;
        setBatchDownloading(true);
        setHistoryError(null);
        try {
          const { blob, filename } = await apiDownload('/history/zip', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids }),
          });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = filename;
          anchor.style.display = 'none';
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (error) {
          if (aliveRef.current) setHistoryError(localizeError(error, t));
        } finally {
          if (aliveRef.current) setBatchDownloading(false);
        }
      }

      async function handleDeleteHistoryBatch() {
        if (deletingBatch) return;
        const ids = history.filter((record) => historySelected.has(record.id)).map((record) => record.id);
        if (ids.length === 0) {
          setBatchDeleteOpen(false);
          return;
        }
        setDeletingBatch(true);
        setHistoryError(null);
        try {
          const data = await apiRequest('/history/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids }),
          });
          if (!aliveRef.current) return;
          const removed = new Set(Array.isArray(data.removedIds) ? data.removedIds : ids);
          const next = history.filter((record) => !removed.has(record.id));
          const viewerId = historyViewer !== null && history[historyViewer] ? history[historyViewer].id : null;
          setHistory(next);
          setHistorySelected(new Set());
          if (viewerId !== null) {
            if (removed.has(viewerId)) setHistoryViewer(next.length > 0 ? 0 : null);
            else {
              const nextIndex = next.findIndex((record) => record.id === viewerId);
              if (nextIndex >= 0) setHistoryViewer(nextIndex);
            }
          }
          setBatchDeleteOpen(false);
        } catch (error) {
          if (aliveRef.current) {
            setHistoryError(localizeError(error, t));
            setBatchDeleteOpen(false);
          }
        } finally {
          if (aliveRef.current) setDeletingBatch(false);
        }
      }

      async function openFolder(folder) {
        setNotice(null);
        try {
          await apiRequest('/open-folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ folder }),
          });
        } catch (error) {
          if (aliveRef.current) setNotice({ kind: 'error', text: t('openFolderFailed', { message: localizeError(error, t) }) });
        }
      }

      async function handleDeleteLora(item) {
        if (!item || deletingLora) return;
        if (item.slot && weightTimersRef.current[item.slot]) {
          clearTimeout(weightTimersRef.current[item.slot]);
          delete weightTimersRef.current[item.slot];
        }
        setDeletingLora(true);
        setNotice(null);
        try {
          const data = await apiRequest('/delete-lora', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: item.filename }),
          });
          if (!aliveRef.current) return;
          setSnapshot((current) => {
            if (!current) return current;
            const active = data.active && typeof data.active === 'object' ? data.active : current.active;
            return {
              ...current,
              items: current.items.filter((candidate) => candidate.filename !== item.filename),
              total: Math.max(0, current.total - 1),
              active,
            };
          });
          setNotice({ kind: 'success', text: t('loraDeletedMessage', { title: displayTitle(item) }) });
        } catch (error) {
          if (aliveRef.current) setNotice({ kind: 'error', text: t('loraDeleteFailed', { message: localizeError(error, t) }) });
        } finally {
          if (aliveRef.current) {
            setDeletingLora(false);
            setLoraDeleteItem(null);
          }
        }
      }

      async function uploadEditFile(file) {
        if (!file) return;
        setEditError(null);
        if (!/^image\/(png|jpeg|webp)$/u.test(file.type)) {
          setEditError(t('editUploadFailed', { message: 'PNG / JPEG / WebP only' }));
          return;
        }
        if (file.size > 25 * 1024 * 1024) {
          setEditError(t('editUploadFailed', { message: 'max 25 MB' }));
          return;
        }
        setEditUploading(true);
        try {
          const data = await apiRequest('/edit/upload', {
            method: 'POST',
            headers: { 'Content-Type': file.type },
            body: file,
          });
          if (!aliveRef.current) return;
          setEditSource({ kind: 'upload', id: data.id, url: data.url, filename: data.filename || file.name });
          setEditJob(null);
        } catch (error) {
          if (aliveRef.current) setEditError(t('editUploadFailed', { message: localizeError(error, t) }));
        } finally {
          if (aliveRef.current) setEditUploading(false);
        }
      }

      async function handleEditUpload(event) {
        const input = event.target;
        const file = input && input.files && input.files[0];
        if (input) input.value = '';
        await uploadEditFile(file);
      }

      function startEditDrag(event, source) {
        if (!event.dataTransfer) return;
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData('application/x-lu-edit-source', JSON.stringify(source));
        event.dataTransfer.setData('text/plain', source.filename || '');
      }

      function isEditDrag(event) {
        const dt = event.dataTransfer;
        if (!dt) return false;
        const types = Array.from(dt.types || []);
        return types.includes('application/x-lu-edit-source') || types.includes('Files');
      }

      function handleEditDragOver(event) {
        if (!isEditDrag(event)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        if (!editDragOver) setEditDragOver(true);
      }

      function handleEditDragLeave(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) setEditDragOver(false);
      }

      async function handleEditDrop(event) {
        event.preventDefault();
        setEditDragOver(false);
        if (editGenerating || editUploading) return;
        const dt = event.dataTransfer;
        if (!dt) return;
        const raw = dt.getData('application/x-lu-edit-source');
        if (raw) {
          try {
            const source = JSON.parse(raw);
            if (source && typeof source.id === 'string' && typeof source.url === 'string' && ['history', 'job', 'upload'].includes(source.kind)) {
              setEditSource({ kind: source.kind, id: source.id, url: source.url, filename: typeof source.filename === 'string' ? source.filename : 'image' });
              setEditJob(null);
              setEditError(null);
              setNotice(null);
              return;
            }
          } catch {}
        }
        const file = dt.files && dt.files[0];
        if (file) await uploadEditFile(file);
      }

      function useHistoryImageForEdit(record, image) {
        if (!record || !image) return;
        setEditSource({ kind: 'history', id: record.id, url: image.url || image.downloadUrl, filename: image.filename || 'history' });
        setEditJob(null);
        setEditError(null);
        setNotice(null);
        setHistoryViewer(null);
        setTimeout(() => {
          try { if (editSectionRef.current) editSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
        }, 60);
      }

      async function handleStartEdit() {
        if (editGenerating) return;
        if (!editSource) {
          setEditError(t('editNoImage'));
          return;
        }
        const instruction = editText.trim();
        if (!instruction) {
          setEditError(t('editNoInstruction'));
          return;
        }
        setEditError(null);
        setNotice(null);
        setEditGenerating(true);
        setEditJob(null);
        try {
          const payload = {
            instruction,
            strength: editStrength,
            ...(editSource.kind === 'history'
              ? { sourceHistoryId: editSource.id }
              : editSource.kind === 'job'
                ? { sourceJobId: editSource.id }
                : { sourceInputId: editSource.id }),
          };
          const submitted = await apiRequest('/edit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!aliveRef.current) return;
          setEditJob({ id: submitted.jobId, status: 'queued', phase: t('editInProgress'), images: [] });
          for (let i = 0; i < 260; i += 1) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            if (!aliveRef.current) return;
            let statusData;
            try {
              statusData = await apiRequest('/generate/status?id=' + encodeURIComponent(submitted.jobId));
            } catch (error) {
              if (!aliveRef.current) return;
              setEditError(localizeError(error, t));
              setEditGenerating(false);
              return;
            }
            const current = statusData.job;
            if (!aliveRef.current) return;
            setEditJob(current);
            if (current.status === 'done') {
              setEditGenerating(false);
              await loadHistory();
              if (aliveRef.current) setNotice({ kind: 'success', text: t('editDoneMessage') });
              return;
            }
            if (current.status === 'error') {
              setEditGenerating(false);
              setEditError((current.error && current.error.message) || t('error.generate-failed'));
              return;
            }
          }
          if (aliveRef.current) {
            setEditGenerating(false);
            setEditError(t('error.comfy-timeout'));
          }
        } catch (error) {
          if (!aliveRef.current) return;
          setEditGenerating(false);
          setEditError(localizeError(error, t));
        }
      }

      function switchView(nextView) {
        if (view === nextView) return;
        setView(nextView);
        setQuery('');
        setNotice(null);
      }

      const generating = generateBusy || (job !== null && (job.status === 'queued' || job.status === 'running'));

      useEffect(() => {
        if (job === null || (job.status !== 'queued' && job.status !== 'running')) return undefined;
        const timer = setTimeout(async () => {
          try {
            const data = await apiRequest('/generate/status?id=' + encodeURIComponent(job.id));
            if (!aliveRef.current) return;
            if (data && data.job && typeof data.job === 'object') {
              setJob(data.job);
              if (data.job.status === 'done') loadHistory();
            }
          } catch (error) {
            if (!aliveRef.current) return;
            const message = localizeError(error, t);
            setGenerateError(message);
            setJob((previous) => previous === null ? previous : {
              ...previous,
              status: 'error',
              phase: t('generateErrorTitle'),
              error: { code: 'generate-failed', message },
            });
          }
        }, 1200);
        return () => clearTimeout(timer);
      }, [job, t, loadHistory]);

      async function handleGenerate() {
        const text = requestText.trim();
        if (!text) {
          setGenerateError(t('generateEmptyInput'));
          return;
        }
        if (generating) return;
        setGenerateError(null);
        setGenerateBusy(true);
        try {
          const data = await apiRequest('/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, regional: regionalMode }),
          });
          if (!aliveRef.current) return;
          setJob({ id: data.jobId, status: 'queued', phase: t('generateQueued'), images: [], loras: [] });
        } catch (error) {
          if (!aliveRef.current) return;
          setGenerateError(localizeError(error, t));
        } finally {
          if (aliveRef.current) setGenerateBusy(false);
        }
      }

      async function handleDeleteHistory(record) {
        if (!record || deletingHistoryId !== null) return;
        setDeletingHistoryId(record.id);
        setHistoryError(null);
        try {
          await apiRequest('/history?id=' + encodeURIComponent(record.id), { method: 'DELETE' });
          if (!aliveRef.current) return;
          const removedIndex = history.findIndex((item) => item.id === record.id);
          const next = history.filter((item) => item.id !== record.id);
          setHistory(next);
          setHistorySelected((previous) => {
            if (!previous.has(record.id)) return previous;
            const nextSelected = new Set(previous);
            nextSelected.delete(record.id);
            return nextSelected;
          });
          if (historyViewer !== null && removedIndex !== -1) {
            if (next.length === 0) setHistoryViewer(null);
            else if (removedIndex < historyViewer) setHistoryViewer(historyViewer - 1);
            else if (removedIndex === historyViewer) setHistoryViewer(Math.min(historyViewer, next.length - 1));
          }
        } catch (error) {
          if (aliveRef.current) setHistoryError(localizeError(error, t));
        } finally {
          if (aliveRef.current) {
            setDeletingHistoryId(null);
            setHistoryDeleteId(null);
          }
        }
      }

      useEffect(() => {
        if (historyViewer === null && historyDeleteId === null && !batchDeleteOpen && loraDeleteItem === null) return undefined;
        const onKeyDown = (event) => {
          if (loraDeleteItem !== null) {
            if (event.key === 'Escape' && !deletingLora) setLoraDeleteItem(null);
            return;
          }
          if (batchDeleteOpen) {
            if (event.key === 'Escape' && !deletingBatch) setBatchDeleteOpen(false);
            return;
          }
          if (historyDeleteId !== null) {
            if (event.key === 'Escape' && deletingHistoryId === null) setHistoryDeleteId(null);
            return;
          }
          if (event.key === 'Escape') setHistoryViewer(null);
          else if (event.key === 'ArrowLeft') setHistoryViewer((index) => (index !== null && index < history.length - 1 ? index + 1 : index));
          else if (event.key === 'ArrowRight') setHistoryViewer((index) => (index !== null && index > 0 ? index - 1 : index));
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [historyViewer, history.length, historyDeleteId, deletingHistoryId, batchDeleteOpen, deletingBatch, loraDeleteItem, deletingLora]);

      const subtitle = view === 'tags'
        ? (tagSnapshot ? t('tagTotalCount', { total: tagSnapshot.total }) : t('tagHint'))
        : (snapshot ? t('subtitle', { count: snapshot.total }) : t('subtitleBase'));
      const scanning = view === 'tags' ? (tagLoading || tagRefreshing) : (loading || refreshing);
      const refreshDisabled = loading || refreshing || tagLoading || tagRefreshing || busyFile !== null;

      let content;
      if (view === 'tags') {
        if (tagLoading && tagSnapshot === null) {
          content = h('div', { role: 'status', 'aria-live': 'polite' },
            h('span', { className: 'lp-srOnly' }, t('loading')),
            h(SkeletonGrid),
          );
        } else if (tagLoadError && tagSnapshot === null) {
          content = h('div', { className: 'lp-state', 'data-kind': 'error', role: 'alert' },
            h('span', { className: 'lp-stateIcon' }, h(Icon, { name: 'warning', size: 25 })),
            h('span', { className: 'lp-stateTitle' }, t('tagLoadErrorTitle')),
            h('p', { className: 'lp-stateText' }, tagLoadError),
            h('p', { className: 'lp-stateText' }, t('tagLoadErrorHint')),
            h('button', { type: 'button', className: 'lp-btn lp-btnGhost', onClick: () => loadTags(false), disabled: tagLoading },
              h(tagLoading ? 'span' : Icon, tagLoading ? { className: 'lp-spinner' } : { name: 'refresh', size: 16 }),
              tagLoading ? t('refreshing') : t('retry'),
            ),
          );
        } else if (tagItems.length === 0) {
          content = h('div', { className: 'lp-state', 'data-kind': 'empty' },
            h('span', { className: 'lp-stateIcon' }, h(Icon, { name: 'sparkles', size: 25 })),
            h('span', { className: 'lp-stateTitle' }, t('tagEmptyTitle')),
            h('p', { className: 'lp-stateText' }, t('tagEmptyHint')),
          );
        } else if (visibleTags.length === 0) {
          content = h('div', { className: 'lp-state', 'data-kind': 'empty' },
            h('span', { className: 'lp-stateIcon' }, h(Icon, { name: 'search', size: 25 })),
            h('span', { className: 'lp-stateTitle' }, t('tagNoResultsTitle')),
            h('p', { className: 'lp-stateText' }, t('tagNoResultsHint')),
          );
        } else {
          content = h(React.Fragment, null,
            h('div', { className: 'lp-tagHint' }, t('tagHint')),
            h('div', { className: 'lp-tagGrid' },
              visibleTags.map((tag) => h(TagChip, {
                key: tag.id,
                tag,
                active: Object.prototype.hasOwnProperty.call(activeTagOwners, tag.id),
                onPick: toggleTag,
                t,
              })),
            ),
          );
        }
      } else if (loading && snapshot === null) {
        content = h('div', { role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'lp-srOnly' }, t('loading')),
          h(SkeletonGrid),
        );
      } else if (loadError && snapshot === null) {
        content = h('div', { className: 'lp-state', 'data-kind': 'error', role: 'alert' },
          h('span', { className: 'lp-stateIcon' }, h(Icon, { name: 'warning', size: 25 })),
          h('span', { className: 'lp-stateTitle' }, t('loadErrorTitle')),
          h('p', { className: 'lp-stateText' }, loadError),
          h('p', { className: 'lp-stateText' }, t('loadErrorHint')),
          h('button', { type: 'button', className: 'lp-btn lp-btnGhost', onClick: () => loadInventory(false), disabled: loading },
            h(loading ? 'span' : Icon, loading ? { className: 'lp-spinner' } : { name: 'refresh', size: 16 }),
            loading ? t('refreshing') : t('retry'),
          ),
        );
      } else if (items.length === 0) {
        content = h('div', { className: 'lp-state', 'data-kind': 'empty' },
          h('span', { className: 'lp-stateIcon' }, h(Icon, { name: 'sparkles', size: 25 })),
          h('span', { className: 'lp-stateTitle' }, t('emptyTitle')),
          h('p', { className: 'lp-stateText' }, t('emptyHint')),
        );
      } else if (visibleItems.length === 0) {
        content = h('div', { className: 'lp-state', 'data-kind': 'empty' },
          h('span', { className: 'lp-stateIcon' }, h(Icon, { name: 'search', size: 25 })),
          h('span', { className: 'lp-stateTitle' }, t('noResultsTitle')),
          h('p', { className: 'lp-stateText' }, t('noResultsHint')),
        );
      } else {
        content = h('div', { className: 'lp-grid' },
          visibleItems.map((item) => {
            const selected = item.slot !== null && item.slot !== undefined && active[item.slot] !== null && active[item.slot] !== undefined && active[item.slot].filename === item.filename;
            return h(LoraCard, {
              key: item.filename,
              item,
              selected,
              actionable: isActionable(item),
              saving: busyFile === item.filename,
              waiting: refreshing || busyFile !== null,
              t,
              onSelect: handleSelect,
              onDelete: (entry) => {
                if (busyFile !== null || refreshing || generating) return;
                setNotice(null);
                setLoraDeleteItem(entry);
              },
            });
          }),
        );
      }

      const activeWarnings = warnings;
      const activeNotice = notice;
      const activeFilter = view === 'tags' ? tagGroup : category;
      const hasActiveFilter = normalizedQuery !== '' || activeFilter !== 'all';
      const toolbarReady = view === 'tags' ? tagSnapshot !== null : snapshot !== null;
      const totalForView = view === 'tags' ? tagItems.length : items.length;
      const shownForView = view === 'tags' ? visibleTags.length : visibleItems.length;
      const generationImages = job && Array.isArray(job.images) ? job.images : [];
      const generationError = generateError || (job && job.status === 'error' && job.error ? (job.error.message || t('generateErrorTitle')) : null);
      const generationPhase = generating ? ((job && job.phase) || t('generateQueued')) : '';
      const viewerRecord = historyViewer !== null ? (history[historyViewer] || null) : null;
      const viewerImage = viewerRecord && Array.isArray(viewerRecord.images) && viewerRecord.images.length > 0 ? viewerRecord.images[0] : null;
      const historyDeleteRecord = historyDeleteId !== null ? (history.find((item) => item.id === historyDeleteId) || null) : null;
      const historyDeleteImage = historyDeleteRecord && Array.isArray(historyDeleteRecord.images) && historyDeleteRecord.images.length > 0 ? historyDeleteRecord.images[0] : null;
      const historyDeleting = deletingHistoryId !== null;
      const historySelectedRecords = history.filter((record) => historySelected.has(record.id));
      const batchDeleteRecords = batchDeleteOpen ? historySelectedRecords : [];
      const batchDeleteFirstImage = batchDeleteRecords.length > 0 && Array.isArray(batchDeleteRecords[0].images) ? batchDeleteRecords[0].images[0] : null;

      return h(React.Fragment, null,
        h('style', { 'data-dsh-lora-picker': 'style' }, CSS),
        h('div', { className: 'lp-root', 'data-dsh-lora-picker': 'root', 'data-lp-theme': theme, ref: rootRef },
          h('div', { className: 'lp-shell' },
            h('div', {
              className: 'lp-quickBar',
              'data-visible': showQuickPrompt ? 'true' : 'false',
              'aria-hidden': showQuickPrompt ? undefined : 'true',
            },
              h('span', { className: 'lp-quickIcon', 'aria-hidden': 'true' }, '⚡'),
              h('textarea', {
                className: 'lp-quickInput',
                rows: 1,
                value: requestText,
                placeholder: t('quickPromptPlaceholder'),
                'aria-label': t('generateLabel'),
                disabled: generating,
                spellCheck: false,
                onChange: (event) => { setRequestText(event.target.value); if (generateError) setGenerateError(null); },
                onKeyDown: (event) => {
                  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    handleGenerate();
                  }
                },
              }),
              h('button', {
                type: 'button',
                className: 'lp-btn lp-btnPrimary lp-quickBtn',
                onClick: handleGenerate,
                disabled: generating,
                'aria-busy': generating ? 'true' : 'false',
              },
              generating ? h('span', { className: 'lp-spinner' }) : null,
              generating ? t('quickGenerating') : t('quickGenerate'),
              ),
            ),
            h('header', { className: 'lp-header' },
              h('div', { className: 'lp-heading' },
                h('div', { className: 'lp-brandRow' },
                  h('span', { className: 'lp-brandMark' }, h(BrandMark, { size: 30 })),
                  h('h1', { className: 'lp-title' }, t('panelTitle')),
                ),
                h('p', { className: 'lp-subtitle' }, subtitle),
              ),
              h('div', { className: 'lp-actions' },
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnGhost lp-themeToggle',
                  onClick: () => setTheme((current) => (current === 'day' ? 'night' : 'day')),
                  title: theme === 'day' ? t('themeToNightHint') : t('themeToDayHint'),
                  'aria-label': theme === 'day' ? t('themeToNightHint') : t('themeToDayHint'),
                },
                h(Icon, { name: theme === 'day' ? 'sun' : 'moon', size: 16 }),
                theme === 'day' ? t('themeDayLabel') : t('themeNightLabel'),
                ),
                h('button', { type: 'button', className: 'lp-btn lp-btnGhost', onClick: onBack },
                  h(Icon, { name: 'arrowLeft', size: 16 }),
                  t('backToChat'),
                ),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnPrimary',
                  onClick: () => { loadInventory(true); loadTags(true); loadHistory(); loadMobileInfo(); },
                  disabled: refreshDisabled,
                  'aria-busy': scanning ? 'true' : 'false',
                },
                scanning ? h('span', { className: 'lp-spinner' }) : h(Icon, { name: 'refresh', size: 16 }),
                ((view === 'tags' ? tagRefreshing : refreshing)) ? t('refreshing') : t('refresh'),
                ),
              ),
            ),
            snapshot !== null
              ? h('section', { className: 'lp-activeSection', 'aria-label': t('activeHeading') },
                h('div', { className: 'lp-activeHead' }, t('activeHeading')),
                h('div', { className: 'lp-activeGrid' },
                  SLOT_KEYS.map((slot) => {
                    const selection = active[slot] || null;
                    const selectedItem = selection ? items.find((item) => item.filename === selection.filename) : null;
                    const title = selection ? ((selectedItem && selectedItem.title) || selection.filename) : t('notSelected');
                    return h('div', {
                      key: slot,
                      className: 'lp-activeTile',
                      'data-slot': slot,
                      'data-filled': selection ? 'true' : 'false',
                    },
                    h('div', { className: 'lp-activeTop', title: selection ? title : t('setAs', { slot: t('slot.' + slot) }) },
                      h('span', { className: 'lp-activeIcon' }, h(SlotIcon, { slot, size: 19 })),
                      h('span', { className: 'lp-activeText' },
                        h('span', { className: 'lp-activeLabel' }, t('slot.' + slot)),
                        h('span', { className: 'lp-activeTitle', title }, title),
                      ),
                      selection
                        ? h('span', { className: 'lp-activeWeight', title: t('weightLabel') }, formatWeight(selection.weight))
                        : null,
                    ),
                    selection
                      ? h('div', { className: 'lp-weightControl' },
                        h('input', {
                          type: 'range',
                          className: 'lp-weightSlider',
                          min: 0,
                          max: 1.5,
                          step: 0.05,
                          value: Number.isFinite(selection.weight) ? selection.weight : 1,
                          onChange: (event) => updateWeightLocal(slot, event.target.value),
                          'aria-label': t('weightSliderLabel', { slot: t('slot.' + slot), title }),
                          title: t('weightSliderLabel', { slot: t('slot.' + slot), title }),
                        }),
                      )
                      : null,
                    );
                  }),
                ),
              )
              : null,
            h('section', { className: 'lp-generateCard', 'aria-label': t('generateLabel') },
              h('div', { className: 'lp-generateHead' },
                h('span', { className: 'lp-generateTitle' }, '⚡ ' + t('generateButton')),
              ),
              h('textarea', {
                id: 'lora-picker-request',
                ref: generateInputRef,
                className: 'lp-generateInput',
                rows: 2,
                value: requestText,
                onChange: (event) => { setRequestText(event.target.value); if (generateError) setGenerateError(null); },
                onKeyDown: (event) => {
                  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    handleGenerate();
                  }
                },
                placeholder: t('generatePlaceholder'),
                'aria-label': t('generateLabel'),
                disabled: generating,
                spellCheck: false,
              }),
              h('div', { className: 'lp-generateActions' },
                h('div', { className: 'lp-generateMetaRow' },
                  h('label', { className: 'lp-regionalToggle', title: t('regionalModeHint') },
                    h('input', {
                      type: 'checkbox',
                      checked: regionalMode,
                      onChange: (event) => setRegionalMode(event.target.checked),
                      disabled: generating,
                    }),
                    h('span', null, t('regionalModeLabel')),
                  ),
                  h('span', { className: 'lp-generatePhase', 'aria-live': 'polite' },
                    generating ? h('span', { className: 'lp-spinner' }) : null,
                    generating ? generationPhase : (job && job.status === 'done' ? t('generateDoneTitle') : ''),
                  ),
                ),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnPrimary lp-generateBtn',
                  onClick: handleGenerate,
                  disabled: generating,
                  'aria-busy': generating ? 'true' : 'false',
                },
                generating ? h('span', { className: 'lp-spinner' }) : h('span', { 'aria-hidden': 'true' }, '⚡'),
                generating ? t('generatingButton') : t('generateButton'),
                ),
              ),
              generationError
                ? h('div', { className: 'lp-genError', role: 'alert' },
                  h(Icon, { name: 'warning', size: 16 }),
                  h('span', null, generationError),
                )
                : null,
              job && job.status === 'done' && generationImages.length > 0
                ? h('div', { className: 'lp-genResult' },
                  h('div', { className: 'lp-genImageWrap' },
                    h('img', {
                      className: 'lp-genImage lp-dragSource',
                      src: generationImages[0].url,
                      alt: t('generateDoneTitle'),
                      loading: 'lazy',
                      draggable: true,
                      title: t('dragToEditHint'),
                      onDragStart: (event) => startEditDrag(event, {
                        kind: 'job',
                        id: job.id,
                        url: generationImages[0].url,
                        filename: generationImages[0].filename || 'generated.png',
                      }),
                    }),
                  ),
                  h('div', { className: 'lp-genResultBody' },
                    h('span', { className: 'lp-genDone' }, h(Icon, { name: 'check', size: 16 }), t('generateDoneTitle')),
                    h('span', { className: 'lp-genMeta' },
                      (job.loras || []).map((lora) => `${lora.title || lora.filename} ${formatWeight(lora.weight)}`)
                        .concat([job.optimization ? t('optimizedTag') : null, job.heteroGuard ? t('heteroGuardTag') : null, job.regional ? t('regionalTag') : null, `seed ${job.seed}`, `${job.steps} steps`, `CFG ${formatWeight(job.cfg)}`, job.sampler])
                        .filter(Boolean).join(' · '),
                    ),
                    h('div', { className: 'lp-genLinks' },
                      h('a', {
                        className: 'lp-btn lp-btnPrimary lp-genSave',
                        href: generationImages[0].downloadUrl || (generationImages[0].url + '&download=1'),
                        download: generationImages[0].downloadName || '',
                      }, '⬇ ' + t('saveImage')),
                      h('a', { className: 'lp-genLink', href: generationImages[0].url, target: '_blank', rel: 'noreferrer' }, t('generateViewFull')),
                    ),
                    job.optimizedText ? h('details', { className: 'lp-genDetails' },
                      h('summary', null, t('optimizedPrompt')),
                      h('pre', null, job.optimizedText),
                    ) : null,
                    job.prompt ? h('details', { className: 'lp-genDetails' },
                      h('summary', null, t('generateDetails')),
                      h('pre', null, job.prompt),
                    ) : null,
                  ),
                )
                : null,
            ),
            h('section', {
              className: 'lp-generateCard lp-editCard',
              'aria-label': t('editSectionTitle'),
              ref: editSectionRef,
              'data-dragover': editDragOver ? 'true' : 'false',
              onDragOver: handleEditDragOver,
              onDragEnter: handleEditDragOver,
              onDragLeave: handleEditDragLeave,
              onDrop: handleEditDrop,
            },
              h('div', { className: 'lp-generateHead' },
                h('span', { className: 'lp-generateTitle' }, t('editSectionTitle')),
              ),
              editDragOver ? h('div', { className: 'lp-editDropHint' }, '🖼 ' + t('editDropHint')) : null,
              h('div', { className: 'lp-editSourceRow' },
                editSource
                  ? h(React.Fragment, null,
                    h('img', { className: 'lp-editSourceThumb', src: editSource.url, alt: t('editPreviewAlt'), draggable: false }),
                    h('div', { className: 'lp-editSourceInfo' },
                      h('span', { className: 'lp-editSourceBadge' }, editSource.kind === 'history' ? t('editSourceHistory') : (editSource.kind === 'job' ? t('editSourceGenerated') : t('editSourceUpload'))),
                      h('span', { className: 'lp-editSourceName', title: editSource.filename || '' }, editSource.filename || ''),
                      h('div', { className: 'lp-editResultActions' },
                        h('button', {
                          type: 'button',
                          className: 'lp-btn lp-btnGhost lp-folderBtn',
                          onClick: () => { if (editFileInputRef.current) editFileInputRef.current.click(); },
                          disabled: editUploading || editGenerating,
                        }, editUploading ? t('editUploading') : t('editUpload')),
                        h('button', {
                          type: 'button',
                          className: 'lp-btn lp-btnGhost lp-folderBtn',
                          onClick: () => { setEditSource(null); setEditJob(null); setEditError(null); },
                          disabled: editUploading || editGenerating,
                        }, t('editClearSource')),
                      ),
                    ),
                  )
                  : h(React.Fragment, null,
                    h('span', { className: 'lp-editSourceEmpty' }, t('editNoSource')),
                    h('button', {
                      type: 'button',
                      className: 'lp-btn lp-btnGhost lp-folderBtn',
                      onClick: () => { if (editFileInputRef.current) editFileInputRef.current.click(); },
                      disabled: editUploading || editGenerating,
                    }, editUploading ? t('editUploading') : t('editUpload')),
                  ),
                h('input', {
                  ref: editFileInputRef,
                  type: 'file',
                  accept: 'image/png,image/jpeg,image/webp',
                  style: { display: 'none' },
                  onChange: handleEditUpload,
                  'aria-label': t('editUpload'),
                }),
              ),
              h('textarea', {
                className: 'lp-generateInput lp-editInput',
                rows: 2,
                value: editText,
                onChange: (event) => { setEditText(event.target.value); if (editError) setEditError(null); },
                placeholder: t('editInstructionPlaceholder'),
                'aria-label': t('editInstructionLabel'),
                disabled: editGenerating,
                spellCheck: false,
              }),
              h('div', { className: 'lp-editControls' },
                h('div', { className: 'lp-editStrength' },
                  h('span', { className: 'lp-editStrengthLabel' }, t('editStrengthLabel')),
                  h('input', {
                    type: 'range',
                    min: 0.2,
                    max: 0.85,
                    step: 0.05,
                    value: editStrength,
                    onChange: (event) => setEditStrength(Number(event.target.value)),
                    'aria-label': t('editStrengthLabel'),
                    title: t('editStrengthHint'),
                    disabled: editGenerating,
                  }),
                  h('span', { className: 'lp-editStrengthVal' }, formatWeight(editStrength)),
                ),
              ),
              h('div', { className: 'lp-generateActions' },
                h('span', { className: 'lp-generatePhase', 'aria-live': 'polite' },
                  editGenerating ? h('span', { className: 'lp-spinner' }) : null,
                  editGenerating ? ((editJob && editJob.phase) || t('editInProgress')) : (editJob && editJob.status === 'done' ? t('editResultTitle') : ''),
                ),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnPrimary lp-generateBtn',
                  onClick: handleStartEdit,
                  disabled: editGenerating || editUploading || !editSource || editText.trim() === '',
                  'aria-busy': editGenerating ? 'true' : 'false',
                },
                editGenerating ? h('span', { className: 'lp-spinner' }) : h('span', { 'aria-hidden': 'true' }, '✨'),
                editGenerating ? t('editInProgress') : t('editStart'),
                ),
              ),
              editError
                ? h('div', { className: 'lp-genError', role: 'alert' },
                  h(Icon, { name: 'warning', size: 16 }),
                  h('span', null, editError),
                )
                : null,
              editJob && editJob.status === 'done' && Array.isArray(editJob.images) && editJob.images.length > 0
                ? h('div', { className: 'lp-genResult' },
                  h('div', { className: 'lp-genImageWrap' },
                    h('img', {
                      className: 'lp-genImage lp-dragSource',
                      src: editJob.images[0].url,
                      alt: t('editResultAlt'),
                      loading: 'lazy',
                      draggable: true,
                      title: t('dragToEditHint'),
                      onDragStart: (event) => startEditDrag(event, {
                        kind: 'job',
                        id: editJob.id,
                        url: editJob.images[0].url,
                        filename: editJob.images[0].filename || 'edited.png',
                      }),
                    }),
                  ),
                  h('div', { className: 'lp-genResultBody' },
                    h('span', { className: 'lp-genDone' }, h(Icon, { name: 'check', size: 16 }), t('editResultTitle')),
                    h('span', { className: 'lp-genMeta' },
                      [
                        editJob.localInpaint ? ('🎯 ' + ((editJob.autoMask && editJob.autoMask.label) || '自动局部重绘')) : '整图重绘',
                        editJob.optimization ? t('optimizedTag') : null,
                        editJob.editInstruction,
                        editJob.strength !== null && editJob.strength !== undefined ? `${t('editStrengthLabel')} ${formatWeight(editJob.strength)}` : null,
                        ...(editJob.loras || []).map((lora) => `${lora.title || lora.filename} ${formatWeight(lora.weight)}`),
                        `seed ${editJob.seed}`,
                        `${editJob.steps} steps`,
                      ].filter(Boolean).join(' · '),
                    ),
                    h('div', { className: 'lp-genLinks lp-editResultActions' },
                      h('a', {
                        className: 'lp-btn lp-btnPrimary lp-genSave',
                        href: editJob.images[0].downloadUrl || (editJob.images[0].url + '&download=1'),
                        download: editJob.images[0].downloadName || '',
                      }, '⬇ ' + t('saveImage')),
                      h('button', {
                        type: 'button',
                        className: 'lp-btn lp-btnGhost',
                        onClick: () => useHistoryImageForEdit({ id: editJob.id, images: editJob.images }, editJob.images[0]),
                      }, t('editContinue')),
                      h('a', { className: 'lp-genLink', href: editJob.images[0].url, target: '_blank', rel: 'noreferrer' }, t('generateViewFull')),
                    ),
                    editJob.prompt ? h('details', { className: 'lp-genDetails' },
                      h('summary', null, t('generateDetails')),
                      h('pre', null, editJob.prompt),
                    ) : null,
                  ),
                )
                : null,
            ),
            h('section', { className: 'lp-historySection', 'aria-label': t('historyTitle') },
              h('div', { className: 'lp-historyHead' },
                h('div', { className: 'lp-historyHeading' },
                  h('span', { className: 'lp-historyTitle' }, '🖼 ' + t('historyTitle')),
                  h('span', { className: 'lp-historyCount' }, t('historyCount', { count: history.length })),
                ),
                h('div', { className: 'lp-historyTools' },
                  h('button', {
                    type: 'button',
                    className: 'lp-btn lp-btnGhost lp-folderBtn',
                    onClick: () => openFolder('output'),
                    title: t('openOutputFolderHint'),
                  }, '📁 ' + t('openOutputFolder')),
                  h('button', {
                    type: 'button',
                    className: 'lp-btn lp-btnGhost lp-folderBtn',
                    onClick: () => openFolder('history'),
                    title: t('openHistoryFolderHint'),
                  }, '🕘 ' + t('openHistoryFolder')),
                  h('button', {
                    type: 'button',
                    className: 'lp-btn lp-btnGhost lp-historyToggle',
                    onClick: () => {
                      const next = !historyOpen;
                      setHistoryOpen(next);
                      if (next && history.length === 0) loadHistory();
                    },
                  }, historyOpen ? t('historyCollapse') : t('historyExpand')),
                ),
              ),
              historySelected.size > 0
                ? h('div', { className: 'lp-historyBulk' },
                  h('span', { className: 'lp-historyBulkCount' }, t('historySelectedCount', { count: historySelected.size })),
                  h('div', { className: 'lp-historyBulkActions' },
                    h('button', {
                      type: 'button',
                      className: 'lp-btn lp-btnPrimary lp-bulkBtn',
                      onClick: handleDownloadSelected,
                      disabled: batchDownloading || deletingBatch || deletingHistoryId !== null,
                    }, batchDownloading ? h('span', { className: 'lp-spinner' }) : h('span', { 'aria-hidden': 'true' }, '⬇'), batchDownloading ? t('historyDownloading') : t('historyDownloadSelected')),
                    h('button', {
                      type: 'button',
                      className: 'lp-btn lp-btnGhost lp-bulkBtn lp-bulkDanger',
                      onClick: () => setBatchDeleteOpen(true),
                      disabled: batchDownloading || deletingBatch || deletingHistoryId !== null,
                    }, '🗑 ' + t('historyDeleteSelected')),
                    h('button', {
                      type: 'button',
                      className: 'lp-btn lp-btnGhost lp-bulkBtn',
                      onClick: () => { setHistorySelected(new Set()); setBatchDeleteOpen(false); },
                      disabled: batchDownloading || deletingBatch,
                    }, t('historyClearSelection')),
                  ),
                )
                : null,
              historyError
                ? h('div', { className: 'lp-genError', role: 'alert' },
                  h(Icon, { name: 'warning', size: 16 }),
                  h('span', null, t('historyLoadError', { message: historyError })),
                )
                : null,
              historyOpen
                ? (historyLoading && history.length === 0
                  ? h('div', { className: 'lp-historyEmpty' }, t('historyLoading'))
                  : history.length === 0
                    ? h('div', { className: 'lp-historyEmpty' }, t('historyEmpty'))
                    : h(React.Fragment, null,
                      h('div', { className: 'lp-historyHint' }, t('historyDragHint')),
                      h('div', {
                        className: 'lp-historyGrid',
                        ref: historyGridRef,
                        onPointerDown: handleHistoryPointerDown,
                      },
                      history.map((record, index) => {
                        const image = record.images && record.images[0];
                        if (!image) return null;
                        const time = formatDateTime(record.finishedAt || record.createdAt);
                        const selected = historySelected.has(record.id);
                        return h('div', {
                          key: record.id || index,
                          className: 'lp-historyItem',
                          'data-id': record.id,
                          'data-selected': selected ? 'true' : 'false',
                        },
                          h('button', {
                            type: 'button',
                            className: 'lp-historyThumb',
                            title: time,
                            onClick: (event) => {
                              if (suppressHistoryClickRef.current) {
                                suppressHistoryClickRef.current = false;
                                event.preventDefault();
                                return;
                              }
                              if (event.shiftKey || event.ctrlKey || event.metaKey) {
                                event.preventDefault();
                                toggleHistorySelection(record.id);
                                return;
                              }
                              setHistoryViewer(index);
                            },
                          },
                          h('img', {
                            src: image.url,
                            alt: time || t('historyViewerTitle'),
                            loading: 'lazy',
                            draggable: false,
                          }),
                          ),
                          h('button', {
                            type: 'button',
                            className: 'lp-historyDelete',
                            title: t('deleteImage'),
                            'aria-label': t('deleteImage'),
                            onClick: (event) => { event.stopPropagation(); setHistoryDeleteId(record.id); },
                          }, '🗑'),
                          h('a', {
                            className: 'lp-historySave',
                            href: image.downloadUrl || (image.url + '&download=1'),
                            download: image.downloadName || '',
                            title: t('saveImage'),
                            'aria-label': t('saveImage'),
                            onClick: (event) => event.stopPropagation(),
                          }, '⬇'),
                          selected ? h('span', { className: 'lp-historyCheck', 'aria-hidden': 'true' }, '✓') : null,
                        );
                      }),
                      ),
                    ))
                : null,
            ),
            h('div', { className: 'lp-tabs', role: 'tablist', 'aria-label': t('tabsLabel') },
              h('button', {
                type: 'button',
                role: 'tab',
                className: 'lp-tab',
                'data-active': view === 'lora' ? 'true' : 'false',
                'aria-selected': view === 'lora' ? 'true' : 'false',
                onClick: () => switchView('lora'),
              },
              h('span', null, '🎨 ' + t('tabLora')),
              h('span', { className: 'lp-tabCount' }, String(items.length)),
              ),
              h('button', {
                type: 'button',
                role: 'tab',
                className: 'lp-tab',
                'data-active': view === 'tags' ? 'true' : 'false',
                'aria-selected': view === 'tags' ? 'true' : 'false',
                onClick: () => switchView('tags'),
              },
              h('span', null, '🏷 ' + t('tabTags')),
              h('span', { className: 'lp-tabCount' }, String(tagItems.length)),
              ),
            ),
            activeWarnings.length > 0
              ? h('div', { className: 'lp-warningList', role: 'status' },
                activeWarnings.map((code) => {
                  const key = 'warning.' + code;
                  const text = t(key);
                  return h('div', { key: code, className: 'lp-warning' },
                    h('span', { className: 'lp-warningIcon' }, h(Icon, { name: 'warning', size: 16 })),
                    h('span', null, text === key ? code : text),
                  );
                }),
              )
              : null,
            activeNotice !== null
              ? h('div', {
                className: 'lp-notice',
                'data-kind': activeNotice.kind,
                role: activeNotice.kind === 'error' ? 'alert' : 'status',
                'aria-live': 'polite',
              },
              h('span', { className: 'lp-noticeIcon' }, h(Icon, { name: activeNotice.kind === 'error' ? 'warning' : 'check', size: 17 })),
              h('span', null, activeNotice.text),
              )
              : null,
            toolbarReady
              ? h('div', { className: 'lp-toolbar' },
                h('div', { className: 'lp-search', role: 'search' },
                  h('label', { className: 'lp-srOnly', htmlFor: SEARCH_ID }, view === 'tags' ? t('tagSearchLabel') : t('searchLabel')),
                  h('span', { className: 'lp-searchIcon' }, h(Icon, { name: 'search', size: 17 })),
                  h('input', {
                    id: SEARCH_ID,
                    type: 'text',
                    className: 'lp-searchInput',
                    value: query,
                    onChange: (event) => setQuery(event.target.value),
                    onKeyDown: (event) => {
                      if (event.key === 'Escape' && query !== '') setQuery('');
                    },
                    placeholder: view === 'tags' ? t('tagSearchPlaceholder') : t('searchPlaceholder'),
                    autoComplete: 'off',
                    spellCheck: false,
                  }),
                  query !== ''
                    ? h('button', {
                      type: 'button',
                      className: 'lp-clear',
                      onClick: () => setQuery(''),
                      'aria-label': t('clearSearch'),
                      title: t('clearSearch'),
                    }, h(Icon, { name: 'x', size: 15 }))
                    : null,
                ),
                h('span', { className: 'lp-count', 'aria-live': 'polite' },
                  hasActiveFilter
                    ? t('resultCount', { shown: shownForView, total: totalForView })
                    : (view === 'tags' ? t('tagTotalCount', { total: totalForView }) : t('totalCount', { total: totalForView })),
                ),
              )
              : null,
            view === 'lora' && snapshot !== null && items.length > 0
              ? h('div', { className: 'lp-filters', role: 'group', 'aria-label': t('categoryFilter') },
                categoryKeys.map((key) => h('button', {
                  key,
                  type: 'button',
                  className: 'lp-chip',
                  'data-active': category === key ? 'true' : 'false',
                  'aria-pressed': category === key ? 'true' : 'false',
                  onClick: () => setCategory(key),
                },
                h('span', null, t('category.' + key)),
                h('span', { className: 'lp-chipCount' }, String(categoryCounts[key])),
                )),
              )
              : null,
            view === 'tags' && tagSnapshot !== null && tagItems.length > 0
              ? h('div', { className: 'lp-filters', role: 'group', 'aria-label': t('tagFilter') },
                tagGroupKeys.map((key) => {
                  const active = normalizedQuery === '' ? tagGroup === key : key === 'all';
                  return h('button', {
                    key,
                    type: 'button',
                    className: 'lp-chip',
                    'data-active': active ? 'true' : 'false',
                    'aria-pressed': active ? 'true' : 'false',
                    onClick: () => { setTagGroup(key); if (normalizedQuery !== '') setQuery(''); },
                  },
                  h('span', null, key === 'all' ? t('category.all') : key),
                  h('span', { className: 'lp-chipCount' }, String(tagGroupCounts[key])),
                  );
                }),
              )
              : null,
            content,
            h('section', { className: 'lp-mobileCard', 'aria-label': t('mobileTitle') },
              h('div', { className: 'lp-generateHead' },
                h('span', { className: 'lp-generateTitle' }, t('mobileTitle')),
              ),
              mobileInfo === null
                ? h('span', { className: 'lp-muted' }, t('mobileStarting'))
                : mobileInfo.running
                  ? h(React.Fragment, null,
                    h('div', { className: 'lp-mobileUrls' },
                      h('span', { className: 'lp-mobileLabel' }, t('mobileAddress')),
                      (Array.isArray(mobileInfo.urls) ? mobileInfo.urls : []).map((url) => h('a', {
                        key: url,
                        className: 'lp-mobileUrl',
                        href: url,
                        target: '_blank',
                        rel: 'noreferrer',
                      }, url)),
                    ),
                    h('div', { className: 'lp-mobileTokenRow' },
                      h('span', { className: 'lp-mobileLabel' }, t('mobileToken')),
                      h('code', { className: 'lp-mobileCode' }, mobileInfo.token || ''),
                    ),
                    h('details', { className: 'lp-mobileHelp' },
                      h('summary', null, t('mobileHelp')),
                      h('span', { className: 'lp-mobileWarn' }, t('mobileFirewallHint')),
                      h('span', { className: 'lp-mobileWarn' }, t('mobileTokenWarn')),
                    ),
                  )
                  : h('div', { className: 'lp-genError', role: 'alert' },
                    h(Icon, { name: 'warning', size: 16 }),
                    h('span', null, t('mobileNotRunning', { error: mobileInfo.error || 'port busy' })),
                  ),
            ),
          ),
          viewerRecord
            ? h('div', {
              className: 'lp-viewerBackdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': t('historyViewerTitle'),
              onClick: (event) => { if (event.target === event.currentTarget) setHistoryViewer(null); },
            },
            h('div', { className: 'lp-viewer' },
              h('div', { className: 'lp-viewerMedia' },
                viewerImage
                  ? h('img', { className: 'lp-viewerImg', src: viewerImage.url, alt: t('historyViewerTitle'), draggable: false })
                  : null,
                h('button', {
                  type: 'button',
                  className: 'lp-viewerNav lp-viewerOlder',
                  disabled: historyViewer >= history.length - 1,
                  title: t('historyOlder'),
                  'aria-label': t('historyOlder'),
                  onClick: () => setHistoryViewer((index) => (index !== null && index < history.length - 1 ? index + 1 : index)),
                }, '‹'),
                h('button', {
                  type: 'button',
                  className: 'lp-viewerNav lp-viewerNewer',
                  disabled: historyViewer <= 0,
                  title: t('historyNewer'),
                  'aria-label': t('historyNewer'),
                  onClick: () => setHistoryViewer((index) => (index !== null && index > 0 ? index - 1 : index)),
                }, '›'),
              ),
              h('div', { className: 'lp-viewerSide' },
                h('div', { className: 'lp-viewerTop' },
                  h('span', { className: 'lp-viewerTitle' }, t('historyViewerTitle')),
                  h('button', {
                    type: 'button',
                    className: 'lp-viewerClose',
                    onClick: () => setHistoryViewer(null),
                    'aria-label': t('close'),
                    title: t('close'),
                  }, '✕'),
                ),
                h('div', { className: 'lp-viewerTime' }, formatDateTime(viewerRecord.finishedAt || viewerRecord.createdAt)),
                h('div', { className: 'lp-genMeta' },
                  (viewerRecord.loras || []).map((lora) => `${lora.title || lora.filename} ${formatWeight(lora.weight)}`)
                    .concat([
                      viewerRecord.mode === 'edit' ? t('editBadge') : null,
                      viewerRecord.optimizedText ? t('optimizedTag') : null,
                      viewerRecord.heteroGuard ? t('heteroGuardTag') : null,
          viewerRecord.regional ? t('regionalTag') : null,
                      viewerRecord.seed !== null && viewerRecord.seed !== undefined ? `seed ${viewerRecord.seed}` : null,
                      viewerRecord.steps !== null && viewerRecord.steps !== undefined ? `${viewerRecord.steps} steps` : null,
                      viewerRecord.cfg !== null && viewerRecord.cfg !== undefined ? `CFG ${formatWeight(viewerRecord.cfg)}` : null,
                      viewerRecord.sampler || null,
                    ])
                    .filter(Boolean).join(' · '),
                ),
                viewerImage
                  ? h('div', { className: 'lp-viewerActions' },
                    h('a', {
                      className: 'lp-btn lp-btnPrimary lp-genSave',
                      href: viewerImage.downloadUrl || (viewerImage.url + '&download=1'),
                      download: viewerImage.downloadName || '',
                    }, '⬇ ' + t('saveImage')),
                    h('a', { className: 'lp-genLink', href: viewerImage.url, target: '_blank', rel: 'noreferrer' }, t('generateViewFull')),
                    h('button', {
                      type: 'button',
                      className: 'lp-genEdit',
                      onClick: () => useHistoryImageForEdit(viewerRecord, viewerImage),
                      title: t('editThisImage'),
                    }, '✏️ ' + t('editThisImage')),
                    h('button', {
                      type: 'button',
                      className: 'lp-genDelete',
                      onClick: () => setHistoryDeleteId(viewerRecord.id),
                      title: t('deleteRecord'),
                    }, '🗑 ' + t('deleteRecord')),
                  )
                  : null,
                viewerRecord.optimizedText ? h('details', { className: 'lp-genDetails' },
                  h('summary', null, t('optimizedPrompt')),
                  h('pre', null, viewerRecord.optimizedText),
                ) : null,
                viewerRecord.prompt ? h('pre', { className: 'lp-viewerPrompt' }, viewerRecord.prompt) : null,
              ),
            ),
            )
            : null,
          historyDeleteRecord
            ? h('div', {
              className: 'lp-confirmBackdrop',
              role: 'alertdialog',
              'aria-modal': 'true',
              'aria-label': t('deleteConfirmTitle'),
              onClick: (event) => { if (event.target === event.currentTarget && !historyDeleting) setHistoryDeleteId(null); },
            },
            h('div', { className: 'lp-confirm' },
              h('div', { className: 'lp-confirmTitle' }, '🗑 ' + t('deleteConfirmTitle')),
              h('p', { className: 'lp-confirmText' }, t('deleteConfirmText')),
              h('div', { className: 'lp-confirmPreview' },
                historyDeleteImage ? h('img', { src: historyDeleteImage.url, alt: '', draggable: false }) : null,
                h('div', { className: 'lp-confirmPreviewText' },
                  h('span', { className: 'lp-confirmPreviewTitle' }, formatDateTime(historyDeleteRecord.finishedAt || historyDeleteRecord.createdAt)),
                  h('span', null, (historyDeleteRecord.loras || []).map((lora) => lora.title || lora.filename)
                    .filter(Boolean).join(' · ')),
                ),
              ),
              h('div', { className: 'lp-confirmActions' },
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnGhost',
                  disabled: historyDeleting,
                  onClick: () => setHistoryDeleteId(null),
                }, t('deleteCancel')),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnDanger',
                  disabled: historyDeleting,
                  onClick: () => handleDeleteHistory(historyDeleteRecord),
                },
                historyDeleting ? h('span', { className: 'lp-spinner' }) : h('span', { 'aria-hidden': 'true' }, '🗑'),
                historyDeleting ? t('deletingHistory') : t('deleteConfirm'),
                ),
              ),
            ),
            )
            : null,
          historyMarquee
            ? h('div', {
              className: 'lp-historyMarquee',
              style: { left: historyMarquee.left, top: historyMarquee.top, width: historyMarquee.width, height: historyMarquee.height },
            })
            : null,
          historyEditDrag
            ? h('div', {
              className: 'lp-editDragGhost',
              style: { left: historyEditDrag.x, top: historyEditDrag.y },
              'aria-hidden': 'true',
            }, h('img', { src: historyEditDrag.url, alt: '' }))
            : null,
          batchDeleteRecords.length > 0
            ? h('div', {
              className: 'lp-confirmBackdrop',
              role: 'alertdialog',
              'aria-modal': 'true',
              'aria-label': t('deleteBatchTitle', { count: batchDeleteRecords.length }),
              onClick: (event) => { if (event.target === event.currentTarget && !deletingBatch) setBatchDeleteOpen(false); },
            },
            h('div', { className: 'lp-confirm' },
              h('div', { className: 'lp-confirmTitle' }, '🗑 ' + t('deleteBatchTitle', { count: batchDeleteRecords.length })),
              h('p', { className: 'lp-confirmText' }, t('deleteBatchText', { count: batchDeleteRecords.length })),
              h('div', { className: 'lp-confirmPreview' },
                batchDeleteFirstImage ? h('img', { src: batchDeleteFirstImage.url, alt: '', draggable: false }) : null,
                h('div', { className: 'lp-confirmPreviewText' },
                  h('span', { className: 'lp-confirmPreviewTitle' }, t('historySelectedCount', { count: batchDeleteRecords.length })),
                  h('span', null, formatDateTime(batchDeleteRecords[0].finishedAt || batchDeleteRecords[0].createdAt) + (batchDeleteRecords.length > 1 ? ' …' : '')),
                ),
              ),
              h('div', { className: 'lp-confirmActions' },
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnGhost',
                  disabled: deletingBatch,
                  onClick: () => setBatchDeleteOpen(false),
                }, t('deleteCancel')),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnDanger',
                  disabled: deletingBatch,
                  onClick: () => handleDeleteHistoryBatch(),
                },
                deletingBatch ? h('span', { className: 'lp-spinner' }) : h('span', { 'aria-hidden': 'true' }, '🗑'),
                deletingBatch ? t('deletingHistory') : t('deleteConfirm'),
                ),
              ),
            ),
            )
            : null,
          loraDeleteItem
            ? h('div', {
              className: 'lp-confirmBackdrop',
              role: 'alertdialog',
              'aria-modal': 'true',
              'aria-label': t('deleteLoraTitle'),
              onClick: (event) => { if (event.target === event.currentTarget && !deletingLora) setLoraDeleteItem(null); },
            },
            h('div', { className: 'lp-confirm' },
              h('div', { className: 'lp-confirmTitle' }, '🗑 ' + t('deleteLoraTitle')),
              h('p', { className: 'lp-confirmText' }, t('deleteLoraText', { filename: loraDeleteItem.filename })),
              h('div', { className: 'lp-confirmPreview' },
                loraDeleteItem.coverUrl ? h('img', { src: loraDeleteItem.coverUrl, alt: '', draggable: false }) : null,
                h('div', { className: 'lp-confirmPreviewText' },
                  h('span', { className: 'lp-confirmPreviewTitle' }, displayTitle(loraDeleteItem)),
                  h('span', null, loraDeleteItem.filename),
                ),
              ),
              h('div', { className: 'lp-confirmActions' },
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnGhost',
                  disabled: deletingLora,
                  onClick: () => setLoraDeleteItem(null),
                }, t('deleteCancel')),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnDanger',
                  disabled: deletingLora,
                  onClick: () => handleDeleteLora(loraDeleteItem),
                },
                deletingLora ? h('span', { className: 'lp-spinner' }) : h('span', { 'aria-hidden': 'true' }, '🗑'),
                deletingLora ? t('deletingLora') : t('deleteLoraConfirm'),
                ),
              ),
            ),
            )
            : null,
        ),
      );
    }

    function SidebarEntry({ size = 20 }) {
      return h('span', {
        style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: size, height: size },
        'aria-hidden': 'true',
      }, h(BrandMark, { size }));
    }

    return {
      inject: ['slots', 'layout', 'locale'],
      apply(ctx) {
        const translate = ctx.locale.bind(NS);
        ctx.effect(
          () => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }),
          'lora-picker: locale dictionaries',
        );
        const disposeEntry = ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: () => translate('navLabel'),
          locale: NS,
        }, SidebarEntry));
        const disposePage = ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, () => h(LoraPanel, { onBack: () => ctx.layout.selectPanel(null), t: translate })));
        ctx.effect(() => () => {
          disposePage();
          disposeEntry();
          try {
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) {
              ctx.layout.selectPanel(null);
            }
          } catch {
            // The layout service may already be gone during composition teardown.
          }
        }, 'lora-picker: remove entry and own panel selection');
      },
    };
  },
});
