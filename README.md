
# MediCare Connect – Group 34

Smart Healthcare Management System with Unified QR-Based Patient Journey Tracking and Analytics.

## Project Overview

MediCare Connect is a web-based healthcare management platform designed to connect patients, healthcare professionals, reception staff, administrators, and other clinic departments through a shared database.

The project aims to improve patient registration, appointment management, medical record access, prescriptions, laboratory services, pharmacy management, billing, and patient journey tracking.

Project Client: Wadduwa Clinic (Pvt) Ltd

Project Group: Group 34

## Project Status

Development is in progress.

Several core backend APIs have been implemented, but the complete system has not yet passed integration, security, performance, or acceptance testing.

Some planned modules remain incomplete.

## System Architecture

The system consists of:

1. Patient Website
2. Staff Website
3. Spring Boot Backend
4. Shared MariaDB Database
5. AI Assistant

Both websites communicate with the backend using REST APIs.

## Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript

### Backend

- Java
- Spring Boot
- Spring Security
- JWT Authentication
- Spring Data JPA
- Hibernate
- Maven

### Database

- MariaDB
- XAMPP
- Database: medicare_connect_db

### Development Tools

- Visual Studio Code
- Git and GitHub
- Figma
- Postman
- PowerShell

## User Roles

Current backend roles:

- PATIENT
- ADMIN
- RECEPTIONIST
- DOCTOR
- PHARMACIST

Planned additional department roles:

- LAB
- XRAY
- SCAN

Department-specific permissions and workflows are not yet fully implemented.

## Patient Registration

Patients can register directly through the Patient Website.

Reception staff can also assist with patient registration.

Public registration always creates a PATIENT account.

Users cannot select ADMIN or staff privileges through public registration.

A dedicated receptionist-assisted registration workflow is planned.

## Authentication

The backend uses JWT authentication.

Current login identifiers:

- Patient email
- Staff ID
- Staff email

Patient ID login is a planned requirement that still needs implementation.

Staff accounts must have an active staff profile to log in.

## Patient Website Requirements

- Patient registration
- Secure login
- View doctors and services
- Appointment booking
- Appointment cancellation
- Appointment rescheduling
- View appointment status
- View and update profile
- Change password
- View QR code
- View medical reports
- View prescriptions
- View payment details
- Download reports and receipts
- AI Assistant

Not all features listed above are fully implemented.

## Staff Website Requirements

- Staff authentication
- Patient registration and management
- QR verification
- Appointment management
- Doctor management
- Patient medical history
- Prescription management
- Laboratory workflows
- X-ray workflows
- Scan workflows
- Pharmacy management
- Inventory management
- Billing
- Reports and analytics
- Audit logs

Several department-specific backend workflows remain incomplete.

## QR Patient Tracking

The backend supports patient QR token generation.

Each patient QR token is associated with a patient database record.

An authorized staff QR verification endpoint has been implemented.

The complete patient journey tracking workflow across departments remains to be implemented.

The QR code must not directly expose confidential patient medical information.

## Backend Setup

### Requirements

- JDK 17 or later, compatible with the project
- Apache Maven
- XAMPP with MariaDB
- Visual Studio Code or another Java IDE

### Database Setup

Start MariaDB from XAMPP.

Create the database:

medicare_connect_db

Configure database credentials through environment variables if required.

### Backend Configuration

Open a PowerShell terminal in the backend folder.

Configure a development JWT secret:

```powershell
$env:JWT_SECRET = -join ((1..48) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
```

Do not commit the JWT secret to GitHub.

### Start Backend

```powershell
mvn spring-boot:run
```

Backend URL:

http://localhost:8080

## Authentication APIs

POST /api/auth/register

Registers a new patient account.

POST /api/auth/login

Authenticates patients and staff.

Request fields:

- identifier
- password

POST /api/auth/change-password

Allows authenticated users to change their passwords.

## Patient APIs

GET /api/patients/me

Retrieves the authenticated patient's profile.

PUT /api/patients/me

Updates the authenticated patient's profile, subject to the configured access rules.

## Appointment APIs

GET /api/appointments/me

Retrieves the patient's appointments.

POST /api/appointments

Creates an appointment.

PATCH /api/appointments/{id}/cancel

Cancels an appointment.

PATCH /api/appointments/{id}/reschedule

Reschedules an appointment.

Appointment concurrency protection and full doctor availability management remain incomplete.

## QR APIs

GET /api/qr/me

Retrieves the authenticated patient's QR token.

POST /api/staff/qr/verify

Allows authorized staff to verify a scanned QR token.

## Other APIs

The backend contains controllers for additional functions including:

- Doctors
- Staff
- Medical reports
- Prescriptions
- Payments
- Administration

Refer to the corresponding Java controllers for the exact endpoint contracts.

## Security

The system uses:

- BCrypt password hashing
- JWT authentication
- Role-based API authorization
- Restricted access to patient information
- Stateless API sessions

Additional security hardening and testing are required before production deployment.

## Known Missing or Incomplete Features

- Full QR patient journey tracking
- Department-specific access controls
- Patient ID login
- Doctor schedules and consultation fees
- Concurrency-safe appointment reservations
- Real-time patient queue management
- Medical report file upload and download
- Structured prescription medicine items
- Pharmacy inventory and dispensing
- Billing receipt generation
- Analytics APIs
- Audit logging
- Secure AI patient-context integration
- Database migration management
- Automated testing
- Backup and recovery procedures

## Testing Status

Previously completed manual checks include:

- Database connection
- Patient registration
- Patient login
- QR token generation
- QR token database persistence
- Unauthorized QR verification access

The complete backend has not yet passed end-to-end testing.

Newly implemented endpoints require further validation.

## Project Documentation

Project documentation includes:

- Project Proposal
- Software Requirements Specification
- Use Case Diagram
- Project Progress Report
- Progress Review Presentation

The final approved requirements should be used to confirm implementation scope.

## Development Team

Group 34


