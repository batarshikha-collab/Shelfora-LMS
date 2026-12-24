
import React, { useState } from "react";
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
  BookOpen,
  Users,
  Star,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Clock,
  Bookmark
} from "lucide-react";

import Books from "./pages/Books";
import Settings from "./pages/Settings";
import Students from "./pages/Students";
import Reports from "./pages/Reports";
import StudentActivity from "./pages/StudentActivity";
import ReadingHistory from "./pages/ReadingHistory";
import MyProfile from "./pages/MyProfile";
import IssuedBooks from "./pages/IssuedBooks";
import StudentBooks from "./pages/StudentBooks";
import MyIssuedBooks from "./pages/MyIssuedBooks";
import LIBRARY_IMAGE from "./assets/libraspace_library_hero.png";

import {
  AdminDashboardView,
  StudentDashboardView
} from "./pages/Dashboards";

import "./App.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// const LIBRARY_IMAGE = "/src/assets/libraspace_library_hero.png";

// HOME PAGE
function Home() {
  return (
    <div className="home-page">
      <nav className="home-navbar">
        <Link to="/" className="home-logo">
          <Library size={30} />
          <span>LibraSpace</span>
        </Link>

        <div className="home-nav-links">
          <Link to="/student-login">Student Login</Link>
          <Link to="/admin-login" className="admin-nav-link">
            Admin Login
          </Link>
        </div>
      </nav>

      <section className="home-hero">
        <div className="home-hero-content">
          <span className="home-small-heading">
            YOUR SMART LIBRARY
          </span>

          <h1>
            Welcome to <span>LibraSpace</span>
          </h1>

          <p>
            Discover books, explore knowledge and make your
            learning journey smarter with LibraSpace.
          </p>

          <div className="home-buttons">
            <Link to="/student-login" className="home-primary-btn">
              Student Login <ArrowLeft size={18} />
            </Link>

            <Link to="/student-register" className="home-secondary-btn">
              Create Account
            </Link>
          </div>
        </div>

        <div className="home-hero-image">
          <img src={LIBRARY_IMAGE} alt="LibraSpace Library" />
        </div>
      </section>

      <section className="home-features">
        <div>
          <BookOpen />
          <h3>Explore Books</h3>
          <p>Discover books from different categories.</p>
        </div>

        <div>
          <Users />
          <h3>Smart Management</h3>
          <p>Manage your library activities easily.</p>
        </div>

        <div>
          <Star />
          <h3>Learn & Grow</h3>
          <p>Build your knowledge with every page.</p>
        </div>
      </section>

      <footer className="home-footer">
        © 2026 LibraSpace Library Management System
      </footer>
    </div>
  );
}

