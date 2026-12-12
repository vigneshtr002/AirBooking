


import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AllFlights.css";

function AllFlights() {
    const navigate = useNavigate();

    const [flights, setFlights] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingFlight, setEditingFlight] = useState(null);
    const [formData, setFormData] = useState({});

    const [searchTerm, setSearchTerm] = useState("");

    const getErrorMessage = (err) => {
        const data = err.response?.data;

        if (typeof data === "string") return data;
        if (data?.error) return data.error;
        if (data?.detail) return data.detail;

        if (data && typeof data === "object") {
            return Object.entries(data)
                .map(([field, messages]) => {
                    const message = Array.isArray(messages)
                        ? messages.join(", ")
                        : String(messages);

                    return `${field}: ${message}`;
                })
                .join("\n");
        }

        return err.message || "Something went wrong.";
    };

    const fetchFlights = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("flights/admin/all/");

            const data = response.data;

            setFlights(
                Array.isArray(data) ? data : data.results || []
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFlights();
    }, []);

    const formatDateTime = (value) => {
        if (!value) return "-";

        return new Date(value).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };


        // SEARCH AND SORT FLIGHTS
    const filteredFlights = [...flights].sort((a, b) => {
        const search = searchTerm.trim().toLowerCase();

        if (!search) return 0;

        const getSearchText = (flight) => {
            return [
                flight.flight_number,
                flight.airline,
                flight.departure_city,
                flight.arrival_city,
                flight.departure_airport,
                flight.arrival_airport,
                flight.status,
                flight.departure_time,
                flight.arrival_time,
                formatDateTime(flight.departure_time),
                formatDateTime(flight.arrival_time),
            ]
                .join(" ")
                .toLowerCase();
        };

        const aMatches = getSearchText(a).includes(search);
        const bMatches = getSearchText(b).includes(search);

        return Number(bMatches) - Number(aMatches);
    });



    const toDateTimeLocal = (value) => {
        if (!value) return "";

        const date = new Date(value);

        const offset = date.getTimezoneOffset();
        const localDate = new Date(
            date.getTime() - offset * 60000
        );

        return localDate.toISOString().slice(0, 16);
    };

    const handleEdit = (flight) => {
        setError("");
        setSuccess("");
        setEditingFlight(flight);

        setFormData({
            flight_number: flight.flight_number || "",
            airline: flight.airline || "",
            departure_airport: flight.departure_airport || "",
            arrival_airport: flight.arrival_airport || "",
            departure_city: flight.departure_city || "",
            arrival_city: flight.arrival_city || "",
            departure_time: toDateTimeLocal(flight.departure_time),
            arrival_time: toDateTimeLocal(flight.arrival_time),
            price: flight.price || "",
            total_seats: flight.total_seats ?? "",
            status: flight.status || "On Time",
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (
            !formData.flight_number.trim() ||
            !formData.airline.trim() ||
            !formData.departure_airport.trim() ||
            !formData.arrival_airport.trim() ||
            !formData.departure_city.trim() ||
            !formData.arrival_city.trim()
        ) {
            setError("Please fill in all flight details.");
            return;
        }

        if (formData.departure_airport === formData.arrival_airport) {
            setError("Departure and arrival airports cannot be the same.");
            return;
        }

        if (
            new Date(formData.arrival_time) <=
            new Date(formData.departure_time)
        ) {
            setError("Arrival time must be after departure time.");
            return;
        }

        if (Number(formData.price) <= 0) {
            setError("Price must be greater than zero.");
            return;
        }

        if (
            Number(formData.total_seats) < 1 ||
            !Number.isInteger(Number(formData.total_seats))
        ) {
            setError("Total seats must be at least 1.");
            return;
        }

        try {
            const payload = {
                ...formData,
                flight_number: formData.flight_number.trim(),
                airline: formData.airline.trim(),
                departure_airport: formData.departure_airport.trim().toUpperCase(),
                arrival_airport: formData.arrival_airport.trim().toUpperCase(),
                departure_city: formData.departure_city.trim(),
                arrival_city: formData.arrival_city.trim(),
                departure_time: new Date(
                    formData.departure_time
                ).toISOString(),
                arrival_time: new Date(
                    formData.arrival_time
                ).toISOString(),
                price: Number(formData.price),
                total_seats: Number(formData.total_seats),
            };

            const response = await api.patch(
                `flights/update/${editingFlight.id}/`,
                payload
            );

            setSuccess(
                response.data.message || "Flight updated successfully."
            );

            setEditingFlight(null);
            await fetchFlights();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const handleDelete = async (flight) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete flight ${flight.flight_number}?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            const response = await api.delete(
                `flights/delete/${flight.id}/`
            );

            setSuccess(
                response.data.message || "Flight deleted successfully."
            );

            await fetchFlights();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const closeEditForm = () => {
        setEditingFlight(null);
        setError("");
    };

    return (
        <div className="all-flights-page">

            <div className="all-flights-header">
            <button
                className="all-flights-back"
                onClick={() => navigate("/admin/flight-management")}
                type="button"
            >
                Back
            </button>

                <h1>All Flights</h1>

                <p>
                    View and manage all flights added to AirBooking.
                </p>

                <button
                    className="refresh-flights-button"
                    onClick={fetchFlights}
                    type="button"
                >
                    Refresh Flights
                </button>
            </div>

            <div className="all-flights-content">


             {/* SEARCH BAR */}
                <div className="all-flights-search">
                    <input
                        type="text"
                        placeholder="Search by flight number, airline, city, airport, date or time..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />

                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm("")}
                        >
                            Clear
                        </button>
                    )}
                </div>

                {error && (
                    <div className="all-flights-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="all-flights-success">
                        {success}
                    </div>
                )}

                {loading ? (
                    <div className="all-flights-message">
                        Loading flights...
                    </div>
                ) : flights.length === 0 ? (
                    <div className="all-flights-message">
                        No flights have been added yet.
                    </div>
                ) : (
                    <div className="all-flights-table-wrapper">

                        <table className="all-flights-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Flight Number</th>
                                    <th>Airline</th>
                                    <th>Departure</th>
                                    <th>Arrival</th>
                                    <th>Departure Time</th>
                                    <th>Arrival Time</th>
                                    <th>Price</th>
                                    <th>Total Seats</th>
                                    <th>Available Seats</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredFlights.map((flight) => (

                                    <tr key={flight.id}>
                                        <td>{flight.id}</td>

                                        <td>
                                            <strong>
                                                {flight.flight_number}
                                            </strong>
                                        </td>

                                        <td>{flight.airline}</td>

                                        <td>
                                            {flight.departure_city}
                                            <br />
                                            <small>
                                                {flight.departure_airport}
                                            </small>
                                        </td>

                                        <td>
                                            {flight.arrival_city}
                                            <br />
                                            <small>
                                                {flight.arrival_airport}
                                            </small>
                                        </td>

                                        <td>
                                            {formatDateTime(
                                                flight.departure_time
                                            )}
                                        </td>

                                        <td>
                                            {formatDateTime(
                                                flight.arrival_time
                                            )}
                                        </td>

                                        <td>
                                            ₹{Number(flight.price).toLocaleString("en-IN")}
                                        </td>

                                        <td>{flight.total_seats}</td>

                                        <td>{flight.available_seats}</td>

                                        <td>
                                            <span
                                                className={`flight-status ${
                                                    flight.status === "On Time"
                                                        ? "status-on-time"
                                                        : flight.status === "Delayed"
                                                        ? "status-delayed"
                                                        : "status-cancelled"
                                                }`}
                                            >
                                                {flight.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="flight-action-buttons">

                                                <button
                                                    className="flight-edit-button"
                                                    onClick={() =>
                                                        handleEdit(flight)
                                                    }
                                                    type="button"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="flight-delete-button"
                                                    onClick={() =>
                                                        handleDelete(flight)
                                                    }
                                                    type="button"
                                                >
                                                    Delete
                                                </button>

                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                    </div>
                )}
            </div>

            {editingFlight && (
                <div className="flight-edit-overlay">

                    <div className="flight-edit-modal">

                        <div className="flight-edit-heading">
                            <h2>Edit Flight</h2>

                            <button
                                type="button"
                                onClick={closeEditForm}
                                className="flight-modal-close"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleUpdate}>

                            <div className="flight-edit-grid">

                                <div>
                                    <label>Flight Number</label>
                                    <input
                                        name="flight_number"
                                        value={formData.flight_number}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Airline</label>
                                    <input
                                        name="airline"
                                        value={formData.airline}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Departure Airport</label>
                                    <input
                                        name="departure_airport"
                                        value={formData.departure_airport}
                                        onChange={handleChange}
                                        maxLength={3}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Arrival Airport</label>
                                    <input
                                        name="arrival_airport"
                                        value={formData.arrival_airport}
                                        onChange={handleChange}
                                        maxLength={3}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Departure City</label>
                                    <input
                                        name="departure_city"
                                        value={formData.departure_city}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Arrival City</label>
                                    <input
                                        name="arrival_city"
                                        value={formData.arrival_city}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Departure Date and Time</label>
                                    <input
                                        type="datetime-local"
                                        name="departure_time"
                                        value={formData.departure_time}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Arrival Date and Time</label>
                                    <input
                                        type="datetime-local"
                                        name="arrival_time"
                                        value={formData.arrival_time}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Ticket Price (₹)</label>
                                    <input
                                        type="number"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        min="1"
                                        step="0.01"
                                        required
                                    />
                                </div>

                                <div>
                                    <label>Total Seats</label>
                                    <input
                                        type="number"
                                        name="total_seats"
                                        value={formData.total_seats}
                                        onChange={handleChange}
                                        min="1"
                                        required
                                    />
                                </div>

                                <div>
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

                                <div>
                                    <label>Available Seats</label>
                                    <input
                                        value={editingFlight.available_seats}
                                        disabled
                                    />
                                </div>

                            </div>

                            <div className="flight-edit-actions">

                                <button
                                    type="button"
                                    className="flight-cancel-edit"
                                    onClick={closeEditForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="flight-save-edit"
                                >
                                    Save Changes
                                </button>

                            </div>

                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AllFlights;