import usersData from '../data/users.json';

// Load users from JSON file
let users = [...usersData];

// Function to get all users
export const getUsers = () => {
  return users;
};

// Function to find user by email and password
export const authenticateUser = (email, password) => {
  return users.find(
    user => user.Email.toLowerCase() === email.toLowerCase() && user.Password === password
  );
};

// Function to check if email exists
export const emailExists = (email) => {
  return users.find(
    user => user.Email.toLowerCase() === email.toLowerCase()
  );
};

// Function to add new user
export const addNewUser = (userData) => {
  // Generate new id (last id + 1)
  const lastid = Math.max(...users.map(user => user.id));
  const newid = lastid + 1;
  
  // Create new user object
  const newUser = {
    id: newid,
    Designation: userData.Designation,
    Email: userData.Email,
    Password: userData.Password,
    SchoolName: userData.SchoolName,
    UserName: userData.UserName,
    MobileNo: userData.MobileNo,
    County: userData.County,
    OfficeNo: userData.OfficeNo || '' // Optional field
  };
  
  // Add to users array
  users.push(newUser);
  
  // Note: In a real application, you would save this back to the server
  // For now, it will persist only during the session
  console.log('New user added:', newUser);
  
  return newUser;
};

// Function to get user by id
export const getUserByid = (id) => {
  return users.find(user => user.id === id);
};

// Function to update user
export const updateUser = (id, userData) => {
  const userIndex = users.findIndex(user => user.id === id);
  if (userIndex !== -1) {
    users[userIndex] = { ...users[userIndex], ...userData };
    return users[userIndex];
  }
  return null;
};