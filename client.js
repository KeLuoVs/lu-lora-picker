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
    const DEV_BOX_IDS = ['active', 'generate', 'edit', 'tags', 'output', 'history', 'library'];
    const DEV_BOX_KEYS = ['x', 'y', 'w', 'h'];
    const isValidDevBox = (box) => Boolean(box && typeof box === 'object' && DEV_BOX_KEYS.every((key) => Number.isFinite(box[key])) && box.w > 0 && box.h > 0);
    const isCompleteDevLayout = (layout) => Boolean(layout && typeof layout === 'object' && DEV_BOX_IDS.every((id) => isValidDevBox(layout[id])));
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
        charTitle: '角色库',
        charSubtitle: '{total} 位角色 · {lora} 位有角色 LoRA',
        charSearchLabel: '搜索角色',
        charSearchPlaceholder: '搜索中文名、英文名、作品或标签…',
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
        quickGenerate: '生成',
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
        latestTitle: '最新成品',
        latestHistoryTag: '最近一张',
        latestEmptyHint: '还没有成品。生成完成后，最新图片会显示在这里。',
        useForEdit: '用这张改图',
        loraLibrary: 'LoRA 库',
        tagsLoading: '正在读取标签集…',
        devMode: '开发者',
        devHint: '拖动蓝色标签移动框 · 拖右下角方块改大小 · 自动保存',
        devReset: '重置默认布局',
        devDone: '完成',
        devMoveHint: '拖动移动这个框',
        devResizeHint: '拖动调整大小',
        devBoxActive: '当前槽位',
        devBoxGenerate: '一键生成',
        devBoxEdit: '一句话改图',
        devBoxTags: '标签集',
        devBoxOutput: '最新成品',
        devBoxHistory: '历史记录',
        devBoxLibrary: 'LoRA 库',
        devNotReady: '面板还没加载完，稍等一下再进开发者模式。',
        presetLabel: '预设',
        presetNone: '还没有预设',
        presetSelectLabel: '选择标签预设',
        presetDefaultName: '预设 {n}',
        presetApply: '套用预设',
        presetApplyHint: '把预设里的标签一键加到画面需求',
        presetNamePlaceholder: '预设名称（可留空）',
        presetSave: '保存预设',
        presetSaveHint: '把当前已选的标签保存为预设（同名会更新）',
        presetDelete: '删除预设',
        presetDeleteHint: '删除当前选中的预设',
        presetEmptySelection: '先点选几个标签，再保存为预设。',
        presetSaved: '已保存预设「{name}」（{count} 个标签）。',
        presetUpdated: '已更新预设「{name}」（{count} 个标签）。',
        presetApplied: '已套用预设「{name}」：{count} 个标签。',
        presetApplyEmpty: '这个预设里没有还存在于标签库的标签。',
        presetDeleted: '已删除预设「{name}」。',
        regionalModeLabel: '双人分区',
        regionalModeHint: '1girl + 1boy 且选了角色 LoRA 时自动用 RS 分区采样：角色 LoRA 只作用于女孩区域；未安装 RS 节点时自动回退普通模式。',
        regionalSingleNote: '双人场景：单次生成 · 女角色锚点 + 男角色锚点 + 动作放最后',
        boyAnchorLabel: '男角色特征锚点',
        boyAnchorDefaultShort: '默认：成年男性 · 短黑发 · 深色眼睛 · 阳刚脸 · 精壮身材',
        boyAnchorHint: '只挂在 1boy 后面，锁定男角色外观。留空用默认；1girl + 1boy 且没有角色 LoRA 时走单次生成，动作标签全部放最后，姿势更稳。',
        boyAnchorPlaceholder: '留空使用默认。自定义示例：original male character, tall adult male, tanned skin, red eyes, short white hair, muscular',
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
        editSectionTitle: '一句话改图 / 修图',
        editHint: '先选一张图：从历史大图点「✏️ 改图」、直接把历史缩略图或生成结果拖到这里，或点下面上传。改图不挂角色 LoRA（也不动顶部角色槽位），只用画风 + 加速；改图要求先经 DSH 当前模型优化再交给 ComfyUI。',
        editUpload: '选择图片上传',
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
        editStart: '开始改图',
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
        mobileTitle: '手机端',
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
        charTitle: 'Characters',
        charSubtitle: '{total} characters · {lora} with a character LoRA',
        charSearchLabel: 'Search characters',
        charSearchPlaceholder: 'Search Chinese / English name, series or tag…',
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
        quickGenerate: 'Generate',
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
        latestTitle: 'Latest output',
        latestHistoryTag: 'Most recent',
        latestEmptyHint: 'No output yet. Your newest image will appear here after a generation finishes.',
        useForEdit: 'Edit this image',
        loraLibrary: 'LoRA library',
        tagsLoading: 'Loading the tag library…',
        devMode: 'Dev',
        devHint: 'Drag the blue label to move a box · drag the corner square to resize · saved automatically',
        devReset: 'Reset layout',
        devDone: 'Done',
        devMoveHint: 'Drag to move this box',
        devResizeHint: 'Drag to resize',
        devBoxActive: 'Active slots',
        devBoxGenerate: 'Generate',
        devBoxEdit: 'Edit',
        devBoxTags: 'Tags',
        devBoxOutput: 'Latest output',
        devBoxHistory: 'History',
        devBoxLibrary: 'LoRA library',
        devNotReady: 'The panel is still loading; try developer mode again in a moment.',
        presetLabel: 'Presets',
        presetNone: 'No presets yet',
        presetSelectLabel: 'Choose a tag preset',
        presetDefaultName: 'Preset {n}',
        presetApply: 'Apply preset',
        presetApplyHint: 'Add all tags in this preset to the prompt',
        presetNamePlaceholder: 'Preset name (optional)',
        presetSave: 'Save preset',
        presetSaveHint: 'Save the currently selected tags as a preset (same name updates)',
        presetDelete: 'Delete preset',
        presetDeleteHint: 'Delete the selected preset',
        presetEmptySelection: 'Pick a few tags first, then save them as a preset.',
        presetSaved: 'Saved preset “{name}” ({count} tags).',
        presetUpdated: 'Updated preset “{name}” ({count} tags).',
        presetApplied: 'Applied preset “{name}”: {count} tags.',
        presetApplyEmpty: 'None of the tags in this preset still exist in the library.',
        presetDeleted: 'Deleted preset “{name}”.',
        regionalModeLabel: 'Two-character regions',
        regionalModeHint: 'For 1girl + 1boy scenes with a character LoRA, uses RS regional sampling so the LoRA only applies to the girl region. Falls back to normal mode if the RS nodes are missing.',
        regionalSingleNote: 'Two-person scenes: single-pass generation · girl anchor + male anchor + actions last',
        boyAnchorLabel: 'Male-character anchor',
        boyAnchorDefaultShort: 'Default: adult male · short black hair · dark eyes · masculine face · toned body',
        boyAnchorHint: 'Attached right after 1boy to lock the male appearance. Leave empty for the default. 1girl + 1boy scenes without a character LoRA use single-pass generation with all action tags at the end, which follows poses more reliably.',
        boyAnchorPlaceholder: 'Empty = default. Example: original male character, tall adult male, tanned skin, red eyes, short white hair, muscular',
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
        editSectionTitle: 'One-sentence image edit / retouch',
        editHint: 'Pick a source image: click “✏️ Edit” in a history viewer, drag a history thumbnail or generated result here, or upload below. Edits never apply or change the character LoRA (only style + accelerator), and the edit request is optimized by the current DSH model before ComfyUI.',
        editUpload: 'Upload an image',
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
        editStart: 'Start editing',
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
        mobileTitle: 'Phone',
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
  background: var(--lp-bg);
  color: var(--lp-text);
  font-family: "Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  scrollbar-width: thin;
  scrollbar-color: var(--lp-scroll) transparent;
  --lp-bg: #F4F5F7;
  --lp-surface: #FFFFFF;
  --lp-surface-2: #F8FAFC;
  --lp-surface-3: #F2F4F7;
  --lp-border: #E4E7EC;
  --lp-border-strong: #D0D5DD;
  --lp-text: #101828;
  --lp-text-2: #475467;
  --lp-text-3: #667085;
  --lp-blue: #2563EB;
  --lp-blue-hover: #1D4ED8;
  --lp-blue-soft: #EFF4FF;
  --lp-blue-soft-border: #C7D7FE;
  --lp-on-blue: #FFFFFF;
  --lp-danger: #B42318;
  --lp-danger-bg: #FEF3F2;
  --lp-danger-border: #FDA29B;
  --lp-success: #067647;
  --lp-success-bg: #ECFDF3;
  --lp-success-border: #A6F4C5;
  --lp-warning: #B54708;
  --lp-warning-bg: #FFFAEB;
  --lp-warning-border: #FEDF89;
  --lp-shadow-sm: 0 1px 2px rgba(16, 24, 40, .05);
  --lp-shadow-md: 0 6px 16px -6px rgba(16, 24, 40, .12), 0 2px 4px rgba(16, 24, 40, .04);
  --lp-shadow-lg: 0 24px 48px -12px rgba(16, 24, 40, .22);
  --lp-overlay: rgba(16, 24, 40, .45);
  --lp-scroll: #CBD5E1;
  --lp-skeleton: #EAECF0;
  --lp-skeleton-hi: #F2F4F7;
  color-scheme: light;
}
.lp-root[data-lp-theme="night"] {
  --lp-bg: #0B1018;
  --lp-surface: #121926;
  --lp-surface-2: #172132;
  --lp-surface-3: #1D2A3F;
  --lp-border: #243149;
  --lp-border-strong: #33435F;
  --lp-text: #EEF3FA;
  --lp-text-2: #B3C0D3;
  --lp-text-3: #8E9DB4;
  --lp-blue: #4F8DF7;
  --lp-blue-hover: #6BA0FF;
  --lp-blue-soft: rgba(79, 141, 247, .14);
  --lp-blue-soft-border: rgba(79, 141, 247, .42);
  --lp-on-blue: #061124;
  --lp-danger: #FF9C93;
  --lp-danger-bg: rgba(240, 82, 72, .12);
  --lp-danger-border: rgba(255, 130, 120, .38);
  --lp-success: #6EE7A8;
  --lp-success-bg: rgba(46, 196, 124, .12);
  --lp-success-border: rgba(110, 231, 168, .32);
  --lp-warning: #F7C26B;
  --lp-warning-bg: rgba(240, 170, 60, .12);
  --lp-warning-border: rgba(247, 194, 107, .34);
  --lp-shadow-sm: 0 1px 2px rgba(0, 0, 0, .35);
  --lp-shadow-md: 0 10px 24px -10px rgba(0, 0, 0, .55);
  --lp-shadow-lg: 0 30px 60px -16px rgba(0, 0, 0, .7);
  --lp-overlay: rgba(3, 7, 14, .68);
  --lp-scroll: #33435F;
  --lp-skeleton: #1B2740;
  --lp-skeleton-hi: #23324E;
  color-scheme: dark;
}
.lp-root *, .lp-root *::before, .lp-root *::after { box-sizing: border-box; }
.lp-root button, .lp-root input, .lp-root textarea { font: inherit; }
.lp-root button { cursor: pointer; }
.lp-root button:disabled { cursor: not-allowed; }
.lp-root ::selection { background: color-mix(in srgb, var(--lp-blue) 26%, transparent); }
.lp-root ::placeholder { color: var(--lp-text-3); opacity: 1; }
.lp-root::-webkit-scrollbar { width: 10px; height: 10px; }
.lp-root::-webkit-scrollbar-track { background: transparent; }
.lp-root::-webkit-scrollbar-thumb { background: var(--lp-scroll); border: 3px solid transparent; background-clip: padding-box; border-radius: 999px; }
.lp-root :focus-visible { outline: 2px solid var(--lp-blue); outline-offset: 2px; }
.lp-root svg { flex: none; }

/* Shell & header */
.lp-shell { width: 100%; max-width: 1320px; margin: 0 auto; padding: 20px clamp(16px, 2.4vw, 28px) 40px; }
.lp-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.lp-heading { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.lp-brandRow { display: flex; align-items: center; gap: 10px; }
.lp-brandMark { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; flex: none; border-radius: 9px; background: var(--lp-surface); border: 1px solid var(--lp-border); box-shadow: var(--lp-shadow-sm); }
.lp-title { margin: 0; font-size: 21px; line-height: 1.25; font-weight: 700; letter-spacing: -.01em; color: var(--lp-text); }
.lp-subtitle { margin: 0; padding-left: 44px; color: var(--lp-text-3); font-size: 12.5px; line-height: 1.5; }
.lp-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 36px; padding: 0 14px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--lp-text); font-size: 13px; font-weight: 600; line-height: 1; white-space: nowrap; text-decoration: none; transition: background-color .15s ease, border-color .15s ease, color .15s ease, box-shadow .15s ease; }
.lp-btnGhost { background: var(--lp-surface); border-color: var(--lp-border); color: var(--lp-text-2); box-shadow: var(--lp-shadow-sm); }
.lp-btnGhost:hover:not(:disabled) { border-color: var(--lp-border-strong); color: var(--lp-text); background: var(--lp-surface-2); }
.lp-btnPrimary { background: var(--lp-blue); border-color: var(--lp-blue); color: var(--lp-on-blue); box-shadow: var(--lp-shadow-sm); }
.lp-btnPrimary:hover:not(:disabled) { background: var(--lp-blue-hover); border-color: var(--lp-blue-hover); }
.lp-btn:active:not(:disabled) { transform: translateY(.5px); }
.lp-btn:disabled { opacity: .55; }
.lp-btnPrimary:disabled { background: var(--lp-surface-3); border-color: var(--lp-border); color: var(--lp-text-3); box-shadow: none; opacity: 1; }
.lp-btnDanger { background: var(--lp-danger); border-color: var(--lp-danger); color: #fff; }
.lp-root[data-lp-theme="night"] .lp-btnDanger { color: #1A0705; }
.lp-btnDanger:hover:not(:disabled) { filter: brightness(1.08); }
.lp-spinner { display: inline-block; width: 14px; height: 14px; flex: none; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: lpSpin .7s linear infinite; }
@keyframes lpSpin { to { transform: rotate(360deg); } }
.lp-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

/* Quick prompt bar (appears when the main prompt scrolls out of view) */
.lp-quickBar { position: sticky; top: 0; z-index: 40; display: none; align-items: center; gap: 8px; margin: 0 0 12px; padding: 8px 10px; border: 1px solid var(--lp-border); border-radius: 12px; background: var(--lp-surface); box-shadow: var(--lp-shadow-md); }
.lp-quickBar[data-visible="true"] { display: flex; }
.lp-quickIcon { display: inline-flex; color: var(--lp-blue); margin-left: 2px; }
.lp-quickInput { flex: 1 1 auto; min-width: 0; height: 36px; min-height: 36px; max-height: 96px; padding: 8px 10px; border: 1px solid var(--lp-border); border-radius: 8px; outline: none; resize: none; background: var(--lp-surface); color: var(--lp-text); font-size: 13px; line-height: 1.45; }
.lp-quickInput:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); outline: none; }
.lp-quickBtn { flex: none; min-height: 36px; padding: 0 16px; }

