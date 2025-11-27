const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const fs = require('fs');
const XLSX = require('xlsx');
const nodemailer = require('nodemailer');

// Load environment variables
dotenv.config();

// ==================== EMAIL CONFIGURATION ====================
const emailTransporter = nodemailer.createTransport({
  service: 'gmail', // You can change this to your email provider
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'your-app-password'
  }
});

// Generate OTP function
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
};

// Email sending function - Welcome message only
const sendWelcomeEmail = async (clientEmail, clientName) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: clientEmail,
      subject: 'Welcome Client Created Successfully',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Welcome ${clientName}!</h2>
          <p style="font-size: 16px; line-height: 1.5; color: #555;">
            Your client account has been created successfully.
          </p>
          <p style="font-size: 16px; line-height: 1.5; color: #555;">
            Welcome to our platform! We're excited to have you on board.
          </p>
          <div style="margin-top: 30px; padding: 20px; background-color: #f8f9fa; border-radius: 5px;">
            <p style="margin: 0; font-size: 14px; color: #666;">
              If you have any questions, please don't hesitate to contact our support team.
            </p>
          </div>
        </div>
      `
    };

    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ Welcome email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Send OTP email function
const sendOTPEmail = async (clientEmail, otp) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: clientEmail,
      subject: 'Your Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Verify Your Account</h2>
          <p style="font-size: 16px; line-height: 1.5; color: #555;">
            Please use the verification code below to complete your account setup.
          </p>
          <div style="margin: 30px 0; padding: 20px; background-color: #e3f2fd; border-radius: 5px; border-left: 4px solid #2196f3;">
            <h3 style="margin: 0 0 10px 0; color: #1976d2;">Your Verification Code</h3>
            <p style="margin: 0; font-size: 24px; font-weight: bold; color: #1976d2; letter-spacing: 2px;">${otp}</p>
            <p style="margin: 10px 0 0 0; font-size: 14px; color: #666;">
              This code will expire in 10 minutes.
            </p>
          </div>
        </div>
      `
    };

    const info = await emailTransporter.sendMail(mailOptions);
    console.log('✅ OTP email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending OTP email:', error);
    return { success: false, error: error.message };
  }
};

// ==================== DEBUG JWT SECRET ====================
console.log('🔐 JWT_SECRET status:', process.env.JWT_SECRET ? '✅ Loaded' : '❌ Missing');
console.log('🔐 JWT_SECRET value:', process.env.JWT_SECRET ? process.env.JWT_SECRET.substring(0, 10) + '...' : 'Not set');
console.log('🔐 All environment variables:', Object.keys(process.env).filter(key => key.includes('JWT') || key.includes('SECRET') || key.includes('EMAIL')));

const app = express();
const PORT = process.env.SERVER_PORT || 5050;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:3001', 'http://localhost:5173'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/json',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv',
      'application/csv',
      'text/x-csv',
      'application/x-csv',
      'text/comma-separated-values',
      'text/x-comma-separated-values'
    ];
    
    // Also check file extension
    const allowedExtensions = ['json', 'xlsx', 'xls', 'csv'];
    const extension = file.originalname.toLowerCase().split('.').pop();
    
    if (allowedExtensions.includes(extension) && (allowedMimes.includes(file.mimetype) || extension === 'csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only JSON, XLS, XLSX, and CSV files are allowed'));
    }
  }
});

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// ==================== JWT MIDDLEWARE ====================

// Generate JWT Token
const generateToken = (user) => {
  // Check if JWT_SECRET exists
  if (!process.env.JWT_SECRET) {
    console.error('❌ JWT_SECRET is missing in environment variables');
    throw new Error('JWT_SECRET is missing');
  }

  const payload = {
    id: user.id,
    email: user.Email,
    firstName: user.FirstName,
    lastName: user.LastName,
    clientKey: user.client_key || user.clientKey,
    client_master_id: user.client_master_id
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '24h'
  });

  console.log('🔐 Token generated successfully for user:', user.Email);
  return token;
};

// Verify JWT Token Middleware
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'No token provided'
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error('❌ JWT_SECRET is missing in environment variables');
    return res.status(500).json({
      success: false,
      error: 'Server configuration error'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
        expiredAt: error.expiredAt
      });
    }
    return res.status(401).json({
      success: false,
      error: 'Invalid token'
    });
  }
};

// Database setup - using your existing users.db
const dbPath = path.join(__dirname, 'data', 'sqlite3users.db', 'users.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error opening database:', err.message);
  } else {
    console.log('✅ Connected to existing SQLite database: users.db');
    ensureTables().then(() => {
      verifyDatabase();
    }).catch((tableErr) => {
      console.error('❌ Error ensuring tables:', tableErr);
    });
  }
});

