import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Signup.css";

const Signup = () => {
  const [step, setStep] = useState(1);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    phoneNumber: "",
    firstName: "",
    lastName: "",
    email: "",
    isCaregiver: false,
    password: "",
    confirmPassword: "",
    agreeToTerms: false,
    client_master_id: 1, // Default client ID, you can make this dynamic
    clientKey: ""
  });

  const navigate = useNavigate();

  // Handle field change
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    // Clear errors when user types
    if (error) setError("");
  };

  // Handle OTP change
  const handleOtpChange = (e) => {
    setOtp(e.target.value);
  };

  // Send OTP to backend
  const handleGetOTP = async () => {
    if (!formData.phoneNumber) {
      alert("Please enter your phone number");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch('http://localhost:5050/api/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: formData.email || `${formData.phoneNumber}@temp.com` 
        }),
      });

      const data = await response.json();

      if (data.success) {
        setIsOtpSent(true);
        alert(`OTP sent successfully! OTP: ${data.otp}`); // Remove in production
      } else {
        setError(data.error || 'Failed to send OTP');
      }
    } catch (err) {
      setError('Failed to send OTP. Please try again.');
      console.error('OTP sending error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async () => {
    if (!otp) {
      alert("Please enter the OTP");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch('http://localhost:5050/api/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email: formData.email || `${formData.phoneNumber}@temp.com`,
          otp: otp 
        }),
      });

      const data = await response.json();

      if (data.success) {
        setIsOtpVerified(true);
        alert("OTP verified successfully!");
        setStep(2); // Move to next step after OTP verification
      } else {
        setError(data.error || 'Invalid OTP');
      }
    } catch (err) {
      setError('Failed to verify OTP. Please try again.');
      console.error('OTP verification error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = (e) => {
    e.preventDefault();
    setError("");

    if (step === 1) {
      if (!formData.phoneNumber) {
        setError("Please enter your phone number");
        return;
      }
      if (!isOtpVerified) {
        setError("Please verify your OTP first");
        return;
      }
    }
    
    if (step === 2) {
      if (!formData.firstName || !formData.lastName) {
        setError("Please fill all required fields");
        return;
      }
      if (!formData.clientKey) {
        setError("Please enter your client key");
        return;
      }
    }
    
    setStep(step + 1);
  };

  const handleBack = () => {
    setError("");
    if (step === 1) navigate("/");
    else setStep(step - 1);
  };

  // Submit signup form to backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Frontend validation
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (!formData.agreeToTerms) {
      setError("Please agree to the Privacy Policy and Terms of Use");
      return;
    }
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);

    try {
      const signupData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email || `${formData.phoneNumber}@connectedin.com`,
        password: formData.password,
        mobileNo: formData.phoneNumber,
        designation: formData.isCaregiver ? 'Caregiver' : 'User',
        county: '',
        schoolName: '',
        client_master_id: formData.client_master_id,
        clientKey: formData.clientKey?.trim() || ''
      };

      console.log('Sending signup data:', signupData);

      const response = await fetch('http://localhost:5050/api/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(signupData),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('Non-JSON response:', textResponse);
        throw new Error('Server returned non-JSON response');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed');
      }

      if (data.success) {
        setSuccess("Account created successfully! Please login.");
        setTimeout(() => {
          navigate("/");
        }, 2000);
      } else {
        setError(data.error || 'Signup failed');
      }
    } catch (err) {
      console.error('Signup error:', err);
      setError(err.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 1 - Phone Verification
  const Step1 = () => (
    <div className="form-step">
      <h2>CONNECTEDIN</h2>
      <h3>Sign Up</h3>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="form-group">
        <label>Phone Number*</label>
        <div className="phone-wrapper">
          <select className="country-code" defaultValue="+91">
            <option value="+91">+91</option>
            <option value="+1">+1</option>
            <option value="+44">+44</option>
          </select>

          <div className="phone-field">
            <input
              type="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              placeholder="Enter phone number"
              required
              disabled={isOtpSent && !isOtpVerified}
            />
            <button
              type="button"
              className="get-otp-inline"
              onClick={handleGetOTP}
              disabled={isOtpSent && !isOtpVerified || !formData.phoneNumber || loading}
            >
              {loading ? "Sending..." : (isOtpSent && !isOtpVerified ? "Sent" : "Get OTP")}
            </button>
          </div>
        </div>
      </div>

      {isOtpSent && !isOtpVerified && (
        <div className="form-group">
          <label>Enter OTP*</label>
          <div className="otp-verification">
            <input
              type="text"
              value={otp}
              onChange={handleOtpChange}
              placeholder="Enter OTP"
              maxLength="6"
            />
            <button
              type="button"
              className="verify-otp-btn"
              onClick={handleVerifyOTP}
              disabled={!otp || loading}
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </div>
        </div>
      )}

      <button 
        onClick={handleContinue} 
        className="continue-btn"
        disabled={loading || (isOtpSent && !isOtpVerified)}
      >
        {loading ? "Processing..." : "Continue"}
      </button>

      <p className="login-link">
        Already have an account? <Link to="/">Back to Login</Link>
      </p>
    </div>
  );

  // Step 2 - Personal Information
  const Step2 = () => (
    <div className="form-step">
      <h2>CONNECTEDIN</h2>
      <h3>Personal Information</h3>

      {error && <div className="error-message">{error}</div>}

      <div className="form-row">
        <div className="form-group">
          <label>First Name*</label>
          <input
            type="text"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            placeholder="Enter your first name"
            required
          />
        </div>
        <div className="formgroup">
          <label>Last Name*</label>
          <input
            type="text"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            placeholder="Enter your last name"
            required
          />
        </div>
      </div>

      <div className="form-group">
        <label>Email (Optional)</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="Enter your email"
        />
      </div>

      <div className="form-group">
        <label>Client Key*</label>
        <input
          type="text"
          name="clientKey"
          value={formData.clientKey}
          onChange={handleChange}
          placeholder="Enter your client key"
          required
        />
      </div>

      <div className="checkbox-group">
        <label>
          <input
            type="checkbox"
            name="isCaregiver"
            checked={formData.isCaregiver}
            onChange={handleChange}
          />
          Please check if you are a Caregiver
        </label>
      </div>

      <div className="button-group">
        <button type="button" onClick={handleBack} className="back-btn">
          Back
        </button>
        <button 
          type="button" 
          onClick={handleContinue} 
          className="continue-btn"
          disabled={!formData.firstName || !formData.lastName}
        >
          Continue
        </button>
      </div>
    </div>
  );

  // Step 3 - Create Password
  const Step3 = () => (
    <div className="form-step">
      <h2>CONNECTEDIN</h2>
      <h3>Create Password</h3>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <div className="form-group">
        <label>Password*</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter your password (min 6 characters)"
          required
        />
      </div>

      <div className="form-group">
        <label>Confirm Password*</label>
        <input
          type="password"
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="Confirm password"
          required
        />
      </div>

      <div className="checkbox-group">
        <label>
          <input
            type="checkbox"
            name="agreeToTerms"
            checked={formData.agreeToTerms}
            onChange={handleChange}
          />
          I agree to the Privacy Policy and Terms of Use*
        </label>
      </div>

      <div className="button-group">
        <button type="button" onClick={handleBack} className="back-btn">
          Back
        </button>
        <button 
          type="button" 
          onClick={handleSubmit} 
          className="submit-btn"
          disabled={loading}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="signup-container">
      <form className="signup-form">
        {step === 1 && <Step1 />}
        {step === 2 && <Step2 />}
        {step === 3 && <Step3 />}
      </form>
    </div>
  );
};

export default Signup;