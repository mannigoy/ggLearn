import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '../../lib/api.js';
import { submitAttempt } from '../../services/attemptApi.js';
import TakeQuiz from './TakeQuiz';

jest.mock('../../services/attemptApi.js', () => ({ submitAttempt: jest.fn() }));

const quiz = { id: 'z1', title: 'Plants check', passingScore: 1, totalPoints: 2 };
// The server never sends correctAnswer to students; Water is the (hidden) right answer to q2.
const questions = [
  { id: 'q1', questionText: 'What grows?', choices: ['Seeds', 'Rocks'], order: 1 },
  { id: 'q2', questionText: 'What do plants drink?', choices: ['Sun', 'Water'], order: 2 },
];
const marked = { id: 'a1', quizId: 'z1', score: 1, total: 2, passed: true, passingScore: 1, results: { q1: true, q2: false } };

const pick = (choice, n) => fireEvent.press(screen.getByRole('radio', { name: `${choice}, question ${n}` }));
const submit = () => screen.getByRole('button', { name: 'Submit answers' });

beforeEach(() => {
  jest.clearAllMocks();
  submitAttempt.mockResolvedValue(marked);
});

describe('TakeQuiz', () => {
  it('shows the pass mark and no best score on a first try', async () => {
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    expect(screen.getByText('Pass with 1 of 2')).toBeTruthy();
    expect(screen.queryByText(/Best so far/)).toBeNull();
    expect(screen.getByLabelText('Question 1').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByLabelText('Question 2').props.accessibilityRole).toBe('radiogroup');
  });

  it('shows the best earlier score', async () => {
    await render(
      <TakeQuiz quiz={quiz} questions={questions} attempts={[{ score: 1, total: 2 }, { score: 2, total: 2 }]} onSubmitted={jest.fn()} />,
    );
    expect(screen.getByText('Best so far: 2 of 2')).toBeTruthy();
  });

  it('keeps Submit disabled until every question is answered', async () => {
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    expect(submit().props.accessibilityState.disabled).toBe(true);
    await pick('Seeds', 1);
    expect(screen.getByRole('radio', { name: 'Seeds, question 1' }).props.accessibilityState).toMatchObject({ checked: true });
    expect(submit().props.accessibilityState.disabled).toBe(true);
    await pick('Sun', 2);
    expect(submit().props.accessibilityState.disabled).toBe(false);
  });

  it('submits once even when Submit is pressed twice quickly', async () => {
    let finish;
    submitAttempt.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    await pick('Seeds', 1);
    await pick('Sun', 2);
    const button = submit();
    await act(async () => {
      button.props.onPress?.();
      button.props.onPress?.();
      fireEvent.press(button);
    });
    expect(submitAttempt).toHaveBeenCalledTimes(1);
    expect(submitAttempt).toHaveBeenCalledWith('z1', { q1: 'Seeds', q2: 'Sun' });
    await act(async () => finish(marked));
  });

  it('shows the score, pass and right or wrong, never the correct answer', async () => {
    const onSubmitted = jest.fn();
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={onSubmitted} />);
    await pick('Seeds', 1);
    await pick('Sun', 2);
    await fireEvent.press(submit());

    expect(await screen.findByText('1 of 2')).toBeTruthy();
    expect(screen.getByText('Passed')).toBeTruthy();
    expect(screen.getByText('Right')).toBeTruthy();
    expect(screen.getByText('Wrong')).toBeTruthy();
    // Water only appears as the choice it always was: nothing points to it as the answer.
    expect(screen.getAllByText('Water')).toHaveLength(1);
    expect(screen.queryByText(/correct/i)).toBeNull();
    expect(onSubmitted).toHaveBeenCalledTimes(1);
  });

  it('says Not yet when the attempt did not pass', async () => {
    submitAttempt.mockResolvedValue({ ...marked, score: 0, passed: false, results: { q1: false, q2: false } });
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    await pick('Rocks', 1);
    await pick('Sun', 2);
    await fireEvent.press(submit());
    expect(await screen.findByText('Not yet')).toBeTruthy();
  });

  it('shows a server error inline and keeps the answers', async () => {
    submitAttempt.mockRejectedValue(new ApiError(400, 'This quiz has changed. Reload it and try again.'));
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    await pick('Seeds', 1);
    await pick('Sun', 2);
    await fireEvent.press(submit());
    expect(await screen.findByText('This quiz has changed. Reload it and try again.')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Seeds, question 1' }).props.accessibilityState).toMatchObject({ checked: true });
  });

  it('Try again clears the answers and the result', async () => {
    await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    await pick('Seeds', 1);
    await pick('Sun', 2);
    await fireEvent.press(submit());
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByText('1 of 2')).toBeNull());
    screen.getAllByRole('radio').forEach((r) => expect(r.props.accessibilityState).toMatchObject({ checked: false }));
    expect(submit().props.accessibilityState.disabled).toBe(true);
  });

  it('after a reload with a question removed, sends only the current questions and clears the error', async () => {
    submitAttempt.mockRejectedValueOnce(new ApiError(400, 'This quiz has changed. Reload it and try again.'));
    const view = await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    await pick('Seeds', 1);
    await pick('Sun', 2);
    await fireEvent.press(submit());
    await screen.findByText('This quiz has changed. Reload it and try again.');

    await view.rerender(<TakeQuiz quiz={quiz} questions={[questions[0]]} attempts={[]} onSubmitted={jest.fn()} />);
    expect(screen.queryByText('This quiz has changed. Reload it and try again.')).toBeNull();
    await fireEvent.press(submit());
    await waitFor(() => expect(submitAttempt).toHaveBeenLastCalledWith('z1', { q1: 'Seeds' }));
  });

  it('after a choice is renamed, asks for that answer again instead of sending the old text', async () => {
    const view = await render(<TakeQuiz quiz={quiz} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    await pick('Seeds', 1);
    await pick('Sun', 2);
    const renamed = [questions[0], { ...questions[1], choices: ['Sunlight', 'Water'] }];
    await view.rerender(<TakeQuiz quiz={quiz} questions={renamed} attempts={[]} onSubmitted={jest.fn()} />);
    expect(submit().props.accessibilityState.disabled).toBe(true);
    await pick('Sunlight', 2);
    await fireEvent.press(submit());
    await waitFor(() => expect(submitAttempt).toHaveBeenCalledWith('z1', { q1: 'Seeds', q2: 'Sunlight' }));
  });

  it('caps the pass mark at the number of questions', async () => {
    await render(<TakeQuiz quiz={{ ...quiz, passingScore: 3 }} questions={questions} attempts={[]} onSubmitted={jest.fn()} />);
    expect(screen.getByText('Pass with 2 of 2')).toBeTruthy();
  });

  it('says so when the quiz has no questions', async () => {
    await render(<TakeQuiz quiz={{ ...quiz, totalPoints: 0 }} questions={[]} attempts={[]} onSubmitted={jest.fn()} />);
    expect(screen.getByText('No questions yet. Check back soon.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Submit answers' })).toBeNull();
  });
});
