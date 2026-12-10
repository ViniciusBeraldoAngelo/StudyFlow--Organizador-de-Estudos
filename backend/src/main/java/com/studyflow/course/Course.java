package com.studyflow.course;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** An online course the student follows. It always belongs to one user (RN10). */
@Entity
@Table(name = "courses")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "owner_id", nullable = false, updatable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 120)
    private String institution;

    @Column(length = 500)
    private String link;

    @Column(nullable = false, length = 7)
    private String color;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private CourseStatus status;

    @Column(name = "target_date")
    private LocalDate targetDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Course() {
        // required by JPA
    }

    public Course(UUID ownerId, CourseDetails details, CourseStatus status, Instant now) {
        this.ownerId = ownerId;
        this.status = status;
        this.createdAt = now;
        apply(details, now);
    }

    /** Replaces the editable details (name, institution, link, color, target date). */
    public void apply(CourseDetails details, Instant now) {
        this.name = details.name();
        this.institution = details.institution();
        this.link = details.link();
        this.color = details.color();
        this.targetDate = details.targetDate();
        this.updatedAt = now;
    }

    public void changeStatus(CourseStatus status, Instant now) {
        this.status = status;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public String getName() {
        return name;
    }

    public String getInstitution() {
        return institution;
    }

    public String getLink() {
        return link;
    }

    public String getColor() {
        return color;
    }

    public CourseStatus getStatus() {
        return status;
    }

    public LocalDate getTargetDate() {
        return targetDate;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
