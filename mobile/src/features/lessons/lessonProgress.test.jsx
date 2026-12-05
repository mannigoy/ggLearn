import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useAuth } from '../../context/AuthContext.jsx';
import { ApiError } from '../../lib/api.js';
import { getCourse } from '../../services/courseApi.js';
import { listExperiments } from '../../services/experimentApi.js';
import { getLesson } from '../../services/lessonApi.js';
import { completeLesson, myLessonProgress, saveTicks } from '../../services/progressApi.js';
import { listQuizzes } from '../../services/quizApi.js';
import LessonScreen from './LessonScreen';

const mockFocus = { cb: null };
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() },
  useFocusEffect: (cb) => {
    require('react').useEffect(() => {
      mockFocus.cb = cb;
      return cb();
    }, [cb]);
  },
}));
jest.mock('../../context/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/courseApi.js', () => ({ getCourse: jest.fn() }));
jest.mock('../../services/lessonApi.js', () => ({ getLesson: jest.fn() }));
jest.mock('../../services/experimentApi.js', () => ({ listExperiments: jest.fn() }));
jest.mock('../../services/quizApi.js', () => ({ listQuizzes: jest.fn() }));
jest.mock('../../services/progressApi.js', () => ({ myLessonProgress: jest.fn(), saveTicks: jest.fn(), completeLesson: jest.fn() }));

const fresh = { lessonId: 'l1', ticks: {}, completedAt: null, quizzesLeft: [] };
const checked = (label) => screen.getByLabelText(label).props.accessibilityState.checked;
const markDone = () => screen.getByRole('button', { name: 'Mark as done' });

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ profile: { uid: 'u1', role: 'student' } });
  getLesson.mockResolvedValue({ id: 'l1', courseId: 'c1', title: 'Rain', topic: 'earth', content: 'Text' });
  getCourse.mockResolvedValue({ id: 'c1', title: 'Weather', teacherUid: 't1' });
  listExperiments.mockResolvedValue([{ id: 'e1', title: 'Cup test', materials: [], steps: ['Fill', 'Wait', 'Look'] }]);
  listQuizzes.mockResolvedValue([]);
  myLessonProgress.mockResolvedValue(fresh);
  saveTicks.mockResolvedValue({});
  completeLesson.mockResolvedValue({ ...fresh, completedAt: '2026-12-04T03:00:00Z' });
});

