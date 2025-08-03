# 🌸 Beauty Booking Platform

A full-stack web application for booking beauty services with real-time features, built with React.js and Node.js.

![Beauty Booking Platform](https://img.shields.io/badge/Status-Active-brightgreen)
![React](https://img.shields.io/badge/React-18.x-blue)
![Node.js](https://img.shields.io/badge/Node.js-22.x-green)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green)
![Stripe](https://img.shields.io/badge/Stripe-Payments-purple)

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## ✨ Features

- **👤 User Authentication**: Secure JWT-based authentication for customers and beauty professionals
- **💄 Service Management**: Beauty professionals can create, update, and manage their services
- **📅 Booking System**: Real-time appointment scheduling and management
- **💳 Payment Integration**: Secure payment processing with Stripe
- **🔔 Real-time Notifications**: Live updates using Socket.io
- **📱 Responsive Design**: Mobile-friendly interface
- **🖼️ Image Uploads**: Profile pictures and service photos with Cloudinary
- **📧 Email Notifications**: Automated email confirmations
- **🔒 Role-based Access**: Different dashboards for customers and professionals

## 🛠️ Tech Stack

### Frontend
- **React.js** - User interface library
- **Redux** - State management
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Socket.io Client** - Real-time communication
- **Stripe React** - Payment components

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database with Mongoose ODM
- **JWT** - Authentication tokens
- **Socket.io** - Real-time features
- **Stripe** - Payment processing
- **Multer** - File upload handling
- **Nodemailer** - Email service
- **bcryptjs** - Password hashing

### Infrastructure
- **MongoDB Atlas** - Cloud database
- **Cloudinary** - Image storage and optimization
- **Docker** - Containerization support

## 📋 Prerequisites

Before running this application, make sure you have:

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **MongoDB Atlas** account
- **Stripe** account (for payments)
- **Gmail** account (for email notifications)

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/rogerlu1988/Beauty-Booking-Platform.git
cd Beauty-Booking-Platform
```

### 2. Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

## 🔧 Environment Setup

### 🔒 IMPORTANT SECURITY SETUP

1. **Copy the example environment files:**
   ```bash
   # Server environment
   cp server/.env.example server/.env
   
   # Client environment
   cp client/.env.example client/.env
   ```

2. **Update `server/.env` with your actual values:**

   ```bash
   # MongoDB Connection
   MONGO_URI=your_mongodb_atlas_connection_string
   
   # JWT Secret (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
   JWT_SECRET=your_super_secret_jwt_key
   
   # Stripe Configuration
   STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
   
   # Email Configuration
   EMAIL=your_email@gmail.com
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_gmail_app_password
   
   # Admin Details
   ADMIN_FIRST_NAME=Your_First_Name
   ADMIN_LAST_NAME=Your_Last_Name
   ```

3. **Update `client/.env` with your actual values:**

   ```bash
   # API Configuration
   REACT_APP_API_URL=http://localhost:5001/api
   REACT_APP_SOCKET_URL=http://localhost:5001
   
   # Stripe Configuration
   REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
   ```

### 🔑 Getting Your API Keys

#### MongoDB Atlas:
1. Create account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a cluster and get your connection string
3. Replace `<username>`, `<password>`, and `<cluster-url>` in the connection string

#### Stripe:
1. Create account at [Stripe](https://stripe.com)
2. Go to **Developers** → **API Keys**
3. Copy your **Publishable key** (pk_test_...) and **Secret key** (sk_test_...)

#### Gmail App Password:
1. Enable 2-factor authentication on your Gmail account
2. Go to **Google Account** → **Security** → **App passwords**
3. Generate an app password for "Mail"

## 🏃‍♂️ Running the Application

### 1. Generate Project Structure

```bash
# Generate server files
cd server
npm run setup

# Generate client Redux actions
cd ../client
npm run setup
```

### 2. Start the Development Servers

**Terminal 1 - Backend Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend Client:**
```bash
cd client
npm run dev
```

### 3. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5001/api

## 📚 API Documentation

### Authentication Endpoints
```
POST /api/auth/register    - Register new user
POST /api/auth/login       - User login
GET  /api/auth/me          - Get current user
PUT  /api/auth/updatedetails - Update user details
PUT  /api/auth/updatepassword - Update password
```

### Services Endpoints
```
GET    /api/services           - Get all services
POST   /api/services           - Create service (Professional only)
GET    /api/services/:id       - Get single service
PUT    /api/services/:id       - Update service
DELETE /api/services/:id       - Delete service
GET    /api/services/professional/:id - Get services by professional
```

### Bookings Endpoints
```
GET    /api/bookings           - Get user bookings
POST   /api/bookings           - Create booking
GET    /api/bookings/:id       - Get single booking
PUT    /api/bookings/:id       - Update booking
DELETE /api/bookings/:id       - Cancel booking
```

### Payments Endpoints
```
POST /api/payments/create-payment-intent - Create payment intent
POST /api/payments/confirm               - Confirm payment
GET  /api/payments/:id                   - Get payment details
```

## 📁 Project Structure

```
Beauty-Booking-Platform/
├── client/                     # React frontend
│   ├── public/                 # Static files
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   ├── pages/             # Page components
│   │   ├── redux/             # Redux store, actions, reducers
│   │   ├── utils/             # Utility functions
│   │   └── App.js             # Main app component
│   ├── package.json           # Frontend dependencies
│   └── .env.example           # Environment template
├── server/                     # Node.js backend
│   ├── controllers/           # Route controllers
│   ├── middleware/            # Custom middleware
│   ├── models/               # Database models
│   ├── routes/               # API routes
│   ├── utils/                # Utility functions
│   ├── server.js             # Main server file
│   ├── package.json          # Backend dependencies
│   └── .env.example          # Environment template
├── .gitignore                # Git ignore rules
└── README.md                 # This file
```

## 🧪 Testing

### Test Payment Cards (Stripe Test Mode)
```
Card Number: 4242 4242 4242 4242
Expiry: Any future date
CVC: Any 3 digits
ZIP: Any 5 digits
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Roger Lu**
- GitHub: [@rogerlu1988](https://github.com/rogerlu1988)
- Email: karyneRogerLu@gmail.com

## 🙏 Acknowledgments

- [React.js](https://reactjs.org/) - Frontend framework
- [Node.js](https://nodejs.org/) - Backend runtime
- [MongoDB](https://www.mongodb.com/) - Database
- [Stripe](https://stripe.com/) - Payment processing
- [Socket.io](https://socket.io/) - Real-time communication

## 📞 Support

If you have any questions or need help setting up the project, please:

1. Check the [Issues](https://github.com/rogerlu1988/Beauty-Booking-Platform/issues) page
2. Create a new issue if your problem isn't already listed
3. Provide detailed information about your setup and the error you're encountering

---

⭐ **Star this repository if you found it helpful!** ⭐
