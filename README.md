# 整理 AIF-C01 例题题库

一个可直接部署到 GitHub Pages 的静态练习站点，用于复习 AWS Certified AI Practitioner（AIF-C01）。

## 内容与功能

- 100 道原创四选一情景例题，按考试域权重分配：20 / 24 / 28 / 14 / 14。
- 每题答完立即显示正确答案和简明解析。
- 支持随机题、题号跳转、按考试域筛选、收藏和错题筛选。
- 答题记录、收藏和主题偏好仅保存于当前浏览器的本机存储。
- 无构建步骤、无第三方依赖，可直接作为 GitHub Pages 静态站点发布。

## 本地预览

直接用浏览器打开 `index.html` 即可。若需要模拟静态服务器，可使用任意本地静态文件服务器指向项目根目录。

## GitHub Pages 发布

在 GitHub 仓库中依次打开：`Settings` → `Pages` → `Build and deployment`，将 Source 设为 **Deploy from a branch**，选择 `main` 分支与 `/(root)` 目录，然后保存。

GitHub Pages 构建完成后，站点地址通常为：

`https://NoctFei.github.io/aif-c01-example-question-bank/`

## 说明

本题库根据公开考试范围和复习知识点编写，仅作为原创练习材料；不包含 AWS 官方机考原题或官方练习题原文，也不保证替代官方考试指南。
