
import os
import django
from datetime import datetime, timedelta

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from flights.models import Flight
from django.utils import timezone
from django.db.models import Q


# All 12 domestic airports from Home.jsx
indian_airports = [
    ("COK", "Kochi"),
    ("BLR", "Bangalore"),
    ("MAA", "Chennai"),
    ("BOM", "Mumbai"),
    ("DEL", "Delhi"),
    ("HYD", "Hyderabad"),
    ("CCJ", "Calicut"),
    ("CNN", "Kannur"),
    ("TRV", "Trivandrum"),
    ("GOX", "Goa"),
    ("PNQ", "Pune"),
    ("CCU", "Kolkata"),
]


# Domestic airlines for demonstration data
airlines = [
    "Air India",
    "IndiGo",
    "Air India Express",
    "Akasa Air",
    "SpiceJet",
]


# Keep only flights where BOTH airports are domestic.
domestic_codes = [airport[0] for airport in indian_airports]

deleted_count, _ = Flight.objects.filter(
    ~Q(departure_airport__in=domestic_codes) |
    ~Q(arrival_airport__in=domestic_codes)
).delete()


today = timezone.localdate()
current_tz = timezone.get_current_timezone()

existing_numbers = set(
    Flight.objects.values_list("flight_number", flat=True)
)

new_flights = []

flight_index = 1


# Generate every possible one-way route.
# Example: COK -> BLR and BLR -> COK are separate routes.
routes = []

for origin in indian_airports:
    for destination in indian_airports:
        if origin[0] != destination[0]:
            routes.append((origin, destination))


# Generate two flights per route on two different dates.
for route_index, (origin, destination) in enumerate(routes):

    origin_code, origin_city = origin
    destination_code, destination_city = destination

    for day_offset in [1, 2]:

        flight_number = f"DOM{flight_index:04d}"
        flight_index += 1

        # Avoid duplicate flight numbers.
        if flight_number in existing_numbers:
            continue

        departure_date = today + timedelta(days=day_offset)

        departure_hour = 6 + (
            (route_index + day_offset * 3) % 14
        )

        departure_minute = (
            route_index * 7 + day_offset * 15
        ) % 60

        departure_datetime = timezone.make_aware(
            datetime.combine(
                departure_date,
                datetime.min.time()
            ) + timedelta(
                hours=departure_hour,
                minutes=departure_minute
            ),
            current_tz
        )

        # Sample domestic flight duration: 1 to 3 hours.
        duration_hours = 1 + (route_index % 3)
        duration_minutes = (route_index * 11) % 60

        arrival_datetime = departure_datetime + timedelta(
            hours=duration_hours,
            minutes=duration_minutes
        )

        total_seats = 120 + (route_index % 81)

        price = 2500 + (
            (route_index * 137 + day_offset * 250) % 6000
        )

        new_flights.append(
            Flight(
                flight_number=flight_number,
                airline=airlines[
                    (route_index + day_offset) % len(airlines)
                ],
                departure_airport=origin_code,
                arrival_airport=destination_code,
                departure_city=origin_city,
                arrival_city=destination_city,
                departure_time=departure_datetime,
                arrival_time=arrival_datetime,
                price=price,
                total_seats=total_seats,
                available_seats=total_seats,
                status="On Time",
            )
        )

        existing_numbers.add(flight_number)


# Save generated flights to the database.
if new_flights:
    Flight.objects.bulk_create(new_flights)


print("--------------------------------------")
print("INTERNATIONAL FLIGHTS REMOVED:", deleted_count)
print("NEW DOMESTIC FLIGHTS ADDED:", len(new_flights))
print("TOTAL FLIGHTS IN DATABASE:", Flight.objects.count())
print("DOMESTIC AIRPORTS:", len(indian_airports))
print("DOMESTIC ONE-WAY ROUTES:", len(routes))
print("--------------------------------------")
