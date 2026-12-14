# AirBooking – Domestic Flight Booking Platform

A full-stack domestic flight booking web application developed using **React.js** for the frontend and **Python Django REST Framework (DRF)** for the backend.

AirBooking allows users to search for domestic flights within India, view flight information, enter passenger details, make online payments, and manage their bookings.
It also provides an administrative interface for managing flights and user accounts.

---

## 1. Project Overview

**Project Name:** AirBooking   
**Project Type:** Full Stack Flight Booking Application  
**Frontend:** React.js  
**Backend:** Python, Django, Django REST Framework  
**Authentication:** JWT Authentication  
**Payment Gateway:** Razorpay (Test Mode)  
**Database:** SQLite3 (Django default database)
**Development Environment:** PyCharm 
**Application Scope:** Domestic flights within India only.

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
{{{{{{{{{{{[**DB & Admin login username & password::: Admin,1234 ]}}}}}}}}}}}}}}}}}}}
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%


### Objective

The objective of AirBooking is to develop a user-friendly flight booking platform that demonstrates full-stack development skills,
REST API integration, authentication, database management, payment processing, and administrative operations.

---

## 2. Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Axios
- React Router DOM

### Backend
- Python
- Django
- Django REST Framework
- Django Simple JWT
- Django CORS Headers

### Database
- Django-supported relational database
- Django ORM for database operations

### Payment Integration
- Razorpay Payment Gateway
- Razorpay Checkout
- Payment signature verification

### Development Tools
- PyCharm
- Postman
- Git and GitHub
- npm

---

## 3. Main Features

### User Module

- User registration and login.
- JWT-based authentication.
- New user registrations require administrator approval.
- Users with pending or rejected approval status cannot log in.
- Approved users can access the booking platform.
- Protected pages for authenticated users.

### Flight Search Module

- Search for domestic flights within India.
- Select departure and arrival airports.
- Search flights using departure dates.
- View available flights.
- Display flight number, airline, departure and arrival locations, departure and arrival times, ticket price, seat availability, and flight status.
- Book available flights.

### Passenger Details Module

- Enter passenger information before booking.
- Add multiple passengers according to the selected number of seats.
- Collect passenger name, date of birth, gender, and passenger type.
- Collect contact email and phone number.
- Validate passenger and contact information before proceeding to payment.
- Calculate the total booking amount based on the selected flight and number of seats.

### Payment Module

- Razorpay payment gateway integration.
- Create payment orders through the backend.
- Open Razorpay Checkout for payment.
- Verify payment details and payment signature on the backend.
- Update booking and payment status after successful verification.
- Display booking confirmation after successful payment.

**Note:** Razorpay integration is configured for test-mode development. Live payment processing requires production credentials and deployment configuration.

### My Trips Module

- View the user's bookings.
- Display booking and payment information.
- View passenger and flight details.
- Separate booking information according to booking status.
- Access cancellation functionality for eligible bookings.

### Ticket Cancellation Module

The application is designed to support ticket cancellation with the following policy:

- Eligible confirmed bookings can be cancelled 6 hours before departure.
- Completed or departed flights cannot be cancelled.
- A 10% cancellation deduction is calculated.
- The remaining 90% is calculated as the refund amount.
- Booking status is updated to Cancelled.
- Released seats are returned to flight availability.
- Cancellation and refund details are maintained with the booking.


Refund processing and cancellation email delivery should be considered complete only after successfully testing the corresponding Razorpay and email workflows.

### Email Notifications

The application uses Django email configuration with SMTP.

The intended email workflows include:

- Booking confirmation email after successful payment verification.
- Cancellation notification containing cancellation and refund details.

### Admin Module

The administrative interface provides flight and user management functionality.

Administrator capabilities include:

- View the admin dashboard.
- Review registered users.
- Approve or reject new user registrations.
- Add new flights.
- View all flights.
- Edit existing flight information.
- Delete flights where deletion is permitted.
- Update flight information and status.
- Manage flight availability and seat information.

Administrative API operations are protected using Django REST Framework administrator permissions.

---

## 4. Supported Domestic Airports

AirBooking is designed exclusively for domestic flights within India.

The airport selection includes:

