# MediCare-Connect-Group-34

A modern, responsive healthcare platform for Medi House, giving patients easy access to doctors, appointments, reports, and AI assistance. Built with a **shared SQL database** alongside the Staff Website.


## 🎯 System Structure
    
   - **1. Patient Website** – Register (via Reception only), Doctors, Booking
   - **2. Staff** - Log in with ID

A modern, responsive healthcare platform for Medi House, giving patients easy access to doctors, appointments, reports, and AI assistance. Built with a **shared SQL database** alongside the Staff Website.

## 🎯 System Structure
- **Patient Website** – Register, Doctors, Booking
- **Staff Website** – Reception, Doctor, X-ray, Scan, Lab, Admin

## ⚙️ Functional Requirements

### Patient Website

* Patients can log in securely using their Patient ID and password.
* Reception staff can register new patients.
* The system generates a unique QR code for each registered patient.
* Patients can view available doctors, specializations, sessions, and consultation fees.
* Patients can view available healthcare services and service details.
* Patients can book, view, reschedule, and cancel appointments.
* Patients can view their appointment and channel status in real time.
* Patients can view and download medical reports.
* Patients can view prescriptions, medicines, dosage, duration, and instructions.
* Patients can view payment details and download receipts.
* Patients can view and update their profile information.
* Patients can change their account password.
* Patients can use the AI Assistant for general healthcare-related questions.
* Logged-in patients can receive personalized AI assistance based on authorized patient information.
* The system prevents public users from accessing personal medical information.

### Staff Website

* Staff members can log in according to their assigned roles.
* Reception staff can register and manage patients.
* Reception staff can search patient records and scan patient QR codes.
* Staff can manage appointments and patient queues.
* Doctors can view patient information, appointments, medical history, and prescriptions.
* Doctors can create and manage prescriptions.
* X-ray, Scan, and Lab staff can manage relevant medical reports.
* Admin staff can manage users, services, doctors, and system information.
* Pharmacy/inventory functions can manage medicines and stock.
* Billing functions can record and manage patient payments.
* All staff activities are connected to the shared SQL database.

### AI Assistant

* The system provides a public AI Assistant for general healthcare questions.
* The AI Assistant can provide personalized responses to authenticated patients.
* The AI Assistant can accept text input and voice input.
* The system restricts access to confidential patient information.

---

## 🔒 Non-Functional Requirements

* **Security:** Patient medical and personal information must be protected from unauthorized access.
* **Authentication:** Users must be authenticated before accessing protected information.
* **Privacy:** Personal medical data must only be accessible to authorized users.
* **Performance:** Pages and system functions should respond quickly under normal usage.
* **Availability:** The system should be available whenever patients and staff need to access it.
* **Reliability:** Patient, appointment, medical, payment, and inventory data should be stored accurately without data loss.
* **Usability:** The system should have a simple, intuitive, and user-friendly interface.
* **Responsiveness:** The website should work properly on mobile phones, tablets, laptops, and desktops.
* **Scalability:** The system should support increasing numbers of patients, staff, appointments, and medical records.
* **Maintainability:** The system should be modular and easy to update, maintain, and debug.
* **Compatibility:** The system should work correctly with commonly used modern web browsers.
* **Data Integrity:** The shared SQL database must maintain accurate and consistent data across the Patient and Staff Websites.
* **Accessibility:** The interface should be easy to use for users with different levels of technical knowledge.
* **Backup & Recovery:** Important system and patient data should be regularly backed up and recoverable in case of system failure.
* **AI Safety:** The AI Assistant should clearly distinguish general information from personalized medical information and should not expose confidential patient data.

## 🎨 Design
- Creative, user-friendly, comfortable UI
- Fully responsive (mobile + desktop)

## 🧑‍⚕️ Public Pages
- **Home** – Logo, nav, About, Services, Doctors, Departments, AI Assistant, Contact, Login, My QR. Hero: *"Your Health, Our Priority"* → View Doctors | Explore Services
- **About** – History, Mission/Vision, Facilities, Departments, Hours, Location, Contact
- **Doctors** – Photo, Name, Specialization, Department, Days, Time, Experience, View Profile
- **Doctor Profile** – Qualifications, Sessions, Consultation fee
- **Services** – General Consultation, Dental, Scanning, Laboratory
- **Service Details** – Types, Descriptions, Preparation, Hours, Location
- **Public AI Assistant** – Answers general questions; asks login for personal info

> ⚠️ Registration is done **only via Reception** — not on the website.

## 🔐 Patient Dashboard (After Login)
| Section | Contents |
|---|---|
| **Dashboard** | Welcome, Patient ID, QR access, Upcoming appointment, Channel status, Reports, Payments, AI shortcut |
| **My QR** | Large QR, Patient ID, Name, Status, Download, Instructions |
| **Appointments** | Tabs: Upcoming / Completed / Cancelled — View, Reschedule, Cancel |
| **Channel Status** | Your channel, Now serving, Patients ahead, Est. waiting time |
| **Medical Reports** | Lab, X-ray, Scan, Dental, Other — View / Download |
| **Prescriptions** | Doctor, Date, Diagnosis, Medicine, Dosage, Duration, Instructions |
| **Payments** | Service, Doctor, Date, Amount, Method, Status, Receipt |
| **Profile** | Personal info, Emergency contact, Edit, Change Password |
| **AI Assistant** | Chat, Voice input, Suggested questions, Personalized responses |

## 🔄 Navigation Flow
**Before Login:**
Home → About → Doctors → Services → Departments → Public AI → Contact

**After Login:**
Dashboard → My QR → Appointments → Channel Status → Reports → Prescriptions → Payments → Profile → AI Assistant

## 🛠️ Tech Stack
- **Frontend:** HTML, CSS, JS (or React/Next.js)
- **Backend:** Node.js / PHP / Python
- **Database:** MySQL / SQL Server (shared with Staff Website)

## 📱 Responsive
Optimized for both **mobile phones** and **laptops/desktops**.

> **Note:** Staff Website (Reception, Doctor, X-ray, Scan, Lab, Admin) is documented separately and shares the same SQL database. Website** – Reception, Doctor, X-ray, Scan, Lab, Admin
    
---
    
## 🎨 Design

- **Primary Color:** Dark Blue
- Creative, user-friendly, comfortable UI
- Fully responsive (mobile + desktop)
    
   ---
    
    ## 🧑‍⚕️ Public Pages
    
    1. **Home** – Logo, nav, About, Services, Doctors, Departments, AI Assistant, Contact, Login, My QR. Hero: *"Your Health, Our Priority"* → View Doctors | Explore Services
    2. **About** – History, Mission/Vision, Facilities, Departments, Hours, Location, Contact
    3. **Doctors** – Photo, Name, Specialization, Department, Days, Time, Experience, View Profile
    4. **Doctor Profile** – Qualifications, Sessions, Consultation fee
    5. **Services** – General Consultation, Dental, Scanning, Laboratory
    6. **Service Details** – Types, Descriptions, Preparation, Hours, Location
    7. **Public AI Assistant** – Answers general questions; asks login for personal info
    
  
    
    ---
    
    
    ## 🛠️ Tech Stack
    
    - **Frontend:** HTML, CSS, JS (or React/Next.js)
    - **Backend:** Node.js / PHP / Python
    - **Database:** MySQL / SQL Server (shared with Staff Website)
    
    ---
    
    ## 📱 Responsive
    
    Optimized for both **mobile phones** and **laptops/desktops**.
    
    ---
    
  
