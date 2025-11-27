import { LogLevel } from '@azure/msal-browser';

// Whether to persist login across browser restarts (localStorage) or not (sessionStorage)
export const persistLogin = (process.env.REACT_APP_PERSIST_LOGIN || 'false').toLowerCase() === 'true';

// Azure AD configuration
// created BY paradise

export const msalConfig = {
  auth: {
    clientid: process.env.REACT_APP_AZURE_CLIENT_id || "e326aad7-e7bb-4e4c-a0eb-8b9335ebe911",
    // Use 'common' to allow both personal (MSA) and work/school (AAD) accounts
    authority: process.env.REACT_APP_AZURE_AUTHORITY || "https://login.microsoftonline.com/common",
    redirectUri: process.env.REACT_APP_REDIRECT_URI || window.location.origin,
    postLogoutRedirectUri: process.env.REACT_APP_POST_LOGOUT_REDIRECT_URI || window.location.origin,
  },
  cache: {
    // Configurable: localStorage (persist) vs sessionStorage (clears on new tab/session)
    cacheLocation: persistLogin ? "localStorage" : "sessionStorage",
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) {
          return;
        }
        switch (level) {
          case LogLevel.Error:
            console.error(message);
            return;
          case LogLevel.Info:
            console.info(message);
            return;
          case LogLevel.Verbose:
            console.debug(message);
            return;
          case LogLevel.Warning:
            console.warn(message);
            return;
        }
      }
    }
  }
};

// Add scopes here for id token to be used at Microsoft identity platform endpoints.
export const loginRequest = {
  scopes: ["User.Read", "profile", "email", "openid"]
};

// Add the endpoints here for Microsoft Graph API services you'd like to use.
export const graphConfig = {
  graphMeEndpoint: "https://graph.microsoft.com/v1.0/me",
};
