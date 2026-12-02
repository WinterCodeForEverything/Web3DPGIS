// A model's thumbnail is the image uploaded with it; when there is none, the owner's first view stores a snapshot of it.
import { modelsApi } from '@/api/models'
import type { Model3D } from '@/api/types'

/**
 * Store a snapshot as the model's thumbnail, when it has none and the viewer's user may edit it. Returns the updated
 * model, or null when nothing was stored. Failures are ignored: the next visit tries again.
 */
export async function saveModelThumbnail( model: Model3D | null, snapshot: () => Promise<Blob | null> ): Promise<Model3D | null> {
	if ( !model || !model.can_edit || model.thumbnail ) return null
	let image: Blob | null = null
	try {
		image = await snapshot()
	} catch {
		return null
	}
	if ( !image ) return null
	try {
		return await modelsApi.setThumbnail( model.id, image )
	} catch {
		return null
	}
}
