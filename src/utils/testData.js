// Default users data
const defaultUsers = [
  {
    id: 1,
    Designation: "Principal",
    Email: "john.doe@greenwood.edu",
    Password: "principal123",
    SchoolName: "Greenwood High School",
    UserName: "Dr. John Doe",
    MobileNo: "9876543210",
    County: "Washington"
  },
  {
    id: 2,
    Designation: "Vice Principal",
    Email: "sarah.smith@oakville.edu",
    Password: "vp456",
    SchoolName: "Oakville Elementary",
    UserName: "Sarah Smith",
    MobileNo: "9876543211",
    County: "Jefferson"
  },
  {
    id: 3,
    Designation: "Head Teacher",
    Email: "michael.brown@riverside.edu",
    Password: "head789",
    SchoolName: "Riverside Secondary",
    UserName: "Michael Brown",
    MobileNo: "9876543212",
    County: "Acadia Parish, Louisiana"
  },
  {
    id: 4,
    Designation: "Teacher",
    Email: "emily.davis@sunnydale.edu",
    Password: "teacher123",
    SchoolName: "Sunnydale Primary",
    UserName: "Emily Davis",
    MobileNo: "9876543213",
    County: "Aguada Municipality, Puerto Rico"
  },
  {
    id: 5,
    Designation: "Administrator",
    Email: "david.wilson@hillcrest.edu",
    Password: "admin456",
    SchoolName: "Hillcrest Academy",
    UserName: "David Wilson",
    MobileNo: "9876543214",
    County: "Aiken County, South Carolina"
  },
  {
    id: 6,
    Designation: "Coordinator",
    Email: "lisa.garcia@maple.edu",
    Password: "coord789",
    SchoolName: "Maple Valley School",
    UserName: "Lisa Garcia",
    MobileNo: "9876543215",
    County: "Alcona County, Michigan"
  },
  {
    id: 7,
    Designation: "Department Head",
    Email: "james.martinez@cedar.edu",
    Password: "dept123",
    SchoolName: "Cedar Grove Institute",
    UserName: "James Martinez",
    MobileNo: "9876543216",
    County: "Alger County, Michigan"
  },
  {
    id: 8,
    Designation: "Assistant Principal",
    Email: "anna.johnson@willow.edu",
    Password: "assist456",
    SchoolName: "Willow Creek School",
    UserName: "Anna Johnson",
    MobileNo: "9876543217",
    County: "Louisiana"
  },
  {
    id: 111,
    Designation: "Assistant Principal",
    Email: "anna.johnson@willow.edu",
    Password: "assist456",
    SchoolName: "Willow Creek School",
    UserName: "Anna Johnson",
    MobileNo: "9876543217",
    County: "Louisiana"
  },
  {
    id: 1111,
    Designation: "Assistant Principal",
    Email: "anna.johnson@willow.edu",
    Password: "assist456",
    SchoolName: "Willow Creek School",
    UserName: "Anna Johnson",
    MobileNo: "9876543217",
    County: "Louisiana"
  },
  {
    id: 9,
    Designation: "Academic Director",
    Email: "robert.lee@pine.edu",
    Password: "academic789",
    SchoolName: "Pine Valley College",
    UserName: "Robert Lee",
    MobileNo: "9876543218",
    County: "Amite County, Mississippi"
  },
  {
    id: 10,
    Designation: "Student Affairs Officer",
    Email: "maria.rodriguez@birch.edu",
    Password: "student123",
    SchoolName: "Birch Lane University",
    UserName: "Maria Rodriguez",
    MobileNo: "9876543219",
    County: "Angelina County, Texas"
  },
  {
    id: 11,
    Designation: "Superintendent",
    Email: "Richard.Woods@superintendent.edu",
    Password: "Password",
    SchoolName: "Georgia Superintendent of Schools",
    UserName: "Richard Woods",
    MobileNo: "9876543343",
    County: "Tift County"
  },
  {
    id: 11,
    Designation: "Superintendent",
    Email: "lisa.Woods@superintendent.edu",
    Password: "Password",
    SchoolName: "Atlanta Public Schools",
    UserName: "Dr. Lisa Herring",
    MobileNo: "9876543343",
    County: "Tift County"
  }
];

// Load users from localStorage or use default data
const loadUsersFromStorage = () => {
  try {
    const storedUsers = localStorage.getItem('schoolMS_users');
    if (storedUsers) {
      return JSON.parse(storedUsers);
    }
  } catch (error) {
    console.error('Error loading users from localStorage:', error);
  }
  return [...defaultUsers];
};

// Save users to localStorage
const saveUsersToStorage = (users) => {
  try {
    localStorage.setItem('schoolMS_users', JSON.stringify(users));
  } catch (error) {
    console.error('Error saving users to localStorage:', error);
  }
};

// Initialize users array
export let testUsers = loadUsersFromStorage();

// Function to add new user
export const addNewUser = (userData) => {
  // Generate new id (last id + 1)
  const lastid = Math.max(...testUsers.map(user => user.id));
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
    County: userData.County
  };
  
  // Add to testUsers array
  testUsers.push(newUser);
  
  // Save to localStorage for persistence
  saveUsersToStorage(testUsers);
  
  return newUser;
};

// Function to reset users to default (for testing purposes)
export const resetUsersToDefault = () => {
  testUsers.length = 0;
  testUsers.push(...defaultUsers);
  saveUsersToStorage(testUsers);
  return testUsers;
};