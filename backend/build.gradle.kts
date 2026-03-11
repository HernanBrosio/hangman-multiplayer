import org.jetbrains.kotlin.gradle.tasks.KotlinCompile

plugins {
    id("org.springframework.boot") version "3.2.3"
    id("io.spring.dependency-management") version "1.1.4"
    kotlin("jvm") version "1.9.22"
    kotlin("plugin.spring") version "1.9.22"  // Hace las clases de Spring "open" automáticamente
    kotlin("plugin.jpa") version "1.9.22"     // Genera constructores vacíos para las entidades JPA
}

group = "com.hangman"
version = "0.0.1-SNAPSHOT"

java {
    sourceCompatibility = JavaVersion.VERSION_17
}

repositories {
    mavenCentral()
}

dependencies {
    // Web REST
    implementation("org.springframework.boot:spring-boot-starter-web")

    // WebSockets con STOMP (protocolo de mensajería sobre WS)
    implementation("org.springframework.boot:spring-boot-starter-websocket")

    // Seguridad (JWT + filtros)
    implementation("org.springframework.boot:spring-boot-starter-security")

    // ORM con JPA (Hibernate por debajo)
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")

    // Validaciones (@NotBlank, @Email, etc.)
    implementation("org.springframework.boot:spring-boot-starter-validation")

    // Soporte de Kotlin para Jackson (serialización JSON)
    implementation("com.fasterxml.jackson.module:jackson-module-kotlin")

    // Reflexión de Kotlin (necesaria para Spring)
    implementation("org.jetbrains.kotlin:kotlin-reflect")

    // Migraciones de DB automáticas al arrancar
    implementation("org.flywaydb:flyway-core")

    // JWT: generación y validación de tokens
    implementation("io.jsonwebtoken:jjwt-api:0.12.3")
    runtimeOnly("io.jsonwebtoken:jjwt-impl:0.12.3")
    runtimeOnly("io.jsonwebtoken:jjwt-jackson:0.12.3")

    // Driver PostgreSQL
    runtimeOnly("org.postgresql:postgresql")

    // Tests
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.security:spring-security-test")
}

tasks.withType<KotlinCompile> {
    kotlinOptions {
        freeCompilerArgs += "-Xjsr305=strict" // null safety estricto
        jvmTarget = "17"
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
}
