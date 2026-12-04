<template>
  <div class="hero">
    <div class="text-center text-highlighted">
      <h1 class="tracking-tighter text-6xl font-extrabold">kisiau</h1>
      <p>把錢存起來！</p>
    </div>
  </div>
</template>

<style>
.hero {
  min-height: 100svh;
  background-image: radial-gradient(
    color-mix(in srgb, var(--ui-text) 15%, transparent) 1px,
    transparent 0
  );
  background-size: 24px 24px;
  background-position:
    0 0,
    12px 12px;
  margin-inline: auto;
  display: grid;
  place-items: center;
}
</style>
