from django.urls import path

from .views import (
    CreateBookingView,
    MyBookingsView,
    BookingDetailView,
    VerifyPaymentView,
    CancelBookingView,
)

urlpatterns = [

    path(
        '',
        CreateBookingView.as_view(),
        name='create-booking'
    ),

    path(
        'my-trips/',
        MyBookingsView.as_view(),
        name='my-trips'
    ),

    path(
        'verify-payment/',
        VerifyPaymentView.as_view(),
        name='verify-payment'
    ),

    path(
        'cancel/<int:booking_id>/',
        CancelBookingView.as_view(),
        name='cancel-booking'
    ),

    path(
        '<int:booking_id>/',
        BookingDetailView.as_view(),
        name='booking-detail'
    ),


]