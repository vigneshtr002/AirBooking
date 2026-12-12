from django.db import models
from django.conf import settings
from flights.models import Flight
import uuid


def generate_booking_reference():
    return 'AIR' + uuid.uuid4().hex[:8].upper()


class Booking(models.Model):

    PAYMENT_CHOICES = [
        ('Pending', 'Pending'),
        ('Paid', 'Paid'),
        ('Failed', 'Failed'),
        ('Refund Pending', 'Refund Pending'),
        ('Refunded', 'Refunded'),
    ]

    BOOKING_CHOICES = [
        ('Pending Payment', 'Pending Payment'),
        ('Confirmed', 'Confirmed'),
        ('Cancelled', 'Cancelled'),
        ('Expired', 'Expired'),
        ('Completed', 'Completed'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings'
    )

    flight = models.ForeignKey(
        Flight,
        on_delete=models.PROTECT,
        related_name='bookings'
    )

    booking_reference = models.CharField(
        max_length=20,
        unique=True,
        default=generate_booking_reference
    )

    number_of_seats = models.PositiveIntegerField(default=1)

    total_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=20, blank=True)

    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_CHOICES,
        default='Pending'
    )

    booking_status = models.CharField(
        max_length=20,
        choices=BOOKING_CHOICES,
        default='Pending Payment'
    )

    booking_date = models.DateTimeField(auto_now_add=True)

    payment_expires_at = models.DateTimeField(
        null=True,
        blank=True
    )

    seats_released = models.BooleanField(default=False)

    # Cancellation information
    cancellation_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    refund_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    cancelled_at = models.DateTimeField(
        null=True,
        blank=True
    )

    cancellation_reason = models.TextField(
        blank=True,
        default=''
    )

    def __str__(self):
        return self.booking_reference


class Passenger(models.Model):

    PASSENGER_TYPE_CHOICES = [
        ('Adult', 'Adult'),
        ('Child', 'Child'),
        ('Infant', 'Infant'),
    ]

    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('Other', 'Other'),
    ]

    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='passengers'
    )

    full_name = models.CharField(max_length=150)

    date_of_birth = models.DateField(
        null=True,
        blank=True
    )

    gender = models.CharField(
        max_length=10,
        choices=GENDER_CHOICES
    )

    passenger_type = models.CharField(
        max_length=10,
        choices=PASSENGER_TYPE_CHOICES,
        default='Adult'
    )

    def __str__(self):
        return self.full_name


class Payment(models.Model):

    PAYMENT_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Paid', 'Paid'),
        ('Failed', 'Failed'),
        ('Refund Pending', 'Refund Pending'),
        ('Refunded', 'Refunded'),
    ]

    REFUND_STATUS_CHOICES = [
        ('Not Requested', 'Not Requested'),
        ('Pending', 'Pending'),
        ('Processed', 'Processed'),
        ('Failed', 'Failed'),
    ]

    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name='payment'
    )

    payment_gateway = models.CharField(
        max_length=30,
        default='Razorpay'
    )

    gateway_order_id = models.CharField(
        max_length=100,
        unique=True,
        null=True,
        blank=True
    )

    gateway_payment_id = models.CharField(
        max_length=100,
        unique=True,
        null=True,
        blank=True
    )

    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS_CHOICES,
        default='Pending'
    )

    # Razorpay refund information
    gateway_refund_id = models.CharField(
        max_length=100,
        blank=True,
        default=''
    )

    refund_status = models.CharField(
        max_length=20,
        choices=REFUND_STATUS_CHOICES,
        default='Not Requested'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.booking.booking_reference} - {self.payment_status}"