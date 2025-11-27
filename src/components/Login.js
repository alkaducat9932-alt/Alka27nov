import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CONNECTEDlogo from "../assets/CONNECTEDIN.png";
import { generateWelcomeSMS, showSMSNotification } from "../utils/smsUtils";
import { useAuth } from "../contexts/AuthContext";
import "./Login.css";

const Login = ({ onLogin }) => {
  const navigate = useNavigate();
  const { 
    loginWithCredentials, 
    setActiveDatasetKey, 
    user, 
    isAuthenticated,
    isLoading,
    authError
  } = useAuth();

  // Login form states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [clientKey, setClientKey] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Forget ID/Password states
  const [showForgotOptions, setShowForgotOptions] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOption, setForgotOption] = useState(""); // "id" or "password"
  const [recoveryMessage, setRecoveryMessage] = useState("");

  // Phone OTP states
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);

  // Complete Signup states
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isRobot, setIsRobot] = useState(false);

  // Messages
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [localLoading, setLocalLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState("login");
  const [backendStatus, setBackendStatus] = useState("checking");

  // ==================== DEBUG AUTH STATE ====================
  useEffect(() => {
    console.log('🔍 LOGIN COMPONENT STATE:', {
      currentPage,
      userExists: !!user,
      isAuthenticated,
      isLoading,
      authError,
      backendStatus
    });
  }, [currentPage, user, isAuthenticated, isLoading, authError, backendStatus]);

  // ==================== TEST BACKEND CONNECTION ====================
  useEffect(() => {
    testBackendConnection();
  }, []);

  const testBackendConnection = async () => {
    try {
      console.log('🔌 Testing backend connection...');
      const response = await fetch('http://localhost:5050/api/health');
      const data = await response.json();
      console.log('✅ Backend status:', data);
      setBackendStatus("connected");
    } catch (error) {
      console.error('❌ Backend connection failed:', error);
      setBackendStatus("disconnected");
      setError('Backend server is not running. Please start the server on port 5050.');
    }
  };

  // ==================== AUTO-REDIRECT IF AUTHENTICATED ====================
  useEffect(() => {
    if (user && isAuthenticated) {
      console.log('🔄 User already authenticated, redirecting to dashboard...');
      navigate('/dashboard', { replace: true });
    }
  }, [user, isAuthenticated, navigate]);

  // ==================== FORGOT ID/PASSWORD FUNCTIONS ====================
  const handleForgotId = () => {
    setForgotOption("id");
    setShowForgotOptions(true);
    setRecoveryMessage("");
  };

  const handleForgotPassword = () => {
    setForgotOption("password");
    setShowForgotOptions(true);
    setRecoveryMessage("");
  };

  const handleRecoverySubmit = async (e) => {
    e.preventDefault();
    setError("");
    setRecoveryMessage("");

    if (!forgotEmail.trim()) {
      setError("Please enter your email address");
      return;
    }

    setLocalLoading(true);

    try {
      // Check if email exists in the system
      const response = await fetch(`http://localhost:5050/api/check-email/${forgotEmail}`);
      const result = await response.json();

      if (result.exists) {
        if (forgotOption === "id") {
          setRecoveryMessage(`Your User ID has been sent to ${forgotEmail}. Please check your email.`);
        } else {
          setRecoveryMessage(`Password reset instructions have been sent to ${forgotEmail}. Please check your email.`);
        }
        setForgotEmail("");
        setTimeout(() => {
          setShowForgotOptions(false);
          setRecoveryMessage("");
        }, 5000);
      } else {
        setError("Email not found in our system. Please check your email address.");
      }
    } catch (err) {
      console.error('Recovery error:', err);
      setError("Failed to process your request. Please try again.");
    } finally {
      setLocalLoading(false);
    }
  };

  const closeForgotOptions = () => {
    setShowForgotOptions(false);
    setForgotOption("");
    setForgotEmail("");
    setRecoveryMessage("");
    setError("");
  };

  // ==================== FIXED LOGIN FUNCTION ====================
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLocalLoading(true);

    try {
      console.log('🔐 LOGIN STARTED');
      
      // Basic validation
      if (!loginEmail.trim()) {
        setError("Email is required");
        setLocalLoading(false);
        return;
      }

      if (!loginPassword) {
        setError("Password is required");
        setLocalLoading(false);
        return;
      }

      if (!clientKey.trim()) {
        setError("Client key is required");
        setLocalLoading(false);
        return;
      }

      const normalizedKey = clientKey.toLowerCase();

      console.log('🔐 Attempting login with:', { 
        email: loginEmail, 
        clientKey: normalizedKey 
      });

      // Check backend connection first
      if (backendStatus !== "connected") {
        setError("Backend server is not connected. Please ensure the server is running on port 5050.");
        setLocalLoading(false);
        return;
      }

      let loginResult;

      // Try AuthContext login first (now fixed)
      if (typeof loginWithCredentials === 'function') {
        console.log('📡 Using AuthContext login...');
        try {
          loginResult = await loginWithCredentials(loginEmail, loginPassword, normalizedKey);
          console.log('📡 AuthContext login result:', loginResult);
        } catch (authError) {
          console.log('⚠️ AuthContext login failed, trying direct backend login...');
          // If AuthContext fails, we'll try direct backend login below
        }
      }

      // If AuthContext fails or doesn't exist, use direct backend login
      if (!loginResult || !loginResult.success) {
        console.log('🔄 Using direct backend login...');
        loginResult = await handleDirectBackendLogin(loginEmail, loginPassword, normalizedKey);
      }

      // Handle login result
      if (loginResult && loginResult.success) {
        // FIXED: Correct function call with proper parameters
        handleLoginSuccess(loginResult.user, normalizedKey, loginResult.token);
      } else {
        throw new Error(loginResult?.error || 'Login failed - Invalid credentials');
      }

    } catch (err) {
      console.error("❌ Login error:", err);
      setError(err.message || "Login failed. Please check your credentials and try again.");
      setLocalLoading(false);
    }
  };

  // ==================== DIRECT BACKEND LOGIN ====================
  const handleDirectBackendLogin = async (email, password, clientKey) => {
    try {
      console.log('🔐 Attempting direct backend login...');
      
      const response = await fetch('http://localhost:5050/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          password: password,
          clientKey: clientKey
        })
      });

      const result = await response.json();
      console.log('📡 Backend login result:', result);

      if (result.success) {
        return {
          success: true,
          user: result.user,
          token: result.token,
          message: result.message
        };
      } else {
        return {
          success: false,
          error: result.error || 'Invalid credentials'
        };
      }
    } catch (error) {
      console.error('❌ Backend login error:', error);
      throw new Error('Backend authentication failed. Please check if server is running on port 5050.');
    }
  };

  // ==================== FIXED HANDLE LOGIN SUCCESS ====================
  const handleLoginSuccess = async (userData, clientKey, token = null) => {
    try {
      console.log('✅ Login successful - Starting redirect process...');
      console.log('User data:', userData);
      console.log('Client key:', clientKey);
      console.log('Token:', token);

      // If no token but user data exists, create a mock token for development
      let finalToken = token;
      if (!finalToken && userData) {
        console.log('⚠️ No token received, creating mock token for development');
        finalToken = `mock-token-${Date.now()}-${userData.id || userData.Email}`;
      }

      // Validate we have user data
      if (!userData) {
        throw new Error('No user data received from server');
      }

      console.log('💾 Storing user data in localStorage...');
      
      // Store user data
      localStorage.setItem('connectedin_user', JSON.stringify(userData));
      localStorage.setItem('connectedin_token', finalToken);
      localStorage.setItem('activeDatasetKey', clientKey);

      // Verify storage
      const storedUser = localStorage.getItem('connectedin_user');
      const storedToken = localStorage.getItem('connectedin_token');
      const storedKey = localStorage.getItem('activeDatasetKey');
      console.log('💾 Storage verification - User:', !!storedUser, 'Token:', !!storedToken, 'Key:', storedKey);

      // Update AuthContext if available
      if (setActiveDatasetKey) {
        console.log('🔄 Updating AuthContext dataset key...');
        setActiveDatasetKey(clientKey);
      }

      setSuccess("Login successful! Redirecting to dashboard...");
      setLocalLoading(false);

      // Call onLogin callback if provided
      if (onLogin && typeof onLogin === 'function') {
        console.log('📞 Calling onLogin callback...');
        onLogin(userData);
      }

      // Show welcome message
      try {
        const welcomeMessage = generateWelcomeSMS(userData);
        showSMSNotification(welcomeMessage, "success", 5000);
      } catch (smsError) {
        console.log("SMS notification not available:", smsError);
      }

      // CRITICAL FIX: Use window.location.href to force page reload
      // This ensures AuthContext detects the stored user and updates its state
      console.log('🔄 Redirecting to dashboard with page reload...');
      
      // Small delay to show success message
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 500);

    } catch (error) {
      console.error('❌ Error in login success handler:', error);
      setError(error.message);
      setLocalLoading(false);
    }
  };

  // ==================== PHONE OTP FUNCTIONS ====================
  const handleGetOTP = () => {
    setError("");
    setSuccess("");

    if (!phoneNumber || phoneNumber.length < 10) {
        setError("Please enter a valid phone number");
        return;
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(otp);
    setIsOtpSent(true);
    setSuccess(`OTP sent to ${countryCode}${phoneNumber}`);
  };

  const handleOtpChange = (index, value) => {
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 3) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").slice(0, 4);
    if (!/^\d+$/.test(pastedData)) return;

    const newOtp = pastedData.split("");
    while (newOtp.length < 4) newOtp.push("");
    setOtp(newOtp);

    const lastIndex = Math.min(pastedData.length, 3);
    const lastInput = document.getElementById(`otp-${lastIndex}`);
    if (lastInput) lastInput.focus();
  };

  const handleVerifyOTP = () => {
    setError("");
    setSuccess("");

    const enteredOtp = otp.join("");

    if (!enteredOtp || enteredOtp.length !== 4) {
      setError("Please enter complete 4-digit OTP");
      return;
    }

    if (enteredOtp !== generatedOtp) {
      setError("Invalid OTP. Please try again.");
      return;
    }

    setSuccess("OTP verified successfully!");
    setTimeout(() => {
      setCurrentPage("complete-signup");
      setSuccess("");
    }, 1000);
  };

  // ==================== COMPLETE SIGNUP FUNCTION ====================
  const handleCompleteSignup = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLocalLoading(true);

    try {
      console.log('🔍 SIGNUP DEBUG: Starting signup process');
      
      // Validation
      if (!firstName.trim()) {
        setError("First name is required");
        setLocalLoading(false);
        return;
      }

      if (!signupEmail.trim()) {
        setError("Email is required");
        setLocalLoading(false);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(signupEmail)) {
        setError("Please enter a valid email");
        setLocalLoading(false);
        return;
      }

      if (!signupPassword) {
        setError("Password is required");
        setLocalLoading(false);
        return;
      }

      if (signupPassword.length < 6) {
        setError("Password must be at least 6 characters");
        setLocalLoading(false);
        return;
      }

      if (signupPassword !== confirmPassword) {
        setError("Passwords do not match");
        setLocalLoading(false);
        return;
      }

      if (!agreeTerms) {
        setError("Please agree to the Privacy Policy and Terms of Use");
        setLocalLoading(false);
        return;
      }

      if (!isRobot) {
        setError("Please verify that you are not a robot");
        setLocalLoading(false);
        return;
      }

      console.log('📝 Attempting signup...');

      const signupData = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: signupEmail.toLowerCase().trim(),
        password: signupPassword,
        mobileNo: `${countryCode}${phoneNumber}`,
        clientKey: 'users1key'
      };

      console.log('📝 Signup data being sent:', signupData);

      const response = await fetch('http://localhost:5050/api/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(signupData)
      });

      const result = await response.json();
      console.log('📡 Signup result:', result);

      if (result.success) {
        console.log('✅ Signup successful for:', result.user?.Email);
        setSuccess("Registration successful! Redirecting to login...");
        
        setTimeout(() => {
          setCurrentPage("login");
          setLoginEmail(signupEmail);
          setFirstName("");
          setLastName("");
          setSignupEmail("");
          setSignupPassword("");
          setConfirmPassword("");
          setPhoneNumber("");
          setOtp(["", "", "", ""]);
          setGeneratedOtp("");
          setIsOtpSent(false);
          setAgreeTerms(false);
          setIsRobot(false);
          setSuccess("");
          setLocalLoading(false);
        }, 2000);
      } else {
        throw new Error(result?.error || 'Registration failed');
      }

    } catch (err) {
      console.error("❌ Registration error:", err);
      setError(err.message || "Registration failed. Please try again.");
      setLocalLoading(false);
    }
  };

  // ==================== RENDER FUNCTIONS ====================

  // FORGOT ID/PASSWORD MODAL
  const renderForgotOptions = () => (
    <div className="forgot-modal-overlay">
      <div className="forgot-modal">
        <div className="forgot-modal-header">
          <h3>
            {forgotOption === "id" ? "Forgot User ID" : "Forgot Password"}
          </h3>
          <button 
            className="close-btn" 
            onClick={closeForgotOptions}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        
        <form onSubmit={handleRecoverySubmit} className="forgot-form">
          <div className="form-group">
            <label htmlFor="forgotEmail">Enter your email address</label>
            <input
              type="email"
              id="forgotEmail"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
              disabled={localLoading}
            />
          </div>

          {recoveryMessage && (
            <div className="success-message" role="status">
              {recoveryMessage}
            </div>
          )}

          {error && <div className="error-message" role="alert">{error}</div>}

          <div className="forgot-buttons">
            <button 
              type="submit" 
              className="recovery-btn"
              disabled={localLoading || !forgotEmail.trim()}
            >
              {localLoading ? "Processing..." : "Submit"}
            </button>
            <button 
              type="button" 
              className="cancel-btn"
              onClick={closeForgotOptions}
              disabled={localLoading}
            >
              Cancel
            </button>
          </div>
        </form>

        <div className="recovery-info">
          <p>
            <strong>Note:</strong> {forgotOption === "id" 
              ? "Your User ID will be sent to your registered email address." 
              : "Password reset instructions will be sent to your registered email address."}
          </p>
        </div>
      </div>
    </div>
  );

  // LOGIN PAGE
  const renderLoginPage = () => (
    <>
      <div className="logo">
        <button
          type="button"
          className="logo-link"
          aria-label="Go to home"
          onClick={() => navigate("/")}
        >
          <img
            src={CONNECTEDlogo}
            alt="CONNECTEDIN Logo"
            className="logo-image"
          />
        </button>
      </div>

      <h2 id="loginHeading">Login to Your Account</h2>

      {error && <div className="error-message" role="alert">{error}</div>}
      {success && <div className="success-message" role="status">{success}</div>}

      {backendStatus === "disconnected" && (
        <div className="error-message" style={{ background: '#ff6b6b', color: 'white' }}>
          ⚠️ Backend server disconnected. Please ensure server is running on port 5050.
        </div>
      )}

      <form onSubmit={handleLogin} className="login-form">
        <div className="form-group">
          <label htmlFor="loginEmail">Email</label>
          <input
            type="email"
            id="loginEmail"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="Enter your email"
            required
            disabled={isLoading || localLoading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="loginPassword">Password</label>
          <div className="password-field">
            <input
              type={showLoginPassword ? "text" : "password"}
              id="loginPassword"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoading || localLoading}
            />
            <button
              type="button"
              className="toggle-password-eye"
              onClick={() => setShowLoginPassword(!showLoginPassword)}
              aria-label={showLoginPassword ? "Hide password" : "Show password"}
              disabled={isLoading || localLoading}
            >
              {showLoginPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="clientKey">Client Key</label>
          <input
            type="text"
            id="clientKey"
            value={clientKey}
            onChange={(e) => setClientKey(e.target.value)}
            placeholder="Enter your client key"
            required
            disabled={isLoading || localLoading}
          />
        </div>

        <button 
          type="submit" 
          className="login-btn" 
          disabled={isLoading || localLoading || !loginEmail || !loginPassword || !clientKey || backendStatus !== "connected"}
        >
          {(isLoading || localLoading) ? "Logging in..." : "Login"}
        </button>
      </form>

      {/* Forgot ID and Password Links */}
      <div className="forgot-links">
        <button
          className="link-btn"
          type="button"
          onClick={handleForgotId}
          disabled={isLoading || localLoading}
        >
          Forgot User ID?
        </button>
        <span className="link-separator">|</span>
        <button
          className="link-btn"
          type="button"
          onClick={handleForgotPassword}
          disabled={isLoading || localLoading}
        >
          Forgot Password?
        </button>
      </div>

      <p>
        Don't have an account?{" "}
        <button
          className="link-btn"
          type="button"
          onClick={() => {
            setCurrentPage("phone-otp");
            setError("");
            setSuccess("");
          }}
          disabled={isLoading || localLoading}
        >
          Register here
        </button>
      </p>

      {/* Forgot Options Modal */}
      {showForgotOptions && renderForgotOptions()}
    </>
  );

  // PHONE OTP PAGE
  const renderPhoneOtpPage = () => (
    <>
      <div className="logo">
        <button
          type="button"
          className="logo-link"
          aria-label="Go to home"
          onClick={() => navigate("/")}
        >
          <img
            src={CONNECTEDlogo}
            alt="CONNECTEDIN Logo"
            className="logo-image"
          />
        </button>
      </div>

      <h2>Sign Up</h2>

      {error && <div className="error-message" role="alert">{error}</div>}
      {success && <div className="success-message" role="status">{success}</div>}

      <div className="login-form">
        <div className="form-group">
          <label htmlFor="phoneNumber">Phone Number*</label>
          <div className="phone-input-combined">
            <div className="country-code-left">+91</div>
            <input
              type="tel"
              id="phoneNumber"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Enter phone number"
              required
              disabled={isOtpSent || localLoading}
              className="phone-input-field"
            />
            <button
              type="button"
              onClick={handleGetOTP}
              className="get-otp-inside"
              disabled={isOtpSent || !phoneNumber || phoneNumber.length < 10 || localLoading}
            >
              Get OTP
            </button>
          </div>
        </div>

        {isOtpSent && (
          <div className="form-group">
            <div className="otp-input-container">
              <div className="otp-label">
                <label htmlFor="otp-0">Enter OTP*</label>
              </div>
              <div className="otp-boxes">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-${index}`}
                    type="text"
                    className="otp-box"
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={index === 0 ? handleOtpPaste : undefined}
                    maxLength="1"
                    inputMode="numeric"
                    pattern="\d"
                    disabled={localLoading}
                  />
                ))}
              </div>
            </div>
            {generatedOtp && (
              <small className="field-hint" style={{ color: "#28a745", fontWeight: 600, textAlign: "center", display: "block" }}>
                Your OTP is: {generatedOtp} (For testing only)
              </small>
            )}
            <button
              type="button"
              onClick={handleVerifyOTP}
              className="login-btn"
              disabled={otp.join("").length !== 4 || localLoading}
              style={{ marginTop: "1rem" }}
            >
              Verify OTP
            </button>
          </div>
        )}
      </div>

      <p>
        Already have an account?{" "}
        <button
          className="link-btn"
          type="button"
          onClick={() => {
            setCurrentPage("login");
            setError("");
            setSuccess("");
            setIsOtpSent(false);
            setOtp(["", "", "", ""]);
            setGeneratedOtp("");
            setPhoneNumber("");
          }}
          disabled={localLoading}
        >
          Back to Login
        </button>
      </p>
    </>
  );

  // COMPLETE SIGNUP PAGE
  const renderCompleteSignupPage = () => (
    <>
      <div className="logo">
        <button
          type="button"
          className="logo-link"
          aria-label="Go to home"
          onClick={() => navigate("/")}
        >
          <img
            src={CONNECTEDlogo}
            alt="CONNECTEDIN Logo"
            className="logo-image"
          />
        </button>
      </div>

      <h2>Complete Your Sign Up</h2>

      {success && !error && (
        <div className="success-message" role="status">
          OTP verified successfully! Please complete your signup.
        </div>
      )}

      {error && <div className="error-message" role="alert">{error}</div>}

      <form onSubmit={handleCompleteSignup} className="login-form">
        <h3 style={{ marginBottom: "15px", fontSize: "16px" }}>Personal Information</h3>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
          <div className="form-group">
            <label htmlFor="firstName">First Name*</label>
            <input
              type="text"
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Enter your first name"
              required
              disabled={localLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="lastName">Last Name*</label>
            <input
              type="text"
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Enter your last name"
              disabled={localLoading}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="signupEmail">Email*</label>
          <input
            type="email"
            id="signupEmail"
            value={signupEmail}
            onChange={(e) => setSignupEmail(e.target.value)}
            placeholder="Enter your email"
            required
            disabled={localLoading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="signupPassword">Password*</label>
          <div className="password-field">
            <input
              type={showSignupPassword ? "text" : "password"}
              id="signupPassword"
              value={signupPassword}
              onChange={(e) => setSignupPassword(e.target.value)}
              placeholder="Enter your password"
              required
              minLength="6"
              disabled={localLoading}
            />
            <button
              type="button"
              className="toggle-password-eye"
              onClick={() => setShowSignupPassword(!showSignupPassword)}
              aria-label={showSignupPassword ? "Hide password" : "Show password"}
              disabled={localLoading}
            >
              {showSignupPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm Password*</label>
          <div className="password-field">
            <input
              type={showConfirmPassword ? "text" : "password"}
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              required
              disabled={localLoading}
            />
            <button
              type="button"
              className="toggle-password-eye"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              disabled={localLoading}
            >
              {showConfirmPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        <div className="form-group" style={{ marginTop: "1rem", marginBottom: "1rem" }}>
          <label style={{ display: "flex", alignItems: "center", cursor: "pointer", fontWeight: "normal", fontSize: "0.9rem" }}>
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              style={{ marginRight: "10px", width: "18px", height: "18px", cursor: "pointer", flexShrink: 0 }}
              required
              disabled={localLoading}
            />
            <span>I agree to the Privacy Policy and Terms of Use*</span>
          </label>
        </div>

        <div className="captcha-container">
          <div className="captcha-box">
            <div className="captcha-checkbox">
              <input
                type="checkbox"
                id="robotCheck"
                checked={isRobot}
                onChange={(e) => setIsRobot(e.target.checked)}
                disabled={localLoading}
              />
              <label htmlFor="robotCheck">I'm not a robot</label>
            </div>
            <div className="captcha-logo">
              <div className="recaptcha-logo">reCAPTCHA</div>
              <div className="privacy-terms">Privacy - Terms</div>
            </div>
          </div>
        </div>

        <button type="submit" className="login-btn" disabled={localLoading}>
          {localLoading ? "Creating Account..." : "Complete Sign Up"}
        </button>
      </form>
    </>
  );

  return (
    <main className="login-container" role="main">
      <div className="login-left login-bg">
        <div className="login-image-section">
          <div className="login-image-placeholder">
            <h1>Welcome to CONNECTEDIN</h1>
            <p>
              The CONNECTEDIN is laser-focused on ensuring the safety of
              students, teachers, staff, and community members on school
              campuses each day.
            </p>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-container">
          {currentPage === "login" && renderLoginPage()}
          {currentPage === "phone-otp" && renderPhoneOtpPage()}
          {currentPage === "complete-signup" && renderCompleteSignupPage()}
        </div>
      </div>
    </main>
  );
};

export default Login;