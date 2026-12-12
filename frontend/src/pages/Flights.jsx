

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Flights.css";

function Flights() {
    const location = useLocation();
    const navigate = useNavigate();

    const searchData = location.state || {};

    const origin = searchData.origin;
    const destination = searchData.destination;
    const departureDate = searchData.departure_date;

    const [flights, setFlights] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch available flights.
    useEffect(() => {
        const fetchFlights = async () => {
            setLoading(true);
            setError("");

            try {
                const params = {
                    available: "true",
                };

                if (origin) {
                    params.departure_airport = origin;
                }

                if (destination) {
                    params.arrival_airport = destination;
                }

                if (departureDate) {
                    params.departure_time__date = departureDate;
                }

                const response = await api.get("flights/", {
                    params,
                });

                const data = response.data;

                const flightList = Array.isArray(data)
                    ? data
                    : data.results || data.flights || [];

                setFlights(flightList);

            } catch (err) {
                console.error("Flight search error:", err);

                const errorData = err.response?.data;

                setError(
                    errorData?.detail ||
                    errorData?.error ||
                    "Unable to load flights. Please try again."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchFlights();

    }, [origin, destination, departureDate]);

    // Navigate to passenger details page.
    const handleBooking = (flight) => {
        const token = localStorage.getItem("access_token");

        if (!token) {
            alert("Please login before booking a flight.");
            navigate("/login");
            return;
        }

        navigate("/passenger-details", {
            state: {
                flight: flight,
                numberOfSeats: Number(searchData.passengers) || 1,
                searchData: searchData,
            },
        });
    };

    const formatDateTime = (dateTime) => {
        return new Date(dateTime).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    if (loading) {
        return (
            <h2 className="flight-message">
                Loading flights...
            </h2>
        );
    }

    if (error) {
        return (
            <div className="flight-message">
                <h2>{error}</h2>

                <button onClick={() => navigate("/home")}>
                    Search Again
                </button>
            </div>
        );
    }

    return (
        <div className="flights-page">

            <button
                className="flights-back-button"
                onClick={() => navigate("/home")}
            >
                Back to Home
            </button>

            <h1>Available Flights</h1>

            <p className="flight-subtitle">
                Find the best flight for your journey.
            </p>

            {flights.length === 0 ? (

                <div className="no-flights">
                    <h2>No Flights Found</h2>

                    <p>
                        No flights are available for your selected
                        airports and date.
                    </p>

                    <button onClick={() => navigate("/home")}>
                        Search Again
                    </button>
                </div>

            ) : (

                <div className="flight-list">

                    {flights.map((flight) => (

                        <div className="flight-card" key={flight.id}>

                            <div className="flight-header">
                                <h2>{flight.airline}</h2>
                                <span>{flight.flight_number}</span>
                            </div>

                            <div className="flight-route">

                                <div>
                                    <h3>{flight.departure_city}</h3>
                                    <p>{flight.departure_airport}</p>

                                    <small>
                                        {formatDateTime(flight.departure_time)}
                                    </small>
                                </div>

                                <div className="flight-arrow">
                                    ✈
                                </div>

                                <div>
                                    <h3>{flight.arrival_city}</h3>
                                    <p>{flight.arrival_airport}</p>

                                    <small>
                                        {formatDateTime(flight.arrival_time)}
                                    </small>
                                </div>

                            </div>

                            <div className="flight-footer">

                                <div>
                                    <p>Available Seats</p>
                                    <strong>{flight.available_seats}</strong>
                                </div>

                                <div>
                                    <p>Flight Status</p>
                                    <strong>{flight.status}</strong>
                                </div>

                                <div>
                                    <p>Ticket Price</p>
                                    <strong>₹{flight.price}</strong>
                                </div>

                            </div>

                            <button
                                className="book-btn"
                                onClick={() => handleBooking(flight)}
                                disabled={
                                    flight.available_seats <= 0 ||
                                    flight.status === "Cancelled"
                                }
                            >
                                Book Now
                            </button>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
}

export default Flights;