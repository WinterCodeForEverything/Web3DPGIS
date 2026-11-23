// The map viewer's base maps: what each one is, which build variable it needs, and where the browser remembers the
// choice. The keys are read at build time from VITE_* variables (see .env.example); a map whose key is missing stays
// listed and is shown disabled in the Change map panel.

import type { IconName } from '@/icons'

export type MapSourceId = 'cesium' | 'osm' | 'esri' | 'carto' | 'bing' | 'google' | 'tianditu'

/** Imagery is draped on the globe; a 3D tiles layer is geometry drawn over it (Google Photorealistic 3D Tiles). */
export type MapSourceKind = 'imagery' | 'tiles'

/** The groups the Change map panel lists the maps in, in this order. */
export const MAP_GROUPS = [ 'Imagery', 'Street maps', '3D' ] as const
export type MapGroup = typeof MAP_GROUPS[number]

export interface MapSource {
	id: MapSourceId
	title: string
	kind: MapSourceKind
	group: MapGroup
	icon: IconName
	/** One line under the name in the panel. */
	note: string
	/** The build variables that can switch this map on, in order of preference; none means it always works. */
	keys?: readonly string[]
}

/** The build variables a map may need: `import.meta.env` in the app, a plain object in tests. */
export interface MapSourceEnv {
	readonly [ name: string ]: unknown
}

/** In panel order, group by group; Cesium first because it is the default. */
export const MAP_SOURCES: readonly MapSource[] = [
	{ id: 'cesium', title: 'Cesium', kind: 'imagery', group: 'Imagery', icon: 'globe', note: 'World imagery; the offline Natural Earth map without a token' },
	{ id: 'esri', title: 'Esri', kind: 'imagery', group: 'Imagery', icon: 'satellite', note: 'World Imagery: satellite and aerial photos' },
	{ id: 'bing', title: 'Bing', kind: 'imagery', group: 'Imagery', icon: 'aerial', note: 'Aerial imagery with labels', keys: [ 'VITE_BING_MAPS_KEY', 'VITE_CESIUM_ION_TOKEN' ] },
	{ id: 'tianditu', title: 'Tianditu', kind: 'imagery', group: 'Imagery', icon: 'placeNames', note: 'Imagery with place names, China', keys: [ 'VITE_TIANDITU_TOKEN' ] },
	{ id: 'osm', title: 'OpenStreetMap', kind: 'imagery', group: 'Street maps', icon: 'map', note: 'Community street map' },
	{ id: 'carto', title: 'CARTO', kind: 'imagery', group: 'Street maps', icon: 'road', note: 'Voyager: a light street map', keys: [ 'VITE_CARTO_API_KEY' ] },
	{ id: 'google', title: 'Google Photorealistic 3D Tiles', kind: 'tiles', group: '3D', icon: 'buildings', note: '3D buildings and ground; the model is drawn among them', keys: [ 'VITE_GOOGLE_MAPS_API_KEY', 'VITE_CESIUM_ION_TOKEN' ] },
]

export const DEFAULT_MAP_SOURCE: MapSourceId = 'cesium'

export const MAP_SOURCE_STORAGE_KEY = '3dpgis.map-source'

export function mapSource( id: MapSourceId ): MapSource {
	return MAP_SOURCES.find( s => s.id === id ) ?? MAP_SOURCES[ 0 ]
}

/** A trimmed VITE_* value; empty when the variable is unset. */
export function envSetting( env: MapSourceEnv, name: string ): string {
	return String( env[ name ] ?? '' ).trim()
}

export function mapSourceAvailable( id: MapSourceId, env: MapSourceEnv ): boolean {
	const keys = mapSource( id ).keys
	return !keys || keys.some( key => envSetting( env, key ) !== '' )
}

/** The build variables to name when a map is off, e.g. "VITE_BING_MAPS_KEY or VITE_CESIUM_ION_TOKEN". */
export function mapSourceKeyHint( id: MapSourceId ): string {
	return ( mapSource( id ).keys ?? [] ).join( ' or ' )
}

/** The part of `localStorage` this needs; a fake object in tests. */
export type MapSourceStorage = Pick<Storage, 'getItem' | 'setItem'>

/** The map to open with: the remembered one when this browser can still load it, otherwise Cesium. */
export function storedMapSource( storage: MapSourceStorage | undefined, env: MapSourceEnv ): MapSourceId {
	try {
		const id = storage?.getItem( MAP_SOURCE_STORAGE_KEY )
		if ( id && MAP_SOURCES.some( s => s.id === id ) && mapSourceAvailable( id as MapSourceId, env ) ) return id as MapSourceId
	} catch {
		// storage can be blocked (private mode, a sandboxed page): the default is fine
	}
	return DEFAULT_MAP_SOURCE
}

export function rememberMapSource( storage: MapSourceStorage | undefined, id: MapSourceId ): void {
	try {
		storage?.setItem( MAP_SOURCE_STORAGE_KEY, id )
	} catch {
		// remembering is a convenience, never a requirement
	}
}