/* Workspace grid */
.lp-workspace { display: grid; grid-template-columns: minmax(0, 1fr) 432px; grid-template-areas: "primary side" "library library"; column-gap: 20px; row-gap: 0; align-items: start; }
.lp-primary { grid-area: primary; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.lp-side { grid-area: side; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.lp-library { grid-area: library; min-width: 0; margin-top: 16px; }

/* Cards */
.lp-generateCard, .lp-historySection, .lp-outputCard, .lp-mobileCard { background: var(--lp-surface); border: 1px solid var(--lp-border); border-radius: 14px; box-shadow: var(--lp-shadow-sm); }
.lp-generateCard { padding: 16px 18px 15px; display: flex; flex-direction: column; gap: 10px; }
.lp-generateHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lp-generateTitle { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-text); font-size: 14px; font-weight: 650; line-height: 1.4; }
.lp-generateHint { color: var(--lp-text-3); font-size: 12px; line-height: 1.5; }
.lp-generateInput { display: block; width: 100%; min-height: 92px; padding: 11px 12px; border: 1px solid var(--lp-border-strong); border-radius: 10px; outline: none; resize: vertical; background: var(--lp-surface); color: var(--lp-text); font-size: 14px; line-height: 1.6; transition: border-color .15s ease, box-shadow .15s ease; }
.lp-root[data-lp-theme="night"] .lp-generateInput { background: var(--lp-surface-2); }
.lp-generateInput:hover:not(:disabled) { border-color: var(--lp-text-3); }
.lp-generateInput:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }
.lp-generateInput:disabled { opacity: .65; cursor: progress; }
.lp-editInput { min-height: 60px; }
.lp-generateActions { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.lp-generateMetaRow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; min-width: 0; }
.lp-generatePhase { display: inline-flex; align-items: center; gap: 6px; min-height: 18px; color: var(--lp-text-2); font-size: 12.5px; }
.lp-generatePhase .lp-spinner { width: 12px; height: 12px; border-width: 1.6px; }
.lp-generateBtn { min-height: 38px; padding: 0 18px; border-radius: 9px; font-size: 13.5px; }
.lp-regionalToggle { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-text-2); font-size: 12.5px; font-weight: 500; cursor: pointer; user-select: none; white-space: nowrap; }
.lp-regionalToggle input { width: 15px; height: 15px; margin: 0; accent-color: var(--lp-blue); cursor: pointer; }
.lp-regionalToggle input:disabled { cursor: progress; opacity: .6; }
.lp-regionalNote { color: var(--lp-text-3); font-size: 12px; line-height: 1.5; }
.lp-genError { display: flex; align-items: flex-start; gap: 8px; padding: 9px 11px; border: 1px solid var(--lp-danger-border); border-radius: 9px; background: var(--lp-danger-bg); color: var(--lp-danger); font-size: 12.5px; line-height: 1.55; overflow-wrap: anywhere; }
.lp-genError > svg { margin-top: 1px; }

/* Quick tag chips row (optional) */
.lp-quickTags { display: flex; flex-wrap: wrap; gap: 6px; }
.lp-quickTag { display: inline-flex; align-items: center; height: 26px; padding: 0 9px; border: 1px solid var(--lp-border); border-radius: 999px; background: var(--lp-surface); color: var(--lp-text-2); font-size: 11.5px; font-weight: 550; white-space: nowrap; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }
.lp-quickTag:hover { border-color: var(--lp-blue); color: var(--lp-blue); background: var(--lp-blue-soft); }
.lp-quickTag[data-active="true"] { background: var(--lp-blue-soft); border-color: var(--lp-blue-soft-border); color: var(--lp-blue); }

/* Edit card */
.lp-editCard { gap: 9px; }
.lp-editCard[data-dragover="true"] { border-color: var(--lp-blue); background: var(--lp-blue-soft); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 14%, transparent); }
.lp-editDropHint { display: flex; align-items: center; justify-content: center; min-height: 34px; padding: 6px 10px; border: 1px dashed var(--lp-blue); border-radius: 9px; background: var(--lp-blue-soft); color: var(--lp-blue); font-size: 12.5px; font-weight: 600; text-align: center; }
.lp-editSourceRow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lp-editSourceThumb { width: 44px; height: 58px; flex: none; object-fit: cover; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface-3); }
.lp-editSourceInfo { display: flex; flex: 1 1 220px; flex-direction: column; gap: 3px; min-width: 0; }
.lp-editSourceBadge, .lp-editBadge { display: inline-flex; align-items: center; align-self: flex-start; height: 19px; padding: 0 7px; border-radius: 999px; background: var(--lp-surface-3); color: var(--lp-text-2); font-size: 10.5px; font-weight: 600; }
.lp-editSourceName { color: var(--lp-text-3); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.lp-editSourceEmpty { flex: 1 1 220px; min-width: 0; color: var(--lp-text-3); font-size: 12.5px; line-height: 1.5; }
.lp-editResultActions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.lp-editControls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.lp-editStrength { display: flex; align-items: center; gap: 8px; flex: 1 1 240px; min-width: 0; }
.lp-editStrengthLabel { color: var(--lp-text-2); font-size: 12px; font-weight: 550; white-space: nowrap; }
.lp-editStrength input[type="range"] { flex: 1; min-width: 90px; accent-color: var(--lp-blue); }
.lp-editStrengthVal { min-width: 34px; color: var(--lp-text); font-size: 12px; font-weight: 650; text-align: right; font-variant-numeric: tabular-nums; }
.lp-editResultActions .lp-btn { min-height: 30px; padding: 0 10px; border-radius: 8px; font-size: 12px; }

/* Active slot cards */
.lp-activeSection { min-width: 0; }
.lp-activeHead { margin: 0 0 8px 2px; color: var(--lp-text-3); font-size: 12px; font-weight: 600; letter-spacing: .02em; }
.lp-activeGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.lp-activeTile { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 13px 13px 12px; border: 1px solid var(--lp-border); border-radius: 12px; background: var(--lp-surface); box-shadow: var(--lp-shadow-sm); transition: border-color .15s ease, box-shadow .15s ease; }
.lp-activeTile:hover { border-color: var(--lp-border-strong); }
.lp-activeTile[data-filled="true"] { border-color: var(--lp-blue-soft-border); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lp-blue) 10%, transparent), var(--lp-shadow-sm); }
.lp-root[data-lp-theme="night"] .lp-activeTile[data-filled="true"] { border-color: var(--lp-blue-soft-border); }
.lp-activeTop { display: flex; align-items: center; gap: 10px; min-width: 0; }
.lp-activeIcon { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; flex: none; border-radius: 9px; background: var(--lp-surface-3); color: var(--lp-text-2); }
.lp-activeTile[data-filled="true"] .lp-activeIcon { background: var(--lp-blue-soft); color: var(--lp-blue); }
.lp-activeText { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.lp-activeLabel { color: var(--lp-text-3); font-size: 11px; font-weight: 600; line-height: 1.4; }
.lp-activeTitle { color: var(--lp-text); font-size: 13px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-activeTile[data-filled="false"] .lp-activeIcon { color: var(--lp-text-3); }
.lp-activeTile[data-filled="false"] .lp-activeTitle { color: var(--lp-text-3); font-weight: 500; }
.lp-activeWeight { flex: none; padding: 2px 7px; border-radius: 999px; background: var(--lp-blue-soft); color: var(--lp-blue); font-size: 11.5px; font-weight: 650; line-height: 1.5; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lp-weightControl { display: flex; align-items: center; gap: 8px; padding: 0 0 0 44px; }
.lp-weightSlider { flex: 1 1 auto; min-width: 0; height: 4px; margin: 0; accent-color: var(--lp-blue); cursor: pointer; }
.lp-weightValue { flex: none; min-width: 34px; color: var(--lp-text-2); font-size: 11px; font-variant-numeric: tabular-nums; text-align: right; }

/* Output card (latest generation / latest history) */
.lp-outputCard { overflow: hidden; display: flex; flex-direction: column; }
.lp-outputHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 16px; border-bottom: 1px solid var(--lp-border); }
.lp-outputHead .t { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-text); font-size: 14px; font-weight: 650; }
.lp-outputHead .s { color: var(--lp-text-3); font-size: 12px; font-variant-numeric: tabular-nums; }
.lp-outputMedia { position: relative; display: flex; align-items: center; justify-content: center; padding: 12px 16px 0; }
.lp-outputMedia img { display: block; width: auto; max-width: 100%; max-height: 300px; margin: 0 auto; object-fit: contain; border: 1px solid var(--lp-border); border-radius: 10px; background: var(--lp-surface-3); cursor: grab; }
.lp-outputMedia img:active { cursor: grabbing; }
.lp-outputBody { display: flex; flex-direction: column; gap: 8px; padding: 12px 16px 14px; min-width: 0; }
.lp-outputTitle { color: var(--lp-text); font-size: 13px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }
.lp-outputMeta { color: var(--lp-text-3); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.lp-outputActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lp-outputActions .lp-btn { min-height: 31px; padding: 0 11px; border-radius: 8px; font-size: 12px; }
.lp-outputEmpty { display: flex; align-items: center; justify-content: center; min-height: 140px; padding: 20px; color: var(--lp-text-3); font-size: 12.5px; line-height: 1.6; text-align: center; }
.lp-outputDetails { color: var(--lp-text-2); font-size: 11.5px; }
.lp-outputDetails summary { cursor: pointer; color: var(--lp-text-3); font-weight: 600; }
.lp-outputDetails pre { max-height: 140px; margin: 6px 0 0; padding: 8px 10px; overflow: auto; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface-2); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 10.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
.lp-genResult { display: flex; align-items: flex-start; gap: 14px; flex-wrap: wrap; margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--lp-border); }
.lp-genImageWrap { display: flex; flex: 0 1 auto; justify-content: center; width: min(100%, 220px); max-height: 320px; overflow: hidden; border: 1px solid var(--lp-border); border-radius: 10px; background: var(--lp-surface-3); }
.lp-genImage { display: block; width: 100%; height: auto; max-height: 320px; object-fit: contain; }
.lp-genResultBody { display: flex; flex: 1 1 200px; flex-direction: column; gap: 6px; min-width: 0; }
.lp-genDone { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-success); font-size: 12.5px; font-weight: 650; }
.lp-genMeta { color: var(--lp-text-2); font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }
.lp-genLinks { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lp-genSave { min-height: 30px; padding: 0 11px; border-radius: 8px; font-size: 12px; text-decoration: none; }
.lp-genLink { color: var(--lp-blue); font-size: 12px; font-weight: 550; text-decoration: underline; text-underline-offset: 2px; }
.lp-genDetails { color: var(--lp-text-2); font-size: 11.5px; }
.lp-genDetails summary { cursor: pointer; color: var(--lp-text-3); font-weight: 600; }
.lp-genDetails pre { max-height: 140px; margin: 6px 0 0; padding: 8px 10px; overflow: auto; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface-2); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 10.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
.lp-dragSource { cursor: grab; }
.lp-dragSource:active { cursor: grabbing; }

/* History */
.lp-historySection { padding: 14px 16px 15px; }
.lp-historyHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lp-historyHeading { display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; }
.lp-historyTitle { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-text); font-size: 14px; font-weight: 650; line-height: 1.4; }
.lp-historyCount { color: var(--lp-text-3); font-size: 12px; }
.lp-historyTools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.lp-folderBtn, .lp-historyToggle { min-height: 29px !important; padding: 0 10px !important; border-radius: 8px; font-size: 12px !important; font-weight: 550; gap: 4px; }
.lp-historyEmpty { padding: 16px 2px 4px; color: var(--lp-text-3); font-size: 12.5px; line-height: 1.6; }
.lp-historyHint { margin: 8px 0 0; color: var(--lp-text-3); font-size: 11.5px; line-height: 1.5; }
.lp-historyGrid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; margin-top: 11px; user-select: none; -webkit-user-select: none; }
.lp-historyItem { position: relative; min-width: 0; }
.lp-historyThumb { display: block; width: 100%; aspect-ratio: 2 / 3; padding: 0; overflow: hidden; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-skeleton); cursor: grab; transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease; }
.lp-historyThumb:hover { border-color: var(--lp-border-strong); box-shadow: var(--lp-shadow-md); transform: translateY(-1px); }
.lp-historyThumb:active { cursor: grabbing; }
.lp-historyThumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.lp-historyItem[data-selected="true"] .lp-historyThumb { border-color: var(--lp-blue); box-shadow: 0 0 0 2px var(--lp-blue); }
.lp-historyCheck { position: absolute; left: 5px; bottom: 5px; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: var(--lp-blue); color: var(--lp-on-blue); font-size: 11px; font-weight: 800; line-height: 1; pointer-events: none; box-shadow: var(--lp-shadow-sm); }
.lp-historySave, .lp-historyDelete { position: absolute; top: 5px; display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border: 1px solid rgba(255,255,255,.35); border-radius: 7px; background: rgba(16,24,40,.72); color: #fff; font-size: 13px; font-weight: 700; line-height: 1; text-decoration: none; opacity: 0; transition: opacity .15s ease, background-color .15s ease; }
.lp-historySave { right: 5px; }
.lp-historyDelete { left: 5px; padding: 0; }
.lp-historyItem:hover .lp-historySave, .lp-historyItem:hover .lp-historyDelete, .lp-historySave:focus-visible, .lp-historyDelete:focus-visible { opacity: 1; }
.lp-historySave:hover { background: #2563EB; border-color: transparent; }
.lp-historyDelete:hover { background: #D92D20; border-color: transparent; }
.lp-historyBulk { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 10px; padding: 8px 10px; border: 1px solid var(--lp-blue-soft-border); border-radius: 9px; background: var(--lp-blue-soft); }
.lp-historyBulkCount { color: var(--lp-text); font-size: 12px; font-weight: 600; }
.lp-historyBulkActions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.lp-bulkBtn { min-height: 28px !important; padding: 0 10px !important; border-radius: 7px; font-size: 11.5px !important; }
.lp-bulkDanger { color: var(--lp-danger) !important; }
.lp-historyMarquee { position: fixed; z-index: 950; border: 1px solid var(--lp-blue); border-radius: 4px; background: color-mix(in srgb, var(--lp-blue) 14%, transparent); pointer-events: none; }
.lp-editDragGhost { position: fixed; z-index: 99999; width: 64px; height: 82px; margin: -41px 0 0 -32px; overflow: hidden; pointer-events: none; opacity: .95; border: 2px solid var(--lp-blue); border-radius: 9px; background: var(--lp-surface); box-shadow: var(--lp-shadow-lg); }
.lp-editDragGhost img { display: block; width: 100%; height: 100%; object-fit: cover; }

/* Tabs, search, filters */
.lp-library { min-width: 0; }
.lp-tabs { display: inline-flex; align-items: center; gap: 2px; padding: 3px; margin: 0 0 12px; border-radius: 10px; background: var(--lp-surface-3); }
.lp-tab { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 4px 14px; border: 0; border-radius: 8px; background: transparent; color: var(--lp-text-2); font-size: 13px; font-weight: 600; line-height: 1.3; transition: background-color .15s ease, color .15s ease, box-shadow .15s ease; }
.lp-tab:hover { color: var(--lp-text); }
.lp-tab[data-active="true"] { background: var(--lp-surface); color: var(--lp-text); box-shadow: var(--lp-shadow-sm); }
.lp-tabCount { padding: 0 6px; border-radius: 999px; background: color-mix(in srgb, var(--lp-text-3) 16%, transparent); color: inherit; font-size: 10.5px; font-weight: 600; line-height: 1.7; font-variant-numeric: tabular-nums; }
.lp-toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.lp-search { position: relative; display: flex; align-items: center; flex: 1 1 260px; min-width: 0; }
.lp-searchIcon { position: absolute; left: 11px; display: inline-flex; color: var(--lp-text-3); pointer-events: none; }
.lp-searchInput { width: 100%; height: 38px; padding: 0 36px 0 35px; border: 1px solid var(--lp-border); border-radius: 9px; outline: none; background: var(--lp-surface); color: var(--lp-text); font-size: 13px; box-shadow: var(--lp-shadow-sm); transition: border-color .15s ease, box-shadow .15s ease; }
.lp-searchInput:hover { border-color: var(--lp-border-strong); }
.lp-searchInput:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }
.lp-clear { position: absolute; right: 6px; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 7px; background: transparent; color: var(--lp-text-3); }
.lp-clear:hover { background: var(--lp-surface-3); color: var(--lp-text); }
.lp-count { color: var(--lp-text-3); font-size: 12px; line-height: 1.5; font-variant-numeric: tabular-nums; white-space: nowrap; padding: 0 2px; }
.lp-filters { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
.lp-chip { display: inline-flex; align-items: center; gap: 5px; min-height: 28px; padding: 3px 11px; border: 1px solid var(--lp-border); border-radius: 999px; background: var(--lp-surface); color: var(--lp-text-2); font-size: 12px; font-weight: 550; line-height: 1.3; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }
.lp-chip:hover { border-color: var(--lp-border-strong); color: var(--lp-text); }
.lp-chip[data-active="true"] { border-color: var(--lp-blue); background: var(--lp-blue); color: var(--lp-on-blue); }
.lp-chipCount { color: inherit; font-size: 11px; font-weight: 500; opacity: .75; font-variant-numeric: tabular-nums; }
.lp-chip[data-active="true"] .lp-chipCount { opacity: 1; }

/* LoRA cards */
.lp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 196px), 1fr)); gap: 12px; align-items: stretch; }
.lp-cardWrap { position: relative; display: flex; min-width: 0; }
.lp-cardWrap > .lp-card { height: 100%; }
.lp-card { position: relative; display: flex; flex-direction: column; width: 100%; min-width: 0; margin: 0; padding: 0; overflow: hidden; border: 1px solid var(--lp-border); border-radius: 12px; background: var(--lp-surface); color: var(--lp-text); text-align: left; box-shadow: var(--lp-shadow-sm); transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease; isolation: isolate; }
.lp-card:hover:not(:disabled) { border-color: var(--lp-border-strong); box-shadow: var(--lp-shadow-md); transform: translateY(-1px); }
.lp-card[data-selected="true"] { border-color: var(--lp-blue); box-shadow: 0 0 0 1px var(--lp-blue), var(--lp-shadow-md); }
.lp-card:disabled { cursor: not-allowed; }
.lp-card[data-actionable="false"] { opacity: .78; }
.lp-card[data-actionable="false"] .lp-slotHint { color: var(--lp-text-3); font-weight: 500; }
.lp-cardCover { position: relative; width: 100%; aspect-ratio: 4 / 3; overflow: hidden; background: var(--lp-skeleton); }
.lp-cardCover > img { display: block; width: 100%; height: 100%; object-fit: cover; }
.lp-hoverPreview { position: absolute; inset: 0; z-index: 6; display: flex; align-items: center; justify-content: center; overflow: hidden; background: var(--lp-surface); opacity: 0; pointer-events: none; transition: opacity .15s ease; }
.lp-card:hover .lp-hoverPreview, .lp-card:focus-visible .lp-hoverPreview { opacity: 1; }
.lp-hoverPreviewImg { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 24%; }
.lp-hoverTag { position: absolute; left: 8px; bottom: 8px; z-index: 2; padding: 2px 7px; border-radius: 999px; background: rgba(16,24,40,.72); color: #fff; font-size: 10px; font-weight: 600; line-height: 1.5; }
.lp-selectedBadge, .lp-unlistedBadge { position: absolute; top: 8px; z-index: 8; display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 650; line-height: 1.3; white-space: nowrap; }
.lp-selectedBadge { right: 8px; background: var(--lp-blue); color: var(--lp-on-blue); box-shadow: var(--lp-shadow-sm); }
.lp-unlistedBadge { left: 8px; background: var(--lp-surface); color: var(--lp-text-2); border: 1px solid var(--lp-border); }
.lp-cardDelete { position: absolute; left: 7px; top: 7px; z-index: 9; display: inline-flex; align-items: center; justify-content: center; width: 27px; height: 27px; padding: 0; border: 1px solid rgba(255,255,255,.3); border-radius: 8px; background: rgba(16,24,40,.72); color: #fff; font-size: 13px; line-height: 1; opacity: 0; transition: opacity .15s ease, background-color .15s ease; }
.lp-cardWrap:hover .lp-cardDelete, .lp-cardDelete:focus-visible { opacity: 1; }
.lp-cardDelete:hover { background: #D92D20; border-color: transparent; }
.lp-fallback { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; width: 100%; height: 100%; overflow: hidden; background: var(--lp-surface-3); color: var(--lp-text-3); }
.lp-fallbackGlyph { width: 42%; height: auto; opacity: .85; }
.lp-fallbackCaption { max-width: 82%; color: var(--lp-text-3); font-size: 11.5px; font-weight: 500; line-height: 1.4; text-align: center; }
.lp-cardBody { display: flex; flex: 1; flex-direction: column; gap: 6px; min-width: 0; padding: 11px 12px 10px; }
.lp-cardTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.lp-category { display: inline-flex; align-items: center; min-width: 0; min-height: 20px; padding: 1px 7px; border-radius: 999px; background: var(--lp-surface-3); color: var(--lp-text-2); font-size: 10.5px; font-weight: 550; line-height: 1.4; overflow-wrap: anywhere; }
.lp-weight { display: inline-flex; align-items: baseline; gap: 4px; flex: none; color: var(--lp-text-2); font-size: 11px; font-weight: 600; line-height: 1.3; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lp-weightLabel { color: var(--lp-text-3); font-size: 10px; font-weight: 500; }
.lp-cardTitle { color: var(--lp-text); font-size: 14px; font-weight: 650; line-height: 1.4; letter-spacing: -.005em; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-note { color: var(--lp-text-3); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.lp-triggers { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.lp-sectionLabel { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; color: var(--lp-text-3); font-size: 10.5px; font-weight: 600; line-height: 1.4; }
.lp-triggerCount { font-weight: 500; }
.lp-triggerList { display: flex; flex-direction: column; gap: 4px; }
.lp-trigger { display: block; padding: 5px 7px; border-radius: 7px; background: var(--lp-surface-2); border: 1px solid var(--lp-border); color: var(--lp-text-2); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 10.5px; line-height: 1.5; }
.lp-triggerText { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; word-break: break-word; }
.lp-muted { color: var(--lp-text-3); font-size: 12px; line-height: 1.5; }
.lp-filename { display: flex; align-items: center; gap: 5px; min-width: 0; margin-top: auto; padding-top: 7px; border-top: 1px solid var(--lp-border); color: var(--lp-text-3); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 10px; line-height: 1.45; }
.lp-filename > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lp-cardFooter { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 18px; }
.lp-slotHint { display: inline-flex; align-items: center; gap: 5px; color: var(--lp-text-2); font-size: 11.5px; font-weight: 550; }
.lp-card[data-selected="true"] .lp-slotHint { color: var(--lp-blue); font-weight: 600; }
.lp-saving { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-text-2); font-size: 11px; white-space: nowrap; }
.lp-saving .lp-spinner { width: 12px; height: 12px; border-width: 1.6px; }

/* Independent tag panel (left column under edit) */
.lp-tagsCard { display: flex; flex-direction: column; gap: 10px; padding: 15px 18px 14px; border: 1px solid var(--lp-border); border-radius: 14px; background: var(--lp-surface); box-shadow: var(--lp-shadow-sm); }
.lp-tagsHead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.lp-tagsHeading { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; min-width: 0; }
.lp-tagsTitle { color: var(--lp-text); font-size: 14px; font-weight: 650; line-height: 1.4; }
.lp-tagsCount { color: var(--lp-text-3); font-size: 12px; }
.lp-tagsHint { color: var(--lp-text-3); font-size: 11.5px; }
.lp-tagsSearch { position: relative; display: flex; align-items: center; flex: 1 1 200px; max-width: 300px; min-width: 170px; }
.lp-tagsSearch .lp-searchIcon { left: 10px; }
.lp-tagsSearchInput { width: 100%; height: 34px; padding: 0 30px 0 31px; border: 1px solid var(--lp-border); border-radius: 9px; background: var(--lp-surface); color: var(--lp-text); font-size: 12.5px; outline: none; }
.lp-tagsSearchInput::placeholder { color: var(--lp-text-3); opacity: 1; }
.lp-tagsSearchInput:hover { border-color: var(--lp-border-strong); }
.lp-tagsSearchInput:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }
.lp-tagsClear { right: 4px; width: 26px; height: 26px; }
.lp-tagsGroups { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.lp-presetBar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 8px 10px; border: 1px solid var(--lp-border); border-radius: 10px; background: var(--lp-surface-2); }
.lp-presetLabel { color: var(--lp-text-3); font-size: 11.5px; font-weight: 650; margin-right: 2px; white-space: nowrap; }
.lp-presetSelect { height: 32px; max-width: 180px; min-width: 108px; padding: 0 8px; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface); color: var(--lp-text); font-size: 12.5px; outline: none; }
.lp-presetSelect:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }
.lp-presetBtn { min-height: 32px !important; padding: 0 11px !important; border-radius: 8px; font-size: 12px !important; }
.lp-presetApply { background: var(--lp-blue-soft) !important; border-color: var(--lp-blue-soft-border) !important; color: var(--lp-blue) !important; }
.lp-presetApply:hover:not(:disabled) { border-color: var(--lp-blue) !important; }
.lp-presetDelete { color: var(--lp-danger) !important; }
.lp-presetDelete:hover:not(:disabled) { border-color: var(--lp-danger-border) !important; background: var(--lp-danger-bg) !important; }
.lp-presetDivider { width: 1px; height: 20px; background: var(--lp-border); margin: 0 2px; }
.lp-presetNameInput { height: 32px; flex: 1 1 110px; max-width: 190px; min-width: 110px; padding: 0 10px; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface); color: var(--lp-text); font-size: 12.5px; outline: none; }
.lp-presetNameInput::placeholder { color: var(--lp-text-3); opacity: 1; }
.lp-presetNameInput:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }
.lp-presetMsg { padding: 0 2px; color: var(--lp-text-2); font-size: 12px; line-height: 1.5; }
.lp-presetMsg[data-kind="success"] { color: var(--lp-success); }
.lp-presetMsg[data-kind="error"] { color: var(--lp-danger); }
.lp-tagsGrid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); grid-auto-rows: max-content; gap: 7px; max-height: 196px; overflow-y: auto; padding: 1px 4px 2px 1px; align-content: start; scrollbar-width: thin; }
.lp-tagsGrid .lp-tagChip { min-height: 42px; padding: 7px 9px; border-radius: 8px; box-shadow: none; }
.lp-tagsGrid .lp-tagZh, .lp-tagsGrid .lp-tagPrompt { flex: none; }
.lp-tagsGrid .lp-tagZh { font-size: 12.5px; }
.lp-tagsGrid .lp-tagPrompt { font-size: 10.5px; }
.lp-tagsEmpty { padding: 6px 2px; color: var(--lp-text-3); font-size: 12.5px; line-height: 1.5; }
.lp-tagsError { color: var(--lp-danger); }
.lp-libraryHead { display: flex; align-items: baseline; gap: 8px; margin: 0 0 12px 2px; }
.lp-libraryTitle { color: var(--lp-text); font-size: 15px; font-weight: 650; line-height: 1.4; }
.lp-libraryCount { color: var(--lp-text-3); font-size: 12px; }

