import { ProjectFile } from '../types/phase1';

const BACKEND_POM_XML = `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.3</version>
        <relativePath/>
    </parent>

    <groupId>ai.jobpilot</groupId>
    <artifactId>jobpilot-backend</artifactId>
    <version>0.1.0-SNAPSHOT</version>
    <name>jobpilot-backend</name>
    <description>JobPilot AI core backend service</description>

    <properties>
        <java.version>21</java.version>
        <jjwt.version>0.12.6</jjwt.version>
        <mapstruct.version>1.6.3</mapstruct.version>
        <springdoc.version>2.8.5</springdoc.version>
        <testcontainers.version>1.20.4</testcontainers.version>
        <lombok-mapstruct-binding.version>0.2.0</lombok-mapstruct-binding.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-actuator</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-core</artifactId>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-database-postgresql</artifactId>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-api</artifactId>
            <version>\${jjwt.version}</version>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-impl</artifactId>
            <version>\${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-jackson</artifactId>
            <version>\${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.mapstruct</groupId>
            <artifactId>mapstruct</artifactId>
            <version>\${mapstruct.version}</version>
        </dependency>
        <dependency>
            <groupId>org.springdoc</groupId>
            <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
            <version>\${springdoc.version}</version>
        </dependency>
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-testcontainers</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>junit-jupiter</artifactId>
            <version>\${testcontainers.version}</version>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>postgresql</artifactId>
            <version>\${testcontainers.version}</version>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-compiler-plugin</artifactId>
                <configuration>
                    <release>\${java.version}</release>
                    <annotationProcessorPaths>
                        <path>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                            <version>\${lombok.version}</version>
                        </path>
                        <path>
                            <groupId>org.mapstruct</groupId>
                            <artifactId>mapstruct-processor</artifactId>
                            <version>\${mapstruct.version}</version>
                        </path>
                        <path>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok-mapstruct-binding</artifactId>
                            <version>\${lombok-mapstruct-binding.version}</version>
                        </path>
                    </annotationProcessorPaths>
                </configuration>
            </plugin>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
`;

const BACKEND_APPLICATION_YML = `server:
  port: \${SERVER_PORT:8080}

spring:
  application:
    name: jobpilot-backend
  datasource:
    url: jdbc:postgresql://\${DB_HOST:localhost}:\${DB_PORT:5432}/\${DB_NAME:jobpilot}
    username: \${DB_USERNAME}
    password: \${DB_PASSWORD}
    hikari:
      maximum-pool-size: \${DB_POOL_SIZE:10}
  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        format_sql: false
        jdbc:
          time_zone: UTC
  flyway:
    enabled: true
    locations: classpath:db/migration
    baseline-on-migrate: false

management:
  endpoints:
    web:
      exposure:
        include: health,info
  endpoint:
    health:
      show-details: when_authorized

app:
  security:
    jwt-secret: \${JWT_SECRET}
    jwt-expiration-minutes: \${JWT_EXPIRATION_MINUTES:60}
    refresh-expiration-days: \${REFRESH_EXPIRATION_DAYS:7}
    allowed-origins: \${CORS_ALLOWED_ORIGINS:http://localhost:3000}
  ai:
    provider: \${AI_PROVIDER:gemini}
    api-key: \${AI_API_KEY:}
    model: \${AI_MODEL:gemini-2.5-flash}
  scheduler:
    enabled: \${SCHEDULER_ENABLED:false}
    default-cron: \${DEFAULT_DISCOVERY_CRON:0 0 8 * * *}

logging:
  level:
    root: INFO
    ai.jobpilot: \${APP_LOG_LEVEL:INFO}
`;

const BACKEND_APPLICATION_TEST_YML = `spring:
  flyway:
    enabled: true
  jpa:
    hibernate:
      ddl-auto: validate

app:
  security:
    jwt-secret: \${TEST_JWT_SECRET:dGVzdC1qd3Qtc2VjcmV0LWtleS1mb3ItbG9jYWwtdW5pdC10ZXN0cy0zMmJ5dGVz}
    allowed-origins: http://localhost:3000
  scheduler:
    enabled: false
`;

const BACKEND_MAIN_JAVA = `package ai.jobpilot;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class JobPilotApplication {

    public static void main(String[] args) {
        SpringApplication.run(JobPilotApplication.class, args);
    }
}
`;

const BACKEND_SECURITY_CONFIG_JAVA = `package ai.jobpilot.config;

import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("\${app.security.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/api/v1/health",
                                "/actuator/health",
                                "/actuator/info",
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
`;

const BACKEND_HEALTH_CONTROLLER_JAVA = `package ai.jobpilot.controller;

import java.time.Instant;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @GetMapping
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "service", "jobpilot-backend",
                "status", "UP",
                "phase", 1,
                "timestamp", Instant.now().toString()
        ));
    }
}
`;

