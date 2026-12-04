import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '../../lib/api.js';
import { createQuiz, deleteQuiz, updateQuiz } from '../../services/quizApi.js';
import LessonView from './LessonView';
import StaffQuizControls from './StaffQuizControls';

jest.mock('../../services/quizApi.js', () => ({ createQuiz: jest.fn(), updateQuiz: jest.fn(), deleteQuiz: jest.fn() }));

const quizzes = [{ id: 'z1', title: 'Plants check', passingScore: 2, totalPoints: 3 }];
const bundle = { lesson: { id: 'l1', title: 'Seeds', topic: 'life', content: '' }, courseTitle: 'Plants', experiments: [], quizzes };

const type = (label, value) => fireEvent.changeText(screen.getByLabelText(label), value);

beforeEach(() => {
  jest.clearAllMocks();
  createQuiz.mockResolvedValue({ id: 'z2' });
  updateQuiz.mockResolvedValue({ id: 'z1' });
  deleteQuiz.mockResolvedValue(null);
});

describe('LessonView staff controls', () => {
  it('shows Add quiz to staff', async () => {
    await render(<LessonView bundle={bundle} staff onOpenQuiz={jest.fn()} onChanged={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Add quiz' })).toBeTruthy();
  });

  it('hides it from students', async () => {
    await render(<LessonView bundle={bundle} staff={false} onOpenQuiz={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Add quiz' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit quiz Plants check' })).toBeNull();
  });
});

describe('StaffQuizControls', () => {
  it('creates a quiz with a trimmed title and a number score', async () => {
    const onChanged = jest.fn();
    await render(<StaffQuizControls lessonId="l1" quizzes={quizzes} onChanged={onChanged} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add quiz' }));
    await type('Title', '  Seeds check  ');
    await type('Passing score', '2');
    await fireEvent.press(screen.getByRole('button', { name: 'Save quiz' }));
    await waitFor(() => expect(createQuiz).toHaveBeenCalledWith('l1', { title: 'Seeds check', passingScore: 2 }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Save quiz' })).toBeNull();
  });

  it('will not save a passing score above the question count', async () => {
    await render(<StaffQuizControls lessonId="l1" quizzes={quizzes} onChanged={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Edit quiz Plants check' }));
    expect(screen.getByLabelText('Title').props.value).toBe('Plants check');
    await type('Passing score', '4');
    await fireEvent.press(screen.getByRole('button', { name: 'Save quiz' }));
    expect(await screen.findByText('Use a number from 0 to 3.')).toBeTruthy();
    expect(updateQuiz).not.toHaveBeenCalled();
  });

  it('edits a quiz', async () => {
    const onChanged = jest.fn();
    await render(<StaffQuizControls lessonId="l1" quizzes={quizzes} onChanged={onChanged} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Edit quiz Plants check' }));
    await type('Passing score', '3');
    await fireEvent.press(screen.getByRole('button', { name: 'Save quiz' }));
    await waitFor(() => expect(updateQuiz).toHaveBeenCalledWith('z1', { title: 'Plants check', passingScore: 3 }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it('shows a server error on the form', async () => {
    createQuiz.mockRejectedValue(new ApiError(403, 'Only this course’s teacher or an admin can do that.'));
    await render(<StaffQuizControls lessonId="l1" quizzes={quizzes} onChanged={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add quiz' }));
    await type('Title', 'Seeds check');
    await fireEvent.press(screen.getByRole('button', { name: 'Save quiz' }));
    expect(await screen.findByText('Only this course’s teacher or an admin can do that.')).toBeTruthy();
  });

  it('deletes a quiz after confirming', async () => {
    const onChanged = jest.fn();
    await render(<StaffQuizControls lessonId="l1" quizzes={quizzes} onChanged={onChanged} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete quiz Plants check' }));
    expect(screen.getByText('Delete this quiz? Its questions and student results are removed too.')).toBeTruthy();
    expect(deleteQuiz).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, Delete quiz Plants check' }));
    await waitFor(() => expect(deleteQuiz).toHaveBeenCalledWith('z1'));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it('shows a delete error inline', async () => {
    deleteQuiz.mockRejectedValue(new ApiError(0, 'You’re offline. Check your internet and try again.'));
    await render(<StaffQuizControls lessonId="l1" quizzes={quizzes} onChanged={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete quiz Plants check' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, Delete quiz Plants check' }));
    expect(await screen.findByText('You’re offline. Check your internet and try again.')).toBeTruthy();
  });
});
