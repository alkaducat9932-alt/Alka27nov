import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Login from './Login';
import * as AuthContext from '../contexts/AuthContext';

// Mock modules
jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn()
}));

jest.mock('../utils/smsUtils', () => ({
  generateWelcomeSMS: jest.fn(() => 'Welcome Message'),
  showSMSNotification: jest.fn()
}));

// Mock fetch globally
global.fetch = jest.fn();

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate
}));

// Helper function to render with router
const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

// Default auth context mock
const defaultAuthMock = {
  loginWithCredentials: jest.fn(),
  setActiveDatasetKey: jest.fn(),
  user: null,
  isAuthenticated: false,
  isLoading: false,
  authError: null
};

describe('Login Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AuthContext.useAuth.mockReturnValue(defaultAuthMock);
    global.fetch.mockClear();
    mockNavigate.mockClear();
  });

  describe('Component Rendering', () => {
    test('should render login form on initial load', () => {
      renderWithRouter(<Login />);
      expect(screen.getByText(/Login/i)).toBeInTheDocument();
    });

    test('should render email input field', () => {
      renderWithRouter(<Login />);
      const emailInput = screen.getByPlaceholderText(/email/i);
      expect(emailInput).toBeInTheDocument();
    });

    test('should render password input field', () => {
      renderWithRouter(<Login />);
      const passwordInput = screen.getByPlaceholderText(/password/i);
      expect(passwordInput).toBeInTheDocument();
    });

    test('should render client key input field', () => {
      renderWithRouter(<Login />);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      expect(clientKeyInput).toBeInTheDocument();
    });

    test('should render login button', () => {
      renderWithRouter(<Login />);
      expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
    });

    test('should render forgot ID link', () => {
      renderWithRouter(<Login />);
      expect(screen.getByText(/forgot.*id/i)).toBeInTheDocument();
    });

    test('should render forgot password link', () => {
      renderWithRouter(<Login />);
      expect(screen.getByText(/forgot.*password/i)).toBeInTheDocument();
    });

    test('should render signup link', () => {
      renderWithRouter(<Login />);
      expect(screen.getByText(/sign up/i)).toBeInTheDocument();
    });
  });

  describe('Backend Connection', () => {
    test('should test backend connection on mount', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected', message: 'OK' })
      });

      renderWithRouter(<Login />);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'http://localhost:5050/api/health'
        );
      });
    });

    test('should show error if backend is disconnected', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Connection failed'));

      renderWithRouter(<Login />);

      await waitFor(() => {
        expect(screen.getByText(/backend server is not running/i)).toBeInTheDocument();
      });
    });
  });

  describe('Login Form Validation', () => {
    test('should show error if email is empty', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      });
      
      renderWithRouter(<Login />);
      
      const loginButton = screen.getByRole('button', { name: /login/i });
      await userEvent.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      });
    });

    test('should show error if password is empty', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      });
      
      renderWithRouter(<Login />);
      
      const emailInput = screen.getByPlaceholderText(/email/i);
      await userEvent.type(emailInput, 'test@example.com');
      
      const loginButton = screen.getByRole('button', { name: /login/i });
      await userEvent.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      });
    });

    test('should show error if client key is empty', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      });
      
      renderWithRouter(<Login />);
      
      const emailInput = screen.getByPlaceholderText(/email/i);
      const passwordInput = screen.getByPlaceholderText(/password/i);
      
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');
      
      const loginButton = screen.getByRole('button', { name: /login/i });
      await userEvent.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText(/client key is required/i)).toBeInTheDocument();
      });
    });

    test('should enable login button when all fields are filled', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      });
      
      renderWithRouter(<Login />);
      
      const emailInput = screen.getByPlaceholderText(/email/i);
      const passwordInput = screen.getByPlaceholderText(/password/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');
      await userEvent.type(clientKeyInput, 'users1key');

      const loginButton = screen.getByRole('button', { name: /login/i });
      expect(loginButton).not.toBeDisabled();
    });
  });

  describe('Forgot ID/Password Flow', () => {
    test('should open forgot options when "Forgot ID" is clicked', async () => {
      renderWithRouter(<Login />);
      
      const forgotIdLink = screen.getByText(/forgot.*id/i);
      await userEvent.click(forgotIdLink);

      expect(screen.getByText(/enter your email/i)).toBeInTheDocument();
    });

    test('should show error when submitting empty email for recovery', async () => {
      renderWithRouter(<Login />);
      
      const forgotIdLink = screen.getByText(/forgot.*id/i);
      await userEvent.click(forgotIdLink);

      const submitButton = screen.getByRole('button', { name: /submit|send/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/please enter your email/i)).toBeInTheDocument();
      });
    });

    test('should handle email recovery for forgot ID', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      }).mockResolvedValueOnce({
        json: async () => ({ exists: true })
      });

      renderWithRouter(<Login />);
      
      const forgotIdLink = screen.getByText(/forgot.*id/i);
      await userEvent.click(forgotIdLink);

      const emailInput = screen.getByDisplayValue('');
      await userEvent.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', { name: /submit|send/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/user id has been sent/i)).toBeInTheDocument();
      });
    });

    test('should show error when email not found', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      }).mockResolvedValueOnce({
        json: async () => ({ exists: false })
      });

      renderWithRouter(<Login />);
      
      const forgotIdLink = screen.getByText(/forgot.*id/i);
      await userEvent.click(forgotIdLink);

      const emailInput = screen.getByDisplayValue('');
      await userEvent.type(emailInput, 'nonexistent@example.com');

      const submitButton = screen.getByRole('button', { name: /submit|send/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/email not found/i)).toBeInTheDocument();
      });
    });

    test('should close forgot options when cancel is clicked', async () => {
      renderWithRouter(<Login />);
      
      const forgotIdLink = screen.getByText(/forgot.*id/i);
      await userEvent.click(forgotIdLink);

      expect(screen.getByText(/enter your email/i)).toBeInTheDocument();

      const cancelButton = screen.getByRole('button', { name: /cancel|close/i });
      await userEvent.click(cancelButton);

      await waitFor(() => {
        expect(screen.queryByText(/enter your email/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('OTP Functionality', () => {
    test('should render OTP section with correct elements', async () => {
      renderWithRouter(<Login />);
      
      expect(screen.getByText(/phone.*otp|otp.*login/i)).toBeInTheDocument();
    });

    test('should show error when entering invalid OTP length', async () => {
      renderWithRouter(<Login />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      // Try to enter less than 4 digits
      const otpInputs = screen.getAllByDisplayValue('');
      if (otpInputs.length > 0) {
        await userEvent.type(otpInputs[0], '12');
        const verifyButton = screen.getByRole('button', { name: /verify/i });
        await userEvent.click(verifyButton);

        await waitFor(() => {
          expect(screen.getByText(/enter.*otp/i)).toBeInTheDocument();
        });
      }
    });

    test('should validate phone number length', async () => {
      renderWithRouter(<Login />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '123');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        expect(screen.getByText(/valid phone number/i)).toBeInTheDocument();
      });
    });
  });

  describe('Login Success', () => {
    test('should call loginWithCredentials with correct parameters', async () => {
      const mockLoginFn = jest.fn().mockResolvedValueOnce({
        success: true,
        user: { Email: 'test@example.com', FirstName: 'Test' },
        token: 'token123'
      });

      AuthContext.useAuth.mockReturnValue({
        ...defaultAuthMock,
        loginWithCredentials: mockLoginFn
      });

      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      });

      renderWithRouter(<Login />);
      
      const emailInput = screen.getByPlaceholderText(/email/i);
      const passwordInput = screen.getByPlaceholderText(/password/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');
      await userEvent.type(clientKeyInput, 'users1key');

      const loginButton = screen.getByRole('button', { name: /login/i });
      await userEvent.click(loginButton);

      await waitFor(() => {
        expect(mockLoginFn).toHaveBeenCalledWith(
          'test@example.com',
          'password123',
          'users1key'
        );
      });
    });

    test('should normalize client key to lowercase', async () => {
      const mockLoginFn = jest.fn().mockResolvedValueOnce({
        success: true,
        user: { Email: 'test@example.com' },
        token: 'token123'
      });

      AuthContext.useAuth.mockReturnValue({
        ...defaultAuthMock,
        loginWithCredentials: mockLoginFn
      });

      global.fetch.mockResolvedValueOnce({
        json: async () => ({ status: 'connected' })
      });

      renderWithRouter(<Login />);
      
      const emailInput = screen.getByPlaceholderText(/email/i);
      const passwordInput = screen.getByPlaceholderText(/password/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');
      await userEvent.type(clientKeyInput, 'USERS1KEY');

      const loginButton = screen.getByRole('button', { name: /login/i });
      await userEvent.click(loginButton);

      await waitFor(() => {
        expect(mockLoginFn).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(String),
          'users1key'
        );
      });
    });
  });

  describe('Signup Page Navigation', () => {
    test('should have signup link', () => {
      renderWithRouter(<Login />);
      const signupLink = screen.getByText(/sign up/i);
      expect(signupLink).toBeInTheDocument();
    });

    test('should be able to click signup link', async () => {
      renderWithRouter(<Login />);
      const signupLink = screen.getByText(/sign up/i);
      await userEvent.click(signupLink);
      // Navigation would be handled by router
    });
  });

  describe('Auto-redirect when authenticated', () => {
    test('should redirect to dashboard if user is already authenticated', () => {
      AuthContext.useAuth.mockReturnValue({
        ...defaultAuthMock,
        user: { Email: 'test@example.com', FirstName: 'Test' },
        isAuthenticated: true
      });

      renderWithRouter(<Login />);

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    });
  });

  describe('Loading State', () => {
    test('should disable login button while loading', async () => {
      const mockLoginFn = jest.fn();

      AuthContext.useAuth.mockReturnValue({
        ...defaultAuthMock,
        loginWithCredentials: mockLoginFn,
        isLoading: true
      });

      renderWithRouter(<Login />);
      
      const loginButton = screen.getByRole('button', { name: /login|processing/i });
      expect(loginButton).toBeDisabled();
    });
  });

  describe('Error Handling', () => {
    test('should display auth context error message', () => {
      AuthContext.useAuth.mockReturnValue({
        ...defaultAuthMock,
        authError: 'Invalid credentials'
      });

      renderWithRouter(<Login />);
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });

    test('should clear error when user starts typing', async () => {
      AuthContext.useAuth.mockReturnValue({
        ...defaultAuthMock,
        authError: 'Previous error'
      });

      renderWithRouter(<Login />);
      const emailInput = screen.getByPlaceholderText(/email/i);
      
      await userEvent.type(emailInput, 'test');

      // Error should be cleared after typing
      await waitFor(() => {
        expect(screen.queryByText(/previous error/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Password visibility toggle', () => {
    test('should toggle password visibility', async () => {
      renderWithRouter(<Login />);
      
      const passwordInput = screen.getByPlaceholderText(/password/i);
      expect(passwordInput).toHaveAttribute('type', 'password');

      const toggleButton = screen.getByRole('button', { name: /show|hide|eye/i });
      await userEvent.click(toggleButton);

      // After toggle, password should be visible (or vice versa)
      expect(passwordInput).toHaveAttribute('type', 'text');
    });
  });

  describe('Input Field Types', () => {
    test('email input should have correct type', () => {
      renderWithRouter(<Login />);
      const emailInput = screen.getByPlaceholderText(/email/i);
      expect(emailInput).toHaveAttribute('type', 'email');
    });

    test('password input should have password type initially', () => {
      renderWithRouter(<Login />);
      const passwordInput = screen.getByPlaceholderText(/password/i);
      expect(passwordInput).toHaveAttribute('type', 'password');
    });

    test('client key input should have text type', () => {
      renderWithRouter(<Login />);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      expect(clientKeyInput).toHaveAttribute('type', 'text');
    });
  });
});