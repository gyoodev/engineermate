// The shared language provider uses localStorage when there is no signed-in user.
export const useUser = () => ({ user: null, isUserLoading: false });
export const useFirestore = () => null;
export const useMemoFirebase = () => null;
export const useDoc = () => ({ data: null, isLoading: false });
export function doc() { throw new Error('No Firestore in offline mode'); }
export const updateDoc = doc;
