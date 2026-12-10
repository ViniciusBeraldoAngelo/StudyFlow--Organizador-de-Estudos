package com.studyflow.course;

import com.studyflow.shared.security.CurrentUser;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    /** The user's courses, oldest first. {@code ?status=ACTIVE} narrows the list. */
    @GetMapping
    public List<CourseResponse> list(@AuthenticationPrincipal Jwt token,
            @RequestParam(required = false) CourseStatus status) {
        return courseService.list(CurrentUser.id(token), status);
    }

    @GetMapping("/{id}")
    public CourseResponse get(@AuthenticationPrincipal Jwt token, @PathVariable UUID id) {
        return courseService.get(CurrentUser.id(token), id);
    }

    @PostMapping
    public ResponseEntity<CourseResponse> create(@AuthenticationPrincipal Jwt token,
            @Valid @RequestBody CreateCourseRequest request) {
        CourseResponse created = courseService.create(CurrentUser.id(token), request);
        return ResponseEntity.created(URI.create("/api/v1/courses/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public CourseResponse update(@AuthenticationPrincipal Jwt token, @PathVariable UUID id,
            @Valid @RequestBody UpdateCourseRequest request) {
        return courseService.update(CurrentUser.id(token), id, request);
    }

    @PatchMapping("/{id}/status")
    public CourseResponse changeStatus(@AuthenticationPrincipal Jwt token, @PathVariable UUID id,
            @Valid @RequestBody StatusChangeRequest request) {
        return courseService.changeStatus(CurrentUser.id(token), id, request.status());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt token, @PathVariable UUID id) {
        courseService.delete(CurrentUser.id(token), id);
        return ResponseEntity.noContent().build();
    }
}
