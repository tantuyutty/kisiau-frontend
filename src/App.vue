<script setup lang="ts"></script>

<template>
  <RouterView />
</template>

<style>
/* 將全域 margin 與 padding 設為 0，並使用 border-box */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* 移除列表的預設樣式符號 */
ul,
ol {
  list-style: none;
}

/* 移除連結預設底線與顏色 */
a {
  text-decoration: none;
  color: inherit;
}

/* 讓圖片具有響應式基礎 */
img,
picture,
video,
canvas,
svg {
  display: block;
  max-width: 100%;
}

/* 重置表單元素字型與樣式 */
input,
button,
textarea,
select {
  font: inherit;
}

html,
body {
  scrollbar-width: thin;
  scrollbar-color: gray transparent;
}

:root {
  --foreground: #1a1a1a;
  --background: #fdfdfd;
}

body {
  font-family: sans-serif;
}

button {
  cursor: pointer;
}
</style>