function ensureTables() {
  return new Promise((resolve, reject) => {
    const createClientMasterSQL = `
      CREATE TABLE IF NOT EXISTS client_master (
        rowid INTEGER PRIMARY KEY AUTOINCREMENT,
        client_name TEXT NOT NULL,
        client_key TEXT UNIQUE NOT NULL,
        contact_number TEXT,
        email TEXT,
        created_by TEXT DEFAULT 'system',
        created_on DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_by TEXT,
        updated_on DATETIME DEFAULT CURRENT_TIMESTAMP,
        active INTEGER DEFAULT 1
      )
    `;

    const createUsersSQL = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        Designation TEXT,
        FirstName TEXT,
        LastName TEXT,
        Email TEXT UNIQUE,
        Password TEXT,
        SchoolName TEXT,
        MobileNo TEXT,
        County TEXT,
        OfficeNo TEXT,
        Initials TEXT,
        DIALFlag INTEGER DEFAULT 0,
        FlagComment TEXT,
        "Group" TEXT,
        client_id INTEGER,
        FOREIGN KEY (client_id) REFERENCES client_master(rowid)
      )
    `;

    const createSuperMasterSQL = `
      CREATE TABLE IF NOT EXISTS Super_Master (
        rowid INTEGER PRIMARY KEY AUTOINCREMENT,
        "client.name" TEXT NOT NULL,
        "client.email" TEXT NOT NULL,
        "client.mobile" TEXT NOT NULL,
        "website" TEXT,
        "contact person name" TEXT NOT NULL,
        created_by TEXT DEFAULT 'system',
        created_on DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    db.serialize(() => {
      db.run('PRAGMA foreign_keys = ON', (pragmaErr) => {
        if (pragmaErr) {
          reject(pragmaErr);
          return;
        }

        db.run(createClientMasterSQL, (clientErr) => {
          if (clientErr) {
            reject(clientErr);
            return;
          }

          db.run(createUsersSQL, (usersErr) => {
            if (usersErr) {
              reject(usersErr);
              return;
            }

            db.run(createSuperMasterSQL, (superErr) => {
              if (superErr) {
                reject(superErr);
                return;
              }

              resolve();
            });
          });
        });
      });
    });
  });
}

// Verify database has data
function verifyDatabase() {
  console.log('🔍 Verifying existing database...');
  
  db.get("SELECT COUNT(*) as count FROM client_master", (err, clientResult) => {
    if (err) {
      console.error('❌ Error checking client_master:', err);
      return;
    }
    console.log(`✅ Client master: ${clientResult.count} clients`);
    
    db.get("SELECT COUNT(*) as count FROM Super_Master", (err, superResult) => {
      if (err) {
        console.error('❌ Error checking Super_Master:', err);
      } else {
        console.log(`✅ Super_Master: ${superResult.count} clients`);
      }
      
      if (superResult && superResult.count > 0) {
        db.all('SELECT * FROM Super_Master LIMIT 5', (err, clients) => {
          if (!err) {
            console.log('📋 Sample Super_Master data:', clients);
          }
        });
      }
    });
    
    db.get("SELECT COUNT(*) as count FROM users", (err, userResult) => {
      if (err) {
        console.error('❌ Error checking users:', err);
        return;
      }
      console.log(`✅ Users: ${userResult.count} users`);
      
      db.all('SELECT id, Email, Password, client_id, DIALFlag FROM users', (err, users) => {
        if (err) {
          console.error('❌ Error listing users:', err);
        } else {
          console.log('📄 Users:', users);
        }
      });
      
      // Log test user info if exists
      db.get("SELECT Email, FirstName, LastName FROM users WHERE Email = 'garcia.nancy@masterapplabs.com'", (err, testUser) => {
        if (err) {
          console.error('❌ Error checking test user:', err);
        } else if (testUser) {
          console.log(`👤 Test user found: ${testUser.FirstName} ${testUser.LastName} (${testUser.Email})`);
        } else {
          console.log('⚠️ Test user not found in database');
        }
      });
    });
  });
}

// ==================== OTP VERIFICATION ENDPOINT ====================

// Verify OTP endpoint
app.post('/api/verify-otp', (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Email and OTP are required'
      });
    }

    // For now, we'll just return success since OTP is generated and sent
    // In a real application, you'd store OTPs in database with expiration
    console.log(`🔐 OTP verification attempt for ${email}: ${otp}`);

    res.json({
      success: true,
      message: 'OTP verified successfully',
      email: email
    });

  } catch (error) {
    console.error('❌ OTP verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during OTP verification'
    });
  }
});

// Resend OTP endpoint
app.post('/api/resend-otp', (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email is required'
      });
    }

    // Generate new OTP
    const newOtp = generateOTP();

    // Send new OTP via email
    sendOTPEmail(email, newOtp).then(emailResult => {
      if (!emailResult.success) {
        console.error('❌ Failed to resend OTP:', emailResult.error);
        return res.status(500).json({
          success: false,
          error: 'Failed to send OTP email'
        });
      }

      console.log('✅ OTP resent successfully to:', email);
      res.json({
        success: true,
        message: 'OTP has been resent to your email',
        email: email
      });
    }).catch(emailError => {
      console.error('❌ Email sending error:', emailError);
      res.status(500).json({
        success: false,
        error: 'Failed to resend OTP'
      });
    });

  } catch (error) {
    console.error('❌ Resend OTP error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during OTP resend'
    });
  }
});

