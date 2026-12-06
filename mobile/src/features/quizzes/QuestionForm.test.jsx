import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import QuestionForm from './QuestionForm';

const type = (label, value) => fireEvent.changeText(screen.getByLabelText(label), value);
const answer = (choice) => screen.getByRole('radio', { name: choice });
const checked = (choice) => answer(choice).props.accessibilityState.checked;

const fillBasic = async () => {
  await type('Question', 'What grows?');
  await type('Choice 1', 'Seeds');
  await type('Choice 2', 'Rocks');
};

describe('QuestionForm', () => {
  it('saves a trimmed question', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    await render(<QuestionForm onSave={onSave} onCancel={jest.fn()} />);
    await type('Question', '  What grows?  ');
    await type('Choice 1', ' Seeds ');
    await type('Choice 2', 'Rocks');
    await fireEvent.press(answer('Seeds'));
    await fireEvent.press(screen.getByRole('button', { name: 'Save question' }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({ questionText: 'What grows?', choices: ['Seeds', 'Rocks'], correctAnswer: 'Seeds' }),
    );
  });

  it('clears the correct answer when that choice is edited', async () => {
    await render(<QuestionForm onSave={jest.fn()} onCancel={jest.fn()} />);
    await fillBasic();
    await fireEvent.press(answer('Seeds'));
    expect(checked('Seeds')).toBe(true);
    await type('Choice 1', 'Seed');
    expect(checked('Seed')).toBe(false);
  });

  it('clears the correct answer when that choice is removed', async () => {
    await render(<QuestionForm onSave={jest.fn()} onCancel={jest.fn()} />);
    await fillBasic();
    await fireEvent.press(screen.getByRole('button', { name: 'Add a choice' }));
    await type('Choice 3', 'Sun');
    await fireEvent.press(answer('Seeds'));
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Choice 1' }));
    expect(screen.queryByRole('radio', { name: 'Seeds' })).toBeNull();
    expect(checked('Rocks')).toBe(false);
    expect(checked('Sun')).toBe(false);
  });

  it('keeps the correct answer when a different choice is edited', async () => {
    await render(<QuestionForm onSave={jest.fn()} onCancel={jest.fn()} />);
    await fillBasic();
    await fireEvent.press(answer('Seeds'));
    await type('Choice 2', 'Soil');
    expect(checked('Seeds')).toBe(true);
  });

  it('rejects duplicate choices in any letter case', async () => {
    const onSave = jest.fn();
    await render(<QuestionForm onSave={onSave} onCancel={jest.fn()} />);
    await type('Question', 'What grows?');
    await type('Choice 1', 'Seeds');
    await type('Choice 2', 'SEEDS');
    await fireEvent.press(screen.getByRole('button', { name: 'Save question' }));
    expect(await screen.findByText('Choices must be different.')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('stops at six choices', async () => {
    await render(<QuestionForm onSave={jest.fn()} onCancel={jest.fn()} />);
    for (let i = 0; i < 4; i++) await fireEvent.press(screen.getByRole('button', { name: 'Add a choice' }));
    expect(screen.getByLabelText('Choice 6')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add a choice' }).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('starts from an existing question when editing', async () => {
    await render(
      <QuestionForm
        initial={{ questionText: 'What grows?', choices: ['Seeds', 'Rocks'], correctAnswer: 'Rocks' }}
        onSave={jest.fn()}
        onCancel={jest.fn()}
      />,
    );
    expect(screen.getByText('Edit question')).toBeTruthy();
    expect(checked('Rocks')).toBe(true);
  });
});
