import React, { useState, useRef, useEffect, useCallback } from "react";
import "./inventory.css";

export default function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add item form
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({ medicine_name: "", quantity: "", expiry_date: "" });
  const [addStatus, setAddStatus] = useState(null);
  const [adding, setAdding] = useState(false);

  // File upload
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const fileInputRef = useRef(null);

  // Fixed form fields matching backend MedicineIn schema
  const FORM_FIELDS = ["medicine_name", "quantity", "expiry_date"];

  // Search / filter
  const [search, setSearch] = useState("");

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("http://localhost:8000/api/v1/medicines", {
        headers: { "X-User-Key": localStorage.getItem("userKey") || "" },
      });
      const data = await res.json();
      console.log("inventory response:", data);
      if (!res.ok) {
        setError(data.message || data.detail || "Failed to fetch inventory.");
        setInventory([]);
        return;
      }
      if (Array.isArray(data)) setInventory(data);
      else if (Array.isArray(data.items)) setInventory(data.items);
      else if (Array.isArray(data.data)) setInventory(data.data);
      else { setInventory([]); setError("Unexpected response format."); }
    } catch (err) {
      setError(err.message || "Network error.");
      setInventory([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  // --- Add Item ---
  const handleAddChange = (e) => {
    setAddForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAdding(true);
    setAddStatus(null);
    try {
      const userKey = localStorage.getItem("userKey") || "";
      const res = await fetch("http://localhost:8000/api/v1/medicines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Key": userKey,
        },
        body: JSON.stringify(addForm),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = Array.isArray(data.detail)
          ? data.detail.map((e) => `${e.loc?.slice(-1)[0] ?? ""}: ${e.msg}`).join(", ")
          : data.message || data.detail || "Failed to add item.";
        setAddStatus({ type: "error", message: errMsg });
      } else {
        setAddStatus({ type: "success", message: `✅ "${data.medicine_name}" added successfully!` });
        setAddForm({ medicine_name: "", quantity: "", expiry_date: "" });
        fetchInventory();
      }
    } catch (err) {
      setAddStatus({ type: "error", message: "Network error." });
    } finally {
      setAdding(false);
    }
  };

  // --- File Upload ---
  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    const isExcel =
      selected.name.endsWith(".xlsx") || selected.name.endsWith(".xls");
    if (!isExcel) {
      setUploadStatus({ type: "error", message: "Only .xlsx / .xls files are allowed." });
      setFile(null);
      return;
    }
    setFile(selected);
    setUploadStatus(null);
  };

  const handleFileUpload = async () => {
    if (!file) return;
    setUploading(true);
    setUploadStatus(null);
    const formData = new FormData();
    formData.append("file", file);
    const userKey = localStorage.getItem("userKey") || "";
    try {
      const res = await fetch("http://localhost:8000/api/v1/medicines/bulk", {
        method: "POST",
        headers: { "X-User-Key": userKey },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = Array.isArray(data.detail)
          ? data.detail.map((e) => `${e.loc?.slice(-1)[0] ?? ""}: ${e.msg}`).join(", ")
          : data.message || data.detail || "Upload failed.";
        setUploadStatus({ type: "error", message: errMsg });
      } else {
        const skipped = data.skipped_duplicates?.length ?? 0;
        const errs = data.errors?.length ?? 0;
        let msg = data.message || `${data.added ?? 0} medicine(s) added.`;
        if (skipped > 0) msg += ` ${skipped} duplicate(s) skipped.`;
        if (errs > 0) msg += ` ${errs} row(s) had errors.`;
        setUploadStatus({ type: "success", message: msg });
        setFile(null);
        fileInputRef.current.value = "";
        fetchInventory();
      }
    } catch (err) {
      setUploadStatus({ type: "error", message: "Network error." });
    } finally {
      setUploading(false);
    }
  };

  // --- Filtered rows ---
  const columns = inventory.length > 0 ? Object.keys(inventory[0]) : [];
  const filtered = inventory.filter((row) =>
    columns.some((col) =>
      String(row[col] ?? "").toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div>
      <h2 className="page-title">Inventory</h2>

      {/* Action Bar */}
      <div className="inv-action-bar">
        <input
          className="inv-search"
          type="text"
          placeholder="🔍 Search inventory..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="inv-btn inv-btn-primary" onClick={() => { setShowAddForm(!showAddForm); setAddStatus(null); }}>
          {showAddForm ? "✕ Cancel" : "+ Add Item"}
        </button>
        <button className="inv-btn inv-btn-secondary" onClick={() => fileInputRef.current.click()}>
          📤 Upload Excel
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
        <button className="inv-btn inv-btn-refresh" onClick={fetchInventory} disabled={loading}>
          🔄
        </button>
      </div>

      {/* File selected + upload trigger */}
      {file && (
        <div className="inv-file-row">
          <span className="inv-file-name">📄 {file.name} ({(file.size / 1024).toFixed(1)} KB)</span>
          <button className="inv-btn inv-btn-primary" onClick={handleFileUpload} disabled={uploading}>
            {uploading ? "Uploading..." : "Upload"}
          </button>
          <button className="inv-btn inv-btn-secondary" onClick={() => { setFile(null); fileInputRef.current.value = ""; }}>
            Remove
          </button>
        </div>
      )}

      {/* Upload status */}
      {uploadStatus && (
        <p className={`inv-status ${uploadStatus.type === "success" ? "inv-status-success" : "inv-status-error"}`}>
          {uploadStatus.type === "success" ? "✅" : "❌"} {uploadStatus.message}
        </p>
      )}

      {/* Add Item Form */}
      {showAddForm && (
        <form className="inv-add-form" onSubmit={handleAddSubmit}>
          <h3 className="inv-form-title">Add New Item</h3>
          {addStatus && (
            <p className={`inv-status ${addStatus.type === "success" ? "inv-status-success" : "inv-status-error"}`}>
              {addStatus.type === "success" ? "✅" : "❌"} {addStatus.message}
            </p>
          )}
          <div className="inv-form-grid">
            {FORM_FIELDS.map((col) => (
              <div key={col} className="inv-form-field">
                <label className="inv-form-label">{col}</label>
                <input
                  className="inv-form-input"
                  type={col === "expiry_date" ? "date" : "text"}
                  name={col}
                  value={addForm[col] || ""}
                  onChange={handleAddChange}
                  placeholder={col}
                />
              </div>
            ))}
          </div>
          <button className="inv-btn inv-btn-primary" type="submit" disabled={adding}>
            {adding ? "Adding..." : "Add Item"}
          </button>
        </form>
      )}

      {/* Table */}
      {loading && <p className="inv-status">Loading inventory...</p>}
      {error && <p className="inv-status inv-status-error">❌ {error}</p>}
      {!loading && !error && inventory.length === 0 && (
        <p className="inv-status">No inventory items found.</p>
      )}
      {!loading && filtered.length > 0 && (
        <div className="inv-table-wrap">
          <p className="inv-count">{filtered.length} item{filtered.length !== 1 ? "s" : ""}</p>
          <table className="inv-table">
            <thead>
              <tr>
                {columns.map((col) => <th key={col}>{col}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, i) => (
                <tr key={i} className={row.is_expired ? "inv-row-expired" : ""}>
                  {columns.map((col, j) => (
                    <td key={j}>
                      {col === "is_expired"
                        ? row[col]
                          ? <span className="badge badge-expired">Expired</span>
                          : <span className="badge badge-ok">OK</span>
                        : row[col] === null || row[col] === undefined
                        ? "—"
                        : typeof row[col] === "object"
                        ? JSON.stringify(row[col])
                        : String(row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
