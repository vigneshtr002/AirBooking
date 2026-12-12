

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./RegisteredUsers.css";

function RegisteredUsers() {

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchUsers = async () => {

        try {
            setLoading(true);
            setError("");

            const response = await API.get("auth/admin/users/");

            setUsers(response.data.users);

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load registered users. Please check admin login."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const approveUser = async (userId) => {

        try {
            setMessage("");

            const response = await API.post(
                `auth/admin/users/${userId}/approve/`
            );

            setMessage(response.data.message);

            fetchUsers();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to approve this user."
            );
        }
    };

    const rejectUser = async (userId) => {

        const reason = window.prompt(
            "Enter the reason for rejecting this user:"
        );

        if (reason === null) {
            return;
        }

        try {
            setMessage("");

            const response = await API.post(
                `auth/admin/users/${userId}/reject/`,
                { reason: reason }
            );

            setMessage(response.data.message);

            fetchUsers();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to reject this user."
            );
        }
    };

    return (
        <div className="registered-users-page">

            <div className="users-header">

                <div>
                    <h1>Registered Users</h1>
                    <p>Review and manage AirBooking user registrations.</p>
                </div>

                <Link to="/admin" className="back-button">
                    Back to Dashboard
                </Link>

            </div>

            <div className="users-summary">
                <h3>Total Registered Users: {users.length}</h3>
            </div>

            {message && (
                <div className="success-message">
                    {message}
                </div>
            )}

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="loading-text">Loading registered users...</p>
            ) : users.length === 0 ? (
                <p className="loading-text">No registered users found.</p>
            ) : (

                <div className="users-table-container">

                    <table className="users-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Username</th>
                                <th>Email</th>
                                <th>Mobile</th>
                                <th>Date of Birth</th>
                                <th>Address</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {users.map((user) => (

                                <tr key={user.id}>

                                    <td>{user.id}</td>

                                    <td>
                                        {user.first_name} {user.last_name}
                                    </td>

                                    <td>{user.username}</td>

                                    <td>{user.email}</td>

                                    <td>{user.mobile_number || "Not provided"}</td>

                                    <td>{user.date_of_birth || "Not provided"}</td>

                                    <td>{user.address || "Not provided"}</td>

                                    <td>
                                        <span className={`status ${user.approval_status.toLowerCase()}`}>
                                            {user.approval_status}
                                        </span>
                                    </td>

                                    <td>

                                        {user.approval_status === "Pending" ? (

                                            <div className="user-actions">

                                                <button
                                                    className="approve-button"
                                                    onClick={() => approveUser(user.id)}
                                                >
                                                    Approve
                                                </button>

                                                <button
                                                    className="reject-button"
                                                    onClick={() => rejectUser(user.id)}
                                                >
                                                    Reject
                                                </button>

                                            </div>

                                        ) : (

                                            <span className="action-completed">
                                                No action
                                            </span>

                                        )}

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </div>
    );
}

export default RegisteredUsers;