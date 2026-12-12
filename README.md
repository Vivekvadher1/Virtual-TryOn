# Virtual AI Try-On Studio

An AI-powered fashion e-commerce platform that lets users virtually try on clothing using their own photos or AI-generated virtual models. It combines an online shopping experience with AI-based virtual garment visualization.

**Built with Next.js, TypeScript, Node.js, Express, MongoDB, Cloudinary, and OOTDiffusion.**

[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-black?logo=github)](https://github.com/Vivekvadher1/Virtual-TryOn)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Backend-green?logo=node.js)](https://nodejs.org/)

---

## Overview

Virtual AI Try-On Studio is a full-stack fashion e-commerce application designed to make online clothing shopping more interactive.

Users can explore a clothing catalog, select product sizes and colors, and visualize garments using AI-powered virtual try-on. They can upload a personal photo or select an AI virtual model to generate a preview of a selected garment.

The platform also includes shopping functionality, personalized product recommendations, wishlist management, order management, and an administrative dashboard.

The AI try-on system uses **OOTDiffusion**, integrated through the Gradio Client, to generate garment visualization results.

## Features

### AI Virtual Try-On

- Try on clothing using a personal photo.
- Choose an AI virtual model instead of uploading a personal photo.
- Select from male and female virtual model options.
- Generate AI-powered garment visualization using OOTDiffusion.
- Category-aware processing for different clothing types.
- Preview and download generated try-on results.
- View recent try-on activity and saved results.

### Clothing Catalog

- Browse clothing products across five categories:
  - Tops
  - Bottoms
  - Dresses
  - Outerwear
  - Ethnic Wear
- Search, filter, sort, and explore products.
- View detailed product information.
- Select available sizes and colors.
- Support multiple product color variants with individual images.
- Track inventory for color and size combinations.

### Shopping Experience

- Add products to the shopping cart.
- Manage product quantities and selected variants.
- Save products to a wishlist.
- Personalized product recommendations based on wishlist activity.
- AI outfit combination suggestions.
- Checkout with shipping information.
- Place and track orders.
- Order confirmation and order history.

### User Authentication

- User registration and login.
- JWT-based authentication.
- Protected user functionality.
- Authenticated personal-photo uploads.
- User-specific wishlist, cart, orders, and try-on history.

### Admin Dashboard

- Dedicated admin dashboard.
- Product creation, editing, and deletion.
- Product image management.
- User management and role management.
- Dashboard statistics.
- Order management and order-status updates.
- Protected administrative operations.

### Security and Upload Management

- Authentication middleware for protected routes.
- Role-based admin authorization.
- Admin-only product image uploads.
- Authenticated-user personal photo uploads.
- Restricted image formats: JPG, PNG, and WEBP.
- Upload size limits of 5 MB.
- Cloudinary image storage and temporary file cleanup.
- Environment-based configuration for sensitive credentials.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | CSS, Tailwind CSS |
| UI Components | shadcn/ui |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| AI Integration | OOTDiffusion, Gradio Client |
| Image Storage | Cloudinary |
| Authentication | JWT |
| Development Tools | ESLint, npm |

## Architecture

The application is divided into three main parts:

**Frontend**
- Next.js App Router application.
- Handles the shopping interface, user account, admin dashboard, and try-on experience.
- Communicates with the Express backend through REST APIs.

**Backend**
- Express.js REST API.
- Handles authentication, products, uploads, shopping cart, orders, wishlist, and try-on history.
- Uses MongoDB through Mongoose for persistent data storage.

**AI Try-On Integration**
- Connects to the hosted OOTDiffusion Gradio application.
- Sends the person image and selected garment image for processing.
- Maps clothing categories to the appropriate body-region processing workflow.
- Returns the generated try-on image to the frontend.

## Project Structure

The application source is located inside the `virtual-ai-tryon` directory.

```text
Virtual-TryOn/
│
├── README.md
│
└── virtual-ai-tryon/
    │
    ├── app/                  # Next.js pages and routes
    ├── backend/              # Express.js backend
    │   ├── config/           # Database and Cloudinary configuration
    │   ├── middleware/       # Authentication and error handling
    │   ├── models/            # MongoDB/Mongoose models
    │   ├── routes/            # REST API routes
    │   ├── server.js
    │   └── package.json
    │
    ├── components/            # Reusable React components
    ├── context/               # Application context providers
    ├── public/                # Static assets
    ├── src/
    │   └── constant/          # Virtual model configuration
    ├── styles/                # Application styles
    ├── types/                 # TypeScript types
    ├── utils/                 # Shared utilities
    ├── package.json
    └── tsconfig.json
```

## Getting Started

### Prerequisites

Make sure you have the following:

- Node.js 20.9 or later
- npm
- MongoDB Atlas account or a MongoDB connection
- Cloudinary account
- Hugging Face access token if required by the hosted AI service

### 1. Clone the Repository

```bash
git clone https://github.com/Vivekvadher1/Virtual-TryOn.git
```

### 2. Navigate to the Application

```bash
cd Virtual-TryOn/virtual-ai-tryon
```

### 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:3000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_secret_at_least_32_characters

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

HF_TOKEN=your_huggingface_token
```

`HF_TOKEN` can be omitted when the hosted AI service does not require an authenticated request.

Replace the example values with your actual credentials. Never commit your `.env` file or expose private credentials.

### 4. Start the Backend

From the `backend` directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### 5. Configure the Frontend

Open another terminal and navigate to the application root:

```bash
cd Virtual-TryOn/virtual-ai-tryon
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file in the `virtual-ai-tryon` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 6. Start the Frontend

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

The frontend and backend must both be running for the complete application to work.

---

## AI Try-On Workflow

1. Explore the clothing catalog.
2. Open a product and select the desired color and size.
3. Choose the virtual try-on option.
4. Upload a personal photo or select an AI virtual model.
5. Generate the virtual try-on.
6. Preview and download the generated result.

The application uses category-aware processing to handle different garment types:

| Clothing Category | Processing Region |
|---|---|
| Tops | Upper Body |
| Outerwear | Upper Body |
| Bottoms | Lower Body |
| Dresses | Dress |
| Ethnic Wear | Dress |

AI generation depends on the availability and performance of the hosted OOTDiffusion service.

## Security Notes

- Keep all backend credentials in environment variables.
- Use a strong JWT secret of at least 32 characters.
- Do not expose Cloudinary API secrets or private tokens.
- Administrative routes require authentication and admin authorization.
- Personal photo uploads require an authenticated user.
- Product image uploads require admin authorization.
- The backend restricts accepted upload MIME types and file sizes.

## Development Scripts

**Frontend** (inside `virtual-ai-tryon`):

```bash
npm run dev
npm run build
npm run start
npm run lint
```

**Backend** (inside `virtual-ai-tryon/backend`):

```bash
npm run dev
npm start
```

## Project Status

Virtual AI Try-On Studio is an actively developed full-stack project with its core e-commerce, authentication, administration, image-upload, and AI try-on workflows implemented.

Further improvements to AI garment accuracy and deployment can be made as the project evolves.

## Author

**Vivek Vadher**

GitHub: [Vivekvadher1](https://github.com/Vivekvadher1)

Project Repository: [Virtual AI Try-On Studio](https://github.com/Vivekvadher1/Virtual-TryOn)

---

*Built to explore the integration of AI-powered virtual try-on technology with a full-stack fashion e-commerce experience.*
