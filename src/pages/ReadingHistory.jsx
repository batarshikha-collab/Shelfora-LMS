
import React, { useEffect, useState } from "react";
import { Search, BookOpen, RefreshCw, Clock } from "lucide-react";
// import DashboardLayout from "./Dashboards";
import { DashboardLayout } from "./Dashboards";
import "./ReadingHistory.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function ReadingHistory() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API}/issued-books/mine`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Reading history load nahi ho saki.");
      }

      const data = await response.json();

      const records = Array.isArray(data)
        ? data
        : data.issuedBooks || data.books || data.data || [];

      setHistory(records);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const getBookName = (item) =>
    item.book?.title || item.bookTitle || item.title || "Book";

  const getStatus = (item) =>
    String(item.status || "Issued").toLowerCase();

  const filteredHistory = history.filter((item) => {
    const bookName = getBookName(item).toLowerCase();
    const matchesSearch = bookName.includes(search.toLowerCase());

    const status = getStatus(item);
    const matchesFilter =
      filter === "All" ||
      (filter === "Returned" && status.includes("return")) ||
      (filter === "Issued" && status.includes("issue")) ||
      (filter === "Pending" && status.includes("pending"));

    return matchesSearch && matchesFilter;
  });

  const returnedCount = history.filter((item) =>
    getStatus(item).includes("return")
  ).length;

  const issuedCount = history.filter((item) =>
    getStatus(item).includes("issue")
  ).length;

  return (
    <DashboardLayout>
      <div className="reading-history-page">
        <div className="history-heading">
          <div>
            <h1>Reading History</h1>
            <p>Apni issued aur returned books ki history dekhein.</p>
          </div>

          <button
            className="history-refresh-btn"
            onClick={fetchHistory}
            disabled={loading}
          >
            <RefreshCw size={17} /> Refresh
          </button>
        </div>

        <div className="history-stats">
          <div className="history-stat-card">
            <BookOpen size={25} />
            <div>
              <h2>{history.length}</h2>
              <p>Total Records</p>
            </div>
          </div>

          <div className="history-stat-card">
            <Clock size={25} />
            <div>
              <h2>{issuedCount}</h2>
              <p>Issued Books</p>
            </div>
          </div>

          <div className="history-stat-card">
            <BookOpen size={25} />
            <div>
              <h2>{returnedCount}</h2>
              <p>Returned Books</p>
            </div>
          </div>
        </div>

        <div className="history-toolbar">
          <div className="history-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search book name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Records</option>
            <option value="Issued">Issued</option>
            <option value="Returned">Returned</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        {loading ? (
          <div className="history-message">Loading reading history...</div>
        ) : error ? (
          <div className="history-error">
            {error}
            <button onClick={fetchHistory}>Try Again</button>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="history-message">
            No reading history found.
          </div>
        ) : (
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Book Name</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Return Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredHistory.map((item, index) => (
                  <tr key={item._id || item.id || index}>
                    <td>{getBookName(item)}</td>
                    <td>
                      {item.issueDate
                        ? new Date(item.issueDate).toLocaleDateString()
                        : item.requestDate
                        ? new Date(item.requestDate).toLocaleDateString()
                        : "-"}
                    </td>
                    <td>
                      {item.dueDate
                        ? new Date(item.dueDate).toLocaleDateString()
                        : "-"}
                    </td>
                    <td>
                      {item.returnDate
                        ? new Date(item.returnDate).toLocaleDateString()
                        : "-"}
                    </td>
                    <td>
                      <span
                        className={`history-status ${getStatus(item).replace(
                          /\s+/g,
                          "-"
                        )}`}
                      >
                        {item.status || "Issued"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default ReadingHistory;