const BACKEND_GLOBAL_EXCEPTION_JAVA = `package ai.jobpilot.exception;

import java.time.Instant;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        FieldError::getField,
                        error -> error.getDefaultMessage() == null ? "Invalid value" : error.getDefaultMessage(),
                        (first, second) -> first
                ));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "error", "VALIDATION_FAILED",
                "details", fieldErrors,
                "timestamp", Instant.now().toString()
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "error", "BAD_REQUEST",
                "message", ex.getMessage(),
                "timestamp", Instant.now().toString()
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "error", "INTERNAL_ERROR",
                "message", "An unexpected error occurred",
                "timestamp", Instant.now().toString()
        ));
    }
}
`;

const BACKEND_PORTAL_ADAPTER_JAVA = `package ai.jobpilot.integration;

import java.util.List;
import java.util.Map;

public interface JobPortalAdapter {

    String portalCode();

    String integrationMode();

    boolean supportsOfficialDiscovery();

    boolean supportsApplicationAssistance();

    List<Map<String, Object>> normalizeJobs(List<Map<String, Object>> rawPayloads);

    Map<String, Object> buildFieldSuggestions(Map<String, Object> formSchema, Map<String, Object> userProfile);
}
`;

const BACKEND_HEALTH_TEST_JAVA = `package ai.jobpilot;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ai.jobpilot.config.SecurityConfig;
import ai.jobpilot.controller.HealthController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(HealthController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = "app.security.allowed-origins=http://localhost:3000")
class HealthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void returnsUpStatus() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.service").value("jobpilot-backend"))
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.phase").value(1));
    }
}
`;

const BACKEND_DOCKERFILE = `FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S jobpilot && adduser -S jobpilot -G jobpilot
COPY --from=build /app/target/*.jar app.jar
USER jobpilot
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
`;

const FRONTEND_PACKAGE_JSON = `{
  "name": "jobpilot-frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start --port 3000",
    "lint": "next lint",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "lucide-react": "^0.475.0",
    "next": "^15.2.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zod": "^3.24.2"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.0.9",
    "@types/node": "^22.13.4",
    "@types/react": "^19.0.10",
    "@types/react-dom": "^19.0.4",
    "tailwindcss": "^4.0.9",
    "typescript": "^5.7.3"
  }
}
`;

const FRONTEND_TSCONFIG_JSON = `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
`;

const FRONTEND_NEXT_CONFIG_TS = `import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
};

export default nextConfig;
`;

const FRONTEND_POSTCSS_MJS = `const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
`;

const FRONTEND_GLOBALS_CSS = `@import "tailwindcss";

html,
body {
  background-color: #f8fafc;
  color: #0f172a;
}
`;

const FRONTEND_LAYOUT_TSX = `import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'JobPilot AI',
  description: 'Universal job search and application assistance dashboard.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
`;

const FRONTEND_PAGE_TSX = `import { publicEnv } from '@/lib/env';

async function checkBackendHealth(): Promise<{ status: string; phase?: number }> {
  try {
    const response = await fetch(\`\${publicEnv.apiBaseUrl}/api/v1/health\`, {
      cache: 'no-store',
    });
    if (!response.ok) {
      return { status: 'UNREACHABLE' };
    }
    return (await response.json()) as { status: string; phase?: number };
  } catch {
    return { status: 'OFFLINE' };
  }
}

export default async function HomePage() {
  const health = await checkBackendHealth();

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <p className="text-xs font-medium text-slate-500">JobPilot AI · Phase 1 Bootstrap</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        Dashboard shell is running
      </h1>
      <p className="mt-3 text-base text-slate-600">
        Next.js dashboard connected to the Spring Boot backend health endpoint.
      </p>
      <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-slate-500">Configured API URL</dt>
          <dd className="mt-1 font-mono text-sm text-slate-900">{publicEnv.apiBaseUrl}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Backend Status</dt>
          <dd className="mt-1 font-mono text-sm text-slate-900">{health.status}</dd>
        </div>
      </dl>
    </main>
  );
}
`;

const FRONTEND_ENV_TS = `export const publicEnv = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080',
};
`;

const FRONTEND_DOCKERFILE = `FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
`;

const EXTENSION_MANIFEST_JSON = `{
  "manifest_version": 3,
  "name": "JobPilot AI Assistant",
  "version": "0.1.0",
  "description": "User-authorized job detail extraction and application form assistance.",
  "permissions": ["sidePanel", "storage", "activeTab", "scripting"],
  "optional_host_permissions": [
    "https://*.naukri.com/*",
    "https://*.instahyre.com/*",
    "https://*.wellfound.com/*",
    "https://*.indeed.com/*",
    "https://*.apna.co/*"
  ],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "action": {
    "default_title": "JobPilot AI",
    "default_popup": "popup.html"
  },
  "side_panel": {
    "default_path": "sidepanel.html"
  },
  "content_scripts": [
    {
      "matches": [
        "https://*.naukri.com/*",
        "https://*.instahyre.com/*",
        "https://*.wellfound.com/*",
        "https://*.indeed.com/*",
        "https://*.apna.co/*"
      ],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ]
}
`;

