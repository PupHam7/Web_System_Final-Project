# Web_System_Final-Project

Name of the Program: BusLink

# BUS LINK – Passenger Registry & Management System

A web-based passenger management system developed for the BUS LINK Smart Bus Management System. It allows administrators to manage passenger records, monitor account information, and maintain passenger data through a centralized interface.

## About the Project

BUS LINK Passenger Registry & Management System is designed to simplify passenger record management. It provides administrators with tools to add, view, update, search, filter, and delete passenger information.

The system uses a web-based frontend connected to a backend API and a Supabase PostgreSQL database.

## Features

- *Dashboard Statistics* – Displays passenger statistics, including total passengers, active accounts, and passenger types.
- *Passenger Management (CRUD)* – Add, view, update, and delete passenger records.
- *Search Functionality* – Search passengers using their name, QR code, card number, student ID, or contact number.
- *Passenger Filtering* – Filter records by passenger type and account status.
- *Passenger Information* – View passenger details, including contact information, passenger type, QR code, card number, and balance.
- *Passenger Status Management* – Manage passenger account status.
- *Authentication* – Uses token-based authentication for administrator access.
- *Database Integration* – Stores passenger records in a Supabase PostgreSQL database.

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Web page structure |
| CSS3 | Interface styling |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API |
| Supabase | PostgreSQL database |
| Git & GitHub | Version control and project hosting |

## Project Structure

text
BUS-LINK/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── app.js
│   │
│   ├── pages/
│   │   └── PassengerPage.js
│   │
│   ├── components/
│   │   ├── Search.js
│   │   ├── StatusBadge.js
│   │   ├── ActionButton.js
│   │   ├── Toast.js
│   │   └── Modal.js
│   │
│   └── utils/
│       └── format.js
│
└── README.md

## Passenger Information

The system manages the following passenger information:

| Field | Description |
|---|---|
| Passenger ID | Unique passenger identifier |
| Full Name | Passenger's complete name |
| Contact Number | Passenger's contact information |
| Passenger Type | Regular or Student |
| QR Code | Generated passenger QR identifier |
| Card Number | Generated BUS LINK card identifier |
| Student ID | Student identification number |
| Enrollment Status | Student enrollment information |
| Balance | Passenger account balance |
| Account Status | Active, Inactive, or Blocked |
| Created At | Date the passenger record was created |

## Installation and Setup

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- [Git](https://git-scm.com/)
- A Supabase account
- A code editor such as Visual Studio Code

### 1. Clone the Repository

git clone YOUR_REPOSITORY_URL

### 2. Navigate to the Project Folder

cd BUS-LINK

### 3. Install Backend Dependencies

Navigate to your backend folder and install the required packages:

npm install

### 4. Configure Environment Variables

Create a .env file in your backend directory and configure the required environment variables.

env
PORT=5000
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key

Use the exact variable names required by your backend implementation. Never upload secret keys or passwords to GitHub.

### 5. Run the Backend

npm start

For development, if your project supports it:

npm run dev

### 6. Run the Frontend

Open index.html using a local development server, such as the VS Code Live Server extension.

Make sure the frontend API URL points to your running backend.

## API Configuration

The frontend communicates with the backend through a REST API.

Current configured API base URL:

text
https://buslinkapi.vercel.app/api

Passenger-related operations include:

| Method | Endpoint | Description |
|---|---|---|
| GET | /passengers | Retrieve passenger records |
| POST | /passengers | Add a passenger |
| PATCH | /passengers/:id | Update passenger information |
| DELETE | /passengers/:id | Delete a passenger |

## Security Notes

- Administrator access uses token-based authentication.
- API requests include an authorization token.
- Database credentials and secret keys should be stored in environment variables.
- Do not commit .env files or sensitive credentials to GitHub.

## Project Purpose

This project aims to provide a more organized and efficient way of managing passenger information for a smart bus transportation system.

It is developed as part of an academic project to apply web development, database management, and system integration concepts.

## Project Status

*Development Status:* In Progress

Some features and integrations may still be subject to testing and improvement.

## Documentation
<img width="1366" height="687" alt="image" src="https://github.com/user-attachments/assets/fcb4cefa-7a06-4ca4-b15a-0c960e0cd8d3" />


## Authors

Carl Francis A. Israel
Cydjian Aleca P. Ortinero
