
import React, { useState } from "react";
import {
  User,
  Mail,
  Shield,
  GraduationCap,
  IdCard,
  Camera,
  Trash2
} from "lucide-react";
import { DashboardLayout } from "./Dashboards";
import "./MyProfile.css";

function MyProfile() {
  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  const [profilePicture, setProfilePicture] = useState(
    user.profilePicture || ""
  );

  const [message, setMessage] = useState("");

  const name = user.name || user.fullName || user.username || "Student";
  const email = user.email || "Email not available";
  const role = user.role || "Student";
  const studentId = user.studentId || user._id || user.id || "Not available";
  const course = user.course || user.department || "Not available";

  const handlePictureChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage("Image size 2 MB se kam honi chahiye.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = reader.result;

      try {
        const updatedUser = {
          ...user,
          profilePicture: image
        };

        localStorage.setItem("user", JSON.stringify(updatedUser));
        setProfilePicture(image);
        setMessage("Profile picture saved successfully!");
      } catch {
        setMessage("Photo save nahi ho payi. Dusri photo try karein.");
      }
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const removePicture = () => {
    try {
      const updatedUser = { ...user };
      delete updatedUser.profilePicture;

      localStorage.setItem("user", JSON.stringify(updatedUser));
      setProfilePicture("");
      setMessage("Profile picture removed successfully!");
    } catch {
      setMessage("Photo remove nahi ho payi.");
    }
  };

  return (
    <DashboardLayout>
      <div className="my-profile-page">
        <div className="profile-heading">
          <h1>My Profile</h1>
          <p>Apne account ki details aur profile picture manage karein.</p>
        </div>

        <div className="profile-card">
          <div className="profile-banner">

            <div className="profile-picture-wrapper">
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt="Student Profile"
                  className="profile-avatar profile-image"
                />
              ) : (
                <div className="profile-avatar">
                  {String(name).charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <h2>{name}</h2>
            <p>{email}</p>
            <span className="profile-role">{role}</span>

            <div className="profile-picture-actions">
              <label className="upload-picture-btn">
                <Camera size={17} />
                Change Picture
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePictureChange}
                  hidden
                />
              </label>

              {profilePicture && (
                <button
                  className="remove-picture-btn"
                  onClick={removePicture}
                >
                  <Trash2 size={16} />
                  Remove
                </button>
              )}
            </div>

            <small className="picture-help">
              JPG, PNG or other image formats. Maximum size: 2 MB.
            </small>

            {message && (
              <p className="picture-message">{message}</p>
            )}
          </div>

          <div className="profile-details">
            <h3>Personal Information</h3>

            <div className="profile-detail-row">
              <div className="profile-detail-icon">
                <User size={20} />
              </div>
              <div>
                <span>Full Name</span>
                <strong>{name}</strong>
              </div>
            </div>

            <div className="profile-detail-row">
              <div className="profile-detail-icon">
                <Mail size={20} />
              </div>
              <div>
                <span>Email Address</span>
                <strong>{email}</strong>
              </div>
            </div>

            <div className="profile-detail-row">
              <div className="profile-detail-icon">
                <Shield size={20} />
              </div>
              <div>
                <span>Account Role</span>
                <strong>{role}</strong>
              </div>
            </div>

            <div className="profile-detail-row">
              <div className="profile-detail-icon">
                <IdCard size={20} />
              </div>
              <div>
                <span>Student ID</span>
                <strong>{studentId}</strong>
              </div>
            </div>

            <div className="profile-detail-row">
              <div className="profile-detail-icon">
                <GraduationCap size={20} />
              </div>
              <div>
                <span>Course / Department</span>
                <strong>{course}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default MyProfile;
