from django.db import transaction
from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import Signal, receiver

from core.storage import delete_prefix

from .models import Model3D

# Sent after a model's height_offset changed, inside the same transaction, with `model` and `delta` (metres, new - old).
# Things stored on a model as absolute positions (labels, measurements, flight paths) follow it: each app that owns such
# data connects a receiver in its AppConfig.ready(), since catalog may not import those apps.
height_offset_changed = Signal()


def _tiles_folder_of( tileset_path ):
	"""The folder that holds a model's tiles: tiles/<id>/ for new uploads, Data/<name>/ for 2019 uploads."""
	parts = tileset_path.split( '/' )
	if len( parts ) >= 3 and parts[0] in ( 'tiles', 'Data' ):
		return f'{parts[0]}/{parts[1]}'
	return None


@receiver( post_delete, sender = Model3D )
def delete_model_files( sender, instance, **kwargs ):
	files = [ f for f in ( instance.source_file, instance.thumbnail ) if f ]
	folders = { f'tiles/{instance.pk}' }
	if instance.tileset_path and ( legacy := _tiles_folder_of( instance.tileset_path ) ):
		folders.add( legacy )

	def cleanup():
		for f in files:
			f.storage.delete( f.name )
		for folder in folders:
			delete_prefix( folder )

	# only remove files once the database delete has really happened
	transaction.on_commit( cleanup )


@receiver( pre_save, sender = Model3D )
def remember_height_offset( sender, instance, update_fields = None, raw = False, **kwargs ):
	"""Note the stored height offset before a save that may change it."""
	instance._height_offset_before = None
	if raw or instance.pk is None or ( update_fields is not None and 'height_offset' not in update_fields ):
		return
	stored = Model3D.objects.filter( pk = instance.pk )
	# inside a transaction, hold the row so two height changes at once each move the data by their own difference
	if transaction.get_connection().in_atomic_block:
		stored = stored.select_for_update()
	instance._height_offset_before = stored.values_list( 'height_offset', flat = True ).first()


@receiver( post_save, sender = Model3D )
def announce_height_offset( sender, instance, created = False, raw = False, **kwargs ):
	before = instance.__dict__.pop( '_height_offset_before', None )
	if created or raw or before is None or before == instance.height_offset:
		return
	# everything the receivers move belongs together: on a save outside a transaction (admin, shell) they must not end up
	# half moved; the model API already saves inside one, so there this is just a savepoint
	with transaction.atomic():
		height_offset_changed.send( sender = Model3D, model = instance, delta = instance.height_offset - before )
