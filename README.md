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
