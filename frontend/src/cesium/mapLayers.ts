// Applies a base map to the Cesium globe. One instance per viewer, so the Change map panel and the start-up restore
// always remove the imagery layer or 3D tileset that the previous choice added.
import * as Cesium from 'cesium'
import { shallowRef } from 'vue'
import { DEFAULT_MAP_SOURCE, envSetting, mapSourceAvailable, mapSourceKeyHint, type MapSourceEnv, type MapSourceId } from './mapSources'

/** The Cesium base map as a layer for the Viewer constructor: Cesium World Imagery with an ion token, else the
 *  offline Natural Earth II map that ships with Cesium. */
export function cesiumBaseLayer( env: MapSourceEnv = import.meta.env, ionToken?: string ): Cesium.ImageryLayer {
	return Cesium.ImageryLayer.fromProviderAsync( cesiumProvider( env, ionToken ) )
}

function offlineProvider(): Promise<Cesium.ImageryProvider> {
	return Cesium.TileMapServiceImageryProvider.fromUrl( Cesium.buildModuleUrl( 'Assets/Textures/NaturalEarthII' ) )
}

async function cesiumProvider( env: MapSourceEnv, ionToken?: string ): Promise<Cesium.ImageryProvider> {
	const token = ( ionToken ?? '' ).trim() || envSetting( env, 'VITE_CESIUM_ION_TOKEN' )
	if ( !token ) return offlineProvider()
	Cesium.Ion.defaultAccessToken = token
	try {
		return await Cesium.IonImageryProvider.fromAssetId( 2 )
	} catch ( e ) {
		// a wrong or expired token, or no internet: the offline map rather than an empty globe
		console.warn( 'Cesium World Imagery could not be loaded; using the offline map.', e )
		return offlineProvider()
	}
}

/** What one map choice adds to the viewer, built before anything on screen is touched. */
interface BuiltMap {
	layers: Cesium.ImageryLayer[]
	tiles: Cesium.Cesium3DTileset | null
}

function discard( built: BuiltMap ) {
	built.layers.forEach( layer => layer.destroy() )
	built.tiles?.destroy()
}

export class MapLayers {
	/** The map on screen; reactive so the panel follows a start-up restore. */
	readonly current = shallowRef<MapSourceId>( DEFAULT_MAP_SOURCE )
	private google: Cesium.Cesium3DTileset | null = null
	// each show() takes a number; when a later one starts while this one loads, the later choice wins
	private request = 0

	constructor( private readonly viewer: Cesium.Viewer, private readonly env: MapSourceEnv = import.meta.env ) {}

	/** Show a base map. Throws when it cannot be built, leaving the map on screen as it was. A call overtaken by a
	 *  later one while loading returns without changing anything. */
	async show( id: MapSourceId ): Promise<void> {
		const request = ++this.request
		if ( id === this.current.value ) return
		if ( !mapSourceAvailable( id, this.env ) ) throw new Error( `set ${ mapSourceKeyHint( id ) } to use it` )
		const built = await this.build( id )
		if ( request !== this.request || this.viewer.isDestroyed() ) {
			discard( built )
			return
		}
		if ( built.tiles ) {
			this.removeTiles()
			this.viewer.scene.primitives.add( built.tiles )
			this.google = built.tiles
			// Google's tiles carry their own ground; the plain globe would show through wherever that ground lies below it
			this.viewer.scene.globe.show = false
		} else {
			this.removeTiles()
			this.viewer.imageryLayers.removeAll( true )
			for ( const layer of built.layers ) this.viewer.imageryLayers.add( layer )
		}
		this.current.value = id
		this.viewer.scene.requestRender()
	}

