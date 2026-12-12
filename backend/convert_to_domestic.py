


from flights.models import Flight

from django.db import transaction
from django.core.exceptions import ObjectDoesNotExist
from django.utils import timezone

from datetime import datetime, timedelta


# ---------------------------------------
# 1. INDIAN AIRPORTS
# ---------------------------------------

AIRPORTS = [
    ("COK", "Kochi"),
    ("BLR", "Bengaluru"),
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
    ("AMD", "Ahmedabad"),
]


# ---------------------------------------
# 2. INDIAN AIRLINES
# ---------------------------------------

AIRLINES = [
    ("Air India", "AI"),
    ("IndiGo", "6E"),
    ("Air India Express", "IX"),
    ("Akasa Air", "QP"),
    ("SpiceJet", "SG"),
]


INDIAN_CODES = [airport[0] for airport in AIRPORTS]


# ---------------------------------------
# 3. CHECK RELATED RECORDS
# ---------------------------------------

def has_related_records(flight):

    for relation in flight._meta.related_objects:

        accessor = relation.get_accessor_name()

        try:
            related = getattr(flight, accessor)

        except ObjectDoesNotExist:
            continue

        if relation.one_to_one:
            return True

        if related.exists():
            return True

    return False


# ---------------------------------------
# 4. REMOVE INTERNATIONAL FLIGHTS
# ---------------------------------------

international_flights = list(
    Flight.objects.exclude(
        departure_airport__in=INDIAN_CODES,
        arrival_airport__in=INDIAN_CODES
    )
)

print("--------------------------------")
print("INTERNATIONAL FLIGHT CHECK")
print("--------------------------------")

print(
    "International flights found:",
    len(international_flights)
)


# Never delete a flight that has related records.
booked_flights = [
    flight
    for flight in international_flights
    if has_related_records(flight)
]

if booked_flights:

    print("\nSTOPPED: Some international flights have related records.")

    for flight in booked_flights:
        print(flight.flight_number)

    print(
        "\nNo international flights were deleted. "
        "Resolve these bookings safely before running again."
    )

else:

    with transaction.atomic():

        for flight in international_flights:
            flight.delete()

        print(
            "\nInternational flights deleted:",
            len(international_flights)
        )

        # ---------------------------------------
        # 5. COUNT EXISTING DOMESTIC FLIGHTS
        # ---------------------------------------

        domestic_count = Flight.objects.filter(
            departure_airport__in=INDIAN_CODES,
            arrival_airport__in=INDIAN_CODES
        ).count()

        print("Existing domestic flights:", domestic_count)

        TARGET_FLIGHTS = 200

        flights_to_add = max(
            0,
            TARGET_FLIGHTS - domestic_count
        )

        print("New domestic flights required:", flights_to_add)

        # ---------------------------------------
        # 6. GENERATE DOMESTIC FLIGHTS
        # ---------------------------------------

        existing_numbers = set(
            Flight.objects.values_list(
                "flight_number",
                flat=True
            )
        )

        new_flights = []

        serial = 1001

        for i in range(flights_to_add):

            # Select Indian airports
            origin = AIRPORTS[i % len(AIRPORTS)]

            destination = AIRPORTS[
                (i + 1) % len(AIRPORTS)
            ]

            # Select Indian airline
            airline, airline_code = AIRLINES[
                i % len(AIRLINES)
            ]

            # Generate unique flight number
            while True:

                flight_number = f"{airline_code}{serial}"

                serial += 1

                if flight_number not in existing_numbers:
                    existing_numbers.add(flight_number)
                    break

            # Generate departure date and time
            travel_date = (
                timezone.localdate()
                + timedelta(days=i // 24)
            )

            hour = 6 + (i % 6) * 3
            minute = (i % 4) * 15

            departure_datetime = datetime.combine(
                travel_date,
                datetime.min.time()
            ).replace(
                hour=hour,
                minute=minute
            )

            if timezone.is_aware(timezone.now()):

                departure_datetime = timezone.make_aware(
                    departure_datetime,
                    timezone.get_current_timezone()
                )

            # Domestic flight duration: 1 to 3 hours
            arrival_datetime = (
                departure_datetime
                + timedelta(hours=1 + (i % 3), minutes=15)
            )

            flight = Flight(

                flight_number=flight_number,

                airline=airline,

                departure_airport=origin[0],

                arrival_airport=destination[0],

                departure_city=origin[1],

                arrival_city=destination[1],

                departure_time=departure_datetime,

                arrival_time=arrival_datetime,

                price=2500 + (i % 10) * 350,

                total_seats=180,

                available_seats=180,

                status="On Time"

            )

            new_flights.append(flight)

        # Insert generated flights
        Flight.objects.bulk_create(new_flights)

        # ---------------------------------------
        # 7. FINAL RESULT
        # ---------------------------------------

        final_count = Flight.objects.filter(
            departure_airport__in=INDIAN_CODES,
            arrival_airport__in=INDIAN_CODES
        ).count()

        print("\n--------------------------------")
        print("DOMESTIC FLIGHT CONVERSION DONE")
        print("--------------------------------")

        print("New flights added:", len(new_flights))

        print("Total domestic flights:", final_count)

        print("\nSupported airports:")

        for code, city in AIRPORTS:
            print(code, "-", city)

        print("\nSupported airlines:")

        for airline, code in AIRLINES:
            print(airline, "-", code)

        print("\nAirBooking now contains domestic flights only.")
