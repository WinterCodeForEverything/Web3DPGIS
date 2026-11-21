// Applies a base map to the Cesium globe. One instance per viewer, so the Change map panel and the start-up restore
// always remove the imagery layer or 3D tileset that the previous choice added.
import * as Cesium from 'cesium'
import { shallowRef } from 'vue'
import { DEFAULT_MAP_SOURCE, envSetting, mapSource, mapSourceAvailable, type MapSourceEnv, type MapSourceId } from './mapSources'

/** The Cesium base map as a layer for the Viewer constructor: Cesium World Imagery with an ion token, else the
 *  offline Natural Earth II map that ships with Cesium. */
export function cesiumBaseLayer( env: MapSourceEnv = import.meta.env, ionToken?: string ): Cesium.ImageryLayer {
	return Cesium.ImageryLayer.fromProviderAsync( cesiumProvider( env, ionToken ) )
}

function cesiumProvider( env: MapSourceEnv, ionToken?: string ): Promise<Cesium.ImageryProvider> {
	const token = ( ionToken ?? '' ).trim() || envSetting( env, 'VITE_CESIUM_ION_TOKEN' )
	if ( token ) {
		Cesium.Ion.defaultAccessToken = token
		return Cesium.IonImageryProvider.fromAssetId( 2 )
	}
	return Cesium.TileMapServiceImageryProvider.fromUrl( Cesium.buildModuleUrl( 'Assets/Textures/NaturalEarthII' ) )
}

export class MapLayers {
	/** The map on screen; reactive so the panel follows a start-up restore. */
	readonly current = shallowRef<MapSourceId>( DEFAULT_MAP_SOURCE )
	private google: Cesium.Cesium3DTileset | null = null

	constructor( private readonly viewer: Cesium.Viewer, private readonly env: MapSourceEnv = import.meta.env ) {}

	/** Show a base map. Throws when it cannot be built, leaving the map on screen as it was. */
	async show( id: MapSourceId ): Promise<void> {
		if ( id === this.current.value ) return
		if ( !mapSourceAvailable( id, this.env ) ) throw new Error( `set ${ mapSource( id ).key } to use it` )
		if ( mapSource( id ).kind === 'tiles' ) await this.showTiles()
		else await this.showImagery( id )
		this.current.value = id
		this.viewer.scene.requestRender()
	}

	private async showImagery( id: MapSourceId ) {
		// built before anything is removed, so a provider that fails to load leaves the current map alone
		const layers = await this.imageryLayers( id )
		this.removeTiles()
		this.viewer.imageryLayers.removeAll( true )
		for ( const layer of layers ) this.viewer.imageryLayers.add( layer )
	}

	private async showTiles() {
		const tileset = await Cesium.createGooglePhotorealistic3DTileset( { key: envSetting( this.env, 'VITE_GOOGLE_MAPS_API_KEY' ) } )
		this.removeTiles()
		this.viewer.scene.primitives.add( tileset )
		this.google = tileset
	}

	private removeTiles() {
		if ( !this.google ) return
		this.viewer.scene.primitives.remove( this.google )
		this.google.destroy()
		this.google = null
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
				return [ new Cesium.ImageryLayer( new Cesium.UrlTemplateImageryProvider( {
					url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
					subdomains: [ 'a', 'b', 'c', 'd' ],
					maximumLevel: 20,
					credit: '© OpenStreetMap contributors © CARTO',
				} ) ) ]
			case 'bing':
				return [ new Cesium.ImageryLayer( await Cesium.BingMapsImageryProvider.fromUrl( 'https://dev.virtualearth.net', {
					key: envSetting( this.env, 'VITE_BING_MAPS_KEY' ),
					mapStyle: Cesium.BingMapsStyle.AERIAL,
				} ) ) ]
			case 'tianditu':
				return this.tiandituLayers()
			case 'google':
				// a 3D layer, added by showTiles; it never replaces the imagery
				return []
		}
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