	private async build( id: MapSourceId ): Promise<BuiltMap> {
		if ( id === 'google' ) {
			const key = envSetting( this.env, 'VITE_GOOGLE_MAPS_API_KEY' )
			// without a Google key CesiumJS asks Cesium ion for the same tiles (asset 2275207), which the ion token opens
			if ( !key ) this.useIonToken()
			const tiles = await Cesium.createGooglePhotorealistic3DTileset(
				key ? { key } : {},
				// Google's terms require its attributions on screen
				{ showCreditsOnScreen: true },
			)
			return { layers: [], tiles }
		}
		return { layers: await this.imageryLayers( id ), tiles: null }
	}

	private removeTiles() {
		if ( !this.google ) return
		// the collection destroys primitives it removes (destroyPrimitives), so destroy() must not be called as well
		this.viewer.scene.primitives.remove( this.google )
		this.google = null
		this.viewer.scene.globe.show = true
	}

	private async imageryLayers( id: MapSourceId ): Promise<Cesium.ImageryLayer[]> {
		switch ( id ) {
			case 'cesium':
				return [ new Cesium.ImageryLayer( await cesiumProvider( this.env ) ) ]
			case 'osm':
				return [ new Cesium.ImageryLayer( new Cesium.OpenStreetMapImageryProvider( { url: 'https://tile.openstreetmap.org/' } ) ) ]
			case 'esri':
				return [ new Cesium.ImageryLayer( await Cesium.ArcGisMapServerImageryProvider.fromUrl( 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer' ) ) ]
			case 'carto':
				// CARTO stopped serving these tiles without a key; without one it returns "API KEY REQUIRED" placeholders
				return [ new Cesium.ImageryLayer( new Cesium.UrlTemplateImageryProvider( {
					url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${ encodeURIComponent( envSetting( this.env, 'VITE_CARTO_API_KEY' ) ) }`,
					maximumLevel: 20,
					credit: '© OpenStreetMap contributors © CARTO',
				} ) ) ]
			case 'bing':
				return [ await this.bingLayer() ]
			case 'tianditu':
				return this.tiandituLayers()
			case 'google':
				// a 3D layer, built in build(); it never replaces the imagery
				return []
		}
	}

	/** Bing imagery: the Bing Maps key when the build has one, otherwise Cesium ion's Bing asset, which the ion token opens. */
	private async bingLayer(): Promise<Cesium.ImageryLayer> {
		const key = envSetting( this.env, 'VITE_BING_MAPS_KEY' )
		if ( key ) {
			return new Cesium.ImageryLayer( await Cesium.BingMapsImageryProvider.fromUrl( 'https://dev.virtualearth.net', {
				key,
				mapStyle: Cesium.BingMapsStyle.AERIAL_WITH_LABELS_ON_DEMAND,
			} ) )
		}
		this.useIonToken()
		return new Cesium.ImageryLayer( await Cesium.IonImageryProvider.fromAssetId( 3 ) )
	}

	/** Give Cesium's ion requests the token from the build; it is read by the providers that go through ion. */
	private useIonToken() {
		const token = envSetting( this.env, 'VITE_CESIUM_ION_TOKEN' )
		if ( token ) Cesium.Ion.defaultAccessToken = token
	}

	/** Tianditu serves its imagery and its place names as two layers; without the second one the map has no labels. */
	private tiandituLayers(): Cesium.ImageryLayer[] {
		const token = encodeURIComponent( envSetting( this.env, 'VITE_TIANDITU_TOKEN' ) )
		const layer = ( name: string ) => new Cesium.ImageryLayer( new Cesium.WebMapTileServiceImageryProvider( {
			url: `https://t{s}.tianditu.gov.cn/${ name }_w/wmts?tk=${ token }`,
			layer: name,
			style: 'default',
			format: 'tiles',
			tileMatrixSetID: 'w',
			subdomains: [ '0', '1', '2', '3', '4', '5', '6', '7' ],
			maximumLevel: 18,
			credit: '天地图 Tianditu',
		} ) )
		return [ layer( 'img' ), layer( 'cia' ) ]
	}
}
