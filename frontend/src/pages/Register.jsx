
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";import "./Register.css";

function Register() {

    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        mobile_number: "",
        date_of_birth: "",
        address: "",
        username: "",
        password: "",
        confirm_password: "",
    });

    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleRegister = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");


        // Email validation: Gmail only
        const emailPattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

        if (!emailPattern.test(formData.email.trim())) {
            setError("Please enter a valid Gmail address ending with @gmail.com.");
            return;
        }

        // Mobile number: exactly 10 digits
        const mobilePattern = /^[0-9]{10}$/;

        if (!mobilePattern.test(formData.mobile_number)) {
            setError("Mobile number must contain exactly 10 digits.");
            return;
        }

        // Password: uppercase, digit, special character and minimum 8 characters
        const passwordPattern =
            /^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

        if (!passwordPattern.test(formData.password)) {
            setError(
                "Password must have at least 8 characters, one uppercase letter, one digit and one special character."
            );
            return;
        }

        // Confirm password
        if (formData.password !== formData.confirm_password) {
            setError("Passwords do not match.");
            return;
        }


        setLoading(true);

        try {
            const response = await fetch(
                "http://127.0.0.1:8000/api/auth/register/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(formData),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                const errorMessage =
                    data.message ||
                    data.error ||
                    Object.values(data).flat().join(" ") ||
                    "Registration failed.";

                setError(errorMessage);
                return;
            }

            setSuccess(
                data.message ||
                "Registration successful. Waiting for admin approval."
            );

            setFormData({
                first_name: "",
                last_name: "",
                email: "",
                mobile_number: "",
                date_of_birth: "",
                address: "",
                username: "",
                password: "",
                confirm_password: "",
            });

        } catch (err) {
            setError("Unable to connect to the server. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
            <div className="register-container">

                <button
                    type="button"
                    className="back-button"
                    onClick={() => navigate("/")}
                >
                    ← Back
                </button>

                <div className="register-card">

                <h1>Create Account</h1>

                <p className="register-subtitle">
                    Join AirBooking and start your journey.
                </p>

                <form onSubmit={handleRegister}>

                    {/* First Name and Last Name */}

                    <div className="register-row">

                        <div className="register-group">

                            <input
                                type="text"
                                name="first_name"
                                placeholder="Enter first name"
                                value={formData.first_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="register-group">

                            <input
                                type="text"
                                name="last_name"
                                placeholder="Enter last name"
                                value={formData.last_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                    </div>

                    {/* Email */}

                    <div className="register-group">

                        <input
                            type="email"
                            name="email"
                            placeholder="Enter Gmail address"
                            value={formData.email}
                            onChange={handleChange}
                            pattern="[a-zA-Z0-9._%+-]+@gmail\.com"
                            title="Please enter an email ending with @gmail.com"
                            required
                        />
                    </div>

                    {/* Mobile Number */}

                    <div className="register-group">

                        <input
                            type="tel"
                            name="mobile_number"
                            placeholder="Enter 10 digit mobile number"
                            value={formData.mobile_number}
                            onChange={handleChange}
                            inputMode="numeric"
                            pattern="[0-9]{10}"
                            maxLength="10"
                            title="Mobile number must contain exactly 10 digits"
                            required
                        />
                    </div>

                    {/* Date of Birth */}

                    <div className="register-group">

                        <input
                            type="text"
                            name="date_of_birth"
                            placeholder="Date of Birth"
                            onFocus={(e) => (e.target.type = "date")}
                            onBlur={(e) => {
                                if (!e.target.value) e.target.type = "text";
                            }}
                            value={formData.date_of_birth}
                            onChange={handleChange}
                            max={new Date().toISOString().split("T")[0]}
                            required
                        />
                    </div>

                    {/* Address */}

                    <div className="register-group">

                        <textarea
                            name="address"
                            placeholder="Enter your full address"
                            value={formData.address}
                            onChange={handleChange}
                            rows="3"
                            required
                        />
                    </div>

                    {/* Username */}

                    <div className="register-group">

                        <input
                            type="text"
                            name="username"
                            placeholder="Choose a username"
                            value={formData.username}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {/* Password */}

                    <div className="register-group">

                        <input
                            type="password"
                            name="password"
                            placeholder="Create a strong password"
                            value={formData.password}
                            onChange={handleChange}
                            minLength="8"
                            required
                        />
                        <p className="password-hint">
                            Minimum 8 characters, including one uppercase letter,
                            one number and one special character.
                        </p>
                    </div>

                    {/* Confirm Password */}

                    <div className="register-group">

                        <input
                            type="password"
                            name="confirm_password"
                            placeholder="Confirm password"
                            value={formData.confirm_password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {error && (
                        <p className="register-error">{error}</p>
                    )}

                    {success && (
                        <p className="register-success">{success}</p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Register"}
                    </button>

                </form>

                <p className="login-link">
                    Already have an account?{" "}
                    <Link to="/login">Login here</Link>
                </p>

            </div>

        </div>
    );
}

export default Register;
