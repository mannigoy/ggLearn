package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.Map;
import java.util.Optional;

import static com.gglearn.backend.service.Fixtures.assertStatus;
import static com.gglearn.backend.service.Fixtures.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** A student's grade: chosen at sign-up on mobile, changeable on the Me tab. */
class GradeTest {

	private final UserRepository users = mock(UserRepository.class);
	private final UserService service = new UserService(users);
	private static final AuthUser NEW = new AuthUser("new-1", "new@example.com");

	@Test
	void studentSignUpStoresTheGrade() {
		when(users.findById("new-1")).thenReturn(Optional.of(user("new-1", "student")));

		service.register(NEW, "Ana Cruz", "student", "3");

		verify(users).create("new-1", "Ana Cruz", "new@example.com", "student");
		verify(users).update("new-1", Map.of("gradeLevel", "3"));
	}

	@Test
	void signUpWithoutAGradeStoresNone() {
		when(users.findById("new-1")).thenReturn(Optional.of(user("new-1", "student")));

		service.register(NEW, "Ana Cruz", "student", null);

		verify(users, never()).update(anyString(), anyMap());
	}

	@Test
	void teacherSignUpIgnoresAGrade() {
		when(users.findById("new-1")).thenReturn(Optional.of(user("new-1", "pending_teacher")));

		service.register(NEW, "Mr Lee", "teacher", "3");

		verify(users, never()).update(anyString(), anyMap());
	}

	@Test
	void badGradeAtSignUpIs400BeforeAnythingIsStored() {
		assertThatThrownBy(() -> service.register(NEW, "Ana Cruz", "student", "7"))
				.isInstanceOfSatisfying(ApiException.class, (e) -> {
					assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
					assertThat(e.getMessage()).isEqualTo("Pick a grade.");
				});
		verify(users, never()).create(anyString(), anyString(), anyString(), anyString());
	}

	@Test
	void studentCanChangeTheirGrade() {
		when(users.findById("s-1")).thenReturn(Optional.of(user("s-1", "student")));

		service.setGrade(new AuthUser("s-1", "s@example.com"), " K ");

		verify(users).update("s-1", Map.of("gradeLevel", "K"));
	}

	@Test
	void onlyStudentsHaveAGrade() {
		when(users.findById("t-1")).thenReturn(Optional.of(user("t-1", "teacher")));

		assertStatus(HttpStatus.FORBIDDEN, () -> service.setGrade(new AuthUser("t-1", "t@example.com"), "3"));
	}

	@Test
	void unknownGradeIs400() {
		when(users.findById("s-1")).thenReturn(Optional.of(user("s-1", "student")));

		assertStatus(HttpStatus.BAD_REQUEST, () -> service.setGrade(new AuthUser("s-1", "s@example.com"), "Grade 3"));
	}
}
