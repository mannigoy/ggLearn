import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useAuth } from '../../context/AuthContext.jsx';
import { getLeaderboard } from '../../services/leaderboardApi.js';
import Leaderboard from './Leaderboard';

jest.mock('expo-router', () => ({
  useFocusEffect: (cb) => {
    require('react').useEffect(() => cb(), [cb]);
  },
}));
jest.mock('../../context/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/leaderboardApi.js', () => ({ getLeaderboard: jest.fn() }));

const rows = [
  { rank: 1, studentUid: 's2', name: 'Ben O.', lessonsCompleted: 4, accuracy: 90, teacherAccuracy: 88, systemAccuracy: 100, me: false },
  { rank: 2, studentUid: 's1', name: 'Ana C.', lessonsCompleted: 3, accuracy: 70, teacherAccuracy: 70, systemAccuracy: null, me: true },
];

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ profile: { uid: 's1', role: 'student', gradeLevel: '3' } });
  getLeaderboard.mockResolvedValue({ scope: 'grade', value: '3', rows });
});

describe('Leaderboard', () => {
  it('opens on the student’s own grade and lists ranked rows', async () => {
    await render(<Leaderboard />);
    expect(await screen.findByText('Ben O.')).toBeTruthy();
    expect(getLeaderboard).toHaveBeenCalledWith({ grade: '3' });
    expect(screen.getByRole('radio', { name: 'Grade 3' }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByText('#1')).toBeTruthy();
    expect(screen.getByText('4 lessons')).toBeTruthy();
    expect(screen.getByText('Quizzes 88% · GG Learn 100%')).toBeTruthy();
    expect(screen.getByText('Ana C. (you)')).toBeTruthy();
    expect(screen.getByText('Quizzes 70% · GG Learn –')).toBeTruthy();
  });

  it('switches to another grade', async () => {
    await render(<Leaderboard />);
    await screen.findByText('Ben O.');
    await fireEvent.press(screen.getByRole('radio', { name: 'Grade 4' }));
    await waitFor(() => expect(getLeaderboard).toHaveBeenLastCalledWith({ grade: '4' }));
  });

  it('ranks by topic', async () => {
    await render(<Leaderboard />);
    await screen.findByText('Ben O.');
    await fireEvent.press(screen.getByRole('radio', { name: 'By topic' }));
    await waitFor(() => expect(getLeaderboard).toHaveBeenLastCalledWith({ topic: 'life' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Earth Science' }));
    await waitFor(() => expect(getLeaderboard).toHaveBeenLastCalledWith({ topic: 'earth' }));
    expect(screen.queryByRole('radio', { name: 'Grade 4' })).toBeNull();
  });

  it('starts teachers and students without a grade on Kindergarten, and tells the student why', async () => {
    useAuth.mockReturnValue({ profile: { uid: 's1', role: 'student' } });
    await render(<Leaderboard />);
    await screen.findByText('Ben O.');
    expect(getLeaderboard).toHaveBeenCalledWith({ grade: 'K' });
    expect(screen.getByText('Pick your grade on the Me tab to join a grade leaderboard.')).toBeTruthy();
  });

  it('says when no one is on the board', async () => {
    getLeaderboard.mockResolvedValue({ scope: 'grade', value: '3', rows: [] });
    await render(<Leaderboard />);
    expect(await screen.findByText('No one here yet.')).toBeTruthy();
  });
});