const EXTENSION_PACKAGE_JSON = `{
  "name": "jobpilot-extension",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite build --watch",
    "build": "vite build",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.9",
    "@types/chrome": "^0.0.304",
    "@types/react": "^19.0.10",
    "@types/react-dom": "^19.0.4",
    "@vitejs/plugin-react": "^4.3.4",
    "tailwindcss": "^4.0.9",
    "typescript": "^5.7.3",
    "vite": "^6.2.0"
  }
}
`;

const EXTENSION_TSCONFIG_JSON = `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "types": ["chrome", "vite/client"]
  },
  "include": ["src"]
}
`;

const EXTENSION_VITE_CONFIG_TS = `import { resolve } from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        sidepanel: resolve(__dirname, 'sidepanel.html'),
        background: resolve(__dirname, 'src/background/serviceWorker.ts'),
        content: resolve(__dirname, 'src/content/index.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
`;

const EXTENSION_ADAPTER_TS = `export type PortalCode = 'NAUKRI' | 'INSTAHYRE' | 'WELLFOUND' | 'INDEED' | 'APNA';

export interface DetectedJobContext {
  portalCode: PortalCode;
  pageUrl: string;
  detectedTitle?: string;
}

export interface BrowserPortalAdapter {
  readonly portalCode: PortalCode;
  readonly hostPatterns: string[];
  matchesUrl(url: string): boolean;
  detectJobContext(doc: Document, url: string): DetectedJobContext | null;
}
`;

const EXTENSION_REGISTRY_TS = `import { BrowserPortalAdapter, PortalCode } from './portalAdapter';

const SUPPORTED_HOSTS: Array<{ portalCode: PortalCode; hosts: string[] }> = [
  { portalCode: 'NAUKRI', hosts: ['naukri.com'] },
  { portalCode: 'INSTAHYRE', hosts: ['instahyre.com'] },
  { portalCode: 'WELLFOUND', hosts: ['wellfound.com'] },
  { portalCode: 'INDEED', hosts: ['indeed.com'] },
  { portalCode: 'APNA', hosts: ['apna.co'] },
];

export const portalAdapters: BrowserPortalAdapter[] = SUPPORTED_HOSTS.map((entry) => ({
  portalCode: entry.portalCode,
  hostPatterns: entry.hosts,
  matchesUrl(url: string): boolean {
    try {
      const hostname = new URL(url).hostname.toLowerCase();
      return entry.hosts.some((host) => hostname === host || hostname.endsWith(\`.\${host}\`));
    } catch {
      return false;
    }
  },
  detectJobContext(doc: Document, url: string) {
    if (!this.matchesUrl(url)) {
      return null;
    }
    const heading = doc.querySelector('h1');
    return {
      portalCode: entry.portalCode,
      pageUrl: url,
      detectedTitle: heading?.textContent?.trim() || undefined,
    };
  },
}));

export function resolveAdapter(url: string): BrowserPortalAdapter | null {
  return portalAdapters.find((adapter) => adapter.matchesUrl(url)) ?? null;
}
`;

const EXTENSION_BACKGROUND_TS = `import { resolveAdapter } from '../adapters/registry';

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: false });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'RESOLVE_ACTIVE_PORTAL') {
    const activeUrl = sender.tab?.url ?? message.url ?? '';
    const adapter = resolveAdapter(activeUrl);
    sendResponse({
      supported: adapter !== null,
      portalCode: adapter?.portalCode ?? null,
    });
    return true;
  }
  return false;
});
`;

const EXTENSION_CONTENT_TS = `import { resolveAdapter } from '../adapters/registry';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'DETECT_JOB_CONTEXT') {
    const adapter = resolveAdapter(window.location.href);
    if (!adapter) {
      sendResponse({ supported: false, context: null });
      return true;
    }
    sendResponse({
      supported: true,
      context: adapter.detectJobContext(document, window.location.href),
    });
    return true;
  }
  return false;
});
`;

const EXTENSION_POPUP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>JobPilot AI</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/popup/main.tsx"></script>
  </body>
</html>
`;

const EXTENSION_SIDEPANEL_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>JobPilot AI Side Panel</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/sidepanel/main.tsx"></script>
  </body>
</html>
`;

const EXTENSION_POPUP_TSX = `import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';

function Popup() {
  const [portalCode, setPortalCode] = useState<string>('Checking...');

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const url = tabs[0]?.url ?? '';
      chrome.runtime.sendMessage({ type: 'RESOLVE_ACTIVE_PORTAL', url }, (response) => {
        if (response?.supported && response.portalCode) {
          setPortalCode(response.portalCode);
        } else {
          setPortalCode('Unsupported site');
        }
      });
    });
  }, []);

  const openSidePanel = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id !== undefined) {
      await chrome.sidePanel.open({ tabId: tab.id });
    }
  };

  return (
    <div className="w-72 bg-slate-50 p-4 text-slate-900">
      <p className="text-xs font-medium text-slate-500">JobPilot AI Extension</p>
      <p className="mt-1 text-sm font-semibold">Portal: {portalCode}</p>
      <button
        type="button"
        onClick={openSidePanel}
        className="mt-4 w-full rounded-md bg-blue-700 px-3 py-2 text-xs font-medium text-white"
      >
        Open Side Panel
      </button>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
`;

