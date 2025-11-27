export const showToast = (title, message, type = 'info', duration = 2000) => {
  const containerid = 'toast-container-root';
  let container = document.getElementById(containerid);
  if (!container) {
    container = document.createElement('div');
    container.id = containerid;
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 10000;`;
    document.body.appendChild(container);
  }

  const bgByType = {
    success: '#4CAF50',
    error: '#F44336',
    info: '#2196F3',
    warning: '#FF9800'
  };
  const backgroundColor = bgByType[type] || bgByType.info;

  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  toast.style.cssText = `
    background: ${backgroundColor};
    color: white;
    padding: 14px 16px;
    border-radius: 10px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    min-width: 260px;
    max-width: 420px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    animation: toastSlideIn 0.25s ease-out;
  `;

  toast.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:6px;">
      <div style="font-weight:600;font-size:14px;">${title}</div>
      <div style="font-size:13px;line-height:1.4;opacity:0.95;">${String(message).replace(/\n/g, '<br>')}</div>
    </div>
  `;

  // Add animation styles once
  if (!document.getElementById('toast-animations')) {
    const style = document.createElement('style');
    style.id = 'toast-animations';
    style.textContent = `
      @keyframes toastSlideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      @keyframes toastSlideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }
    `;
    document.head.appendChild(style);
  }

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastSlideOut 0.2s ease-in';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      if (container.childElementCount === 0 && container.parentNode) {
        container.parentNode.removeChild(container);
      }
    }, 180);
  }, duration);
};


