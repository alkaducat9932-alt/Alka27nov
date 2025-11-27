
// SMS utility functions for welcome and logout messages

export const generateWelcomeSMS = (user) => {
  if (!user) return '';

  const { FirstName, LastName, Designation, County, SchoolName } = user;
  const fullName = `${FirstName} ${LastName}`;

  switch (Designation) {
  case 'Principal':
    return `${fullName}!<br />Principal<br />${SchoolName}`;
  
  case 'Superintendent':
    return `${fullName}!<br />Superintendent<br />${County}`;
  
  case 'State Superintendent':
    return `${fullName}!<br />State Superintendent<br />Georgia Department of Education`;
  
  default:
    return `${fullName}!<br />${Designation}<br />${SchoolName || County}`;
}

};

export const generateLogoutSMS = (user) => {
  if (!user) return '';

  const { FirstName, LastName, Designation, County, SchoolName } = user;
  const fullName = `${FirstName} ${LastName}`;

  switch (Designation) {
    case 'Principal':
      return `Goodbye, ${fullName}!\nPrincipal <br /> ${SchoolName}\nThank you for using CONNECTEDIN Portal`;
    
    case 'Superintendent':
      return `Goodbye, ${fullName}!\nSuperintendent <br /> ${County}\nThank you for using CONNECTEDIN Portal`;
    
    case 'State Superintendent':
      return `Goodbye, ${fullName}!\nState Superintendent <br /> Georgia Department of Education\nThank you for using CONNECTEDIN Portal`;
    
    default:
      return `Goodbye, ${fullName}!\n${Designation} <br /> ${SchoolName || County}\nThank you for using CONNECTEDIN Portal`;
  }
};

export const showSMSNotification = (message, type = 'success', duration = 2000) => {
  // Create SMS-style notification element
  const notification = document.createElement('div');
  notification.className = `sms-notification sms-${type}`;
  const titleByType = {
    success: 'Welcome to CONNECTEDIN',
    logout: 'Logout CONNECTEDIN',
    sms: 'SMS Sent',
    error: 'SMS Failed'
  };
  const headerTitle = titleByType[type] || 'Notification';

  notification.innerHTML = `
    <div class="sms-content">
      <div class="sms-header">
        <span class="sms-icon">📱</span>
        <span class="sms-title">${headerTitle}</span>
      </div>
      <div class="sms-message">${message.replace(/\n/g, '<br>')}</div>
    </div>
  `;

  // Add styles
  const bgByType = {
    success: '#4CAF50',
    logout: '#2196F3',
    sms: '#4CAF50',
    error: '#F44336'
  };
  const backgroundColor = bgByType[type] || '#2196F3';

  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${backgroundColor};
    color: white;
    padding: 16px 20px;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    max-width: 350px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    animation: slideInRight 0.3s ease-out;
  `;

  // Add animation styles to document if not already present
  if (!document.querySelector('#sms-animations')) {
    const style = document.createElement('style');
    style.id = 'sms-animations';
    style.textContent = `
      @keyframes slideInRight {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      @keyframes slideOutRight {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
      .sms-notification .sms-content {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .sms-notification .sms-header {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
        font-size: 14px;
      }
      .sms-notification .sms-message {
        font-size: 13px;
        line-height: 1.4;
        opacity: 0.95;
      }
      .sms-notification .sms-icon {
        font-size: 16px;
      }
    `;
    document.head.appendChild(style);
  }

  // Add to document
  document.body.appendChild(notification);

  // Remove after duration
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease-in';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 200);
  }, duration);
};
