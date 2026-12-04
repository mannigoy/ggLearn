import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { listCourses } from '../../services/courseApi.js';
import StaffCourses from './StaffCourses';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (cb) => {
    require('react').useEffect(() => cb(), [cb]);
  },
}));
jest.mock('../../context/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/courseApi.js', () => ({ listCourses: jest.fn() }));

const courses = [{ id: 'c1', title: 'Plants', gradeLevel: '3', topic: 'life', teacherName: 'Mr Lee' }];

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ profile: { uid: 't1', role: 'teacher' } });
  listCourses.mockResolvedValue(courses);
});

describe('StaffCourses', () => {
  it('shows a teacher their own courses', async () => {
    await render(<StaffCourses />);
    expect(await screen.findByText('My courses')).toBeTruthy();
    expect(listCourses).toHaveBeenCalledWith({ mine: true });
    expect(screen.getByText('Plants')).toBeTruthy();
  });

  it('shows an admin every course', async () => {
    useAuth.mockReturnValue({ profile: { uid: 'a1', role: 'admin' } });
    await render(<StaffCourses />);
    expect(await screen.findByText('All courses')).toBeTruthy();
    expect(listCourses).toHaveBeenCalledWith();
  });

  it('opens a course', async () => {
    await render(<StaffCourses />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Open course Plants' }));
    expect(router.push).toHaveBeenCalledWith('/course/c1');
  });

  it('points to the website when there are no courses', async () => {
    listCourses.mockResolvedValue([]);
    await render(<StaffCourses />);
    expect(await screen.findByText('No courses yet.')).toBeTruthy();
    expect(screen.getByText('Create one on the GG Learn website.')).toBeTruthy();
  });
});
