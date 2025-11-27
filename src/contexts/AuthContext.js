import React, { createContext, useContext, useState, useEffect } from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import { loginRequest, graphConfig, persistLogin } from '../config/authConfig';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  
  const isAuthenticated = !!user;
  
  const [activeDatasetKey, setActiveDatasetKey] = useState(() => {
    try {
      const storage = persistLogin ? localStorage : sessionStorage;
      const savedKey = storage.getItem('activeDatasetKey');
      return savedKey || 'users1key';
    } catch (err) {
      console.warn('Failed to read active dataset key from storage:', err);
      return 'users1key';
    }
  });

  const { instance, accounts } = useMsal();
  const isMsalAuthenticated = useIsAuthenticated();

  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5050/api';

  useEffect(() => {
    checkBackendConnection();
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("🔄 AuthContext: Checking existing authentication...");
        console.log("🌐 Backend URL:", API_BASE);
        
        const activeAccount = instance.getActiveAccount();
        if (activeAccount || accounts.length > 0) {
          if (!activeAccount && accounts.length > 0) {
            instance.setActiveAccount(accounts[0]);
          }
          const msUser = await getMsUserProfile();
          if (msUser) {
            console.log("✅ AuthContext: Microsoft user found:", msUser.Email);
            setUser(msUser);
          }
        } else {
          const storage = persistLogin ? localStorage : sessionStorage;
          const savedUser = storage.getItem('user');
          if (savedUser) {
            try {
              console.log("✅ AuthContext: Found saved user in storage");
              const parsedUser = JSON.parse(savedUser);
              setUser(parsedUser);
            } catch (parseError) {
              console.error('❌ AuthContext: Failed to parse saved user:', parseError);
              storage.removeItem('user');
            }
          }
          const savedDatasetKey = storage.getItem('activeDatasetKey');
          if (savedDatasetKey) {
            setActiveDatasetKey(savedDatasetKey);
          }
        }
      } catch (error) {
        console.error('❌ AuthContext: Auth check failed:', error);
        setAuthError('Authentication check failed');
      } finally {
        setIsLoading(false);
        console.log("🔄 AuthContext: Auth check complete, isLoading set to false");
      }
    };

    checkAuth();
  }, [accounts, instance, API_BASE]);

  const checkBackendConnection = async () => {
    try {
      console.log("🔌 Checking backend connection to:", `${API_BASE}/health`);
      const response = await fetch(`${API_BASE}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log("✅ Backend is connected and running:", data.message);
      } else {
        console.warn("⚠️ Backend responded with non-200 status:", response.status);
      }
    } catch (error) {
      console.error("❌ Backend connection failed:", error);
      setAuthError('Backend server is not running. Please start your backend server on port 5050.');
    }
  };

  const getMsUserProfile = async () => {
    try {
      const account = instance.getActiveAccount() || accounts[0];
      const response = await instance.acquireTokenSilent({
        ...loginRequest,
        account
      });

      const graphResponse = await fetch(graphConfig.graphMeEndpoint, {
        headers: {
          Authorization: `Bearer ${response.accessToken}`
        }
      });

      if (graphResponse.ok) {
        const profile = await graphResponse.json();
        return {
          id: profile.id,
          FirstName: profile.givenName || profile.displayName?.split(' ')[0] || '',
          LastName: profile.surname || profile.displayName?.split(' ').slice(1).join(' ') || '',
          Email: profile.mail || profile.userPrincipalName,
          Initials: (profile.givenName?.[0] || '') + (profile.surname?.[0] || ''),
          Designation: 'Microsoft User',
          SchoolName: '',
          MobileNo: profile.mobilePhone || '',
          County: '',
          OfficeNo: profile.businessPhones?.[0] || '',
          authMethod: 'microsoft',
          accessToken: response.accessToken
        };
      }
    } catch (error) {
      console.error('❌ AuthContext: Failed to get MS user profile:', error);
    }
    return null;
  };

  // ==================== FIXED LOGIN FUNCTION ====================
  const loginWithCredentials = async (email, password, clientKey) => {
    try {
      console.log('🔐 AuthContext: Attempting login with POST method');
      console.log('🔐 Login details:', { 
        email, 
        clientKey,
        endpoint: `${API_BASE}/login`
      });
      
      setAuthError(null);
      setIsLoading(true);

      if (!email || !password || !clientKey) {
        const error = 'Email, password, and client key are required';
        setAuthError(error);
        setIsLoading(false);
        throw new Error(error);
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedKey = clientKey.toLowerCase();

      console.log('📡 AuthContext: Making POST request to login endpoint...');
      
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password: password,
          clientKey: normalizedKey
        })
      });

      console.log('📡 AuthContext: Login response status:', response.status);
      console.log('📡 AuthContext: Response ok:', response.ok);

      // Handle non-JSON responses
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('❌ AuthContext: Non-JSON response:', textResponse);
        
        if (response.status === 404) {
          throw new Error(`Login endpoint not found. Please check if backend is running on port 5050.`);
        } else {
          throw new Error(`Server error: ${response.status} - ${textResponse}`);
        }
      }

      const result = await response.json();
      console.log('📡 AuthContext: Login response data:', result);

      if (!response.ok) {
        const errorMessage = result.error || `Login failed: ${response.status}`;
        console.error('❌ AuthContext: Login failed:', errorMessage);
        setAuthError(errorMessage);
        setIsLoading(false);
        throw new Error(errorMessage);
      }

      if (result.success && result.user) {
        console.log('✅ AuthContext: Login successful for:', result.user.Email);
        console.log('🔐 AuthContext: Token received:', result.token ? 'Yes' : 'No');
        
        const storage = persistLogin ? localStorage : sessionStorage;
        storage.setItem('activeDatasetKey', normalizedKey);
        storage.setItem('user', JSON.stringify(result.user));
        if (result.token) {
          storage.setItem('connectedin_token', result.token);
        }
        
        setUser(result.user);
        setActiveDatasetKey(normalizedKey);
        setAuthError(null);
        setIsLoading(false);
        
        console.log('✅ AuthContext: User state updated successfully');
        
        return { 
          success: true, 
          user: result.user,
          token: result.token,
          message: 'Login successful'
        };
      } else {
        const error = result.error || 'Invalid response format from server';
        console.error('❌ AuthContext: Invalid response:', result);
        setAuthError(error);
        setIsLoading(false);
        throw new Error(error);
      }
    } catch (error) {
      console.error('❌ AuthContext: Login failed:', error);
      
      if (error.message.includes('Failed to fetch') || error.message.includes('Network')) {
        const networkError = `Cannot connect to server at ${API_BASE}. Please check if backend is running on port 5050.`;
        setAuthError(networkError);
        setIsLoading(false);
        throw new Error(networkError);
      }
      
      setAuthError(error.message);
      setIsLoading(false);
      throw error;
    }
  };

  // ==================== FIXED SIGNUP FUNCTION ====================
  const signupWithCredentials = async (userData) => {
    try {
      console.log('📝 AuthContext: Starting signup process:', userData);
      setAuthError(null);
      setIsLoading(true);

      // Use the exact field names expected by your backend
      const signupData = {
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        password: userData.password,
        mobileNo: userData.mobileNo,
        clientKey: userData.clientKey || 'users1key'
      };

      console.log('📝 AuthContext: Sending signup data:', signupData);

      const response = await fetch(`${API_BASE}/signup`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(signupData)
      });

      console.log('📡 AuthContext: Signup response status:', response.status);

      // Handle non-JSON responses
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('❌ AuthContext: Non-JSON response:', textResponse);
        throw new Error(`Server returned non-JSON response: ${textResponse}`);
      }

      const result = await response.json();
      console.log('📡 AuthContext: Signup response data:', result);

      if (!response.ok) {
        const errorMessage = result.error || `Signup failed: ${response.status}`;
        console.error('❌ AuthContext: Signup failed:', errorMessage);
        setAuthError(errorMessage);
        setIsLoading(false);
        throw new Error(errorMessage);
      }

      if (result.success) {
        console.log('✅ AuthContext: Signup successful for:', result.user?.Email);
        console.log('🔐 AuthContext: Token received:', result.token ? 'Yes' : 'No');
        
        const storage = persistLogin ? localStorage : sessionStorage;
        storage.setItem('activeDatasetKey', 'users1key');
        storage.setItem('user', JSON.stringify(result.user));
        if (result.token) {
          storage.setItem('connectedin_token', result.token);
        }
        
        setUser(result.user);
        setActiveDatasetKey('users1key');
        setIsLoading(false);
        
        return { 
          success: true, 
          user: result.user,
          token: result.token,
          message: 'Signup successful! You can now login with your credentials.'
        };
      } else {
        console.error('❌ AuthContext: Invalid signup response:', result);
        setAuthError(result.error || 'Invalid response from server');
        setIsLoading(false);
        throw new Error(result.error || 'Invalid response from server');
      }
    } catch (error) {
      console.error('❌ AuthContext: Signup failed:', error);
      setAuthError(error.message);
      setIsLoading(false);
      throw error;
    }
  };

  // ==================== FIXED CLIENT MASTER FUNCTION ====================
  const getClientMaster = async () => {
    try {
      console.log('🏢 AuthContext: Fetching client master data...');
      const response = await fetch(`${API_BASE}/client-master`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch clients: ${response.status}`);
      }

      const result = await response.json();
      console.log('🏢 AuthContext: Client master data received:', result.clients?.length, 'clients');
      return result;
    } catch (error) {
      console.error('❌ AuthContext: Failed to fetch client master:', error);
      throw error;
    }
  };

  // ==================== FIXED CHECK EMAIL FUNCTION ====================
  const checkEmailExists = async (email) => {
    try {
      console.log('📧 AuthContext: Checking email:', email);
      const response = await fetch(`${API_BASE}/check-email/${email}`);
      
      if (response.ok) {
        const result = await response.json();
        console.log('📧 AuthContext: Email check result:', result);
        return result;
      }
      return { exists: false };
    } catch (error) {
      console.log('❌ AuthContext: Server email check failed:', error);
      return { exists: false };
    }
  };

  // ==================== FIXED LOAD DATASET FUNCTION ====================
  const loadDataset = async (clientKey) => {
    try {
      console.log('🗃️ AuthContext: Loading dataset for:', clientKey);
      const response = await fetch(`${API_BASE}/users/${clientKey}`);
      
      console.log('🗃️ AuthContext: Dataset response status:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('🗃️ AuthContext: Dataset loaded successfully');
        console.log('🗃️ AuthContext: Total users in dataset:', result.users?.length);
        
        return result;
      } else {
        const errorText = await response.text();
        console.error('❌ AuthContext: Failed to load dataset:', errorText);
        throw new Error('Failed to load dataset from server');
      }
    } catch (error) {
      console.error('❌ AuthContext: Failed to load dataset from server:', error);
      throw error;
    }
  };

  // ==================== MICROSOFT AUTH FUNCTIONS ====================
  const loginWithMicrosoft = async (forceAccountPicker = true) => {
    try {
      setIsLoading(true);
      setAuthError(null);
      console.log('🔐 AuthContext: Starting Microsoft login...');
      
      const response = await instance.loginPopup({
        ...loginRequest,
        prompt: forceAccountPicker ? 'select_account' : undefined
      });
      
      if (response.account) {
        instance.setActiveAccount(response.account);
        const msUser = await getMsUserProfile();
        if (msUser) {
          console.log('🔐 AuthContext: Microsoft user profile obtained:', msUser.Email);
          
          const authResponse = await fetch(`${API_BASE}/check-email/${msUser.Email}`);
          const authResult = await authResponse.json();
          
          if (authResult.exists && authResult.DIALFlag === 1) {
            console.log('✅ AuthContext: Microsoft user authorized');
            setUser(msUser);
            localStorage.setItem('user', JSON.stringify(msUser));
            setAuthError(null);
            setIsLoading(false);
            return msUser;
          } else {
            console.log('❌ AuthContext: Microsoft user not authorized');
            const error = 'Your Microsoft account is not authorized for this application.';
            setAuthError(error);
            await instance.logoutPopup({
              account: instance.getActiveAccount(),
              postLogoutRedirectUri: window.location.origin,
            });
            setIsLoading(false);
            return null;
          }
        }
      }
    } catch (error) {
      console.error('❌ AuthContext: Microsoft login failed:', error);
      setAuthError('Microsoft login failed');
      setIsLoading(false);
      throw error;
    }
  };

  const loginWithMicrosoftRedirect = async (forceAccountPicker = true) => {
    console.log('🔐 AuthContext: Starting Microsoft redirect login...');
    setAuthError(null);
    await instance.loginRedirect({
      ...loginRequest,
      prompt: forceAccountPicker ? 'select_account' : undefined
    });
  };

  const switchMicrosoftAccount = async () => {
    try {
      setIsLoading(true);
      setAuthError(null);
      console.log('🔄 AuthContext: Switching Microsoft account...');
      
      const active = instance.getActiveAccount();
      if (active) {
        await instance.logoutPopup({
          account: active,
          postLogoutRedirectUri: window.location.origin,
        });
      }
      return await loginWithMicrosoft(true);
    } catch(error) {
      console.error('❌ AuthContext: Switch account failed:', error);
      setAuthError('Account switch failed');
      setIsLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('🚪 AuthContext: Logging out...');
      setIsLoading(true);
      setAuthError(null);
      
      if (instance.getActiveAccount()) {
        await instance.logoutPopup({
          postLogoutRedirectUri: window.location.origin,
        });
      }
    } catch (error) {
      console.error('❌ AuthContext: Logout failed:', error);
      setAuthError('Logout failed');
    } finally {
      setUser(null);
      setIsLoading(false);
      
      const storage = persistLogin ? localStorage : sessionStorage;
      storage.removeItem('user');
      storage.removeItem('activeDatasetKey');
      
      console.log('✅ AuthContext: Logout completed');
    }
  };

  const clearError = () => {
    setAuthError(null);
  };

  const contextValue = {
    user,
    isLoading,
    isAuthenticated,
    authError,
    activeDatasetKey,
    setActiveDatasetKey,
    signupWithCredentials,
    getClientMaster,
    loginWithCredentials,
    checkEmailExists,
    loadDataset,
    loginWithMicrosoft,
    loginWithMicrosoftRedirect,
    switchMicrosoftAccount,
    logout,
    clearError
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
