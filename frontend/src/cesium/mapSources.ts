// The map viewer's base maps: what each one is, which build variable it needs, and where the browser remembers the
// choice. The keys are read at build time from VITE_* variables (see .env.example); a map whose key is missing stays
// listed and is shown disabled in the Change map panel.

export type MapSourceId = 'cesium' | 'osm' | 'esri' | 'carto' | 'bing' | 'google' | 'tianditu'

/** Imagery is draped on the globe; a 3D tiles layer is geometry drawn over it (Google Photorealistic 3D Tiles). */
export type MapSourceKind = 'imagery' | 'tiles'

export interface MapSource {
	id: MapSourceId
	title: string
	kind: MapSourceKind
	/** One line under the name in the panel. */
	note: string
	/** The build variable this map cannot work without, if any. */
	key?: string
}

/** The build variables a map may need: `import.meta.env` in the app, a plain object in tests. */
export interface MapSourceEnv {
	readonly [ name: string ]: unknown
}

/** In toolbar and panel order, Cesium first because it is the default. */
export const MAP_SOURCES: readonly MapSource[] = [
	{ id: 'cesium', title: 'Cesium', kind: 'imagery', note: 'World imagery; the offline map without a token' },
	{ id: 'osm', title: 'OpenStreetMap', kind: 'imagery', note: 'Community map' },
	{ id: 'esri', title: 'Esri', kind: 'imagery', note: 'World Imagery' },
	{ id: 'carto', title: 'CARTO', kind: 'imagery', note: 'Voyager' },
	{ id: 'bing', title: 'Bing', kind: 'imagery', note: 'Aerial imagery', key: 'VITE_BING_MAPS_KEY' },
	{ id: 'google', title: 'Google Photorealistic 3D Tiles', kind: 'tiles', note: '3D buildings, drawn over the base map', key: 'VITE_GOOGLE_MAPS_API_KEY' },
	{ id: 'tianditu', title: 'Tianditu', kind: 'imagery', note: 'Imagery and labels, China', key: 'VITE_TIANDITU_TOKEN' },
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
	const key = mapSource( id ).key
	return !key || envSetting( env, key ) !== ''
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
