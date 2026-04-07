import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import UploadHistory from "./UploadHistory";
import Inventory from "./Inventory";
import "./dashboard.css";

export default function Dashboard({ onLogout }) {
  const [activePage, setActivePage] = useState("dashboard");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("http://localhost:8000/api/v1/dashboard", {
          headers: { "Content-Type": "application/json" },
        });
        if (!res.ok) throw new Error("Failed to fetch data.");
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const renderContent = () => {
    switch (activePage) {
      case "dashboard":
        return (
          <div>
            <h2 className="page-title">Dashboard</h2>
            {loading && <p className="status-text">Loading...</p>}
            {error && <p className="status-error">{error}</p>}
            {data && !loading && (
              <div className="data-grid">
                {Array.isArray(data)
                  ? data.map((item, i) => (
                      <div key={i} className="data-card">
                        <pre>{JSON.stringify(item, null, 2)}</pre>
                      </div>
                    ))
                  : Object.entries(data).map(([key, value]) => (
                      <div key={key} className="data-card">
                        <h4 className="data-card-key">{key}</h4>
                        <p className="data-card-value">
                          {typeof value === "object"
                            ? JSON.stringify(value)
                            : String(value)}
                        </p>
                      </div>
                    ))}
              </div>
            )}
          </div>
        );
      case "upload-history":
        return <UploadHistory />;
      case "inventory":
        return <Inventory />;
      case "profile":
        return (
          <div>
            <h2 className="page-title">Profile</h2>
            <p className="status-text">Profile page coming soon.</p>
          </div>
        );
      case "Optimise":
        return (
          <div>
            <h2 className="page-title">Optimise</h2>
            <p className="status-text">Optimise page coming soon.</p>
          </div>
        );
      case "settings":
        return (
          <div>
            <h2 className="page-title">Settings</h2>
            <p className="status-text">Settings page coming soon.</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar
        active={activePage}
        onNavigate={setActivePage}
        onLogout={onLogout}
      />
      <main className="dashboard-main">{renderContent()}</main>
    </div>
  );
}
