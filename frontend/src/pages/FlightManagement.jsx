
import React, { useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import "./FlightManagement.css";

function FlightManagement() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        flight_number: "",
        airline: "",
        departure_airport: "",
        arrival_airport: "",
        departure_city: "",
        arrival_city: "",
        departure_time: "",
        arrival_time: "",
        price: "",
        total_seats: "",
        available_seats: "",
        status: "On Time"
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (
            new Date(formData.arrival_time) <=
            new Date(formData.departure_time)
        ) {
            setError("Arrival time must be after departure time.");
            return;
        }

        if (Number(formData.price) <= 0) {
            setError("Ticket price must be greater than zero.");
            return;
        }

        if (
            Number(formData.total_seats) < 1 ||
            Number(formData.available_seats) < 0 ||
            Number(formData.available_seats) >
            Number(formData.total_seats)
        ) {
            setError("Please enter valid total and available seats.");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post(
                "flights/create/",
                {
                    ...formData,
                    price: Number(formData.price),
                    total_seats: Number(formData.total_seats),
                    available_seats: Number(formData.available_seats)
                }
            );

            setMessage("Flight added successfully!");

            setFormData({
                flight_number: "",
                airline: "",
                departure_airport: "",
                arrival_airport: "",
                departure_city: "",
                arrival_city: "",
                departure_time: "",
                arrival_time: "",
                price: "",
                total_seats: "",
                available_seats: "",
                status: "On Time"
            });

        } catch (err) {
            if (err.response?.data) {
                setError(JSON.stringify(err.response.data));
            } else {
                setError("Unable to connect to the server.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flight-management-container">

            {/* PAGE HEADER - OUTSIDE THE FORM */}

            <div className="flight-management-header">

                <button
                    className="flight-back-button"
                    type="button"
                    onClick={() => navigate("/admin")}
                >
                    Back to Dashboard
                </button>

                <button
                    className="view-flights-button"
                    type="button"
                    onClick={() => navigate("/admin/flights")}
                >
                    View All Flights
                </button>



                <h1>Flight Management</h1>

                <p>Add and manage flight details in AirBooking</p>

            </div>


            {/* WHITE FORM CARD */}

            <div className="flight-management-card">

                {message && (
                    <div className="flight-success">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="flight-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="flight-form-grid">

                        <div className="flight-form-group">
                            <label>Flight Number</label>
                            <input
                                type="text"
                                name="flight_number"
                                value={formData.flight_number}
                                onChange={handleChange}
                                placeholder="Example: AI202"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Airline</label>
                            <input
                                type="text"
                                name="airline"
                                value={formData.airline}
                                onChange={handleChange}
                                placeholder="Example: Air India"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Departure Airport</label>
                            <input
                                type="text"
                                name="departure_airport"
                                value={formData.departure_airport}
                                onChange={handleChange}
                                placeholder="Example: COK"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Arrival Airport</label>
                            <input
                                type="text"
                                name="arrival_airport"
                                value={formData.arrival_airport}
                                onChange={handleChange}
                                placeholder="Example: DEL"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Departure City</label>
                            <input
                                type="text"
                                name="departure_city"
                                value={formData.departure_city}
                                onChange={handleChange}
                                placeholder="Example: Kochi"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Arrival City</label>
                            <input
                                type="text"
                                name="arrival_city"
                                value={formData.arrival_city}
                                onChange={handleChange}
                                placeholder="Example: Delhi"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Departure Date & Time</label>
                            <input
                                type="datetime-local"
                                name="departure_time"
                                value={formData.departure_time}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Arrival Date & Time</label>
                            <input
                                type="datetime-local"
                                name="arrival_time"
                                value={formData.arrival_time}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Ticket Price (₹)</label>
                            <input
                                type="number"
                                name="price"
                                value={formData.price}
                                onChange={handleChange}
                                min="0.01"
                                step="0.01"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Total Seats</label>
                            <input
                                type="number"
                                name="total_seats"
                                value={formData.total_seats}
                                onChange={handleChange}
                                min="1"
                                step="1"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Available Seats</label>
                            <input
                                type="number"
                                name="available_seats"
                                value={formData.available_seats}
                                onChange={handleChange}
                                min="0"
                                step="1"
                                required
                            />
                        </div>

                        <div className="flight-form-group">
                            <label>Flight Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                            >
                                <option value="On Time">On Time</option>
                                <option value="Delayed">Delayed</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>

                    </div>

                    <button
                        type="submit"
                        className="flight-submit-button"
                        disabled={loading}
                    >
                        {loading ? "Adding Flight..." : "Add Flight"}
                    </button>

                </form>

            </div>

        </div>
    );
}

export default FlightManagement;
