package com.studyflow.study.timer;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

/** The id is the user's id: {@code findById(userId)} is "this user's timer". */
public interface ActiveTimerRepository extends JpaRepository<ActiveTimer, UUID> {
}
