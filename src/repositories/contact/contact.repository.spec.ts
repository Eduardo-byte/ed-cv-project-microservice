import type { SupabaseClient } from '@supabase/supabase-js';
import { ContactRepository } from './contact.repository';

describe('ContactRepository', () => {
  it('saves contact message rows to public.contact_messages', async () => {
    const mockInsert = jest.fn().mockResolvedValue({ error: null });
    const mockSupabase = {
      from: jest.fn().mockReturnValue({ insert: mockInsert }),
    } as unknown as SupabaseClient;

    const repo = new ContactRepository(mockSupabase);
    const saved = await repo.saveMessage({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      subject: 'Project Inquiry',
      message: 'Hello Eduardo, let us build something great.',
      emailDelivered: true,
      deliveryProvider: 'resend',
    });

    expect(saved).toBe(true);
    expect(mockSupabase.from).toHaveBeenCalledWith('contact_messages');
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        email_delivered: true,
        delivery_provider: 'resend',
      }),
    );
  });

  it('notifies all admin users in public.notifications', async () => {
    const mockNotifInsert = jest.fn().mockResolvedValue({ error: null });
    const mockEq = jest.fn().mockResolvedValue({
      data: [{ id: 'admin-1' }, { id: 'admin-2' }],
      error: null,
    });
    const mockSelect = jest.fn().mockReturnValue({ eq: mockEq });
    const mockSupabase = {
      from: jest.fn((table: string) => {
        if (table === 'users') return { select: mockSelect };
        return { insert: mockNotifInsert };
      }),
    } as unknown as SupabaseClient;

    const repo = new ContactRepository(mockSupabase);
    await repo.notifyAdmins('Ada', 'ada@example.com', 'Role Inquiry');

    expect(mockNotifInsert).toHaveBeenCalledWith([
      expect.objectContaining({
        user_id: 'admin-1',
        title: 'New Contact Message from Ada',
        read: false,
      }),
      expect.objectContaining({
        user_id: 'admin-2',
        title: 'New Contact Message from Ada',
        read: false,
      }),
    ]);
  });

  it('loads and maps contact messages ordered newest first', async () => {
    const mockOrder = jest.fn().mockResolvedValue({
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          subject: 'Hello',
          message: 'Interested in collaborating.',
          ip_address: '127.0.0.1',
          user_agent: 'Chrome',
          email_delivered: true,
          delivery_provider: 'resend',
          created_at: '2026-12-09T10:00:00.000Z',
        },
      ],
      error: null,
    });
    const mockSelect = jest.fn().mockReturnValue({ order: mockOrder });
    const mockSupabase = {
      from: jest.fn().mockReturnValue({ select: mockSelect }),
    } as unknown as SupabaseClient;

    const repo = new ContactRepository(mockSupabase);
    const messages = await repo.findAll();

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      name: 'Ada Lovelace',
      emailDelivered: true,
      deliveryProvider: 'resend',
    });
    expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('throws 404 ContactException when deleting a missing contact message', async () => {
    const mockMaybeSingle = jest.fn().mockResolvedValue({ data: null, error: null });
    const mockSelect = jest.fn().mockReturnValue({ maybeSingle: mockMaybeSingle });
    const mockEq = jest.fn().mockReturnValue({ select: mockSelect });
    const mockDelete = jest.fn().mockReturnValue({ eq: mockEq });
    const mockSupabase = {
      from: jest.fn().mockReturnValue({ delete: mockDelete }),
    } as unknown as SupabaseClient;

    const repo = new ContactRepository(mockSupabase);

    await expect(repo.deleteById('missing-id')).rejects.toMatchObject({
      status: 404,
    });
  });
});
