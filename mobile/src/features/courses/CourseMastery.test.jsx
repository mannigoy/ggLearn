import { render, screen } from '@testing-library/react-native';
import { courseMastery } from '../../services/masteryApi.js';
import CourseMastery from './CourseMastery';

jest.mock('../../services/masteryApi.js', () => ({ courseMastery: jest.fn() }));

const t = (topic, level, percent = null) => ({ topic, level, percent, quizzesTaken: 0, quizzesAvailable: 1 });
// The API sorts by name; the screen keeps its order.
const roster = [
  { studentUid: 's1', studentName: 'Ana', topics: [t('life', 'mastered', 90), t('earth', 'getting_there', 60), t('physical', 'not_started')] },
  { studentUid: 's2', studentName: 'ben', topics: [t('life', 'learning', 20), t('earth', 'not_started'), t('physical', 'not_started')] },
];

beforeEach(() => {
  jest.clearAllMocks();
  courseMastery.mockResolvedValue(roster);
});

describe('CourseMastery', () => {
  it('lists each student with a level per topic', async () => {
    await render(<CourseMastery courseId="c1" refreshKey={0} />);
    expect(await screen.findByText('Students')).toBeTruthy();
    expect(courseMastery).toHaveBeenCalledWith('c1');
    const names = screen.getAllByText(/^(Ana|ben)$/).map((n) => n.props.children);
    expect(names).toEqual(['Ana', 'ben']);
    expect(screen.getByText('Earth Science: Getting there')).toBeTruthy();
    expect(screen.getByText('Life Science: Learning')).toBeTruthy();
  });

  it('says when there are no students', async () => {
    courseMastery.mockResolvedValue([]);
    await render(<CourseMastery courseId="c1" refreshKey={0} />);
    expect(await screen.findByText('No students yet.')).toBeTruthy();
  });

  it('reloads when the course screen refreshes', async () => {
    const view = await render(<CourseMastery courseId="c1" refreshKey={0} />);
    await screen.findByText('Ana');
    await view.rerender(<CourseMastery courseId="c1" refreshKey={1} />);
    await screen.findByText('Ana');
    expect(courseMastery).toHaveBeenCalledTimes(2);
  });
});
