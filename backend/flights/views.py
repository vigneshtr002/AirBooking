from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser

from django.utils.dateparse import parse_date
from django.utils import timezone
from django.db.models import Q

from datetime import timedelta

from .models import Flight
from .serializers import FlightSerializer, INDIAN_AIRPORTS


# FILTER: ONLY FLIGHTS BETWEEN INDIAN AIRPORTS
def get_domestic_flights(queryset):

    departure_filter = Q()
    arrival_filter = Q()

    for airport_code in INDIAN_AIRPORTS.keys():

        departure_filter |= Q(
            departure_airport__iexact=airport_code
        )

        arrival_filter |= Q(
            arrival_airport__iexact=airport_code
        )

    return queryset.filter(
        departure_filter & arrival_filter
    )


# VIEW ALL DOMESTIC FLIGHTS AND SEARCH FLIGHTS
class FlightListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        # Both departure and arrival airports must be Indian.
        flights = get_domestic_flights(
            Flight.objects.all()
        ).order_by('departure_time')

        # Read search parameters from React frontend
        departure = request.query_params.get('departure_airport')
        arrival = request.query_params.get('arrival_airport')
        travel_date = request.query_params.get('departure_time__date')
        availability = request.query_params.get('available')

        # Filter by departure airport
        if departure:
            flights = flights.filter(
                departure_airport__iexact=departure.strip().upper()
            )

        # Filter by arrival airport
        if arrival:
            flights = flights.filter(
                arrival_airport__iexact=arrival.strip().upper()
            )

        # Filter by departure date
        if travel_date:

            parsed_date = parse_date(travel_date)

            if parsed_date is None:
                return Response({
                    'error': 'Invalid date format. Use YYYY-MM-DD.'
                }, status=status.HTTP_400_BAD_REQUEST)

            flights = flights.filter(
                departure_time__date=parsed_date
            )

            # Minimum 10-hour advance booking restriction
            current_time = timezone.now()

            minimum_departure_time = (
                current_time + timedelta(hours=10)
            )

            flights = flights.filter(
                departure_time__gte=minimum_departure_time
            )

        # Show only flights with available seats
        if availability == 'true':
            flights = flights.filter(
                available_seats__gt=0
            )

        # Exclude cancelled flights from customer search
        flights = flights.exclude(status='Cancelled')

        serializer = FlightSerializer(flights, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# VIEW SINGLE DOMESTIC FLIGHT DETAILS
class FlightDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, flight_id):

        try:

            flight = get_domestic_flights(
                Flight.objects.all()
            ).get(id=flight_id)

        except Flight.DoesNotExist:

            return Response({
                'error': 'Domestic flight not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = FlightSerializer(flight)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# ADMIN: CREATE FLIGHT
class CreateFlightView(APIView):

    permission_classes = [IsAdminUser]

    def post(self, request):

        serializer = FlightSerializer(data=request.data)

        if serializer.is_valid():

            serializer.save()

            return Response({
                'message': 'Flight created successfully.',
                'flight': serializer.data
            }, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# ADMIN: UPDATE COMPLETE FLIGHT DETAILS
class UpdateFlightView(APIView):

    permission_classes = [IsAdminUser]

    def put(self, request, flight_id):

        try:
            flight = Flight.objects.get(id=flight_id)

        except Flight.DoesNotExist:
            return Response({
                'error': 'Flight not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = FlightSerializer(
            flight,
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response({
                'message': 'Flight updated successfully.',
                'flight': serializer.data
            })

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, flight_id):

        try:
            flight = Flight.objects.get(id=flight_id)

        except Flight.DoesNotExist:
            return Response({
                'error': 'Flight not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = FlightSerializer(
            flight,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            serializer.save()

            return Response({
                'message': 'Flight updated successfully.',
                'flight': serializer.data
            })

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# ADMIN: UPDATE FLIGHT STATUS
class UpdateFlightStatusView(APIView):

    permission_classes = [IsAdminUser]

    def put(self, request, flight_id):

        try:
            flight = Flight.objects.get(id=flight_id)

        except Flight.DoesNotExist:
            return Response({
                'error': 'Flight not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('status')

        valid_statuses = [
            'On Time',
            'Delayed',
            'Cancelled'
        ]

        if new_status not in valid_statuses:
            return Response({
                'error': 'Invalid flight status.'
            }, status=status.HTTP_400_BAD_REQUEST)

        flight.status = new_status
        flight.save()

        return Response({
            'message': 'Flight status updated successfully.',
            'status': flight.status
        })


# ADMIN: DELETE FLIGHT
class DeleteFlightView(APIView):

    permission_classes = [IsAdminUser]

    def delete(self, request, flight_id):

        try:
            flight = Flight.objects.get(id=flight_id)

        except Flight.DoesNotExist:
            return Response({
                'error': 'Flight not found.'
            }, status=status.HTTP_404_NOT_FOUND)

        flight.delete()

        return Response({
            'message': 'Flight deleted successfully.'
        }, status=status.HTTP_200_OK)


# ADMIN: VIEW ALL FLIGHTS
class AdminFlightListView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        # Admin can still view all records for management.
        flights = Flight.objects.all().order_by('-departure_time')

        serializer = FlightSerializer(flights, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )