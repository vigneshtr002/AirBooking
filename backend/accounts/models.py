from django.db import models
from django.db.models import Q
from django.db.models.functions import Lower
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):

    APPROVAL_CHOICES = [
        ('Pending', 'Pending'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
    ]

    approval_status = models.CharField(
        max_length=20,
        choices=APPROVAL_CHOICES,
        default='Pending'
    )

    mobile_number = models.CharField(
        max_length=15,
        blank=True
    )

    date_of_birth = models.DateField(
        null=True,
        blank=True
    )

    address = models.TextField(
        blank=True
    )

    email_verified = models.BooleanField(default=False)

    phone_verified = models.BooleanField(default=False)

    rejection_reason = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                Lower('email'),
                name='unique_user_email_case_insensitive'
            ),
            models.UniqueConstraint(
                Lower('username'),
                name='unique_username_case_insensitive'
            ),
            models.UniqueConstraint(
                fields=['mobile_number'],
                condition=~Q(mobile_number=''),
                name='unique_nonempty_mobile_number'
            ),
        ]

    def __str__(self):
        return self.username