const EXTENSION_SIDEPANEL_TSX = `import { createRoot } from 'react-dom/client';
import '../index.css';

function SidePanel() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900">
      <h1 className="text-base font-semibold">JobPilot AI</h1>
      <p className="mt-1 text-xs text-slate-600">
        Phase 1 side panel ready for backend integration in later phases.
      </p>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<SidePanel />);
`;

const EXTENSION_CSS = `@import "tailwindcss";
`;

const DOCKER_COMPOSE_YML = `services:
  postgres:
    image: postgres:16-alpine
    container_name: jobpilot-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: \${POSTGRES_DB:-jobpilot}
      POSTGRES_USER: \${POSTGRES_USER:-jobpilot}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
    ports:
      - "\${POSTGRES_PORT:-5432}:5432"
    volumes:
      - jobpilot_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-jobpilot} -d \${POSTGRES_DB:-jobpilot}"]
      interval: 5s
      timeout: 5s
      retries: 10

  pgadmin:
    image: dpage/pgadmin4:8
    container_name: jobpilot-pgadmin
    profiles: ["tools"]
    restart: unless-stopped
    environment:
      PGADMIN_DEFAULT_EMAIL: \${PGADMIN_DEFAULT_EMAIL}
      PGADMIN_DEFAULT_PASSWORD: \${PGADMIN_DEFAULT_PASSWORD}
    ports:
      - "\${PGADMIN_PORT:-5050}:80"
    depends_on:
      postgres:
        condition: service_healthy

volumes:
  jobpilot_pgdata:
`;

const ROOT_ENV_EXAMPLE = `POSTGRES_DB=jobpilot
POSTGRES_USER=jobpilot
POSTGRES_PASSWORD=replace_with_strong_local_password
POSTGRES_PORT=5432
PGADMIN_DEFAULT_EMAIL=replace_with_local_admin_email
PGADMIN_DEFAULT_PASSWORD=replace_with_pgadmin_password
PGADMIN_PORT=5050
`;

const BACKEND_ENV_EXAMPLE = `SERVER_PORT=8080
DB_HOST=localhost
DB_PORT=5432
DB_NAME=jobpilot
DB_USERNAME=jobpilot
DB_PASSWORD=replace_with_strong_local_password
DB_POOL_SIZE=10
JWT_SECRET=replace_with_base64_256bit_secret
JWT_EXPIRATION_MINUTES=60
REFRESH_EXPIRATION_DAYS=7
CORS_ALLOWED_ORIGINS=http://localhost:3000
AI_PROVIDER=gemini
AI_API_KEY=replace_with_ai_provider_api_key
AI_MODEL=gemini-2.5-flash
SCHEDULER_ENABLED=false
DEFAULT_DISCOVERY_CRON=0 0 8 * * *
APP_LOG_LEVEL=INFO
`;

const FRONTEND_ENV_EXAMPLE = `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
`;

const EXTENSION_ENV_EXAMPLE = `VITE_API_BASE_URL=http://localhost:8080
`;

const GITIGNORE_CONTENT = `.env
.env.*
!.env.example
node_modules/
.next/
dist/
target/
*.log
.DS_Store
.idea/
.vscode/
`;