/* Tags */
.lp-tagHint { display: inline-block; margin: 0 0 12px; color: var(--lp-text-3); font-size: 12px; line-height: 1.5; }
.lp-tagGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr)); gap: 8px; }
.lp-tagChip { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; margin: 0; padding: 9px 11px; border: 1px solid var(--lp-border); border-radius: 9px; background: var(--lp-surface); color: var(--lp-text); text-align: left; box-shadow: var(--lp-shadow-sm); transition: border-color .15s ease, background-color .15s ease, box-shadow .15s ease; }
.lp-tagChip:hover { border-color: var(--lp-border-strong); box-shadow: var(--lp-shadow-md); }
.lp-tagChip[data-active="true"] { border-color: var(--lp-blue); background: var(--lp-blue-soft); box-shadow: inset 0 0 0 1px var(--lp-blue); }
.lp-tagZh { color: var(--lp-text); font-size: 13px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.lp-tagChip[data-active="true"] .lp-tagZh { color: var(--lp-blue); }
.lp-tagPrompt { color: var(--lp-text-3); font-size: 11px; font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; line-height: 1.45; overflow-wrap: anywhere; word-break: break-word; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-tagChip[data-active="true"] .lp-tagPrompt { color: var(--lp-text-2); }

/* States, skeleton */
.lp-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 240px; padding: 40px 24px; border: 1px dashed var(--lp-border-strong); border-radius: 12px; background: var(--lp-surface); color: var(--lp-text-2); text-align: center; }
.lp-stateIcon { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin-bottom: 2px; border-radius: 10px; background: var(--lp-surface-3); color: var(--lp-text-2); }
.lp-state[data-kind="error"] .lp-stateIcon { color: var(--lp-danger); background: var(--lp-danger-bg); }
.lp-stateTitle { color: var(--lp-text); font-size: 15px; font-weight: 650; line-height: 1.45; }
.lp-stateText { max-width: 460px; margin: 0; color: var(--lp-text-2); font-size: 13px; line-height: 1.65; overflow-wrap: anywhere; }
.lp-state .lp-btn { margin-top: 6px; }
.lp-skeletonGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 196px), 1fr)); gap: 12px; }
.lp-skeletonCard { overflow: hidden; border: 1px solid var(--lp-border); border-radius: 12px; background: var(--lp-surface); }
.lp-skeletonBlock { display: block; border-radius: 6px; background: var(--lp-skeleton); animation: lpPulse 1.5s ease-in-out infinite; }
.lp-skeletonBody { display: flex; flex-direction: column; gap: 8px; padding: 11px; }
.lp-skeletonLine { height: 10px; width: 100%; }
.lp-skeletonLine[data-w="short"] { width: 32%; height: 9px; }
.lp-skeletonLine[data-w="title"] { width: 68%; height: 15px; margin-top: 1px; }
.lp-skeletonLine[data-w="tall"] { height: 36px; margin-top: 2px; }
.lp-skeletonLine[data-w="medium"] { width: 82%; }
@keyframes lpPulse { 0%, 100% { opacity: .6; } 50% { opacity: 1; } }

/* Notices & warnings */
.lp-warningList { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; }
.lp-warning { display: flex; align-items: flex-start; gap: 9px; padding: 10px 13px; border: 1px solid var(--lp-warning-border); border-radius: 10px; background: var(--lp-warning-bg); color: var(--lp-warning); font-size: 12.5px; line-height: 1.55; }
.lp-warningIcon { display: inline-flex; flex: none; margin-top: 1px; color: var(--lp-warning); }
.lp-notice { display: flex; align-items: flex-start; gap: 9px; padding: 10px 13px; margin-bottom: 14px; border: 1px solid var(--lp-border); border-radius: 10px; background: var(--lp-surface); color: var(--lp-text); font-size: 13px; line-height: 1.55; overflow-wrap: anywhere; }
.lp-notice[data-kind="success"] { background: var(--lp-success-bg); border-color: var(--lp-success-border); color: var(--lp-success); }
.lp-notice[data-kind="error"] { background: var(--lp-danger-bg); border-color: var(--lp-danger-border); color: var(--lp-danger); }
.lp-noticeIcon { display: inline-flex; flex: none; margin-top: 1px; }

