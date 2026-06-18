import React, { useState } from "react";
import { loginForJobs, signupForJobs } from "@/lib/communicationApi";
import "../video-recorder.css";

const AuthModal = ({ isOpen, onClose, onAuthSuccess, showToast }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    dob: "",
    gender: "",
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // ───VALIDATION LOGIC ────
  const validateForm = () => {
    const nameRegex = /^[A-Za-z]+$/;
    if (!nameRegex.test(formData.firstName)) {
      showToast("First Name must contain only alphabets (A-Z).");
      return false;
    }
    if (!nameRegex.test(formData.lastName)) {
      showToast("Last Name must contain only alphabets (A-Z).");
      return false;
    }
    const selectedDate = new Date(formData.dob);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate > today) {
      showToast("Date of birth cannot be in the future.");
      return false;
    }
    if (formData.password.length < 6) {
      showToast("Password must be at least 6 characters long.");
      return false;
    }
    return true;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLogin) {
      const isValid = validateForm();
      if (!isValid) return;
    }
    setIsLoading(true);

    const endpoint = isLogin ? loginForJobs : signupForJobs;
    const startTime = Date.now();
    const minimumDelay = 1500;

    try {
      const res = await endpoint(formData);

      const userData = res.user;
      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, minimumDelay - elapsedTime);
      await new Promise((resolve) => setTimeout(resolve, remainingTime));

      // Success Logic
      localStorage.setItem("user", JSON.stringify(userData));
      onAuthSuccess(userData);

      if (isLogin) {
        showToast(`Welcome back, ${userData.firstName}! You logged-in successfully.`);
      } else {
        showToast("Account created! You signed-up successfully.");
      }

      onClose();

    } catch (err) {
      let errorMsg = "Authentication failed";

      if (err.response) {
        errorMsg = err.response.data.message || "Authentication failed";
      }
      else if (err.request) {
        errorMsg = "Server is not available. Please check your internet connection.";
      }
      else {
        errorMsg = err.message;
      }

      showToast(errorMsg);

    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-overlay fade-in">
      <div className="auth-container slide-up">
        <button
          className="close-btn"
          onClick={onClose}
          style={{ top: "15px", right: "15px" }}
        >
          ✖
        </button>

        <h2 className="glow" style={{ marginBottom: "25px" }}>
          {isLogin ? "Login" : "Sign Up"}
        </h2>

        <form
          onSubmit={handleSubmit}
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: "15px",
          }}
        >
          {!isLogin && (
            <>
              <input
                type="text"
                name="firstName"
                placeholder="First Name"
                onChange={handleChange}
                required
                className="btn-fetch"
                style={{ padding: "12px", textTransform: "none" }}
              />
              <input
                type="text"
                name="lastName"
                placeholder="Last Name"
                onChange={handleChange}
                required
                className="btn-fetch"
                style={{ padding: "12px", textTransform: "none" }}
              />
              <input
                type="text"
                name="dob"
                placeholder="Date of Birth"
                onFocus={(e) => (e.target.type = "date")}
                onBlur={(e) => {
                  if (!e.target.value) e.target.type = "text";
                }}
                onChange={handleChange}
                required
                className="btn-fetch"
                style={{ padding: "12px", textTransform: "none" }}
              />
              <select
                name="gender"
                onChange={handleChange}
                required
                className="btn-fetch"
                style={{
                  padding: "12px",
                  background: "#1f1f1f",
                  color: "#e0e0e0",
                }}
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </>
          )}

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            onChange={handleChange}
            required
            className="btn-fetch"
            style={{ padding: "12px", textTransform: "none" }}
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            onChange={handleChange}
            required
            className="btn-fetch"
            style={{ padding: "12px", textTransform: "none" }}
          />

          <button
            type="submit"
            className="btn btn-start"
            style={{
              marginTop: "10px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span>
                Processing...
              </>
            ) : isLogin ? (
              "Login"
            ) : (
              "Register"
            )}
          </button>
        </form>

        <p style={{ marginTop: "20px", fontSize: "0.95rem" }}>
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <span
            style={{
              color: "var(--color-accent-primary)",
              cursor: "pointer",
              fontWeight: "bold",
              textDecoration: "underline",
            }}
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? "Sign Up" : "Login"}
          </span>
        </p>
      </div>
    </div>
  );
};

export default AuthModal;
