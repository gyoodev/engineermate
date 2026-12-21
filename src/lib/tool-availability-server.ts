import { adminDb } from '@/firebase/admin';
import { requestUser } from './request-user';
import { hasMatePlus, resolvePlan } from './tool-access';

export async function requireEnabledTool(id: 'predictive-maintenance' | 'part-recognizer', token?: string) {
  const setting = await adminDb.collection('calculator_settings').doc(id).get();
  if (setting.get('enabled') === false) throw new Error('This tool is temporarily unavailable.');
  if (resolvePlan(setting.get('requiredPlan'), 'mate+') === 'free') return;

  // Reuse the same verified Firebase session lookup as authenticated API routes.
  if (!token || typeof token !== 'string') throw new Error('Sign in to use Mate+.');
  const user = await requestUser(new Request('https://localhost/tools/' + id, {
    headers: { authorization: `Bearer ${token}` },
  }));
  if (!user?.uid || user.uid.includes('/')) throw new Error('Invalid session.');
  const profile = await adminDb.collection('users').doc(user.uid).get();
  if (!hasMatePlus(profile.data())) throw new Error('This tool requires Mate+.');
}
