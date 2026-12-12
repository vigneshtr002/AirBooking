from django.contrib.auth import authenticate
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User
from .serializers import RegisterSerializer, AdminUserSerializer



# USER REGISTRATION
class RegisterView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = RegisterSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response({
                'message': 'Registration successful. Waiting for admin approval.',
                'user': serializer.data
            }, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# USER LOGIN
class LoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        username = request.data.get('username')
        password = request.data.get('password')

        if not username or not password:
            return Response({
                'error': 'Username and password are required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is None:
            return Response({
                'error': 'Invalid username or password.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        if user.approval_status == 'Pending':
            return Response({
                'error': 'Your account is waiting for admin approval.'
            }, status=status.HTTP_403_FORBIDDEN)

        if user.approval_status == 'Rejected':
            return Response({
                'error': 'Your account registration has been rejected.'
            }, status=status.HTTP_403_FORBIDDEN)

        if not user.is_active:
            return Response({
                'error': 'Your account is inactive.'
            }, status=status.HTTP_403_FORBIDDEN)

        refresh = RefreshToken.for_user(user)

        return Response({
            'message': 'Login successful.',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'approval_status': user.approval_status,
                'is_staff': user.is_staff,
            },
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }, status=status.HTTP_200_OK)


# ADMIN: VIEW PENDING USERS
class PendingUsersView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        users = User.objects.filter(
            approval_status='Pending'
        )

        serializer = RegisterSerializer(users, many=True)

        return Response(serializer.data)


# ADMIN: APPROVE USER
class ApproveUserView(APIView):

    permission_classes = [IsAdminUser]

    def post(self, request, user_id):

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found.'},
                status=404
            )

        if user.approval_status == 'Approved':
            return Response(
                {'message': 'User is already approved.'},
                status=200
            )

        user.approval_status = 'Approved'
        user.rejection_reason = ''
        user.save()

        return Response({
            'message': f'{user.username} has been approved successfully.',
            'approval_status': user.approval_status
        })

# ADMIN: REJECT USER
class RejectUserView(APIView):

    permission_classes = [IsAdminUser]

    def post(self, request, user_id):

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found.'},
                status=404
            )

        if user.approval_status == 'Rejected':
            return Response(
                {'message': 'User is already rejected.'},
                status=200
            )

        reason = request.data.get('reason', '').strip()

        user.approval_status = 'Rejected'
        user.rejection_reason = reason
        user.save()

        return Response({
            'message': f'{user.username} has been rejected.',
            'approval_status': user.approval_status,
            'rejection_reason': user.rejection_reason
        })

# ADMIN: VIEW ALL REGISTERED USERS
class AdminRegisteredUsersView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        users = User.objects.all().order_by('-date_joined')

        serializer = AdminUserSerializer(users, many=True)

        return Response({
            'message': 'Registered users retrieved successfully.',
            'total_users': users.count(),
            'users': serializer.data
        }, status=status.HTTP_200_OK)