/* Mobile companion card */
.lp-mobileCard { display: flex; flex-direction: column; gap: 9px; margin-top: 16px; padding: 15px 16px; }
.lp-mobileUrls { display: flex; flex-direction: column; gap: 4px; }
.lp-mobileLabel { color: var(--lp-text-2); font-size: 12px; font-weight: 550; }
.lp-mobileUrl { color: var(--lp-blue); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 12px; line-height: 1.5; text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
.lp-mobileTokenRow { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.lp-mobileCode { padding: 3px 8px; border: 1px solid var(--lp-border); border-radius: 7px; background: var(--lp-surface-2); color: var(--lp-text); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 11.5px; overflow-wrap: anywhere; user-select: all; }
.lp-mobileHelp { margin-top: 2px; }
.lp-mobileHelp summary { cursor: pointer; color: var(--lp-text-3); font-size: 12px; line-height: 1.5; user-select: none; }
.lp-mobileWarn { display: block; margin-top: 4px; color: var(--lp-text-3); font-size: 11.5px; line-height: 1.55; overflow-wrap: anywhere; }

/* Viewer & confirm dialogs */
.lp-viewerBackdrop, .lp-confirmBackdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--lp-overlay); backdrop-filter: blur(2px); }
.lp-confirmBackdrop { z-index: 1200; }
.lp-viewer { display: flex; gap: 16px; width: min(100%, 1040px); max-height: min(90vh, 900px); padding: 16px; border: 1px solid var(--lp-border); border-radius: 16px; background: var(--lp-surface); color: var(--lp-text); box-shadow: var(--lp-shadow-lg); }
.lp-viewerMedia { position: relative; display: flex; flex: 1 1 auto; align-items: center; justify-content: center; min-width: 0; max-height: calc(90vh - 32px); overflow: hidden; border-radius: 10px; background: var(--lp-surface-3); }
.lp-viewerImg { display: block; width: auto; height: auto; max-width: 100%; max-height: calc(90vh - 32px); object-fit: contain; }
.lp-viewerNav { position: absolute; top: 50%; transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 52px; border: 1px solid var(--lp-border); border-radius: 9px; background: var(--lp-surface); color: var(--lp-text); font-size: 24px; line-height: 1; box-shadow: var(--lp-shadow-md); }
.lp-viewerNav:hover:not(:disabled) { border-color: var(--lp-blue); color: var(--lp-blue); }
.lp-viewerNav:disabled { opacity: .32; cursor: not-allowed; }
.lp-viewerOlder { left: 10px; }
.lp-viewerNewer { right: 10px; }
.lp-viewerSide { display: flex; flex: 0 0 300px; flex-direction: column; gap: 9px; min-width: 0; padding: 2px; overflow-y: auto; }
.lp-viewerTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.lp-viewerClose { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface); color: var(--lp-text-2); font-size: 14px; line-height: 1; }
.lp-viewerClose:hover { border-color: var(--lp-border-strong); color: var(--lp-text); }
.lp-viewerTitle { color: var(--lp-text); font-size: 15px; font-weight: 650; line-height: 1.4; }
.lp-viewerTime { color: var(--lp-text-3); font-size: 12px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.lp-viewerActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 2px 0; }
.lp-viewerActions .lp-btn { min-height: 32px; padding: 0 12px; border-radius: 8px; font-size: 12.5px; }
.lp-viewerPrompt { margin: 0; padding: 8px 10px; max-height: 220px; overflow: auto; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface-2); color: var(--lp-text-2); font-family: ui-monospace, Consolas, "Cascadia Mono", monospace; font-size: 10.5px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
.lp-confirm { display: flex; flex-direction: column; gap: 10px; width: min(100%, 400px); padding: 20px; border: 1px solid var(--lp-border); border-radius: 14px; background: var(--lp-surface); color: var(--lp-text); box-shadow: var(--lp-shadow-lg); }
.lp-confirmTitle { font-size: 15px; font-weight: 650; line-height: 1.4; }
.lp-confirmText { margin: 0; color: var(--lp-text-2); font-size: 13px; line-height: 1.6; }
.lp-confirmPreview { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 8px; border: 1px solid var(--lp-border); border-radius: 9px; background: var(--lp-surface-2); }
.lp-confirmPreview img { display: block; flex: none; width: 48px; height: 64px; object-fit: cover; border-radius: 6px; background: var(--lp-skeleton); }
.lp-confirmPreviewText { display: flex; flex-direction: column; gap: 2px; min-width: 0; color: var(--lp-text-3); font-size: 11.5px; line-height: 1.5; overflow-wrap: anywhere; }
.lp-confirmPreviewTitle { color: var(--lp-text); font-size: 12.5px; font-weight: 600; }
.lp-confirmActions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
.lp-confirmActions .lp-btn { min-height: 34px; padding: 0 14px; border-radius: 8px; font-size: 13px; }

/* Legacy genDelete / genEdit in history viewer */
.lp-genDelete, .lp-genEdit { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; padding: 0 10px; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface); color: var(--lp-text-2); font-size: 12px; font-weight: 550; white-space: nowrap; }
.lp-genDelete:hover:not(:disabled) { border-color: var(--lp-danger-border); background: var(--lp-danger-bg); color: var(--lp-danger); }
.lp-genEdit:hover { border-color: var(--lp-blue); background: var(--lp-blue-soft); color: var(--lp-blue); }

/* Male-character anchor (hetero subject lock) */
.lp-boyAnchor { margin: 8px 0 0; border: 1px solid var(--lp-border); border-radius: 10px; background: var(--lp-surface-2); }
.lp-boyAnchor > summary { display: flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 12px; cursor: pointer; list-style: none; color: var(--lp-text-2); font-size: 12px; font-weight: 650; }
.lp-boyAnchor > summary::-webkit-details-marker { display: none; }
.lp-boyAnchor > summary::after { content: "展开"; flex: none; margin-left: auto; color: var(--lp-text-3); font-size: 11px; font-weight: 500; }
.lp-boyAnchor[open] > summary::after { content: "收起"; }
.lp-boyAnchorTitle { flex: none; white-space: nowrap; }
.lp-boyAnchorPreview { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--lp-text-3); font-size: 11px; font-weight: 400; }
.lp-boyAnchorBody { padding: 10px 12px 12px; border-top: 1px solid var(--lp-border); }
.lp-boyAnchorHint { margin: 0 0 8px; color: var(--lp-text-3); font-size: 11.5px; line-height: 1.55; }
.lp-boyAnchorInput { display: block; width: 100%; min-height: 58px; padding: 8px 10px; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface); color: var(--lp-text); font: 12.5px/1.55 inherit; outline: none; resize: vertical; }
.lp-boyAnchorInput::placeholder { color: var(--lp-text-3); opacity: 1; }
.lp-boyAnchorInput:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }

