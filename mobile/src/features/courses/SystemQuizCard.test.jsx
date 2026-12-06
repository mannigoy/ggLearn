import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { listSystemQuizzes } from '../../services/quizApi.js';
import SystemQuizCard from './SystemQuizCard';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../../services/quizApi.js', () => ({ listSystemQuizzes: jest.fn() }));

const system = [
  { id: 'system-life', title: 'Life Science check', system: true, topic: 'life', passingScore: 3, totalPoints: 5 },
  { id: 'system-earth', title: 'Earth Science check', system: true, topic: 'earth', passingScore: 3, totalPoints: 5 },
];

beforeEach(() => {
  jest.clearAllMocks();
  listSystemQuizzes.mockResolvedValue(system);
});

describe('SystemQuizCard', () => {
  it('shows the GG Learn quiz for the course topic and opens it', async () => {
    await render(<SystemQuizCard topic="earth" />);
    expect(await screen.findByText('GG Learn quiz')).toBeTruthy();
    expect(screen.getByText('Earth Science check')).toBeTruthy();
    expect(screen.getByText('5 questions · pass with 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Open GG Learn quiz Earth Science check' }));
    expect(router.push).toHaveBeenCalledWith('/quiz/system-earth');
  });

  it('shows nothing when there is no GG Learn quiz for the topic', async () => {
    await render(<SystemQuizCard topic="physical" />);
    await screen.findByTestId('system-quiz-none');
    expect(screen.queryByText('GG Learn quiz')).toBeNull();
  });
});
