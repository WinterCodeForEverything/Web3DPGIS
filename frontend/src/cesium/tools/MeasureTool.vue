<script setup lang="ts">
import { computed, inject, onUnmounted, provide } from 'vue'
import MeasurePanel from '@/measurements/MeasurePanel.vue'
import { measureHostKey } from '@/measurements/measureHost'
import { mapViewerKey } from '../mapViewer'
import { cesiumMeasureHost } from '../measuring'
import { createSession } from '../toolSession'

// Measuring in the map viewer: the shared panel, drawing into this tool's session so closing the tool cleans up.
const ctx = inject( mapViewerKey )!
const session = createSession( ctx.viewer, 'measure' )
onUnmounted( () => session.destroy() )
provide( measureHostKey, cesiumMeasureHost( ctx, session ) )
// when the model moves (its height offset changed), the panel reloads its saved measurements
const revision = computed( () => ctx.modelRevision.value )
</script>

<template>
	<MeasurePanel :revision="revision" />
</template>