const FLYWAY_V1_SQL = `CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'USER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ADMIN'))
);

CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(40),
    location VARCHAR(150),
    current_title VARCHAR(150),
    total_experience_years NUMERIC(4,1) NOT NULL DEFAULT 0.0,
    current_salary NUMERIC(14,2),
    expected_salary NUMERIC(14,2),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    notice_period_days INTEGER,
    linkedin_url TEXT,
    github_url TEXT,
    portfolio_url TEXT,
    summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_profiles_exp CHECK (total_experience_years >= 0),
    CONSTRAINT chk_profiles_notice CHECK (notice_period_days IS NULL OR notice_period_days >= 0)
);

CREATE TABLE resumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    storage_key TEXT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    raw_text TEXT,
    parsed_json JSONB,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_resumes_size CHECK (file_size_bytes > 0)
);

CREATE TABLE resume_skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(80),
    proficiency_level VARCHAR(40),
    CONSTRAINT uq_resume_skill UNIQUE (resume_id, skill_name)
);

CREATE TABLE resume_experiences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    company_name VARCHAR(180) NOT NULL,
    job_title VARCHAR(180) NOT NULL,
    location VARCHAR(150),
    start_date DATE,
    end_date DATE,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT
);

CREATE TABLE resume_educations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    institution VARCHAR(200) NOT NULL,
    degree VARCHAR(150),
    field_of_study VARCHAR(150),
    start_year INTEGER,
    end_year INTEGER,
    grade VARCHAR(50)
);

CREATE TABLE resume_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    tech_stack TEXT[] NOT NULL DEFAULT '{}',
    project_url TEXT
);

CREATE TABLE job_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    preferred_titles TEXT[] NOT NULL DEFAULT '{}',
    technical_skills TEXT[] NOT NULL DEFAULT '{}',
    min_experience_years NUMERIC(4,1) NOT NULL DEFAULT 0.0,
    max_experience_years NUMERIC(4,1),
    min_salary NUMERIC(14,2),
    expected_salary NUMERIC(14,2),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    preferred_locations TEXT[] NOT NULL DEFAULT '{}',
    work_modes TEXT[] NOT NULL DEFAULT '{}',
    notice_period_days INTEGER,
    employment_types TEXT[] NOT NULL DEFAULT '{}',
    excluded_companies TEXT[] NOT NULL DEFAULT '{}',
    excluded_keywords TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_pref_exp_range CHECK (max_experience_years IS NULL OR max_experience_years >= min_experience_years)
);

CREATE TABLE priority_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    priority_level VARCHAR(2) NOT NULL,
    label VARCHAR(60) NOT NULL,
    min_match_score NUMERIC(5,2) NOT NULL,
    skill_weight NUMERIC(5,2) NOT NULL DEFAULT 0.35,
    experience_weight NUMERIC(5,2) NOT NULL DEFAULT 0.20,
    salary_weight NUMERIC(5,2) NOT NULL DEFAULT 0.15,
    location_weight NUMERIC(5,2) NOT NULL DEFAULT 0.15,
    role_weight NUMERIC(5,2) NOT NULL DEFAULT 0.15,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_priority UNIQUE (user_id, priority_level),
    CONSTRAINT chk_priority_level CHECK (priority_level IN ('P1', 'P2', 'P3')),
    CONSTRAINT chk_priority_score CHECK (min_match_score >= 0 AND min_match_score <= 100),
    CONSTRAINT chk_priority_weights_sum CHECK (
        ROUND(skill_weight + experience_weight + salary_weight + location_weight + role_weight, 2) = 1.00
    )
);

CREATE TABLE job_portals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portal_code VARCHAR(40) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    base_url TEXT NOT NULL,
    adapter_key VARCHAR(80) NOT NULL UNIQUE,
    integration_mode VARCHAR(40) NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_portal_mode CHECK (integration_mode IN ('OFFICIAL_API', 'USER_AUTHORIZED_BROWSER', 'MANUAL_IMPORT'))
);

CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portal_id UUID NOT NULL REFERENCES job_portals(id) ON DELETE RESTRICT,
    external_job_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    location VARCHAR(200),
    work_mode VARCHAR(32),
    employment_type VARCHAR(40),
    min_experience_years NUMERIC(4,1),
    max_experience_years NUMERIC(4,1),
    min_salary NUMERIC(14,2),
    max_salary NUMERIC(14,2),
    currency VARCHAR(3),
    description TEXT NOT NULL,
    required_skills TEXT[] NOT NULL DEFAULT '{}',
    preferred_skills TEXT[] NOT NULL DEFAULT '{}',
    apply_url TEXT,
    source_type VARCHAR(40) NOT NULL DEFAULT 'USER_AUTHORIZED_BROWSER',
    posted_at TIMESTAMPTZ,
    discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    CONSTRAINT uq_portal_external_job UNIQUE (portal_id, external_job_id),
    CONSTRAINT chk_job_work_mode CHECK (work_mode IS NULL OR work_mode IN ('REMOTE', 'HYBRID', 'ONSITE'))
);

CREATE TABLE job_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    resume_id UUID REFERENCES resumes(id) ON DELETE SET NULL,
    match_score NUMERIC(5,2) NOT NULL,
    skill_score NUMERIC(5,2) NOT NULL,
    experience_score NUMERIC(5,2) NOT NULL,
    salary_score NUMERIC(5,2) NOT NULL,
    location_score NUMERIC(5,2) NOT NULL,
    role_score NUMERIC(5,2) NOT NULL,
    priority_level VARCHAR(2),
    matched_skills TEXT[] NOT NULL DEFAULT '{}',
    missing_skills TEXT[] NOT NULL DEFAULT '{}',
    explanation TEXT,
    semantic_analysis_json JSONB,
    is_excluded BOOLEAN NOT NULL DEFAULT FALSE,
    exclusion_reason TEXT,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_job_match UNIQUE (user_id, job_id),
    CONSTRAINT chk_match_score CHECK (match_score >= 0 AND match_score <= 100),
    CONSTRAINT chk_match_priority CHECK (priority_level IS NULL OR priority_level IN ('P1', 'P2', 'P3'))
);

CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
    resume_id UUID REFERENCES resumes(id) ON DELETE SET NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'SAVED',
    applied_via VARCHAR(40) NOT NULL DEFAULT 'ASSISTED',
    user_confirmed_submission BOOLEAN NOT NULL DEFAULT FALSE,
    applied_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_job_application UNIQUE (user_id, job_id),
    CONSTRAINT chk_application_status CHECK (
        status IN (
            'SAVED',
            'SHORTLISTED',
            'READY_TO_APPLY',
            'APPLIED',
            'ASSESSMENT',
            'INTERVIEW',
            'REJECTED',
            'OFFER'
        )
    )
);

CREATE TABLE application_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    change_reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE screening_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    generated_answer TEXT NOT NULL,
    user_edited_answer TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE discovery_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cron_expression VARCHAR(64) NOT NULL,
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    daily_summary_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    min_notification_priority VARCHAR(2) NOT NULL DEFAULT 'P1',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_schedule_priority CHECK (min_notification_priority IN ('P1', 'P2', 'P3'))
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
    notification_type VARCHAR(40) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    priority_level VARCHAR(2),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_notification_priority CHECK (priority_level IS NULL OR priority_level IN ('P1', 'P2', 'P3'))
);

CREATE INDEX idx_resumes_user_id ON resumes(user_id);
CREATE INDEX idx_jobs_portal_discovered ON jobs(portal_id, discovered_at DESC);
CREATE INDEX idx_jobs_company_title ON jobs(company_name, title);
CREATE INDEX idx_job_matches_user_priority_score ON job_matches(user_id, priority_level, match_score DESC);
CREATE INDEX idx_applications_user_status ON applications(user_id, status);
CREATE INDEX idx_application_history_app_changed ON application_status_history(application_id, changed_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);

INSERT INTO job_portals (portal_code, display_name, base_url, adapter_key, integration_mode)
VALUES
    ('NAUKRI', 'Naukri', 'https://www.naukri.com', 'naukriAdapter', 'USER_AUTHORIZED_BROWSER'),
    ('INSTAHYRE', 'Instahyre', 'https://www.instahyre.com', 'instahyreAdapter', 'USER_AUTHORIZED_BROWSER'),
    ('WELLFOUND', 'Wellfound', 'https://wellfound.com', 'wellfoundAdapter', 'USER_AUTHORIZED_BROWSER'),
    ('INDEED', 'Indeed', 'https://www.indeed.com', 'indeedAdapter', 'USER_AUTHORIZED_BROWSER'),
    ('APNA', 'Apna Jobs', 'https://apna.co', 'apnaAdapter', 'USER_AUTHORIZED_BROWSER')
ON CONFLICT (portal_code) DO NOTHING;
`;

