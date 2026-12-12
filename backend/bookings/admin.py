from django.contrib import admin

# Register your models here.


from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        'booking_reference',
        'user',
        'flight',
        'number_of_seats',
        'total_price',
        'payment_status',
        'booking_status'
    )

    list_filter = ('payment_status', 'booking_status')

    search_fields = ('booking_reference', 'user__username')