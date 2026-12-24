import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Search,
  RefreshCw,
  BookOpen,
  BookMarked,
  Clock,
  Users
} from "lucide-react";

import { DashboardLayout } from "./Dashboards";
import "./StudentActivity.css";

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
    throw new Error(data.message || "Could not load activity");
  }

  return data;
}

function getList(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.records)) return data.records;
  return [];
}

function getStudentName(record) {
  if (record.student && typeof record.student === "object") {
    return (
      record.student.name ||
      record.student.fullName ||
      record.student.email ||
      "Student"
    );
  }

  return record.studentName || "Student";
}

function getBookName(record) {
  if (record.book && typeof record.book === "object") {
    return record.book.title || "Book";
  }

  return record.bookTitle || record.title || "Book";
}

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

function getActivityDate(record) {
  return (
    record.returnDate ||
    record.issueDate ||
    record.requestDate ||
    record.createdAt
  );
}

function getStatus(record) {
  return String(record.status || "Unknown");
}

export default function StudentActivity() {
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadActivity() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        apiRequest("/students"),
        apiRequest("/issued-books")
      ]);

      setStudents(getList(results[0], "students"));
      setRecords(getList(results[1], "records"));
    } catch (err) {
      setError(err.message || "Unable to load student activity.");
      setStudents([]);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivity();
  }, []);

  const issuedRecords = records.filter(
    (record) => String(record.status || "").toLowerCase() === "issued"
  );

  const returnedRecords = records.filter(
    (record) => String(record.status || "").toLowerCase() === "returned"
  );

  const pendingRecords = records.filter((record) => {
    const status = String(record.status || "").toLowerCase();

    return (
      status.includes("pending") ||
      status.includes("request") ||
      status.includes("applied") ||
      status.includes("submitted")
    );
  });

  const filteredRecords = useMemo(() => {
    return records
      .filter((record) => {
        const status = String(record.status || "").toLowerCase();

        if (filter === "issued" && status !== "issued") return false;
        if (filter === "returned" && status !== "returned") return false;

        if (
          filter === "pending" &&
          !(
            status.includes("pending") ||
            status.includes("request") ||
            status.includes("applied") ||
            status.includes("submitted")
          )
        ) {
          return false;
        }

        const query = search.toLowerCase();

        return (
          getStudentName(record).toLowerCase().includes(query) ||
          getBookName(record).toLowerCase().includes(query) ||
          status.includes(query)
        );
      })
      .sort(
        (a, b) =>
          new Date(getActivityDate(b) || 0) -
          new Date(getActivityDate(a) || 0)
      );
  }, [records, search, filter]);

  return (
    <DashboardLayout admin>
      <section className="sa-content">

        <div className="sa-heading">
          <div>
            <span className="sa-eyebrow">LIBRARY MANAGEMENT</span>
            <h1>Student Activity</h1>
            <p>Monitor student borrowing, returning and book requests.</p>
          </div>

          <button
            className="sa-refresh"
            onClick={loadActivity}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {error && <div className="sa-error">{error}</div>}

        <div className="sa-stats">

          <div className="sa-stat-card">
            <div className="sa-stat-icon green">
              <Users size={22} />
            </div>
            <p>Total Students</p>
            <h2>{loading ? "..." : students.length}</h2>
            <small>Registered accounts</small>
          </div>

          <div className="sa-stat-card">
            <div className="sa-stat-icon blue">
              <BookMarked size={22} />
            </div>
            <p>Books Issued</p>
            <h2>{loading ? "..." : issuedRecords.length}</h2>
            <small>Currently borrowed</small>
          </div>

          <div className="sa-stat-card">
            <div className="sa-stat-icon copper">
              <BookOpen size={22} />
            </div>
            <p>Books Returned</p>
            <h2>{loading ? "..." : returnedRecords.length}</h2>
            <small>Completed returns</small>
          </div>

          <div className="sa-stat-card">
            <div className="sa-stat-icon rose">
              <Clock size={22} />
            </div>
            <p>Pending Requests</p>
            <h2>{loading ? "..." : pendingRecords.length}</h2>
            <small>Awaiting action</small>
          </div>

        </div>

        <div className="sa-panel">

          <div className="sa-panel-heading">
            <div>
              <span className="sa-eyebrow">ACTIVITY RECORDS</span>
              <h2>Student Activity Details</h2>
            </div>

            <span className="sa-total">
              {filteredRecords.length} records
            </span>
          </div>

          <div className="sa-controls">

            <div className="sa-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search student, book or status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All Activities</option>
              <option value="issued">Issued Books</option>
              <option value="returned">Returned Books</option>
              <option value="pending">Pending Requests</option>
            </select>

          </div>

          <div className="sa-table-wrap">
            <table className="sa-table">

              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>BOOK</th>
                  <th>ACTIVITY DATE</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>

                {filteredRecords.map((record, index) => {
                  const status = getStatus(record).toLowerCase();

                  return (
                    <tr key={record._id || record.id || index}>
                      <td>
                        <div className="sa-student">
                          <div className="sa-avatar">
                            {getStudentName(record).charAt(0).toUpperCase()}
                          </div>
                          <strong>{getStudentName(record)}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="sa-book">
                          <BookOpen size={16} />
                          {getBookName(record)}
                        </span>
                      </td>

                      <td>{formatDate(getActivityDate(record))}</td>

                      <td>
                        <span
                          className={`sa-status ${
                            status === "issued"
                              ? "issued"
                              : status === "returned"
                              ? "returned"
                              : "pending"
                          }`}
                        >
                          {getStatus(record)}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {!loading && filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan="4" className="sa-empty">
                      <Activity size={24} />
                      No activity records found.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td colSpan="4" className="sa-empty">
                      Loading student activity...
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>

        </div>
      </section>
    </DashboardLayout>
  );
}