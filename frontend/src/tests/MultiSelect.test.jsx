import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MultiSelect } from '../components/ui/MultiSelect.jsx';

const TRACKS = [
  { value: 'frontend', label: 'Frontend Development', description: 'beginner · Development' },
  { value: 'backend', label: 'Backend Development', description: 'beginner · Development' },
  { value: 'data', label: 'Data Analysis', description: 'intermediate · Data' },
  { value: 'cloud', label: 'Cloud Computing', description: 'advanced · Infrastructure' },
  { value: 'mobile', label: 'Mobile Development', description: 'beginner · Development' },
  { value: 'devops', label: 'DevOps Engineering', description: 'intermediate · Infrastructure' },
  { value: 'security', label: 'Cybersecurity', description: 'advanced · Security' },
  { value: 'design', label: 'UI/UX Design', description: 'beginner · Design' },
];

function Harness({ initialSelected = [], ...props }) {
  const [selected, setSelected] = useState(initialSelected);
  return (
    <>
      <MultiSelect
        label="Selected learning tracks"
        options={TRACKS}
        selected={selected}
        onChange={setSelected}
        itemLabel="track"
        searchAriaLabel="Search learning tracks"
        placeholder="Choose learning tracks"
        noResultsMessage="No tracks match your search."
        {...props}
      />
      <div data-testid="selected-values">{JSON.stringify(selected)}</div>
    </>
  );
}

describe('MultiSelect', () => {
  it('selects and deselects multiple options with ordinary clicks and keeps the list open', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: /selected learning tracks/i }));
    expect(screen.getByRole('searchbox', { name: 'Search learning tracks' })).toBeInTheDocument();

    const frontend = screen.getByRole('checkbox', { name: /frontend development/i });
    const data = screen.getByRole('checkbox', { name: /data analysis/i });
    expect(frontend).not.toBeChecked();
    expect(data).not.toBeChecked();

    await user.click(frontend);
    await user.click(data);
    expect(frontend).toBeChecked();
    expect(data).toBeChecked();
    expect(screen.getByRole('button', { name: /selected learning tracks/i })).toHaveTextContent(
      '2 tracks selected',
    );
    expect(screen.getByTestId('selected-values')).toHaveTextContent('["frontend","data"]');
    expect(screen.getByRole('group', { name: 'Selected learning tracks' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    await user.click(frontend);
    expect(frontend).not.toBeChecked();
    expect(screen.getByRole('button', { name: /selected learning tracks/i })).toHaveTextContent(
      '1 track selected',
    );
    expect(screen.getByTestId('selected-values')).toHaveTextContent('["data"]');
  });

  it('shows selected options as removable chips and supports clearing all selections', async () => {
    const user = userEvent.setup();
    render(<Harness initialSelected={['frontend', 'backend']} />);

    expect(screen.getByText('Frontend Development')).toBeInTheDocument();
    expect(screen.getByText('Backend Development')).toBeInTheDocument();
    expect(screen.getByText('2 tracks selected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Frontend Development' }));
    expect(screen.getByTestId('selected-values')).toHaveTextContent('["backend"]');
    expect(
      screen.queryByRole('button', { name: 'Remove Frontend Development' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /selected learning tracks/i }));
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByTestId('selected-values')).toHaveTextContent('[]');
    expect(screen.getByText('Choose learning tracks')).toBeInTheDocument();
  });

  it('deduplicates initial selections and reports an initial duplicate only once', () => {
    render(<Harness initialSelected={['frontend', 'frontend', 'data']} />);
    expect(screen.getByText('2 tracks selected')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Remove Frontend Development' })).toHaveLength(1);
  });

  it('filters long option lists with the search field without closing the dropdown', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: /selected learning tracks/i }));
    await user.type(screen.getByRole('searchbox', { name: 'Search learning tracks' }), 'cloud');
    expect(screen.getByRole('checkbox', { name: /cloud computing/i })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /frontend development/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /cloud computing/i }));
    expect(screen.getByTestId('selected-values')).toHaveTextContent('["cloud"]');
    expect(screen.getByRole('group', { name: 'Selected learning tracks' })).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search learning tracks' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search learning tracks' }), 'zzzz');
    expect(screen.getByText('No tracks match your search.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('checkbox', { name: /frontend development/i })).toBeInTheDocument();
  });

  it('omits the search field for short lists and closes on outside click while preserving selections', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        options={TRACKS.slice(0, 3)}
        placeholder="Choose learning tracks"
        initialSelected={['backend']}
      />,
    );

    const trigger = screen.getByRole('button', { name: /selected learning tracks/i });
    await user.click(trigger);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /data analysis/i }));
    expect(screen.getByTestId('selected-values')).toHaveTextContent('["backend","data"]');

    fireEvent.mouseDown(document.body);
    expect(
      screen.queryByRole('group', { name: 'Selected learning tracks' }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('selected-values')).toHaveTextContent('["backend","data"]');

    await user.click(trigger);
    expect(screen.getByRole('checkbox', { name: /backend development/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /data analysis/i })).toBeChecked();
  });

  it('closes on touch outside and with Done or Escape', async () => {
    const user = userEvent.setup();
    render(<Harness initialSelected={['frontend']} />);
    const trigger = screen.getByRole('button', { name: /selected learning tracks/i });

    await user.click(trigger);
    expect(screen.getByRole('group', { name: 'Selected learning tracks' })).toBeInTheDocument();
    fireEvent.touchStart(document.body);
    expect(
      screen.queryByRole('group', { name: 'Selected learning tracks' }),
    ).not.toBeInTheDocument();

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(
      screen.queryByRole('group', { name: 'Selected learning tracks' }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('group', { name: 'Selected learning tracks' }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('renders loading, empty, and error states with a retry action', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<Harness options={[]} loading />);

    await user.click(screen.getByRole('button', { name: /selected learning tracks/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading options…');
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    rerender(<Harness options={[]} loading={false} emptyMessage="No tracks are available yet." />);
    expect(screen.getByText('No tracks are available yet.')).toBeInTheDocument();

    rerender(
      <Harness
        options={[]}
        loading={false}
        error={{ message: 'Track catalog unavailable.' }}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Track catalog unavailable.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
