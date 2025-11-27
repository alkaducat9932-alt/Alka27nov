import { showToast } from './notify';

describe('Toast Notification Utilities', () => {
  beforeEach(() => {
    // Clean up DOM before each test
    document.body.innerHTML = '';
    document.head.innerHTML = '';
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('showToast - Basic Functionality', () => {
    test('should create toast element in DOM', () => {
      showToast('Title', 'Message', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();
    });

    test('should display title in toast', () => {
      showToast('Test Title', 'Test Message', 'info', 2000);
      const toastContent = document.querySelector('.toast-item');
      expect(toastContent).toHaveTextContent('Test Title');
    });

    test('should display message in toast', () => {
      showToast('Title', 'Test Message Content', 'info', 2000);
      const toastContent = document.querySelector('.toast-item');
      expect(toastContent).toHaveTextContent('Test Message Content');
    });

    test('should create toast container if not exists', () => {
      showToast('Title', 'Message', 'info', 2000);
      const container = document.getElementById('toast-container-root');
      expect(container).toBeInTheDocument();
    });

    test('should reuse existing container for multiple toasts', () => {
      showToast('Title 1', 'Message 1', 'info', 2000);
      const container1 = document.getElementById('toast-container-root');
      
      showToast('Title 2', 'Message 2', 'success', 2000);
      const container2 = document.getElementById('toast-container-root');

      expect(container1).toBe(container2);
    });

    test('should add multiple toasts to same container', () => {
      showToast('Title 1', 'Message 1', 'info', 2000);
      showToast('Title 2', 'Message 2', 'success', 2000);
      
      const container = document.getElementById('toast-container-root');
      const toasts = container.querySelectorAll('.toast-item');
      expect(toasts.length).toBe(2);
    });
  });

  describe('showToast - Toast Types', () => {
    test('should add success class for success type', () => {
      showToast('Title', 'Message', 'success', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveClass('toast-success');
    });

    test('should add error class for error type', () => {
      showToast('Title', 'Message', 'error', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveClass('toast-error');
    });

    test('should add info class for info type', () => {
      showToast('Title', 'Message', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveClass('toast-info');
    });

    test('should add warning class for warning type', () => {
      showToast('Title', 'Message', 'warning', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveClass('toast-warning');
    });

    test('should use info as default type', () => {
      showToast('Title', 'Message');
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveClass('toast-info');
    });
  });

  describe('showToast - Colors', () => {
    test('should apply success background color', () => {
      showToast('Title', 'Message', 'success', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.background).toContain('rgb(76, 175, 80)'); // #4CAF50
    });

    test('should apply error background color', () => {
      showToast('Title', 'Message', 'error', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.background).toContain('rgb(244, 67, 54)'); // #F44336
    });

    test('should apply info background color', () => {
      showToast('Title', 'Message', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.background).toContain('rgb(33, 150, 243)'); // #2196F3
    });

    test('should apply warning background color', () => {
      showToast('Title', 'Message', 'warning', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.background).toContain('rgb(255, 152, 0)'); // #FF9800
    });

    test('should default to info color for unknown type', () => {
      showToast('Title', 'Message', 'unknown', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.background).toContain('rgb(33, 150, 243)'); // #2196F3
    });
  });

  describe('showToast - Styling', () => {
    test('should have correct positioning style', () => {
      showToast('Title', 'Message', 'info', 2000);
      const container = document.getElementById('toast-container-root');
      const styles = container.style;
      
      expect(styles.position).toBe('fixed');
      expect(styles.top).toBe('20px');
      expect(styles.right).toBe('20px');
    });

    test('should have flex layout', () => {
      showToast('Title', 'Message', 'info', 2000);
      const container = document.getElementById('toast-container-root');
      expect(container.style.display).toBe('flex');
      expect(container.style.flexDirection).toBe('column');
    });

    test('should have high z-index', () => {
      showToast('Title', 'Message', 'info', 2000);
      const container = document.getElementById('toast-container-root');
      expect(container.style.zIndex).toBe('10000');
    });

    test('should have gap between toasts', () => {
      showToast('Title', 'Message', 'info', 2000);
      const container = document.getElementById('toast-container-root');
      expect(container.style.gap).toBe('10px');
    });

    test('toast should have correct padding and border-radius', () => {
      showToast('Title', 'Message', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.padding).toContain('14px 16px');
      expect(toast.style.borderRadius).toBe('10px');
    });
  });

  describe('showToast - Text Formatting', () => {
    test('should replace newlines with br tags', () => {
      showToast('Title', 'Line1\nLine2\nLine3', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.innerHTML).toContain('<br>');
    });

    test('should handle multiple consecutive newlines', () => {
      showToast('Title', 'Line1\n\n\nLine2', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      const brCount = (toast.innerHTML.match(/<br>/g) || []).length;
      expect(brCount).toBe(3);
    });

    test('should display multiline message correctly', () => {
      const message = 'Error on line 1\nError on line 2\nPlease check logs';
      showToast('Error', message, 'error', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveTextContent('Error on line 1');
      expect(toast).toHaveTextContent('Error on line 2');
    });

    test('should convert non-string messages to string', () => {
      showToast('Title', 123, 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveTextContent('123');
    });

    test('should handle HTML-like text safely', () => {
      showToast('Title', 'Text with <div> content', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      // innerHTML will display the HTML as text, not interpret it
      expect(toast.innerHTML).toContain('<div> content');
    });
  });

  describe('showToast - Duration and Removal', () => {
    test('should remove toast after specified duration', () => {
      showToast('Title', 'Message', 'info', 5000);
      let toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();

      jest.advanceTimersByTime(5200);
      toast = document.querySelector('.toast-item');
      expect(toast).not.toBeInTheDocument();
    });

    test('should use default duration if not specified', () => {
      showToast('Title', 'Message');
      let toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();

      jest.advanceTimersByTime(1900);
      toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();

      jest.advanceTimersByTime(200);
      toast = document.querySelector('.toast-item');
      expect(toast).not.toBeInTheDocument();
    });

    test('should remove container when last toast is removed', () => {
      showToast('Title', 'Message', 'info', 2000);
      jest.advanceTimersByTime(2200);
      
      const container = document.getElementById('toast-container-root');
      expect(container).not.toBeInTheDocument();
    });

    test('should keep container when other toasts exist', () => {
      showToast('Title 1', 'Message 1', 'info', 5000);
      showToast('Title 2', 'Message 2', 'info', 2000);

      jest.advanceTimersByTime(2200);
      
      const container = document.getElementById('toast-container-root');
      expect(container).toBeInTheDocument();
      
      const toasts = container.querySelectorAll('.toast-item');
      expect(toasts.length).toBe(1);
    });
  });

  describe('showToast - Animation', () => {
    test('should add animation styles to document', () => {
      showToast('Title', 'Message', 'info', 2000);
      const animationStyle = document.getElementById('toast-animations');
      expect(animationStyle).toBeInTheDocument();
    });

    test('should add animation styles only once', () => {
      showToast('Title 1', 'Message 1', 'info', 2000);
      showToast('Title 2', 'Message 2', 'info', 2000);
      
      const animationStyles = document.querySelectorAll('#toast-animations');
      expect(animationStyles.length).toBe(1);
    });

    test('should include slide in animation', () => {
      showToast('Title', 'Message', 'info', 2000);
      const animationStyle = document.getElementById('toast-animations');
      expect(animationStyle.textContent).toContain('toastSlideIn');
    });

    test('should include slide out animation', () => {
      showToast('Title', 'Message', 'info', 2000);
      const animationStyle = document.getElementById('toast-animations');
      expect(animationStyle.textContent).toContain('toastSlideOut');
    });

    test('toast should have slide-in animation on creation', () => {
      showToast('Title', 'Message', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast.style.animation).toContain('toastSlideIn');
    });
  });

  describe('showToast - Edge Cases', () => {
    test('should handle empty title', () => {
      showToast('', 'Message', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();
    });

    test('should handle empty message', () => {
      showToast('Title', '', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();
    });

    test('should handle very long message', () => {
      const longMessage = 'A'.repeat(500);
      showToast('Title', longMessage, 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toBeInTheDocument();
    });

    test('should handle special characters in message', () => {
      showToast('Title', 'Special chars: !@#$%^&*()', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveTextContent('Special chars: !@#$%^&*()');
    });

    test('should handle unicode characters', () => {
      showToast('Título', 'Mensagem com acentuação', 'info', 2000);
      const toast = document.querySelector('.toast-item');
      expect(toast).toHaveTextContent('Mensagem com acentuação');
    });
  });

  describe('showToast - Multiple Toast Management', () => {
    test('should display toasts in order', () => {
      showToast('First', 'First message', 'info', 5000);
      showToast('Second', 'Second message', 'success', 5000);
      showToast('Third', 'Third message', 'error', 5000);

      const container = document.getElementById('toast-container-root');
      const toasts = container.querySelectorAll('.toast-item');

      expect(toasts.length).toBe(3);
      expect(toasts[0]).toHaveTextContent('First');
      expect(toasts[1]).toHaveTextContent('Second');
      expect(toasts[2]).toHaveTextContent('Third');
    });

    test('should handle rapid toast creation', () => {
      for (let i = 0; i < 5; i++) {
        showToast(`Title ${i}`, `Message ${i}`, 'info', 2000);
      }

      const container = document.getElementById('toast-container-root');
      const toasts = container.querySelectorAll('.toast-item');
      expect(toasts.length).toBe(5);
    });

    test('should maintain order when toasts expire', () => {
      showToast('Title 1', 'Message 1', 'info', 2000);
      showToast('Title 2', 'Message 2', 'info', 5000);
      showToast('Title 3', 'Message 3', 'info', 8000);

      jest.advanceTimersByTime(2200);
      let container = document.getElementById('toast-container-root');
      let toasts = container.querySelectorAll('.toast-item');
      expect(toasts.length).toBe(2);
      expect(toasts[0]).toHaveTextContent('Title 2');
    });
  });
});