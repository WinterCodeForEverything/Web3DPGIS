import { describe, expect, it } from 'vitest'
import { ICONS } from '@/icons'
import { DEFAULT_MAP_SOURCE, MAP_GROUPS, MAP_SOURCES, MAP_SOURCE_STORAGE_KEY, mapSource, mapSourceAvailable, mapSourceKeyHint, rememberMapSource, storedMapSource } from './mapSources'

function storage( initial: Record<string, string> = {} ) {
	const data = new Map( Object.entries( initial ) )
	return {
		getItem: ( key: string ) => data.get( key ) ?? null,
		setItem: ( key: string, value: string ) => { data.set( key, value ) },
	}
}

const keys = { VITE_BING_MAPS_KEY: 'bing', VITE_GOOGLE_MAPS_API_KEY: 'google', VITE_TIANDITU_TOKEN: 'tianditu' }

describe( 'map sources', () => {
	it( 'lists the seven maps group by group, Cesium first as the default', () => {
		expect( MAP_SOURCES.map( s => s.id ) ).toEqual( [ 'cesium', 'esri', 'bing', 'tianditu', 'osm', 'carto', 'google' ] )
		expect( MAP_SOURCES[ 0 ].id ).toBe( DEFAULT_MAP_SOURCE )
		const groupOrder = MAP_SOURCES.map( s => MAP_GROUPS.indexOf( s.group ) )
		expect( groupOrder ).toEqual( [ ...groupOrder ].sort() )
	} )

	it( 'gives every map its own icon', () => {
		const icons = MAP_SOURCES.map( s => s.icon )
		expect( new Set( icons ).size ).toBe( icons.length )
		for ( const icon of icons ) expect( ICONS[ icon ] ).toBeTruthy()
	} )

	it( 'needs a key only for the maps that have one', () => {
		expect( mapSourceAvailable( 'cesium', {} ) ).toBe( true )
		expect( mapSourceAvailable( 'osm', {} ) ).toBe( true )
		expect( mapSourceAvailable( 'bing', {} ) ).toBe( false )
		expect( mapSourceAvailable( 'google', { VITE_GOOGLE_MAPS_API_KEY: '  key  ' } ) ).toBe( true )
		expect( mapSourceAvailable( 'tianditu', { VITE_TIANDITU_TOKEN: '   ' } ) ).toBe( false )
		expect( mapSourceAvailable( 'carto', {} ) ).toBe( false )
		expect( mapSourceAvailable( 'carto', { VITE_CARTO_API_KEY: 'key' } ) ).toBe( true )
	} )

	it( 'turns Bing and Google on with the Cesium ion token when their own key is unset', () => {
		const ion = { VITE_CESIUM_ION_TOKEN: 'ion' }
		expect( mapSourceAvailable( 'bing', ion ) ).toBe( true )
		expect( mapSourceAvailable( 'google', ion ) ).toBe( true )
		expect( mapSourceKeyHint( 'google' ) ).toBe( 'VITE_GOOGLE_MAPS_API_KEY or VITE_CESIUM_ION_TOKEN' )
		expect( storedMapSource( storage( { [ MAP_SOURCE_STORAGE_KEY ]: 'google' } ), ion ) ).toBe( 'google' )
		expect( mapSourceAvailable( 'tianditu', ion ) ).toBe( false )
	} )

	it( 'opens on the remembered map when this browser can still load it', () => {
		expect( storedMapSource( storage( { [ MAP_SOURCE_STORAGE_KEY ]: 'osm' } ), {} ) ).toBe( 'osm' )
		expect( storedMapSource( storage( { [ MAP_SOURCE_STORAGE_KEY ]: 'google' } ), {} ) ).toBe( DEFAULT_MAP_SOURCE )
		expect( storedMapSource( storage( { [ MAP_SOURCE_STORAGE_KEY ]: 'google' } ), keys ) ).toBe( 'google' )
	} )

	it( 'falls back to Cesium for an unknown, missing or unreadable choice', () => {
		expect( storedMapSource( storage( { [ MAP_SOURCE_STORAGE_KEY ]: 'moon' } ), {} ) ).toBe( DEFAULT_MAP_SOURCE )
		expect( storedMapSource( storage(), {} ) ).toBe( DEFAULT_MAP_SOURCE )
		expect( storedMapSource( undefined, {} ) ).toBe( DEFAULT_MAP_SOURCE )
		const blocked = { getItem: () => { throw new Error( 'blocked' ) }, setItem: () => { throw new Error( 'blocked' ) } }
		expect( storedMapSource( blocked, {} ) ).toBe( DEFAULT_MAP_SOURCE )
		expect( () => rememberMapSource( blocked, 'osm' ) ).not.toThrow()
	} )

	it( 'remembers the choice', () => {
		const s = storage()
		rememberMapSource( s, 'esri' )
		expect( s.getItem( MAP_SOURCE_STORAGE_KEY ) ).toBe( 'esri' )
		expect( mapSource( 'esri' ).title ).toBe( 'Esri' )
	} )
} )
