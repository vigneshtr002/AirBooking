import { useNavigate } from "react-router-dom";
import "./Landing.css";

function Landing() {
    const navigate = useNavigate();

    return (
        <div className="landing-page">

            {/* Background Decorations */}
            <div className="landing-circle circle-one"></div>
            <div className="landing-circle circle-two"></div>

            {/* Navigation Header */}
            <header className="landing-header">
                <div className="landing-logo">
                    ✈ AirBooking
                </div>

                <span className="landing-tagline">
                    YOUR JOURNEY, OUR PRIORITY
                </span>
            </header>

            {/* Main Welcome Section */}
            <main className="landing-content">

                <div className="landing-icon">
                    ✈
                </div>

                <p className="landing-welcome">
                    YOUR JOURNEY ACROSS INDIA STARTS HERE
                </p>

                <h1>
                    Discover India
                    <span> with AirBooking</span>
                </h1>



                {/* Landing Buttons */}
                <div className="landing-buttons">

                    <button
                        className="landing-login-btn"
                        onClick={() => navigate("/login")}
                    >
                        Login
                        <span> →</span>
                    </button>

                    <button
                        className="landing-register-btn"
                        onClick={() => navigate("/register")}
                    >
                        Register
                        <span> →</span>
                    </button>

                </div>

                {/* Features */}
                <div className="landing-features">

                    <div className="landing-feature">
                        <span>✈</span>
                        <p>Easy Flight Booking</p>
                    </div>

                    <div className="landing-feature">
                        <span>🌍</span>
                        <p>Explore Destinations</p>
                    </div>

                    <div className="landing-feature">
                        <span>🔒</span>
                        <p>Secure Experience</p>
                    </div>

                </div>

            </main>

            {/* Footer */}
            <footer className="landing-footer">
                © 2026 AirBooking. All rights reserved.
            </footer>

        </div>
    );
}

export default Landing;