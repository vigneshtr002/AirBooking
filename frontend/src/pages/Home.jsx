

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Home.css";

// Indian domestic airports only
const airports = [
    { city: "Kochi", name: "Cochin International Airport", code: "COK" },
    { city: "Bengaluru", name: "Kempegowda International Airport", code: "BLR" },
    { city: "Chennai", name: "Chennai International Airport", code: "MAA" },
    { city: "Mumbai", name: "Chhatrapati Shivaji Maharaj International Airport", code: "BOM" },
    { city: "Delhi", name: "Indira Gandhi International Airport", code: "DEL" },
    { city: "Hyderabad", name: "Rajiv Gandhi International Airport", code: "HYD" },
    { city: "Kolkata", name: "Netaji Subhas Chandra Bose International Airport", code: "CCU" },
    { city: "Ahmedabad", name: "Sardar Vallabhbhai Patel International Airport", code: "AMD" },
    { city: "Goa", name: "Manohar International Airport", code: "GOX" },
    { city: "Pune", name: "Pune Airport", code: "PNQ" },
    { city: "Calicut", name: "Calicut International Airport", code: "CCJ" },
    { city: "Kannur", name: "Kannur International Airport", code: "CNN" },
    { city: "Trivandrum", name: "Trivandrum International Airport", code: "TRV" },
];

function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function Home() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        origin: "",
        destination: "",
        departure_date: "",
        return_date: "",
        passengers: 1,
    });

    const [originText, setOriginText] = useState("");
    const [destinationText, setDestinationText] = useState("");
    const [activeField, setActiveField] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: name === "passengers" ? Number(value) : value,
        }));
    };

    const handleAirportInput = (field, value) => {
        if (field === "origin") {
            setOriginText(value);
        } else {
            setDestinationText(value);
        }

        setFormData((previous) => ({
            ...previous,
            [field]: "",
        }));

        setActiveField(field);
    };

    const handleAirportSelect = (field, airport) => {
        setFormData((previous) => ({
            ...previous,
            [field]: airport.code,
        }));

        if (field === "origin") {
            setOriginText(airport.city);
        } else {
            setDestinationText(airport.city);
        }

        setActiveField("");
    };

    const getSuggestions = (value) => {
        const search = value.trim().toLowerCase();

        if (!search) {
            return airports;
        }

        return airports.filter((airport) =>
            `${airport.city} ${airport.name} ${airport.code}`
                .toLowerCase()
                .includes(search)
        );
    };

    const handleSearch = (e) => {
        e.preventDefault();

        if (!formData.origin || !formData.destination) {
            alert("Please select both airports from the suggestions.");
            return;
        }

        if (formData.origin === formData.destination) {
            alert("Departure and destination airports cannot be the same.");
            return;
        }

        if (!formData.departure_date) {
            alert("Please select a departure date.");
            return;
        }

        if (formData.departure_date < getTodayDate()) {
            alert("Departure date cannot be in the past.");
            return;
        }

        if (
            formData.return_date &&
            formData.return_date < formData.departure_date
        ) {
            alert("Return date cannot be earlier than departure date.");
            return;
        }

        if (
            !Number.isInteger(formData.passengers) ||
            formData.passengers < 1 ||
            formData.passengers > 9
        ) {
            alert("Please select between 1 and 9 passengers.");
            return;
        }

        navigate("/flights", {
            state: formData,
        });
    };

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("token");

        navigate("/login");
    };

    return (
        <div className="home">

            <button className="logout-btn" onClick={handleLogout}>
                Logout
            </button>

            <section className="hero">
                <div className="hero-content">
                    <h1>Explore India with AirBooking</h1>
                    <p>
                        Discover amazing Indian destinations and book your flights with ease.
                    </p>
                </div>
            </section>

            <section className="search-section">
                <div className="search-card">
                    <h2>Search Your Flight</h2>

                    <form onSubmit={handleSearch}>
                        <div className="search-grid">

                            {/* FROM AIRPORT */}
                            <div className="form-group airport-field">
                                <label>From</label>

                                <input
                                    type="text"
                                    placeholder="Enter departure city or airport"
                                    value={originText}
                                    onFocus={() => setActiveField("origin")}
                                    onChange={(e) =>
                                        handleAirportInput("origin", e.target.value)
                                    }
                                    autoComplete="off"
                                    required
                                />

                                {activeField === "origin" && (
                                    <div className="airport-suggestions">
                                        {getSuggestions(originText).length > 0 ? (
                                            getSuggestions(originText).map((airport) => (
                                                <div
                                                    className="airport-option"
                                                    key={airport.code}
                                                    onMouseDown={() =>
                                                        handleAirportSelect("origin", airport)
                                                    }
                                                >
                                                    <div>
                                                        <strong>{airport.city}</strong>
                                                        <small>{airport.name}</small>
                                                    </div>

                                                    <span>{airport.code}</span>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="no-suggestions">
                                                No matching airports found.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* TO AIRPORT */}
                            <div className="form-group airport-field">
                                <label>To</label>

                                <input
                                    type="text"
                                    placeholder="Enter destination city or airport"
                                    value={destinationText}
                                    onFocus={() => setActiveField("destination")}
                                    onChange={(e) =>
                                        handleAirportInput("destination", e.target.value)
                                    }
                                    autoComplete="off"
                                    required
                                />

                                {activeField === "destination" && (
                                    <div className="airport-suggestions">
                                        {getSuggestions(destinationText).length > 0 ? (
                                            getSuggestions(destinationText).map((airport) => (
                                                <div
                                                    className="airport-option"
                                                    key={airport.code}
                                                    onMouseDown={() =>
                                                        handleAirportSelect("destination", airport)
                                                    }
                                                >
                                                    <div>
                                                        <strong>{airport.city}</strong>
                                                        <small>{airport.name}</small>
                                                    </div>

                                                    <span>{airport.code}</span>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="no-suggestions">
                                                No matching airports found.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* DEPARTURE DATE */}
                            <div className="form-group">
                                <label>Departure Date</label>

                                <input
                                    type="date"
                                    name="departure_date"
                                    min={getTodayDate()}
                                    value={formData.departure_date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            {/* RETURN DATE */}
                            <div className="form-group">
                                <label>Return Date (Optional)</label>

                                <input
                                    type="date"
                                    name="return_date"
                                    min={formData.departure_date || getTodayDate()}
                                    value={formData.return_date}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* PASSENGERS */}
                            <div className="form-group">
                                <label>Passengers</label>

                                <input
                                    type="number"
                                    name="passengers"
                                    min="1"
                                    max="9"
                                    value={formData.passengers}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                        </div>

                        <button type="submit" className="search-btn">
                            Search Flights
                        </button>
                    </form>
                </div>
            </section>

            <section className="features">
                <div className="feature-card my-trips-card">

                    <h3>My Trips</h3>

                    <p>
                        View your bookings, check flight details,
                        and manage your upcoming and completed journeys.
                    </p>

                    <button
                        className="my-trips-home-btn"
                        onClick={() => navigate("/my-trips")}
                    >
                        View My Bookings
                    </button>
                </div>
            </section>

            <footer className="footer">
                <p>© 2026 AirBooking. All rights reserved.</p>
            </footer>

        </div>
    );
}

export default Home;