| Airport Code | City |
|---|---|
| COK | Kochi |
| BLR | Bengaluru |
| MAA | Chennai |
| BOM | Mumbai |
| DEL | Delhi |
| HYD | Hyderabad |
| CCJ | Calicut |
| CNN | Kannur |
| TRV | Trivandrum |
| GOX | Goa |
| PNQ | Pune |
| CCU | Kolkata |
| AMD | Ahmedabad |

International flight booking is outside the scope of this application.

---

## 5. Application Architecture

The application follows a frontend-backend architecture.

### Frontend – React.js

The React application handles:

- User interface and navigation.
- Registration and login forms.
- Flight search and flight results.
- Passenger information forms.
- Razorpay Checkout integration.
- My Trips and cancellation interfaces.
- Administrative dashboard and flight management.

Axios is used to communicate with the backend REST APIs.

### Backend – Django REST Framework

The Django backend handles:

- User authentication and authorization.
- User approval management.
- Flight creation and management.
- Flight searching and filtering.
- Booking creation.
- Passenger information storage.
- Seat availability management.
- Payment order creation and verification.
- Booking cancellation and refund operations.
- Email notifications.

### Authentication

JWT authentication is implemented using Django Simple JWT.

The frontend stores authentication tokens in browser local storage and attaches the access token to protected API requests.

---

## 6. Project Folder Structure

The project is organized into separate frontend and backend applications.

```text
AirBooking/
│
├── backend/
│   │
│   ├── accounts/
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── ...
│   │
│   ├── flights/
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── ...
│   │
│   ├── bookings/
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   ├── email_utils.py
│   │   └── ...
│   │
│   ├── config/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── ...
│   │
│   ├── manage.py
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   │
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   └── ...
│   │
│   ├── package.json
│   └── ...
│
└── README.md
```

*The structure above describes the main application organization. Actual filenames and additional folders may differ depending on the final project files.*

---

## 7. Backend API Endpoints

The backend exposes REST APIs under the `/api/` prefix.

### Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register/` | Register a new user |
| POST | `/api/auth/login/` | Authenticate an approved user |
| POST | `/api/auth/token/refresh/` | Refresh an access token, if configured |

### Flight APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/flights/` | List and search flights |
| GET | `/api/flights/<flight_id>/` | Retrieve flight details |
| POST | `/api/flights/create/` | Create a flight (Admin) |
| PATCH | `/api/flights/update/<flight_id>/` | Update flight information (Admin) |
| PUT | `/api/flights/update/<flight_id>/` | Update flight information (Admin) |
| PUT | `/api/flights/status/<flight_id>/` | Update flight status (Admin) |
| DELETE | `/api/flights/delete/<flight_id>/` | Delete a flight where permitted (Admin) |
| GET | `/api/flights/admin/all/` | Retrieve all flights for administration |

Flight search supports filtering by departure airport, arrival airport, departure date, and seat availability.

### Booking APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/bookings/` | Create a booking and initiate payment |
| GET | `/api/bookings/my-trips/` | Retrieve the logged-in user's bookings |
| GET | `/api/bookings/<booking_id>/` | Retrieve booking details |
| POST | `/api/bookings/verify-payment/` | Verify payment details |
| POST | `/api/bookings/<booking_id>/cancel/` | Cancel an eligible booking |

*The endpoints listed here reflect the routes established during development. Confirm the final accounts URL configuration and any additional endpoints before submission.*

---

## 8. Database Models

The application uses Django models to manage its data.

### User Model

The custom user model supports user registration, authentication, and administrator approval.

It includes an approval status to distinguish between:

- Pending
- Approved
- Rejected

### Flight Model

Stores flight information, including:

- Flight number
- Airline
- Departure airport
- Arrival airport
- Departure city
- Arrival city
- Departure date and time
- Arrival date and time
- Ticket price
- Total seats
- Available seats
- Flight status
- Creation timestamp

Supported flight statuses include:

- On Time
- Delayed
- Cancelled

### Booking Model

Stores booking information, including:

- User
- Flight
- Booking reference
- Number of seats
- Total price
- Contact email
- Contact phone
- Payment status
- Booking status
- Booking date
- Payment expiration information
- Cancellation and refund details

### Passenger Model

Stores individual passenger information associated with a booking.

Passenger details include:

- Full name
- Date of birth
- Gender
- Passenger type

### Payment Model

Stores payment-related information, including:

