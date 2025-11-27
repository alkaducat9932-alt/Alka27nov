import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faKey, faCheckCircle, faTimesCircle } from '@fortawesome/free-solid-svg-icons';
import './OTPVerification.css';

const OTPVerification = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  useEffect(() => {
    // Get data from navigation state
    if (location.state) {
      setEmail(location.state.email || '');
      setOtp(location.state.otp || '');
    }
  }, [location.state]);

  const handleVerifyOTP = async () => {
    if (!otp.trim()) {
      setMessage('Please enter the OTP');
      setMessageType('error');
      return;
    }

    setIsVerifying(true);
    setMessage('');

    try {
      // Here you would typically call an API to verify the OTP
      // For now, we'll just simulate verification
      const response = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          otp: otp.trim()
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage('OTP verified successfully! Welcome to the platform.');
        setMessageType('success');
        // Redirect to dashboard after successful verification
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        setMessage(data.error || 'Invalid OTP. Please try again.');
        setMessageType('error');
      }
    } catch (error) {
      console.error('OTP verification error:', error);
      setMessage('Failed to verify OTP. Please try again.');
      setMessageType('error');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    setMessage('');
    setIsVerifying(true);

    try {
      const response = await fetch('/api/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage('OTP has been resent to your email.');
        setMessageType('success');
      } else {
        setMessage(data.error || 'Failed to resend OTP.');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Resend OTP error:', error);
      setMessage('Failed to resend OTP. Please try again.');
      setMessageType('error');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="otp-verification-container">
      <div className="otp-verification-card">
        <div className="otp-header">
          <FontAwesomeIcon icon={faEnvelope} className="otp-icon" />
          <h2>Verify Your Email</h2>
          <p>Please enter the verification code sent to your email</p>
        </div>

        <div className="otp-content">
          <div className="email-display">
            <FontAwesomeIcon icon={faEnvelope} />
            <span>{email}</span>
          </div>

          <div className="otp-input-group">
            <label htmlFor="otp">
              <FontAwesomeIcon icon={faKey} />
              Enter OTP
            </label>
            <input
              type="text"
              id="otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit code"
              maxLength="6"
              className="otp-input"
            />
          </div>

          {message && (
            <div className={`message ${messageType}`}>
              <FontAwesomeIcon
                icon={messageType === 'success' ? faCheckCircle : faTimesCircle}
              />
              <span>{message}</span>
            </div>
          )}

          <div className="otp-actions">
            <button
              className="btn primary-btn"
              onClick={handleVerifyOTP}
              disabled={isVerifying || otp.length !== 6}
            >
              {isVerifying ? 'Verifying...' : 'Verify OTP'}
            </button>

            <button
              className="btn secondary-btn"
              onClick={handleResendOTP}
              disabled={isVerifying}
            >
              Resend OTP
            </button>
          </div>

          <div className="otp-info">
            <p>Didn't receive the code? Check your spam folder or click "Resend OTP"</p>
            <p>The code will expire in 10 minutes</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OTPVerification;
