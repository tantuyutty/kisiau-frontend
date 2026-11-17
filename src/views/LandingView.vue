<template>
  <div class="hero">
    <div class="hero-content">
      <h1 class="hero-title">kisiau</h1>
      <p>把錢存起來！</p>
    </div>
  </div>
</template>

<style>
.hero {
  min-height: 100svh;
  background-color: #ffffff;
  background-image: radial-gradient(rgba(36, 36, 36, 0.15) 1px, transparent 0);
  background-size: 24px 24px;
  background-position:
    0 0,
    12px 12px;
  margin-inline: auto;
  display: grid;
  place-items: center;
}

.hero-content {
  width: fit-content;
  height: fit-content;
  text-align: center;
}

.hero-title {
  font-size: 3.5rem;
  letter-spacing: -0.04em;
  font-weight: 800;
}
</style>
