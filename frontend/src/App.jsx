import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Flights from "./pages/Flights";
import MyTrips from "./pages/MyTrips";
import AdminDashboard from "./pages/AdminDashboard";
import RegisteredUsers from "./pages/RegisteredUsers";
import FlightManagement from "./pages/FlightManagement";
import PassengerDetails from "./pages/PassengerDetails";
import AllFlights from "./pages/AllFlights";


// Protect pages that require login
function ProtectedRoute({ children }) {
    const token = localStorage.getItem("access_token");

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    return children;
}


function App() {

    return (
        <BrowserRouter>

            <Routes>

                {/* Public landing page */}
                <Route path="/" element={<Landing />} />

                {/* Public authentication pages */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />


                {/* Customer protected pages */}

                <Route
                    path="/home"
                    element={
                        <ProtectedRoute>
                            <Home />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/flights"
                    element={
                        <ProtectedRoute>
                            <Flights />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/my-trips"
                    element={
                        <ProtectedRoute>
                            <MyTrips />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/passenger-details"
                    element={
                        <ProtectedRoute>
                            <PassengerDetails />
                        </ProtectedRoute>
                    }
                />


                {/* Admin protected pages */}

                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/admin-dashboard"
                    element={
                        <ProtectedRoute>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/admin/users"
                    element={
                        <ProtectedRoute>
                            <RegisteredUsers />
                        </ProtectedRoute>
                    }
                />

                {/* Add Flight page */}
                <Route
                    path="/admin/flights"
                    element={
                        <ProtectedRoute>
                            <AllFlights />
                        </ProtectedRoute>
                    }
                />

                {/* All Flights page */}
                <Route
                    path="/admin/flight-management"
                    element={
                        <ProtectedRoute>
                            <FlightManagement />
                        </ProtectedRoute>
                    }
                />

            </Routes>

        </BrowserRouter>
    );
}

export default App;