import { arrayRemove, arrayUnion, deleteField, doc, FieldPath, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export const ROLE_LABEL = { owner: 'Owner', editor: 'Can edit', viewer: 'View only' };
export const ROLE_HI = { owner: 'मालिक', editor: 'बदल सकते हैं', viewer: 'सिर्फ़ देखें' };

export const normEmail = (e = '') => e.trim().toLowerCase();
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Emails contain dots, so map keys keyed by email must be addressed with FieldPath, not "invites.a@b.com".
export const inviteKey = (email) => new FieldPath('invites', email);

// Invitee accepts: adds themself as a member with the role they were invited with.
export function acceptInvite(project, user) {
  const email = normEmail(user.email);
  const role = project.invites?.[email] === 'viewer' ? 'viewer' : 'editor';
  return updateDoc(
    doc(db, 'projects', project.id),
    'members', arrayUnion(user.uid),
    new FieldPath('roles', user.uid), role,
    new FieldPath('people', user.uid), { name: user.displayName || email, email },
    inviteKey(email), deleteField(),
    'invitedEmails', arrayRemove(email),
  );
}

export function declineInvite(project, user) {
  const email = normEmail(user.email);
  return updateDoc(
    doc(db, 'projects', project.id),
    inviteKey(email), deleteField(),
    'invitedEmails', arrayRemove(email),
  );
}
