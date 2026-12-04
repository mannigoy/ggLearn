import { fireEvent, render, screen } from '@testing-library/react-native';
import ListEditor from './ListEditor';
import Select from './Select';

const options = [
  { value: 'life', label: 'Life Science' },
  { value: 'earth', label: 'Earth Science' },
];

describe('Select', () => {
  it('renders radio rows with the chosen one checked', async () => {
    await render(<Select label="Topic" value="earth" options={options} onChange={jest.fn()} />);
    expect(screen.getByLabelText('Topic').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Earth Science' }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByRole('radio', { name: 'Life Science' }).props.accessibilityState).toMatchObject({ checked: false });
  });

  it('calls onChange with the option value', async () => {
    const onChange = jest.fn();
    await render(<Select label="Topic" value="" options={options} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Life Science' }));
    expect(onChange).toHaveBeenCalledWith('life');
  });

  it('shows an error and ignores presses when disabled', async () => {
    const onChange = jest.fn();
    await render(<Select label="Topic" value="" options={options} onChange={onChange} error="Pick a topic." disabled />);
    expect(screen.getByText('Pick a topic.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Life Science' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('ListEditor', () => {
  const setup = async (items, extra = {}) => {
    const onChange = jest.fn();
    await render(<ListEditor label="Choices" itemLabel="Choice" items={items} onChange={onChange} addLabel="Add a choice" {...extra} />);
    return onChange;
  };

  it('edits a row', async () => {
    const onChange = await setup(['Seeds', 'Rocks']);
    await fireEvent.changeText(screen.getByLabelText('Choice 2'), 'Soil');
    expect(onChange).toHaveBeenCalledWith(['Seeds', 'Soil']);
  });

  it('adds an empty row at the end', async () => {
    const onChange = await setup(['Seeds']);
    await fireEvent.press(screen.getByRole('button', { name: 'Add a choice' }));
    expect(onChange).toHaveBeenCalledWith(['Seeds', '']);
  });

  it('removes the right row, and keeps one empty row when the last goes', async () => {
    const onChange = await setup(['Seeds', 'Rocks', 'Sun']);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Choice 2' }));
    expect(onChange).toHaveBeenLastCalledWith(['Seeds', 'Sun']);
  });

  it('keeps one empty row after removing the only row', async () => {
    const onChange = await setup(['Seeds']);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Choice 1' }));
    expect(onChange).toHaveBeenCalledWith(['']);
  });

  it('moves rows up and down, disabled at the ends', async () => {
    const onChange = await setup(['A', 'B', 'C']);
    expect(screen.getByRole('button', { name: 'Move Choice 1 up' }).props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByRole('button', { name: 'Move Choice 3 down' }).props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Move Choice 2 up' }));
    expect(onChange).toHaveBeenLastCalledWith(['B', 'A', 'C']);
    await fireEvent.press(screen.getByRole('button', { name: 'Move Choice 2 down' }));
    expect(onChange).toHaveBeenLastCalledWith(['A', 'C', 'B']);
  });

  it('disables Add at the maximum', async () => {
    await setup(['A', 'B'], { max: 2 });
    expect(screen.getByRole('button', { name: 'Add a choice' }).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('shows one empty row for an empty list', async () => {
    await setup([]);
    expect(screen.getByLabelText('Choice 1').props.value).toBe('');
  });
});