describe('lesson progress', () => {
  it('brings back saved ticks', async () => {
    myLessonProgress.mockResolvedValue({ ...fresh, ticks: { e1: [0, 2] } });
    await render(<LessonScreen id="l1" />);
    await screen.findByText('Cup test');
    expect(myLessonProgress).toHaveBeenCalledWith('l1');
    expect(checked('Step 1: Fill')).toBe(true);
    expect(checked('Step 2: Wait')).toBe(false);
    expect(checked('Step 3: Look')).toBe(true);
  });

  it('saves every tick', async () => {
    myLessonProgress.mockResolvedValue({ ...fresh, ticks: { e1: [2] } });
    await render(<LessonScreen id="l1" />);
    await fireEvent.press(await screen.findByLabelText('Step 1: Fill'));
    await waitFor(() => expect(saveTicks).toHaveBeenCalledWith('l1', 'e1', [0, 2]));
    expect(checked('Step 1: Fill')).toBe(true);
  });

  it('undoes a tick that could not be saved and says why', async () => {
    saveTicks.mockRejectedValue(new ApiError(0, 'You’re offline. Check your internet and try again.'));
    await render(<LessonScreen id="l1" />);
    await fireEvent.press(await screen.findByLabelText('Step 1: Fill'));
    expect(await screen.findByText('You’re offline. Check your internet and try again.')).toBeTruthy();
    expect(checked('Step 1: Fill')).toBe(false);
  });

  it('marks the lesson done', async () => {
    await render(<LessonScreen id="l1" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Mark as done' }));
    await waitFor(() => expect(completeLesson).toHaveBeenCalledWith('l1'));
    expect(await screen.findByText(/^Lesson done/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark as done' })).toBeNull();
  });

  it('asks for the quiz first while one is left', async () => {
    myLessonProgress.mockResolvedValue({ ...fresh, quizzesLeft: ['q1'] });
    await render(<LessonScreen id="l1" />);
    await screen.findByText('Cup test');
    expect(markDone().props.accessibilityState.disabled).toBe(true);
    expect(screen.getByText('Pass the quiz first.')).toBeTruthy();
  });

  it('unlocks Mark as done when the student comes back after passing the quiz', async () => {
    myLessonProgress.mockResolvedValueOnce({ ...fresh, quizzesLeft: ['q1'] });
    await render(<LessonScreen id="l1" />);
    await screen.findByText('Pass the quiz first.');
    // The quiz screen was on top; coming back focuses the lesson again.
    await act(async () => mockFocus.cb());
    await waitFor(() => expect(markDone().props.accessibilityState.disabled).toBe(false));
    expect(screen.queryByText('Pass the quiz first.')).toBeNull();
  });

  it('sends quick taps one at a time, newest last', async () => {
    let finishFirst;
    saveTicks.mockReturnValueOnce(new Promise((resolve) => { finishFirst = resolve; }));
    await render(<LessonScreen id="l1" />);
    await fireEvent.press(await screen.findByLabelText('Step 1: Fill'));
    await fireEvent.press(screen.getByLabelText('Step 2: Wait'));
    expect(saveTicks).toHaveBeenCalledTimes(1);
    expect(saveTicks).toHaveBeenLastCalledWith('l1', 'e1', [0]);
    await act(async () => finishFirst({}));
    await waitFor(() => expect(saveTicks).toHaveBeenCalledTimes(2));
    expect(saveTicks).toHaveBeenLastCalledWith('l1', 'e1', [0, 1]);
    expect(checked('Step 2: Wait')).toBe(true);
  });

  it('after a failed save goes back to what the server last confirmed', async () => {
    myLessonProgress.mockResolvedValue({ ...fresh, ticks: { e1: [2] } });
    let failFirst;
    saveTicks.mockReturnValueOnce(new Promise((resolve, reject) => { failFirst = reject; }));
    await render(<LessonScreen id="l1" />);
    await fireEvent.press(await screen.findByLabelText('Step 1: Fill'));
    await fireEvent.press(screen.getByLabelText('Step 2: Wait'));
    await act(async () => failFirst(new Error('Could not save.')));
    expect(await screen.findByText('Could not save.')).toBeTruthy();
    expect(checked('Step 1: Fill')).toBe(false);
    expect(checked('Step 2: Wait')).toBe(false);
    expect(checked('Step 3: Look')).toBe(true);
    // The queued second tap is dropped rather than sent on top of a failure.
    expect(saveTicks).toHaveBeenCalledTimes(1);
  });

  it('shows the server’s reason when marking fails', async () => {
    completeLesson.mockRejectedValue(new ApiError(400, 'Pass every quiz in this lesson first.'));
    await render(<LessonScreen id="l1" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Mark as done' }));
    expect(await screen.findByText('Pass every quiz in this lesson first.')).toBeTruthy();
  });

  it('shows a finished lesson as done', async () => {
    myLessonProgress.mockResolvedValue({ ...fresh, completedAt: '2026-12-01T03:00:00Z' });
    await render(<LessonScreen id="l1" />);
    expect(await screen.findByText(/^Lesson done/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark as done' })).toBeNull();
  });

  it('staff see no progress controls and nothing is loaded for them', async () => {
    useAuth.mockReturnValue({ profile: { uid: 't1', role: 'teacher' } });
    await render(<LessonScreen id="l1" />);
    await screen.findByText('Cup test');
    expect(myLessonProgress).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Mark as done' })).toBeNull();
    await fireEvent.press(screen.getByLabelText('Step 1: Fill'));
    expect(saveTicks).not.toHaveBeenCalled();
  });
});
