
import React, { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "./Dashboards";
import {
  Search,
  BookOpen,
  RefreshCw,
  AlertCircle,
  Send,
  Download,
  FileText,
  Image as ImageIcon
} from "lucide-react";
import "./StudentBooks.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER = API.replace(/\/api\/?$/, "");

function StudentBooks() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [requestedBookIds, setRequestedBookIds] = useState([]);
  const [requestingId, setRequestingId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const token = localStorage.getItem("token");

  // File URL
  const getFileUrl = path => {
    if (!path) return "";
    if (path.startsWith("http")) return path;
    return `${SERVER}/${path.replace(/^\/+/, "")}`;
  };

  // Fetch all books
  const fetchBooks = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/books`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Books load nahi ho paayi.");
      }

      const list = Array.isArray(data)
        ? data
        : data.books || data.data || [];

      setBooks(Array.isArray(list) ? list : []);

    } catch (err) {
      setError(err.message || "Server se connection nahi ho paaya.");
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch student's requests
  const fetchMyRequests = async () => {
    try {
      const response = await fetch(`${API}/issued-books/mine`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) return;

      const list = Array.isArray(data)
        ? data
        : data.records || data.issuedBooks || data.books || [];

      const activeIds = list
        .filter(item =>
          ["pending", "issued", "return_requested"].includes(item.status)
        )
        .map(item =>
          String(
            item.book && typeof item.book === "object"
              ? item.book._id
              : item.book || ""
          )
        );

      setRequestedBookIds(activeIds);

    } catch (err) {
      console.log("My requests load error:", err);
    }
  };

  useEffect(() => {
    fetchBooks();
    fetchMyRequests();
  }, []);

  // Categories
  const categories = useMemo(() => {
    const values = books
      .map(book => book.category)
      .filter(Boolean);

    return ["All", ...new Set(values)];
  }, [books]);

  // Search and filter
  const filteredBooks = books.filter(book => {
    const title = book.title || book.name || "";
    const author = book.author || "";
    const isbn = book.isbn || "";
    const bookCategory = book.category || "";

    const matchesSearch =
      `${title} ${author} ${isbn} ${bookCategory}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesSearch &&
      (category === "All" || bookCategory === category);
  });

  // Availability
  const getAvailability = book => {
    const copies =
      book.availableCopies ??
      book.available ??
      book.quantity ??
      book.copies;

    if (typeof copies === "number") {
      return copies > 0
        ? `${copies} Available`
        : "Not Available";
    }

    if (typeof copies === "boolean") {
      return copies ? "Available" : "Not Available";
    }

    return book.status || "Availability not provided";
  };

  // Available books count
  const availableBooksCount = books.filter(book => {
    const copies =
      book.availableCopies ??
      book.available ??
      book.quantity ??
      book.copies;

    if (typeof copies === "number") return copies > 0;
    if (typeof copies === "boolean") return copies;

    return true;
  }).length;

  // Request issue
  const requestIssue = async book => {
    const bookId = book._id || book.id;

    if (!bookId) {
      setError("Book ID nahi mila.");
      return;
    }

    setRequestingId(String(bookId));
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/issued-books/request`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ bookId })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Book request submit nahi hui.");
      }

      setRequestedBookIds(prev => [...prev, String(bookId)]);

      setMessage(
        `Your request for "${book.title}" has been submitted successfully!`
      );

    } catch (err) {
      setError(err.message || "Request submit nahi ho paayi.");
    } finally {
      setRequestingId("");
    }
  };

  // Download PDF
  const downloadBookPdf = async book => {
    const bookId = String(book._id || book.id);

    if (!book.bookPdf) {
      setError("Is book ki PDF available nahi hai.");
      return;
    }

    setDownloadingId(bookId);
    setError("");

    try {
      const response = await fetch(getFileUrl(book.bookPdf), {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("PDF download nahi ho paayi.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;

      link.download =
        `${(book.title || "Book").replace(/[^\w-]/g, "_")}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (err) {
      setError(err.message || "PDF download mein problem aayi.");
    } finally {
      setDownloadingId("");
    }
  };

  return (
    <DashboardLayout role="student">

      <div className="student-books-page">

        {/* Page Heading */}
        <div className="student-books-heading">
          <div>
            <span className="student-books-eyebrow">
              LIBRARY COLLECTION
            </span>

            <h1>Browse Books</h1>

            <p>
              Explore our collection and request your favorite books.
            </p>
          </div>

          <button
            className="student-refresh-btn"
            onClick={() => {
              fetchBooks();
              fetchMyRequests();
            }}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Hero Banner */}
        <div className="student-books-banner">

          <div className="student-banner-content">
            <span>DISCOVER • READ • GROW</span>

            <h2>Knowledge is Power</h2>

            <p>
              Find your next favorite book and start reading today.
            </p>
          </div>

          <div className="student-banner-art">
            <BookOpen size={75} strokeWidth={1.2} />
            <span>READ MORE</span>
          </div>

        </div>

        {/* Library Statistics */}
        <div className="student-library-stats">

          <div className="student-stat-card stat-dark">
            <BookOpen size={28} />

            <div>
              <span>Total Books</span>
              <strong>{books.length}</strong>
            </div>
          </div>

          <div className="student-stat-card stat-light">
            <span className="stat-icon">✓</span>

            <div>
              <span>Available</span>
              <strong>{availableBooksCount}</strong>
            </div>
          </div>

          <div className="student-stat-card stat-orange">
            <span className="stat-icon">◷</span>

            <div>
              <span>My Requests</span>
              <strong>{requestedBookIds.length}</strong>
            </div>
          </div>

          <div className="student-stat-card stat-cream">
            <span className="stat-icon">✦</span>

            <div>
              <span>Categories</span>
              <strong>{Math.max(0, categories.length - 1)}</strong>
            </div>
          </div>

        </div>

        {/* Search and Category */}
        <div className="student-books-toolbar">

          <div className="student-search-box">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search by title, author or ISBN..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            {categories.map(item => (
              <option key={item} value={item}>
                {item === "All" ? "All Categories" : item}
              </option>
            ))}
          </select>

        </div>

        {/* Book Count */}
        <div className="student-books-count">
          <BookOpen size={18} />
          <span>{filteredBooks.length} books found</span>
        </div>

        {/* Success Message */}
        {message && (
          <div className="student-request-success">
            {message}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="student-books-error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="student-books-message">
            Loading books...
          </div>
        )}

        {/* Empty Books */}
        {!loading && !error && filteredBooks.length === 0 && (
          <div className="student-books-message">
            No books found.
          </div>
        )}

        {/* Books Grid */}
        {!loading && filteredBooks.length > 0 && (

          <div className="student-books-grid">

            {filteredBooks.map((book, index) => {

              const bookId = String(book._id || book.id || index);

              const alreadyRequested =
                requestedBookIds.includes(bookId);

              const copies =
                book.availableCopies ??
                book.available ??
                book.quantity ??
                book.copies;

              const available =
                typeof copies === "number"
                  ? copies > 0
                  : typeof copies === "boolean"
                    ? copies
                    : true;

              return (

                <div className="student-book-card" key={bookId}>

                  {/* Book Cover */}
                  <div className="student-book-cover">

                    {book.coverImage ? (

                      <img
                        src={getFileUrl(book.coverImage)}
                        alt={book.title || "Book cover"}
                        onError={e => {
                          e.currentTarget.style.display = "none";
                        }}
                      />

                    ) : (

                      <div className="student-no-cover">
                        <ImageIcon size={38} />
                        <span>No Cover Available</span>
                      </div>

                    )}

                  </div>

                  {/* Book Information */}
                  <div className="student-book-info">

                    <span className="student-book-category">
                      {book.category || "General"}
                    </span>

                    <h3>
                      {book.title || book.name || "Untitled Book"}
                    </h3>

                    <p className="student-book-author">
                      By {book.author || "Unknown Author"}
                    </p>

                    <div className="student-book-description">
                      {book.description ||
                        "No description available for this book."}
                    </div>

                    <div className="student-book-isbn">
                      ISBN: {book.isbn || "Not provided"}
                    </div>

                    <div className="student-book-availability">
                      {getAvailability(book)}
                    </div>

                    {/* PDF Status */}
                    <div className="student-book-file-status">

                      {book.bookPdf ? (

                        <span className="student-pdf-available">
                          <FileText size={15} />
                          PDF Available
                        </span>

                      ) : (

                        <span className="student-pdf-unavailable">
                          <FileText size={15} />
                          PDF Not Available
                        </span>

                      )}

                    </div>

                    {/* Download Button */}
                    {book.bookPdf && (

                      <button
                        className="student-download-btn"
                        onClick={() => downloadBookPdf(book)}
                        disabled={downloadingId === bookId}
                      >

                        <Download size={16} />

                        {downloadingId === bookId
                          ? "Downloading..."
                          : "Download PDF"}

                      </button>

                    )}

                    {/* Request Button */}
                    {alreadyRequested ? (

                      <button
                        className="student-requested-btn"
                        disabled
                      >
                        Request Submitted
                      </button>

                    ) : (

                      <button
                        className="student-request-btn"
                        onClick={() => requestIssue(book)}
                        disabled={
                          !available ||
                          requestingId === bookId
                        }
                      >

                        <Send size={16} />

                        {requestingId === bookId
                          ? "Submitting..."
                          : available
                            ? "Request Issue"
                            : "Not Available"}

                      </button>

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

export default StudentBooks;
