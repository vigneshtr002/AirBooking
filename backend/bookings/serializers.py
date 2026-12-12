from rest_framework import serializers
from .models import Booking, Passenger
from flights.models import Flight


class PassengerSerializer(serializers.ModelSerializer):

    class Meta:
        model = Passenger
        fields = [
            'id',
            'full_name',
            'date_of_birth',
            'gender',
            'passenger_type',
        ]

        read_only_fields = ['id']


class BookingCreateSerializer(serializers.Serializer):

    flight = serializers.PrimaryKeyRelatedField(
        queryset=Flight.objects.all()
    )

    number_of_seats = serializers.IntegerField(min_value=1)

    contact_email = serializers.EmailField()

    contact_phone = serializers.CharField(max_length=20)

    passengers = PassengerSerializer(many=True)

    def validate(self, data):

        if len(data['passengers']) != data['number_of_seats']:
            raise serializers.ValidationError({
                'passengers': 'Passenger count must match the number of seats.'
            })

        flight = data['flight']

        if flight.status == 'Cancelled':
            raise serializers.ValidationError({
                'flight': 'This flight has been cancelled.'
            })

        if data['number_of_seats'] > flight.available_seats:
            raise serializers.ValidationError({
                'number_of_seats': 'Not enough seats available.'
            })

        return data


class BookingSerializer(serializers.ModelSerializer):

    flight_number = serializers.CharField(
        source='flight.flight_number',
        read_only=True
    )

    airline = serializers.CharField(
        source='flight.airline',
        read_only=True
    )

    departure_city = serializers.CharField(
        source='flight.departure_city',
        read_only=True
    )

    arrival_city = serializers.CharField(
        source='flight.arrival_city',
        read_only=True
    )

    departure_airport = serializers.CharField(
        source='flight.departure_airport',
        read_only=True
    )

    arrival_airport = serializers.CharField(
        source='flight.arrival_airport',
        read_only=True
    )

    departure_time = serializers.DateTimeField(
        source='flight.departure_time',
        read_only=True
    )

    arrival_time = serializers.DateTimeField(
        source='flight.arrival_time',
        read_only=True
    )

    flight_status = serializers.CharField(
        source='flight.status',
        read_only=True
    )

    passengers = PassengerSerializer(many=True, read_only=True)

    class Meta:
        model = Booking

        fields = [
            'id',
            'booking_reference',

            'flight',
            'flight_number',
            'airline',
            'departure_city',
            'arrival_city',
            'departure_airport',
            'arrival_airport',
            'departure_time',
            'arrival_time',
            'flight_status',

            'number_of_seats',
            'total_price',

            'contact_email',
            'contact_phone',

            'passengers',

            'payment_status',
            'booking_status',
            'booking_date',

            'cancellation_fee',
            'refund_amount',
            'cancelled_at',
            'cancellation_reason',
        ]

        read_only_fields = fields