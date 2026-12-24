
import React, { useState } from "react";
import Books from "./pages/Books";
import Settings from "./pages/Settings";
import Students from "./pages/Students";
import Reports from "./pages/Reports";
import StudentActivity from "./pages/StudentActivity";
import ReadingHistory from "./pages/ReadingHistory";
import MyProfile from "./pages/MyProfile";

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate
} from "react-router-dom";

import {
  Library,
  ShieldCheck,
  GraduationCap,
  ArrowLeft,
  BookOpen
} from "lucide-react";

import {
  AdminDashboardView,
  StudentDashboardView
} from "./pages/Dashboards";

import IssuedBooks from "./pages/IssuedBooks";
import StudentBooks from "./pages/StudentBooks";
import MyIssuedBooks from "./pages/MyIssuedBooks";

import "./App.css";

// API URL
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// HOME PAGE
function Home() {
  return (
    <div className="home">
      <nav className="nav">
        <h2>
          <Library size={26} />
          Libra<span>Space</span>
        </h2>
        <span>YOUR SMART LIBRARY</span>
      </nav>

      <section className="hero">
        <div className="tag">WELCOME TO LIBRASPACE</div>

        <h1>
          Discover a world
          <br />
          of <span>knowledge.</span>
        </h1>

        <p className="sub">
          Your smart library management system.
          <br />
          Explore books, manage your reading journey
          and discover something new every day.
        </p>

        <div className="login-cards">
          <div className="login-card admin">
            <ShieldCheck size={35} />
            <h2>Administrator</h2>
            <p>
              Manage books, students, issue records
              and library activities from one place.
            </p>
            <Link to="/admin-login">Admin Login</Link>
          </div>

          <div className="login-card student">
            <GraduationCap size={35} />
            <h2>Student</h2>
            <p>
              Explore the library, access your books
              and keep track of your reading journey.
            </p>
            <Link to="/student-login">Student Login</Link>

            <p style={{ marginTop: "18px", fontSize: "13px" }}>
              New student?{" "}
              <Link
                to="/student-register"
                style={{
                  background: "transparent",
                  color: "white",
                  padding: 0,
                  margin: 0,
                  textDecoration: "underline"
                }}
              >
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </section>

      <footer>
        © {new Date().getFullYear()} LibraSpace Library Management System
      </footer>
    </div>
  );
}

// LOGIN AND REGISTER PAGE
function Login({ role, register = false }) {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isAdmin = role === "admin";

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const endpoint = register
        ? `${API_URL}/auth/register`
        : `${API_URL}/auth/login`;

      const payload = register
        ? { name, email, password }
        : { email, password, role };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (register) {
        alert("Account created successfully! Please login.");
        navigate("/student-login");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "admin") {
        navigate("/admin-dashboard");
      } else {
        navigate("/student-dashboard");
      }
    } catch (err) {
      setError(err.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <Link to="/" className="back">
          <ArrowLeft size={15} /> Back to Home
        </Link>

        <div className="login-icon">
          {isAdmin ? (
            <ShieldCheck size={42} />
          ) : (
            <GraduationCap size={42} />
          )}
        </div>

        <h1>
          {register
            ? "Create Account"
            : isAdmin
            ? "Admin Login"
            : "Student Login"}
        </h1>

        <p className="sub">
          {register
            ? "Register to become a part of LibraSpace."
            : isAdmin
            ? "Welcome back, Administrator."
            : "Welcome back! Login to your library account."}
        </p>

        <form onSubmit={handleSubmit}>
          {register && (
            <>
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </>
          )}

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          {error && (
            <p
              style={{
                color: "#c0392b",
                fontSize: "13px",
                margin: "5px 0"
              }}
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : register
              ? "Create Account"
              : "Login"}
          </button>
        </form>

        {!isAdmin && (
          <div className="register-note">
            {register ? (
              <>
                Already have an account?{" "}
                <Link to="/student-login">Login here</Link>
              </>
            ) : (
              <>
                Don't have an account?{" "}
                <Link to="/student-register">Register here</Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// PROTECTED ROUTES
function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");

  if (!token || !userData) {
    return (
      <Navigate
        to={role === "admin" ? "/admin-login" : "/student-login"}
        replace
      />
    );
  }

  let user;

  try {
    user = JSON.parse(userData);
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return <Navigate to="/" replace />;
  }

  if (user.role !== role) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin-dashboard" : "/student-dashboard"}
        replace
      />
    );
  }

  return children;
}

// TEMPORARY MODULE PAGE
function SimplePage({ title }) {
  const navigate = useNavigate();

  return (
    <div className="dashboard">
      <div className="dash-content">
        <Link to="/" className="back">
          <ArrowLeft size={15} /> Home
        </Link>

        <h1>{title}</h1>

        <div className="dash-card">
          <BookOpen size={30} />
          <h3>{title}</h3>

          <p>
            This module is not connected to the frontend yet.
            It will be implemented in the next development step.
          </p>

          <button
            onClick={() => navigate(-1)}
            style={{
              marginTop: "15px",
              padding: "10px 18px",
              border: "none",
              borderRadius: "8px",
              background: "#193c38",
              color: "white",
              cursor: "pointer"
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

// ALL ROUTES
function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route
        path="/admin-login"
        element={<Login role="admin" />}
      />

      <Route
        path="/student-login"
        element={<Login role="student" />}
      />

      <Route
        path="/student-register"
        element={<Login role="student" register />}
      />

      <Route
        path="/admin-dashboard"
        element={
          <ProtectedRoute role="admin">
            <AdminDashboardView />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student-dashboard"
        element={
          <ProtectedRoute role="student">
            <StudentDashboardView />
          </ProtectedRoute>
        }
      />

      <Route
        path="/books"
        element={
          <ProtectedRoute role="admin">
            <Books />
          </ProtectedRoute>
        }
      />

      <Route
        path="/students"
        element={
          <ProtectedRoute role="admin">
            <Students />
          </ProtectedRoute>
        }
      />

      {/* STUDENT ACTIVITY */}
      <Route
        path="/student-activity"
        element={
          <ProtectedRoute role="admin">
            <StudentActivity />
          </ProtectedRoute>
        }
      />

      <Route
        path="/issued-books"
        element={
          <ProtectedRoute role="admin">
            <IssuedBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/reports"
        element={
          <ProtectedRoute role="admin">
            <Reports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute role="admin">
            <Settings />
          </ProtectedRoute>
        }
      />

      {/* STUDENT BROWSE BOOKS */}
      <Route
        path="/student-books"
        element={
          <ProtectedRoute role="student">
            <StudentBooks />
          </ProtectedRoute>
        }
      />

      {/* STUDENT ISSUED BOOKS */}
      <Route
        path="/my-issued-books"
        element={
          <ProtectedRoute role="student">
            <MyIssuedBooks />
          </ProtectedRoute>
        }
      />

      <Route
        path="/reading-history"
        element={
          <ProtectedRoute role="student">
            <ReadingHistory />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute role="student">
            <MyProfile />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// MAIN APP
function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
