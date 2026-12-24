import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  BookOpen,
  BookMarked,
  Clock,
  RefreshCw,
  Eye,
  X,
  Mail,
  CalendarDays,
  ArrowUpRight
} from "lucide-react";

import { Link } from "react-router-dom";
import { DashboardLayout } from "./Dashboards";
import "./Students.css";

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
    throw new Error(data.message || "Unable to load data");
  }

  return data;
}

function getList(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
}

function getStudentId(student) {
  return student?._id || student?.id || student?.studentId;
}

function getStudentName(student) {
  return student?.name || student?.fullName || "Student";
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

function isPending(record) {
  const status = String(record.status || "").toLowerCase();

  return (
    status.includes("pending") ||
    status.includes("request") ||
    status.includes("applied") ||
    status.includes("submitted")
  );
}

function getRecordStudent(record, students) {
  if (record.student && typeof record.student === "object") {
    return getStudentName(record.student);
  }

  const student = students.find(
    (item) =>
      String(getStudentId(item)) === String(record.student)
  );

  return student ? getStudentName(student) : "Student";
}

function belongsToStudent(record, student) {
  const studentId = String(getStudentId(student) || "");

  const recordStudent =
    record.student && typeof record.student === "object"
      ? record.student
      : null;

  const recordStudentId = String(
    recordStudent?._id ||
    recordStudent?.id ||
    record.student ||
    ""
  );

  if (studentId && recordStudentId && studentId === recordStudentId) {
    return true;
  }

  return (
    student.email &&
    recordStudent?.email &&
    student.email.toLowerCase() === recordStudent.email.toLowerCase()
  );
}

export default function Students() {
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("students");
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        apiRequest("/students"),
        apiRequest("/issued-books")
      ]);

      const errors = [];

      if (results[0].status === "fulfilled") {
        setStudents(getList(results[0].value, "students"));
      } else {
        setStudents([]);
        errors.push("Could not load students.");
      }

      if (results[1].status === "fulfilled") {
        setRecords(getList(results[1].value, "records"));
      } else {
        setRecords([]);
        errors.push("Could not load issue records.");
      }

      if (errors.length) {
        setError(errors.join(" "));
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // ISSUE REQUESTS
  const pendingRequests = useMemo(
    () => records.filter(isPending),
    [records]
  );

  // ACTIVE BOOKS
  const activeRecords = records.filter(
    (record) => record.status === "issued"
  );

  // OVERDUE BOOKS
  const overdueRecords = activeRecords.filter(
    (record) =>
      record.dueDate &&
      new Date(record.dueDate) < new Date()
  );

  // SEARCH STUDENTS
  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();

    return (
      getStudentName(student).toLowerCase().includes(query) ||
      String(student.email || "").toLowerCase().includes(query)
    );
  });

  // SEARCH ISSUE REQUESTS
  const filteredRequests = pendingRequests.filter((record) => {
    const studentName = getRecordStudent(record, students);
    const bookName =
      record.book?.title ||
      record.bookTitle ||
      record.title ||
      "";

    const query = search.toLowerCase();

    return (
      studentName.toLowerCase().includes(query) ||
      String(bookName).toLowerCase().includes(query)
    );
  });

  const selectedStudentRecords = selectedStudent
    ? records.filter((record) =>
        belongsToStudent(record, selectedStudent)
      )
    : [];

  return (
    <DashboardLayout admin>

      <section className="st-content">

        {/* HEADER */}

        <div className="st-heading">

          <div>
            <span className="st-eyebrow">
              LIBRARY MANAGEMENT
            </span>

            <h1>
              Students <span>✦</span>
            </h1>

            <p>
              Manage registered students and their book issue requests.
            </p>
          </div>

          <button
            className="st-refresh"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {/* ERROR */}

        {error && (
          <div className="st-error">
            {error}
          </div>
        )}

        {/* STATISTICS */}

        <div className="st-stats">

          <div className="st-stat-card">
            <div className="st-stat-icon green">
              <Users size={22} />
            </div>

            <p>Registered Students</p>

            <h2>
              {loading ? "..." : students.length}
            </h2>

            <small>Student accounts</small>
          </div>

          <div className="st-stat-card">
            <div className="st-stat-icon blue">
              <BookMarked size={22} />
            </div>

            <p>Active Issued Books</p>

            <h2>
              {loading ? "..." : activeRecords.length}
            </h2>

            <small>Currently borrowed</small>
          </div>

          <div className="st-stat-card">
            <div className="st-stat-icon copper">
              <BookOpen size={22} />
            </div>

            <p>Pending Applications</p>

            <h2>
              {loading ? "..." : pendingRequests.length}
            </h2>

            <small>Book issue requests</small>
          </div>

          <div className="st-stat-card">
            <div className="st-stat-icon rose">
              <Clock size={22} />
            </div>

            <p>Overdue Books</p>

            <h2>
              {loading ? "..." : overdueRecords.length}
            </h2>

            <small>Require attention</small>
          </div>

        </div>

        {/* TABS */}

        <div className="st-main-panel">

          <div className="st-panel-heading">

            <div>
              <span className="st-eyebrow">
                STUDENT DIRECTORY
              </span>

              <h2>
                Manage Student Accounts
              </h2>
            </div>

            <Link
              to="/issued-books"
              className="st-issue-link"
            >
              Issue Management
              <ArrowUpRight size={16} />
            </Link>

          </div>

          <div className="st-tabs">

            <button
              className={
                activeTab === "students" ? "active" : ""
              }
              onClick={() => {
                setActiveTab("students");
                setSearch("");
              }}
            >
              <Users size={17} />
              All Students ({students.length})
            </button>

            <button
              className={
                activeTab === "requests" ? "active" : ""
              }
              onClick={() => {
                setActiveTab("requests");
                setSearch("");
              }}
            >
              <BookOpen size={17} />
              Issue Applications ({pendingRequests.length})
            </button>

          </div>

          {/* SEARCH */}

          <div className="st-search">

            <Search size={19} />

            <input
              type="text"
              placeholder={
                activeTab === "students"
                  ? "Search by student name or email..."
                  : "Search by student or book name..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          {/* STUDENTS TABLE */}

          {activeTab === "students" && (

            <div className="st-table-wrap">

              <table className="st-table">

                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>EMAIL ADDRESS</th>
                    <th>BOOK RECORDS</th>
                    <th>REGISTERED ON</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredStudents.map((student) => {

                    const studentRecords = records.filter(
                      (record) => belongsToStudent(record, student)
                    );

                    return (
                      <tr key={getStudentId(student)}>

                        <td>
                          <div className="st-student-info">

                            <div className="st-avatar">
                              {getStudentName(student)
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <strong>
                              {getStudentName(student)}
                            </strong>

                          </div>
                        </td>

                        <td>
                          <span className="st-email">
                            <Mail size={14} />
                            {student.email || "Not available"}
                          </span>
                        </td>

                        <td>
                          <span className="st-record-count">
                            {studentRecords.length}
                          </span>
                        </td>

                        <td>
                          {formatDate(
                            student.createdAt || student.registeredAt
                          )}
                        </td>

                        <td>
                          <button
                            className="st-view-btn"
                            onClick={() => setSelectedStudent(student)}
                          >
                            <Eye size={15} />
                            View
                          </button>
                        </td>

                      </tr>
                    );
                  })}

                  {!loading && filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan="5" className="st-empty">
                        No students found.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td colSpan="5" className="st-empty">
                        Loading students...
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>
          )}

          {/* ISSUE REQUESTS */}

          {activeTab === "requests" && (

            <div className="st-table-wrap">

              <table className="st-table">

                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>BOOK REQUESTED</th>
                    <th>REQUEST DATE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredRequests.map((record) => (

                    <tr key={record._id || record.id}>

                      <td>
                        <div className="st-student-info">

                          <div className="st-avatar">
                            {getRecordStudent(record, students)
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <strong>
                            {getRecordStudent(record, students)}
                          </strong>

                        </div>
                      </td>

                      <td>
                        <strong>
                          {record.book?.title ||
                            record.bookTitle ||
                            record.title ||
                            "Book"}
                        </strong>
                      </td>

                      <td>
                        {formatDate(
                          record.requestDate || record.createdAt
                        )}
                      </td>

                      <td>
                        <span className="st-pending">
                          {record.status || "Pending"}
                        </span>
                      </td>

                    </tr>

                  ))}

                  {!loading && filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan="4" className="st-empty">
                        No pending issue applications were returned
                        by the current API.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td colSpan="4" className="st-empty">
                        Loading applications...
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>

        {/* STUDENT DETAILS MODAL */}

        {selectedStudent && (

          <div
            className="st-modal-overlay"
            onClick={() => setSelectedStudent(null)}
          >

            <div
              className="st-modal"
              onClick={(e) => e.stopPropagation()}
            >

              <div className="st-modal-header">

                <div>
                  <span className="st-eyebrow">
                    STUDENT PROFILE
                  </span>

                  <h2>Student Details</h2>
                </div>

                <button
                  onClick={() => setSelectedStudent(null)}
                  className="st-close"
                >
                  <X size={21} />
                </button>

              </div>

              <div className="st-profile">

                <div className="st-large-avatar">
                  {getStudentName(selectedStudent)
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <h3>{getStudentName(selectedStudent)}</h3>

                  <p>{selectedStudent.email || "No email available"}</p>
                </div>

              </div>

              <div className="st-detail-grid">

                <div>
                  <span>Registration Date</span>
                  <strong>
                    {formatDate(
                      selectedStudent.createdAt ||
                      selectedStudent.registeredAt
                    )}
                  </strong>
                </div>

                <div>
                  <span>Total Book Records</span>
                  <strong>{selectedStudentRecords.length}</strong>
                </div>

              </div>

              <h3 className="st-history-title">
                Book Issue History
              </h3>

              {selectedStudentRecords.map((record) => (

                <div
                  className="st-history-row"
                  key={record._id || record.id}
                >

                  <BookOpen size={20} />

                  <div>
                    <strong>
                      {record.book?.title ||
                        record.bookTitle ||
                        "Book"}
                    </strong>

                    <small>
                      Issue date: {formatDate(record.issueDate)}
                    </small>
                  </div>

                  <span>
                    {record.status || "Unknown"}
                  </span>

                </div>

              ))}

              {selectedStudentRecords.length === 0 && (
                <p className="st-empty">
                  No book records found for this student.
                </p>
              )}

            </div>

          </div>

        )}

      </section>

    </DashboardLayout>
  );
}