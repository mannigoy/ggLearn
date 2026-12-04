import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useAuth } from '../../context/AuthContext.jsx';
import { ApiError } from '../../lib/api.js';
import { setMyGrade } from '../../services/profileApi.js';
import MyGrade from './MyGrade';

jest.mock('../../context/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/profileApi.js', () => ({ setMyGrade: jest.fn() }));

let auth;
beforeEach(() => {
  jest.clearAllMocks();
  auth = { profile: { uid: 's1', role: 'student', gradeLevel: '3' }, refreshProfile: jest.fn().mockResolvedValue(undefined) };
  useAuth.mockImplementation(() => auth);
  setMyGrade.mockResolvedValue({});
});

describe('MyGrade', () => {
  it('shows the student’s grade as chosen', async () => {
    await render(<MyGrade />);
    expect(screen.getByLabelText('My grade').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Grade 3' }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByRole('radio', { name: 'Kindergarten' }).props.accessibilityState).toMatchObject({ checked: false });
  });

  it('saves a new grade and refreshes the profile', async () => {
    await render(<MyGrade />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Grade 4' }));
    await waitFor(() => expect(setMyGrade).toHaveBeenCalledWith('4'));
    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
  });

  it('asks a student without a grade to pick one', async () => {
    auth.profile = { uid: 's1', role: 'student' };
    await render(<MyGrade />);
    expect(screen.getByText('Pick your grade to join the grade leaderboard.')).toBeTruthy();
  });

  it('shows an error when saving fails', async () => {
    setMyGrade.mockRejectedValue(new ApiError(0, 'You’re offline. Check your internet and try again.'));
    await render(<MyGrade />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Grade 4' }));
    expect(await screen.findByText('You’re offline. Check your internet and try again.')).toBeTruthy();
  });
});
