# 回默认转场试片

这页是 Fork 专属的验收预览，不会读取会话、不调用解约服务，也不会改变设置页里的真实合约状态。

- `01 / SLAB`：默认皮肤的静态首帧向右撤开，作为对照。
- `02 / COLLAPSE`：四列分别收成蓝色竖线；四列独立延迟，不合成一条中心线。
- `03 / UNIVERSAL RETURN`：不再绑定 CyAc 或任何单一 faction。来源层经过几帧 `LNK_RESTORE`，随后停留在可读的 `WELCOME HOME, USER`，最后扫描进入 `HOME`。
- `04 / QUIET SCAN`：只保留一条细线扫过，适用于偏好减少动态效果的验收。

`03 / UNIVERSAL RETURN` 的验收顺序是：来源 faction 画面 → `LNK_RESTORE`（短暂状态帧）→ `WELCOME HOME, USER`（可读停留）→ `HOME` 结束画面。它只验证视觉语言，不调用真实签约、解约或 workspace 切换；未来接入真实控制器时，来源 faction 只作为输入，不应写死为 CyAc。


打开 `return.html` 后，顶部按钮切换当前试片，`重播` 会创建新的媒体片段以重新播放。页面不把舞台本身当按钮，因此点击画面不会误选 01。`aria-live` 会报告当前选择、播放中和结束状态。

在 `prefers-reduced-motion: reduce` 下，舞台只显示 `HOME` 终帧，试片按钮仍可浏览但不会启动移动层。窄屏使用两列按钮和卡片布局，图片始终保持四列语义。

设置页里的 `02 四柱收束` 和 `03 通用解码归还` 采用同一套四柱语义，但只在用户点按时播放一次；不自动循环，也不进入真实转场控制器。构建时只内嵌 `return-link.webp` / `return-home.webp` 两张静态帧，持续动画由 CSS 完成。
