from django.contrib.gis.db.models.functions import Translate
from django.dispatch import receiver

from catalog.signals import height_offset_changed

from . import measurement_math
from .models import FlightPoint, Measurement


@receiver( height_offset_changed )
def move_flight_paths( sender, model, delta, **kwargs ):
	"""A recorded tour looks at the model from where the camera was, so its cameras rise and fall with the model."""
	FlightPoint.objects.filter( path__model = model ).update( position = Translate( 'position', 0, 0, delta ) )


@receiver( height_offset_changed )
def move_measurements( sender, model, delta, **kwargs ):
	"""Everyone's measurements on the model follow it. The results are worked out again from the moved points: lengths
	and areas on the curved Earth change, very slightly, with height."""
	for measurement in Measurement.objects.filter( model = model ):
		points = [ ( lon, lat, height + delta ) for lon, lat, height in measurement_math.measured_points( measurement.geometry ) ]
		measurement.geometry, measurement.results = measurement_math.build_measurement( measurement.kind, points )
		measurement.save( update_fields = [ 'geometry', 'results' ] )
