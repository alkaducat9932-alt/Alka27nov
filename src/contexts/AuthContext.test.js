import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useAuth, AuthProvider } from './AuthContext';

// Mock MSAL
jest.mock('@azure/msal-react', () => ({
  useMsal: jest.fn(() => ({
    instance: {
      getActiveAccount: jest.fn(() => null),
      setActiveAccount: jest.fn(),
      acquireTokenSilent: jest.fn()
    },
    accounts: []
  })),
  useIsAuthenticated: jest.fn(() => false)
}));

// Mock config
jest.mock('../config/authConfig', () => ({
  loginRequest: {},
  graphConfig: { graphMeEndpoint: 'https://graph.microsoft.com/v1.0/me' },
  persistLogin: true
}));

// Mock fetch globally
global.fetch = jest.fn();

// Wrapper component for rendering hooks
const wrapper = ({ children }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch.mockClear();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('useAuth Hook', () => {
    test('should provide auth context', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      expect(result.current).toBeDefined();
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('should throw error when used outside AuthProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      expect(() => {
        renderHook(() => useAuth());
      }).toThrow('useAuth must be used within an AuthProvider');

      consoleSpy.mockRestore();
    });
  });

  describe('Login Functionality', () => {
    test('should login with valid credentials', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'test@example.com', FirstName: 'Test' },
            token: 'token123'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        const response = await result.current.loginWithCredentials(
          'test@example.com',
          'password123',
          'users1key'
        );
        expect(response.success).toBe(true);
        expect(response.user.Email).toBe('test@example.com');
        expect(response.token).toBe('token123');
      });

      expect(result.current.user).toBeDefined();
      expect(result.current.isAuthenticated).toBe(true);
    });

    test('should store token in localStorage on successful login', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'test@example.com' },
            token: 'token123'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.loginWithCredentials(
          'test@example.com',
          'password123',
          'users1key'
        );
      });

      expect(localStorage.getItem('connectedin_token')).toBe('token123');
      expect(localStorage.getItem('activeDatasetKey')).toBe('users1key');
    });

    test('should set active dataset key on login', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'test@example.com' },
            token: 'token123'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.loginWithCredentials(
          'test@example.com',
          'password123',
          'users1key'
        );
      });

      expect(result.current.activeDatasetKey).toBe('users1key');
    });

    test('should fail login with invalid credentials', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: false,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: false,
            error: 'Invalid credentials'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials(
            'test@example.com',
            'wrongpassword',
            'users1key'
          );
        })
      ).rejects.toThrow();

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });

    test('should normalize email to lowercase', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'test@example.com' },
            token: 'token123'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.loginWithCredentials(
          'TEST@EXAMPLE.COM',
          'password123',
          'users1key'
        );
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:5050/api/login',
        expect.objectContaining({
          body: expect.stringContaining('test@example.com')
        })
      );
    });

    test('should normalize client key to lowercase', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'test@example.com' },
            token: 'token123'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.loginWithCredentials(
          'test@example.com',
          'password123',
          'USERS1KEY'
        );
      });

      expect(localStorage.getItem('activeDatasetKey')).toBe('users1key');
    });

    test('should throw error if email is missing', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials('', 'password123', 'users1key');
        })
      ).rejects.toThrow();
    });

    test('should throw error if password is missing', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials('test@example.com', '', 'users1key');
        })
      ).rejects.toThrow();
    });

    test('should throw error if client key is missing', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials('test@example.com', 'password123', '');
        })
      ).rejects.toThrow();
    });

    test('should handle network errors gracefully', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials(
            'test@example.com',
            'password123',
            'users1key'
          );
        })
      ).rejects.toThrow();

      expect(result.current.authError).toBeDefined();
    });
  });

  describe('Signup Functionality', () => {
    test('should signup with valid user data', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'newuser@example.com', FirstName: 'New' },
            token: 'token456'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        const response = await result.current.signupWithCredentials({
          firstName: 'New',
          lastName: 'User',
          email: 'newuser@example.com',
          password: 'password123',
          mobileNo: '1234567890'
        });
        expect(response.success).toBe(true);
      });

      expect(result.current.user).toBeDefined();
      expect(localStorage.getItem('connectedin_token')).toBe('token456');
    });

    test('should store user data in localStorage on successful signup', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'newuser@example.com', FirstName: 'New' },
            token: 'token456'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.signupWithCredentials({
          firstName: 'New',
          lastName: 'User',
          email: 'newuser@example.com',
          password: 'password123',
          mobileNo: '1234567890'
        });
      });

      const storedUser = JSON.parse(localStorage.getItem('user'));
      expect(storedUser.Email).toBe('newuser@example.com');
    });

    test('should fail signup with duplicate email', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: false,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: false,
            error: 'Email already exists'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.signupWithCredentials({
            firstName: 'Duplicate',
            lastName: 'User',
            email: 'existing@example.com',
            password: 'password123',
            mobileNo: '1234567890'
          });
        })
      ).rejects.toThrow();

      expect(result.current.user).toBeNull();
    });
  });

  describe('Check Email Exists', () => {
    test('should check if email exists', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ exists: true })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      let emailCheckResult;
      await act(async () => {
        emailCheckResult = await result.current.checkEmailExists('test@example.com');
      });

      expect(emailCheckResult.exists).toBe(true);
    });

    test('should return false for non-existent email', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ exists: false })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      let emailCheckResult;
      await act(async () => {
        emailCheckResult = await result.current.checkEmailExists('nonexistent@example.com');
      });

      expect(emailCheckResult.exists).toBe(false);
    });

    test('should handle network error gracefully', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useAuth(), { wrapper });

      let emailCheckResult;
      await act(async () => {
        emailCheckResult = await result.current.checkEmailExists('test@example.com');
      });

      expect(emailCheckResult.exists).toBe(false);
    });
  });

  describe('Active Dataset Key Management', () => {
    test('should initialize with default dataset key', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      expect(result.current.activeDatasetKey).toBeDefined();
    });

    test('should update active dataset key', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'connected' })
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        result.current.setActiveDatasetKey('users2key');
      });

      expect(result.current.activeDatasetKey).toBe('users2key');
    });

    test('should persist dataset key in localStorage', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'connected' })
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        result.current.setActiveDatasetKey('users3key');
      });

      expect(localStorage.getItem('activeDatasetKey')).toBe('users3key');
    });
  });

  describe('Loading and Error States', () => {
    test('should set loading state during login', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockImplementation(
          () => new Promise(resolve =>
            setTimeout(() => resolve({
              ok: true,
              headers: new Headers({ 'content-type': 'application/json' }),
              json: async () => ({
                success: true,
                user: { Email: 'test@example.com' },
                token: 'token123'
              })
            }), 100)
          )
        );

      const { result } = renderHook(() => useAuth(), { wrapper });

      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        await result.current.loginWithCredentials(
          'test@example.com',
          'password123',
          'users1key'
        );
      });

      expect(result.current.isLoading).toBe(false);
    });

    test('should clear error on successful login', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: true,
            user: { Email: 'test@example.com' },
            token: 'token123'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.loginWithCredentials(
          'test@example.com',
          'password123',
          'users1key'
        );
      });

      expect(result.current.authError).toBeNull();
    });

    test('should set error on failed login', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: false,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            success: false,
            error: 'Invalid credentials'
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      try {
        await act(async () => {
          await result.current.loginWithCredentials(
            'test@example.com',
            'wrongpassword',
            'users1key'
          );
        });
      } catch (e) {
        // Expected to throw
      }

      expect(result.current.authError).toBeDefined();
    });
  });

  describe('Backend Connection', () => {
    test('should check backend connection on mount', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'connected', message: 'OK' })
      });

      renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/health'),
          expect.any(Object)
        );
      });
    });

    test('should set error if backend is not running', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Connection refused'));

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.authError).toBeDefined();
      });
    });
  });

  describe('Client Master Data', () => {
    test('should fetch client master data', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            clients: [
              { id: 1, name: 'Client 1' },
              { id: 2, name: 'Client 2' }
            ]
          })
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      let clientData;
      await act(async () => {
        clientData = await result.current.getClientMaster();
      });

      expect(clientData.clients).toHaveLength(2);
    });

    test('should handle client master fetch error', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockRejectedValueOnce(new Error('Failed to fetch'));

      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.getClientMaster();
        })
      ).rejects.toThrow();
    });
  });

  describe('API Error Response Handling', () => {
    test('should handle non-JSON response', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          ok: false,
          headers: new Headers({ 'content-type': 'text/html' }),
          text: async () => '<html>Server Error</html>'
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials(
            'test@example.com',
            'password123',
            'users1key'
          );
        })
      ).rejects.toThrow();
    });

    test('should handle 404 error', async () => {
      global.fetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'connected' })
        })
        .mockResolvedValueOnce({
          status: 404,
          ok: false,
          headers: new Headers({ 'content-type': 'application/json' }),
          text: async () => 'Not Found'
        });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(
        act(async () => {
          await result.current.loginWithCredentials(
            'test@example.com',
            'password123',
            'users1key'
          );
        })
      ).rejects.toThrow();
    });
  });
});