// LOGIN AND REGISTRATION
function Login({ role, register = false }) {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isAdmin = role === "admin";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (register && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError("Please enter email and password.");
      return;
    }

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

      if (!data.token || !data.user) {
        throw new Error("Login response is incomplete.");
      }

      if (data.user.role !== role) {
        throw new Error(
          `Please use the ${data.user.role} login page.`
        );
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

  // ADMIN LOGIN DESIGN
  if (isAdmin) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card">
          <div className="admin-login-brand">
            <Link to="/" className="admin-back-home">
              <ArrowLeft size={18} /> Back to Home
            </Link>

            <div className="admin-brand-content">
              <div className="admin-brand-logo">
                <Library size={45} />
              </div>

              <h1>LibraSpace</h1>
              <p className="admin-brand-tagline">
                YOUR SMART LIBRARY
              </p>

              <div className="admin-brand-divider"></div>

              <h2>Manage Knowledge.</h2>
              <p>Manage your library with confidence.</p>
            </div>

            <img
              className="admin-brand-image"
              src={LIBRARY_IMAGE}
              alt="Library"
            />
          </div>

          <div className="admin-login-form-section">
            <div className="admin-shield">
              <ShieldCheck size={34} />
            </div>

            <h2 className="admin-login-heading">
              Admin Login
            </h2>

            <p className="admin-login-subtitle">
              Welcome back! Login to your admin account.
            </p>

            <form
              className="admin-login-form"
              onSubmit={handleSubmit}
            >
              <label>Email Address</label>
              <div className="admin-input-group">
                <Mail size={19} />
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <label>Password</label>
              <div className="admin-input-group">
                <LockKeyhole size={19} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="admin-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <div className="admin-login-options">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember Me
                </label>

                <Link to="/student-login">
                  Student Login
                </Link>
              </div>

              {error && (
                <p className="admin-login-error">{error}</p>
              )}

              <button
                type="submit"
                className="admin-login-submit"
                disabled={loading}
              >
                <LogIn size={20} />
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            <div className="admin-login-bottom">
              Secure Admin Access
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STUDENT LOGIN AND REGISTRATION DESIGN
  return (
    <div className="student-login-page">
      <div className="student-login-layout">

        <div className="student-brand-panel">
          <Link to="/" className="student-back-home">
            <ArrowLeft size={18} /> Back to Home
          </Link>

          <div className="student-brand-main">
            <div className="student-brand-logo">
              <BookOpen size={66} />
            </div>

            <h1>
              Libra<span>Space</span>
            </h1>

            <p className="student-brand-tagline">
              YOUR SMART LIBRARY
            </p>

            <div className="student-brand-line"></div>

            <h2>Read · Learn · Grow</h2>

            <p className="student-brand-description">
              Explore a world of knowledge with LibraSpace.
            </p>
          </div>

          <div className="student-library-photo">
            <img src={LIBRARY_IMAGE} alt="Beautiful library" />
          </div>

          <div className="student-brand-features">
            <div>
              <BookOpen size={27} />
              <span>Browse<br />Books</span>
            </div>

            <div>
              <Clock size={27} />
              <span>Track Your<br />Reading</span>
            </div>

            <div>
              <Star size={27} />
              <span>Discover<br />More</span>
            </div>
          </div>
        </div>

        <div className="student-form-panel">
          <div className="student-form-card">
            <div className="student-form-back">
              <Link to="/">
                <ArrowLeft size={17} /> Back to Home
              </Link>
            </div>

            <div className="student-form-icon">
              <GraduationCap size={55} />
            </div>

            <h2>
              {register ? "Create Account" : "Student Login"}
            </h2>

            <p className="student-form-subtitle">
              {register
                ? "Join LibraSpace and start your learning journey."
                : "Welcome back! Login to your library account."}
            </p>

            <div className="student-gold-divider">
              <span></span>
              <Star size={17} />
              <span></span>
            </div>

            <form onSubmit={handleSubmit} className="student-login-form">
              {register && (
                <>
                  <label>Full Name</label>
                  <div className="student-input-group">
                    <UserPlus size={20} />
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              <label>Email Address</label>
              <div className="student-input-group">
                <Mail size={20} />
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <label>Password</label>
              <div className="student-input-group">
                <LockKeyhole size={20} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="student-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword
                    ? <EyeOff size={20} />
                    : <Eye size={20} />}
                </button>
              </div>

              {!register && (
                <div className="student-login-options">
                  <label className="student-remember">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember Me
                  </label>

                  <span className="student-forgot-disabled">
                    Forgot Password?
                  </span>
                </div>
              )}

              {error && (
                <p className="student-login-error">{error}</p>
              )}

              <button
                type="submit"
                className="student-login-submit"
                disabled={loading}
              >
                <LogIn size={21} />
                {loading
                  ? "Please wait..."
                  : register
                    ? "Create Account"
                    : "Login"}
              </button>
            </form>

            <div className="student-form-bottom">
              {register ? (
                <>
                  Already have an account?{" "}
                  <Link to="/student-login">Login</Link>
                </>
              ) : (
                <>
                  Don't have an account?
                  <Link to="/student-register">
                    <UserPlus size={19} /> Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="student-login-footer">
        <BookOpen size={22} />
        © 2026 LibraSpace Library Management System
        <span>Knowledge is the key to a brighter future.</span>
      </footer>
    </div>
  );
}

// PROTECTED ROUTE
function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem("token");
  const storedUser = localStorage.getItem("user");

  if (!token || !storedUser) {
    return (
      <Navigate
        to={role === "admin" ? "/admin-login" : "/student-login"}
        replace
      />
    );
  }

  let user;

  try {
    user = JSON.parse(storedUser);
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

// APP ROUTES
function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/admin-login" element={<Login role="admin" />} />
      <Route path="/student-login" element={<Login role="student" />} />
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

      <Route
        path="/student-dashboard"
        element={
          <ProtectedRoute role="student">
            <StudentDashboardView />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student-books"
        element={
          <ProtectedRoute role="student">
            <StudentBooks />
          </ProtectedRoute>
        }
      />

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

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
