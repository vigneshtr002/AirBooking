import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./MyTrips.css";

function MyTrips() {
    const [bookings, setBookings] = useState([]);
    const [activeTab, setActiveTab] = useState("active");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedBooking, setSelectedBooking] = useState(null);
    const [cancellationReason, setCancellationReason] = useState("");
    const [cancelling, setCancelling] = useState(false);
    const [cancelError, setCancelError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const navigate = useNavigate();

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("bookings/my-trips/");
            const data = response.data;

            setBookings(
                Array.isArray(data) ? data : (data.results || [])
            );
        } catch (err) {
            console.error("My Trips error:", err);

            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to load your trips. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const isCancelled = (booking) => {
        return (
            booking.booking_status?.toLowerCase() === "cancelled" ||
            booking.flight_status?.toLowerCase() === "cancelled"
        );
    };

    const isCompleted = (booking) => {
        if (isCancelled(booking)) return false;

        return (
            booking.booking_status?.toLowerCase() === "completed" ||
            (
                booking.arrival_time &&
                new Date(booking.arrival_time).getTime() < Date.now()
            )
        );
    };

    const isActive = (booking) => {
        return !isCancelled(booking) && !isCompleted(booking);
    };

    const canCancelBooking = (booking) => {
        return (
            booking.booking_status?.toLowerCase() === "confirmed" &&
            booking.payment_status?.toLowerCase() === "paid" &&
            booking.departure_time &&
            new Date(booking.departure_time).getTime() > Date.now() &&
            booking.flight_status?.toLowerCase() !== "cancelled"
        );
    };

    const filteredBookings = bookings.filter((booking) => {
        if (activeTab === "active") return isActive(booking);
        if (activeTab === "completed") return isCompleted(booking);
        if (activeTab === "cancelled") return isCancelled(booking);
        return false;
    });

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatTime = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    };

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        });
    };

    const getBookingStatus = (booking) => {
        if (isCancelled(booking)) return "Cancelled";
        if (isCompleted(booking)) return "Completed";

        return booking.booking_status || "Pending";
    };

    const openCancellation = (booking) => {
        setSelectedBooking(booking);
        setCancellationReason("");
        setCancelError("");
        setSuccessMessage("");
    };

    const closeCancellation = () => {
        if (cancelling) return;

        setSelectedBooking(null);
        setCancellationReason("");
        setCancelError("");
    };

    const confirmCancellation = async () => {
        if (!selectedBooking || cancelling) return;

        const reason = cancellationReason.trim();

        if (!reason) {
            setCancelError("Please enter a reason for cancelling this booking.");
            return;
        }

        if (reason.length > 500) {
            setCancelError("Cancellation reason cannot exceed 500 characters.");
            return;
        }

        try {
            setCancelling(true);
            setCancelError("");

            await api.post(
                `bookings/cancel/${selectedBooking.id}/`,
                {
                    reason: reason,
                    cancellation_reason: reason,
                }
            );

            setSelectedBooking(null);
            setCancellationReason("");
            setSuccessMessage(
                "Your cancellation request has been submitted. The refund status is shown in Cancelled Trips."
            );

            setActiveTab("cancelled");
            await fetchBookings();

        } catch (err) {
            console.error("Cancellation error:", err);

            setCancelError(
                err.response?.data?.error ||
                err.response?.data?.detail ||
                err.response?.data?.message ||
                "Unable to cancel this booking. Please try again or contact support."
            );
        } finally {
            setCancelling(false);
        }
    };

    if (loading) {
        return (
            <div className="mytrips-page">
                <div className="mytrips-message">
                    Loading your trips...
                </div>
            </div>
        );
    }

    return (
        <div className="mytrips-page">

            <div className="mytrips-header">
                <div>
                    <h1>My Trips</h1>
                    <p>Manage and view all your flight bookings.</p>
                </div>

                <button
                    className="back-home-btn"
                    onClick={() => navigate("/home")}
                >
                    Back to Home
                </button>
            </div>

            {error && (
                <div className="mytrips-error">
                    {error}
                    <button onClick={fetchBookings}>Retry</button>
                </div>
            )}

            {successMessage && (
                <div className="mytrips-success" role="status">
                    {successMessage}
                    <button onClick={() => setSuccessMessage("")}>×</button>
                </div>
            )}

            <div className="mytrips-tabs">
                <button
                    className={activeTab === "active" ? "selected" : ""}
                    onClick={() => setActiveTab("active")}
                >
                    Active Trips
                    <span>{bookings.filter(isActive).length}</span>
                </button>

                <button
                    className={activeTab === "completed" ? "selected" : ""}
                    onClick={() => setActiveTab("completed")}
                >
                    Completed
                    <span>{bookings.filter(isCompleted).length}</span>
                </button>

                <button
                    className={activeTab === "cancelled" ? "selected" : ""}
                    onClick={() => setActiveTab("cancelled")}
                >
                    Cancelled
                    <span>{bookings.filter(isCancelled).length}</span>
                </button>
            </div>

            <div className="mytrips-list">

                {filteredBookings.length === 0 ? (
                    <div className="mytrips-empty">
                        <div className="empty-icon">✈</div>
                        <h2>No trips found</h2>
                        <p>
                            You don't have any {
                                activeTab === "active"
                                    ? "active"
                                    : activeTab
                            } trips yet.
                        </p>
                    </div>
                ) : (
                    filteredBookings.map((booking) => (
                        <div className="trip-card" key={booking.id}>

                            <div className="trip-card-top">
                                <div>
                                    <h3>{booking.airline}</h3>
                                    <p>Flight: {booking.flight_number}</p>
                                </div>

                                <span
                                    className={`trip-status ${getBookingStatus(booking)
                                        .toLowerCase()
                                        .replaceAll(" ", "-")}`}
                                >
                                    {getBookingStatus(booking)}
                                </span>
                            </div>

                            <div className="trip-route">
                                <div className="trip-location">
                                    <h2>{booking.departure_airport}</h2>
                                    <p>{booking.departure_city}</p>
                                    <strong>{formatTime(booking.departure_time)}</strong>
                                    <small>{formatDate(booking.departure_time)}</small>
                                </div>

                                <div className="trip-line">
                                    <span>✈</span>
                                    <div></div>
                                </div>

                                <div className="trip-location">
                                    <h2>{booking.arrival_airport}</h2>
                                    <p>{booking.arrival_city}</p>
                                    <strong>{formatTime(booking.arrival_time)}</strong>
                                    <small>{formatDate(booking.arrival_time)}</small>
                                </div>
                            </div>

                            <div className="trip-details">
                                <div>
                                    <small>Booking Reference</small>
                                    <strong>{booking.booking_reference}</strong>
                                </div>

                                <div>
                                    <small>Passengers</small>
                                    <strong>{booking.number_of_seats}</strong>
                                </div>

                                <div>
                                    <small>Total Price</small>
                                    <strong>{formatPrice(booking.total_price)}</strong>
                                </div>

                                <div>
                                    <small>Payment</small>
                                    <strong className={
                                        booking.payment_status?.toLowerCase() === "paid"
                                            ? "payment-paid"
                                            : "payment-pending"
                                    }>
                                        {booking.payment_status}
                                    </strong>
                                </div>
                            </div>

                            {booking.passengers?.length > 0 && (
                                <div className="trip-passengers">
                                    <strong>Passenger Details</strong>

                                    {booking.passengers.map((passenger) => (
                                        <span key={passenger.id}>
                                            {passenger.full_name}
                                            {" "}({passenger.passenger_type})
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* Refund details shown for cancelled bookings */}
                            {isCancelled(booking) && (
                                <div className="trip-refund-details">
                                    <h4>Cancellation & Refund Details</h4>

                                    <div>
                                        <span>Cancellation Fee</span>
                                        <strong>
                                            {formatPrice(booking.cancellation_fee)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Refund Amount</span>
                                        <strong>
                                            {formatPrice(booking.refund_amount)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Refund Status</span>
                                        <strong>
                                            {booking.payment_status === "Refunded"
                                                ? "Refunded"
                                                : booking.payment_status === "Refund Pending"
                                                    ? "Refund Pending"
                                                    : booking.payment_status || "Not available"}
                                        </strong>
                                    </div>

                                    {booking.cancelled_at && (
                                        <div>
                                            <span>Cancelled On</span>
                                            <strong>{formatDate(booking.cancelled_at)}</strong>
                                        </div>
                                    )}

                                    {booking.cancellation_reason && (
                                        <p>
                                            <strong>Reason:</strong>{" "}
                                            {booking.cancellation_reason}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="trip-card-bottom">
                                <span>
                                    Booked on: {formatDate(booking.booking_date)}
                                </span>

                                <span>
                                    Flight Status: {booking.flight_status || "Not available"}
                                </span>
                            </div>

                            {/* Only eligible bookings get the cancel button */}
                            {canCancelBooking(booking) && (
                                <div className="trip-cancel-action">
                                    <button
                                        className="cancel-booking-btn"
                                        onClick={() => openCancellation(booking)}
                                    >
                                        Cancel Booking
                                    </button>
                                </div>
                            )}

                        </div>
                    ))
                )}

            </div>

            {/* Cancellation confirmation modal */}
            {selectedBooking && (
                <div className="cancel-modal-overlay">
                    <div className="cancel-modal">

                        <button
                            type="button"
                            className="cancel-modal-close"
                            onClick={closeCancellation}
                            disabled={cancelling}
                        >
                            ×
                        </button>

                        <h2>Cancel Flight Booking?</h2>

                        <p>
                            Are you sure you want to cancel booking{" "}
                            <strong>{selectedBooking.booking_reference}</strong>?
                        </p>

                        <div className="cancel-calculation">
                            <div>
                                <span>Original Booking Amount</span>
                                <strong>
                                    {formatPrice(selectedBooking.total_price)}
                                </strong>
                            </div>

                            <div>
                                <span>Cancellation Fee (10%)</span>
                                <strong>
                                    {formatPrice(
                                        selectedBooking.cancellation_fee ??
                                        Number(selectedBooking.total_price || 0) * 0.10
                                    )}
                                </strong>
                            </div>

                            <div className="estimated-refund">
                                <span>Estimated Refund (90%)</span>
                                <strong>
                                    {formatPrice(
                                        selectedBooking.refund_amount ??
                                        Number(selectedBooking.total_price || 0) * 0.90
                                    )}
                                </strong>
                            </div>
                        </div>

                        <label htmlFor="cancellation-reason">
                            Reason for cancellation *
                        </label>

                        <textarea
                            id="cancellation-reason"
                            value={cancellationReason}
                            onChange={(e) => setCancellationReason(e.target.value)}
                            placeholder="Please tell us why you want to cancel..."
                            maxLength={500}
                            rows={4}
                            disabled={cancelling}
                        />

                        <small className="reason-counter">
                            {cancellationReason.length}/500 characters
                        </small>

                        {cancelError && (
                            <div className="cancel-modal-error" role="alert">
                                {cancelError}
                            </div>
                        )}

                        <p className="refund-warning">
                            The refund amount is an estimate. The final refund
                            depends on the cancellation policy and payment
                            gateway response.
                        </p>

                        <div className="cancel-modal-actions">
                            <button
                                type="button"
                                className="keep-booking-btn"
                                onClick={closeCancellation}
                                disabled={cancelling}
                            >
                                Keep Booking
                            </button>

                            <button
                                type="button"
                                className="confirm-cancel-btn"
                                onClick={confirmCancellation}
                                disabled={cancelling}
                            >
                                {cancelling ? "Cancelling..." : "Confirm Cancellation"}
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default MyTrips;