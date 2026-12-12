


from django.urls import path, include
from .views import (
    FlightListView,
    FlightDetailView,
    CreateFlightView,
    UpdateFlightView,
    UpdateFlightStatusView,
    DeleteFlightView,
    AdminFlightListView,
)

urlpatterns = [

    # View and search flights
    path('', FlightListView.as_view(), name='flight-list'),

    # View single flight
    path('<int:flight_id>/', FlightDetailView.as_view(), name='flight-detail'),

    # Admin: Create flight
    path('create/', CreateFlightView.as_view(), name='create-flight'),

    # Admin: Update complete flight details
    path('update/<int:flight_id>/', UpdateFlightView.as_view(), name='update-flight'),

    # Admin: Update flight status
    path('status/<int:flight_id>/', UpdateFlightStatusView.as_view(), name='update-flight-status'),

    # Admin: Delete flight
    path('delete/<int:flight_id>/', DeleteFlightView.as_view(), name='delete-flight'),

    # Admin: View all flights
    path('admin/all/', AdminFlightListView.as_view(), name='admin-flight-list'),

]