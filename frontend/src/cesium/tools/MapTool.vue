<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import IconButton from '@/components/IconButton.vue'
import { mapViewerKey } from '../mapViewer'
import { MAP_GROUPS, MAP_SOURCES, mapSource, mapSourceAvailable, rememberMapSource, type MapSourceId } from '../mapSources'

// Choose the globe's base map, laid out like the other tools: a segmented row of icons per group (as in Labels), the
// chosen map's name and what it is below (as in Measurement). The choice is remembered per browser and applied again
// when the viewer opens.
const ctx = inject( mapViewerKey )!
const chosen = computed( () => mapSource( ctx.maps.current.value ) )
const busy = ref<MapSourceId | null>( null )
const error = ref( '' )

const sources = MAP_SOURCES.map( source => ( { ...source, available: mapSourceAvailable( source.id, import.meta.env ) } ) )
const groups = MAP_GROUPS.map( group => ( { group, sources: sources.filter( s => s.group === group ) } ) ).filter( g => g.sources.length )
const missing = sources.filter( s => !s.available )

// clicks while a map loads are ignored rather than greying the whole row out
async function choose( id: MapSourceId ) {
	if ( busy.value || id === chosen.value.id ) return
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
	<div v-for="g in groups" :key="g.group" class="group">
		<span class="muted small">{{ g.group }}</span>
		<div class="segmented" role="radiogroup" :aria-label="`${ g.group } base maps`">
			<IconButton v-for="s in g.sources" :key="s.id" :icon="s.icon" :label="s.available ? s.title : `${ s.title }: set ${ s.keys?.join( ' or ' ) }`" tip="below"
				:class="{ on: chosen.id === s.id, loading: busy === s.id }" role="radio" :aria-checked="chosen.id === s.id"
				:disabled="!s.available" @click="choose( s.id )" />
		</div>
	</div>
	<div class="mode">
		<strong>{{ chosen.title }}</strong>
		<p class="muted">{{ chosen.note }}</p>
	</div>
	<p v-if="busy" class="hint" role="status">Loading the {{ mapSource( busy ).title }} map…</p>
	<p v-if="error" class="error">{{ error }}</p>
	<p v-if="missing.length" class="hint">
		{{ missing.map( s => s.title ).join( ', ' ) }} {{ missing.length === 1 ? 'is off' : 'are off' }} until the build has its key; see the README.
	</p>
	<p class="hint">Your choice is remembered in this browser.</p>
</template>

<style scoped>
.group { display: flex; flex-direction: column; gap: 4px; }
.segmented :deep(button.loading) { animation: pulse 1s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: 0.45; } }
.mode { display: flex; flex-direction: column; gap: 2px; }
.mode strong { font-size: 14px; font-weight: 600; letter-spacing: -0.224px; }
p { margin: 0; font-size: 14px; }
.small { font-size: 13px; }
.hint { font-size: 13px; color: var(--muted); }
</style>
