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
});
