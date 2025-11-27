# Test Credentials for Login

You can now login using any of the users from the `src/data/users.json` file. Here are some sample credentials:

## Sample Test Users:

### User 1:
- **Email:** hoover.stephen@sarahberghighschool.edu
- **Password:** hooverstephen174
- **Name:** Hoover Stephen
- **School:** Sarahberg High School

### User 2:
- **Email:** smith.jamie@juarezforthighschool.edu
- **Password:** smithjamie944
- **Name:** Smith Jamie
- **School:** Juarezfort High School

### User 3:
- **Email:** brown.erin@newjudithhighschool.edu
- **Password:** brownerin144
- **Name:** Brown Erin
- **School:** New Judith High School

### User 4:
- **Email:** avila.teresa@southpaulmouthhighschool.edu
- **Password:** avilateresa562
- **Name:** Avila Teresa
- **School:** South Paulmouth High School

### User 5:
- **Email:** martin.darryl@northamandahighschool.edu
- **Password:** martindarryl947
- **Name:** Martin Darryl
- **School:** North Amanda High School

## How to Test:

1. Start the application with `npm start`
2. Go to the login page
3. Use any of the email/password combinations above
4. You should be able to login successfully and access the dashboard
5. The search functionality will also work with all users from the JSON file

## Note:

- The application now loads user data from `src/data/users.json` instead of the hardcoded test data
- New user registration will still work, but the new users will only persist during the current session
- All 50+ users from the JSON file are available for login and search