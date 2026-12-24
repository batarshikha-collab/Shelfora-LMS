
import React, { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Pencil, Trash2, X, BookOpen, Layers,
  PackageCheck, AlertCircle, RefreshCw, UploadCloud,
  FileText, Image as ImageIcon, Eye
} from "lucide-react";
import { DashboardLayout } from "./Dashboards";
import "./Books.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const responseText = await response.text();
  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new Error(data.message || "Request failed. Please try again.");
  }

  return data;
}

const emptyForm = {
  title: "",
  author: "",
  isbn: "",
  category: "",
  totalCopies: "1",
  description: "",
};

function getBookId(book) {
  return book._id || book.id;
}

function getFileUrl(path) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${SERVER_URL}/${path.replace(/^\/+/, "")}`;
}

export default function Books() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [coverFile, setCoverFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");

  async function loadBooks() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/books");
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data.books)
          ? data.books
          : [];

      setBooks(list);
    } catch (err) {
      setError(err.message || "Could not load books.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  useEffect(() => {
    return () => {
      if (coverPreview.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreview);
      }
    };
  }, [coverPreview]);

  const categories = useMemo(
    () => [
      "All categories",
      ...new Set(books.map((book) => book.category).filter(Boolean)),
    ],
    [books]
  );

  const filteredBooks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return books.filter((book) => {
      const matchesSearch =
        !query ||
        [book.title, book.author, book.category, book.isbn]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesCategory =
        categoryFilter === "All categories" ||
        book.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [books, search, categoryFilter]);

  const totalCopies = books.reduce(
    (sum, book) => sum + Number(book.totalCopies || 0),
    0
  );

  const availableCopies = books.reduce(
    (sum, book) =>
      sum + Number(book.availableCopies ?? book.totalCopies ?? 0),
    0
  );

  const lowStockBooks = books.filter(
    (book) => Number(book.availableCopies ?? book.totalCopies ?? 0) <= 3
  ).length;

  function resetFiles() {
    setCoverFile(null);
    setPdfFile(null);
    setCoverPreview("");
  }

  function openAddModal() {
    setEditingBook(null);
    setForm(emptyForm);
    resetFiles();
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEditModal(book) {
    setEditingBook(book);

    setForm({
      title: book.title || "",
      author: book.author || "",
      isbn: book.isbn || "",
      category: book.category || "",
      totalCopies: String(book.totalCopies ?? 1),
      description: book.description || "",
    });

    setCoverFile(null);
    setPdfFile(null);
    setCoverPreview(book.coverImage ? getFileUrl(book.coverImage) : "");
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingBook(null);
    setForm(emptyForm);
    resetFiles();
    setError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleCoverChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Cover image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  }

  function handlePdfChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please select a PDF file only.");
      event.target.value = "";
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      setError("PDF must be smaller than 30 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setPdfFile(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const total = Number(form.totalCopies);

    if (
      !form.title.trim() ||
      !form.author.trim() ||
      !form.category.trim()
    ) {
      setError("Please fill in book title, author and category.");
      return;
    }

    if (!Number.isInteger(total) || total < 1) {
      setError("Total copies must be a whole number greater than zero.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();
      formData.append("title", form.title.trim());
      formData.append("author", form.author.trim());
      formData.append("isbn", form.isbn.trim());
      formData.append("category", form.category.trim());
      formData.append("totalCopies", String(total));
      formData.append("description", form.description.trim());

      if (coverFile) {
        formData.append("coverImage", coverFile);
      }

      if (pdfFile) {
        formData.append("bookPdf", pdfFile);
      }

      if (editingBook) {
        await apiRequest(`/books/${getBookId(editingBook)}`, {
          method: "PUT",
          body: formData,
        });

        setSuccess("Book details updated successfully.");
      } else {
        await apiRequest("/books", {
          method: "POST",
          body: formData,
        });

        setSuccess("Book added successfully.");
      }

      setModalOpen(false);
      setEditingBook(null);
      setForm(emptyForm);
      resetFiles();

      await loadBooks();
    } catch (err) {
      setError(err.message || "Could not save the book.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book) {
    const confirmed = window.confirm(
      `Delete "${book.title}" from the library?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/books/${getBookId(book)}`, {
        method: "DELETE",
      });

      setSuccess("Book deleted successfully.");
      await loadBooks();
    } catch (err) {
      setError(err.message || "Could not delete the book.");
    }
  }

  return (
    <DashboardLayout admin>
      <section className="mb-content">
        <div className="mb-heading-row">
          <div>
            <span className="mb-eyebrow">LIBRARY INVENTORY</span>
            <h1>Manage Books <span>✦</span></h1>
            <p>Add, view, update and organize your library collection.</p>
          </div>

          <button className="mb-add-btn" type="button" onClick={openAddModal}>
            <Plus size={18} /> Add new book
          </button>
        </div>

        {error && !modalOpen && (
          <div className="mb-alert mb-alert-error">
            <AlertCircle size={17} /> {error}
          </div>
        )}

        {success && (
          <div className="mb-alert mb-alert-success">{success}</div>
        )}

        <div className="mb-stats-grid">
          <article className="mb-stat-card">
            <span className="mb-stat-icon green"><BookOpen size={21} /></span>
            <p>Total book titles</p>
            <strong>{loading ? "—" : books.length}</strong>
            <small>Unique books in library</small>
          </article>

          <article className="mb-stat-card">
            <span className="mb-stat-icon copper"><Layers size={21} /></span>
            <p>Total copies</p>
            <strong>{loading ? "—" : totalCopies}</strong>
            <small>Across all book titles</small>
          </article>

          <article className="mb-stat-card">
            <span className="mb-stat-icon blue"><PackageCheck size={21} /></span>
            <p>Available copies</p>
            <strong>{loading ? "—" : availableCopies}</strong>
            <small>Currently available</small>
          </article>

          <article className="mb-stat-card">
            <span className="mb-stat-icon rose"><AlertCircle size={21} /></span>
            <p>Low stock titles</p>
            <strong>{loading ? "—" : lowStockBooks}</strong>
            <small>3 or fewer copies available</small>
          </article>
        </div>

        <section className="mb-panel">
          <div className="mb-panel-heading">
            <div>
              <span className="mb-eyebrow">YOUR COLLECTION</span>
              <h2>All books</h2>
            </div>

            <button
              className="mb-refresh-btn"
              type="button"
              onClick={loadBooks}
              disabled={loading}
            >
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          <div className="mb-toolbar">
            <label className="mb-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search by title, author or category..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="mb-filter"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="mb-table-wrap">
            <table className="mb-table">
              <thead>
                <tr>
                  <th>BOOK DETAILS</th>
                  <th>CATEGORY</th>
                  <th>TOTAL COPIES</th>
                  <th>AVAILABLE</th>
                  <th>FILES</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td className="mb-empty" colSpan="7">Loading books...</td>
                  </tr>
                ) : filteredBooks.length === 0 ? (
                  <tr>
                    <td className="mb-empty" colSpan="7">
                      No books found. Add your first book to get started.
                    </td>
                  </tr>
                ) : (
                  filteredBooks.map((book) => {
                    const available = Number(
                      book.availableCopies ?? book.totalCopies ?? 0
                    );
                    const outOfStock = available <= 0;

                    return (
                      <tr key={getBookId(book)}>
                        <td>
                          <div className="mb-book-cell">
                            {book.coverImage ? (
                              <img
                                className="mb-book-cover-img"
                                src={getFileUrl(book.coverImage)}
                                alt={book.title}
                              />
                            ) : (
                              <span className="mb-book-cover">
                                <BookOpen size={20} />
                              </span>
                            )}

                            <span>
                              <strong>{book.title}</strong>
                              <small>{book.author || "Author not specified"}</small>
                              {book.isbn && <small>ISBN: {book.isbn}</small>}
                            </span>
                          </div>
                        </td>

                        <td>{book.category || "Other"}</td>
                        <td>{Number(book.totalCopies || 0)}</td>
                        <td>{available}</td>

                        <td>
                          <div className="mb-file-status">
                            {book.coverImage && <span><ImageIcon size={14} /> Cover</span>}
                            {book.bookPdf && <span><FileText size={14} /> PDF</span>}
                            {!book.coverImage && !book.bookPdf && <small>—</small>}
                          </div>
                        </td>

                        <td>
                          <span className={`mb-status ${
                            outOfStock ? "out" : available <= 3 ? "low" : "available"
                          }`}>
                            {outOfStock
                              ? "Out of stock"
                              : available <= 3
                                ? "Low stock"
                                : "Available"}
                          </span>
                        </td>

                        <td>
                          <div className="mb-actions">
                            <button
                              type="button"
                              className="mb-action-btn edit"
                              onClick={() => openEditModal(book)}
                              aria-label={`Edit ${book.title}`}
                              title="Edit book"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              className="mb-action-btn delete"
                              onClick={() => handleDelete(book)}
                              aria-label={`Delete ${book.title}`}
                              title="Delete book"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="mb-table-footer">
            Showing {filteredBooks.length} of {books.length} books
          </div>
        </section>

        {modalOpen && (
          <div
            className="mb-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <section
              className="mb-modal mb-modal-large"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mb-modal-title"
            >
              <div className="mb-modal-heading">
                <div>
                  <span className="mb-eyebrow">LIBRARY COLLECTION</span>
                  <h2 id="mb-modal-title">
                    {editingBook ? "Edit book details" : "Add a new book"}
                  </h2>
                  <p className="mb-modal-subtitle">
                    Enter book information and upload its cover and PDF.
                  </p>
                </div>

                <button
                  type="button"
                  className="mb-close-btn"
                  onClick={closeModal}
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              {error && (
                <div className="mb-alert mb-alert-error">
                  <AlertCircle size={17} /> {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mb-form">
                <div className="mb-form-section-title">
                  <BookOpen size={18} />
                  <span>Basic book information</span>
                </div>

                <div className="mb-form-grid">
                  <label className="mb-field mb-field-full">
                    Book title <span>*</span>
                    <input
                      name="title"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="Enter complete book title"
                      required
                    />
                  </label>

                  <label className="mb-field">
                    Author name <span>*</span>
                    <input
                      name="author"
                      value={form.author}
                      onChange={handleChange}
                      placeholder="Enter author name"
                      required
                    />
                  </label>

                  <label className="mb-field">
                    ISBN
                    <input
                      name="isbn"
                      value={form.isbn}
                      onChange={handleChange}
                      placeholder="Enter ISBN number"
                    />
                  </label>

                  <label className="mb-field">
                    Category <span>*</span>
                    <input
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      placeholder="e.g. Computer Science"
                      required
                    />
                  </label>

                  <label className="mb-field">
                    Total copies <span>*</span>
                    <input
                      name="totalCopies"
                      type="number"
                      min="1"
                      step="1"
                      value={form.totalCopies}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="mb-field mb-field-full">
                    Book description
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Write a short description about this book..."
                      rows="4"
                    />
                  </label>
                </div>

                <div className="mb-form-section-title">
                  <UploadCloud size={18} />
                  <span>Upload book files</span>
                </div>

                <div className="mb-upload-grid">
                  <div className="mb-upload-box">
                    <div className="mb-upload-heading">
                      <ImageIcon size={19} />
                      <div>
                        <strong>Book cover image</strong>
                        <small>JPG, PNG or WEBP · Maximum 5 MB</small>
                      </div>
                    </div>

                    <label className="mb-upload-label">
                      <UploadCloud size={19} />
                      <span>{coverFile ? "Change cover image" : "Choose cover image"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverChange}
                      />
                    </label>

                    {coverPreview && (
                      <div className="mb-cover-preview">
                        <img src={coverPreview} alt="Book cover preview" />
                        <span>Cover preview</span>
                      </div>
                    )}

                    {coverFile && (
                      <small className="mb-selected-file">{coverFile.name}</small>
                    )}
                  </div>

                  <div className="mb-upload-box">
                    <div className="mb-upload-heading">
                      <FileText size={19} />
                      <div>
                        <strong>Book PDF</strong>
                        <small>PDF only · Maximum 30 MB</small>
                      </div>
                    </div>

                    <label className="mb-upload-label">
                      <UploadCloud size={19} />
                      <span>{pdfFile ? "Change PDF file" : "Choose book PDF"}</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handlePdfChange}
                      />
                    </label>

                    {pdfFile && (
                      <div className="mb-pdf-preview">
                        <FileText size={25} />
                        <div>
                          <strong>{pdfFile.name}</strong>
                          <small>{(pdfFile.size / (1024 * 1024)).toFixed(2)} MB</small>
                        </div>
                      </div>
                    )}

                    {!pdfFile && editingBook?.bookPdf && (
                      <div className="mb-existing-file">
                        <FileText size={18} />
                        Existing PDF uploaded
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-form-note">
                  <AlertCircle size={16} />
                  Students will be able to download the PDF after the backend
                  upload and student-side download feature are connected.
                </div>

                <div className="mb-form-actions">
                  <button
                    type="button"
                    className="mb-cancel-btn"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="mb-save-btn"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingBook
                        ? "Update book"
                        : "Save book"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}
