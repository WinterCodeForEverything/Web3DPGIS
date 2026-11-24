<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import IconButton from '@/components/IconButton.vue'

// The model viewer's control guide, in the top-right corner like Cesium's navigation help: a round ? button that opens
// Mouse and Touch tabs. The panel's shape and colours are Cesium's; the controls shown are this viewer's OrbitControls,
// which differ from Cesium's (drag with the left button to rotate, right to pan, middle or the wheel to zoom).
const open = ref( false )
const touch = ref( false )
const root = ref<HTMLDivElement>()

// Cesium's illustrations, already copied with its Widgets; using the images keeps the guide looking like Cesium's.
const image = ( name: string ) => `${ import.meta.env.BASE_URL }cesium/Widgets/Images/NavigationHelp/${ name }.svg`

function closeOnOutsidePointer( e: PointerEvent ) {
	if ( open.value && root.value && !root.value.contains( e.target as Node ) ) open.value = false
}

function closeOnEscape( e: KeyboardEvent ) {
	if ( e.key === 'Escape' ) open.value = false
}

onMounted( () => {
	document.addEventListener( 'pointerdown', closeOnOutsidePointer, true )
	document.addEventListener( 'keydown', closeOnEscape )
} )

onBeforeUnmount( () => {
	document.removeEventListener( 'pointerdown', closeOnOutsidePointer, true )
	document.removeEventListener( 'keydown', closeOnEscape )
} )
</script>

<template>
	<div ref="root" class="help">
		<IconButton class="round frost" icon="help" label="Controls" tip="left" :aria-expanded="open" @click="open = !open" />
		<section class="help-panel" :class="{ visible: open }" aria-label="Controls">
			<div class="tabs">
				<button type="button" class="left" :class="{ chosen: !touch }" :aria-pressed="!touch" @click="touch = false">
					<img class="tab-icon" :src="image( 'Mouse' )" alt="" />Mouse
				</button>
				<button type="button" class="right" :class="{ chosen: touch }" :aria-pressed="touch" @click="touch = true">
					<img class="tab-icon" :src="image( 'Touch' )" alt="" />Touch
				</button>
			</div>
			<div v-show="!touch" class="instructions">
				<table>
					<tbody>
						<tr>
							<td><img :src="image( 'MouseRight' )" width="48" height="48" alt="" /></td>
							<td><div class="pan">Pan view</div><div class="details">Right click + drag</div></td>
						</tr>
						<tr>
							<td><img :src="image( 'MouseMiddle' )" width="48" height="48" alt="" /></td>
							<td><div class="zoom">Zoom view</div><div class="details">Mouse wheel scroll, or</div><div class="details">Middle click + drag</div></td>
						</tr>
						<tr>
							<td><img :src="image( 'MouseLeft' )" width="48" height="48" alt="" /></td>
							<td><div class="rotate">Rotate view</div><div class="details">Left click + drag</div></td>
						</tr>
					</tbody>
				</table>
			</div>
			<div v-show="touch" class="instructions touch">
				<table>
					<tbody>
						<tr>
							<td><img :src="image( 'TouchTilt' )" width="70" height="48" alt="" /></td>
							<td><div class="pan">Pan view</div><div class="details">Two finger drag</div></td>
						</tr>
						<tr>
							<td><img :src="image( 'TouchZoom' )" width="70" height="48" alt="" /></td>
							<td><div class="zoom">Zoom view</div><div class="details">Two finger pinch</div></td>
						</tr>
						<tr>
							<td><img :src="image( 'TouchDrag' )" width="70" height="48" alt="" /></td>
							<td><div class="rotate">Rotate view</div><div class="details">One finger drag</div></td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>
	</div>
</template>

<style scoped>
.help { position: absolute; top: 12px; right: 12px; z-index: 5; }
.help .round { width: 36px; height: 36px; border: none; border-radius: 50%; }
.help .round:hover { background: var(--ds-primary); }
.help .round :deep(svg) { width: 22px; height: 22px; }

/* Cesium's navigation-help geometry and colours: a 250 px panel below the button, opening from its top-right corner */
.help-panel { position: absolute; top: 38px; right: 2px; width: 250px; border-radius: 10px;
	visibility: hidden; transform: scale(0.01); transform-origin: 234px -10px;
	transition: visibility 0s 0.25s, transform 0.25s ease-in; }
.help-panel.visible { visibility: visible; transform: scale(1); transition: transform 0.25s ease-out; }

/* the two tabs: Cesium's dark unselected fill, the open one on the panel's grey, rounded top corners */
.tabs { display: flex; }
.tabs button { width: 50%; margin: 0; padding: 4px 0; gap: 0; justify-content: center; border-radius: 0; color: #fff;
	font-size: 14px; background: rgba(0, 0, 0, 0.75); border: 1px solid #444; border-bottom: none; }
.tabs button.left { border-radius: 10px 0 0 0; }
.tabs button.right { border-radius: 0 10px 0 0; border-left: none; }
.tabs button.chosen { background: rgba(38, 38, 38, 0.75); }
.tabs button:hover { border-color: #444; }
.tabs button:hover:not(.chosen) { background: rgba(76, 76, 76, 0.75); }
.tabs button:active:not(:disabled) { transform: none; }
.tab-icon { width: 25px; height: 25px; padding: 5px 1px; vertical-align: middle; box-sizing: content-box; }

.instructions { padding-bottom: 5px; background: rgba(38, 38, 38, 0.75); border: 1px solid #444; border-radius: 0 0 10px 10px; }
.instructions.touch { padding-top: 5px; }
.instructions table { border-collapse: collapse; }
.instructions td { padding: 2px 4px; vertical-align: middle; }
.instructions td:first-child { padding-left: 8px; }
.pan { color: #66ccff; font-weight: bold; font-size: 14px; }
.zoom { color: #65fd00; font-weight: bold; font-size: 14px; }
.rotate { color: #ffd800; font-weight: bold; font-size: 14px; }
.details { color: #fff; font-size: 13px; line-height: 1.35; }
</style>
