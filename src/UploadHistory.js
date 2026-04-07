import React, { useState, useRef, useEffect } from "react";
import "./uploadhistory.css";

export default function UploadHistory() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [medLoading, setMedLoading] = useState(true);
  const [medError, setMedError] = useState("");
  const [actionFilter, setActionFilter] = useState(""); // "" = all, "1" = sold, "0" = expired
  const inputRef = useRef(null);

  const fetchMedicines = async (filter = actionFilter) => {
    setMedLoading(true);
    setMedError("");
    try {
      const params = filter !== "" ? `?action=${filter}` : "";
      const res = await fetch(`http://localhost:8000/api/v1/medicines/history${params}`, {
        headers: { "X-User-Key": localStorage.getItem("userKey") || "" },
      });
      const data = await res.json();
      console.log("medicines response:", data); // debug

      if (!res.ok) {
        setMedError(data.message || data.detail || "Failed to fetch medicines.");
        setMedicines([]);
        return;
      }

      if (Array.isArray(data)) {
        setMedicines(data);
      } else if (data && Array.isArray(data.items)) {
        setMedicines(data.items);
      } else if (data && Array.isArray(data.data)) {
        setMedicines(data.data);
      } else {
        // not an array — show error, don't try to render it
        setMedError(data.message || "Unexpected response from server.");
        setMedicines([]);
      }
    } catch (err) {
      setMedError(err.message || "Something went wrong.");
      setMedicines([]);
    } finally {
      setMedLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []); // eslint-disable-line

  const handleFilterChange = (val) => {
    setActionFilter(val);
    fetchMedicines(val);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    const isExcel =
      selected.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      selected.type === "application/vnd.ms-excel" ||
      selected.name.endsWith(".xlsx") ||
      selected.name.endsWith(".xls");

    if (!isExcel) {
      setStatus({ type: "error", message: "Only Excel files (.xlsx, .xls) are allowed." });
      setFile(null);
      return;
    }

    setFile(selected);
    setStatus(null);
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setStatus(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:8000/api/v1/medicines/upload", {
        method: "POST",
        headers: { "X-User-Key": localStorage.getItem("userKey") || "" },
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus({ type: "error", message: data.message || data.detail || "Upload failed." });
      } else {
        setStatus({ type: "success", message: data.message || "File uploaded successfully!" });
        setHistory((prev) => [
          { name: file.name, size: (file.size / 1024).toFixed(1) + " KB", time: new Date().toLocaleString() },
          ...prev,
        ]);
        setFile(null);
        inputRef.current.value = "";
        fetchMedicines();
      }
    } catch (err) {
      setStatus({ type: "error", message: "Network error. Please try again." });
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped) {
      inputRef.current.files = e.dataTransfer.files;
      handleFileChange({ target: { files: e.dataTransfer.files } });
    }
  };

  return (
    <div>
      <h2 className="page-title">Upload History</h2>

      {/* Drop Zone */}
      <div
        className={`upload-dropzone ${file ? "upload-dropzone-active" : ""}`}
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <span className="upload-dropzone-icon">📤</span>
        {file ? (
          <p className="upload-dropzone-text"><strong>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB)</p>
        ) : (
          <p className="upload-dropzone-text">Click or drag & drop an Excel file here</p>
        )}
        <p className="upload-dropzone-hint">.xlsx / .xls only</p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
      </div>

      {/* Status */}
      {status && (
        <p className={`upload-status ${status.type === "success" ? "upload-status-success" : "upload-status-error"}`}>
          {status.type === "success" ? "✅" : "❌"} {status.message}
        </p>
      )}

      {/* Upload Button */}
      <button
        className="upload-btn"
        onClick={handleUpload}
        disabled={!file || uploading}
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>

      {/* History Table */}
      {history.length > 0 && (
        <div className="upload-history-table-wrap">
          <h3 className="upload-history-heading">Upload History</h3>
          <table className="upload-history-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Size</th>
                <th>Uploaded At</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item, i) => (
                <tr key={i}>
                  <td>📄 {item.name}</td>
                  <td>{item.size}</td>
                  <td>{item.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recent Medicines */}
      <div className="upload-history-table-wrap medicines-section">
        <div className="medicines-header">
          <h3 className="upload-history-heading">Recent Uploaded Medicines</h3>
          <div className="medicines-controls">
            <select
              className="medicines-filter"
              value={actionFilter}
              onChange={(e) => handleFilterChange(e.target.value)}
            >
              <option value="">All Actions</option>
              <option value="1">Sold</option>
              <option value="0">Expired</option>
            </select>
            <button className="medicines-refresh-btn" onClick={() => fetchMedicines()} disabled={medLoading}>
              {medLoading ? "Refreshing..." : "🔄 Refresh"}
            </button>
          </div>
        </div>
        {medLoading && <p className="upload-status">Loading medicines...</p>}
        {medError && <p className="upload-status upload-status-error">❌ {medError}</p>}
        {!medLoading && !medError && medicines.length === 0 && (
          <p className="upload-status">No medicines found.</p>
        )}
        {!medLoading && medicines.length > 0 && (
          <table className="upload-history-table">
            <thead>
              <tr>
                {Object.keys(medicines[0]).map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {medicines.map((item, i) => (
                <tr key={i}>
                  {Object.keys(medicines[0]).map((col, j) => (
                    <td key={j}>
                      {col === "action"
                        ? item[col] === 1 ? <span className="badge badge-sold">Sold</span> : <span className="badge badge-expired">Expired</span>
                        : item[col] === null || item[col] === undefined
                        ? "—"
                        : typeof item[col] === "object"
                        ? JSON.stringify(item[col])
                        : String(item[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
