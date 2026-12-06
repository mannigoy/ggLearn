import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { myAttempts } from '../../services/attemptApi.js';
import { getCourse } from '../../services/courseApi.js';
import { listQuestions } from '../../services/questionApi.js';
import { getQuiz } from '../../services/quizApi.js';
import QuizScreen from './QuizScreen';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() } }));
jest.mock('../../context/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/questionApi.js', () => ({ listQuestions: jest.fn() }));
jest.mock('../../services/quizApi.js', () => ({ getQuiz: jest.fn() }));
jest.mock('../../services/courseApi.js', () => ({ getCourse: jest.fn() }));
jest.mock('../../services/attemptApi.js', () => ({ myAttempts: jest.fn(), submitAttempt: jest.fn() }));

const STUDENT = { uid: 's1', role: 'student' };
const OTHER_TEACHER = { uid: 't9', role: 'teacher' };

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ profile: STUDENT });
  getQuiz.mockResolvedValue({ id: 'q1', courseId: 'c1', lessonId: 'l1', title: 'Rain quiz', passingScore: 1, totalPoints: 1 });
  getCourse.mockResolvedValue({ id: 'c1', teacherUid: 't1' });
  listQuestions.mockResolvedValue([{ id: 'x1', questionText: 'What falls?', choices: ['Rain', 'Rocks'], order: 1 }]);
  myAttempts.mockResolvedValue([{ score: 1, total: 1 }]);
});

describe('QuizScreen back button', () => {
  it('goes back to the lesson when possible', async () => {
    router.canGoBack.mockReturnValue(true);
    await render(<QuizScreen id="q1" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to lesson' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('falls back to the lesson route once the quiz has loaded', async () => {
    router.canGoBack.mockReturnValue(false);
    await render(<QuizScreen id="q1" />);
    await screen.findByText('Rain quiz');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to lesson' }));
    expect(router.replace).toHaveBeenCalledWith('/lesson/l1');
  });
});

describe('QuizScreen by role', () => {
  it('lets a student take the quiz, with their past best', async () => {
    await render(<QuizScreen id="q1" />);
    expect(await screen.findByRole('button', { name: 'Submit answers' })).toBeTruthy();
    expect(screen.getByText('Best so far: 1 of 1')).toBeTruthy();
    expect(getCourse).toHaveBeenCalledWith('c1');
    expect(myAttempts).toHaveBeenCalledWith('q1');
  });

  it('shows a teacher from another course the preview, without loading attempts', async () => {
    useAuth.mockReturnValue({ profile: OTHER_TEACHER });
    await render(<QuizScreen id="q1" />);
    expect(await screen.findByText('Only students can take quizzes.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Submit answers' })).toBeNull();
    expect(myAttempts).not.toHaveBeenCalled();
  });

  it('gives the course teacher the question editor, without loading attempts', async () => {
    useAuth.mockReturnValue({ profile: { uid: 't1', role: 'teacher' } });
    await render(<QuizScreen id="q1" />);
    expect(await screen.findByRole('button', { name: 'Add question' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Submit answers' })).toBeNull();
    expect(myAttempts).not.toHaveBeenCalled();
  });

  it('lets a student take a GG Learn quiz without loading a course', async () => {
    router.canGoBack.mockReturnValue(false);
    getQuiz.mockResolvedValue({ id: 'system-life', courseId: null, lessonId: null, system: true, topic: 'life',
      title: 'Life Science check', passingScore: 1, totalPoints: 1 });
    await render(<QuizScreen id="system-life" />);
    expect(await screen.findByRole('button', { name: 'Submit answers' })).toBeTruthy();
    expect(getCourse).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(router.replace).toHaveBeenCalledWith('/courses');
  });

  it('shows an admin the GG Learn quiz preview, not the editor', async () => {
    useAuth.mockReturnValue({ profile: { uid: 'a1', role: 'admin' } });
    getQuiz.mockResolvedValue({ id: 'system-life', courseId: null, lessonId: null, system: true, topic: 'life',
      title: 'Life Science check', passingScore: 1, totalPoints: 1 });
    await render(<QuizScreen id="system-life" />);
    expect(await screen.findByText('GG Learn quizzes can’t be changed.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add question' })).toBeNull();
  });

  it('never shows the old coming-soon note', async () => {
    await render(<QuizScreen id="q1" />);
    await screen.findByText('Rain quiz');
    expect(screen.queryByText('Taking quizzes is coming soon.')).toBeNull();
  });
});
