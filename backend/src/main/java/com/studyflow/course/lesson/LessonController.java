package com.studyflow.course.lesson;

import com.studyflow.shared.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/lessons")
public class LessonController {

    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    @GetMapping
    public List<LessonResponse> list(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId) {
        return lessonService.list(CurrentUser.id(token), courseId);
    }

    /** Parses a pasted index and returns what would be created. Saves nothing (HU01). */
    @PostMapping("/preview")
    public PreviewResponse preview(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @Valid @RequestBody PreviewRequest request) {
        return lessonService.preview(CurrentUser.id(token), courseId, request.text());
    }

    @PostMapping("/import")
    @ResponseStatus(HttpStatus.CREATED)
    public List<LessonResponse> importLessons(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @Valid @RequestBody ImportRequest request) {
        return lessonService.importLessons(CurrentUser.id(token), courseId, request.titles());
    }

    @PatchMapping("/{lessonId}")
    public LessonResponse rename(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @PathVariable UUID lessonId, @Valid @RequestBody RenameLessonRequest request) {
        return lessonService.rename(CurrentUser.id(token), courseId, lessonId, request.title());
    }

    @PutMapping("/order")
    public List<LessonResponse> reorder(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @Valid @RequestBody ReorderLessonsRequest request) {
        return lessonService.reorder(CurrentUser.id(token), courseId, request.lessonIds());
    }

    @DeleteMapping("/{lessonId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @PathVariable UUID lessonId) {
        lessonService.delete(CurrentUser.id(token), courseId, lessonId);
        return ResponseEntity.noContent().build();
    }

    /** Marks the lesson as completed (RF04). Calling it again changes nothing. */
    @PutMapping("/{lessonId}/completion")
    public LessonResponse complete(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @PathVariable UUID lessonId) {
        return lessonService.complete(CurrentUser.id(token), courseId, lessonId);
    }

    /** Undoes the completion, e.g. after a mistaken tap (Nielsen 3: user control). */
    @DeleteMapping("/{lessonId}/completion")
    public LessonResponse reopen(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @PathVariable UUID lessonId) {
        return lessonService.reopen(CurrentUser.id(token), courseId, lessonId);
    }

    /** RF08: the note about the lesson ("what I thought or learned"). Empty text removes it. */
    @PutMapping("/{lessonId}/note")
    public LessonResponse writeNote(@AuthenticationPrincipal Jwt token, @PathVariable UUID courseId,
            @PathVariable UUID lessonId, @Valid @RequestBody LessonNoteRequest request) {
        return lessonService.writeNote(CurrentUser.id(token), courseId, lessonId, request.text());
    }
}
