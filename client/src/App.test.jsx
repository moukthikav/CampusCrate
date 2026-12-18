import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App.jsx';
import { ApiError, itemsApi } from './api/items.js';

vi.mock('./api/items.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    itemsApi: {
      list: vi.fn(),
      stats: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  };
});

const LOST_ITEM = {
  _id: '64b7f0c2a1b2c3d4e5f60001',
  ref: 'CC-F60001',
  title: 'Black laptop sleeve with charger inside',
  description: 'Black sleeve with a 65W charger and a blue USB-C cable in the front pocket.',
  type: 'lost',
  category: 'Electronics',
  location: 'Central Library, 2nd floor',
  occurredAt: '2026-12-17T00:00:00.000Z',
  contactName: 'Aisha Khan',
  contactEmail: 'aisha.khan@example.edu',
  status: 'open',
  resolvedAt: null,
  createdAt: '2026-12-18T09:00:00.000Z',
  updatedAt: '2026-12-18T09:00:00.000Z',
};

const FOUND_ITEM = {
  _id: '64b7f0c2a1b2c3d4e5f60002',
  ref: 'CC-F60002',
  title: 'Set of keys with a blue lanyard',
  description: 'Three brass keys on a blue lanyard, handed in at the parking desk.',
  type: 'found',
  category: 'Keys',
  location: 'Parking Lot B',
  occurredAt: '2026-12-16T00:00:00.000Z',
  contactName: 'Rahul Verma',
  contactEmail: 'rahul.verma@example.edu',
  status: 'open',
  resolvedAt: null,
  createdAt: '2026-12-17T09:00:00.000Z',
  updatedAt: '2026-12-17T09:00:00.000Z',
};

const BOARD_ITEMS = [LOST_ITEM, FOUND_ITEM];

const STATS = { total: 12, open: 10, openLost: 6, openFound: 4, resolved: 2 };

