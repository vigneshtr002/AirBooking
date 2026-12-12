


from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    PendingUsersView,
    ApproveUserView,
    RejectUserView,
    AdminRegisteredUsersView
)

urlpatterns = [

    path('register/', RegisterView.as_view(), name='register'),

    path('login/', LoginView.as_view(), name='login'),

    path('admin/users/pending/', PendingUsersView.as_view(), name='pending-users'),

    path('admin/users/<int:user_id>/approve/', ApproveUserView.as_view(), name='approve_user'),

    path('admin/users/<int:user_id>/reject/', RejectUserView.as_view(), name='reject_user'),

    path('admin/users/', AdminRegisteredUsersView.as_view(), name='admin_registered_users'),

]