
import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Users,
  BookMarked,
  Clock,
  CircleCheck,
  Download,
  BarChart3,
  AlertTriangle
} from "lucide-react";

import { DashboardLayout } from "./Dashboards";
import "./Reports.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function apiRequest(endpoint) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not load report data");
  }

  return data;
}

function formatDate(date) {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "—";

  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function Reports() {
  const [books, setBooks] = useState([]);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadReports() {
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

    loadReports();
  }, []);

  const issuedRecords = records.filter(
    (record) => record.status === "issued"
  );

  const returnedRecords = records.filter(
    (record) => record.status === "returned"
  );

  const overdueRecords = issuedRecords.filter((record) => {
    if (!record.dueDate) return false;

    return new Date(record.dueDate) < new Date();
  });

  const totalCopies = books.reduce(
    (sum, book) => sum + Number(book.totalCopies || 0),
    0
  );

  // Category-wise book count
  const categoryCounts = {};

  books.forEach((book) => {
    const category = book.category || "Other";

    categoryCounts[category] =
      (categoryCounts[category] || 0) +
      Number(book.totalCopies || 0);
  });

  const categories = Object.entries(categoryCounts);

  // Current year monthly issue report
  const currentYear = new Date().getFullYear();
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  const monthlyCounts = Array(12).fill(0);

  records.forEach((record) => {
    if (!record.issueDate) return;

    const date = new Date(record.issueDate);

    if (
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === currentYear
    ) {
      monthlyCounts[date.getMonth()]++;
    }
  });

  const maxMonthlyCount = Math.max(...monthlyCounts, 1);

  // Download issue report as CSV
  function downloadReport() {
    if (records.length === 0) {
      alert("No issue records available to download.");
      return;
    }

    const headers = [
      "Student Name",
      "Book Title",
      "Issue Date",
      "Due Date",
      "Return Date",
      "Status"
    ];

    const rows = records.map((record) => {
      const isOverdue =
        record.status === "issued" &&
        record.dueDate &&
        new Date(record.dueDate) < new Date();

      return [
        record.student?.name || "Student",
        record.book?.title || "Book",
        formatDate(record.issueDate),
        formatDate(record.dueDate),
        formatDate(record.returnDate),
        isOverdue ? "Overdue" : record.status || "Unknown"
      ];
    });

    const escapeCSV = (value) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "LibraSpace-Library-Report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  const recentRecords = [...records]
    .sort(
      (a, b) =>
        new Date(b.issueDate || b.createdAt || 0) -
        new Date(a.issueDate || a.createdAt || 0)
    )
    .slice(0, 10);

  return (
    <DashboardLayout admin>
      <section className="ds-content rp-content">

        <div className="rp-heading">
          <div>
            <span className="ds-eyebrow">
              LIBRASPACE ADMINISTRATION
            </span>

            <h1>Library Reports</h1>

            <p>
              View library performance and borrowing activities.
            </p>
          </div>

          <button
            className="rp-export-btn"
            onClick={downloadReport}
            disabled={loading}
          >
            <Download size={18} />
            Download CSV
          </button>
        </div>

        {error && (
          <div className="rp-error">
            <AlertTriangle size={18} />
            {error}
          </div>
        )}

        <div className="rp-stat-grid">

          <div className="rp-stat-card">
            <div className="rp-stat-icon books">
              <BookOpen size={22} />
            </div>
            <p>Total Book Copies</p>
            <h2>{loading ? "..." : totalCopies}</h2>
            <span>{books.length} book titles</span>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon students">
              <Users size={22} />
            </div>
            <p>Registered Students</p>
            <h2>{loading ? "..." : students.length}</h2>
            <span>Student accounts</span>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon issued">
              <BookMarked size={22} />
            </div>
            <p>Currently Issued</p>
            <h2>{loading ? "..." : issuedRecords.length}</h2>
            <span>Active issue records</span>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon returned">
              <CircleCheck size={22} />
            </div>
            <p>Books Returned</p>
            <h2>{loading ? "..." : returnedRecords.length}</h2>
            <span>Returned records</span>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon overdue">
              <Clock size={22} />
            </div>
            <p>Overdue Books</p>
            <h2>{loading ? "..." : overdueRecords.length}</h2>
            <span>Needs attention</span>
          </div>

        </div>

        <div className="rp-main-grid">

          <section className="rp-panel">
            <div className="rp-panel-heading">
              <div>
                <span className="ds-eyebrow">
                  YEARLY PERFORMANCE
                </span>
                <h2>Monthly Issue Report</h2>
              </div>

              <span className="rp-year">{currentYear}</span>
            </div>

            <div className="rp-chart">
              {monthlyCounts.map((count, index) => (
                <div className="rp-bar-column" key={months[index]}>
                  <strong>{count > 0 ? count : ""}</strong>

                  <div className="rp-bar-track">
                    <div
                      className="rp-bar"
                      style={{
                        height: `${
                          count > 0
                            ? Math.max(
                                5,
                                (count / maxMonthlyCount) * 100
                              )
                            : 0
                        }%`
                      }}
                    />
                  </div>

                  <span>{months[index]}</span>
                </div>
              ))}
            </div>

            <p className="rp-chart-note">
              <BarChart3 size={15} />
              Number of books issued in each month
            </p>
          </section>

          <section className="rp-panel">
            <div className="rp-panel-heading">
              <div>
                <span className="ds-eyebrow">
                  COLLECTION SUMMARY
                </span>
                <h2>Book Categories</h2>
              </div>
            </div>

            <div className="rp-category-list">
              {categories.map(([category, count]) => {
                const percentage = totalCopies
                  ? Math.round((count / totalCopies) * 100)
                  : 0;

                return (
                  <div className="rp-category-item" key={category}>
                    <div className="rp-category-info">
                      <strong>{category}</strong>
                      <span>{count} copies · {percentage}%</span>
                    </div>

                    <div className="rp-progress-track">
                      <div
                        className="rp-progress"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {!loading && categories.length === 0 && (
                <p>No book categories available.</p>
              )}

              {loading && <p>Loading categories...</p>}
            </div>
          </section>

        </div>

        <section className="rp-panel rp-table-panel">
          <div className="rp-panel-heading">
            <div>
              <span className="ds-eyebrow">
                BORROWING HISTORY
              </span>
              <h2>Recent Issue Records</h2>
            </div>

            <span className="rp-record-count">
              {records.length} total records
            </span>
          </div>

          <div className="rp-table-wrap">
            <table className="rp-table">
              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>BOOK</th>
                  <th>ISSUE DATE</th>
                  <th>DUE DATE</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {recentRecords.map((record) => {
                  const isOverdue =
                    record.status === "issued" &&
                    record.dueDate &&
                    new Date(record.dueDate) < new Date();

                  const status = isOverdue
                    ? "Overdue"
                    : record.status || "Unknown";

                  return (
                    <tr key={record._id}>
                      <td>
                        {record.student?.name || "Student"}
                      </td>

                      <td>
                        {record.book?.title || "Book"}
                      </td>

                      <td>{formatDate(record.issueDate)}</td>

                      <td>{formatDate(record.dueDate)}</td>

                      <td>
                        <span
                          className={`rp-status ${
                            status.toLowerCase()
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {!loading && recentRecords.length === 0 && (
                  <tr>
                    <td colSpan="5" className="rp-empty">
                      No issue records available yet.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td colSpan="5" className="rp-empty">
                      Loading report data...
                    </td>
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

export default Reports;
