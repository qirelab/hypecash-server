## Important Project Dependencies

- node.js: ^22.3.0
- npm: ^10.8.1

## Getting Started
First, all dependencies must be installed:
```bash
npm install   # Installs all the necessary dependencies specified in package.json
```
Next, we need to start the server:
```bash
npm run dev       # Starts the development server with Turbopack for faster and  optimized hot reloading
# or
npm run build     # Builds the project for production environment, minifies and optimizes the files
# or
npm run start     # Starts the application in production mode after running npm run build
```
If necessary, check the code:
```bash
npm run lint      # Runs the linter (eslint) to check the code for style issues and prevent errors
```

## Project Structure
hypecash-be/
│
├── src/                   
│   ├── app.module.ts      # Main application module
│   │
│   ├── modules/           # Application modules
│   │   ├── auth/          # Authentication module
│   │   │   ├── auth.controller.ts  # Authentication controller
│   │   │   ├── auth.service.ts     # Authentication service
│   │   │   ├── auth.module.ts      # Authentication module definition
│   │   │   ├── dto/                # Data Transfer Objects
│   │   │   │   ├── login.dto.ts    # DTO for login
│   │   │   │   └── register.dto.ts # DTO for registration
│   │   │   └── entities/           # Entities related to authentication
│   │   │       └── auth.entity.ts  # Authentication entity
│   │   │
│   │   │ ... # Other project modules
│   │
│   ├── common/            # Shared components
│   │   ├── decorators/    # Custom decorators
│   │   ├── filters/       # Global error filters
│   │   ├── guards/        # Guards for routes
│   │   └── interceptors/  # Interceptors
│   │
│   ├── config/                # Application configuration
│   │   ├── app.config.ts      # Core application configuration
│   │   ├── auth.config.ts     # Authentication configuration
│   │   └── database.module.ts # Database module configuration
│   │
│   ├── utils/                    # Utility functions and helpers
│   │   └── selenium.service.ts   # Selenium configuration
│   │
│   └── main.ts            # Application entry point
│
│
├── .nvmrc                 # Node.js version specification
├── .env                   # Environment variables
├── .eslintrc.js           # ESLint configuration
├── .prettierrc            # Prettier configuration
├── nest-cli.json          # Nest CLI configuration
├── tsconfig.build.json    # TypeScript build configuration
└── tsconfig.json          # Primary TypeScript configuration
