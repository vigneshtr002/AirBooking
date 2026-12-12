import React from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

function AdminDashboard() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        localStorage.removeItem("token");

        navigate("/login");
    };

    return (
        <div className="admin-dashboard">

            {/* Logout Button */}
            <button className="admin-logout-btn" onClick={handleLogout}>
                Logout
            </button>

            {/* Header */}
            <div className="admin-header">
                <div className="admin-header-icon">✈</div>

                <h1>AirBooking Admin Dashboard</h1>

                <p>Manage users, flights and bookings with ease.</p>
            </div>

            {/* Dashboard Cards */}
            <div className="admin-cards">

                <div className="admin-card user-card">
                    <div className="admin-icon">👥</div>

                    <h2>User Management</h2>

                    <p>
                        View registered users and approve or reject
                        their account registrations.
                    </p>

                    <Link to="/admin/users" className="admin-card-button">
                        Manage Users <span>→</span>
                    </Link>
                </div>

                <div className="admin-card flight-card">
                    <div className="admin-icon">✈️</div>

                    <h2>Flight Management</h2>

                    <p>
                        Add new flights, update flight information
                        and manage flight status.
                    </p>

                    <Link to="/admin/flight-management" className="admin-card-button">
                        Manage Flights <span>→</span>
                    </Link>
                </div>

            </div>

            {/* Footer */}
            <footer className="admin-footer">
                © 2026 AirBooking. All rights reserved.
            </footer>

        </div>
    );
}

export default AdminDashboard;