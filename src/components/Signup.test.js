import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Signup from './Signup';

// Mock navigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate
}));

// Mock fetch globally
global.fetch = jest.fn();

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('Signup Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch.mockClear();
    mockNavigate.mockClear();
  });

  describe('Step 1 - Phone Verification', () => {
    test('should render phone number input on step 1', () => {
      renderWithRouter(<Signup />);
      expect(screen.getByPlaceholderText(/phone number/i)).toBeInTheDocument();
    });

    test('should render country code selector', () => {
      renderWithRouter(<Signup />);
      const countrySelect = screen.getByDisplayValue('+91');
      expect(countrySelect).toBeInTheDocument();
    });

    test('should render "Get OTP" button', () => {
      renderWithRouter(<Signup />);
      expect(screen.getByRole('button', { name: /get otp/i })).toBeInTheDocument();
    });

    test('should show error when getting OTP without phone number', async () => {
      renderWithRouter(<Signup />);
      
      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        expect(screen.getByText(/enter.*phone number/i)).toBeInTheDocument();
      });
    });

    test('should enable OTP field after clicking Get OTP', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ success: true })
      });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });
    });

    test('should show error if OTP sending fails', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ success: false, error: 'Failed to send OTP' })
      });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        expect(screen.getByText(/failed to send otp/i)).toBeInTheDocument();
      });
    });
  });

  describe('OTP Verification', () => {
    test('should render OTP input field after Get OTP is clicked', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ success: true })
      });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        expect(screen.getByPlaceholderText(/enter otp/i)).toBeInTheDocument();
      });
    });

    test('should show error when verifying empty OTP', async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ success: true })
      });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const verifyButton = screen.getByRole('button', { name: /verify otp/i });
        fireEvent.click(verifyButton);
      });

      expect(screen.getByText(/enter.*otp/i)).toBeInTheDocument();
    });

    test('should verify OTP successfully and move to step 2', async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '123456');

      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/personal information/i)).toBeInTheDocument();
      });
    });

    test('should show error on OTP verification failure', async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: false, error: 'Invalid OTP' })
        });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '000000');

      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid otp/i)).toBeInTheDocument();
      });
    });
  });

  describe('Step 2 - Personal Information', () => {
    beforeEach(async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '123456');

      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/personal information/i)).toBeInTheDocument();
      });
    });

    test('should render first name input on step 2', async () => {
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/first name/i)).toBeInTheDocument();
      });
    });

    test('should render last name input on step 2', async () => {
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/last name/i)).toBeInTheDocument();
      });
    });

    test('should render email input on step 2', async () => {
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
      });
    });

    test('should render client key input on step 2', async () => {
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/client key/i)).toBeInTheDocument();
      });
    });

    test('should render caregiver checkbox on step 2', async () => {
      await waitFor(() => {
        expect(screen.getByText(/caregiver/i)).toBeInTheDocument();
      });
    });

    test('should show error if first name is empty on continue', async () => {
      const continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      expect(screen.getByText(/fill all required fields/i)).toBeInTheDocument();
    });

    test('should show error if last name is empty on continue', async () => {
      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      await userEvent.type(firstNameInput, 'John');

      const continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      expect(screen.getByText(/fill all required fields/i)).toBeInTheDocument();
    });

    test('should show error if client key is empty on continue', async () => {
      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      
      await userEvent.type(firstNameInput, 'John');
      await userEvent.type(lastNameInput, 'Doe');

      const continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      expect(screen.getByText(/client key/i)).toBeInTheDocument();
    });

    test('should move to step 3 when all required fields are filled', async () => {
      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(firstNameInput, 'John');
      await userEvent.type(lastNameInput, 'Doe');
      await userEvent.type(clientKeyInput, 'users1key');

      const continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      await waitFor(() => {
        expect(screen.getByText(/create password/i)).toBeInTheDocument();
      });
    });

    test('should allow email to be optional', async () => {
      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(firstNameInput, 'Jane');
      await userEvent.type(lastNameInput, 'Smith');
      await userEvent.type(clientKeyInput, 'users1key');
      // Email left empty

      const continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      await waitFor(() => {
        expect(screen.getByText(/create password/i)).toBeInTheDocument();
      });
    });

    test('should render Back button on step 2', () => {
      expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
    });
  });

  describe('Step 3 - Create Password', () => {
    beforeEach(async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '123456');

      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/personal information/i)).toBeInTheDocument();
      });

      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(firstNameInput, 'John');
      await userEvent.type(lastNameInput, 'Doe');
      await userEvent.type(clientKeyInput, 'users1key');

      let continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      await waitFor(() => {
        expect(screen.getByText(/create password/i)).toBeInTheDocument();
      });
    });

    test('should render password input on step 3', async () => {
      const passwordInputs = screen.getAllByPlaceholderText(/password/i);
      expect(passwordInputs.length).toBeGreaterThan(0);
    });

    test('should render confirm password input on step 3', async () => {
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      expect(confirmPasswordInput).toBeInTheDocument();
    });

    test('should render terms and conditions checkbox', async () => {
      expect(screen.getByText(/privacy policy|terms of use/i)).toBeInTheDocument();
    });

    test('should show error if passwords do not match', async () => {
      const passwordInputs = screen.getAllByPlaceholderText(/^password$/i);
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      
      await userEvent.type(passwordInputs[0], 'password123');
      await userEvent.type(confirmPasswordInput, 'password456');

      const submitButton = screen.getByRole('button', { name: /submit|sign up/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
      });
    });

    test('should show error if terms are not agreed', async () => {
      const passwordInputs = screen.getAllByPlaceholderText(/^password$/i);
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      
      await userEvent.type(passwordInputs[0], 'password123');
      await userEvent.type(confirmPasswordInput, 'password123');

      const submitButton = screen.getByRole('button', { name: /submit|sign up/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/agree.*privacy|terms/i)).toBeInTheDocument();
      });
    });

    test('should show error if password is too short', async () => {
      const passwordInputs = screen.getAllByPlaceholderText(/^password$/i);
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      
      await userEvent.type(passwordInputs[0], '123');
      await userEvent.type(confirmPasswordInput, '123');
      await userEvent.click(termsCheckbox);

      const submitButton = screen.getByRole('button', { name: /submit|sign up/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
      });
    });
  });

  describe('Signup Form Submission', () => {
    test('should submit signup form with valid data', async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true })
        });

      renderWithRouter(<Signup />);
      
      // Step 1
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');
      let getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      // Step 1 - Verify OTP
      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '123456');
      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      // Step 2
      await waitFor(() => {
        expect(screen.getByText(/personal information/i)).toBeInTheDocument();
      });

      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(firstNameInput, 'John');
      await userEvent.type(lastNameInput, 'Doe');
      await userEvent.type(clientKeyInput, 'users1key');

      let continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      // Step 3
      await waitFor(() => {
        expect(screen.getByText(/create password/i)).toBeInTheDocument();
      });

      const passwordInputs = screen.getAllByPlaceholderText(/^password$/i);
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      
      await userEvent.type(passwordInputs[0], 'password123');
      await userEvent.type(confirmPasswordInput, 'password123');
      await userEvent.click(termsCheckbox);

      const submitButton = screen.getByRole('button', { name: /submit|sign up/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'http://localhost:5050/api/signup',
          expect.any(Object)
        );
      });
    });

    test('should show error if signup fails', async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          ok: false,
          json: async () => ({ error: 'Email already exists' })
        });

      renderWithRouter(<Signup />);
      
      // Complete steps to reach signup submission
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');
      let getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '123456');
      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/personal information/i)).toBeInTheDocument();
      });

      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(firstNameInput, 'John');
      await userEvent.type(lastNameInput, 'Doe');
      await userEvent.type(clientKeyInput, 'users1key');

      let continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      await waitFor(() => {
        expect(screen.getByText(/create password/i)).toBeInTheDocument();
      });

      const passwordInputs = screen.getAllByPlaceholderText(/^password$/i);
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      
      await userEvent.type(passwordInputs[0], 'password123');
      await userEvent.type(confirmPasswordInput, 'password123');
      await userEvent.click(termsCheckbox);

      const submitButton = screen.getByRole('button', { name: /submit|sign up/i });
      await userEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/email already exists/i)).toBeInTheDocument();
      });
    });

    test('should redirect to login on successful signup', async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true })
        });

      jest.useFakeTimers();

      renderWithRouter(<Signup />);
      
      // Complete all steps...
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');
      let getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      const otpInput = screen.getByPlaceholderText(/enter otp/i);
      await userEvent.type(otpInput, '123456');
      const verifyButton = screen.getByRole('button', { name: /verify otp/i });
      await userEvent.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/personal information/i)).toBeInTheDocument();
      });

      const firstNameInput = screen.getByPlaceholderText(/first name/i);
      const lastNameInput = screen.getByPlaceholderText(/last name/i);
      const clientKeyInput = screen.getByPlaceholderText(/client key/i);
      
      await userEvent.type(firstNameInput, 'John');
      await userEvent.type(lastNameInput, 'Doe');
      await userEvent.type(clientKeyInput, 'users1key');

      let continueButton = screen.getByRole('button', { name: /continue/i });
      await userEvent.click(continueButton);

      await waitFor(() => {
        expect(screen.getByText(/create password/i)).toBeInTheDocument();
      });

      const passwordInputs = screen.getAllByPlaceholderText(/^password$/i);
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm password/i);
      const termsCheckbox = screen.getByRole('checkbox');
      
      await userEvent.type(passwordInputs[0], 'password123');
      await userEvent.type(confirmPasswordInput, 'password123');
      await userEvent.click(termsCheckbox);

      const submitButton = screen.getByRole('button', { name: /submit|sign up/i });
      await userEvent.click(submitButton);

      jest.advanceTimersByTime(2500);
      
      expect(mockNavigate).toHaveBeenCalledWith('/');
      
      jest.useRealTimers();
    });
  });

  describe('Back Navigation', () => {
    test('should go back to login from step 1 when back button is clicked', async () => {
      renderWithRouter(<Signup />);
      // Note: Back button on step 1 navigates to home
      const loginLink = screen.getByText(/back to login/i);
      expect(loginLink).toBeInTheDocument();
    });
  });

  describe('Form Data Persistence', () => {
    test('should retain form data when navigating between steps', async () => {
      global.fetch
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        })
        .mockResolvedValueOnce({
          json: async () => ({ success: true })
        });

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      await waitFor(() => {
        const otpInput = screen.getByPlaceholderText(/enter otp/i);
        expect(otpInput).toBeInTheDocument();
      });

      // Phone number should still be there
      expect(phoneInput.value).toBe('1234567890');
    });
  });

  describe('Loading States', () => {
    test('should disable buttons while processing OTP', async () => {
      global.fetch
        .mockImplementation(() => new Promise(resolve => 
          setTimeout(() => resolve({
            json: async () => ({ success: true })
          }), 100)
        ));

      renderWithRouter(<Signup />);
      
      const phoneInput = screen.getByPlaceholderText(/phone number/i);
      await userEvent.type(phoneInput, '1234567890');

      const getOtpButton = screen.getByRole('button', { name: /get otp/i });
      await userEvent.click(getOtpButton);

      // Button should be disabled while loading
      expect(getOtpButton).toHaveAttribute('disabled');
    });
  });
});