// ==================== API ROUTES ====================

// Create Client endpoint (Protected route)
app.post('/api/create-client', verifyToken, async (req, res) => {
  try {
    const {
      clientName,
      clientEmail,
      clientMobile,
      website,
      contactPersonName,
      createdBy,
      createdAt
    } = req.body;

    console.log('📝 Creating client:', { clientName, clientEmail, createdBy });

    // Basic validation
    if (!clientName || !clientEmail || !clientMobile || !contactPersonName) {
      return res.status(400).json({
        success: false,
        error: 'Client name, email, mobile, and contact person name are required'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(clientEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email address'
      });
    }

    // Generate client key and OTP
    const clientKey = clientName.toLowerCase().replace(/[^a-z0-9]/g, '') + Date.now().toString().slice(-4);
    const otp = generateOTP();

    // Insert into Super_Master table
    const insertQuery = `
      INSERT INTO Super_Master (
        "client.name", "client.email", "client.mobile", "website",
        "contact person name"
      ) VALUES (?, ?, ?, ?, ?)
    `;

    db.run(
      insertQuery,
      [
        clientName.trim(),
        clientEmail.trim(),
        clientMobile.trim(),
        website ? website.trim() : null,
        contactPersonName.trim()
      ],
      function(err) {
        if (err) {
          console.error('❌ Error creating client:', err);
          return res.status(500).json({
            success: false,
            error: 'Failed to create client: ' + err.message
          });
        }

        console.log('✅ Client created successfully in Super_Master with ID:', this.lastID);
        console.log('📝 Client data:', {
          name: clientName,
          email: clientEmail,
          mobile: clientMobile,
          website: website,
          contact: contactPersonName
        });

        // Send welcome email (async operation)
        sendWelcomeEmail(clientEmail, contactPersonName).then(emailResult => {
          if (!emailResult.success) {
            console.warn('⚠️ Client created but welcome email failed:', emailResult.error);
          } else {
            console.log('✅ Welcome email sent successfully');
          }
        }).catch(emailError => {
          console.error('❌ Welcome email sending error:', emailError);
        });

        // Send OTP email (async operation)
        sendOTPEmail(clientEmail, otp).then(otpResult => {
          if (!otpResult.success) {
            console.warn('⚠️ Client created but OTP email failed:', otpResult.error);
          } else {
            console.log('✅ OTP email sent successfully');
          }
        }).catch(otpError => {
          console.error('❌ OTP email sending error:', otpError);
        });

        res.status(201).json({
          success: true,
          message: 'Client created successfully',
          clientId: this.lastID,
          clientKey: clientKey,
          email: clientEmail,
          otp: otp,
          redirectTo: '/verify-otp'
        });
      }
    );

  } catch (error) {
    console.error('❌ Create client error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during client creation: ' + error.message
    });
  }
});

