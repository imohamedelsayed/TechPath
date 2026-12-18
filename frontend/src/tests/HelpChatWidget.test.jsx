import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { HelpChatWidget } from '../components/help/HelpChatWidget.jsx';
import { FAQ_ITEMS, SUGGESTED_QUESTIONS } from '../data/helpFaq.js';
import { clearToken, setToken } from '../api/session.js';

function renderWidget() {
  return render(
    <MemoryRouter>
      <HelpChatWidget />
    </MemoryRouter>,
  );
}

describe('HelpChatWidget', () => {
  afterEach(() => {
    clearToken();
    window.localStorage.clear();
  });

  it('opens with the TechPath Assistant header and exact welcome message, and closes on Escape or close button', async () => {
    const user = userEvent.setup();
    renderWidget();

    const launcher = screen.getByRole('button', { name: 'Open TechPath Assistant' });
    expect(screen.queryByRole('dialog', { name: 'TechPath Assistant' })).not.toBeInTheDocument();

    await user.click(launcher);
    const dialog = screen.getByRole('dialog', { name: 'TechPath Assistant' });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'TechPath Assistant' })).toBeInTheDocument();
    expect(within(dialog).getByText('Your guide to smarter learning.')).toBeInTheDocument();
    expect(dialog.querySelector('img')).toHaveAttribute('src', '/techpath-logo.png');

    expect(within(dialog).getByText(/Hi! 👋 Welcome to TechPath\./)).toBeInTheDocument();
    expect(
      within(dialog).getByText(/I'm here to help you understand how TechPath works/i),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/What would you like to know\?/)).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'TechPath Assistant' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open TechPath Assistant' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Open TechPath Assistant' }));
    await user.click(screen.getByRole('button', { name: 'Close chat window' }));
    expect(screen.queryByRole('dialog', { name: 'TechPath Assistant' })).not.toBeInTheDocument();
  });

  it('renders all 10 suggested questions and returns each corresponding FAQ answer', async () => {
    const user = userEvent.setup();
    renderWidget();

    await user.click(screen.getByRole('button', { name: 'Open TechPath Assistant' }));
    const group = screen.getByRole('group', { name: 'Suggested FAQ questions' });

    expect(SUGGESTED_QUESTIONS).toHaveLength(10);
    for (const item of SUGGESTED_QUESTIONS) {
      expect(within(group).getByRole('button', { name: item.question })).toBeInTheDocument();
    }

    for (const faq of FAQ_ITEMS) {
      if (!screen.queryByRole('group', { name: 'Suggested FAQ questions' })) {
        await user.click(screen.getByRole('button', { name: 'Show all' }));
      }
      const suggestions = screen.getByRole('group', { name: 'Suggested FAQ questions' });
      await user.click(within(suggestions).getByRole('button', { name: faq.question }));

      expect(await screen.findByText(faq.answer)).toBeInTheDocument();
    }
  });

  it('handles unrecognized questions with a helpful fallback and clears conversation history', async () => {
    const user = userEvent.setup();
    renderWidget();

    await user.click(screen.getByRole('button', { name: 'Open TechPath Assistant' }));
    const input = screen.getByRole('textbox', { name: 'Ask TechPath Assistant a question' });
    await user.type(input, 'xyzzy quantum banana billing');
    await user.click(screen.getByRole('button', { name: 'Send question' }));

    expect(screen.getByText('xyzzy quantum banana billing')).toBeInTheDocument();
    expect(
      await screen.findByText(/built-in TechPath guide focused on how tracks/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear conversation' }));
    expect(screen.queryByText('xyzzy quantum banana billing')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Suggested FAQ questions' })).toBeInTheDocument();
  });

  it('respects authentication state in contextual navigation links', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWidget();

    await user.click(screen.getByRole('button', { name: 'Open TechPath Assistant' }));
    await user.click(
      within(screen.getByRole('group', { name: 'Suggested FAQ questions' })).getByRole('button', {
        name: 'How does the recommendation system work?',
      }),
    );

    const signInDashboardLink = await screen.findByRole('link', {
      name: /Sign in · View recommendations/i,
    });
    expect(signInDashboardLink).toHaveAttribute('href', '/login');
    unmount();

    setToken('test-learner-token');
    renderWidget();
    await user.click(screen.getByRole('button', { name: 'Open TechPath Assistant' }));
    await user.click(
      within(screen.getByRole('group', { name: 'Suggested FAQ questions' })).getByRole('button', {
        name: 'How does the recommendation system work?',
      }),
    );

    const directDashboardLink = await screen.findByRole('link', {
      name: /View recommendations/i,
    });
    expect(directDashboardLink).toHaveAttribute('href', '/dashboard');
  });
});
