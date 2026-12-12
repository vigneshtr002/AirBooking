

from django.core.mail import send_mail
from django.conf import settings
from django.utils.html import format_html, escape
from django.utils import timezone


def send_booking_confirmation_email(booking):

    flight = booking.flight

    subject = "Your AirBooking Flight Ticket is Confirmed!"

    passenger_names = [
        passenger.full_name
        for passenger in booking.passengers.all()
    ]

    passenger_list = ", ".join(passenger_names)

    departure = timezone.localtime(flight.departure_time)
    arrival = timezone.localtime(flight.arrival_time)

    message = f"""
Dear Customer,

Your flight booking has been successfully confirmed!

BOOKING DETAILS

Booking Reference: {booking.booking_reference}

Passenger Names: {passenger_list}

Airline: {flight.airline}
Flight Number: {flight.flight_number}

From: {flight.departure_city} ({flight.departure_airport})
To: {flight.arrival_city} ({flight.arrival_airport})

Departure: {departure.strftime('%d %B %Y, %I:%M %p')}
Arrival: {arrival.strftime('%d %B %Y, %I:%M %p')}

Number of Passengers: {booking.number_of_seats}

Total Amount Paid: Rs. {booking.total_price}

Payment Status: Successful
Booking Status: Confirmed

Thank you for choosing AirBooking.

Have a pleasant journey!

AirBooking Customer Support
"""

    html_message = format_html(
        """
        <div style="font-family: Arial, sans-serif; padding: 25px;
                    background-color: #f0f7ff; color: #24364b;">

            <div style="max-width: 600px; margin: auto;
                        background: white; padding: 25px;
                        border-radius: 12px;">

                <h2 style="color: #1677c8;">
                    AirBooking
                </h2>

                <h3 style="color: #16834a;">
                    Flight Booking Confirmed!
                </h3>

                <p>Dear Customer,</p>

                <p>
                    Your payment was verified successfully.
                    Your flight booking is now confirmed.
                </p>

                <hr>

                <h3>Booking Details</h3>

                <p><b>Booking Reference:</b> {}</p>
                <p><b>Passengers:</b> {}</p>
                <p><b>Airline:</b> {}</p>
                <p><b>Flight Number:</b> {}</p>
                <p><b>From:</b> {} ({})</p>
                <p><b>To:</b> {} ({})</p>
                <p><b>Departure:</b> {}</p>
                <p><b>Arrival:</b> {}</p>
                <p><b>Passenger Count:</b> {}</p>

                <h3 style="color: #16834a;">
                    Amount Paid: ₹{}
                </h3>

                <p><b>Payment Status:</b> Successful</p>
                <p><b>Booking Status:</b> Confirmed</p>

                <hr>

                <p>
                    Thank you for choosing AirBooking.
                    Have a pleasant journey!
                </p>

                <p><b>AirBooking Customer Support</b></p>

            </div>
        </div>
        """,
        escape(booking.booking_reference),
        escape(passenger_list),
        escape(flight.airline),
        escape(flight.flight_number),
        escape(flight.departure_city),
        escape(flight.departure_airport),
        escape(flight.arrival_city),
        escape(flight.arrival_airport),
        escape(departure.strftime('%d %B %Y, %I:%M %p')),
        escape(arrival.strftime('%d %B %Y, %I:%M %p')),
        booking.number_of_seats,
        booking.total_price,
    )

    return send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[booking.contact_email],
        html_message=html_message,
        fail_silently=False,
    )

import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils import timezone

logger = logging.getLogger(__name__)


def send_cancellation_email(
    booking,
    deduction_amount,
    refund_amount,
    refund_status
):
    subject = f"AirBooking Ticket Cancellation - {booking.booking_reference}"

    departure = timezone.localtime(
        booking.flight.departure_time
    ).strftime("%d %B %Y, %I:%M %p")

    arrival = timezone.localtime(
        booking.flight.arrival_time
    ).strftime("%d %B %Y, %I:%M %p")

    status_message = {
        "Processed": "Your refund has been processed by Razorpay.",
        "Pending": "Your refund request is pending. Please allow time for processing.",
        "Failed": "Your refund request could not be completed. Please contact AirBooking support."
    }.get(
        refund_status,
        f"Current refund status: {refund_status}"
    )

    text_content = f"""
Dear Customer,

Your AirBooking ticket has been cancelled.

Booking Reference: {booking.booking_reference}

Flight: {booking.flight.airline} - {booking.flight.flight_number}

From: {booking.flight.departure_city}
To: {booking.flight.arrival_city}

Departure: {departure}
Arrival: {arrival}

Original Ticket Amount: Rs. {booking.total_price}
Cancellation Deduction (10%): Rs. {deduction_amount}
Refund Amount (90%): Rs. {refund_amount}

Refund Status: {refund_status}

{status_message}

Thank you for choosing AirBooking.
"""

    html_content = f"""
    <html>
    <body style="font-family: Arial, sans-serif; color: #333;">
        <h2 style="color: #1976d2;">AirBooking - Ticket Cancelled</h2>

        <p>Dear Customer,</p>

        <p>Your flight ticket has been cancelled successfully.</p>

        <h3>Flight Details</h3>
        <p><b>Booking Reference:</b> {booking.booking_reference}</p>
        <p><b>Flight:</b> {booking.flight.airline} - {booking.flight.flight_number}</p>
        <p><b>From:</b> {booking.flight.departure_city}</p>
        <p><b>To:</b> {booking.flight.arrival_city}</p>
        <p><b>Departure:</b> {departure}</p>
        <p><b>Arrival:</b> {arrival}</p>

        <h3>Cancellation Summary</h3>
        <p><b>Original Amount:</b> Rs. {booking.total_price}</p>
        <p><b>Cancellation Deduction (10%):</b> Rs. {deduction_amount}</p>
        <p><b>Refund Amount (90%):</b> Rs. {refund_amount}</p>
        <p><b>Refund Status:</b> {refund_status}</p>

        <p>{status_message}</p>

        <p>Thank you for choosing AirBooking.</p>
    </body>
    </html>
    """

    try:
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[booking.contact_email]
        )

        email.attach_alternative(html_content, "text/html")
        email.send(fail_silently=False)

        return True

    except Exception:
        logger.exception(
            "Cancellation email failed for booking %s",
            booking.booking_reference
        )
        return False