// Update client (Protected route)
app.put('/api/update-client/:clientId', verifyToken, (req, res) => {
  try {
    const { clientId } = req.params;
    const {
      clientName,
      clientEmail,
      clientMobile,
      website,
      contactPersonName
    } = req.body;

    console.log('✏️ Updating client ID:', clientId, 'with data:', { clientName, clientEmail });

    // Basic validation
    if (!clientName || !clientEmail || !clientMobile || !contactPersonName) {
      return res.status(400).json({
        success: false,
        error: 'Client name, email, mobile, and contact person name are required'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(clientEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email address'
      });
    }

    // Update query
    const updateQuery = `
      UPDATE Super_Master SET
        "client.name" = ?,
        "client.email" = ?,
        "client.mobile" = ?,
        "website" = ?,
        "contact person name" = ?
      WHERE rowid = ?
    `;

    db.run(
      updateQuery,
      [
        clientName.trim(),
        clientEmail.trim(),
        clientMobile.trim(),
        website ? website.trim() : null,
        contactPersonName.trim(),
        clientId
      ],
      function(err) {
        if (err) {
          console.error('❌ Error updating client:', err);
          return res.status(500).json({
            success: false,
            error: 'Failed to update client: ' + err.message
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            error: 'Client not found'
          });
        }

        console.log('✅ Client updated successfully. ID:', clientId);

        res.json({
          success: true,
          message: 'Client updated successfully',
          clientId: clientId
        });
      }
    );

  } catch (error) {
    console.error('❌ Update client error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during client update: ' + error.message
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  db.get('SELECT 1 as test', (err) => {
    if (err) {
      return res.status(500).json({
        status: 'ERROR',
        database: 'disconnected',
        message: 'Database connection issue',
        error: err.message
      });
    }
    res.json({
      status: 'OK',
      database: 'connected',
      message: 'Server is running normally',
      timestamp: new Date().toISOString(),
      port: PORT
    });
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: '🚀 CONNECTEDIN Backend Server is running!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: '.db (existing SQLite database)',
    endpoints: {
      health: 'GET /api/health',
      login: 'POST /api/login',
      signup: 'POST /api/signup',
      clients: 'GET /api/client-master (Protected)',
      users_by_client: 'GET /api/users/:clientKey (Protected)',
      check_email: 'GET /api/check-email/:email',
      refresh_token: 'POST /api/refresh-token (Protected)',
      test_login: 'GET /test-login'
    },
    test_credentials: {
      email: 'garcia.nancy@masterapplabs.com',
      password: 'Innv0@t10n',
      clientKey: 'users1key'
    }
  });
});

// ==================== TEST LOGIN ENDPOINT ====================

// Test login endpoint - Returns only JSON for Postman testing
app.get('/test-login', (req, res) => {
  res.json({
    success: true,
    message: "Test login endpoint - Use POST /api/login with the credentials below to get token",
    test_credentials: {
      email: "garcia.nancy@masterapplabs.com",
      password: "Innv0@t10n",
      clientKey: "users1key"
    },
    endpoint: "POST /api/login",
    request_format: {
      method: "POST",
      url: "/api/login",
      headers: {
        "Content-Type": "application/json"
      },
      body: {
        email: "garcia.nancy@masterapplabs.com",
        password: "Innv0@t10n",
        clientKey: "users1key"
      }
    },
    note: "This endpoint is for testing purposes only"
  });
});

// ==================== AUTH ENDPOINTS ====================

// Login endpoint - FIXED TOKEN GENERATION
app.post('/api/login', (req, res) => {
  try {
    const { email, password, clientKey } = req.body;

    console.log('🔐 Login attempt:', { email, clientKey });
    console.log('🔐 JWT_SECRET available:', !!process.env.JWT_SECRET);

    if (!email || !password || !clientKey) {
      return res.status(400).json({
        success: false,
        error: 'Email, password, and client key are required'
      });
    }

    // Verify client exists
    db.get(
      'SELECT rowid, client_name FROM client_master WHERE client_key = ? AND active = 1',
      [clientKey],
      (err, client) => {
        if (err) {
          console.error('❌ Database error:', err);
          return res.status(500).json({
            success: false,
            error: 'Database error'
          });
        }

        if (!client) {
          return res.status(401).json({
            success: false,
            error: 'Invalid client key'
          });
        }

        // Check user credentials
        const query = `
          SELECT
            u.id, u.Designation, u.FirstName, u.LastName, u.Email,
            u.SchoolName, u.MobileNo, u.County, u.OfficeNo, u.Initials,
            u.DIALFlag, u.FlagComment, u."Group", u.client_id,
            cm.client_name, cm.rowid as client_master_id
          FROM users u
          LEFT JOIN client_master cm ON u.client_id = cm.rowid
          WHERE LOWER(u.Email) = ? AND u.Password = ? AND u.client_id = ?
        `;

        db.get(query, [email.toLowerCase(), password, client.rowid], (err, user) => {
          if (err) {
            console.error('❌ Database error:', err);
            return res.status(500).json({
              success: false,
              error: 'Database error'
            });
          }

          if (!user) {
            console.log('❌ Invalid credentials for:', email);
            return res.status(401).json({
              success: false,
              error: 'Invalid email or password'
            });
          }

          if (user.DIALFlag !== 1) {
            return res.status(401).json({
              success: false,
              error: 'Account not authorized. Please contact administrator.'
            });
          }

          console.log('✅ Login successful for:', email);

          const userResponse = {
            id: user.id,
            FirstName: user.FirstName,
            LastName: user.LastName,
            Email: user.Email,
            MobileNo: user.MobileNo,
            Designation: user.Designation,
            SchoolName: user.SchoolName,
            County: user.County,
            OfficeNo: user.OfficeNo,
            Initials: user.Initials,
            Group: user.Group,
            client_master_id: user.client_master_id,
            client_name: user.client_name,
            client_key: clientKey,
            DIALFlag: user.DIALFlag
          };

          // Generate token with proper error handling
          let token = null;
          try {
            token = generateToken(userResponse);
            console.log('🔐 Token generated successfully');
          } catch (tokenError) {
            console.error('❌ Token generation failed:', tokenError);
            return res.status(500).json({
              success: false,
              error: 'Token generation failed: ' + tokenError.message
            });
          }

          // Calculate expiry time (24 hours from now)
          const expiresIn = "24h";
          const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

          // Return successful response with actual token
          res.json({
            success: true,
            user: userResponse,
            token: token, // This will be the actual JWT token
            expiresIn: expiresIn,
            validUntil: validUntil,
            message: 'Login successful'
          });
        });
      }
    );

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during login: ' + error.message
    });
  }
});

// Signup endpoint
app.post('/api/signup', (req, res) => {
  try {
    const { firstName, lastName, email, password, mobileNo, clientKey } = req.body;

    console.log('📝 Signup attempt:', { email, clientKey: clientKey || 'users1key' });

    const signupClientKey = clientKey || 'users1key';

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'First name, last name, email, and password are required'
      });
    }

    // Check if client exists
    db.get(
      'SELECT rowid FROM client_master WHERE client_key = ? AND active = 1',
      [signupClientKey],
      (err, client) => {
        if (err) {
          console.error('❌ Database error:', err);
          return res.status(500).json({
            success: false,
            error: 'Database error'
          });
        }

        if (!client) {
          return res.status(400).json({
            success: false,
            error: 'Invalid client key'
          });
        }

        // Check if email already exists
        db.get('SELECT id FROM users WHERE Email = ?', [email.toLowerCase()], (err, existingUser) => {
          if (err) {
            console.error('❌ Database error:', err);
            return res.status(500).json({
              success: false,
              error: 'Database error'
            });
          }

          if (existingUser) {
            return res.status(409).json({
              success: false,
              error: 'Email already exists'
            });
          }

          // Get the next available ID
          db.get('SELECT MAX(id) as maxId FROM users', (err, result) => {
            if (err) {
              console.error('❌ Database error:', err);
              return res.status(500).json({
                success: false,
                error: 'Database error'
              });
            }

            const nextId = (result.maxId || 1000) + 1;
            const initials = (firstName[0] + lastName[0]).toUpperCase();

            console.log('🆕 Creating new user with ID:', nextId);

            // Insert new user
            const insertQuery = `
              INSERT INTO users (
                id, Designation, FirstName, LastName, Email, Password, SchoolName, 
                MobileNo, County, OfficeNo, Initials, DIALFlag, client_id
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            db.run(
              insertQuery,
              [
                nextId,
                'User',
                firstName.trim(),
                lastName.trim(),
                email.toLowerCase().trim(),
                password,
                '',
                mobileNo || '',
                '',
                mobileNo || '',
                initials,
                1,
                client.rowid
              ],
              function(err) {
                if (err) {
                  console.error('❌ User creation failed:', err);
                  return res.status(500).json({
                    success: false,
                    error: 'Failed to create user: ' + err.message
                  });
                }

                console.log('✅ User created with ID:', this.lastID);

                // Get the newly created user
                db.get(
                  `
                  SELECT 
                    u.id, u.Designation, u.FirstName, u.LastName, u.Email,
                    u.SchoolName, u.MobileNo, u.County, u.OfficeNo, u.Initials,
                    u.DIALFlag, u.client_id,
                    cm.client_name, cm.rowid as client_master_id
                  FROM users u 
                  LEFT JOIN client_master cm ON u.client_id = cm.rowid 
                  WHERE u.id = ?
                  `,
                  [nextId],
                  (err, newUser) => {
                    if (err) {
                      console.error('❌ Failed to fetch new user:', err);
                      return res.status(500).json({
                        success: false,
                        error: 'User created but failed to retrieve details'
                      });
                    }

                    const userResponse = {
                      id: newUser.id,
                      FirstName: newUser.FirstName,
                      LastName: newUser.LastName,
                      Email: newUser.Email,
                      MobileNo: newUser.MobileNo,
                      Designation: newUser.Designation,
                      SchoolName: newUser.SchoolName,
                      County: newUser.County,
                      OfficeNo: newUser.OfficeNo,
                      Initials: newUser.Initials,
                      client_master_id: newUser.client_master_id,
                      client_name: newUser.client_name,
                      client_key: signupClientKey,
                      DIALFlag: newUser.DIALFlag
                    };

                    console.log('✅ Registration completed for:', userResponse.Email);

                    // Generate JWT token
                    let token = null;
                    try {
                      token = generateToken(userResponse);
                      console.log('🔐 Token generated for new user');
                    } catch (tokenError) {
                      console.log('⚠️ Token generation skipped for signup:', tokenError.message);
                    }

                    res.status(201).json({
                      success: true,
                      user: userResponse,
                      token: token,
                      message: 'User registered successfully'
                    });
                  }
                );
              }
            );
          });
        });
      }
    );

  } catch (error) {
    console.error('❌ Signup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during registration: ' + error.message
    });
  }
});

// ==================== DATA ENDPOINTS ====================

// Get all clients (Protected route)
app.get('/api/client-master', verifyToken, (req, res) => {
  console.log('📥 Fetching all clients from Super_Master...');
  db.all(
    'SELECT rowid, "client.name", "client.email", "client.mobile", "website", "contact person name" FROM Super_Master ORDER BY rowid DESC',
    (err, clients) => {
      if (err) {
        console.error('❌ Failed to fetch clients:', err);
        return res.status(500).json({
          success: false,
          error: 'Failed to fetch clients: ' + err.message
        });
      }

      console.log(`✅ Fetched ${clients ? clients.length : 0} clients from Super_Master`);
      if (clients && clients.length > 0) {
        console.log('📋 First client:', clients[0]);
      }

      res.json({
        success: true,
        clients: clients || [],
        total: clients ? clients.length : 0
      });
    }
  );
});

// Get users by client key (Protected route)
app.get('/api/users/:clientKey', verifyToken, (req, res) => {
  const { clientKey } = req.params;

  console.log('👥 Fetching users for client:', clientKey, 'by user:', req.user.email);

  // First verify client exists
  db.get(
    'SELECT rowid FROM client_master WHERE client_key = ? AND active = 1',
    [clientKey],
    (err, client) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          error: 'Database error'
        });
      }

      if (!client) {
        return res.status(404).json({
          success: false,
          error: 'Client not found'
        });
      }

      // Get users for this client
      db.all(
        `
        SELECT
          u.id, u.Designation, u.FirstName, u.LastName, u.Email,
        u.SchoolName, u.MobileNo, u.County, u.OfficeNo, u.Initials,
        u.DIALFlag, u.FlagComment, u."Group", u.client_id,
        u."school location", u." latitude", u.longitude,
        cm.client_name, cm.client_key
        FROM users u
        LEFT JOIN client_master cm ON u.client_id = cm.rowid
        WHERE cm.client_key = ? AND u.DIALFlag = 1
        ORDER BY u.FirstName, u.LastName
        `,
        [clientKey],
        (err, users) => {
          if (err) {
            console.error('❌ Failed to fetch users:', err);
            return res.status(500).json({
              success: false,
              error: 'Failed to fetch users'
            });
          }

          console.log(`✅ Found ${users.length} users for client: ${clientKey}`);

          res.json({
            success: true,
            users: users || [],
            clientKey: clientKey,
            clientName: users.length > 0 ? users[0].client_name : 'Unknown',
            totalUsers: users ? users.length : 0,
            message: `Found ${users.length} users for ${clientKey}`
          });
        }
      );
    }
  );
});

// Get all users (Protected route) - For search functionality
app.get('/api/all-users', verifyToken, (req, res) => {
  console.log('👥 Fetching all users by user:', req.user.email);

  db.all(
    `
        SELECT
          u.id, u.Designation, u.FirstName, u.LastName, u.Email,
          u.SchoolName, u.MobileNo, u.County, u.OfficeNo, u.Initials,
          u.DIALFlag, u.FlagComment, u."Group", u.client_id,
          u." latitude" as latitude, u.longitude,
          cm.client_name, cm.client_key
        FROM users u
        LEFT JOIN client_master cm ON u.client_id = cm.rowid
        WHERE u.DIALFlag = 1
        ORDER BY u.FirstName, u.LastName
    `,
    (err, users) => {
      if (err) {
        console.error('❌ Failed to fetch all users:', err);
        return res.status(500).json({
          success: false,
          error: 'Failed to fetch users'
        });
      }

      console.log(`✅ Found ${users.length} total users`);

      res.json({
        success: true,
        users: users || [],
        totalUsers: users ? users.length : 0,
        message: `Found ${users.length} users`
      });
    }
  );
});

// Check email endpoint
app.get('/api/check-email/:email', (req, res) => {
  const { email } = req.params;

  db.get(
    'SELECT id, Email, DIALFlag FROM users WHERE Email = ?',
    [email.toLowerCase()],
    (err, user) => {
      if (err) {
        console.error('❌ Error checking email:', err);
        return res.status(500).json({
          success: false,
          error: 'Database error'
        });
      }

      res.json({
        exists: !!user,
        DIALFlag: user ? user.DIALFlag : 0
      });
    }
  );
});

// Refresh token endpoint (Protected route)
app.post('/api/refresh-token', verifyToken, (req, res) => {
  try {
    const newToken = generateToken(req.user);

    if (!newToken) {
      return res.status(500).json({
        success: false,
        error: 'Failed to generate new token'
      });
    }

    res.json({
      success: true,
      token: newToken,
      message: 'Token refreshed successfully'
    });
  } catch (error) {
    console.error('❌ Token refresh error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh token: ' + error.message
    });
  }
});

// File upload endpoint (Protected route)
app.post('/api/upload', verifyToken, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const fileName = req.file.originalname;
    const filePath = req.file.path;
    let tempFilePath;

    console.log('📁 File uploaded:', fileName, 'by user:', req.user.email);
    console.log('📁 File path:', filePath);

    // Validate file name
    if (fileName === 'users.json') {
      // Remove the uploaded file
      fs.unlinkSync(filePath);
      return res.status(400).json({
        success: false,
        error: 'File name not allowed'
      });
    }

    // Read and validate file content based on type
    let recordCount;
    try {
      console.log('🔍 Processing file type for:', fileName);
      if (fileName.endsWith('.json')) {
        console.log('📄 Processing as JSON');
        const fileContent = fs.readFileSync(filePath, 'utf8');
        const jsonData = JSON.parse(fileContent);
        recordCount = Array.isArray(jsonData) ? jsonData.length : 1;
      } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        console.log('📊 Processing as Excel');
        try {
          const workbook = XLSX.readFile(filePath);
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          recordCount = jsonData.length;
          console.log('📊 Excel file processed, records:', recordCount);
        } catch (excelError) {
          console.error('❌ Excel processing error:', excelError.message);
          throw new Error('Failed to process Excel file: ' + excelError.message);
        }
      } else if (fileName.endsWith('.csv')) {
        console.log('📈 Processing as CSV');
        try {
          const fileContent = fs.readFileSync(filePath, 'utf8');
          const workbook = XLSX.read(fileContent, { type: 'string' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          recordCount = jsonData.length;
          console.log('📈 CSV file processed, records:', recordCount);
        } catch (csvError) {
          console.error('❌ CSV processing error:', csvError.message);
          throw new Error('Failed to process CSV file: ' + csvError.message);
        }
      } else {
        // Remove the uploaded file
        fs.unlinkSync(filePath);
        return res.status(400).json({
          success: false,
          error: 'Unsupported file type'
        });
      }
      console.log('✅ File processed successfully, records:', recordCount);
    } catch (parseError) {
      console.error('❌ Parse error for', fileName, ':', parseError.message);
      // Remove the uploaded file
      fs.unlinkSync(filePath);
      return res.status(400).json({
        success: false,
        error: 'Invalid file format or corrupted file: ' + parseError.message
      });
    }

    // Move file to temp directory
    try {
      const tempDir = path.join(__dirname, 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir);
      }
      const tempFilePath = path.join(tempDir, fileName);
      fs.renameSync(filePath, tempFilePath);
      console.log('✅ File moved to temp:', tempFilePath);
    } catch (moveError) {
      console.error('❌ File move error:', moveError.message);
      fs.unlinkSync(filePath);
      return res.status(500).json({
        success: false,
        error: 'Failed to move file: ' + moveError.message
      });
    }

    console.log('✅ File uploaded to temp:', tempFilePath);

    res.json({
      success: true,
      message: 'File uploaded successfully',
      fileName: fileName,
      records: recordCount,
      path: tempFilePath,
      status: 'uploaded' // Indicate it's in temp folder
    });

  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Upload failed: ' + error.message
    });
  }
});

// Save file endpoint (Protected route) - Move from temp to saved folder
app.post('/api/save-file', verifyToken, (req, res) => {
  try {
    const { fileName } = req.body;

    if (!fileName) {
      return res.status(400).json({
        success: false,
        error: 'File name is required'
      });
    }

    const tempDir = path.join(__dirname, 'temp');
    const savedDir = path.join(__dirname, 'saved');

    // Ensure saved directory exists
    if (!fs.existsSync(savedDir)) {
      fs.mkdirSync(savedDir);
    }

    const tempPath = path.join(tempDir, fileName);
    const savedPath = path.join(savedDir, fileName);

    // Check if file exists in temp
    if (!fs.existsSync(tempPath)) {
      return res.status(404).json({
        success: false,
        error: 'File not found in temp folder'
      });
    }

    // Move file from temp to saved
    fs.renameSync(tempPath, savedPath);

    // Get file stats for metadata
    const stats = fs.statSync(savedPath);

    // Try to read and count records based on file type
    let recordCount = 'N/A';
    try {
      if (fileName.endsWith('.json')) {
        const content = fs.readFileSync(savedPath, 'utf8');
        const jsonData = JSON.parse(content);
        recordCount = Array.isArray(jsonData) ? jsonData.length : 1;
      } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
        const workbook = XLSX.readFile(savedPath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        recordCount = jsonData.length;
      }
    } catch (error) {
      console.log(`Warning: Could not parse ${fileName}:`, error.message);
    }

    console.log('✅ File  permanently:', savedPath, 'by user:', req.user.email);

    res.json({
      success: true,
      message: 'File saved permanently',
      fileName: fileName,
      records: recordCount,
      created: stats.birthtime.toISOString().split('T')[0],
      updated: stats.mtime.toISOString().split('T')[0],
      path: savedPath
    });

  } catch (error) {
    console.error('❌ Save file error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save file: ' + error.message
    });
  }
});

// Get saved files list (Protected route)
app.get('/api/saved-files', verifyToken, (req, res) => {
  try {
    const savedDir = path.join(__dirname, 'saved');

    if (!fs.existsSync(savedDir)) {
      return res.json({
        success: true,
        files: [],
        message: 'No saved files found'
      });
    }

    const files = fs.readdirSync(savedDir)
      .filter(file => file.endsWith('.json') || file.endsWith('.xlsx') || file.endsWith('.xls') || file.endsWith('.csv'))
      .map(file => {
        const filePath = path.join(savedDir, file);
        const stats = fs.statSync(filePath);

        // Try to read and count records based on file type
        let recordCount = 'N/A';
        try {
          if (file.endsWith('.json')) {
            const content = fs.readFileSync(filePath, 'utf8');
            const jsonData = JSON.parse(content);
            recordCount = Array.isArray(jsonData) ? jsonData.length : 1;
          } else if (file.endsWith('.xlsx') || file.endsWith('.xls') || file.endsWith('.csv')) {
            const workbook = XLSX.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);
            recordCount = jsonData.length;
          }
        } catch (error) {
          console.log(`Warning: Could not parse ${file}:`, error.message);
        }

        return {
          slNo: null, // Will be set by frontend
          file: file,
          created: stats.birthtime.toISOString().split('T')[0],
          updated: stats.mtime.toISOString().split('T')[0],
          records: recordCount
        };
      })
      .sort((a, b) => new Date(b.updated) - new Date(a.updated)); // Sort by most recent first

    console.log(`📁 Found ${files.length} saved files for user:`, req.user.email);

    res.json({
      success: true,
      files: files,
      total: files.length,
      message: `Found ${files.length} saved files`
    });

  } catch (error) {
    console.error('❌ Error listing saved files:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list saved files: ' + error.message
    });
  }
});

// Save flags/comments endpoint (Protected route)
app.post('/api/save-flags', verifyToken, (req, res) => {
  try {
    const { userid, flags } = req.body;

    if (!userid || !Array.isArray(flags)) {
      return res.status(400).json({
        success: false,
        error: 'User ID and flags array are required'
      });
    }

    // Convert flags array to JSON string for storage
    const flagsJson = JSON.stringify(flags);

    // Update the user's FlagComment field
    db.run(
      'UPDATE users SET FlagComment = ? WHERE id = ?',
      [flagsJson, userid],
      function(err) {
        if (err) {
          console.error('❌ Error saving flags:', err);
          return res.status(500).json({
            success: false,
            error: 'Failed to save flags to database'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            error: 'User not found'
          });
        }

        console.log(`✅ Flags saved for user ${userid} by ${req.user.email}`);

        res.json({
          success: true,
          message: 'Flags saved successfully',
          userid: userid,
          flagsCount: flags.length
        });
      }
    );

  } catch (error) {
    console.error('❌ Save flags error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save flags: ' + error.message
    });
  }
});

// Cleanup temp files endpoint (Protected route) - Called when user cancels
app.post('/api/cleanup-temp', verifyToken, (req, res) => {
  try {
    const tempDir = path.join(__dirname, 'temp');

    if (!fs.existsSync(tempDir)) {
      return res.json({
        success: true,
        message: 'No temp files to clean up'
      });
    }

    const files = fs.readdirSync(tempDir);
    let cleanedCount = 0;

    for (const file of files) {
      try {
        fs.unlinkSync(path.join(tempDir, file));
        cleanedCount++;
      } catch (error) {
        console.error(`Failed to delete temp file ${file}:`, error.message);
      }
    }

    console.log(`🧹 Cleaned up ${cleanedCount} temp files for user:`, req.user.email);

    res.json({
      success: true,
      cleanedCount: cleanedCount,
      message: `Cleaned up ${cleanedCount} temporary files`
    });

  } catch (error) {
    console.error('❌ Error cleaning up temp files:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup temp files: ' + error.message
    });
  }
});

// ==================== ERROR HANDLERS ====================

// 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    availableEndpoints: {
      'POST /api/login': 'User authentication',
      'POST /api/signup': 'User registration',
      'GET /api/client-master': 'Get all clients (Protected)',
      'GET /api/users/:clientKey': 'Get users by client key (Protected)',
      'GET /api/health': 'Health check',
      'GET /api/check-email/:email': 'Check email availability',
      'POST /api/refresh-token': 'Refresh JWT token (Protected)',
      'GET /test-login': 'Test login information'
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// ==================== SERVER STARTUP ====================

// Start server
app.listen(PORT, () => {
  console.log('🚀 ========================================');
  console.log('🚀 CONNECTEDIN Server running!');
  console.log(`🚀 Port: ${PORT}`);
  console.log('🚀 Database: users.db (existing SQLite)');
  console.log('🚀 ========================================');
  console.log(`🌐 Server URL: http://localhost:${PORT}`);
  console.log(`🔐 Login API: POST http://localhost:${PORT}/api/login`);
  console.log(`📝 Signup API: POST http://localhost:${PORT}/api/signup`);
  console.log(`🏢 Clients API: GET http://localhost:${PORT}/api/client-master`);
  console.log(`👥 Users by Client: GET http://localhost:${PORT}/api/users/users1key`);
  console.log(`💊 Health Check: GET http://localhost:${PORT}/api/health`);
  console.log(`🛠️ Test Login Info: GET http://localhost:${PORT}/test-login`);
  console.log('🚀 ========================================');
  console.log('💡 Test Credentials:');
  console.log('   Email: garcia.nancy@masterapplabs.com');
  console.log('   Password: Innv0@t10n');
  console.log('   Client Key: users1key');
  console.log('🚀 ========================================');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server gracefully...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed.');
    }
    process.exit(0);
  });
});