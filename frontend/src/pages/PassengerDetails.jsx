import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./PassengerDetails.css";

const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
};

const calculateAge = (dateOfBirth) => {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (
        monthDifference < 0 ||
        (monthDifference === 0 && today.getDate() < birthDate.getDate())
    ) {
        age--;
    }

    return age;
};

function PassengerDetails() {
    const location = useLocation();
    const navigate = useNavigate();

    const flight = location.state?.flight;
    const numberOfSeats = Number(location.state?.numberOfSeats) || 1;

    const [contactEmail, setContactEmail] = useState("");
    const [contactPhone, setContactPhone] = useState("");

    const [passengers, setPassengers] = useState(
        Array.from({ length: numberOfSeats }, () => ({
            full_name: "",
            date_of_birth: "",
            gender: "",
            passenger_type: "Adult",
        }))
    );

    const [error, setError] = useState("");
    const [processing, setProcessing] = useState(false);

    const today = new Date().toISOString().split("T")[0];

    const totalPrice = Number(flight?.price || 0) * numberOfSeats;
    const cancellationFee = totalPrice * 0.1;
    const estimatedRefund = totalPrice - cancellationFee;

    const updatePassenger = (index, field, value) => {
        setPassengers((previousPassengers) =>
            previousPassengers.map((passenger, i) =>
                i === index
                    ? { ...passenger, [field]: value }
                    : passenger
            )
        );
    };

    const validateForm = () => {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phonePattern = /^[6-9]\d{9}$/;
        const namePattern = /^[\p{L}\s.'-]+$/u;

        if (!contactEmail.trim() || !emailPattern.test(contactEmail.trim())) {
            return "Please enter a valid email address.";
        }

        if (!phonePattern.test(contactPhone.trim())) {
            return "Please enter a valid 10-digit Indian mobile number.";
        }

        if (passengers.length !== numberOfSeats) {
            return "Passenger count must match the number of booked seats.";
        }

        for (let i = 0; i < passengers.length; i++) {
            const passenger = passengers[i];

            if (!passenger.full_name.trim()) {
                return `Please enter the name of Passenger ${i + 1}.`;
            }

            if (
                passenger.full_name.trim().length < 2 ||
                passenger.full_name.trim().length > 150 ||
                !namePattern.test(passenger.full_name.trim())
            ) {
                return `Please enter a valid name for Passenger ${i + 1}.`;
            }

            if (!passenger.date_of_birth) {
                return `Please select the date of birth for Passenger ${i + 1}.`;
            }

            if (passenger.date_of_birth > today) {
                return `Passenger ${i + 1} cannot have a future date of birth.`;
            }

            const age = calculateAge(passenger.date_of_birth);

            if (age < 0 || age > 100) {
                return `Please check the date of birth for Passenger ${i + 1}.`;
            }

            if (!passenger.gender) {
                return `Please select the gender of Passenger ${i + 1}.`;
            }

            if (
                (passenger.passenger_type === "Infant" && age >= 2) ||
                (passenger.passenger_type === "Child" && (age < 2 || age >= 12)) ||
                (passenger.passenger_type === "Adult" && age < 12)
            ) {
                return `Please check the passenger type and age for Passenger ${i + 1}.`;
            }
        }

        return "";
    };

    const handlePayment = async (event) => {
        event.preventDefault();
        setError("");

        if (processing) return;

        if (!flight) {
            setError("No flight selected. Please select a flight first.");
            return;
        }

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        setProcessing(true);

        try {
            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error("Unable to load Razorpay. Please try again.");
            }

            // Step 1: Create the booking and Razorpay order on the backend.
            const bookingResponse = await api.post("bookings/", {
                flight: flight.id,
                number_of_seats: numberOfSeats,
                contact_email: contactEmail.trim(),
                contact_phone: contactPhone.trim(),
                passengers: passengers.map((passenger) => ({
                    ...passenger,
                    full_name: passenger.full_name.trim(),
                })),
            });

            const razorpayData = bookingResponse.data.razorpay;

            if (!razorpayData?.order_id || !razorpayData?.key_id) {
                throw new Error("Payment order could not be created.");
            }

            // Step 2: Open Razorpay Checkout.
            const options = {
                key: razorpayData.key_id,
                amount: razorpayData.amount,
                currency: razorpayData.currency || "INR",
                name: "AirBooking",
                description: `Flight booking - ${flight.flight_number || ""}`,
                order_id: razorpayData.order_id,

                prefill: {
                    name: passengers[0]?.full_name || "",
                    email: contactEmail.trim(),
                    contact: contactPhone.trim(),
                },

                theme: {
                    color: "#087eae",
                },

                // Step 3: Verify payment signature on the Django backend.
                handler: async function (paymentResponse) {
                    try {
                        const verificationResponse = await api.post(
                            "bookings/verify-payment/",
                            {
                                razorpay_order_id: paymentResponse.razorpay_order_id,
                                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                                razorpay_signature: paymentResponse.razorpay_signature,
                            }
                        );

                        if (verificationResponse.data) {
                            alert("Payment successful! Your booking is confirmed.");
                            navigate("/my-trips");
                        }
                    } catch (verificationError) {
                        console.error(
                            "Payment verification error:",
                            verificationError
                        );

                        setError(
                            "Payment verification could not be completed. Please check My Trips or contact support before trying to pay again."
                        );

                        setProcessing(false);
                    }
                },

                modal: {
                    ondismiss: function () {
                        setProcessing(false);
                    },
                },
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", function (response) {
                setError(
                    response.error?.description ||
                    "Payment failed. Please try again."
                );
                setProcessing(false);
            });

            razorpay.open();

        } catch (requestError) {
            console.error("Booking error:", requestError);

            const backendMessage =
                requestError.response?.data?.error ||
                requestError.response?.data?.detail ||
                requestError.response?.data?.message;

            setError(
                backendMessage ||
                requestError.message ||
                "Unable to process your booking. Please try again."
            );

            setProcessing(false);
        }
    };

    if (!flight) {
        return (
            <div className="passenger-page">
                <div className="passenger-container">
                    <button
                        type="button"
                        className="back-home-button"
                        onClick={() => navigate("/home")}
                    >
                        Back to Home
                    </button>

                    <div className="passenger-error">
                        No flight selected. Please return to Home and search
                        for a flight.
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="passenger-page">
            <div className="passenger-container">

                {/* Page heading and Back to Home button */}
                <div className="passenger-header">
                    <div>
                        <h1>Passenger Details</h1>
                        <p>Enter your details carefully to continue booking.</p>
                    </div>

                    <button
                        type="button"
                        className="back-home-button"
                        onClick={() => navigate("/home")}
                    >
                         Back to Home
                    </button>
                </div>

                {/* Flight information */}
                <div className="passenger-flight-card">
                    <h2>Flight Information</h2>

                    <div className="flight-info-grid">
                        <div>
                            <span>Airline</span>
                            <strong>{flight.airline || "Airline"}</strong>
                        </div>

                        <div>
                            <span>Flight Number</span>
                            <strong>{flight.flight_number || "N/A"}</strong>
                        </div>

                        <div>
                            <span>From</span>
                            <strong>
                                {flight.departure_city || flight.departure_airport}
                            </strong>
                        </div>

                        <div>
                            <span>To</span>
                            <strong>
                                {flight.arrival_city || flight.arrival_airport}
                            </strong>
                        </div>

                        <div>
                            <span>Departure</span>
                            <strong>
                                {flight.departure_time
                                    ? new Date(flight.departure_time).toLocaleString()
                                    : "N/A"}
                            </strong>
                        </div>

                        <div>
                            <span>Arrival</span>
                            <strong>
                                {flight.arrival_time
                                    ? new Date(flight.arrival_time).toLocaleString()
                                    : "N/A"}
                            </strong>
                        </div>

                        <div>
                            <span>Passengers</span>
                            <strong>{numberOfSeats}</strong>
                        </div>

                        <div>
                            <span>Price per passenger</span>
                            <strong>₹{Number(flight.price || 0).toLocaleString("en-IN")}</strong>
                        </div>
                    </div>

                    <div className="total-price">
                        Total Amount: ₹{totalPrice.toLocaleString("en-IN")}
                    </div>
                </div>

                {/* Passenger and contact form */}
                <form onSubmit={handlePayment} className="passenger-form">

                    <div className="section-heading">
                        <h2>Passenger Information</h2>
                        <p>Enter the details of all passengers travelling.</p>
                    </div>

                    {passengers.map((passenger, index) => (
                        <div className="passenger-card" key={index}>
                            <h3>Passenger {index + 1}</h3>

                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Full Name *</label>
                                    <input
                                        type="text"
                                        value={passenger.full_name}
                                        onChange={(e) =>
                                            updatePassenger(
                                                index,
                                                "full_name",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Enter full name"
                                        maxLength={150}
                                        autoComplete="name"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Date of Birth *</label>
                                    <input
                                        type="date"
                                        value={passenger.date_of_birth}
                                        max={today}
                                        onChange={(e) =>
                                            updatePassenger(
                                                index,
                                                "date_of_birth",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Gender *</label>
                                    <select
                                        value={passenger.gender}
                                        onChange={(e) =>
                                            updatePassenger(
                                                index,
                                                "gender",
                                                e.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Passenger Type *</label>
                                    <select
                                        value={passenger.passenger_type}
                                        onChange={(e) =>
                                            updatePassenger(
                                                index,
                                                "passenger_type",
                                                e.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="Adult">Adult</option>
                                        <option value="Child">Child</option>
                                        <option value="Infant">Infant</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))}

                    <div className="section-heading contact-heading">
                        <h2>Contact Information</h2>
                        <p>Booking updates and confirmation will be sent here.</p>
                    </div>

                    <div className="passenger-card">
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Email Address *</label>
                                <input
                                    type="email"
                                    value={contactEmail}
                                    onChange={(e) => setContactEmail(e.target.value)}
                                    placeholder="example@email.com"
                                    maxLength={254}
                                    autoComplete="email"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Indian Mobile Number *</label>
                                <input
                                    type="tel"
                                    value={contactPhone}
                                    onChange={(e) =>
                                        setContactPhone(
                                            e.target.value.replace(/\D/g, "").slice(0, 10)
                                        )
                                    }
                                    placeholder="10-digit mobile number"
                                    inputMode="numeric"
                                    maxLength={10}
                                    autoComplete="tel-national"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* Cancellation policy */}
                    <div className="cancellation-policy">
                        <h3>Cancellation Policy</h3>

                        <div className="policy-row">
                            <span>Booking Amount</span>
                            <strong>₹{totalPrice.toLocaleString("en-IN")}</strong>
                        </div>

                        <div className="policy-row">
                            <span>Cancellation Fee (10%)</span>
                            <strong>₹{cancellationFee.toLocaleString("en-IN")}</strong>
                        </div>

                        <div className="policy-note">
                            <small>
                                Cancellation is allowed only up to 6 hours before flight departure.
                                Cancellations made within the last 6 hours are not permitted, and no refund will be provided.
                            </small>
                        </div>

                        <div className="policy-row refund-row">
                            <span>Estimated Refund (90%)</span>
                            <strong>₹{estimatedRefund.toLocaleString("en-IN")}</strong>
                        </div>

                        <p>
                            This is an illustrative cancellation policy for this
                            project. Actual airline cancellation rules may differ.
                        </p>
                    </div>

                    {error && (
                        <div className="passenger-error" role="alert">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="payment-button"
                        disabled={processing}
                    >
                        {processing
                            ? "Processing..."
                            : `Continue to Payment – ₹${totalPrice.toLocaleString("en-IN")}`}
                    </button>

                    <p className="secure-payment-note">
                        <span>🔒</span> Secure payment through Razorpay
                    </p>
                </form>
            </div>
        </div>
    );
}

export default PassengerDetails;