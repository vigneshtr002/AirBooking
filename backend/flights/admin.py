from django.contrib import admin

# Register your models here.


from django.contrib import admin
from .models import Flight


@admin.register(Flight)
class FlightAdmin(admin.ModelAdmin):
    list_display = (
        'flight_number',
        'airline',
        'departure_city',
        'arrival_city',
        'price',
        'available_seats',
        'status'
    )

    list_filter = ('status', 'airline')

    search_fields = ('flight_number', 'airline')