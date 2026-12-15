

from datetime import timedelta

import razorpay

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from flights.models import Flight
from flights.serializers import INDIAN_AIRPORTS
from .models import Booking, Passenger, Payment
from .serializers import BookingSerializer, BookingCreateSerializer
from decimal import Decimal, ROUND_HALF_UP
from .email_utils import (
    send_booking_confirmation_email,
    send_cancellation_email
)



def is_domestic_flight(flight):
    departure = (flight.departure_airport or "").strip().upper()
    arrival = (flight.arrival_airport or "").strip().upper()

    return (
        departure in INDIAN_AIRPORTS
        and arrival in INDIAN_AIRPORTS
    )



def release_reserved_seats(booking):
    """
    Release temporarily reserved seats only once.
    Call this while the booking is locked in a transaction.
    """
    if not booking.seats_released:
        flight = Flight.objects.select_for_update().get(
            id=booking.flight_id
        )

        flight.available_seats = min(
            flight.total_seats,
            flight.available_seats + booking.number_of_seats
        )

        flight.save(update_fields=['available_seats'])

        booking.seats_released = True
        booking.save(update_fields=['seats_released'])


class CreateBookingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.approval_status != 'Approved':
            return Response(
                {'error': 'Your account is not approved.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response(
                {'error': 'Razorpay credentials are not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        serializer = BookingCreateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        data = serializer.validated_data
        seats = data['number_of_seats']

        client = razorpay.Client(
            auth=(
                settings.RAZORPAY_KEY_ID,
                settings.RAZORPAY_KEY_SECRET
            )
        )

        try:
            with transaction.atomic():

                flight = Flight.objects.select_for_update().get(
                    id=data['flight'].id
                )

                if not is_domestic_flight(flight):
                    return Response(
                        {
                            'error': 'Only domestic flights between Indian airports can be booked.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )



                if flight.status == 'Cancelled':
                    return Response(
                        {'error': 'This flight has been cancelled.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if seats > flight.available_seats:
                    return Response(
                        {'error': 'Not enough seats are available.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                total_price = flight.price * seats

                booking = Booking.objects.create(
                    user=request.user,
                    flight=flight,
                    number_of_seats=seats,
                    total_price=total_price,
                    contact_email=data['contact_email'],
                    contact_phone=data['contact_phone'],
                    payment_status='Pending',
                    booking_status='Pending Payment',
                    payment_expires_at=timezone.now() + timedelta(minutes=15),
                    seats_released=False
                )

                for passenger_data in data['passengers']:
                    Passenger.objects.create(
                        booking=booking,
                        **passenger_data
                    )

                # Temporarily reserve seats.
                flight.available_seats -= seats
                flight.save(update_fields=['available_seats'])

                amount_in_paise = int(total_price * 100)

                razorpay_order = client.order.create({
                    'amount': amount_in_paise,
                    'currency': 'INR',
                    'receipt': booking.booking_reference,
                    'notes': {
                        'booking_reference': booking.booking_reference
                    }
                })

                Payment.objects.create(
                    booking=booking,
                    payment_gateway='Razorpay',
                    gateway_order_id=razorpay_order['id'],
                    amount=total_price,
                    payment_status='Pending'
                )

            return Response(
                {
                    'message': 'Booking created. Complete payment to confirm your ticket.',
                    'booking': BookingSerializer(booking).data,
                    'razorpay': {
                        'key_id': settings.RAZORPAY_KEY_ID,
                        'order_id': razorpay_order['id'],
                        'amount': amount_in_paise,
                        'currency': 'INR'
                    }
                },
                status=status.HTTP_201_CREATED
            )

        except Exception:
            return Response(
                {
                    'error': 'Unable to create the booking or payment order. Please try again.'
                },
                status=status.HTTP_502_BAD_GATEWAY
            )


class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.approval_status != 'Approved':
            return Response(
                {'error': 'Your account is not approved.'},
                status=status.HTTP_403_FORBIDDEN
            )

        order_id = request.data.get('razorpay_order_id')
        payment_id = request.data.get('razorpay_payment_id')
        signature = request.data.get('razorpay_signature')

        if not all([order_id, payment_id, signature]):
            return Response(
                {'error': 'Payment verification details are incomplete.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response(
                {'error': 'Razorpay credentials are not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        try:
            with transaction.atomic():

                payment_record = Payment.objects.select_for_update().get(
                    gateway_order_id=order_id,
                    booking__user=request.user
                )

                booking = Booking.objects.select_for_update().get(
                    id=payment_record.booking_id
                )

                # Make repeated verification requests safe.
                if payment_record.payment_status == 'Paid':
                    if payment_record.gateway_payment_id == payment_id:
                        return Response({
                            'message': 'Payment was already verified.',
                            'booking': BookingSerializer(booking).data
                        }, status=status.HTTP_200_OK)

                    return Response(
                        {'error': 'This booking has already been paid.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if booking.booking_status != 'Pending Payment':
                    return Response(
                        {'error': 'This booking is no longer awaiting payment.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if booking.payment_expires_at and timezone.now() > booking.payment_expires_at:

                    release_reserved_seats(booking)

                    booking.booking_status = 'Expired'
                    booking.save(update_fields=[
                        'booking_status',
                        'seats_released'
                    ])

                    payment_record.payment_status = 'Failed'
                    payment_record.save(update_fields=['payment_status'])

                    return Response(
                        {'error': 'Payment time expired. Please make a new booking.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                client = razorpay.Client(
                    auth=(
                        settings.RAZORPAY_KEY_ID,
                        settings.RAZORPAY_KEY_SECRET
                    )
                )

                # Verify the Razorpay checkout signature.
                client.utility.verify_payment_signature({
                    'razorpay_order_id': order_id,
                    'razorpay_payment_id': payment_id,
                    'razorpay_signature': signature
                })

                # Fetch payment details directly from Razorpay.
                gateway_payment = client.payment.fetch(payment_id)

                expected_amount = int(payment_record.amount * 100)

                if gateway_payment.get('order_id') != order_id:
                    return Response(
                        {'error': 'Payment order does not match.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if int(gateway_payment.get('amount', 0)) != expected_amount:
                    return Response(
                        {'error': 'Payment amount does not match.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if gateway_payment.get('currency') != 'INR':
                    return Response(
                        {'error': 'Invalid payment currency.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Confirm only a captured payment.
                if gateway_payment.get('status') != 'captured':
                    return Response(
                        {'error': 'Payment has not been captured yet. Please check again.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                payment_record.gateway_payment_id = payment_id
                payment_record.payment_status = 'Paid'
                payment_record.save(update_fields=[
                    'gateway_payment_id',
                    'payment_status'
                ])

                booking.payment_status = 'Paid'
                booking.booking_status = 'Confirmed'
                booking.save(update_fields=[
                    'payment_status',
                    'booking_status'
                ])

                transaction.on_commit(
                    lambda: send_booking_confirmation_email(booking)
                )

            return Response(
                {
                    'message': 'Payment verified successfully. Your ticket is confirmed.',
                    'booking': BookingSerializer(booking).data
                },
                status=status.HTTP_200_OK
            )

        except Payment.DoesNotExist:
            return Response(
                {'error': 'Payment order not found for this account.'},
                status=status.HTTP_404_NOT_FOUND
            )

        except razorpay.errors.SignatureVerificationError:
            return Response(
                {'error': 'Payment signature verification failed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:
            return Response(
                {'error': 'Unable to verify payment. Please try again.'},
                status=status.HTTP_502_BAD_GATEWAY
            )


class MyBookingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.approval_status != 'Approved':
            return Response(
                {'error': 'Your account is not approved.'},
                status=status.HTTP_403_FORBIDDEN
            )

        bookings = Booking.objects.filter(
            user=request.user
        ).select_related(
            'flight'
        ).prefetch_related(
            'passengers'
        ).order_by('-booking_date')

        serializer = BookingSerializer(bookings, many=True)

        return Response(serializer.data, status=status.HTTP_200_OK)


class BookingDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, booking_id):

        booking = get_object_or_404(
            Booking.objects.select_related('flight').prefetch_related('passengers'),
            id=booking_id,
            user=request.user
        )

        return Response(
            BookingSerializer(booking).data,
            status=status.HTTP_200_OK
        )


class CancelBookingView(APIView):

    permission_classes = [IsAuthenticated]

    CANCELLATION_PERCENTAGE = Decimal('10.00')

    def post(self, request, booking_id):

        if request.user.approval_status != 'Approved':
            return Response(
                {'error': 'Your account is not approved.'},
                status=status.HTTP_403_FORBIDDEN
            )

        cancellation_reason = request.data.get(
            'cancellation_reason', ''
        )

        if len(cancellation_reason) > 500:
            return Response(
                {'error': 'Cancellation reason cannot exceed 500 characters.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response(
                {'error': 'Razorpay credentials are not configured.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Step 1: Lock booking and payment records.
        try:
            with transaction.atomic():

                booking = Booking.objects.select_for_update().select_related(
                    'flight'
                ).get(
                    id=booking_id,
                    user=request.user
                )

                payment_record = Payment.objects.select_for_update().get(
                    booking=booking
                )

                # Only confirmed bookings can be cancelled.
                if booking.booking_status != 'Confirmed':
                    return Response(
                        {
                            'error': 'Only confirmed bookings can be cancelled.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Do not allow cancellation after departure.
                if booking.flight.departure_time <= timezone.now():
                    return Response(
                        {
                            'error': 'This flight has already departed. Cancellation is not available.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # SIX-HOUR CANCELLATION POLICY
                current_time = timezone.now()

                remaining_time = (
                        booking.flight.departure_time - current_time
                )

                if remaining_time < timedelta(hours=6):
                    return Response(
                        {
                            'error': (
                                'Cancellation is not allowed within 6 hours '
                                'of flight departure. Your booking remains confirmed. '
                                'No refund will be provided.'
                            ),
                            'cancellation_allowed': False,
                            'booking_status': 'Confirmed',
                            'refund_amount': '0.00'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )



                # Only paid bookings can receive a refund.
                if (
                    booking.payment_status != 'Paid'
                    or payment_record.payment_status != 'Paid'
                    or not payment_record.gateway_payment_id
                ):
                    return Response(
                        {
                            'error': 'A verified payment is required before cancellation.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Step 2: Calculate cancellation fee and refund.
                cancellation_fee = (
                    booking.total_price
                    * self.CANCELLATION_PERCENTAGE
                    / Decimal('100')
                ).quantize(
                    Decimal('0.01'),
                    rounding=ROUND_HALF_UP
                )

                refund_amount = (
                    booking.total_price - cancellation_fee
                ).quantize(
                    Decimal('0.01'),
                    rounding=ROUND_HALF_UP
                )

                # Step 3: Update booking information.
                booking.booking_status = 'Cancelled'
                booking.cancellation_fee = cancellation_fee
                booking.refund_amount = refund_amount
                booking.cancelled_at = timezone.now()
                booking.cancellation_reason = cancellation_reason

                booking.save(update_fields=[
                    'booking_status',
                    'cancellation_fee',
                    'refund_amount',
                    'cancelled_at',
                    'cancellation_reason'
                ])

                # Step 4: Release reserved seats exactly once.
                release_reserved_seats(booking)

                # Step 5: Mark refund as pending before contacting Razorpay.
                payment_record.refund_status = 'Pending'
                payment_record.payment_status = 'Refund Pending'

                payment_record.save(update_fields=[
                    'refund_status',
                    'payment_status',
                    'updated_at'
                ])

                gateway_payment_id = payment_record.gateway_payment_id

        except Booking.DoesNotExist:
            return Response(
                {'error': 'Booking not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        except Payment.DoesNotExist:
            return Response(
                {'error': 'Payment record not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            return Response(
                {'error': 'Unable to cancel the booking. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # Step 6: Request the refund from Razorpay.
        try:

            client = razorpay.Client(
                auth=(
                    settings.RAZORPAY_KEY_ID,
                    settings.RAZORPAY_KEY_SECRET
                )
            )

            refund_in_paise = int(
                refund_amount * 100
            )

            razorpay_refund = client.payment.refund(
                gateway_payment_id,
                {
                    'amount': refund_in_paise,
                    'notes': {
                        'booking_reference': booking.booking_reference,
                        'reason': cancellation_reason or 'Customer cancellation'
                    }
                }
            )

            gateway_refund_id = razorpay_refund.get('id', '')

            gateway_status = razorpay_refund.get(
                'status', 'pending'
            ).lower()

            if gateway_status == 'processed':
                refund_status = 'Processed'
                payment_status = 'Refunded'

            elif gateway_status == 'failed':
                refund_status = 'Failed'
                payment_status = 'Refund Pending'

            else:
                refund_status = 'Pending'
                payment_status = 'Refund Pending'

            Payment.objects.filter(
                booking=booking
            ).update(
                gateway_refund_id=gateway_refund_id,
                refund_status=refund_status,
                payment_status=payment_status,
                updated_at=timezone.now()
            )

            Booking.objects.filter(
                id=booking.id
            ).update(
                payment_status=payment_status
            )

            booking.refresh_from_db()

            # Send cancellation confirmation email
            send_cancellation_email(
                booking,
                cancellation_fee,
                refund_amount,
                refund_status
            )

            return Response(
                {
                    'message': 'Booking cancelled successfully.',
                    'booking': BookingSerializer(booking).data,
                    'cancellation': {
                        'original_amount': str(booking.total_price),
                        'cancellation_percentage': str(
                            self.CANCELLATION_PERCENTAGE
                        ),
                        'cancellation_fee': str(cancellation_fee),
                        'refund_amount': str(refund_amount),
                        'refund_status': refund_status,
                        'razorpay_refund_id': gateway_refund_id
                    }
                },
                status=status.HTTP_200_OK
            )

        except Exception:
            # Cancellation has already happened.
            # Keep the refund marked as failed so it can be investigated.
            Payment.objects.filter(
                booking=booking
            ).update(
                refund_status='Failed',
                payment_status='Refund Pending',
                updated_at=timezone.now()
            )

            Booking.objects.filter(
                id=booking.id
            ).update(
                payment_status='Refund Pending'
            )

            booking.refresh_from_db()

            # Inform the customer that cancellation happened
            # but the refund request failed.
            send_cancellation_email(
                booking,
                cancellation_fee,
                refund_amount,
                'Failed'
            )

            return Response(
                {
                    'message': 'Booking cancelled, but the refund request could not be completed. Please contact support.',
                    'booking': BookingSerializer(booking).data,
                    'refund_status': 'Failed',
                    'refund_amount': str(refund_amount)
                },
                status=status.HTTP_502_BAD_GATEWAY
            )