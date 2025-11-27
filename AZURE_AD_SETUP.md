# Azure AD Setup Guide

To enable Microsoft Teams authentication in your React application, follow these steps:

## 1. Create Azure AD App Registration

1. Go to the [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **New registration**
4. Fill in the details:
   - **Name**: Your app name (e.g., "GaDOE CONNECTEDIN")
   - **Supported account types**: Choose based on your needs
   - **Redirect URI**: 
     - Platform: Single-page application (SPA)
     - URI: `http://localhost:3000` (for development)
   - Click **Register**

## 2. Configure Authentication

1. In your app registration, go to **Authentication**
2. Add platform: **Single-page application**
3. Add redirect URIs:
   - `http://localhost:3000` (development)
   - `https://yourdomain.com` (production)
4. Add logout URLs:
   - `http://localhost:3000` (development)
   - `https://yourdomain.com` (production)
5. Under **Implicit grant and hybrid flows**, check:
   - ✅ Access tokens
   - ✅ id tokens
6. Click **Save**

## 3. API Permissions

1. Go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Choose **Delegated permissions**
5. Add these permissions:
   - `User.Read` (to read user profile)
   - `profile` (to read basic profile)
   - `email` (to read email)
   - `openid` (for Openid Connect)
6. Click **Add permissions**
7. Click **Grant admin consent** (if you have admin rights)

## 4. Environment Variables

Create a `.env` file in your project root with these variables:

```env
# Azure AD Configuration
REACT_APP_AZURE_CLIENT_id=your-client-id-here
REACT_APP_AZURE_AUTHORITY=https://login.microsoftonline.com/your-tenant-id
REACT_APP_REDIRECT_URI=http://localhost:3000
REACT_APP_POST_LOGOUT_REDIRECT_URI=http://localhost:3000
```

Replace:
- `your-client-id-here` with your Application (client) id from Azure AD
- `your-tenant-id` with your Directory (tenant) id from Azure AD

## 5. Update Configuration

The configuration is already set up in `src/config/authConfig.js`. The app will use environment variables if available, or fall back to placeholder values.

## 6. Testing

1. Start your development server: `npm start`
2. Navigate to the login page
3. You should see both login options:
   - Traditional email/password login
   - "Sign in with Microsoft" button
4. Test both authentication methods

## Production Deployment

For production:
1. Update the redirect URIs in Azure AD to your production domain
2. Update the environment variables with production URLs
3. Ensure your production domain is added to the allowed origins in Azure AD

## Troubleshooting

- **"AADSTS50011: The reply URL specified in the request does not match the reply URLs configured for the application"**
  - Check that your redirect URI in Azure AD matches exactly with your environment variable

- **"AADSTS65001: The user or administrator has not consented to use the application"**
  - Grant admin consent for the API permissions in Azure AD

- **"AADSTS70011: The provided value for the input parameter 'scope' is not valid"**
  - Check that the scopes in `authConfig.js` match the permissions granted in Azure AD
