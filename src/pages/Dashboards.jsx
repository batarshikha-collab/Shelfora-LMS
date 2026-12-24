
import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  BookOpen,
  Users,
  BookMarked,
  Clock,
  TrendingUp,
  LogOut,
  ArrowUpRight,
  GraduationCap,
  CircleCheck,
  Library,
  ChartNoAxesCombined,
  Settings,
  Menu,
  X,
  CalendarDays,
  Star,
  Bell
} from "lucide-react";

import "./Dashboards.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// API REQUEST
async function apiRequest(endpoint) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not load data");
  }

  return data;
}

// DATE FORMAT
function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// DASHBOARD LAYOUT
function DashboardLayout({ admin = false, children }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

const adminLinks = [
  { label: "Overview", path: "/admin-dashboard", icon: LayoutDashboard },
  { label: "Manage Books", path: "/books", icon: BookOpen },
  { label: "Manage Students", path: "/students", icon: Users },
  { label: "Student Activity", path: "/student-activity", icon: TrendingUp },
  { label: "Issued Books", path: "/issued-books", icon: BookMarked },
  { label: "Reports", path: "/reports", icon: ChartNoAxesCombined },
  { label: "Settings", path: "/settings", icon: Settings }
];

  const studentLinks = [
    { label: "Overview", path: "/student-dashboard", icon: LayoutDashboard },
    { label: "Browse Books", path: "/student-books", icon: BookOpen },
    { label: "My Issued Books", path: "/my-issued-books", icon: BookMarked },
    { label: "Reading History", path: "/reading-history", icon: Clock },
    { label: "My Profile", path: "/profile", icon: GraduationCap }
  ];

  const links = admin ? adminLinks : studentLinks;

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  }

  return (
    <div className="ds-layout">

      <button
        className="ds-mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation"
      >
        {sidebarOpen ? <X size={23} /> : <Menu size={23} />}
      </button>

      {sidebarOpen && (
        <div
          className="ds-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`ds-sidebar ${sidebarOpen ? "ds-sidebar-open" : ""}`}>

        <Link
          to="/"
          className="ds-brand"
          onClick={() => setSidebarOpen(false)}
        >
          <span className="ds-brand-icon">
            <Library size={23} />
          </span>

          <span>Libra<b>Space</b></span>
        </Link>

        <p className="ds-menu-label">WORKSPACE</p>

        <nav className="ds-nav">
          {links.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                to={item.path}
                key={item.path}
                end
                className={({ isActive }) =>
                  isActive ? "ds-nav-link active" : "ds-nav-link"
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="ds-sidebar-bottom">

          <div className="ds-help-card">
            <div className="ds-help-icon">
              <Star size={18} />
            </div>

            <strong>
              {admin ? "Library insights" : "Your library"}
            </strong>

            <p>
              {admin
                ? "Your library, at a glance."
                : "Explore your library."}
            </p>
          </div>

          <button className="ds-logout" onClick={handleLogout}>
            <LogOut size={18} />
            Sign out
          </button>

        </div>
      </aside>

      <main className="ds-main">

        <header className="ds-topbar">

          <div>
            <span className="ds-breadcrumb">
              LIBRASPACE / {admin ? "ADMIN" : "STUDENT"}
            </span>

            <p className="ds-topbar-title">
              {admin ? "Admin workspace" : "Student workspace"}
            </p>
          </div>

          <div className="ds-top-actions">

            <button
              className="ds-icon-btn"
              aria-label="Notifications"
              type="button"
            >
              <Bell size={19} />
            </button>

            <div className="ds-user">

              <div className="ds-avatar">
                {(user.name || (admin ? "A" : "S"))
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <strong>
                  {user.name || (admin ? "Library Admin" : "Student")}
                </strong>

                <span>
                  {admin ? "Administrator" : "Student account"}
                </span>
              </div>

            </div>
          </div>

        </header>

        {children}

      </main>
    </div>
  );
}

// STAT CARD
function StatCard({ icon: Icon, label, value, note, tone }) {
  return (
    <article className="ds-stat-card">

      <div className={`ds-stat-icon ${tone}`}>
        <Icon size={21} />
      </div>

      <p>{label}</p>

      <h2>{value}</h2>

      <span className="ds-stat-note">
        <TrendingUp size={14} />
        {note}
      </span>

    </article>
  );
}

// ==============================
// ADMIN DASHBOARD
// ==============================

function AdminDashboardView() {
  const [books, setBooks] = useState([]);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [bookData, studentData, issuedData] =
          await Promise.all([
            apiRequest("/books"),
            apiRequest("/students"),
            apiRequest("/issued-books")
          ]);

        setBooks(Array.isArray(bookData) ? bookData : []);
        setStudents(Array.isArray(studentData) ? studentData : []);
        setRecords(Array.isArray(issuedData) ? issuedData : []);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const activeRecords = records.filter(
    (record) => record.status === "issued"
  );

  const overdueRecords = activeRecords.filter(
    (record) =>
      record.dueDate &&
      new Date(record.dueDate) < new Date()
  );

  const totalCopies = books.reduce(
    (sum, book) =>
      sum + Number(book.totalCopies || 0),
    0
  );

  // CATEGORY COUNTS
  const categoryCounts = {};

  books.forEach((book) => {
    const category = book.category || "Other";

    categoryCounts[category] =
      (categoryCounts[category] || 0) +
      Number(book.totalCopies || 0);
  });

  const categories = Object.entries(categoryCounts);

  const colors = [
    "cat-one",
    "cat-two",
    "cat-three",
    "cat-four"
  ];

  // MONTHLY ISSUE COUNTS
  const monthlyCounts = Array(12).fill(0);

  records.forEach((record) => {
    if (record.issueDate) {
      const date = new Date(record.issueDate);

      if (!Number.isNaN(date.getTime())) {
        monthlyCounts[date.getMonth()]++;
      }
    }
  });

  const maxCount = Math.max(...monthlyCounts, 1);

  const months = [
    "Jan", "Feb", "Mar", "Apr",
    "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec"
  ];

  // RECENT ACTIVITY
  const recentActivity = [...records]
    .sort((a, b) =>
      new Date(b.returnDate || b.issueDate || b.createdAt) -
      new Date(a.returnDate || a.issueDate || a.createdAt)
    )
    .slice(0, 6);

  return (
    <DashboardLayout admin>

      <section className="ds-content">

        {/* WELCOME */}

        <div className="ds-welcome-row">

          <div>
            <span className="ds-eyebrow">
              LIBRASPACE ADMINISTRATION
            </span>

            <h1>
              Welcome, Admin <span>✦</span>
            </h1>

            <p>
              Here's what's happening in your library today.
            </p>
          </div>

          <Link to="/books" className="ds-primary-btn">
            <BookOpen size={17} />
            Manage books
          </Link>

        </div>

        {error && (
          <p className="ds-error">
            {error}
          </p>
        )}

        {/* STATISTICS */}

        <div className="ds-stat-grid">

          <StatCard
            icon={BookOpen}
            label="Total book copies"
            value={loading ? "..." : totalCopies}
            note="Added books"
            tone="green"
          />

          <StatCard
            icon={Users}
            label="Registered students"
            value={loading ? "..." : students.length}
            note="Student accounts"
            tone="copper"
          />

          <StatCard
            icon={BookMarked}
            label="Books issued"
            value={loading ? "..." : activeRecords.length}
            note="Currently active"
            tone="blue"
          />

          <StatCard
            icon={Clock}
            label="Overdue returns"
            value={loading ? "..." : overdueRecords.length}
            note="Needs attention"
            tone="rose"
          />

        </div>

        {/* CHART AND CATEGORIES */}

        <div className="ds-main-grid">

          <section className="ds-panel ds-chart-panel">

            <div className="ds-panel-heading">

              <div>
                <span className="ds-eyebrow">
                  LIBRARY PERFORMANCE
                </span>

                <h2>Issue activity</h2>
              </div>

              <span className="ds-period">
                This year
              </span>

            </div>

            <div className="ds-chart-summary">
              <strong>{loading ? "..." : records.length}</strong>

              <span>
                <TrendingUp size={14} />
                Total issue records
              </span>
            </div>

            <div className="ds-chart">
              {monthlyCounts.map((count, index) => (
                <div
                  className="ds-bar-column"
                  key={months[index]}
                >
                  <div
                    className="ds-bar"
                    style={{
                      height: `${Math.max(
                        count > 0 ? 5 : 0,
                        (count / maxCount) * 100
                      )}%`
                    }}
                  />

                  <span>{months[index]}</span>
                </div>
              ))}
            </div>

            <div className="ds-chart-legend">
              <span />
              Books issued per month
            </div>

            {!loading && records.length === 0 && (
              <p>No issue records yet.</p>
            )}

          </section>

          {/* CATEGORY PANEL */}

          <section className="ds-panel ds-category-panel">

            <div className="ds-panel-heading">
              <div>
                <span className="ds-eyebrow">
                  COLLECTION
                </span>

                <h2>Book categories</h2>
              </div>
            </div>

            <div className="ds-donut-wrap">
              <div className="ds-donut">
                <div>
                  <strong>{loading ? "..." : totalCopies}</strong>
                  <span>Total copies</span>
                </div>
              </div>
            </div>

            <div className="ds-category-list">

              {categories.length === 0 && !loading && (
                <p>No categories yet.</p>
              )}

              {categories.map(([category, count], index) => {

                const percentage = totalCopies
                  ? Math.round((count / totalCopies) * 100)
                  : 0;

                return (
                  <p key={category}>
                    <i className={`cat-dot ${colors[index % colors.length]}`} />
                    {category}
                    <b>{percentage}%</b>
                  </p>
                );
              })}

            </div>
          </section>

        </div>

        {/* RECENT ACTIVITY */}

        <section className="ds-panel ds-activity-panel">

          <div className="ds-panel-heading">

            <div>
              <span className="ds-eyebrow">
                LATEST UPDATES
              </span>

              <h2>Recent activity</h2>
            </div>

            <Link to="/issued-books" className="ds-text-link">
              View all <ArrowUpRight size={15} />
            </Link>

          </div>

          <div className="ds-table-wrap">

            <table className="ds-table">

              <thead>
                <tr>
                  <th>MEMBER</th>
                  <th>ACTIVITY</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>

                {recentActivity.map((record) => {

                  const returned = record.status === "returned";

                  return (
                    <tr key={record._id}>

                      <td>
                        <span className="ds-member-avatar">
                          {record.student?.name?.charAt(0) || "S"}
                        </span>

                        {record.student?.name || "Student"}
                      </td>

                      <td>
                        {returned ? "Returned " : "Borrowed "}
                        {record.book?.title || "Book"}
                      </td>

                      <td>
                        {formatDate(
                          returned
                            ? record.returnDate
                            : record.issueDate
                        )}
                      </td>

                      <td>
                        <span
                          className={`ds-status ${
                            returned ? "returned" : ""
                          }`}
                        >
                          {returned ? "Returned" : "Borrowed"}
                        </span>
                      </td>

                    </tr>
                  );
                })}

                {!loading && recentActivity.length === 0 && (
                  <tr>
                    <td colSpan="4">No records yet.</td>
                  </tr>
                )}

              </tbody>

            </table>
          </div>

        </section>

      </section>

    </DashboardLayout>
  );
}

// ==============================
// STUDENT DASHBOARD
// ==============================

function StudentDashboardView() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadMyBooks() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/issued-books/mine");

        setRecords(Array.isArray(data) ? data : []);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadMyBooks();
  }, []);

  const activeBooks = records.filter(
    (record) => record.status === "issued"
  );

  const returnedBooks = records.filter(
    (record) => record.status === "returned"
  );

  const dueSoon = activeBooks.filter((record) => {
    const daysLeft =
      (new Date(record.dueDate) - new Date()) / 86400000;

    return daysLeft >= 0 && daysLeft <= 3;
  });

  return (
    <DashboardLayout>

      <section className="ds-content">

        {/* HERO */}

        <div className="ds-student-hero">

          <div>
            <span className="ds-eyebrow">
              YOUR PERSONAL LIBRARY
            </span>

            <h1>
              Welcome back, {user.name || "Reader"} <span>✦</span>
            </h1>

            <p>
              Your actual library records at a glance.
            </p>

            <Link to="/student-books" className="ds-light-btn">
              <BookOpen size={17} />
              Explore library
            </Link>
          </div>

          <div className="ds-hero-art">
            <Library size={94} strokeWidth={1.1} />
            <span>READ. GROW. DISCOVER.</span>
          </div>

        </div>

        {error && (
          <p className="ds-error">
            {error}
          </p>
        )}

        {/* STUDENT STATISTICS */}

        <div className="ds-stat-grid ds-student-stats">

          <StatCard
            icon={BookMarked}
            label="Books borrowed"
            value={loading ? "..." : activeBooks.length}
            note="Currently with you"
            tone="green"
          />

          <StatCard
            icon={CircleCheck}
            label="Books returned"
            value={loading ? "..." : returnedBooks.length}
            note="Returned records"
            tone="copper"
          />

          <StatCard
            icon={CalendarDays}
            label="Due soon"
            value={loading ? "..." : dueSoon.length}
            note="Due within 3 days"
            tone="rose"
          />

        </div>

        {/* BORROWED BOOKS */}

        <div className="ds-student-grid">

          <section className="ds-panel">

            <div className="ds-panel-heading">
              <div>
                <span className="ds-eyebrow">
                  YOUR READING LIST
                </span>

                <h2>Currently borrowed</h2>
              </div>
            </div>

            {activeBooks.map((record) => {

              const daysLeft = Math.ceil(
                (new Date(record.dueDate) - new Date()) / 86400000
              );

              return (
                <div className="ds-borrowed-book" key={record._id}>

                  <div className="ds-mini-cover">
                    {(record.book?.title || "B")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>

                  <div className="ds-book-info">

                    <strong>
                      {record.book?.title || "Book"}
                    </strong>

                    <span>
                      {record.book?.author || "Author not available"}
                    </span>

                    <small>
                      <Clock size={13} />
                      Due: {formatDate(record.dueDate)}
                    </small>

                  </div>

                  <span className={
                    daysLeft <= 3 ? "ds-due-tag" : "ds-safe-tag"
                  }>
                    {daysLeft < 0
                      ? "Overdue"
                      : daysLeft <= 3
                      ? "Due soon"
                      : "On track"}
                  </span>

                </div>
              );
            })}

            {!loading && activeBooks.length === 0 && (
              <p>No books currently borrowed.</p>
            )}

            {loading && <p>Loading your books...</p>}

          </section>

          {/* READING SUMMARY */}

          <section className="ds-panel ds-goal-panel">

            <span className="ds-eyebrow">
              READING SUMMARY
            </span>

            <h2>Your library activity</h2>

            <div className="ds-goal-circle">
              <div>
                <strong>{records.length}</strong>
                <span>Total records</span>
              </div>
            </div>

            <p>
              Your borrowing and return history.
            </p>

          </section>

        </div>

        {/* RETURNED BOOKS */}

        <section className="ds-panel ds-recommend-panel">

          <div className="ds-panel-heading">
            <div>
              <span className="ds-eyebrow">
                YOUR HISTORY
              </span>

              <h2>Recently returned books</h2>
            </div>
          </div>

          {returnedBooks.slice(0, 5).map((record) => (

            <div className="ds-borrowed-book" key={record._id}>

              <div className="ds-mini-cover second">
                {(record.book?.title || "B")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>

              <div className="ds-book-info">

                <strong>
                  {record.book?.title || "Book"}
                </strong>

                <span>
                  {record.book?.author || "Author not available"}
                </span>

                <small>
                  <CalendarDays size={13} />
                  Returned: {formatDate(record.returnDate)}
                </small>

              </div>

              <span className="ds-safe-tag">
                Returned
              </span>

            </div>
          ))}

          {!loading && returnedBooks.length === 0 && (
            <p>No returned books yet.</p>
          )}

        </section>

      </section>

    </DashboardLayout>
  );
}

// EXPORT COMPONENTS
export {
  DashboardLayout,
  AdminDashboardView,
  StudentDashboardView
};
