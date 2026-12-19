---
title: "一篇讲清楚 JavaScript 闭包"
date: 2026-12-15
description: "闭包是什么、为什么会产生，以及它在实际开发中的用途与陷阱。"
tags: ["JavaScript", "基础"]
cover: "./images/cover-deep-work.png"
coverAlt: "同心圆与斜线构成的注意力主题抽象插画"
draft: false
---

## 一句话定义

闭包是指：函数能够记住并访问它被创建时所在的作用域，即使这个函数后来在作用域之外执行。

## 最小示例

```js
function createCounter() {
  let count = 0;
  return function () {
    count += 1;
    return count;
  };
}

const counter = createCounter();
counter(); // 1
counter(); // 2
```

`createCounter` 执行完后，`count` 本该被回收，但返回的函数仍在引用它，所以它一直存活。

## 常见用途

- **私有变量**：外部无法直接修改 `count`，只能通过返回的函数操作。
- **函数工厂**：根据参数生成定制化的函数。
- **防抖与节流**：用闭包保存定时器 ID。

## 经典陷阱

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
// 输出 3 3 3
```

`var` 没有块级作用域，三个回调共享同一个 `i`。改成 `let`，每次循环都会创建新的绑定，输出就是 0 1 2。

## 注意

闭包会让被引用的变量一直留在内存里，不再使用时要及时解除引用，避免内存泄漏。
