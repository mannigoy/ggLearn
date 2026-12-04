import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '../../lib/api.js';
import { myMastery } from '../../services/masteryApi.js';
import MyMastery from './MyMastery';

const mockFocus = { cb: null };
jest.mock('expo-router', () => ({
  useFocusEffect: (cb) => {
    require('react').useEffect(() => {
      mockFocus.cb = cb;
      return cb();
    }, [cb]);
  },
}));
jest.mock('../../services/masteryApi.js', () => ({ myMastery: jest.fn() }));

const topics = [
  { topic: 'life', percent: 85, level: 'mastered', quizzesTaken: 2, quizzesAvailable: 2 },
  { topic: 'earth', percent: 40, level: 'learning', quizzesTaken: 1, quizzesAvailable: 3 },
  { topic: 'physical', percent: null, level: 'not_started', quizzesTaken: 0, quizzesAvailable: 0 },
];

beforeEach(() => {
  jest.clearAllMocks();
  myMastery.mockResolvedValue(topics);
});

describe('MyMastery', () => {
  it('lists the three topics in order with level, percent and quiz count', async () => {
    await render(<MyMastery />);
    expect(await screen.findByText('My science')).toBeTruthy();
    const names = screen.getAllByText(/ Science$/).map((n) => n.props.children);
    expect(names).toEqual(['Life Science', 'Earth Science', 'Physical Science']);
    expect(screen.getByText('Mastered')).toBeTruthy();
    expect(screen.getByText('85%')).toBeTruthy();
    expect(screen.getByText('1 of 3 quizzes')).toBeTruthy();
    expect(screen.getByText('Not started')).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();
  });

  it('gives each topic a progress bar screen readers can read', async () => {
    await render(<MyMastery />);
    const bar = await screen.findByLabelText('Life Science mastery');
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 85 });
    expect(screen.getByLabelText('Physical Science mastery').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 0 });
  });

  it('shows the error and retries', async () => {
    myMastery.mockRejectedValueOnce(new ApiError(0, 'Can’t reach the GG Learn server. Is the backend running?'));
    await render(<MyMastery />);
    expect(await screen.findByText('Can’t reach the GG Learn server. Is the backend running?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('My science')).toBeTruthy();
    expect(myMastery).toHaveBeenCalledTimes(2);
  });

  it('reloads when the tab regains focus', async () => {
    await render(<MyMastery />);
    await screen.findByText('My science');
    await act(async () => mockFocus.cb());
    expect(myMastery).toHaveBeenCalledTimes(2);
  });
});
