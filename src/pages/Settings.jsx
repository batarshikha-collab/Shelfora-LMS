import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "./Dashboards";
import "./Settings.css";

function Settings() {
  const navigate = useNavigate();

  const [user, setUser] = useState({});
  const [theme, setTheme] = useState("light");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [bookNotifications, setBookNotifications] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
      setUser(savedUser);

      setTheme(localStorage.getItem("theme") || "light");
      setEmailNotifications(
        localStorage.getItem("emailNotifications") !== "false"
      );
      setBookNotifications(
        localStorage.getItem("bookNotifications") !== "false"
      );
    } catch {
      setUser({});
    }
  }, []);

  const saveSettings = () => {
    localStorage.setItem("theme", theme);
    localStorage.setItem(
      "emailNotifications",
      String(emailNotifications)
    );
    localStorage.setItem(
      "bookNotifications",
      String(bookNotifications)
    );

    document.documentElement.setAttribute("data-theme", theme);
    setMessage("Settings saved successfully!");

    setTimeout(() => setMessage(""), 3000);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <DashboardLayout admin={true}>
      <div className="settings-page">
        <div className="settings-heading">
          <div>
            <h1>Settings</h1>
            <p>Manage your account and application preferences.</p>
          </div>
        </div>

        {message && <div className="settings-success">{message}</div>}

        <div className="settings-card">
          <h2>Profile Settings</h2>
          <p className="settings-description">
            Your account information
          </p>

          <div className="settings-profile">
            <div className="settings-avatar">
              {(user.name || user.username || "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <h3>{user.name || user.username || "Admin User"}</h3>
              <p>{user.email || "Email not available"}</p>
            </div>
          </div>

          <div className="settings-fields">
            <div>
              <label>Full Name</label>
              <input
                type="text"
                value={user.name || user.username || "Admin User"}
                readOnly
              />
            </div>

            <div>
              <label>Email Address</label>
              <input
                type="email"
                value={user.email || ""}
                readOnly
              />
            </div>

            <div>
              <label>Account Role</label>
              <input
                type="text"
                value={user.role || "Admin"}
                readOnly
              />
            </div>
          </div>
        </div>

        <div className="settings-card">
          <h2>Appearance</h2>
          <p className="settings-description">
            Customize how your dashboard looks.
          </p>

          <div className="settings-option">
            <div>
              <h3>Theme</h3>
              <p>Choose your preferred appearance.</p>
            </div>

            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>

        <div className="settings-card">
          <h2>Notifications</h2>
          <p className="settings-description">
            Manage your notification preferences.
          </p>

          <div className="settings-option">
            <div>
              <h3>Email Notifications</h3>
              <p>Receive updates through email.</p>
            </div>

            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) =>
                setEmailNotifications(e.target.checked)
              }
            />
          </div>

          <div className="settings-option">
            <div>
              <h3>Book Notifications</h3>
              <p>Receive updates about book activities.</p>
            </div>

            <input
              type="checkbox"
              checked={bookNotifications}
              onChange={(e) =>
                setBookNotifications(e.target.checked)
              }
            />
          </div>
        </div>

        <div className="settings-card settings-security">
          <h2>Account Security</h2>
          <p className="settings-description">
            Sign out from your account.
          </p>

          <button className="settings-logout" onClick={logout}>
            Logout
          </button>
        </div>

        <button className="settings-save" onClick={saveSettings}>
          Save Changes
        </button>
      </div>
    </DashboardLayout>
  );
}

export default Settings;