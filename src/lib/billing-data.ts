
export const subscriptions = [
    { id: 'sub_1', userId: 'user_1', userName: 'John Doe', planId: 'mateplus', status: 'active', startDate: '2024-01-15', endDate: '2025-01-15' },
    { id: 'sub_2', userId: 'user_2', userName: 'Jane Smith', planId: 'mateplus', status: 'active', startDate: '2024-03-22', endDate: '2025-03-22' },
    { id: 'sub_3', userId: 'user_3', userName: 'Peter Jones', planId: 'mateplus', status: 'canceled', startDate: '2023-11-01', endDate: '2024-11-01' },
    { id: 'sub_4', userId: 'user_4', userName: 'Mary Johnson', planId: 'mateplus', status: 'active', startDate: '2024-06-10', endDate: '2025-06-10' },
    { id: 'sub_5', userId: 'user_5', userName: 'David Williams', planId: 'mateplus', status: 'past_due', startDate: '2024-05-01', endDate: '2025-05-01' },
];

export const payments = [
    { id: 'pi_1', userId: 'user_1', userName: 'John Doe', amount: 49.99, currency: 'USD', status: 'succeeded', date: '2024-01-15' },
    { id: 'pi_2', userId: 'user_2', userName: 'Jane Smith', amount: 49.99, currency: 'USD', status: 'succeeded', date: '2024-03-22' },
    { id: 'pi_3', userId: 'user_4', userName: 'Mary Johnson', amount: 49.99, currency: 'USD', status: 'succeeded', date: '2024-06-10' },
    { id: 'pi_4', userId: 'user_5', userName: 'David Williams', amount: 49.99, currency: 'USD', status: 'failed', date: '2024-05-01' },
    { id: 'pi_5', userId: 'user_2', userName: 'Jane Smith', amount: 5.00, currency: 'USD', status: 'succeeded', date: '2024-04-18' },
];