- Associated booking
- Payment gateway
- Gateway order ID
- Gateway payment ID
- Payment amount
- Payment status
- Created and updated timestamps

---

## 9. Installation and Setup

### Prerequisites

Install the following before running the application:

- Python 3.10 or compatible version
- Node.js and npm
- PyCharm or another code editor
- Git

### Step 1: Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd AirBooking
```

Replace the repository URL with your actual GitHub repository URL.

### Step 2: Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Run database migrations:

```bash
python manage.py makemigrations
python manage.py migrate
```

Create an administrator account:

```bash
python manage.py createsuperuser
```

Start the Django development server:

```bash
python manage.py runserver
```

Backend server:

```text
http://127.0.0.1:8000/
```

### Step 3: Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm start
```

If the project uses Vite, use:

```bash
npm run dev
```

The frontend URL depends on the configured React development server.

---

## 10. Environment Configuration

Sensitive credentials should be stored in environment variables rather than committed to GitHub.

Create a `.env` file inside the backend directory.

Example configuration:

```env
SECRET_KEY=your_django_secret_key
DEBUG=True

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your_email@gmail.com
EMAIL_HOST_PASSWORD=your_gmail_app_password
DEFAULT_FROM_EMAIL=your_email@gmail.com

RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret
```

Use your own credentials locally.

**Important:**
- Never upload `.env` to GitHub.
- Never expose Django secret keys, Gmail app passwords, or Razorpay secrets.
- Use test credentials during development.
- Set `DEBUG=False` and configure production security settings before deployment.

---

## 11. Running the Application

The backend and frontend must run simultaneously during local development.

**Terminal 1 – Django Backend**

```bash
cd backend
venv\Scripts\activate
python manage.py runserver
```

**Terminal 2 – React Frontend**

```bash
cd frontend
npm start
```

Use `npm run dev` instead if the frontend is configured with Vite.

---

## 12. Security and Validation

The application incorporates the following security and validation practices:

- JWT-based user authentication.
- Approval-based login restrictions.
- Protected backend API endpoints.
- Administrator-only flight management APIs.
- Passenger information validation.
- Flight availability validation.
- Booking seat-count validation.
- Payment signature verification.
- Sensitive credentials stored through environment variables.
- CORS configuration for frontend-backend communication.

---

## 13. Future Enhancements

Possible improvements include:

- Integration with a live flight-status provider.
- Automated flight status synchronization.
- Production Razorpay payment and refund integration.
- PDF ticket generation and download.
- Password reset through secure email links.
- Improved admin analytics and booking reports.
- Production deployment.
- Automated testing for APIs and booking workflows.
- Enhanced search, filtering, and sorting.
- Mobile-friendly user experience improvements.

---

## 14. Project Scope

AirBooking is a domestic flight booking platform focused on travel within India.

The project demonstrates practical full-stack development concepts, including:

- Frontend development using React.
- Backend development using Django REST Framework.
- REST API development and integration.
- JWT authentication and authorization.
- Relational database design.
- Flight and booking management.
- Payment gateway integration.
- Email notification configuration.
- Administrative operations.
- Responsive user interface development.

---

## 15. Developer

**Project:** AirBooking – Domestic Flight Booking Platform  
**Position:** Full Stack Engineer – Take-Home Assignment  
**Frontend:** React.js  
**Backend:** Python Django REST Framework

---

## 16. License

This project was developed as part of a full-stack developer take-home assessment. It is intended for demonstration and evaluation purposes.





## 17. Application Screenshots

Explore the application interface and important backend/frontend code implementation screenshots:

[📸 View All Project Screenshots](../screenshots/)

## 18. Project Demonstration Videos

The following videos demonstrate the AirBooking application and its functionalities.

**Demo Video 1**

[▶ Watch AirBooking Demo Video 1](https://drive.google.com/file/d/1_9jWxyMbUhPaAMYzaMWLR3AtT8G0ql-7/view?usp=sharing)

**Demo Video 2**

[▶ Watch AirBooking Demo Video 2](https://drive.google.com/file/d/1r670N8RdA3khPdq6pAES6OX0sR9NQ7qd/view?usp=sharing)

**Demo Video 3**

[▶ Watch AirBooking Demo Video 3](https://drive.google.com/file/d/1G6fSFvf4zx7zn2rq1zitH4G6ezLrXMJi/view?usp=sharing)






