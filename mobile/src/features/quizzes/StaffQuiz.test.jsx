import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createQuestion, deleteQuestion, updateQuestion } from '../../services/questionApi.js';
import StaffQuiz from './StaffQuiz';

jest.mock('../../services/questionApi.js', () => ({
  createQuestion: jest.fn(),
  updateQuestion: jest.fn(),
  deleteQuestion: jest.fn(),
}));

const quiz = { id: 'z1', title: 'Plants check', passingScore: 1, totalPoints: 2 };
const questions = [
  { id: 'q1', questionText: 'What grows?', choices: ['Seeds', 'Rocks'], correctAnswer: 'Seeds', order: 0 },
  { id: 'q2', questionText: 'Missing choices?', correctAnswer: 'x', order: 1 },
];
const type = (label, value) => fireEvent.changeText(screen.getByLabelText(label), value);

beforeEach(() => {
  jest.clearAllMocks();
  createQuestion.mockResolvedValue({ id: 'q3' });
  updateQuestion.mockResolvedValue({ id: 'q1' });
  deleteQuestion.mockResolvedValue(null);
});

describe('StaffQuiz', () => {
  it('shows the quiz, its pass mark and marks the correct answer', async () => {
    await render(<StaffQuiz quiz={quiz} questions={questions} onChanged={jest.fn()} />);
    expect(screen.getByText('Plants check')).toBeTruthy();
    expect(screen.getByText('Pass with 1 of 2')).toBeTruthy();
    expect(screen.getByText('1. What grows?')).toBeTruthy();
    expect(screen.getByLabelText('Correct answer: Seeds')).toBeTruthy();
    expect(screen.queryByLabelText('Correct answer: Rocks')).toBeNull();
    // A question without choices still renders.
    expect(screen.getByText('2. Missing choices?')).toBeTruthy();
  });

  it('adds a question with a trimmed body', async () => {
    const onChanged = jest.fn();
    await render(<StaffQuiz quiz={quiz} questions={questions} onChanged={onChanged} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add question' }));
    await type('Question', ' What shines? ');
    await type('Choice 1', ' Sun ');
    await type('Choice 2', 'Mud');
    await fireEvent.press(screen.getByRole('radio', { name: 'Sun' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save question' }));
    await waitFor(() =>
      expect(createQuestion).toHaveBeenCalledWith('z1', { questionText: 'What shines?', choices: ['Sun', 'Mud'], correctAnswer: 'Sun' }),
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it('edits a question', async () => {
    const onChanged = jest.fn();
    await render(<StaffQuiz quiz={quiz} questions={questions} onChanged={onChanged} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Edit question 1' }));
    await type('Question', 'What grows tall?');
    await fireEvent.press(screen.getByRole('button', { name: 'Save question' }));
    await waitFor(() =>
      expect(updateQuestion).toHaveBeenCalledWith('q1', { questionText: 'What grows tall?', choices: ['Seeds', 'Rocks'], correctAnswer: 'Seeds' }),
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it('deletes a question after confirming', async () => {
    const onChanged = jest.fn();
    await render(<StaffQuiz quiz={quiz} questions={questions} onChanged={onChanged} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete question 1' }));
    expect(deleteQuestion).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, Delete question 1' }));
    await waitFor(() => expect(deleteQuestion).toHaveBeenCalledWith('q1'));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it('invites the first question on an empty quiz', async () => {
    await render(<StaffQuiz quiz={{ ...quiz, totalPoints: 0 }} questions={[]} onChanged={jest.fn()} />);
    expect(screen.getByText('No questions yet. Add the first one.')).toBeTruthy();
  });
});