export const PHASE1_FILES: ProjectFile[] = [
  {
    id: 'backend-pom',
    path: 'backend/pom.xml',
    name: 'pom.xml',
    category: 'backend',
    language: 'xml',
    purpose: 'Java 21 Spring Boot 3.4 Maven build with Security, JPA, Flyway, PostgreSQL, MapStruct, JJWT, OpenAPI, and Testcontainers.',
    content: BACKEND_POM_XML,
  },
  {
    id: 'backend-app-yml',
    path: 'backend/src/main/resources/application.yml',
    name: 'application.yml',
    category: 'backend',
    language: 'yaml',
    purpose: 'Environment-driven datasource, Flyway validation, JWT, CORS, AI provider, and scheduler configuration.',
    content: BACKEND_APPLICATION_YML,
  },
  {
    id: 'backend-app-test-yml',
    path: 'backend/src/main/resources/application-test.yml',
    name: 'application-test.yml',
    category: 'backend',
    language: 'yaml',
    purpose: 'Isolated Spring test profile with Flyway validation and scheduler disabled.',
    content: BACKEND_APPLICATION_TEST_YML,
  },
  {
    id: 'backend-main',
    path: 'backend/src/main/java/ai/jobpilot/JobPilotApplication.java',
    name: 'JobPilotApplication.java',
    category: 'backend',
    language: 'java',
    purpose: 'Spring Boot entry point with scheduling enabled for future discovery jobs.',
    content: BACKEND_MAIN_JAVA,
  },
  {
    id: 'backend-security',
    path: 'backend/src/main/java/ai/jobpilot/config/SecurityConfig.java',
    name: 'SecurityConfig.java',
    category: 'backend',
    language: 'java',
    purpose: 'Stateless Spring Security filter chain with strict env-configured CORS and BCrypt encoder.',
    content: BACKEND_SECURITY_CONFIG_JAVA,
  },
  {
    id: 'backend-health',
    path: 'backend/src/main/java/ai/jobpilot/controller/HealthController.java',
    name: 'HealthController.java',
    category: 'backend',
    language: 'java',
    purpose: 'Initial Phase 1 REST endpoint verifying service boot and frontend-to-backend connectivity.',
    content: BACKEND_HEALTH_CONTROLLER_JAVA,
  },
  {
    id: 'backend-exception',
    path: 'backend/src/main/java/ai/jobpilot/exception/GlobalExceptionHandler.java',
    name: 'GlobalExceptionHandler.java',
    category: 'backend',
    language: 'java',
    purpose: 'Centralized REST exception handler returning structured error responses.',
    content: BACKEND_GLOBAL_EXCEPTION_JAVA,
  },
  {
    id: 'backend-adapter',
    path: 'backend/src/main/java/ai/jobpilot/integration/JobPortalAdapter.java',
    name: 'JobPortalAdapter.java',
    category: 'backend',
    language: 'java',
    purpose: 'Core portal adapter contract allowing new job portals to register without touching business logic.',
    content: BACKEND_PORTAL_ADAPTER_JAVA,
  },
  {
    id: 'backend-health-test',
    path: 'backend/src/test/java/ai/jobpilot/HealthControllerTest.java',
    name: 'HealthControllerTest.java',
    category: 'backend',
    language: 'java',
    purpose: 'Spring MVC slice test confirming /api/v1/health responds with HTTP 200 and expected JSON.',
    content: BACKEND_HEALTH_TEST_JAVA,
  },
  {
    id: 'backend-dockerfile',
    path: 'backend/Dockerfile',
    name: 'Dockerfile',
    category: 'backend',
    language: 'dockerfile',
    purpose: 'Multi-stage Maven + Eclipse Temurin 21 JRE Alpine image running as non-root user.',
    content: BACKEND_DOCKERFILE,
  },
  {
    id: 'frontend-package',
    path: 'frontend/package.json',
    name: 'package.json',
    category: 'frontend',
    language: 'json',
    purpose: 'Next.js 15 main dashboard dependencies and scripts (dev, build, start, lint, typecheck).',
    content: FRONTEND_PACKAGE_JSON,
  },
  {
    id: 'frontend-tsconfig',
    path: 'frontend/tsconfig.json',
    name: 'tsconfig.json',
    category: 'frontend',
    language: 'json',
    purpose: 'Strict TypeScript configuration with @/* path alias for Next.js App Router.',
    content: FRONTEND_TSCONFIG_JSON,
  },
  {
    id: 'frontend-next-config',
    path: 'frontend/next.config.ts',
    name: 'next.config.ts',
    category: 'frontend',
    language: 'typescript',
    purpose: 'Next.js runtime config with strict mode, standalone output, and hidden powered-by header.',
    content: FRONTEND_NEXT_CONFIG_TS,
  },
  {
    id: 'frontend-postcss',
    path: 'frontend/postcss.config.mjs',
    name: 'postcss.config.mjs',
    category: 'frontend',
    language: 'javascript',
    purpose: 'Tailwind CSS v4 PostCSS plugin configuration.',
    content: FRONTEND_POSTCSS_MJS,
  },
  {
    id: 'frontend-globals',
    path: 'frontend/src/app/globals.css',
    name: 'globals.css',
    category: 'frontend',
    language: 'css',
    purpose: 'Global Tailwind v4 stylesheet for the main dashboard.',
    content: FRONTEND_GLOBALS_CSS,
  },
  {
    id: 'frontend-layout',
    path: 'frontend/src/app/layout.tsx',
    name: 'layout.tsx',
    category: 'frontend',
    language: 'tsx',
    purpose: 'Root Next.js App Router layout and metadata definition.',
    content: FRONTEND_LAYOUT_TSX,
  },
  {
    id: 'frontend-page',
    path: 'frontend/src/app/page.tsx',
    name: 'page.tsx',
    category: 'frontend',
    language: 'tsx',
    purpose: 'Phase 1 landing shell verifying live connectivity with Spring Boot /api/v1/health.',
    content: FRONTEND_PAGE_TSX,
  },
  {
    id: 'frontend-env',
    path: 'frontend/src/lib/env.ts',
    name: 'env.ts',
    category: 'frontend',
    language: 'typescript',
    purpose: 'Typed wrapper for public frontend environment variables.',
    content: FRONTEND_ENV_TS,
  },
  {
    id: 'frontend-dockerfile',
    path: 'frontend/Dockerfile',
    name: 'Dockerfile',
    category: 'frontend',
    language: 'dockerfile',
    purpose: 'Multi-stage Next.js standalone production image running as non-root user.',
    content: FRONTEND_DOCKERFILE,
  },
  {
    id: 'ext-manifest',
    path: 'extension/manifest.json',
    name: 'manifest.json',
    category: 'extension',
    language: 'json',
    purpose: 'Chrome Extension Manifest V3 with least-privilege permissions and scoped portal host rules.',
    content: EXTENSION_MANIFEST_JSON,
  },
  {
    id: 'ext-package',
    path: 'extension/package.json',
    name: 'package.json',
    category: 'extension',
    language: 'json',
    purpose: 'React 19 + TypeScript + Vite + Tailwind v4 build config for the Chrome extension.',
    content: EXTENSION_PACKAGE_JSON,
  },
  {
    id: 'ext-tsconfig',
    path: 'extension/tsconfig.json',
    name: 'tsconfig.json',
    category: 'extension',
    language: 'json',
    purpose: 'Strict TypeScript config with Chrome extension type definitions.',
    content: EXTENSION_TSCONFIG_JSON,
  },
  {
    id: 'ext-vite-config',
    path: 'extension/vite.config.ts',
    name: 'vite.config.ts',
    category: 'extension',
    language: 'typescript',
    purpose: 'Multi-entry Vite build outputting popup, side panel, background worker, and content script.',
    content: EXTENSION_VITE_CONFIG_TS,
  },
  {
    id: 'ext-adapter',
    path: 'extension/src/adapters/portalAdapter.ts',
    name: 'portalAdapter.ts',
    category: 'extension',
    language: 'typescript',
    purpose: 'Isolated browser adapter contract decoupling portal selectors from extension UI.',
    content: EXTENSION_ADAPTER_TS,
  },
  {
    id: 'ext-registry',
    path: 'extension/src/adapters/registry.ts',
    name: 'registry.ts',
    category: 'extension',
    language: 'typescript',
    purpose: 'Portal URL matcher and adapter registry for Naukri, Instahyre, Wellfound, Indeed, and Apna Jobs.',
    content: EXTENSION_REGISTRY_TS,
  },
  {
    id: 'ext-background',
    path: 'extension/src/background/serviceWorker.ts',
    name: 'serviceWorker.ts',
    category: 'extension',
    language: 'typescript',
    purpose: 'Manifest V3 background service worker resolving active portal support.',
    content: EXTENSION_BACKGROUND_TS,
  },
  {
    id: 'ext-content',
    path: 'extension/src/content/index.ts',
    name: 'index.ts',
    category: 'extension',
    language: 'typescript',
    purpose: 'On-demand content script responding to user-initiated job context checks.',
    content: EXTENSION_CONTENT_TS,
  },
  {
    id: 'ext-popup-html',
    path: 'extension/popup.html',
    name: 'popup.html',
    category: 'extension',
    language: 'html',
    purpose: 'HTML entry point for the extension popup interface.',
    content: EXTENSION_POPUP_HTML,
  },
  {
    id: 'ext-sidepanel-html',
    path: 'extension/sidepanel.html',
    name: 'sidepanel.html',
    category: 'extension',
    language: 'html',
    purpose: 'HTML entry point for the Chrome side panel interface.',
    content: EXTENSION_SIDEPANEL_HTML,
  },
  {
    id: 'ext-popup-tsx',
    path: 'extension/src/popup/main.tsx',
    name: 'popup/main.tsx',
    category: 'extension',
    language: 'tsx',
    purpose: 'React popup UI displaying detected portal status and opening the side panel.',
    content: EXTENSION_POPUP_TSX,
  },
  {
    id: 'ext-sidepanel-tsx',
    path: 'extension/src/sidepanel/main.tsx',
    name: 'sidepanel/main.tsx',
    category: 'extension',
    language: 'tsx',
    purpose: 'Initial React side panel shell for assisted review workflows.',
    content: EXTENSION_SIDEPANEL_TSX,
  },
  {
    id: 'ext-css',
    path: 'extension/src/index.css',
    name: 'index.css',
    category: 'extension',
    language: 'css',
    purpose: 'Tailwind v4 stylesheet shared by extension popup and side panel.',
    content: EXTENSION_CSS,
  },
  {
    id: 'docker-compose',
    path: 'docker-compose.yml',
    name: 'docker-compose.yml',
    category: 'docker',
    language: 'yaml',
    purpose: 'PostgreSQL 16 Alpine container with healthcheck, named volume, and optional pgAdmin profile.',
    content: DOCKER_COMPOSE_YML,
  },
  {
    id: 'root-gitignore',
    path: '.gitignore',
    name: '.gitignore',
    category: 'docker',
    language: 'text',
    purpose: 'Excludes secrets, build artifacts, node_modules, and IDE metadata from version control.',
    content: GITIGNORE_CONTENT,
  },
  {
    id: 'env-root',
    path: '.env.example',
    name: '.env.example',
    category: 'env',
    language: 'bash',
    purpose: 'Root Docker Compose environment variable template without real secrets.',
    content: ROOT_ENV_EXAMPLE,
  },
  {
    id: 'env-backend',
    path: 'backend/.env.example',
    name: 'backend/.env.example',
    category: 'env',
    language: 'bash',
    purpose: 'Spring Boot database, JWT, CORS, AI provider, and scheduler environment variables.',
    content: BACKEND_ENV_EXAMPLE,
  },
  {
    id: 'env-frontend',
    path: 'frontend/.env.example',
    name: 'frontend/.env.example',
    category: 'env',
    language: 'bash',
    purpose: 'Next.js public API base URL configuration.',
    content: FRONTEND_ENV_EXAMPLE,
  },
  {
    id: 'env-extension',
    path: 'extension/.env.example',
    name: 'extension/.env.example',
    category: 'env',
    language: 'bash',
    purpose: 'Chrome extension Vite API endpoint configuration.',
    content: EXTENSION_ENV_EXAMPLE,
  },
  {
    id: 'db-v1',
    path: 'backend/src/main/resources/db/migration/V1__init_schema.sql',
    name: 'V1__init_schema.sql',
    category: 'database',
    language: 'sql',
    purpose: 'Flyway V1 migration defining all 17 normalized tables, constraints, indexes, and 5 portal records.',
    content: FLYWAY_V1_SQL,
  },
];
