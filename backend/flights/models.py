from django.db import models

# Create your models here.

from django.db import models


class Flight(models.Model):

    STATUS_CHOICES = [
        ('On Time', 'On Time'),
        ('Delayed', 'Delayed'),
        ('Cancelled', 'Cancelled'),
    ]

    flight_number = models.CharField(max_length=20, unique=True)

    airline = models.CharField(max_length=100)

    departure_airport = models.CharField(max_length=100)

    arrival_airport = models.CharField(max_length=100)

    departure_city = models.CharField(max_length=100)

    arrival_city = models.CharField(max_length=100)

    departure_time = models.DateTimeField()

    arrival_time = models.DateTimeField()

    price = models.DecimalField(max_digits=10, decimal_places=2)

    total_seats = models.PositiveIntegerField()

    available_seats = models.PositiveIntegerField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='On Time'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if self._state.adding:
            self.available_seats = self.total_seats

        super().save(*args, **kwargs)

    def __str__(self):
        return self.flight_number