
import React, { useEffect, useState } from "react";
import { DashboardLayout } from "./Dashboards";
import {
  BookOpen,
  RefreshCw,
  CalendarDays,
  AlertCircle,
  RotateCcw,
  IndianRupee,
  Clock,
  CheckCircle,
  BookMarked
} from "lucide-react";
import "./MyIssuedBooks.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER = API.replace(/\/api\/?$/, "");

function MyIssuedBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const token = localStorage.getItem("token");

  const fetchIssuedBooks = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/issued-books/mine`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load books");
      }

      const list = Array.isArray(data)
        ? data
        : data.records || data.issuedBooks || data.books || [];

      setBooks(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Unable to load your books.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssuedBooks();
  }, []);

  const formatDate = value => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const getBookTitle = item => {
    if (item.book && typeof item.book === "object") {
      return item.book.title || "Untitled Book";
    }

    return item.bookTitle || "Untitled Book";
  };

  const getBookAuthor = item => {
    if (item.book && typeof item.book === "object") {
      return item.book.author || "Author unavailable";
    }

    return item.bookAuthor || "Author unavailable";
  };

  const getBookImage = item => {
    const path =
      item.book && typeof item.book === "object"
        ? item.book.coverImage
        : "";

    if (!path) return "";
    if (path.startsWith("http")) return path;

    return `${SERVER}/${path.replace(/^\/+/, "")}`;
  };

  const getStatus = status => {
    const labels = {
      pending: "Pending Approval",
      issued: "Issued",
      rejected: "Rejected",
      return_requested: "Return Requested",
      returned: "Returned"
    };

    return labels[status] || status || "Unknown";
  };

  const requestReturn = async id => {
    try {
      setActionLoading(id);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API}/issued-books/${id}/request-return`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Return request failed");
      }

      setMessage("Return request submitted successfully!");
      await fetchIssuedBooks();
    } catch (err) {
      setError(err.message || "Return request failed.");
    } finally {
      setActionLoading("");
    }
  };

  const totalFine = books.reduce(
    (total, item) => total + Number(item.fine || 0),
    0
  );

  const unpaidFine = books.reduce(
    (total, item) =>
      total + (item.finePaid ? 0 : Number(item.fine || 0)),
    0
  );

  const issuedCount = books.filter(
    item => item.status === "issued"
  ).length;

  const pendingCount = books.filter(
    item => item.status === "pending"
  ).length;

  return (
    <DashboardLayout role="student">
      <div className="my-issued-page">

        {/* Heading */}
        <div className="my-issued-heading">
          <div>
            <span className="issued-eyebrow">YOUR LIBRARY ACCOUNT</span>
            <h1>My Issued Books</h1>
            <p>Manage your book requests, returns and fines.</p>
          </div>

          <button
            className="issued-refresh-btn"
            onClick={fetchIssuedBooks}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="issued-summary-grid">

          <div className="issued-summary-card issued-total-fine">
            <div className="issued-summary-icon">
              <IndianRupee size={23} />
            </div>
            <div>
              <span>Total Fine</span>
              <h2>₹{totalFine}</h2>
              <small>Overall fine amount</small>
            </div>
          </div>

          <div className="issued-summary-card issued-unpaid-fine">
            <div className="issued-summary-icon">
              <IndianRupee size={23} />
            </div>
            <div>
              <span>Unpaid Fine</span>
              <h2>₹{unpaidFine}</h2>
              <small>Pending payment</small>
            </div>
          </div>

          <div className="issued-summary-card issued-active-books">
            <div className="issued-summary-icon">
              <BookMarked size={23} />
            </div>
            <div>
              <span>Currently Issued</span>
              <h2>{issuedCount}</h2>
              <small>Books with you</small>
            </div>
          </div>

          <div className="issued-summary-card issued-pending-books">
            <div className="issued-summary-icon">
              <Clock size={23} />
            </div>
            <div>
              <span>Pending Requests</span>
              <h2>{pendingCount}</h2>
              <small>Waiting for approval</small>
            </div>
          </div>

        </div>

        {/* Messages */}
        {message && (
          <div className="issued-success">
            <CheckCircle size={19} />
            {message}
          </div>
        )}

        {error && (
          <div className="issued-error">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* Section Heading */}
        <div className="issued-section-heading">
          <div>
            <h2>Your Book Records</h2>
            <p>View your issued books and request returns.</p>
          </div>

          <span className="issued-record-count">
            {books.length} Records
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="issued-message">
            <RefreshCw size={25} />
            <p>Loading your books...</p>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && books.length === 0 && (
          <div className="issued-message">
            <BookOpen size={42} />
            <h3>No Book Records</h3>
            <p>Browse books and request a book to get started.</p>
          </div>
        )}

        {/* Book List */}
        {!loading && books.length > 0 && (
          <div className="issued-books-list">

            {books.map(item => {
              const status = item.status || "pending";
              const id = item._id || item.id;
              const fine = Number(item.fine || 0);
              const image = getBookImage(item);

              return (
                <div className="issued-book-card" key={id}>

                  {/* Book Cover */}
                  <div className="issued-book-cover">
                    {image ? (
                      <img
                        src={image}
                        alt={getBookTitle(item)}
                        onError={e => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="issued-cover-placeholder">
                        <BookOpen size={43} />
                        <span>LIBRARY BOOK</span>
                      </div>
                    )}
                  </div>

                  {/* Book Information */}
                  <div className="issued-book-main">

                    <div className="issued-book-top">
                      <div>
                        <span className="issued-book-label">
                          MY LIBRARY BOOK
                        </span>
                        <h3>{getBookTitle(item)}</h3>
                        <p className="issued-author">
                          {getBookAuthor(item)}
                        </p>
                      </div>

                      <span className={`issued-status ${status}`}>
                        <span className="issued-status-dot"></span>
                        {getStatus(status)}
                      </span>
                    </div>

                    {/* Dates */}
                    <div className="issued-book-dates">

                      <div className="issued-date-box">
                        <span>
                          <CalendarDays size={15} />
                          Issue Date
                        </span>
                        <strong>{formatDate(item.issueDate)}</strong>
                      </div>

                      <div className="issued-date-box">
                        <span>
                          <CalendarDays size={15} />
                          Due Date
                        </span>
                        <strong>{formatDate(item.dueDate)}</strong>
                      </div>

                      <div className="issued-date-box">
                        <span>
                          <CalendarDays size={15} />
                          Return Date
                        </span>
                        <strong>{formatDate(item.returnDate)}</strong>
                      </div>

                    </div>

                    {/* Bottom Action */}
                    <div className="issued-book-bottom">

                      <div className="issued-fine-tag">
                        <IndianRupee size={15} />
                        Fine: ₹{fine}
                      </div>

                      {status === "issued" && (
                        <button
                          className="issued-return-btn"
                          onClick={() => requestReturn(id)}
                          disabled={actionLoading === id}
                        >
                          <RotateCcw size={16} />
                          {actionLoading === id
                            ? "Submitting..."
                            : "Request Return"}
                        </button>
                      )}

                      {status === "return_requested" && (
                        <div className="issued-pending-message">
                          <Clock size={16} />
                          Return request is waiting for admin confirmation.
                        </div>
                      )}

                      {status === "pending" && (
                        <div className="issued-pending-message">
                          <Clock size={16} />
                          Waiting for admin approval.
                        </div>
                      )}

                      {status === "rejected" && (
                        <div className="issued-rejected-message">
                          <AlertCircle size={16} />
                          Your book request was rejected.
                        </div>
                      )}

                      {status === "returned" && (
                        <div className="issued-returned-message">
                          <CheckCircle size={16} />
                          Book returned successfully
                        </div>
                      )}

                    </div>

                    {/* Fine Details */}
                    {status === "returned" && fine > 0 && (
                      <div className="issued-fine-details">
                        <strong>Fine Payment:</strong>
                        <span className={item.finePaid ? "fine-paid" : "fine-unpaid"}>
                          {item.finePaid ? "Paid" : "Unpaid"}
                        </span>
                        {!item.finePaid && (
                          <small>
                            Please contact the library admin to pay your fine.
                          </small>
                        )}
                      </div>
                    )}

                  </div>
                </div>
              );
            })}

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}

export default MyIssuedBooks;
