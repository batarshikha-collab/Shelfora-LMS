
import React, { useEffect, useState } from "react";
import { DashboardLayout } from "./Dashboards";
import {
  BookOpen,
  Search,
  RefreshCw,
  CalendarDays,
  Check,
  X,
  Clock,
  RotateCcw,
  IndianRupee,
  Users,
  CalendarCheck,
  AlertCircle
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const colors = {
  green: "#174C3C",
  darkGreen: "#10392D",
  lightGreen: "#E8F2EC",
  cream: "#F8F9F5",
  white: "#FFFFFF",
  text: "#263B32",
  muted: "#718078",
  border: "#E4EAE5",
  red: "#DC5656",
  orange: "#E59A35"
};

function formatDate(date) {
  if (!date) return "Not Issued Yet";

  const value = String(date).split("T")[0];
  const parts = value.split("-");

  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  return new Date(date).toLocaleDateString("en-IN");
}

function StatusBadge({ status }) {
  const styles = {
    pending: { background: "#FFF3D9", color: "#A66A00" },
    issued: { background: "#E5F1FF", color: "#2863A6" },
    returned: { background: "#E4F5E9", color: "#237744" },
    rejected: { background: "#FCE8E8", color: "#B63838" },
    return_requested: { background: "#F1EAFE", color: "#7448A8" }
  };

  const current = styles[status] || {
    background: "#EEEEEE",
    color: "#555555"
  };

  return (
    <span style={{
      ...current,
      padding: "6px 12px",
      borderRadius: "20px",
      fontSize: "12px",
      fontWeight: "700",
      display: "inline-block",
      whiteSpace: "nowrap"
    }}>
      {(status || "unknown").replace("_", " ").toUpperCase()}
    </span>
  );
}

function SummaryCard({ icon: Icon, title, value, color }) {
  return (
    <div style={{
      background: colors.white,
      border: `1px solid ${colors.border}`,
      borderRadius: "14px",
      padding: "20px",
      display: "flex",
      alignItems: "center",
      gap: "15px",
      boxShadow: "0 3px 12px rgba(20,60,40,0.04)",
      flex: "1 1 190px"
    }}>
      <div style={{
        width: "48px",
        height: "48px",
        borderRadius: "12px",
        background: color + "18",
        color: color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
        <Icon size={23} />
      </div>

      <div>
        <p style={{
          margin: 0,
          color: colors.muted,
          fontSize: "13px",
          fontWeight: "500"
        }}>
          {title}
        </p>

        <h2 style={{
          margin: "5px 0 0",
          color: colors.text,
          fontSize: "25px"
        }}>
          {value}
        </h2>
      </div>
    </div>
  );
}

export default function IssuedBooks() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const [showDateForm, setShowDateForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [processing, setProcessing] = useState(false);

  const token = localStorage.getItem("token");

  const apiRequest = async (endpoint, method = "GET", body = null) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      ...(body !== null ? { body: JSON.stringify(body) } : {})
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  const loadIssuedBooks = async () => {
    try {
      setLoading(true);
      const data = await apiRequest("/issued-books");
      setRecords(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Load Error:", error);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssuedBooks();
  }, []);

  const openApproveForm = (record) => {
    setSelectedRecord(record);
    setIssueDate("");
    setDueDate("");
    setMessage("");
    setShowDateForm(true);
  };

  const closeDateForm = () => {
    if (processing) return;
    setShowDateForm(false);
    setSelectedRecord(null);
    setIssueDate("");
    setDueDate("");
  };

  const confirmApprove = async () => {
    if (!issueDate || !dueDate) {
      setMessage("Please select both dates.");
      return;
    }

    if (dueDate <= issueDate) {
      setMessage("Ending date must be after starting date.");
      return;
    }

    if (!selectedRecord?._id) {
      setMessage("No book request selected.");
      return;
    }

    try {
      setProcessing(true);
      setMessage("");

      console.log("Selected Issue Date:", issueDate);
      console.log("Selected Due Date:", dueDate);
      console.log("Selected Record ID:", selectedRecord._id);

      const result = await apiRequest(
        `/issued-books/${selectedRecord._id}/approve`,
        "PATCH",
        { issueDate, dueDate }
      );

      console.log("APPROVE RESPONSE:", result);
      console.log("BACKEND SAVED RECORD:", result.request);

      if (!result.request) {
        throw new Error("Backend did not return updated record.");
      }

      setRecords((previousRecords) =>
        previousRecords.map((record) =>
          record._id === result.request._id
            ? result.request
            : record
        )
      );

      setShowDateForm(false);
      setSelectedRecord(null);
      setIssueDate("");
      setDueDate("");
      setMessage("Book issued successfully.");

      await loadIssuedBooks();

    } catch (error) {
      console.error("APPROVE ERROR:", error);
      setMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const performAction = async (id, action, successMessage) => {
    try {
      setProcessing(true);
      setMessage("");

      await apiRequest(`/issued-books/${id}/${action}`, "PATCH");

      setMessage(successMessage);
      await loadIssuedBooks();

    } catch (error) {
      console.error("Action Error:", error);
      setMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const filteredRecords = records.filter((record) => {
    const bookName = record.book?.title || "";
    const studentName = record.student?.name || "";
    const searchText = search.toLowerCase();

    return (
      bookName.toLowerCase().includes(searchText) ||
      studentName.toLowerCase().includes(searchText) ||
      (record.status || "").toLowerCase().includes(searchText)
    );
  });

  const pendingCount = records.filter(
    (r) => r.status === "pending"
  ).length;

  const issuedCount = records.filter(
    (r) => r.status === "issued"
  ).length;

  const returnedCount = records.filter(
    (r) => r.status === "returned"
  ).length;

  const buttonStyle = (background, color = "#FFFFFF") => ({
    background,
    color,
    border: "none",
    borderRadius: "7px",
    padding: "9px 12px",
    cursor: processing ? "not-allowed" : "pointer",
    fontSize: "12px",
    fontWeight: "600",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    opacity: processing ? 0.6 : 1
  });

  const inputStyle = {
    width: "100%",
    padding: "12px",
    border: `1px solid ${colors.border}`,
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
    background: "#FFFFFF",
    color: "#000000",
    WebkitTextFillColor: "#000000"
  };

  return (
    <DashboardLayout>
      <div style={{
        padding: "26px",
        background: colors.cream,
        minHeight: "100%",
        color: colors.text
      }}>

        {/* HEADER */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          marginBottom: "25px"
        }}>
          <div>
            <h2 style={{
              margin: 0,
              fontSize: "25px",
              color: colors.darkGreen,
              fontWeight: "750"
            }}>
              Issued Books Management
            </h2>

            <p style={{
              color: colors.muted,
              margin: "7px 0 0",
              fontSize: "14px"
            }}>
              Manage student book requests and issued books.
            </p>
          </div>

          <button
            onClick={loadIssuedBooks}
            disabled={loading || processing}
            style={buttonStyle(colors.green)}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div style={{
            padding: "13px 16px",
            background: message.toLowerCase().includes("success")
              ? "#E7F5EB"
              : "#FFF2E6",
            color: message.toLowerCase().includes("success")
              ? "#237744"
              : "#A45B16",
            borderRadius: "9px",
            marginBottom: "20px",
            fontSize: "14px",
            display: "flex",
            alignItems: "center",
            gap: "9px"
          }}>
            <AlertCircle size={17} />
            {message}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div style={{
          display: "flex",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "25px"
        }}>
          <SummaryCard
            icon={BookOpen}
            title="Total Records"
            value={records.length}
            color="#276B50"
          />

          <SummaryCard
            icon={Clock}
            title="Pending Requests"
            value={pendingCount}
            color="#D99A2B"
          />

          <SummaryCard
            icon={CalendarCheck}
            title="Issued Books"
            value={issuedCount}
            color="#3778B9"
          />

          <SummaryCard
            icon={Check}
            title="Returned Books"
            value={returnedCount}
            color="#29965C"
          />
        </div>

        {/* TABLE CONTAINER */}
        <div style={{
          background: colors.white,
          border: `1px solid ${colors.border}`,
          borderRadius: "14px",
          padding: "20px",
          boxShadow: "0 3px 14px rgba(20,60,40,0.04)"
        }}>

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "20px"
          }}>
            <div>
              <h3 style={{
                margin: 0,
                color: colors.darkGreen,
                fontSize: "17px"
              }}>
                All Book Records
              </h3>

              <p style={{
                color: colors.muted,
                fontSize: "12px",
                margin: "5px 0 0"
              }}>
                View and manage all student book activities.
              </p>
            </div>

            {/* SEARCH INPUT - WHITE BACKGROUND, BLACK TEXT */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              border: "1px solid #B8C8BC",
              borderRadius: "8px",
              padding: "0 12px",
              width: "min(100%, 330px)",
              backgroundColor: "#FFFFFF"
            }}>
              <Search size={17} color="#263B32" />

              <input
                className="records-search-input"
                type="text"
                placeholder="Search book, student or status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  padding: "12px 0",
                  width: "100%",
                  fontSize: "13px",
                  backgroundColor: "#FFFFFF",
                  color: "#000000",
                  WebkitTextFillColor: "#000000",
                  boxShadow: "none"
                }}
              />
            </div>
          </div>

          {/* TABLE */}
          {loading ? (
            <div style={{
              textAlign: "center",
              padding: "45px",
              color: colors.muted
            }}>
              Loading records...
            </div>
          ) : (
            <div style={{
              overflowX: "auto",
              width: "100%"
            }}>
              <table style={{
                width: "100%",
                minWidth: "950px",
                borderCollapse: "collapse",
                fontSize: "13px"
              }}>
                <thead>
                  <tr style={{
                    background: "#F0F5F1",
                    color: colors.darkGreen,
                    textAlign: "left"
                  }}>
                    {[
                      "Student",
                      "Book",
                      "Starting Date",
                      "Ending Date",
                      "Return Date",
                      "Status",
                      "Fine",
                      "Action"
                    ].map((heading) => (
                      <th key={heading} style={{
                        padding: "15px 12px",
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                        borderBottom: `1px solid ${colors.border}`
                      }}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredRecords.map((record) => (
                    <tr
                      key={record._id}
                      style={{
                        borderBottom: `1px solid ${colors.border}`,
                        background: "#FFFFFF"
                      }}
                    >
                      <td style={{ padding: "14px 12px" }}>
                        <div style={{
                          fontWeight: "650",
                          color: colors.text
                        }}>
                          {record.student?.name || "Student"}
                        </div>

                        <small style={{
                          color: colors.muted,
                          fontSize: "11px"
                        }}>
                          {record.student?.email || ""}
                        </small>
                      </td>

                      <td style={{
                        padding: "14px 12px",
                        fontWeight: "600"
                      }}>
                        {record.book?.title || "Book"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {record.issueDate
                          ? formatDate(record.issueDate)
                          : "Not Issued Yet"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {record.dueDate
                          ? formatDate(record.dueDate)
                          : "Not Issued Yet"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {record.returnDate
                          ? formatDate(record.returnDate)
                          : "—"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        <StatusBadge status={record.status} />
                      </td>

                      <td style={{
                        padding: "14px 12px",
                        fontWeight: "650"
                      }}>
                        ₹{record.fine || 0}

                        {record.fine > 0 && !record.finePaid && (
                          <div style={{ marginTop: "6px" }}>
                            <button
                              disabled={processing}
                              onClick={() =>
                                performAction(
                                  record._id,
                                  "pay-fine",
                                  "Fine marked as paid."
                                )
                              }
                              style={buttonStyle(colors.green)}
                            >
                              <IndianRupee size={13} />
                              Pay
                            </button>
                          </div>
                        )}

                        {record.finePaid && (
                          <small style={{
                            display: "block",
                            color: "#29965C",
                            marginTop: "4px"
                          }}>
                            Paid
                          </small>
                        )}
                      </td>

                      <td style={{
                        padding: "14px 12px",
                        whiteSpace: "nowrap"
                      }}>
                        {record.status === "pending" && (
                          <div style={{
                            display: "flex",
                            gap: "6px"
                          }}>
                            <button
                              disabled={processing}
                              onClick={() => openApproveForm(record)}
                              style={buttonStyle(colors.green)}
                            >
                              <Check size={14} />
                              Accept
                            </button>

                            <button
                              disabled={processing}
                              onClick={() =>
                                performAction(
                                  record._id,
                                  "reject",
                                  "Request rejected."
                                )
                              }
                              style={buttonStyle(colors.red)}
                            >
                              <X size={14} />
                              Reject
                            </button>
                          </div>
                        )}

                        {(record.status === "issued" ||
                          record.status === "return_requested") && (
                          <button
                            disabled={processing}
                            onClick={() =>
                              performAction(
                                record._id,
                                "return",
                                "Book returned successfully."
                              )
                            }
                            style={buttonStyle(colors.green)}
                          >
                            <RotateCcw size={14} />
                            Confirm Return
                          </button>
                        )}

                        {record.status === "returned" && (
                          <span style={{
                            color: "#29965C",
                            fontWeight: "700"
                          }}>
                            Completed
                          </span>
                        )}

                        {record.status === "rejected" && (
                          <span style={{
                            color: colors.red,
                            fontWeight: "700"
                          }}>
                            Rejected
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td
                        colSpan="8"
                        style={{
                          padding: "35px",
                          textAlign: "center",
                          color: colors.muted
                        }}
                      >
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* APPROVE DATE MODAL */}
        {showDateForm && selectedRecord && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            padding: "15px"
          }}>
            <div style={{
              background: "#FFFFFF",
              padding: "28px",
              borderRadius: "15px",
              width: "100%",
              maxWidth: "440px",
              boxShadow: "0 15px 50px rgba(0,0,0,0.2)"
            }}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px"
              }}>
                <div>
                  <h3 style={{
                    margin: 0,
                    color: colors.darkGreen,
                    fontSize: "20px"
                  }}>
                    Approve Book Request
                  </h3>

                  <p style={{
                    margin: "6px 0 0",
                    color: colors.muted,
                    fontSize: "13px"
                  }}>
                    Select issue and return due dates.
                  </p>
                </div>

                <button
                  onClick={closeDateForm}
                  disabled={processing}
                  style={{
                    border: "none",
                    background: "#F1F4F1",
                    borderRadius: "50%",
                    width: "32px",
                    height: "32px",
                    cursor: "pointer"
                  }}
                >
                  <X size={17} />
                </button>
              </div>

              <div style={{
                background: "#F1F6F2",
                padding: "14px",
                borderRadius: "9px",
                marginBottom: "20px"
              }}>
                <p style={{
                  margin: "0 0 8px",
                  fontSize: "13px"
                }}>
                  <strong>Student:</strong>{" "}
                  {selectedRecord.student?.name || "Student"}
                </p>

                <p style={{
                  margin: 0,
                  fontSize: "13px"
                }}>
                  <strong>Book:</strong>{" "}
                  {selectedRecord.book?.title || "Book"}
                </p>
              </div>

              <div style={{ marginBottom: "17px" }}>
                <label style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: "650",
                  marginBottom: "8px",
                  color: colors.text
                }}>
                  Starting Date (Issue Date)
                </label>

                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => {
                    setIssueDate(e.target.value);
                    setDueDate("");
                  }}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: "22px" }}>
                <label style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: "650",
                  marginBottom: "8px",
                  color: colors.text
                }}>
                  Ending Date (Due Date)
                </label>

                <input
                  type="date"
                  value={dueDate}
                  min={issueDate || undefined}
                  onChange={(e) => setDueDate(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px"
              }}>
                <button
                  disabled={processing}
                  onClick={closeDateForm}
                  style={{
                    padding: "11px 17px",
                    border: `1px solid ${colors.border}`,
                    background: "#FFFFFF",
                    borderRadius: "8px",
                    cursor: "pointer",
                    color: colors.text,
                    fontWeight: "600"
                  }}
                >
                  Cancel
                </button>

                <button
                  disabled={processing}
                  onClick={confirmApprove}
                  style={{
                    ...buttonStyle(colors.green),
                    padding: "11px 19px",
                    fontSize: "13px"
                  }}
                >
                  <Check size={16} />
                  {processing ? "Please wait..." : "Confirm Issue"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
