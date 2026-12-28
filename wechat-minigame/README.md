# 《奇葩滑板冲冲冲》微信小游戏工程

本目录是可直接导入 **微信开发者工具** 的零依赖微信小游戏版本（已按微信小游戏正式提审标准完成纯中文文案合规、完整 48 字《健康游戏忠告》与 `8+` 适龄提示，纯 `wx.*` 原生 API + WebGL1 3D 渲染 + 离屏 Canvas 2D UI 合成）。

## 3 步快速导入测试

1. **下载代码**：将本仓库克隆到本地，或直接在 GitHub 点击 **Code → Download ZIP** 解压。
2. **导入微信开发者工具**：
   - 打开「微信开发者工具」→ 选择 **小游戏** → 点击 **导入**。
   - **目录**选择本文件夹：`wechat-minigame`。
   - **AppID**：
     - 仅在电脑模拟器测试：保持默认测试号（或点击「测试号 / 游客模式」）。
     - 需要手机扫码真机预览或提审发布：填入你在 [微信公众平台](https://mp.weixin.qq.com/) 注册的小游戏 AppID。
3. **运行与真机预览**：
   - 导入后即可在左侧竖屏模拟器（推荐 iPhone 13/14 竖屏 `390×844`）试玩全部 5 大世界、3D 车库、3 种模式与触屏连招。
   - 绑定正式 AppID 后，点击工具栏 **预览** 即可生成二维码，用微信扫码在手机上真机实测。

## 微信小游戏专属适配

- **零 DOM 渲染架构**：`wx.createCanvas()` 主画布运行 WebGL1 3D 场景，离屏 `wx.createCanvas()` 绘制 2D 街机 HUD / 菜单 / 3D 车库面板，通过 WebGL1 全屏四边体叠加合成，兼容 iOS / Android 真机（已做 NPOT 纹理与预乘 Alpha 兼容）。
- **右上角胶囊自动避让**：读取 `wx.getMenuButtonBoundingClientRect()`，顶部功能栏与暂停/音效/录像键自动下移至微信胶囊按钮下方，不遮挡、不误触。
- **原生能力接入**：
  - 存档持久化：`wx.getStorageSync` / `wx.setStorageSync`
  - 多点触控：`wx.onTouchStart` / `wx.onTouchMove` / `wx.onTouchEnd` / `wx.onTouchCancel`
  - 音频合成：`wx.createWebAudioContext`（含切后台自动暂停 `wx.onHide` / 音频打断恢复 `wx.onAudioInterruptionBegin`）
  - 震动反馈：`wx.vibrateShort`
  - 好友转发与朋友圈分享：`wx.showShareMenu` / `wx.onShareAppMessage` / `wx.onShareTimeline`

## 目录结构

```text
wechat-minigame/
├── game.js              # 小游戏入口
├── game.json            # 竖屏与状态栏配置
├── project.config.json  # 微信开发者工具工程配置
└── src/
    ├── platform.js      # wx.* 原生 API 适配层
    ├── world.js         # 5 大 3D 世界、载具建模、程序纹理、音效与 WebGL 引擎
    ├── ui2d.js          # 零 DOM Canvas 2D UI、菜单、3D 车库、HUD 与多点触控按钮
    └── main.js          # 主游戏循环、物理、竞速/计时/无尽模式与 3D 渲染管线
```
