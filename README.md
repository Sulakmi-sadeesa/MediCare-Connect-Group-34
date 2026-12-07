
# MediCare Connect – Group 34

Smart Healthcare Management System with Unified QR-Based Patient Journey Tracking and Analytics.

![Project Status](https://img.shields.io/badge/Project-Completed-brightgreen)
![Deployment](https://img.shields.io/badge/Deployment-Live-success)
![Group](https://img.shields.io/badge/Group-34-blue)
![Frontend](https://img.shields.io/badge/Frontend-Vercel-black)
![Backend](https://img.shields.io/badge/Backend-Railway-purple)

## Live Website Links

The MediCare Connect system is deployed online and can be accessed using the following links.

| Website | Live Link |
|---|---|
| Patient Website | [Visit Patient Website](https://medicare-connect-patient.vercel.app) |
| Staff Website | [Visit Staff Website](https://medicare-connect-staff.vercel.app) |

Both websites are hosted on Vercel and connected to the cloud-hosted backend and centralized database on Railway.

## Project Overview

MediCare Connect is a web-based healthcare management system designed to connect patients, healthcare professionals, receptionists, administrators, and other healthcare departments through a centralized digital platform.

The system aims to improve healthcare service efficiency, reduce manual paperwork, simplify appointment management, and provide secure access to patient information through QR-based identification.

The platform also includes an AI-powered healthcare assistant to support patients with general healthcare-related questions.

- **Project Name:** MediCare Connect
- **Project Group:** Group 34
- **Project Client:** Wadduwa Clinic (Pvt) Ltd
- **Project Type:** Healthcare Management System
- **Project Status:** Completed

## Project Status

The MediCare Connect project has been completed and deployed online.

The project includes system design, frontend development, backend development, database integration, AI integration, cloud deployment, quality assurance testing, and final project documentation.

Both local and cloud-based environments are supported.

## Project Objectives

- Digitize healthcare management processes.
- Reduce manual paperwork and administrative workload.
- Simplify patient registration and appointment booking.
- Improve communication between healthcare departments.
- Provide secure access to patient medical information.
- Introduce QR-based patient identification.
- Support healthcare management through reports and analytics.
- Provide AI-assisted healthcare information.

## System Architecture

The MediCare Connect system consists of the following components:

1. Patient Website
2. Staff Website
3. Spring Boot Backend
4. Centralized Database
5. Medi AI Assistant
6. QR-Based Patient Identification

The Patient Website and Staff Website communicate with the Spring Boot backend through REST APIs.

The backend manages authentication, business logic, database operations, and role-based access control.

The Medi AI Assistant operates through a separate Node.js backend connected to the Google Gemini API.

## User Roles

The system supports the following user roles:

- Patient
- Administrator
- Doctor
- Receptionist
- X-Ray Staff
- Scan Staff
- Pharmacy Staff

Each staff member has access to the functionalities associated with their assigned role.

## Patient Website Features

- Patient registration and login
- Email verification
- Forgot password and OTP verification
- View available doctors
- View healthcare services
- View doctor profiles
- Book appointments
- Cancel and reschedule appointments
- View appointment details
- View channel status
- Manage patient profile
- Change password
- Generate and display patient QR code
- View medical records
- View medical reports
- View prescriptions
- View payment details
- Access Medi AI Assistant

## Staff Website Features

### Administrator

- Administrator authentication
- Dashboard and analytics
- Manage patient accounts
- Manage doctor accounts
- Manage staff accounts
- Create role-based staff accounts
- Generate staff account credentials
- Manage healthcare departments
- View system reports
- View audit logs

### Doctor

- Doctor authentication
- View daily appointments
- Manage patient consultations
- View patient information
- Access patient medical records
- Create and manage prescriptions
- View patient queue
- Scan patient QR codes
- Manage doctor profile

### Receptionist

- Receptionist authentication
- Register new patients
- Manage patient appointments
- Manage patient queues
- Manage channel information
- Scan patient QR codes
- Access relevant patient information

### X-Ray Department

- X-ray dashboard
- Manage X-ray worklists
- Manage examinations
- Manage X-ray reports
- Scan patient QR codes
- Access relevant patient information

### Scan Department

- Scan dashboard
- Manage scan worklists
- Manage examinations
- Manage scan reports
- Scan patient QR codes
- Access relevant patient information

### Pharmacy

- Pharmacy dashboard
- View patient prescriptions
- Manage medicine dispensing
- Manage pharmacy workflows
- Scan patient QR codes
- Access relevant patient information

## QR-Based Patient Identification

Each registered patient is provided with a unique QR code.

Authorized healthcare staff can scan the patient's QR code to identify the patient and access relevant information according to their assigned role.

This functionality supports communication between healthcare departments and reduces the need for manual patient identification.

The QR code does not directly expose confidential patient medical information.

## Medi AI Assistant

Medi AI Assistant is an AI-powered healthcare assistant integrated into the Patient Website.

The assistant uses the Google Gemini API through a separate Node.js backend.

### Main Features

- Healthcare-related question answering
- General medical information
- Interactive chat interface
- AI-powered responses
- Voice input support

The AI assistant provides general healthcare information and is not intended to replace professional medical advice, diagnosis, or treatment.

## Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript

### Backend

- Java
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- REST APIs
- JWT Authentication
- Apache Maven

### AI Backend

- Node.js
- Express.js
- Google Gemini API

### Database

- MariaDB – Local Development
- MySQL – Cloud Deployment
- XAMPP
- Database Name: medicare_connect_db

### Email Services

- Brevo Email API
- Email Verification
- OTP-Based Password Recovery
- Staff Account Invitation Emails

### Cloud Deployment

- Vercel
- Railway
- Railway MySQL Database

### Development and Design Tools

- Visual Studio Code
- Git
- GitHub
- Figma
- Balsamiq
- Postman
- PowerShell
- Microsoft Excel

## Cloud Deployment

The MediCare Connect system uses cloud hosting to provide online access to both websites.

| Component | Hosting Platform |
|---|---|
| Patient Website | Vercel |
| Staff Website | Vercel |
| Spring Boot Backend | Railway |
| AI Backend | Railway |
| MySQL Database | Railway |

### Deployment URLs

- Patient Website:
  https://medicare-connect-patient.vercel.app

- Staff Website:
  https://medicare-connect-staff.vercel.app

- Spring Boot Backend:
  https://medicare-backend-production-6de5061e.up.railway.app

- AI Backend:
  https://cooperative-empathy-production-a3032df2.up.railway.app

## Project Structure

```text
MediCare-Connect-Group-34/
│
├── frontend/
│   ├── Patient_website/
│   └── Staff_website/
│
├── backend/
│
├── ai-backend/
│
├── Guide/
│
└── README.md
```

## Local Installation and Setup

### Prerequisites

Before running the project locally, ensure that the following software is installed:

- Java JDK 17 or later, compatible with the project
- Apache Maven
- Node.js
- npm
- XAMPP
- Git
- Visual Studio Code
- Live Server Extension

### Step 1 – Clone the Repository

Open the terminal and execute:

```bash
git clone https://github.com/Sulakmi-sadeesa/MediCare-Connect-Group-34.git
```

Navigate to the project folder:

```bash
cd MediCare-Connect-Group-34
```

### Step 2 – Configure the Database

1. Open the XAMPP Control Panel.
2. Start MySQL.
3. Open phpMyAdmin.
4. Create the required database.

```sql
CREATE DATABASE medicare_connect_db;
```

Configure the database connection using the required environment variables.

### Step 3 – Run the Spring Boot Backend

Open a PowerShell terminal in Visual Studio Code.

Navigate to the backend folder:

```powershell
cd backend
```

Run the automated backend startup script:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-backend.ps1
```

Alternatively, configure the required environment variables and execute:

```powershell
mvn spring-boot:run
```

Wait until the following message appears:

```text
Started MedicareConnectApplication
```

Local Backend URL:

```text
http://localhost:8080
```

### Step 4 – Run the AI Backend

Open a separate terminal from the project root.

Navigate to the AI backend folder:

```powershell
cd ai-backend
```

Install the required dependencies:

```powershell
npm install
```

Configure the Gemini API key:

```powershell
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

Start the AI backend:

```powershell
npm start
```

Local AI Backend URL:

```text
http://localhost:3000
```

### Step 5 – Run the Patient Website

Navigate to:

```text
frontend/Patient_website/src/
```

Open the `index.html` file using the Live Server extension in Visual Studio Code.

### Step 6 – Run the Staff Website

Navigate to:

```text
frontend/Staff_website/
```

Open the staff website entry page using the Live Server extension in Visual Studio Code.

Ensure that the frontend API configuration points to the correct backend URL.

## Configuration and Deployment Guides

Detailed installation, configuration, troubleshooting, and deployment instructions are available in the Guide folder.

| Guide | Link |
|---|---|
| Backend Setup Guide | [View Guide](Guide/How%20to%20run%20the%20backend%20in%20terminal.txt) |
| Terminal Commands Guide | [View Guide](Guide/Terminal%20Commands%20Guide.txt) |
| Vercel Deployment Guide | [View Guide](Guide/vercel_deploy.txt) |
| All Setup Guides | [Open Guide Folder](Guide/) |

## Environment Variables

The project uses environment variables to manage sensitive configuration values.

| Variable | Description |
|---|---|
| PORT | Backend server port |
| DB_URL | Database connection URL |
| DB_USER | Database username |
| DB_PASSWORD | Database password |
| JWT_SECRET | JWT authentication secret |
| PATIENT_ORIGIN | Patient Website origin |
| STAFF_ORIGIN | Staff Website origin |
| GEMINI_API_KEY | Google Gemini API key |

Additional environment variables are required for email services and other integrations.

Sensitive information such as database passwords, API keys, and JWT secrets must not be committed to the GitHub repository.

## Security Features

The system includes the following security mechanisms:

- JWT-based authentication
- BCrypt password hashing
- Role-based access control
- Email verification
- OTP-based password recovery
- Restricted access to patient information
- Protected backend API endpoints
- Environment-based configuration
- Cross-Origin Resource Sharing configuration

## Quality Assurance and Testing

Quality assurance testing was carried out as part of the project development and evaluation process.

The testing process covered both the Patient Website and Staff Website.

### Testing Areas

- User interface testing
- Functional testing
- Patient registration testing
- Authentication testing
- Appointment management testing
- Patient profile testing
- Staff account management testing
- QR code functionality testing
- Navigation testing
- Backend API testing
- Database connectivity testing
- Cloud deployment testing

Detailed test cases, actual results, test statuses, and remarks are maintained in the separate Quality Assurance Test Case Documents.

## Project Challenges

The main challenges encountered during project development included:

- Integrating multiple healthcare departments into a single system.
- Managing role-based access across different staff accounts.
- Connecting frontend applications with backend APIs.
- Configuring local and cloud databases.
- Integrating external email and OTP services.
- Integrating the AI assistant.
- Finding a suitable free payment gateway.
- Managing development and documentation within the available project timeline.

## Project Limitations

Although the project has been completed within its academic scope, the following limitations remain:

- Limited integration with a live payment gateway.
- AI assistant functionality depends on external API availability and usage limits.
- Email and OTP functionality depends on external email services.
- Internet connectivity is required to access the cloud-hosted system.
- Further clinical validation and security assessment are required before real-world healthcare use.

## Future Improvements

Potential future improvements include:

- Integration with a live payment gateway.
- Development of a dedicated mobile application.
- Advanced healthcare analytics.
- Enhanced patient journey tracking.
- Automated appointment reminders.
- Improved database backup and recovery.
- Automated testing.
- Further security and performance improvements.

## Project Documentation

The project documentation includes:

- Project Proposal
- Software Requirements Specification (SRS)
- Use Case Diagrams
- Entity Relationship Diagrams
- Class Diagrams
- Activity Diagrams
- System Architecture Diagrams
- UI/UX Designs
- Progress Review Report
- Progress Review Presentation
- Monthly Retrospectives
- Quality Assurance Test Case Documents
- Final Project Report
- Final Project Presentation
- Project Demonstration Video

## Version Control

Git and GitHub were used throughout the project development process to manage source code, track changes, maintain individual development branches, and support team collaboration.

GitHub Repository:

https://github.com/Sulakmi-sadeesa/MediCare-Connect-Group-34

## Development Team

**Group 34**

- Tharusha Dilshan
- Sohan Achintha
- Sulakmi Sadeesa

## Project Client

**Wadduwa Clinic (Pvt) Ltd**

## Acknowledgement

We would like to express our sincere gratitude to our project supervisor, project client, and everyone who provided guidance, feedback, and support throughout the development of MediCare Connect.

Their valuable contributions helped us successfully complete the project.

## Conclusion

MediCare Connect provides a centralized digital healthcare management platform that connects patients and healthcare professionals through modern web technologies.

The project combines appointment management, patient information management, QR-based identification, healthcare department workflows, and AI-assisted healthcare information within a unified system.

The project has been completed and deployed online, demonstrating the application of software engineering principles to healthcare management.

---

**MediCare Connect**

Connecting Patients and Healthcare Professionals Through Technology.

**Developed by Group 34 | 2026**
