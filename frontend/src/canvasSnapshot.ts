// A JPEG of a rendered canvas, cropped to the target aspect ratio (cover), e.g. for a model's thumbnail.
export function canvasSnapshot( source: HTMLCanvasElement, width = 640, height = 360 ): Promise<Blob | null> {
	if ( !source.width || !source.height ) return Promise.resolve( null )
	const canvas = document.createElement( 'canvas' )
	canvas.width = width
	canvas.height = height
	const context = canvas.getContext( '2d' )
	if ( !context ) return Promise.resolve( null )
	// cover: fill the card and crop the overflow on the long side
	const scale = Math.max( width / source.width, height / source.height )
	const drawWidth = source.width * scale
	const drawHeight = source.height * scale
	context.drawImage( source, ( width - drawWidth ) / 2, ( height - drawHeight ) / 2, drawWidth, drawHeight )
	return new Promise( resolve => canvas.toBlob( blob => resolve( blob ), 'image/jpeg', 0.85 ) )
}
