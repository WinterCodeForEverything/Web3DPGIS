<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { mapViewerKey } from '../mapViewer'
import { mapSource, MAP_SOURCES, mapSourceAvailable, rememberMapSource, type MapSourceId } from '../mapSources'

// Choose the globe's base map; the choice is remembered per browser and applied again when the viewer opens.
const ctx = inject( mapViewerKey )!
const chosen = computed( () => ctx.maps.current.value )
const busy = ref<MapSourceId | null>( null )
const error = ref( '' )

const sources = MAP_SOURCES.map( source => {
	const available = mapSourceAvailable( source.id, import.meta.env )
	return { ...source, available, hint: available ? source.note : `Set ${ source.key } to use it` }
} )

async function choose( id: MapSourceId ) {
	if ( busy.value || id === chosen.value ) return
	busy.value = id
	error.value = ''
	try {
		await ctx.maps.show( id )
		rememberMapSource( window.localStorage, id )
	} catch ( e ) {
		error.value = `Could not show the ${ mapSource( id ).title } map: ${ e instanceof Error ? e.message : e }`
	} finally {
		busy.value = null
	}
}
</script>

<template>
	<p class="muted">The globe's base map. The model is drawn on top.</p>
	<ul class="list">
		<li v-for="s in sources" :key="s.id" :class="{ selected: chosen === s.id }">
			<button class="item" :disabled="busy !== null || !s.available" :aria-pressed="chosen === s.id" @click="choose( s.id )">
				<span>{{ s.title }}</span>
				<span class="muted">{{ s.hint }}</span>
			</button>
			<span v-if="busy === s.id" class="muted">Loading…</span>
		</li>
	</ul>
	<p v-if="error" class="error">{{ error }}</p>
	<p class="muted">Google Photorealistic 3D Tiles is 3D geometry drawn over the base map, not imagery.</p>
</template>
