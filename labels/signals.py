from django.contrib.gis.db.models.functions import Translate
from django.dispatch import receiver

from catalog.signals import height_offset_changed

from .models import Label


@receiver( height_offset_changed )
def move_labels( sender, model, delta, **kwargs ):
	"""Labels are stored as absolute positions on the model, so they rise and fall with it. Shape sizes (radius, height)
	are relative and stay as they are."""
	Label.objects.filter( model = model ).update(
		position = Translate( 'position', 0, 0, delta ),
		geometry = Translate( 'geometry', 0, 0, delta ),
	)
