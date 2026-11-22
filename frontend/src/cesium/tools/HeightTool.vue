<script setup lang="ts">
import { inject, onUnmounted, ref, watch } from 'vue'
import { ApiError } from '@/api/http'
import { modelsApi } from '@/api/models'
import { labelStoreKey } from '@/labels/labelStore'
import { setHeightOffset, mapViewerKey } from '../mapViewer'

// Lift or lower the model to sit correctly on the ground; owners can save the offset. Everything placed on the model
// (labels, measurements, flight paths) is stored in absolute positions, so the server moves it by the same amount; the
// open viewer then reloads the labels and tells the other tools to reload through the context's modelRevision.
const ctx = inject( mapViewerKey )!
const labels = inject( labelStoreKey, null )
const saved = ref( ctx.model.value.height_offset )
const offset = ref( saved.value )
const busy = ref( false )
const error = ref( '' )

watch( offset, value => {
	const tileset = ctx.tileset.value
	if ( !tileset || !Number.isFinite( value ) ) return
	setHeightOffset( tileset, value )
	ctx.viewer.scene.requestRender()
} )

async function save() {
	busy.value = true
	error.value = ''
	try {
		ctx.model.value = await modelsApi.updateModel( ctx.model.value.id, { height_offset: offset.value } )
		saved.value = ctx.model.value.height_offset
		ctx.modelRevision.value++
		if ( labels ) {
			void labels.reload().catch( () =>
				ctx.notify( 'The labels could not be refreshed; reload the page to see them at the new height.', 'error' ) )
		}
		ctx.notify( 'Height saved; labels and measurements moved with the model' )
	} catch ( e ) {
		error.value = e instanceof ApiError ? e.message : String( e )
	} finally {
		busy.value = false
	}
}

function reset() {
	offset.value = saved.value
}

// leaving without saving puts the model back where it was
onUnmounted( () => {
	const tileset = ctx.tileset.value
	if ( tileset && offset.value !== ctx.model.value.height_offset ) {
		setHeightOffset( tileset, ctx.model.value.height_offset )
		ctx.viewer.scene.requestRender()
	}
} )
</script>

<template>
	<label class="field">Height offset (m)
		<input v-model.number="offset" type="number" step="0.1" />
	</label>
	<input v-model.number="offset" type="range" min="-200" max="200" step="0.5" aria-label="Height offset slider" />
	<p v-if="error" class="error">{{ error }}</p>
	<div class="row">
		<button class="small primary" :disabled="busy || offset === ctx.model.value.height_offset" @click="save">Save</button>
		<button class="small" @click="reset">Reset</button>
	</div>
</template>
