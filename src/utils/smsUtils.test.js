import { generateWelcomeSMS, generateLogoutSMS, showSMSNotification } from './smsUtils';

describe('SMS Utilities', () => {
  describe('generateWelcomeSMS', () => {
    test('should return empty string for null user', () => {
      expect(generateWelcomeSMS(null)).toBe('');
    });

    test('should return empty string for undefined user', () => {
      expect(generateWelcomeSMS(undefined)).toBe('');
    });

    test('should generate welcome SMS for Principal', () => {
      const user = {
        FirstName: 'John',
        LastName: 'Doe',
        Designation: 'Principal',
        SchoolName: 'Lincoln High School',
        County: 'Fulton'
      };
      const result = generateWelcomeSMS(user);
      expect(result).toContain('John Doe');
      expect(result).toContain('Principal');
      expect(result).toContain('Lincoln High School');
    });

    test('should generate welcome SMS for Superintendent', () => {
      const user = {
        FirstName: 'Jane',
        LastName: 'Smith',
        Designation: 'Superintendent',
        SchoolName: '',
        County: 'DeKalb'
      };
      const result = generateWelcomeSMS(user);
      expect(result).toContain('Jane Smith');
      expect(result).toContain('Superintendent');
      expect(result).toContain('DeKalb');
    });

    test('should generate welcome SMS for State Superintendent', () => {
      const user = {
        FirstName: 'Bob',
        LastName: 'Johnson',
        Designation: 'State Superintendent',
        SchoolName: '',
        County: ''
      };
      const result = generateWelcomeSMS(user);
      expect(result).toContain('Bob Johnson');
      expect(result).toContain('State Superintendent');
      expect(result).toContain('Georgia Department of Education');
    });

    test('should generate welcome SMS for default designation', () => {
      const user = {
        FirstName: 'Alice',
        LastName: 'Williams',
        Designation: 'Teacher',
        SchoolName: 'North Elementary',
        County: 'Forsyth'
      };
      const result = generateWelcomeSMS(user);
      expect(result).toContain('Alice Williams');
      expect(result).toContain('Teacher');
      expect(result).toContain('North Elementary');
    });

    test('should use County as fallback when SchoolName is empty', () => {
      const user = {
        FirstName: 'Tom',
        LastName: 'Brown',
        Designation: 'Counselor',
        SchoolName: '',
        County: 'Cobb'
      };
      const result = generateWelcomeSMS(user);
      expect(result).toContain('Cobb');
    });
  });

  describe('generateLogoutSMS', () => {
    test('should return empty string for null user', () => {
      expect(generateLogoutSMS(null)).toBe('');
    });

    test('should return empty string for undefined user', () => {
      expect(generateLogoutSMS(undefined)).toBe('');
    });

    test('should generate logout SMS for Principal', () => {
      const user = {
        FirstName: 'John',
        LastName: 'Doe',
        Designation: 'Principal',
        SchoolName: 'Lincoln High School',
        County: 'Fulton'
      };
      const result = generateLogoutSMS(user);
      expect(result).toContain('Goodbye, John Doe');
      expect(result).toContain('Principal');
      expect(result).toContain('Lincoln High School');
      expect(result).toContain('Thank you for using CONNECTEDIN Portal');
    });

    test('should generate logout SMS for Superintendent', () => {
      const user = {
        FirstName: 'Jane',
        LastName: 'Smith',
        Designation: 'Superintendent',
        SchoolName: '',
        County: 'DeKalb'
      };
      const result = generateLogoutSMS(user);
      expect(result).toContain('Goodbye, Jane Smith');
      expect(result).toContain('Superintendent');
      expect(result).toContain('DeKalb');
      expect(result).toContain('Thank you for using CONNECTEDIN Portal');
    });

    test('should generate logout SMS for State Superintendent', () => {
      const user = {
        FirstName: 'Bob',
        LastName: 'Johnson',
        Designation: 'State Superintendent',
        SchoolName: '',
        County: ''
      };
      const result = generateLogoutSMS(user);
      expect(result).toContain('Goodbye, Bob Johnson');
      expect(result).toContain('State Superintendent');
      expect(result).toContain('Georgia Department of Education');
      expect(result).toContain('Thank you for using CONNECTEDIN Portal');
    });

    test('should generate logout SMS for default designation', () => {
      const user = {
        FirstName: 'Alice',
        LastName: 'Williams',
        Designation: 'Teacher',
        SchoolName: 'North Elementary',
        County: 'Forsyth'
      };
      const result = generateLogoutSMS(user);
      expect(result).toContain('Goodbye, Alice Williams');
      expect(result).toContain('Teacher');
      expect(result).toContain('North Elementary');
      expect(result).toContain('Thank you for using CONNECTEDIN Portal');
    });
  });

  describe('showSMSNotification', () => {
    beforeEach(() => {
      // Clean up DOM before each test
      document.body.innerHTML = '';
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.runOnlyPendingTimers();
      jest.useRealTimers();
    });

    test('should create notification element in DOM', () => {
      showSMSNotification('Test message', 'success', 5000);
      const notification = document.querySelector('.sms-notification');
      expect(notification).toBeInTheDocument();
    });

    test('should display correct message in notification', () => {
      showSMSNotification('Test message content', 'success', 5000);
      const message = document.querySelector('.sms-message');
      expect(message).toHaveTextContent('Test message content');
    });

    test('should display correct title for success type', () => {
      showSMSNotification('Test', 'success', 5000);
      const title = document.querySelector('.sms-title');
      expect(title).toHaveTextContent('Welcome to CONNECTEDIN');
    });

    test('should display correct title for logout type', () => {
      showSMSNotification('Test', 'logout', 5000);
      const title = document.querySelector('.sms-title');
      expect(title).toHaveTextContent('Logout CONNECTEDIN');
    });

    test('should display correct title for sms type', () => {
      showSMSNotification('Test', 'sms', 5000);
      const title = document.querySelector('.sms-title');
      expect(title).toHaveTextContent('SMS Sent');
    });

    test('should display correct title for error type', () => {
      showSMSNotification('Test', 'error', 5000);
      const title = document.querySelector('.sms-title');
      expect(title).toHaveTextContent('SMS Failed');
    });

    test('should add notification to document body', () => {
      const initialCount = document.body.children.length;
      showSMSNotification('Test', 'success', 5000);
      expect(document.body.children.length).toBeGreaterThan(initialCount);
    });

    test('should remove notification after duration', () => {
      showSMSNotification('Test', 'success', 5000);
      let notification = document.querySelector('.sms-notification');
      expect(notification).toBeInTheDocument();

      jest.advanceTimersByTime(5200);
      notification = document.querySelector('.sms-notification');
      expect(notification).not.toBeInTheDocument();
    });

    test('should add animation styles to document only once', () => {
      showSMSNotification('Test 1', 'success', 5000);
      showSMSNotification('Test 2', 'success', 5000);
      
      const animationStyles = document.querySelectorAll('#sms-animations');
      expect(animationStyles.length).toBe(1);
    });

    test('should replace newlines with br tags', () => {
      showSMSNotification('Line 1\nLine 2\nLine 3', 'success', 5000);
      const message = document.querySelector('.sms-message');
      expect(message.innerHTML).toContain('<br>');
    });

    test('should use correct background color for success', () => {
      showSMSNotification('Test', 'success', 5000);
      const notification = document.querySelector('.sms-notification');
      expect(notification.style.background).toContain('rgb(76, 175, 80)'); // #4CAF50
    });

    test('should use correct background color for error', () => {
      showSMSNotification('Test', 'error', 5000);
      const notification = document.querySelector('.sms-notification');
      expect(notification.style.background).toContain('rgb(244, 67, 54)'); // #F44336
    });
  });
});