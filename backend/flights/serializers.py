
from rest_framework import serializers
from .models import Flight


# ---------------------------------------
# INDIAN AIRPORTS ONLY
# ---------------------------------------

INDIAN_AIRPORTS = {
    "COK": "Kochi",
    "BLR": "Bengaluru",
    "MAA": "Chennai",
    "BOM": "Mumbai",
    "DEL": "Delhi",
    "HYD": "Hyderabad",
    "CCJ": "Calicut",
    "CNN": "Kannur",
    "TRV": "Trivandrum",
    "GOX": "Goa",
    "PNQ": "Pune",
    "CCU": "Kolkata",
    "AMD": "Ahmedabad",
}


class FlightSerializer(serializers.ModelSerializer):

    class Meta:
        model = Flight
        fields = '__all__'
        read_only_fields = ('available_seats', 'created_at')

    def validate(self, data):

        # ---------------------------------------
        # 1. DOMESTIC AIRPORT VALIDATION
        # ---------------------------------------

        departure_airport = data.get(
            'departure_airport',
            getattr(self.instance, 'departure_airport', None)
        )

        arrival_airport = data.get(
            'arrival_airport',
            getattr(self.instance, 'arrival_airport', None)
        )

        if departure_airport:
            departure_airport = departure_airport.strip().upper()
            data['departure_airport'] = departure_airport

            if departure_airport not in INDIAN_AIRPORTS:
                raise serializers.ValidationError({
                    'departure_airport':
                    'Only Indian airports are allowed.'
                })

        if arrival_airport:
            arrival_airport = arrival_airport.strip().upper()
            data['arrival_airport'] = arrival_airport

            if arrival_airport not in INDIAN_AIRPORTS:
                raise serializers.ValidationError({
                    'arrival_airport':
                    'Only Indian airports are allowed.'
                })

        if (
            departure_airport
            and arrival_airport
            and departure_airport == arrival_airport
        ):
            raise serializers.ValidationError(
                "Departure and arrival airports cannot be the same."
            )

        # ---------------------------------------
        # 2. EXISTING SEAT VALIDATION
        # ---------------------------------------

        total_seats = data.get(
            'total_seats',
            getattr(self.instance, 'total_seats', None)
        )

        available_seats = data.get(
            'available_seats',
            getattr(self.instance, 'available_seats', None)
        )

        departure_time = data.get(
            'departure_time',
            getattr(self.instance, 'departure_time', None)
        )

        arrival_time = data.get(
            'arrival_time',
            getattr(self.instance, 'arrival_time', None)
        )

        price = data.get(
            'price',
            getattr(self.instance, 'price', None)
        )

        if total_seats is not None and available_seats is not None:
            if available_seats > total_seats:
                raise serializers.ValidationError(
                    "Available seats cannot exceed total seats."
                )

        if total_seats is not None and total_seats < 1:
            raise serializers.ValidationError(
                "Total seats must be at least 1."
            )

        if available_seats is not None and available_seats < 0:
            raise serializers.ValidationError(
                "Available seats cannot be negative."
            )

        # ---------------------------------------
        # 3. TIME VALIDATION
        # ---------------------------------------

        if departure_time and arrival_time:
            if arrival_time <= departure_time:
                raise serializers.ValidationError(
                    "Arrival time must be after departure time."
                )

        # ---------------------------------------
        # 4. PRICE VALIDATION
        # ---------------------------------------

        if price is not None and price <= 0:
            raise serializers.ValidationError(
                "Flight price must be greater than zero."
            )

        return data

    # ---------------------------------------
    # 5. CREATE FLIGHT
    # ---------------------------------------

    def create(self, validated_data):

        validated_data['available_seats'] = (
            validated_data['total_seats']
        )

        return super().create(validated_data)