/* Character library, identity bar, view tabs and related chrome */
.lp-miniBtn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; padding: 0 11px; border: 1px solid var(--lp-border); border-radius: 8px; background: var(--lp-surface); color: var(--lp-text-2); font-size: 12px; font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer; }
.lp-miniBtn:hover:not(:disabled) { border-color: var(--lp-border-strong); color: var(--lp-text); }
.lp-miniBtn[data-active="true"] { background: var(--lp-blue-soft); border-color: var(--lp-blue-soft-border); color: var(--lp-blue); }
.lp-miniBtn:disabled { opacity: .55; cursor: not-allowed; }
.lp-miniPrimary { background: var(--lp-blue-soft); border-color: var(--lp-blue-soft-border); color: var(--lp-blue); }
.lp-viewTabs { display: inline-flex; align-items: center; gap: 3px; padding: 3px; margin-left: 2px; border-radius: 10px; background: var(--lp-surface-3); }
.lp-viewTabs .lp-miniBtn { min-height: 30px; padding: 0 12px; border-color: transparent; border-radius: 8px; background: transparent; font-size: 12.5px; }
.lp-viewTabs .lp-miniBtn:hover:not(:disabled) { background: rgba(16, 24, 40, .04); }
.lp-viewTabs .lp-miniBtn[data-active="true"] { background: var(--lp-surface); border-color: var(--lp-border); color: var(--lp-text); box-shadow: var(--lp-shadow-sm); }
.lp-charTools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.lp-charTools .lp-charSearch { flex: 1 1 280px; min-width: 220px; max-width: none; margin: 0; }
.lp-charSelect { height: 38px; max-width: 220px; min-width: 130px; padding: 0 10px; border: 1px solid var(--lp-border); border-radius: 9px; background: var(--lp-surface); color: var(--lp-text); font-size: 12.5px; outline: none; cursor: pointer; }
.lp-charSelect:hover { border-color: var(--lp-border-strong); }
.lp-charSelect:focus { border-color: var(--lp-blue); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-blue) 16%, transparent); }
.lp-charFilters { margin-bottom: 12px; }
.lp-charFilters .lp-count { margin-left: 4px; }
.lp-charGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px; }
.lp-charCard { position: relative; display: flex; min-width: 0; border: 1px solid var(--lp-border); border-radius: 12px; background: var(--lp-surface); box-shadow: var(--lp-shadow-sm); transition: border-color .15s ease, box-shadow .15s ease; }
.lp-charCard:hover { border-color: var(--lp-border-strong); box-shadow: var(--lp-shadow-md); }
.lp-charCard[data-selected="true"] { border-color: var(--lp-blue); box-shadow: 0 0 0 1px var(--lp-blue); }
.lp-charPick { flex: 1; display: flex; align-items: center; gap: 12px; min-width: 0; padding: 10px 48px 10px 10px; border: 0; border-radius: 12px; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.lp-charThumb { flex: none; width: 64px; height: 80px; overflow: hidden; border: 1px solid var(--lp-border); border-radius: 9px; background: var(--lp-surface-3); }
.lp-charThumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.lp-charInfo { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.lp-charZh { color: var(--lp-text); font-size: 13.5px; font-weight: 650; line-height: 1.4; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lp-charEn { color: var(--lp-text-2); font-size: 11.5px; line-height: 1.4; overflow-wrap: anywhere; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-charWork { color: var(--lp-text-3); font-size: 11px; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-charBadges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.lp-badge { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border: 1px solid transparent; border-radius: 999px; font-size: 10.5px; font-weight: 600; line-height: 1; white-space: nowrap; }
.lp-badgeLora { background: var(--lp-blue-soft); border-color: var(--lp-blue-soft-border); color: var(--lp-blue); }
.lp-badgeAnchor { background: var(--lp-surface-2); border-color: var(--lp-border); color: var(--lp-text-2); }
.lp-badgeCand { background: var(--lp-warning-bg); border-color: var(--lp-warning-border); color: var(--lp-warning); }
.lp-badgeWeak { background: var(--lp-surface-2); border-color: var(--lp-border); color: var(--lp-text-3); }
.lp-charDetailBtn { position: absolute; right: 8px; top: 8px; height: 26px; padding: 0 9px; border: 1px solid var(--lp-border); border-radius: 7px; background: var(--lp-surface); color: var(--lp-text-2); font-size: 11px; font-weight: 600; line-height: 1; cursor: pointer; }
.lp-charDetailBtn:hover { border-color: var(--lp-border-strong); color: var(--lp-text); }
.lp-charMore { display: flex; margin: 12px auto 0; }
.lp-charDetail { margin: 0 0 12px; padding: 14px 16px; border: 1px solid var(--lp-border); border-radius: 12px; background: var(--lp-surface); box-shadow: var(--lp-shadow-sm); }
.lp-charDetailHead { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.lp-charDetailHead strong { color: var(--lp-text); font-size: 13.5px; font-weight: 650; }
.lp-charDetailHead .lp-miniBtn { margin-left: auto; }
.lp-charDetailBody { display: flex; flex-direction: column; gap: 10px; }
.lp-charDetailLabel { margin-bottom: 5px; color: var(--lp-text-3); font-size: 11.5px; font-weight: 600; }
.lp-anchorChips { display: flex; flex-wrap: wrap; gap: 5px; }
.lp-anchorChip { display: inline-flex; align-items: center; min-height: 24px; padding: 0 8px; border: 1px solid var(--lp-border); border-radius: 6px; background: var(--lp-surface-2); color: var(--lp-text-2); font-family: ui-monospace, Consolas, monospace; font-size: 11px; }
.lp-linkRow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 5px 0; border-bottom: 1px solid var(--lp-border); color: var(--lp-text-2); font-size: 12px; line-height: 1.5; }
.lp-linkRow:last-child { border-bottom: 0; }
.lp-linkRow > span { min-width: 0; overflow-wrap: anywhere; }
.lp-identityBar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 0 0 10px; padding: 9px 11px; border: 1px solid var(--lp-border); border-radius: 10px; background: var(--lp-surface-2); }
.lp-identityBar[data-kind="lora"] { background: var(--lp-blue-soft); border-color: var(--lp-blue-soft-border); }
.lp-identityMuted { color: var(--lp-text-3); font-size: 12px; line-height: 1.5; }
.lp-identityMain { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1 1 240px; }
.lp-identityTitle { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; color: var(--lp-text); font-size: 12.5px; font-weight: 650; line-height: 1.45; }
.lp-identityAuto { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border: 1px solid var(--lp-border); border-radius: 999px; background: var(--lp-surface); color: var(--lp-text-3); font-size: 9.5px; font-weight: 700; letter-spacing: .04em; }
.lp-identityDetail { color: var(--lp-text-2); font-size: 11.5px; line-height: 1.5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lp-identityControls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lp-identityModes { display: inline-flex; align-items: center; gap: 3px; padding: 3px; border-radius: 9px; background: var(--lp-surface-3); }
.lp-identityModes .lp-miniBtn { min-height: 26px; padding: 0 9px; border-color: transparent; background: transparent; font-size: 11.5px; }
.lp-identityModes .lp-miniBtn[data-active="true"] { background: var(--lp-surface); border-color: var(--lp-border); color: var(--lp-text); box-shadow: var(--lp-shadow-sm); }
.lp-identityWeight { display: inline-flex; align-items: center; gap: 6px; color: var(--lp-text-2); font-size: 11.5px; white-space: nowrap; }
.lp-identityWeight input { width: 74px; accent-color: var(--lp-blue); }
.lp-identityWeight span { min-width: 26px; color: var(--lp-text); font-weight: 600; font-variant-numeric: tabular-nums; }
.lp-genIdentity { display: flex; align-items: baseline; gap: 4px; flex-wrap: wrap; color: var(--lp-text-2); font-size: 11.5px; line-height: 1.5; }
.lp-genIdentity[data-kind="lora"] { color: var(--lp-blue); }
.lp-genIdentityAnchors { color: var(--lp-text-3); font-size: 11px; overflow: hidden; text-overflow: ellipsis; }
.lp-histBadge { position: absolute; left: 6px; top: 6px; display: inline-flex; align-items: center; height: 19px; padding: 0 6px; border-radius: 5px; background: rgba(16, 24, 40, .72); color: #fff; font-size: 9.5px; font-weight: 600; line-height: 1; }

/* Developer mode: free layout canvas with drag/resize handles */
.lp-devToggle { gap: 6px; }
.lp-devToggle[data-active="true"] { background: var(--lp-blue-soft); border-color: var(--lp-blue-soft-border); color: var(--lp-blue); }
.lp-devBar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 0 0 16px; padding: 10px 14px; border: 1px solid var(--lp-blue-soft-border); border-radius: 12px; background: var(--lp-blue-soft); color: var(--lp-text); }
.lp-devBarText { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; min-width: 0; }
.lp-devBarText strong { color: var(--lp-blue); font-size: 13px; font-weight: 650; white-space: nowrap; }
.lp-devBarText span { color: var(--lp-text-2); font-size: 12px; line-height: 1.5; }
.lp-devBarActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.lp-devBarActions .lp-btn { min-height: 32px; padding: 0 12px; border-radius: 8px; font-size: 12px; }
.lp-workspace[data-layout="custom"] { display: block !important; position: relative; overflow: visible; }
.lp-workspace[data-layout="custom"] > .lp-primary,
.lp-workspace[data-layout="custom"] > .lp-side { display: contents; }
.lp-workspace[data-layout="custom"] > .lp-library { margin-top: 0; }
.lp-workspace[data-layout="custom"] .lp-tagsCard { order: initial; margin: 0; }
.lp-workspace[data-layout="custom"] .lp-generateCard,
.lp-workspace[data-layout="custom"] .lp-tagsCard,
.lp-workspace[data-layout="custom"] .lp-historySection,
.lp-workspace[data-layout="custom"] .lp-outputCard,
.lp-workspace[data-layout="custom"] .lp-mobileCard,
.lp-workspace[data-layout="custom"] .lp-library { margin: 0; }
.lp-workspace[data-layout="custom"] [data-dev-box] { min-width: 0; overflow: auto; }
.lp-workspace[data-layout="custom"] [data-dev-box="tags"] { display: flex; flex-direction: column; overflow: hidden; }
.lp-workspace[data-layout="custom"] [data-dev-box="tags"] .lp-tagsGrid { flex: 1 1 auto; max-height: none; min-height: 0; grid-auto-rows: max-content; align-content: start; }
.lp-workspace[data-layout="custom"] [data-dev-box]::-webkit-scrollbar { width: 8px; height: 8px; }
.lp-devOverlay { position: absolute; inset: 0; z-index: 50; pointer-events: none; }
.lp-devFrame { position: absolute; box-sizing: border-box; border: 1.5px dashed var(--lp-blue); border-radius: 14px; pointer-events: none; }
.lp-devMove { position: absolute; left: 10px; top: -12px; display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 10px; border: 1px solid var(--lp-blue); border-radius: 999px; background: var(--lp-blue); color: var(--lp-on-blue); font-size: 11px; font-weight: 650; line-height: 1; white-space: nowrap; cursor: grab; pointer-events: auto; box-shadow: var(--lp-shadow-sm); touch-action: none; user-select: none; }
.lp-devMove:active { cursor: grabbing; }
.lp-devResize { position: absolute; right: -8px; bottom: -8px; width: 20px; height: 20px; padding: 0; border: 2px solid var(--lp-surface); border-radius: 6px; background: var(--lp-blue); cursor: nwse-resize; pointer-events: auto; box-shadow: var(--lp-shadow-sm); touch-action: none; }
.lp-devResize::after { content: ""; position: absolute; right: 4px; bottom: 4px; width: 7px; height: 7px; border-right: 2px solid var(--lp-on-blue); border-bottom: 2px solid var(--lp-on-blue); }
.lp-workspace[data-dev="true"] .lp-quickBar { display: none !important; }

/* Responsive */
@media (max-width: 1079px) {
  .lp-workspace { display: flex; flex-direction: column; align-items: stretch; gap: 0; }
  .lp-primary, .lp-side, .lp-library { display: contents; }
  .lp-activeSection { order: 1; margin-bottom: 12px; }
  .lp-generateCard:not(.lp-editCard) { order: 2; margin-bottom: 12px; }
  .lp-editCard { order: 3; margin-bottom: 12px; }
  .lp-tagsCard { order: 4; margin-top: 0; margin-bottom: 12px; }
  .lp-library { margin-top: 0; }
  .lp-outputCard { order: 5; margin-bottom: 14px; }
  .lp-historySection { order: 6; margin-bottom: 14px; }
  .lp-library { order: 7; margin-top: 0; }
  .lp-library > * { order: 7; }
  .lp-tagsSearch { flex-basis: 100%; max-width: none; }
  .lp-side { position: static; }
}
@media (min-width: 1080px) {
  .lp-library { margin-top: 16px; }
}
@media (max-width: 760px) {
  .lp-shell { padding: 14px 12px 28px; }
  .lp-subtitle { padding-left: 0; }
  .lp-actions { width: 100%; }
  .lp-actions .lp-btn { flex: 1; }
  .lp-activeGrid { grid-template-columns: 1fr; }
  .lp-activeTile { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
  .lp-activeTop { flex: 1 1 200px; }
  .lp-weightControl { flex: 1 1 100%; padding-left: 44px; }
  .lp-historyGrid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .lp-historySave, .lp-historyDelete { opacity: 1; }
  .lp-cardDelete { opacity: 1; }
  .lp-generateCard { padding: 13px 13px 12px; }
  .lp-generateBtn { width: 100%; }
  .lp-generateActions { align-items: stretch; }
  .lp-viewerBackdrop { padding: 10px; }
  .lp-viewer { flex-direction: column; max-height: 92vh; overflow-y: auto; gap: 10px; padding: 10px; }
  .lp-viewerMedia { flex: 0 0 auto; max-height: 55vh; }
  .lp-viewerImg { max-height: 55vh; }
  .lp-viewerSide { flex: 1 1 auto; flex-basis: auto; overflow: visible; }
  .lp-outputMedia img { max-height: 60vh; }
  .lp-count { width: 100%; padding-left: 2px; }
}
@media (prefers-reduced-motion: reduce) {
  .lp-root *, .lp-root *::before, .lp-root *::after { transition: none !important; animation: none !important; }
  .lp-card:hover:not(:disabled), .lp-historyThumb:hover { transform: none !important; }
}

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
        case 'image':
          return h('svg', props, h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }), h('circle', { cx: 8.5, cy: 9.5, r: 1.6 }), h('path', { d: 'm4 17 5-5 4 4 2.5-2.5L20 17' }));
        case 'download':
          return h('svg', props, h('path', { d: 'M12 3v12' }), h('path', { d: 'm7 10 5 5 5-5' }), h('path', { d: 'M5 21h14' }));
        case 'trash':
          return h('svg', props, h('path', { d: 'M4 7h16' }), h('path', { d: 'M9 7V4.5h6V7' }), h('path', { d: 'm6 7 1 12.5h10L18 7' }), h('path', { d: 'M10 11v5.5M14 11v5.5' }));
        case 'folder':
          return h('svg', props, h('path', { d: 'M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-10Z' }));
        case 'edit':
          return h('svg', props, h('path', { d: 'M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z' }), h('path', { d: 'm13.5 7.5 3 3' }));
        case 'sliders':
          return h('svg', props, h('path', { d: 'M4 7h9M18 7h2M4 17h2M11 17h9' }), h('circle', { cx: 15.5, cy: 7, r: 2.2 }), h('circle', { cx: 8.5, cy: 17, r: 2.2 }));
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
                }, h('span', { className: 'lp-triggerText' }, item.triggers[0])),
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

    const CHAR_PAGE_SIZE = 48;
    // 切到聊天时面板会被卸载：草稿存 localStorage，正在跑的任务/底图存模块内存；
    // 重新挂载时恢复输入、标签、改图对象，并从服务端续上仍在跑的生成/改图。
    const PANEL_MEMORY = { job: null, editJob: null, editSource: null };
    const DRAFT_STORAGE_KEY = 'lu-panel-draft-v1';

    function loadPanelDraft() {
      try {
        const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }

    function identityLabel(identity) {
      if (!identity || typeof identity !== 'object') return '';
      if (identity.kind === 'lora') {
        return (identity.source === 'manual' ? '角色 LoRA · 手动' : '角色 LoRA · 自动')
          + (identity.displayName ? ' · ' + identity.displayName : '')
          + (identity.weight !== null && identity.weight !== undefined ? ' @ ' + formatWeight(identity.weight) : '');
      }
      if (identity.kind === 'prompt') {
        return (identity.source === 'forced-prompt' ? '提示词锚定 · 仅提示词' : '提示词锚定 · 未找到角色 LoRA')
          + (identity.displayName ? ' · ' + identity.displayName : '')
          + '（' + ((identity.anchors || []).length) + ' 项）';
      }
      if (identity.kind === 'none' || identity.kind === 'off') return identity.mode === 'off' ? '角色身份已关闭' : '';
      return '';
    }

    function identityShort(identity) {
      if (!identity || typeof identity !== 'object') return '';
      if (identity.kind === 'lora') return identity.source === 'manual' ? 'LoRA·手动' : 'LoRA·自动';
      if (identity.kind === 'prompt') return identity.source === 'forced-prompt' ? '锚点·强制' : '锚点回退';
      return '';
    }

    function IdentityBar({ identity, resolved, busy, onMode, onWeight, onClearCharacter }) {
      if (!identity || !resolved) return h('div', { className: 'lp-identityBar lp-identityMuted' }, '正在读取角色身份…');
      const modes = [['auto', '自动'], ['prompt', '仅提示词'], ['off', '关闭']];
      const kind = resolved.kind || 'none';
      let title = '未选择角色';
      let detail = '在「角色库」里选一名角色：有角色 LoRA 用 LoRA，没有就用提示词锚定。';
      if (kind === 'lora') {
        title = (resolved.source === 'manual' ? '角色 LoRA · 手动' : '角色 LoRA · 自动') + (resolved.displayName ? ' · ' + resolved.displayName : '');
        detail = (resolved.title || resolved.filename || '') + (resolved.weight !== null && resolved.weight !== undefined ? '  @ ' + formatWeight(resolved.weight) : '')
          + (resolved.source === 'manual' ? '  ·  手动点选的 LoRA 优先；取消该卡片后回到角色库身份' : '');
      } else if (kind === 'prompt') {
        title = (resolved.source === 'forced-prompt' ? '提示词锚定 · 仅提示词' : '提示词锚定 · 未找到角色 LoRA') + (resolved.displayName ? ' · ' + resolved.displayName : '');
        const anchors = Array.isArray(resolved.anchors) ? resolved.anchors : [];
        detail = anchors.length ? anchors.slice(0, 8).join(' · ') + (anchors.length > 8 ? ' …' : '') + '  （共 ' + anchors.length + ' 项）' : '该角色没有可用的锚点数据';
      } else if (resolved.mode === 'off') {
        title = '角色身份已关闭';
        detail = '不指定角色，回到自由生成。';
      } else if (identity.characterId) {
        title = '角色身份 · ' + (resolved.displayName || identity.characterId);
        detail = resolved.reason === 'character-missing' ? '角色已不在角色库里' : '未解析到身份';
      }
      return h('div', { className: 'lp-identityBar', 'data-kind': kind },
        h('div', { className: 'lp-identityMain' },
          h('div', { className: 'lp-identityTitle' },
            h('span', { className: 'lp-identityAuto' }, identity.mode === 'auto' ? 'AUTO' : identity.mode === 'prompt' ? 'PROMPT' : 'OFF'),
            h('span', null, title),
          ),
          h('div', { className: 'lp-identityDetail', title: detail }, detail),
        ),
        h('div', { className: 'lp-identityControls' },
          kind === 'lora' && resolved.source === 'auto'
            ? h('label', { className: 'lp-identityWeight', title: '自动角色 LoRA 权重' }, '权重',
              h('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: Number.isFinite(resolved.weight) ? resolved.weight : 0.85, onChange: (event) => onWeight(Number(event.target.value)) }),
              h('span', null, formatWeight(Number.isFinite(resolved.weight) ? resolved.weight : 0.85)))
            : null,
          h('div', { className: 'lp-identityModes', role: 'group', 'aria-label': '角色身份模式' },
            modes.map(([key, label]) => h('button', { key, type: 'button', className: 'lp-miniBtn', 'data-active': identity.mode === key ? 'true' : 'false', disabled: busy, onClick: () => onMode(key) }, label))),
          identity.characterId ? h('button', { type: 'button', className: 'lp-miniBtn', disabled: busy, onClick: onClearCharacter, title: '清除已选角色' }, '清空角色') : null,
        ),
      );
    }

    function CharacterCard({ item, selected, onSelect, onDetail }) {
      return h('div', { className: 'lp-charCard', 'data-selected': selected ? 'true' : 'false' },
        h('button', { type: 'button', className: 'lp-charPick', onClick: () => onSelect(item) },
          h('span', { className: 'lp-charThumb' }, h('img', { src: item.thumbUrl, alt: item.zh || item.name, loading: 'lazy', draggable: false })),
          h('span', { className: 'lp-charInfo' },
            h('span', { className: 'lp-charZh' }, item.zh || item.name),
            h('span', { className: 'lp-charEn' }, item.name),
            h('span', { className: 'lp-charWork' }, item.work),
            h('span', { className: 'lp-charBadges' },
              item.hasLora ? h('span', { className: 'lp-badge lp-badgeLora' }, 'LoRA' + (item.loraCount > 1 ? ' ×' + item.loraCount : '')) : h('span', { className: 'lp-badge lp-badgeAnchor' }, '锚点 ' + item.anchorCount),
              item.candidateCount > 0 ? h('span', { className: 'lp-badge lp-badgeCand' }, '待确认 LoRA ' + item.candidateCount) : null,
              h('span', { className: 'lp-badge lp-badgeWeak', title: '锚点强度：强 / 中 / 弱' }, item.strength === 'strong' ? '强' : item.strength === 'medium' ? '中' : '弱'),
            ),
          ),
        ),
        h('button', { type: 'button', className: 'lp-charDetailBtn', title: '角色详情 / 锚点 / LoRA 关联', onClick: (event) => { event.stopPropagation(); onDetail(item) } }, '详情'),
      );
    }

    function CharacterDetailPanel({ detail, busy, onClose, onConfirm, onRemove }) {
      if (!detail || !detail.character) return null;
      const c = detail.character;
      return h('div', { className: 'lp-charDetail' },
        h('div', { className: 'lp-charDetailHead' },
          h('strong', null, (c.zh || c.name) + ' · ' + c.name),
          h('span', { className: 'lp-identityMuted' }, c.work + ' · 锚点强度 ' + c.strength),
          h('button', { type: 'button', className: 'lp-miniBtn', onClick: onClose }, '关闭'),
        ),
        h('div', { className: 'lp-charDetailBody' },
          h('div', null,
            h('div', { className: 'lp-charDetailLabel' }, '提示词锚点（无 LoRA 时使用）'),
            h('div', { className: 'lp-anchorChips' }, (detail.anchors || []).map((a) => h('span', { key: a, className: 'lp-anchorChip' }, a)))),
          h('div', null,
            h('div', { className: 'lp-charDetailLabel' }, '已确认角色 LoRA（自动优先使用）'),
            (detail.loras || []).length > 0
              ? detail.loras.map((l) => h('div', { key: l.filename, className: 'lp-linkRow' }, h('span', null, (l.title || l.filename) + ' @ ' + formatWeight(l.weight)), h('button', { type: 'button', className: 'lp-miniBtn', disabled: busy, onClick: () => onRemove(c.id, l.filename) }, '移除')))
              : h('div', { className: 'lp-identityMuted' }, '还没有确认的 LoRA —— 当前走提示词锚定。')),
          h('div', null,
            h('div', { className: 'lp-charDetailLabel' }, '自动候选（确认后才会自动挂载）'),
            (detail.candidates || []).length > 0
              ? detail.candidates.map((l) => h('div', { key: l.filename, className: 'lp-linkRow' }, h('span', null, (l.title || l.filename) + ' @ ' + formatWeight(l.weight)), h('button', { type: 'button', className: 'lp-miniBtn lp-miniPrimary', disabled: busy, onClick: () => onConfirm(c.id, l.filename) }, '确认关联')))
              : h('div', { className: 'lp-identityMuted' }, '没有待确认候选。')),
        ),
      );
    }

    function LoraPanel({ onBack, t }) {
      const initialDraftRef = useRef(null);
      if (initialDraftRef.current === null) initialDraftRef.current = loadPanelDraft();
      const draft0 = initialDraftRef.current;
      const [snapshot, setSnapshot] = useState(null);
      const [loading, setLoading] = useState(true);
      const [refreshing, setRefreshing] = useState(false);
      const [loadError, setLoadError] = useState(null);
      const [notice, setNotice] = useState(null);
      const [query, setQuery] = useState(() => (typeof draft0.query === 'string' ? draft0.query : ''));
      const [tagQuery, setTagQuery] = useState(() => (typeof draft0.tagQuery === 'string' ? draft0.tagQuery : ''));
      const [tagPresets, setTagPresets] = useState(() => {
        try {
          const raw = window.localStorage.getItem('lu-tag-presets');
          const arr = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(arr)) return [];
          return arr.filter((preset) => preset && typeof preset.id === 'string' && typeof preset.name === 'string' && Array.isArray(preset.tagIds)).map((preset) => ({ id: preset.id, name: preset.name, tagIds: preset.tagIds.filter((id) => typeof id === 'string') }));
        } catch { return []; }
      });
      const [presetSelectedId, setPresetSelectedId] = useState('');
      const [presetName, setPresetName] = useState('');
      const [presetMessage, setPresetMessage] = useState(null);
      const [category, setCategory] = useState(() => (typeof draft0.category === 'string' ? draft0.category : 'all'));
      const [busyFile, setBusyFile] = useState(null);
      const [view, setView] = useState(() => (['lora', 'characters'].includes(draft0.view) ? draft0.view : 'lora'));
      const [tagSnapshot, setTagSnapshot] = useState(null);
      const [tagLoading, setTagLoading] = useState(true);
      const [tagRefreshing, setTagRefreshing] = useState(false);
      const [tagLoadError, setTagLoadError] = useState(null);
      const [tagGroup, setTagGroup] = useState(() => (typeof draft0.tagGroup === 'string' ? draft0.tagGroup : '基础'));
      const [requestText, setRequestText] = useState(() => (typeof draft0.requestText === 'string' ? draft0.requestText : ''));
      const [regionalMode, setRegionalMode] = useState(() => (typeof draft0.regionalMode === 'boolean' ? draft0.regionalMode : true));
      const [boyAnchor, setBoyAnchor] = useState(() => { try { return window.localStorage.getItem('lu-boy-anchor') || ''; } catch { return ''; } });
      const [showQuickPrompt, setShowQuickPrompt] = useState(false);
      const [devLayout, setDevLayout] = useState(() => {
        try {
          if (window.localStorage.getItem('lu-dev-layout-version') !== 'layout-v3') {
            window.localStorage.removeItem('lu-dev-layout');
            window.localStorage.removeItem('lu-dev-mode');
            window.localStorage.setItem('lu-dev-layout-version', 'layout-v3');
            return null;
          }
          const raw = window.localStorage.getItem('lu-dev-layout');
          const parsed = raw ? JSON.parse(raw) : null;
          return isCompleteDevLayout(parsed) ? parsed : null;
        } catch { return null; }
      });
      const [devMode, setDevMode] = useState(() => { try { if (window.localStorage.getItem('lu-dev-mode') !== '1') return false; const raw = window.localStorage.getItem('lu-dev-layout'); const parsed = raw ? JSON.parse(raw) : null; return isCompleteDevLayout(parsed); } catch { return false; } });
      const [devResetTick, setDevResetTick] = useState(0);
      const [devActiveId, setDevActiveId] = useState(null);
      const [theme, setTheme] = useState(() => {
        try {
          const saved = window.localStorage.getItem('lu-theme');
          if (saved === 'day' || saved === 'night') return saved;
        } catch {}
        return 'day';
      });
      const [activeTagOwners, setActiveTagOwners] = useState(() => (draft0.activeTagOwners && typeof draft0.activeTagOwners === 'object' && !Array.isArray(draft0.activeTagOwners) ? draft0.activeTagOwners : {}));
      const [job, setJob] = useState(() => PANEL_MEMORY.job || null);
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
      const [editText, setEditText] = useState(() => (typeof draft0.editText === 'string' ? draft0.editText : ''));
      const [editStrength, setEditStrength] = useState(() => (Number.isFinite(draft0.editStrength) ? draft0.editStrength : 0.55));
      const [editSource, setEditSource] = useState(() => PANEL_MEMORY.editSource || null);
      const [editJob, setEditJob] = useState(() => PANEL_MEMORY.editJob || null);
      const [editGenerating, setEditGenerating] = useState(() => Boolean(PANEL_MEMORY.editJob && (PANEL_MEMORY.editJob.status === 'queued' || PANEL_MEMORY.editJob.status === 'running')));
      const [editError, setEditError] = useState(null);
      const [editUploading, setEditUploading] = useState(false);
      const [editDragOver, setEditDragOver] = useState(false);
      const [mobileInfo, setMobileInfo] = useState(null);
      const [identity, setIdentity] = useState(null);
      const [identityResolved, setIdentityResolved] = useState(null);
      const [identityBusy, setIdentityBusy] = useState(false);
      const [charItems, setCharItems] = useState([]);
      const [charTotal, setCharTotal] = useState(0);
      const [charPage, setCharPage] = useState(1);
      const [charWorks, setCharWorks] = useState([]);
      const [charCounts, setCharCounts] = useState(null);
      const [charQuery, setCharQuery] = useState(() => (typeof draft0.charQuery === 'string' ? draft0.charQuery : ''));
      const [charWork, setCharWork] = useState(() => (typeof draft0.charWork === 'string' ? draft0.charWork : ''));
      const [charLora, setCharLora] = useState(() => (typeof draft0.charLora === 'string' ? draft0.charLora : 'all'));
      const [charSort, setCharSort] = useState(() => (typeof draft0.charSort === 'string' ? draft0.charSort : 'pop'));
      const [charLoading, setCharLoading] = useState(false);
      const [charError, setCharError] = useState(null);
      const [charDetail, setCharDetail] = useState(null);
      const [charLinkBusy, setCharLinkBusy] = useState(false);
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
      const workspaceRef = useRef(null);
      const devLayoutRef = useRef(null);
      const devResetDoneRef = useRef(0);

      useEffect(() => {
        try { window.localStorage.setItem('lu-theme', theme); } catch {}
      }, [theme]);
      useEffect(() => {
        try {
          window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
            query, tagQuery, category, view, tagGroup, requestText, regionalMode, activeTagOwners,
            editText, editStrength, charQuery, charWork, charLora, charSort,
          }));
        } catch {}
      }, [query, tagQuery, category, view, tagGroup, requestText, regionalMode, activeTagOwners, editText, editStrength, charQuery, charWork, charLora, charSort]);
      useEffect(() => { PANEL_MEMORY.job = job; }, [job]);
      useEffect(() => { PANEL_MEMORY.editJob = editJob; }, [editJob]);
      useEffect(() => { PANEL_MEMORY.editSource = editSource; }, [editSource]);
      useEffect(() => { devLayoutRef.current = devLayout; }, [devLayout]);
      useEffect(() => {
        if (devMode || devResetTick === 0 || devResetDoneRef.current === devResetTick) return undefined;
        devResetDoneRef.current = devResetTick;
        const timer = window.setTimeout(() => {
          const layout = collectDevLayout();
          if (!layout) { setNotice({ kind: 'error', text: t('devNotReady') }); return; }
          devLayoutRef.current = layout;
          setDevLayout(layout); saveDevLayout(layout); setDevMode(true); persistDevMode(true);
        }, 0);
        return () => window.clearTimeout(timer);
      }, [devResetTick, devMode]);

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

      async function loadIdentity() {
        try {
          const data = await apiRequest('/identity');
          if (!aliveRef.current) return;
          setIdentity(data.identity && typeof data.identity === 'object' ? data.identity : { mode: 'auto', characterId: null, weight: null });
          setIdentityResolved(data.resolved && typeof data.resolved === 'object' ? data.resolved : null);
        } catch {
          if (aliveRef.current) setIdentityResolved(null);
        }
      }

      async function loadCharacters(page = 1, append = false) {
        setCharLoading(true);
        try {
          const params = new URLSearchParams({ page: String(page), pageSize: String(CHAR_PAGE_SIZE), sort: charSort, lora: charLora });
          if (charQuery.trim() !== '') params.set('q', charQuery.trim());
          if (charWork !== '') params.set('work', charWork);
          const data = await apiRequest('/characters?' + params.toString());
          if (!aliveRef.current) return;
          const incoming = Array.isArray(data.items) ? data.items : [];
          setCharItems((previous) => append ? [...previous, ...incoming] : incoming);
          setCharPage(page);
          setCharTotal(typeof data.total === 'number' ? data.total : incoming.length);
          setCharWorks(Array.isArray(data.works) ? data.works : []);
          setCharCounts(data.counts && typeof data.counts === 'object' ? data.counts : null);
          setCharError(data.ok === false ? '角色库尚未导入，请点右上角「刷新」重试。' : null);
        } catch (error) {
          if (aliveRef.current) setCharError(localizeError(error, t));
        } finally {
          if (aliveRef.current) setCharLoading(false);
        }
      }

      useEffect(() => { loadIdentity(); }, []);
      useEffect(() => {
        if (view !== 'characters') return undefined;
        const timer = setTimeout(() => { loadCharacters(1, false); }, 220);
        return () => clearTimeout(timer);
      }, [view, charQuery, charWork, charLora, charSort]);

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
      const normalizedTagQuery = tagQuery.trim().toLowerCase();
      useEffect(() => {
        if (tagPresets.length === 0) { if (presetSelectedId !== '') setPresetSelectedId(''); return; }
        if (!tagPresets.some((preset) => preset.id === presetSelectedId)) setPresetSelectedId(tagPresets[0].id);
      }, [tagPresets, presetSelectedId]);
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
        const terms = normalizedTagQuery === '' ? [] : normalizedTagQuery.split(/\s+/).filter(Boolean);
        return tagItems.filter((tag) => {
          if (terms.length === 0 && tagGroup !== 'all' && tag.group !== tagGroup) return false;
          if (terms.length === 0) return true;
          const haystack = [tag.zh, tag.en, tag.prompt, tag.group, tag.note, tag.id]
            .filter((value) => typeof value === 'string' && value !== '').join('\n').toLowerCase();
          return terms.every((term) => haystack.includes(term));
        });
      }, [tagItems, normalizedTagQuery, tagGroup]);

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
          if (item.slot === 'character') {
            if (deselected) await loadIdentity();
            else { try { await postIdentity({ characterId: null }); } catch {} }
          }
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

      async function postIdentity(patch) {
        const data = await apiRequest('/identity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (aliveRef.current) {
          if (data && data.identity) setIdentity(data.identity);
          if (data && data.resolved) setIdentityResolved(data.resolved);
        }
        return data;
      }

      async function handleIdentityMode(mode) {
        if (identityBusy) return;
        setIdentityBusy(true);
        try { await postIdentity({ mode }); }
        catch (error) { if (aliveRef.current) setNotice({ kind: 'error', text: localizeError(error, t) }); }
        finally { if (aliveRef.current) setIdentityBusy(false); }
      }

      async function handleIdentityWeight(weight) {
        try { await postIdentity({ weight }); }
        catch (error) { if (aliveRef.current) setNotice({ kind: 'error', text: localizeError(error, t) }); }
      }

      async function handleClearCharacter() {
        if (identityBusy) return;
        setIdentityBusy(true);
        try { await postIdentity({ characterId: null }); if (aliveRef.current) setCharDetail(null); }
        catch (error) { if (aliveRef.current) setNotice({ kind: 'error', text: localizeError(error, t) }); }
        finally { if (aliveRef.current) setIdentityBusy(false); }
      }

      async function openCharacterDetail(item) {
        try {
          const data = await apiRequest('/characters/detail?id=' + encodeURIComponent(item.id));
          if (aliveRef.current) setCharDetail(data);
        } catch (error) { if (aliveRef.current) setNotice({ kind: 'error', text: localizeError(error, t) }); }
      }

      async function selectCharacter(item) {
        if (identityBusy || generating) return;
        setIdentityBusy(true);
        setCharError(null);
        try {
          const already = Boolean(identity && identity.characterId === item.id);
          // Explicitly picking a library character clears a stale manual character LoRA
          // so this character's own identity (LoRA if confirmed, else anchors) takes effect.
          if (!already && snapshot && snapshot.active && snapshot.active.character) {
            const filename = snapshot.active.character.filename;
            try {
              const result = await apiRequest('/select', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename }) });
              if (aliveRef.current && result && result.active) {
                setSnapshot((previous) => previous === null ? previous : { ...previous, active: result.active });
              }
            } catch {}
          }
          const patch = already ? { characterId: null } : { characterId: item.id, mode: identity && identity.mode === 'off' ? 'auto' : ((identity && identity.mode) || 'auto') };
          await postIdentity(patch);
          if (aliveRef.current) {
            if (already) setCharDetail(null);
            else {
              try { setCharDetail(await apiRequest('/characters/detail?id=' + encodeURIComponent(item.id))); } catch {}
            }
          }
          loadCharacters(1, false);
        } catch (error) {
          if (aliveRef.current) setNotice({ kind: 'error', text: localizeError(error, t) });
        } finally {
          if (aliveRef.current) setIdentityBusy(false);
        }
      }

      async function handleLinkAction(characterId, filename, action) {
        if (charLinkBusy) return;
        setCharLinkBusy(true);
        try {
          const data = await apiRequest('/characters/links', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ characterId, filename, action }),
          });
          if (!aliveRef.current) return;
          if (data.detail) setCharDetail(data.detail);
          await loadIdentity();
          loadCharacters(1, false);
          setNotice({ kind: 'success', text: action === 'confirm' ? ('已关联角色 LoRA：' + filename) : ('已移除关联：' + filename) });
        } catch (error) {
          if (aliveRef.current) setNotice({ kind: 'error', text: localizeError(error, t) });
        } finally {
          if (aliveRef.current) setCharLinkBusy(false);
        }
      }

      async function refreshCharacterLibrary() {
        try {
          await apiRequest('/characters/refresh', { method: 'POST' });
          await loadIdentity();
          if (view === 'characters') await loadCharacters(1, false);
        } catch (error) {
          if (aliveRef.current) setNotice({ kind: 'error', text: '角色库刷新失败：' + localizeError(error, t) });
        }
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

      // 重挂载后（例如从聊天切回鹿Lu）向服务端确认是否还有正在跑的生图任务，有就恢复显示并继续轮询。
      useEffect(() => {
        let cancelled = false;
        (async () => {
          try {
            const data = await apiRequest('/generate/active');
            if (cancelled || !aliveRef.current) return;
            const activeJob = data && data.job;
            if (activeJob && (activeJob.status === 'queued' || activeJob.status === 'running')) {
              setJob((previous) => (previous && previous.id === activeJob.id && (previous.status === 'done' || previous.status === 'error') ? previous : (previous && previous.id === activeJob.id ? { ...previous, ...activeJob } : activeJob)));
            }
          } catch {}
        })();
        return () => { cancelled = true; };
      }, []);

      // 改图任务同理：组件卸载后 handleStartEdit 的本地循环会停，但服务端还在跑；
      // 只要 editJob 仍是 queued/running，就由这个 effect 接着轮询到完成。
      useEffect(() => {
        if (!editJob || (editJob.status !== 'queued' && editJob.status !== 'running')) return undefined;
        let cancelled = false;
        let timer = null;
        setEditGenerating(true);
        async function pollEdit() {
          try {
            const data = await apiRequest('/generate/status?id=' + encodeURIComponent(editJob.id));
            if (cancelled || !aliveRef.current) return;
            const current = data && data.job;
            if (!current) return;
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
          } catch (error) {
            if (!cancelled && aliveRef.current) {
              setEditGenerating(false);
              setEditError(localizeError(error, t));
              return;
            }
          }
          if (!cancelled) timer = setTimeout(pollEdit, 1200);
        }
        pollEdit();
        return () => { cancelled = true; if (timer) clearTimeout(timer); };
      }, [editJob && editJob.id, editJob && editJob.status, loadHistory, t]);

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
            body: JSON.stringify({ text, regional: false, boyAnchor }),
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

      const subtitle = view === 'characters'
        ? (charCounts ? t('charSubtitle', { total: charCounts.total, lora: charCounts.withLora }) : t('charTitle'))
        : view === 'tags'
        ? (tagSnapshot ? t('tagTotalCount', { total: tagSnapshot.total }) : t('tagHint'))
        : (snapshot ? t('subtitle', { count: snapshot.total }) : t('subtitleBase'));
      const scanning = view === 'characters' ? charLoading : (view === 'tags' ? (tagLoading || tagRefreshing) : (loading || refreshing));
      const refreshDisabled = loading || refreshing || tagLoading || tagRefreshing || busyFile !== null;

      let content;
      if (view === 'characters') {
        content = h(React.Fragment, null,
          h('div', { className: 'lp-charTools' },
            h('div', { className: 'lp-search lp-charSearch', role: 'search' },
              h('span', { className: 'lp-searchIcon' }, h(Icon, { name: 'search', size: 16 })),
              h('input', {
                type: 'text', className: 'lp-searchInput', value: charQuery,
                onChange: (event) => setCharQuery(event.target.value),
                onKeyDown: (event) => { if (event.key === 'Escape' && charQuery !== '') setCharQuery(''); },
                placeholder: t('charSearchPlaceholder'), 'aria-label': t('charSearchLabel'), autoComplete: 'off', spellCheck: false,
              }),
              charQuery !== '' ? h('button', { type: 'button', className: 'lp-clear', onClick: () => setCharQuery(''), title: '清除', 'aria-label': '清除' }, h(Icon, { name: 'x', size: 14 })) : null,
            ),
            h('select', { className: 'lp-charSelect', value: charWork, 'aria-label': '按作品筛选', onChange: (event) => setCharWork(event.target.value) },
              h('option', { value: '' }, '全部作品' + (charWorks.length ? '（' + charWorks.length + '）' : '')),
              charWorks.map((w) => h('option', { key: w.id, value: w.id }, (w.zh || w.id) + '（' + w.count + '）')),
            ),
            h('select', { className: 'lp-charSelect', value: charSort, 'aria-label': '排序', onChange: (event) => setCharSort(event.target.value) },
              h('option', { value: 'pop' }, '按热度'), h('option', { value: 'lora' }, '有 LoRA 优先'), h('option', { value: 'zh' }, '按中文名'), h('option', { value: 'name' }, '按英文名'),
            ),
          ),
          h('div', { className: 'lp-filters lp-charFilters', role: 'group', 'aria-label': '按角色来源筛选' },
            [['all', '全部'], ['lora', '已有角色 LoRA'], ['prompt', '仅提示词锚点'], ['candidates', '待确认 LoRA']].map(([key, label]) => h('button', {
              key, type: 'button', className: 'lp-chip', 'data-active': charLora === key ? 'true' : 'false', 'aria-pressed': charLora === key ? 'true' : 'false',
              onClick: () => setCharLora(key),
            }, label, charCounts ? h('span', { className: 'lp-chipCount' }, String(key === 'all' ? charCounts.total : key === 'lora' ? charCounts.withLora : key === 'prompt' ? charCounts.promptOnly : charCounts.withCandidates || 0)) : null)),
            h('span', { className: 'lp-count' }, charLoading ? '正在加载…' : ('显示 ' + charItems.length + ' / ' + charTotal)),
          ),
          charDetail ? h(CharacterDetailPanel, { detail: charDetail, busy: charLinkBusy, onClose: () => setCharDetail(null), onConfirm: (cid, fn) => handleLinkAction(cid, fn, 'confirm'), onRemove: (cid, fn) => handleLinkAction(cid, fn, 'remove') }) : null,
          charError ? h('div', { className: 'lp-genError', role: 'alert' }, h(Icon, { name: 'warning', size: 16 }), h('span', null, charError)) : null,
          charItems.length === 0 && !charLoading
            ? h('div', { className: 'lp-state', 'data-kind': 'empty' }, h('span', { className: 'lp-stateTitle' }, '没有符合条件的角色'), h('p', { className: 'lp-stateText' }, '换个关键词或清空筛选试试。'))
            : h('div', { className: 'lp-charGrid' }, charItems.map((item) => h(CharacterCard, {
              key: item.id, item, selected: Boolean(identity && identity.characterId === item.id),
              onSelect: selectCharacter, onDetail: openCharacterDetail,
            }))),
          charItems.length < charTotal && !charLoading
            ? h('button', { type: 'button', className: 'lp-btn lp-btnGhost lp-charMore', onClick: () => loadCharacters(charPage + 1, true) }, '加载更多角色（已显示 ' + charItems.length + ' / ' + charTotal + '）')
            : null,
          charLoading && charItems.length === 0 ? h('div', { className: 'lp-identityMuted', style: { padding: '18px 4px' } }, '正在读取角色库…') : null,
        );
      } else if (view === 'tags') {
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
      const toolbarReady = view === 'characters' ? false : (view === 'tags' ? tagSnapshot !== null : snapshot !== null);
      const totalForView = view === 'characters' ? charTotal : (view === 'tags' ? tagItems.length : items.length);
      const shownForView = view === 'characters' ? charItems.length : (view === 'tags' ? visibleTags.length : visibleItems.length);
      const generationImages = job && Array.isArray(job.images) ? job.images : [];
      const generationError = generateError || (job && job.status === 'error' && job.error ? (job.error.message || t('generateErrorTitle')) : null);
      const generationPhase = generating ? ((job && job.phase) || t('generateQueued')) : '';
      const viewerRecord = historyViewer !== null ? (history[historyViewer] || null) : null;
      const viewerImage = viewerRecord && Array.isArray(viewerRecord.images) && viewerRecord.images.length > 0 ? viewerRecord.images[0] : null;
      const jobDone = Boolean(job && job.status === 'done' && generationImages.length > 0);
      const latestRecord = !jobDone && history.length > 0 && history[0].images && history[0].images[0] ? history[0] : null;
      const latestRecordImage = latestRecord ? latestRecord.images[0] : null;
      function savePresets(next) { setTagPresets(next); try { window.localStorage.setItem('lu-tag-presets', JSON.stringify(next)); } catch {} }
      function savePreset() {
        const ids = [...new Set(Object.keys(activeTagOwners).filter((id) => tagItems.some((tag) => tag.id === id)))];
        if (ids.length === 0) { setPresetMessage({ kind: 'error', text: t('presetEmptySelection') }); return; }
        let name = presetName.trim();
        const existingByName = name ? tagPresets.find((preset) => preset.name === name) : null;
        if (!name) {
          let n = tagPresets.length + 1;
          while (tagPresets.some((preset) => preset.name === t('presetDefaultName', { n }))) n += 1;
          name = t('presetDefaultName', { n });
        }
        const existing = existingByName;
        const id = existing ? existing.id : ('p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
        const next = existing
          ? tagPresets.map((preset) => (preset.id === id ? { ...preset, name, tagIds: ids, updatedAt: Date.now() } : preset))
          : [...tagPresets, { id, name, tagIds: ids, updatedAt: Date.now() }];
        savePresets(next);
        setPresetSelectedId(id);
        setPresetName('');
        setPresetMessage({ kind: 'success', text: t(existing ? 'presetUpdated' : 'presetSaved', { name, count: ids.length }) });
      }
      function applyPreset(id) {
        const preset = tagPresets.find((item) => item.id === id);
        if (!preset) { setPresetMessage({ kind: 'error', text: t('presetApplyEmpty') }); return; }
        const tagMap = new Map(tagItems.map((tag) => [tag.id, tag]));
        const tags = preset.tagIds.map((tagId) => tagMap.get(tagId)).filter(Boolean);
        if (tags.length === 0) { setPresetMessage({ kind: 'error', text: t('presetApplyEmpty') }); return; }
        const present = new Set(splitPromptTokens(requestText).map((token) => token.toLowerCase()));
        const owners = { ...activeTagOwners };
        let combinedPrompt = '';
        for (const tag of tags) {
          const added = [];
          for (const token of splitPromptTokens(tag.prompt)) {
            const key = token.toLowerCase();
            if (present.has(key)) continue;
            present.add(key);
            added.push(key);
          }
          if (!Object.prototype.hasOwnProperty.call(owners, tag.id)) owners[tag.id] = added;
          else if (added.length) owners[tag.id] = Array.from(new Set([...(owners[tag.id] || []), ...added]));
          combinedPrompt += (combinedPrompt ? ', ' : '') + tag.prompt;
        }
        setRequestText((current) => appendTagPrompt(current, combinedPrompt));
        setActiveTagOwners(owners);
        setPresetMessage({ kind: 'success', text: t('presetApplied', { name: preset.name, count: tags.length }) });
      }
      function deletePreset(id) {
        const preset = tagPresets.find((item) => item.id === id);
        if (!preset) return;
        const next = tagPresets.filter((item) => item.id !== id);
        savePresets(next);
        setPresetSelectedId(next.length > 0 ? next[0].id : '');
        setPresetMessage({ kind: 'success', text: t('presetDeleted', { name: preset.name }) });
      }
      const devBoxLabels = { active: t('devBoxActive'), generate: t('devBoxGenerate'), edit: t('devBoxEdit'), tags: t('devBoxTags'), output: t('devBoxOutput'), history: t('devBoxHistory'), library: t('devBoxLibrary') };
      function persistDevMode(on) { try { window.localStorage.setItem('lu-dev-mode', on ? '1' : '0'); } catch {} }
      function saveDevLayout(layout) { try { if (layout) window.localStorage.setItem('lu-dev-layout', JSON.stringify(layout)); else window.localStorage.removeItem('lu-dev-layout'); } catch {} }
      function collectDevLayout() {
        const ws = workspaceRef.current;
        if (!ws) return null;
        const wsRect = ws.getBoundingClientRect();
        const out = {};
        for (const id of DEV_BOX_IDS) {
          const el = ws.querySelector('[data-dev-box="' + id + '"]');
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          out[id] = { x: Math.max(0, Math.round(rect.left - wsRect.left)), y: Math.max(0, Math.round(rect.top - wsRect.top)), w: Math.max(200, Math.round(rect.width)), h: Math.max(48, Math.round(rect.height)) };
        }
        return DEV_BOX_IDS.every((id) => out[id]) ? out : null;
      }
      function toggleDevMode() {
        if (devMode) { setDevMode(false); persistDevMode(false); setDevActiveId(null); return; }
        let layout = devLayout;
        if (!isCompleteDevLayout(layout)) {
          layout = collectDevLayout();
          if (!layout) { setNotice({ kind: 'error', text: t('devNotReady') }); return; }
          devLayoutRef.current = layout; setDevLayout(layout); saveDevLayout(layout);
        }
        setDevActiveId(null); setDevMode(true); persistDevMode(true);
      }
      function resetDevLayout() {
        setDevMode(false); setDevLayout(null); devLayoutRef.current = null; setDevActiveId(null); persistDevMode(false); saveDevLayout(null); setDevResetTick((value) => value + 1);
      }
      function devMinSize(id) { return id === 'library' ? { w: 320, h: 160 } : ((id === 'history' || id === 'output' || id === 'tags') ? { w: 220, h: 120 } : { w: 220, h: 56 }); }
      function beginDevDrag(event, id, mode) {
        if (!devLayout || !devLayout[id]) return;
        event.preventDefault(); event.stopPropagation();
        setDevActiveId(id);
        const start = { ...devLayout[id] }; const sx = event.clientX; const sy = event.clientY; const pointerId = event.pointerId;
        const ws = workspaceRef.current; const maxX = ws ? Math.max(0, ws.clientWidth - 80) : 4000;
        const mins = devMinSize(id); const minW = mins.w; const minH = mins.h;
        const onMove = (moveEvent) => {
          if (pointerId !== undefined && moveEvent.pointerId !== pointerId) return;
          const dx = moveEvent.clientX - sx; const dy = moveEvent.clientY - sy;
          setDevLayout((previous) => {
            if (!previous || !previous[id]) return previous;
            const current = previous[id];
            const next = mode === 'move'
              ? { x: Math.min(maxX, Math.max(0, start.x + dx)), y: Math.max(0, start.y + dy) }
              : { w: Math.min(1800, Math.max(minW, start.w + dx)), h: Math.min(2600, Math.max(minH, start.h + dy)) };
            const merged = { ...previous, [id]: { ...current, ...next } };
            devLayoutRef.current = merged;
            return merged;
          });
        };
        const onUp = (upEvent) => {
          if (pointerId !== undefined && upEvent.pointerId !== pointerId) return;
          window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
          saveDevLayout(devLayoutRef.current);
        };
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
      }
      function nudgeDevBox(event, id, mode) {
        const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const dir = directions[event.key]; if (!dir) return;
        event.preventDefault();
        setDevActiveId(id);
        const mins = devMinSize(id);
        const step = event.shiftKey ? 10 : 1;
        setDevLayout((previous) => {
          if (!previous || !previous[id]) return previous;
          const current = previous[id];
          const next = mode === 'move'
            ? { x: Math.max(0, current.x + dir[0] * step), y: Math.max(0, current.y + dir[1] * step) }
            : { w: Math.min(1800, Math.max(mins.w, current.w + dir[0] * step)), h: Math.min(2600, Math.max(mins.h, current.h + dir[1] * step)) };
          const merged = { ...previous, [id]: { ...current, ...next } };
          devLayoutRef.current = merged; saveDevLayout(merged); return merged;
        });
      }
      function devBoxProps(id) {
        const props = { 'data-dev-box': id };
        if (!devLayout || !devLayout[id]) return props;
        const box = devLayout[id];
        return { ...props, style: { position: 'absolute', left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px', zIndex: devMode && id === devActiveId ? 6 : 1 } };
      }
      const devWorkspaceHeight = isCompleteDevLayout(devLayout) ? Math.max(640, ...Object.values(devLayout).map((box) => (box && typeof box.y === 'number' ? box.y + box.h : 0))) + 28 : undefined;
      const devOverlay = devMode && devLayout ? h('div', { className: 'lp-devOverlay' },
        DEV_BOX_IDS.map((id) => {
          const box = devLayout[id];
          if (!box) return null;
          const label = devBoxLabels[id] || id;
          return h('div', { key: id, className: 'lp-devFrame', style: { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' } },
            h('button', { type: 'button', className: 'lp-devMove', onPointerDown: (event) => beginDevDrag(event, id, 'move'), onKeyDown: (event) => nudgeDevBox(event, id, 'move'), 'aria-label': t('devMoveHint') + ' ' + label + ' ' + Math.round(box.w) + '×' + Math.round(box.h), title: t('devMoveHint') + '（方向键微调，Shift 加速）' }, `${label} · ${Math.round(box.w)}×${Math.round(box.h)}`),
            h('button', { type: 'button', className: 'lp-devResize', onPointerDown: (event) => beginDevDrag(event, id, 'resize'), onKeyDown: (event) => nudgeDevBox(event, id, 'resize'), 'aria-label': t('devResizeHint') + ' ' + label, title: t('devResizeHint') + '（方向键微调，Shift 加速）' }),
          );
        }),
      ) : null;
      const tagsPanel = h('section', { className: 'lp-tagsCard', 'aria-label': t('tabTags'), ...devBoxProps('tags') },
        h('div', { className: 'lp-tagsHead' },
          h('div', { className: 'lp-tagsHeading' },
            h('span', { className: 'lp-tagsTitle' }, t('tabTags')),
            h('span', { className: 'lp-tagsCount' }, tagSnapshot ? t('tagTotalCount', { total: tagSnapshot.total }) : ''),
            h('span', { className: 'lp-tagsHint' }, t('tagHint')),
          ),
          h('div', { className: 'lp-tagsSearch' },
            h('span', { className: 'lp-searchIcon' }, h(Icon, { name: 'search', size: 15 })),
            h('input', {
              type: 'text',
              className: 'lp-tagsSearchInput',
              value: tagQuery,
              onChange: (event) => setTagQuery(event.target.value),
              onKeyDown: (event) => { if (event.key === 'Escape' && tagQuery !== '') setTagQuery(''); },
              placeholder: t('tagSearchPlaceholder'),
              'aria-label': t('tagSearchLabel'),
              autoComplete: 'off',
              spellCheck: false,
            }),
            tagQuery !== '' ? h('button', { type: 'button', className: 'lp-clear lp-tagsClear', onClick: () => setTagQuery(''), 'aria-label': t('clearSearch'), title: t('clearSearch') }, h(Icon, { name: 'x', size: 14 })) : null,
          ),
        ),
        h('div', { className: 'lp-presetBar' },
          h('span', { className: 'lp-presetLabel' }, t('presetLabel')),
          h('select', {
            className: 'lp-presetSelect',
            value: presetSelectedId,
            onChange: (event) => { setPresetSelectedId(event.target.value); setPresetMessage(null); },
            'aria-label': t('presetSelectLabel'),
            disabled: tagPresets.length === 0,
          }, tagPresets.length === 0
            ? h('option', { value: '' }, t('presetNone'))
            : tagPresets.map((preset) => h('option', { key: preset.id, value: preset.id }, `${preset.name}（${preset.tagIds.length}）`))),
          h('button', { type: 'button', className: 'lp-btn lp-btnGhost lp-presetBtn lp-presetApply', onClick: () => applyPreset(presetSelectedId), disabled: tagPresets.length === 0, title: t('presetApplyHint') }, t('presetApply')),
          h('span', { className: 'lp-presetDivider', 'aria-hidden': 'true' }),
          h('input', {
            type: 'text',
            className: 'lp-presetNameInput',
            value: presetName,
            maxLength: 30,
            onChange: (event) => { setPresetName(event.target.value); if (presetMessage) setPresetMessage(null); },
            onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); savePreset(); } },
            placeholder: t('presetNamePlaceholder'),
            'aria-label': t('presetNamePlaceholder'),
          }),
          h('button', { type: 'button', className: 'lp-btn lp-btnGhost lp-presetBtn', onClick: savePreset, title: t('presetSaveHint') }, t('presetSave')),
          h('button', { type: 'button', className: 'lp-btn lp-btnGhost lp-presetBtn lp-presetDelete', onClick: () => deletePreset(presetSelectedId), disabled: tagPresets.length === 0, title: t('presetDeleteHint') }, t('presetDelete')),
        ),
        presetMessage ? h('div', { className: 'lp-presetMsg', 'data-kind': presetMessage.kind, role: 'status' }, presetMessage.text) : null,
        tagSnapshot === null && tagLoading
          ? h('div', { className: 'lp-tagsEmpty' }, t('tagsLoading'))
          : (tagLoadError && tagSnapshot === null
            ? h('div', { className: 'lp-tagsEmpty lp-tagsError', role: 'alert' }, t('tagLoadErrorTitle'), ' · ', tagLoadError)
            : (tagItems.length === 0
              ? h('div', { className: 'lp-tagsEmpty' }, t('tagEmptyTitle'))
              : h(React.Fragment, null,
                h('div', { className: 'lp-tagsGroups', role: 'group', 'aria-label': t('tagFilter') },
                  tagGroupKeys.map((key) => {
                    const active = normalizedTagQuery === '' ? tagGroup === key : key === 'all';
                    return h('button', {
                      key,
                      type: 'button',
                      className: 'lp-chip',
                      'data-active': active ? 'true' : 'false',
                      'aria-pressed': active ? 'true' : 'false',
                      onClick: () => { setTagGroup(key); if (tagQuery !== '') setTagQuery(''); },
                    },
                    h('span', null, key === 'all' ? t('category.all') : key),
                    h('span', { className: 'lp-chipCount' }, String(tagGroupCounts[key] || 0)),
                    );
                  }),
                ),
                visibleTags.length === 0
                  ? h('div', { className: 'lp-tagsEmpty' }, t('tagNoResultsTitle'))
                  : h('div', { className: 'lp-tagGrid lp-tagsGrid' },
                    visibleTags.map((tag) => h(TagChip, {
                      key: tag.id,
                      tag,
                      active: Object.prototype.hasOwnProperty.call(activeTagOwners, tag.id),
                      onPick: toggleTag,
                      t,
                    })),
                  ),
              ))),
      );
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
              h('span', { className: 'lp-quickIcon', 'aria-hidden': 'true' }, h(Icon, { name: 'bolt', size: 15 })),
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
                  className: 'lp-btn lp-btnGhost',
                  onClick: () => { loadInventory(true); loadTags(true); loadHistory(); loadMobileInfo(); loadIdentity(); refreshCharacterLibrary(); },
                  disabled: refreshDisabled,
                  'aria-busy': scanning ? 'true' : 'false',
                },
                scanning ? h('span', { className: 'lp-spinner' }) : h(Icon, { name: 'refresh', size: 16 }),
                ((view === 'tags' ? tagRefreshing : refreshing)) ? t('refreshing') : t('refresh'),
                ),
                h('button', {
                  type: 'button',
                  className: 'lp-btn lp-btnGhost lp-devToggle',
                  'data-active': devMode ? 'true' : 'false',
                  'aria-pressed': devMode ? 'true' : 'false',
                  onClick: toggleDevMode,
                  title: t('devHint'),
                }, h(Icon, { name: 'sliders', size: 16 }), t('devMode')),
              ),
            ),
            devMode
              ? h('div', { className: 'lp-devBar', role: 'region', 'aria-label': t('devMode') },
                h('div', { className: 'lp-devBarText' },
                  h('strong', null, t('devMode')),
                  h('span', null, t('devHint')),
                ),
                h('div', { className: 'lp-devBarActions' },
                  h('button', { type: 'button', className: 'lp-btn lp-btnGhost', onClick: resetDevLayout }, t('devReset')),
                  h('button', { type: 'button', className: 'lp-btn lp-btnPrimary', onClick: () => { setDevMode(false); persistDevMode(false); } }, t('devDone')),
                ),
              )
              : null,
            h('div', { className: 'lp-workspace', 'data-dev': devMode ? 'true' : 'false', 'data-layout': isCompleteDevLayout(devLayout) ? 'custom' : 'standard', ref: workspaceRef, style: isCompleteDevLayout(devLayout) ? { height: devWorkspaceHeight } : undefined },
            h('div', { className: 'lp-primary' },
            snapshot !== null
              ? h('section', { className: 'lp-activeSection', 'aria-label': t('activeHeading'), ...devBoxProps('active') },
                h('div', { className: 'lp-activeHead' }, t('activeHeading')),
                h(IdentityBar, {
                  identity, resolved: identityResolved, busy: identityBusy,
                  onMode: handleIdentityMode, onWeight: handleIdentityWeight, onClearCharacter: handleClearCharacter,
                }),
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
            h('section', { className: 'lp-generateCard', 'aria-label': t('generateLabel'), ...devBoxProps('generate') },
              h('div', { className: 'lp-generateHead' },
                h('span', { className: 'lp-generateTitle' }, t('generateButton')),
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
              h('details', { className: 'lp-boyAnchor' },
                h('summary', null,
                  h('span', { className: 'lp-boyAnchorTitle' }, t('boyAnchorLabel')),
                  h('span', { className: 'lp-boyAnchorPreview' }, boyAnchor.trim() || t('boyAnchorDefaultShort')),
                ),
                h('div', { className: 'lp-boyAnchorBody' },
                  h('p', { className: 'lp-boyAnchorHint' }, t('boyAnchorHint')),
                  h('textarea', {
                    className: 'lp-boyAnchorInput',
                    value: boyAnchor,
                    rows: 2,
                    maxLength: 320,
                    onChange: (event) => { const value = event.target.value; setBoyAnchor(value); try { window.localStorage.setItem('lu-boy-anchor', value); } catch {} },
                    placeholder: t('boyAnchorPlaceholder'),
                    'aria-label': t('boyAnchorLabel'),
                    disabled: generating,
                    spellCheck: false,
                  }),
                ),
              ),
              h('div', { className: 'lp-generateActions' },
                h('div', { className: 'lp-generateMetaRow' },
                  h('span', { className: 'lp-regionalNote' }, t('regionalSingleNote')),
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
                generating ? h('span', { className: 'lp-spinner' }) : h(Icon, { name: 'bolt', size: 15 }),
                generating ? t('generatingButton') : t('generateButton'),
                ),
              ),
              generationError
                ? h('div', { className: 'lp-genError', role: 'alert' },
                  h(Icon, { name: 'warning', size: 16 }),
                  h('span', null, generationError),
                )
                : null,
            ),
            tagsPanel,
            ),
            h('div', { className: 'lp-side' },
            h('section', { className: 'lp-outputCard', 'aria-label': t('latestTitle'), ...devBoxProps('output') },
              h('div', { className: 'lp-outputHead' },
                h('span', { className: 't' }, h(Icon, { name: 'image', size: 16 }), t('latestTitle')),
                jobDone
                  ? h('span', { className: 's' }, `${job.width || 768}×${job.height || 1024} · ${job.steps} 步`)
                  : (latestRecord ? h('span', { className: 's' }, t('latestHistoryTag')) : null),
              ),
              jobDone
                ? h(React.Fragment, null,
                  h('div', { className: 'lp-outputMedia' },
                    h('img', {
                      className: 'lp-dragSource',
                      src: generationImages[0].url,
                      alt: t('generateDoneTitle'),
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
                  h('div', { className: 'lp-outputBody' },
                    h('div', { className: 'lp-outputTitle' }, (job.loras || []).map((lora) => `${lora.title || lora.filename} ${formatWeight(lora.weight)}`).join(' · ') || t('generateDoneTitle')),
                    h('div', { className: 'lp-outputMeta' },
                      [
                        identityLabel(job.identity) || null,
                        job.turbo ? 'Turbo' : null,
                        `${job.steps} 步`,
                        `CFG ${formatWeight(job.cfg)}`,
                        job.regional ? t('regionalTag') : (job.heteroGuard ? t('heteroGuardTag') : null),
                        job.scheduler,
                      ].filter(Boolean).join(' · '),
                    ),
                    h('div', { className: 'lp-outputActions' },
                      h('a', {
                        className: 'lp-btn lp-btnGhost lp-genSave',
                        href: generationImages[0].downloadUrl || (generationImages[0].url + '&download=1'),
                        download: generationImages[0].downloadName || '',
                      }, h(Icon, { name: 'download', size: 14 }), t('saveImage')),
                      h('button', {
                        type: 'button',
                        className: 'lp-btn lp-btnGhost',
                        onClick: () => {
                          setEditSource({ kind: 'job', id: job.id, url: generationImages[0].url, filename: generationImages[0].filename || 'generated.png' });
                          setEditJob(null); setEditError(null); setNotice(null);
                          setTimeout(() => { try { if (editSectionRef.current) editSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {} }, 60);
                        },
                      }, h(Icon, { name: 'edit', size: 14 }), t('useForEdit')),
                      h('a', { className: 'lp-btn lp-btnGhost', href: generationImages[0].url, target: '_blank', rel: 'noreferrer' }, t('generateViewFull')),
                    ),
                    job.optimizedText ? h('details', { className: 'lp-outputDetails' }, h('summary', null, t('optimizedPrompt')), h('pre', null, job.optimizedText)) : null,
                    job.prompt ? h('details', { className: 'lp-outputDetails' }, h('summary', null, t('generateDetails')), h('pre', null, job.prompt)) : null,
                  ),
                )
                : (latestRecord
                  ? h(React.Fragment, null,
                    h('div', { className: 'lp-outputMedia' },
                      h('img', { src: latestRecordImage.url, alt: t('latestTitle'), draggable: false }),
                    ),
                    h('div', { className: 'lp-outputBody' },
                      h('div', { className: 'lp-outputTitle' }, formatDateTime(latestRecord.finishedAt || latestRecord.createdAt)),
                      h('div', { className: 'lp-outputMeta' }, [identityLabel(latestRecord.identity), ...(latestRecord.loras || []).map((lora) => lora.title || lora.filename)].filter(Boolean).slice(0, 4).join(' · ') || t('latestHistoryTag')),
                      h('div', { className: 'lp-outputActions' },
                        h('a', { className: 'lp-btn lp-btnGhost lp-genSave', href: latestRecordImage.downloadUrl || (latestRecordImage.url + '&download=1'), download: latestRecordImage.downloadName || '' }, h(Icon, { name: 'download', size: 14 }), t('saveImage')),
                        h('button', { type: 'button', className: 'lp-btn lp-btnGhost', onClick: () => useHistoryImageForEdit(latestRecord, latestRecordImage) }, h(Icon, { name: 'edit', size: 14 }), t('useForEdit')),
                        h('a', { className: 'lp-btn lp-btnGhost', href: latestRecordImage.url, target: '_blank', rel: 'noreferrer' }, t('generateViewFull')),
                      ),
                    ),
                  )
                  : h('div', { className: 'lp-outputEmpty' }, t('latestEmptyHint'))),
            ),
            h('section', {
              ...devBoxProps('edit'),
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
                editGenerating ? h('span', { className: 'lp-spinner' }) : h(Icon, { name: 'sparkles', size: 15 }),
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
                        className: 'lp-btn lp-btnGhost lp-genSave',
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
            h('section', { className: 'lp-historySection', 'aria-label': t('historyTitle'), ...devBoxProps('history') },
              h('div', { className: 'lp-historyHead' },
                h('div', { className: 'lp-historyHeading' },
                  h('span', { className: 'lp-historyTitle' }, h(Icon, { name: 'image', size: 16 }), t('historyTitle')),
                  h('span', { className: 'lp-historyCount' }, t('historyCount', { count: history.length })),
                ),
                h('div', { className: 'lp-historyTools' },
                  h('button', {
                    type: 'button',
                    className: 'lp-btn lp-btnGhost lp-folderBtn',
                    onClick: () => openFolder('output'),
                    title: t('openOutputFolderHint'),
                  }, h(Icon, { name: 'folder', size: 15 }), t('openOutputFolder')),
                  h('button', {
                    type: 'button',
                    className: 'lp-btn lp-btnGhost lp-folderBtn',
                    onClick: () => openFolder('history'),
                    title: t('openHistoryFolderHint'),
                  }, h(Icon, { name: 'folder', size: 15 }), t('openHistoryFolder')),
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
                    }, batchDownloading ? h('span', { className: 'lp-spinner' }) : h(Icon, { name: 'download', size: 14 }), batchDownloading ? t('historyDownloading') : t('historyDownloadSelected')),
                    h('button', {
                      type: 'button',
                      className: 'lp-btn lp-btnGhost lp-bulkBtn lp-bulkDanger',
                      onClick: () => setBatchDeleteOpen(true),
                      disabled: batchDownloading || deletingBatch || deletingHistoryId !== null,
                    }, h(Icon, { name: 'trash', size: 14 }), t('historyDeleteSelected')),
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
                          record.identity ? h('span', { className: 'lp-histBadge' }, identityShort(record.identity)) : null,
                          ),
                          h('button', {
                            type: 'button',
                            className: 'lp-historyDelete',
                            title: t('deleteImage'),
                            'aria-label': t('deleteImage'),
                            onClick: (event) => { event.stopPropagation(); setHistoryDeleteId(record.id); },
                          }, h(Icon, { name: 'trash', size: 14 })),
                          h('a', {
                            className: 'lp-historySave',
                            href: image.downloadUrl || (image.url + '&download=1'),
                            download: image.downloadName || '',
                            title: t('saveImage'),
                            'aria-label': t('saveImage'),
                            onClick: (event) => event.stopPropagation(),
                          }, h(Icon, { name: 'download', size: 14 })),
                          selected ? h('span', { className: 'lp-historyCheck', 'aria-hidden': 'true' }, '✓') : null,
                        );
                      }),
                      ),
                    ))
                : null,
            ),
            ),
            h('div', { className: 'lp-library', ...devBoxProps('library') },
            h('div', { className: 'lp-libraryHead' },
              h('span', { className: 'lp-libraryTitle' }, t('loraLibrary')),
              h('div', { className: 'lp-viewTabs', role: 'tablist', 'aria-label': '鹿Lu 视图' },
                [['lora', 'LoRA'], ['characters', '角色库' + (charCounts ? ' ' + charCounts.total : '')]].map(([key, label]) => h('button', {
                  key, type: 'button', role: 'tab', className: 'lp-miniBtn', 'data-active': view === key ? 'true' : 'false', 'aria-selected': view === key ? 'true' : 'false',
                  onClick: () => switchView(key),
                }, label)),
              ),
              h('span', { className: 'lp-libraryCount' }, snapshot ? t('totalCount', { total: items.length }) : ''),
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
            devOverlay,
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
                    identityLabel(viewerRecord.identity) || null,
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
