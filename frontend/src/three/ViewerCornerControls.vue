<script setup lang="ts">
import IconButton from '@/components/IconButton.vue'

// The round buttons in the bottom-right corner, in the same column as the map viewer's: Reset view above Full screen.
// Cesium's own full-screen button is 36 px round at right 12 px / bottom 30 px, so both line up with it.
defineProps<{ resetView: () => void; fullscreen: boolean; toggleFullscreen: () => void }>()
</script>

<template>
	<div class="corner" aria-label="View">
		<IconButton class="round frost" icon="resetView" label="Reset view" tip="left" @click="resetView" />
		<IconButton class="round frost" :icon="fullscreen ? 'exitFullscreen' : 'fullscreen'" :label="fullscreen ? 'Exit full screen' : 'Full screen'" tip="left" @click="toggleFullscreen" />
	</div>
</template>

<style scoped>
.corner { position: absolute; right: 12px; bottom: 30px; z-index: 3; display: flex; flex-direction: column; gap: 8px; }
.corner .round { width: 36px; height: 36px; border: none; border-radius: 50%; }
/* the same hover as Cesium's buttons below and beside them */
.corner .round:hover { background: var(--ds-primary); }
.corner .round :deep(svg) { width: 22px; height: 22px; }
</style>
