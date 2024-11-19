hypecash-be/
│
├── src/                   
│   ├── app.module.ts     
│   │
│   ├── modules/           # Модули приложения
│   │   ├── auth/          # Модуль авторизации
│   │   │   ├── auth.controller.ts  # Контроллер для авторизации
│   │   │   ├── auth.service.ts     # Сервис авторизации
│   │   │   ├── auth.module.ts      # Модуль авторизации
│   │   │   ├── dto/                # Data Transfer Objects
│   │   │   │   ├── login.dto.ts    # DTO для логина
│   │   │   │   └── register.dto.ts # DTO для регистрации
│   │   │   └── entities/           # Сущности, связанные с авторизацией
│   │   │       └── auth.entity.ts  # Сущность для авторизации
│   │   │
│   │   │ ... # Другие сущности проекта
│   │
│   ├── common/            # Общие компоненты
│   │   ├── decorators/    # Кастомные декораторы
│   │   ├── filters/       # Глобальные фильтры ошибок
│   │   ├── guards/        # Guard'ы для роутов
│   │   └── interceptors/  # Перехватчики
│   │
│   ├── config/                # Конфигурация приложения
│   │   ├── app.config.ts      # Основная конфигурация приложения
│   │   ├── auth.config.ts     # Конфигурация авторизации
│   │   └── database.module.ts # DB модуль
│   │
│   ├── utils/                    # Вспомогательные функции и утилиты
│   │   └── selenium.service.ts   # Настройка selenium
│   │
│   └── main.ts            # Точка входа в приложение
│
├── test/                  # Тесты
│   ├── e2e/               # End-to-end тесты
│   └── unit/              # Unit-тесты
├── .nvmrc                 # Указание версии Node.js
├── .env                   # Переменные окружения
├── .eslintrc.js           # Настройки ESLint
├── .prettierrc            # Настройки Prettier
├── nest-cli.json          # Конфигурация Nest CLI
├── tsconfig.build.json    # Конфигурация TypeScript для сборки
└── tsconfig.json          # Основная конфигурация TypeScript