function listPayload(items = BOARD_ITEMS, metaOverrides = {}) {
  return {
    data: items,
    meta: {
      total: items.length,
      page: 1,
      limit: 9,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      ...metaOverrides,
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  itemsApi.list.mockResolvedValue(listPayload());
  itemsApi.stats.mockResolvedValue(STATS);
});

describe('CampusCrate board', () => {
  it('loads reports and board statistics on first render', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: LOST_ITEM.title, level: 3 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: FOUND_ITEM.title, level: 3 })).toBeInTheDocument();

    const totalCard = screen.getByRole('button', { name: /total reports/i });
    expect(await within(totalCard).findByText('12')).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /open lost reports/i })).getByText('6')).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /found & waiting/i })).getByText('4')).toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /reunited/i })).getByText('2')).toBeInTheDocument();

    expect(itemsApi.list).toHaveBeenCalledWith(
      { type: '', category: '', status: '', sort: 'newest', q: '', page: 1, limit: 9 },
      expect.anything(),
    );
    expect(itemsApi.stats).toHaveBeenCalledTimes(1);
  });

  it('sends category filters and clears them again', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: LOST_ITEM.title, level: 3 });

    fireEvent.change(screen.getByLabelText('Filter by category'), { target: { value: 'Keys' } });
    fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'open' } });
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'title' } });

    await waitFor(() => {
      expect(itemsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: 'Keys', status: 'open', sort: 'title', page: 1 }),
        expect.anything(),
      );
    });

    await user.click(screen.getByRole('button', { name: /clear filters/i }));

    await waitFor(() => {
      expect(itemsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: '', status: '', sort: 'newest', page: 1 }),
        expect.anything(),
      );
    });
  });

  it('debounces keyword search before requesting matching reports', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: LOST_ITEM.title, level: 3 });

    const searchInput = screen.getByRole('searchbox', { name: /search reports/i });
    fireEvent.change(searchInput, { target: { value: 'laptop' } });

    // The request should not fire on every keystroke immediately.
    expect(itemsApi.list).not.toHaveBeenCalledWith(
      expect.objectContaining({ q: 'laptop' }),
      expect.anything(),
    );

    fireEvent.change(searchInput, { target: { value: 'laptop sleeve' } });
    itemsApi.list.mockResolvedValueOnce(listPayload([LOST_ITEM, FOUND_ITEM], { total: 7, totalPages: 1 }));

    await waitFor(
      () => {
        expect(itemsApi.list).toHaveBeenLastCalledWith(
          expect.objectContaining({ q: 'laptop sleeve', page: 1 }),
          expect.anything(),
        );
      },
      { timeout: 2000 },
    );

    expect(await screen.findByText('Showing 1–2 of 7 reports')).toBeInTheDocument();
    expect(itemsApi.list).not.toHaveBeenCalledWith(
      expect.objectContaining({ q: 'laptop' }),
      expect.anything(),
    );
  });

  it('shows an error state and retries the request', async () => {
    const user = userEvent.setup();
    itemsApi.list.mockRejectedValueOnce(
      new ApiError('Unable to reach the server. Check your connection and try again.', {
        code: 'NETWORK_ERROR',
      }),
    );

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /couldn.t load the board/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unable to reach the server. Check your connection and try again.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(
      await screen.findByRole('heading', { name: LOST_ITEM.title, level: 3 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /couldn.t load the board/i })).not.toBeInTheDocument();
  });

  it('opens an item, marks it resolved, and deletes it after confirmation', async () => {
    const user = userEvent.setup();
    const resolvedItem = { ...LOST_ITEM, status: 'resolved', resolvedAt: '2026-12-18T10:00:00.000Z' };
    itemsApi.update.mockResolvedValue(resolvedItem);
    itemsApi.remove.mockResolvedValue(null);

    render(<App />);
    await screen.findByRole('heading', { name: LOST_ITEM.title, level: 3 });

    await user.click(
      screen.getByRole('button', { name: `View details for ${LOST_ITEM.title}` }),
    );

    const dialog = screen.getByRole('dialog', { name: LOST_ITEM.title });
    expect(within(dialog).getByText(LOST_ITEM.contactEmail)).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Email' })).toHaveAttribute(
      'href',
      `mailto:${LOST_ITEM.contactEmail}?subject=${encodeURIComponent(
        `CampusCrate ${LOST_ITEM.ref}: ${LOST_ITEM.title}`,
      )}`,
    );

    await user.click(within(dialog).getByRole('button', { name: /mark as resolved/i }));

    await waitFor(() => {
      expect(itemsApi.update).toHaveBeenCalledWith(LOST_ITEM._id, { status: 'resolved' });
    });
    expect(await within(dialog).findByText(/this report has been resolved/i)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /reopen item/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText(`${LOST_ITEM.ref} was marked as resolved. Nice work!`)).toBeInTheDocument();
    expect(itemsApi.list.mock.calls.length).toBeGreaterThanOrEqual(2);

    await user.click(within(dialog).getByRole('button', { name: /^delete$/i }));
    const confirm = within(dialog).getByRole('alertdialog', { name: /confirm deletion/i });
    await user.click(within(confirm).getByRole('button', { name: /delete report/i }));

    await waitFor(() => {
      expect(itemsApi.remove).toHaveBeenCalledWith(LOST_ITEM._id);
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: LOST_ITEM.title })).not.toBeInTheDocument();
    });
    expect(await screen.findByText(`${LOST_ITEM.ref} was removed from the board.`)).toBeInTheDocument();
  });

  it('validates the report form, surfaces server field errors, and posts a new item', async () => {
    const user = userEvent.setup();
    const createdItem = {
      ...LOST_ITEM,
      _id: '64b7f0c2a1b2c3d4e5f60099',
      ref: 'CC-F60099',
      title: 'Blue water bottle with a black lid',
      description: 'Left it on the second-floor table near the window in the central library.',
      category: 'Other',
      location: 'Central Library',
    };

    itemsApi.create.mockRejectedValueOnce(
      new ApiError('Validation failed', {
        status: 422,
        code: 'VALIDATION_ERROR',
        details: [{ path: 'contactEmail', message: 'That email address is not allowed' }],
      }),
    );
    itemsApi.create.mockResolvedValueOnce(createdItem);

    render(<App />);
    await screen.findByRole('heading', { name: LOST_ITEM.title, level: 3 });

    await user.click(screen.getAllByRole('button', { name: /report an item/i })[0]);

    const dialog = await screen.findByRole('dialog', { name: /what did you lose or find/i });
    await user.click(within(dialog).getByRole('button', { name: /post to the board/i }));

    expect(within(dialog).getByText('Title must be at least 3 characters.')).toBeInTheDocument();
    expect(within(dialog).getByText('Choose a category for the item.')).toBeInTheDocument();
    expect(within(dialog).getByText('Occurred date is required.')).toBeInTheDocument();
    expect(within(dialog).getByText('Contact email is required.')).toBeInTheDocument();
    expect(itemsApi.create).not.toHaveBeenCalled();

    const today = new Date().toISOString().slice(0, 10);

    fireEvent.change(within(dialog).getByLabelText('Title'), {
      target: { value: '  Blue water bottle with a black lid  ' },
    });
    fireEvent.change(within(dialog).getByLabelText('Category'), { target: { value: 'Other' } });
    fireEvent.change(within(dialog).getByLabelText('Date lost'), { target: { value: today } });
    fireEvent.change(within(dialog).getByLabelText(/where did you lose it/i), {
      target: { value: ' Central Library ' },
    });
    fireEvent.change(within(dialog).getByLabelText('Description'), {
      target: {
        value: '  Left it on the second-floor table near the window in the central library.  ',
      },
    });
    fireEvent.change(within(dialog).getByLabelText('Your name'), {
      target: { value: ' Test Student ' },
    });
    fireEvent.change(within(dialog).getByLabelText('Contact email'), {
      target: { value: ' student@example.edu ' },
    });

    // The first attempt hits a simulated server-side field error.
    await user.click(within(dialog).getByRole('button', { name: /post to the board/i }));

    expect(itemsApi.create).toHaveBeenCalledTimes(1);
    expect(itemsApi.create).toHaveBeenNthCalledWith(1, {
      type: 'lost',
      title: 'Blue water bottle with a black lid',
      category: 'Other',
      location: 'Central Library',
      occurredAt: today,
      description: 'Left it on the second-floor table near the window in the central library.',
      contactName: 'Test Student',
      contactEmail: 'student@example.edu',
    });
    expect(await within(dialog).findByText('That email address is not allowed')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Please fix the highlighted fields and try again.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /post to the board/i })).toBeEnabled();

    // Fix the flagged field (per the simulated rule) and submit again.
    fireEvent.change(within(dialog).getByLabelText('Contact email'), {
      target: { value: 'student@campus.edu' },
    });
    expect(within(dialog).queryByText('That email address is not allowed')).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /post to the board/i }));

    await waitFor(() => {
      expect(itemsApi.create).toHaveBeenCalledTimes(2);
    });
    expect(itemsApi.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ contactEmail: 'student@campus.edu' }),
    );
    expect(await screen.findByText(`${createdItem.ref} is now live on the board.`)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /what did you lose or find/i })).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(itemsApi.list.mock.calls.length).toBeGreaterThanOrEqual(2);
    });
  });
});
