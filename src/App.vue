<script setup lang="ts"></script>

<template>
  <UApp>
    <RouterView />
  </UApp>
</template>

<style>
@font-face {
  font-family: "LINE Seed TW";
  src: url("/fonts/line-seed-tw/LINESeedTW_OTF_Rg.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "LINE Seed TW";
  src: url("/fonts/line-seed-tw/LINESeedTW_OTF_Bd.woff2") format("woff2");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "LINE Seed TW";
  src: url("/fonts/line-seed-tw/LINESeedTW_OTF_Eb.woff2") format("woff2");
  font-weight: 800;
  font-style: normal;
  font-display: swap;
}

html,
body {
  scrollbar-width: thin;
  scrollbar-color: gray transparent;
}

body {
  font-family: "LINE Seed TW", sans-serif;
}

button {
  cursor: pointer;
}
</style>
