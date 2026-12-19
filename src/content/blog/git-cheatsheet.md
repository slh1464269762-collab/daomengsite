---
title: "Git 常用命令速查"
date: 2026-12-12
description: "日常开发里最常用的 Git 命令，按场景整理。"
tags: ["Git", "速查"]
cover: "./images/cover-review.png"
coverAlt: "棕色与暖白色对话气泡组成的代码评审插画"
draft: false
---

## 日常提交

```bash
git status                # 查看当前状态
git add .                 # 暂存所有改动
git commit -m "说明"      # 提交
git push                  # 推送到远程
```

## 分支

```bash
git switch -c feature/x   # 新建并切换分支
git switch main           # 切回主分支
git merge feature/x       # 合并分支
git branch -d feature/x   # 删除已合并的分支
```

## 撤销与回退

```bash
git restore <file>             # 丢弃工作区的修改
git restore --staged <file>    # 取消暂存
git commit --amend             # 修改上一次提交
git revert <commit>            # 生成一个反向提交（安全，适合已推送的）
```

## 临时保存

```bash
git stash          # 暂存当前改动
git stash pop      # 恢复最近一次暂存
```

> 已经推送的提交尽量用 `revert`，不要用 `reset --hard` 改写历史。
