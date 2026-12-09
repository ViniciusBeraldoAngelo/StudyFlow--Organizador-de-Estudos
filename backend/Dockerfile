# Build stage: compiles the API with the Maven wrapper
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline
COPY src/ src/
RUN ./mvnw -B -q package -DskipTests

# Runtime stage: only the JRE and the application jar
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 1001 studyflow
COPY --from=build /app/target/studyflow-api-*.jar app.jar
USER studyflow
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
