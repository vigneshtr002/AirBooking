

import React from "react";
import { Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
    return (
        <nav className="navbar">
            <div className="nav-logo">
                <Link to="/">AirBooking</Link>
            </div>

            <div className="nav-links">
                <Link to="/">Home</Link>
                <Link to="/my-trips">My Trips</Link>
                <Link to="/login">Login</Link>
                <Link to="/register" className="register-btn">
                    Register
                </Link>
            </div>
        </nav>
    );
}

export default Navbar;