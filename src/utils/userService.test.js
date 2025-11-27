import {
  getUsers,
  authenticateUser,
  emailExists,
  addNewUser,
  getUserByid,
  updateUser
} from './userService';

// Mock the users data
jest.mock('../data/users.json', () => [
  {
    id: 1,
    Designation: 'Principal',
    Email: 'john@example.com',
    Password: 'password123',
    SchoolName: 'Lincoln High',
    UserName: 'john_doe',
    MobileNo: '1234567890',
    County: 'Fulton',
    OfficeNo: '555-0001'
  },
  {
    id: 2,
    Designation: 'Teacher',
    Email: 'jane@example.com',
    Password: 'password456',
    SchoolName: 'Lincoln High',
    UserName: 'jane_smith',
    MobileNo: '1234567891',
    County: 'Fulton',
    OfficeNo: '555-0002'
  },
  {
    id: 3,
    Designation: 'Superintendent',
    Email: 'bob@example.com',
    Password: 'password789',
    SchoolName: '',
    UserName: 'bob_johnson',
    MobileNo: '1234567892',
    County: 'DeKalb',
    OfficeNo: '555-0003'
  }
]);

describe('User Service Utilities', () => {
  describe('getUsers', () => {
    test('should return array of users', () => {
      const users = getUsers();
      expect(Array.isArray(users)).toBe(true);
    });

    test('should return users with correct structure', () => {
      const users = getUsers();
      expect(users.length).toBeGreaterThan(0);
      expect(users[0]).toHaveProperty('id');
      expect(users[0]).toHaveProperty('Email');
      expect(users[0]).toHaveProperty('Password');
      expect(users[0]).toHaveProperty('Designation');
    });

    test('should return at least 3 initial users', () => {
      const users = getUsers();
      expect(users.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('authenticateUser', () => {
    test('should authenticate user with correct email and password', () => {
      const user = authenticateUser('john@example.com', 'password123');
      expect(user).toBeDefined();
      expect(user.Email).toBe('john@example.com');
      expect(user.UserName).toBe('john_doe');
    });

    test('should return undefined for incorrect password', () => {
      const user = authenticateUser('john@example.com', 'wrongpassword');
      expect(user).toBeUndefined();
    });

    test('should return undefined for non-existent email', () => {
      const user = authenticateUser('nonexistent@example.com', 'password123');
      expect(user).toBeUndefined();
    });

    test('should be case-insensitive for email', () => {
      const user = authenticateUser('JOHN@EXAMPLE.COM', 'password123');
      expect(user).toBeDefined();
      expect(user.Email).toBe('john@example.com');
    });

    test('should be case-sensitive for password', () => {
      const user = authenticateUser('john@example.com', 'PASSWORD123');
      expect(user).toBeUndefined();
    });

    test('should authenticate different users correctly', () => {
      const user1 = authenticateUser('jane@example.com', 'password456');
      const user2 = authenticateUser('bob@example.com', 'password789');
      
      expect(user1).toBeDefined();
      expect(user1.UserName).toBe('jane_smith');
      expect(user2).toBeDefined();
      expect(user2.UserName).toBe('bob_johnson');
    });
  });

  describe('emailExists', () => {
    test('should find existing email', () => {
      const user = emailExists('john@example.com');
      expect(user).toBeDefined();
      expect(user.Email).toBe('john@example.com');
    });

    test('should return undefined for non-existent email', () => {
      const user = emailExists('nonexistent@example.com');
      expect(user).toBeUndefined();
    });

    test('should be case-insensitive', () => {
      const user = emailExists('JANE@EXAMPLE.COM');
      expect(user).toBeDefined();
      expect(user.Email).toBe('jane@example.com');
    });

    test('should find all existing emails', () => {
      expect(emailExists('john@example.com')).toBeDefined();
      expect(emailExists('jane@example.com')).toBeDefined();
      expect(emailExists('bob@example.com')).toBeDefined();
    });
  });

  describe('addNewUser', () => {
    test('should add new user with incremented id', () => {
      const initialUsers = getUsers();
      const initialCount = initialUsers.length;
      
      const newUserData = {
        Email: 'alice@example.com',
        Password: 'newpassword',
        Designation: 'Counselor',
        SchoolName: 'Lincoln High',
        UserName: 'alice_wonder',
        MobileNo: '1234567893',
        County: 'Fulton',
        OfficeNo: '555-0004'
      };

      const addedUser = addNewUser(newUserData);
      const updatedUsers = getUsers();

      expect(updatedUsers.length).toBe(initialCount + 1);
      expect(addedUser.Email).toBe('alice@example.com');
      expect(addedUser.id).toBeGreaterThan(0);
    });

    test('should increment id based on existing users', () => {
      const initialUsers = getUsers();
      const maxId = Math.max(...initialUsers.map(u => u.id));

      const newUserData = {
        Email: 'test@example.com',
        Password: 'testpass',
        Designation: 'Teacher',
        SchoolName: 'Test School',
        UserName: 'testuser',
        MobileNo: '9876543210',
        County: 'Test'
      };

      const addedUser = addNewUser(newUserData);
      expect(addedUser.id).toBe(maxId + 1);
    });

    test('should preserve optional OfficeNo field', () => {
      const newUserData = {
        Email: 'optional@example.com',
        Password: 'pass',
        Designation: 'Admin',
        SchoolName: 'Admin Office',
        UserName: 'admin_user',
        MobileNo: '1111111111',
        County: 'Admin',
        OfficeNo: '555-9999'
      };

      const addedUser = addNewUser(newUserData);
      expect(addedUser.OfficeNo).toBe('555-9999');
    });

    test('should set empty string for missing optional OfficeNo', () => {
      const newUserData = {
        Email: 'noofficeno@example.com',
        Password: 'pass',
        Designation: 'Staff',
        SchoolName: 'Test',
        UserName: 'staffuser',
        MobileNo: '2222222222',
        County: 'Test'
      };

      const addedUser = addNewUser(newUserData);
      expect(addedUser.OfficeNo).toBe('');
    });

    test('should add user to users array', () => {
      const newUserData = {
        Email: 'array@example.com',
        Password: 'pass',
        Designation: 'User',
        SchoolName: 'School',
        UserName: 'arrayuser',
        MobileNo: '3333333333',
        County: 'County'
      };

      addNewUser(newUserData);
      const users = getUsers();
      const foundUser = users.find(u => u.Email === 'array@example.com');
      expect(foundUser).toBeDefined();
    });
  });

  describe('getUserByid', () => {
    test('should find user by id', () => {
      const user = getUserByid(1);
      expect(user).toBeDefined();
      expect(user.id).toBe(1);
      expect(user.Email).toBe('john@example.com');
    });

    test('should return undefined for non-existent id', () => {
      const user = getUserByid(999);
      expect(user).toBeUndefined();
    });

    test('should find correct user for different ids', () => {
      const user1 = getUserByid(1);
      const user2 = getUserByid(2);
      const user3 = getUserByid(3);

      expect(user1.UserName).toBe('john_doe');
      expect(user2.UserName).toBe('jane_smith');
      expect(user3.UserName).toBe('bob_johnson');
    });

    test('should return user with all properties', () => {
      const user = getUserByid(1);
      expect(user).toHaveProperty('id');
      expect(user).toHaveProperty('Email');
      expect(user).toHaveProperty('Password');
      expect(user).toHaveProperty('Designation');
      expect(user).toHaveProperty('SchoolName');
      expect(user).toHaveProperty('UserName');
      expect(user).toHaveProperty('MobileNo');
      expect(user).toHaveProperty('County');
    });
  });

  describe('updateUser', () => {
    test('should update user data', () => {
      const updatedData = {
        SchoolName: 'Updated School',
        Designation: 'Assistant Principal'
      };

      const result = updateUser(1, updatedData);
      expect(result).toBeDefined();
      expect(result.SchoolName).toBe('Updated School');
      expect(result.Designation).toBe('Assistant Principal');
    });

    test('should preserve other user properties when updating', () => {
      const updatedData = {
        SchoolName: 'New School'
      };

      const result = updateUser(1, updatedData);
      expect(result.Email).toBe('john@example.com');
      expect(result.UserName).toBe('john_doe');
      expect(result.MobileNo).toBe('1234567890');
    });

    test('should return null for non-existent user', () => {
      const result = updateUser(999, { SchoolName: 'Test' });
      expect(result).toBeNull();
    });

    test('should update multiple fields', () => {
      const updatedData = {
        Email: 'newemail@example.com',
        MobileNo: '9999999999',
        Designation: 'Director'
      };

      const result = updateUser(2, updatedData);
      expect(result.Email).toBe('newemail@example.com');
      expect(result.MobileNo).toBe('9999999999');
      expect(result.Designation).toBe('Director');
    });

    test('should reflect updates in getUsers', () => {
      updateUser(3, { County: 'Updated County' });
      const user = getUserByid(3);
      expect(user.County).toBe('Updated County');
    });

    test('should allow partial updates', () => {
      const originalUser = getUserByid(1);
      updateUser(1, { OfficeNo: '555-1234' });
      const updatedUser = getUserByid(1);

      expect(updatedUser.OfficeNo).toBe('555-1234');
      expect(updatedUser.Email).toBe(originalUser.Email);
    });
  });

  describe('User Service Integration', () => {
    test('should handle multiple operations sequentially', () => {
      const email = 'integration@example.com';
      
      // Check email doesn't exist
      expect(emailExists(email)).toBeUndefined();

      // Add user
      const newUser = addNewUser({
        Email: email,
        Password: 'integrationpass',
        Designation: 'Integration User',
        SchoolName: 'Integration School',
        UserName: 'integration_user',
        MobileNo: '5555555555',
        County: 'Integration'
      });

      // Check email exists
      expect(emailExists(email)).toBeDefined();

      // Get user by id
      const retrievedUser = getUserByid(newUser.id);
      expect(retrievedUser.Email).toBe(email);

      // Authenticate user
      const authenticated = authenticateUser(email, 'integrationpass');
      expect(authenticated).toBeDefined();
    });
  });
});